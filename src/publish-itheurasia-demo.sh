#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/itheurasia-site"
umask 077
name=itheurasia-demo
proxy=deploy_reverse-proxy_1
source=/srv/ctm/current/reverse-proxy/Caddyfile.kassir
mounted=/etc/caddy/Caddyfile
original=$(readlink -f "$source")
backup=$(mktemp "$PWD/backups/Caddyfile.before-demo.XXXXXXXX")
candidate=$(mktemp)
html=$(mktemp)
candidate_in_container="/tmp/itheurasia-demo-${candidate##*/}.Caddyfile"
trap 'rm -f -- "$candidate" "$html"; docker exec "$proxy" rm -f -- "$candidate_in_container" >/dev/null 2>&1 || true' EXIT
cat "$original" > "$backup"
[[ "$(docker exec "$proxy" sha256sum "$mounted" | cut -d ' ' -f 1)" == "$(sha256sum "$backup" | cut -d ' ' -f 1)" ]]
! grep -q '@itheurasia_demo' "$backup"
if [[ ! -e "$PWD/.demo-access" ]]; then
    openssl rand -hex 18 > "$PWD/.demo-access"
fi
chmod 600 "$PWD/.demo-access"
password=$(cat "$PWD/.demo-access")
hash=$(printf '%s\n' "$password" | docker exec -i "$proxy" caddy hash-password)
options=(
    --name "$name" --restart unless-stopped --network deploy_default
    --security-opt no-new-privileges:true --cap-drop ALL --log-opt max-size=10m --log-opt max-file=3
)
docker run -d "${options[@]}" itheurasia-site:demo >/dev/null
for i in {1..15}; do
    if docker exec "$proxy" wget -qO- http://itheurasia-demo:3000/itheurasia-demo/login > "$html" &&
       grep -q '/itheurasia-demo/_next/' "$html"; then break; fi
    sleep 1
done
grep -q '/itheurasia-demo/_next/' "$html"
awk -v hash="$hash" '
    { print }
    $0 == "    reverse_proxy @itheurasia itheurasia-site:3000" {
        print ""
        print "    @itheurasia_demo {"
        print "        host abitek.su"
        print "        path /itheurasia-demo /itheurasia-demo/*"
        print "    }"
        print "    basic_auth @itheurasia_demo {"
        print "        demo " hash
        print "    }"
        print "    reverse_proxy @itheurasia_demo itheurasia-demo:3000"
        added++
    }
    END { if (added != 1) exit 1 }
' "$backup" > "$candidate"
docker cp "$candidate" "$proxy:$candidate_in_container"
docker exec "$proxy" caddy validate --config "$candidate_in_container" --adapter caddyfile
cmp "$backup" "$original"
[[ "$(readlink -f "$source")" == "$original" ]]
reload() { docker exec "$proxy" caddy reload --config "$mounted" --adapter caddyfile; }
curl_local() { curl --silent --show-error --max-time 8 --connect-to abitek.su:18443:192.168.0.39:8443 "$@"; }
cat "$candidate" | sudo -n tee "$original" >/dev/null
origin=https://abitek.su:18443
if ! reload ||
   [[ "$(curl_local -o /dev/null -w '%{http_code}' "$origin/itheurasia-demo/login")" != 401 ]] ||
   ! printf 'user = "demo:%s"\n' "$password" | curl_local --fail --config - "$origin/itheurasia-demo/login" -o "$html" ||
   ! grep -q '/itheurasia-demo/_next/' "$html" ||
   ! curl_local --fail -H 'Accept-Language: ru' "$origin/itheurasia" -o "$html" ||
   ! grep -q '/itheurasia/projects/' "$html"; then
    cat "$backup" | sudo -n tee "$original" >/dev/null
    reload
    echo "Demo route rolled back" >&2
    exit 1
fi
echo "Demo available through Caddy, with separate access credentials"
