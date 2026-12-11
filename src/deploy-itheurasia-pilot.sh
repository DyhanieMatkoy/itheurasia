#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/itheurasia-site"
umask 077
name=itheurasia-site
previous=itheurasia-site-before-pilot
volume=itheurasia-pilot-data
env="$PWD/.env.pilot"
if docker container inspect "$previous" >/dev/null 2>&1; then
    echo "Rollback container already exists" >&2
    exit 1
fi

if [[ ! -e "$env" ]]; then
    tmp=$(mktemp "$PWD/pilot-env.XXXXXXXX")
    invite=$(openssl rand -hex 16)
    password=$(openssl rand -hex 24)
    printf '%s\n' 'PILOT_DB_PATH=/app/data/pilot.sqlite' 'PILOT_PUBLIC_ORIGIN=https://abitek.su:18443' "PILOT_INVITE_CODE=$invite" "PILOT_OPERATOR_PASSWORD=$password" > "$tmp"
    unset invite password
    mv -T -- "$tmp" "$env"
fi
chmod 600 "$env"
docker volume create "$volume" >/dev/null
docker image inspect itheurasia-site:pilot >/dev/null
options=(
    --name "$name" --restart unless-stopped --network deploy_default
    --security-opt no-new-privileges:true --cap-drop ALL --log-opt max-size=10m --log-opt max-file=3
    --env-file "$env" -v "$volume:/app/data"
)

if ! docker stop -t 3 "$name" >/dev/null; then
    exit 1
fi
if ! docker rename "$name" "$previous"; then
    docker start "$name"
    exit 1
fi
rollback() {
    docker rm -f "$name" >/dev/null 2>&1 || true
    docker rename "$previous" "$name"
    docker start "$name" >/dev/null
    echo "Restored previous deployment" >&2
}
if ! docker run -d "${options[@]}" itheurasia-site:pilot; then
    rollback
    exit 1
fi
origin=https://abitek.su:18443
curl_local() {
    curl --silent --show-error --max-time 8 --connect-to abitek.su:18443:192.168.0.39:8443 "$@"
}
html=$(mktemp)
trap 'rm -f -- "$html"' EXIT
for i in {1..15}; do
    if curl_local --fail -H 'Accept-Language: ru' "$origin/itheurasia" -o "$html" 2>/dev/null &&
       grep -q '/itheurasia/projects/p-1' "$html"; then
        break
    fi
    sleep 1
done
if ! grep -q '/itheurasia/projects/p-1' "$html" ||
   [[ "$(curl_local -o /dev/null -w '%{http_code}' "$origin/itheurasia/operator")" != 401 ]] ||
   ! printf 'user = "operator:%s"\n' "$(sed -n 's/^PILOT_OPERATOR_PASSWORD=//p' "$env")" |
     curl_local --fail --config - "$origin/itheurasia/operator" -o "$html" ||
   ! grep -q 'Заявки ITHEurasia' "$html" ||
   ! curl_local --fail "$origin/absolut" -o "$html" || ! grep -q '/absolut/_next/' "$html"; then
    docker logs --tail 25 "$name" >&2
    rollback
    exit 1
fi
docker update --restart=no "$previous" >/dev/null
echo "Pilot responding through Caddy; operator authentication verified"
