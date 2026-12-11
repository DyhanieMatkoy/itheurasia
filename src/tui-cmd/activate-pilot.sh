#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/itheurasia-site"
name=itheurasia-site
previous="itheurasia-site-rollback-$(date -u +%Y%m%d%H%M%S)"
image="${1:?image required}"
[[ "$image" =~ ^itheurasia-site:pilot-[a-f0-9]{16}$ ]] || { echo "Invalid image tag" >&2; exit 1; }
origin=https://abitek.su:18443
docker image inspect "$image" >/dev/null
options=(
    --name "$name" --restart unless-stopped --network deploy_default
    --security-opt no-new-privileges:true --cap-drop ALL --log-opt max-size=10m --log-opt max-file=3
    --env-file "$PWD/.env.pilot" -v itheurasia-pilot-data:/app/data
)
docker stop -t 3 "$name" >/dev/null
if ! docker rename "$name" "$previous"; then
    docker start "$name"
    exit 1
fi
rollback() {
    docker rm -f "$name" >/dev/null 2>&1 || true
    docker rename "$previous" "$name"
    docker start "$name" >/dev/null
}
if ! docker run -d "${options[@]}" "$image" >/dev/null; then
    rollback
    exit 1
fi
curl_local() {
    curl --silent --show-error --max-time 8 --connect-to abitek.su:18443:192.168.0.39:8443 "$@"
}
html=$(mktemp)
trap 'rm -f -- "$html"' EXIT
for i in {1..15}; do
    if curl_local --fail -H 'Accept-Language: ru' "$origin/itheurasia" -o "$html" 2>/dev/null &&
       grep -q '/itheurasia/operator' "$html"; then break; fi
    sleep 1
done
if ! grep -q '/itheurasia/operator' "$html" ||
   ! curl_local -I "$origin/itheurasia/operator" | grep -qi 'referrer-policy: same-origin' ||
   ! curl_local --fail "$origin/absolut" -o "$html" || ! grep -q '/absolut/_next/' "$html"; then
    rollback
    exit 1
fi
docker update --restart=no "$previous" >/dev/null
echo "Pilot updated; operator link and policy verified"
