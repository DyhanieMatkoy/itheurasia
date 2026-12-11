#!/usr/bin/env bash
set -euo pipefail

proxy=deploy_reverse-proxy_1
source=/srv/ctm/current/reverse-proxy/Caddyfile.kassir
mounted=/etc/caddy/Caddyfile
backup_dir="$HOME/itheurasia-site/backups"
mkdir -p "$backup_dir"
backup=$(mktemp "$backup_dir/Caddyfile.before.XXXXXXXX")
candidate=$(mktemp)
candidate_in_container="/tmp/itheurasia-${candidate##*/}.Caddyfile"
trap 'rm -f -- "$candidate"; docker exec "$proxy" rm -f -- "$candidate_in_container" >/dev/null 2>&1 || true' EXIT

original=$(readlink -f "$source")
cat "$original" > "$backup"
host_hash=$(sha256sum "$backup" | cut -d ' ' -f 1)
inside_hash=$(docker exec "$proxy" sha256sum "$mounted" | cut -d ' ' -f 1)
[[ "$inside_hash" == "$host_hash" ]]
if grep -q itheurasia "$backup"; then
    echo "ITHEurasia already appears in the Caddyfile" >&2
    exit 1
fi

awk '
    { print }
    $0 == "    reverse_proxy /absolut* absolut-site:3000" {
        print ""
        print "    @itheurasia {"
        print "        host abitek.su"
        print "        path /itheurasia /itheurasia/*"
        print "    }"
        print "    reverse_proxy @itheurasia itheurasia-site:3000"
        added++
    }
    END { if (added != 1) exit 1 }
' "$backup" > "$candidate"

docker cp "$candidate" "$proxy:$candidate_in_container"
docker exec "$proxy" caddy validate --config "$candidate_in_container" --adapter caddyfile
cmp "$backup" "$original"
[[ "$(readlink -f "$source")" == "$original" ]]

reload() {
    docker exec "$proxy" caddy reload --config "$mounted" --adapter caddyfile
}

# Keep the inode because the running container bind-mounts this file.
cat "$candidate" | sudo -n tee "$original" >/dev/null
if ! reload ||
   ! curl --silent --show-error --fail --max-time 10 --connect-to abitek.su:18443:192.168.0.39:8443 https://abitek.su:18443/itheurasia -o "$candidate" ||
   ! grep -q '/itheurasia/_next/' "$candidate" ||
   ! curl --silent --show-error --fail --max-time 10 --connect-to abitek.su:18443:192.168.0.39:8443 https://abitek.su:18443/absolut -o "$candidate" ||
   ! grep -q '/absolut/_next/' "$candidate"; then
    cat "$backup" | sudo -n tee "$original" >/dev/null
    reload
    echo "Caddy verification failed, restored $backup" >&2
    exit 1
fi
echo "Caddy route published. Backup: $backup"
