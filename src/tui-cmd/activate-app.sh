#!/usr/bin/env bash
set -euo pipefail
image=${1:?image required}
name=itheurasia-app
volume=itheurasia-app-data
proxy=deploy_reverse-proxy_1
config=/srv/ctm/current/reverse-proxy/Caddyfile.kassir
backup="$HOME/itheurasia-site/backups/Caddyfile.before-app.$(date -u +%Y%m%d%H%M%S)"
old=""
started=0
mail_env=$(mktemp)
trap 'rm -f "$mail_env"' EXIT
docker inspect itheurasia-site --format '{{json .Config.Env}}' | python3 -c '
import json, sys
settings=dict(line.split("=",1) for line in json.load(sys.stdin))
for key in ("SMTP_HOST","SMTP_PORT","SMTP_USER","SMTP_PASS","SMTP_TO","PILOT_OPERATOR_PASSWORD"):
    value=settings.get(key,"465" if key=="SMTP_PORT" else "")
    if not value or "\n" in value or "\r" in value:
        sys.exit("Missing or invalid app mail setting: " + key)
    name="ITHEURASIA_DEMO_OPERATOR_PASSWORD" if key=="PILOT_OPERATOR_PASSWORD" else key
    print(name + "=" + value)
' > "$mail_env"
mkdir -p "$(dirname "$backup")"
cp "$config" "$backup"
rollback() {
  cp "$backup" "$config"
  docker exec "$proxy" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
  if [[ "$started" == 1 ]]; then docker rm -f "$name" >/dev/null 2>&1 || true; fi
  if [[ -n "$old" ]]; then docker rename "$old" "$name"; docker start "$name" >/dev/null; fi
}
trap rollback ERR
docker volume create "$volume" >/dev/null
docker run --rm --user 0:0 -v "$volume:/app/data" --entrypoint sh "$image" -c 'chown 10001:10001 /app/data'
if docker inspect "$name" >/dev/null 2>&1; then
  old="${name}-previous-$(date -u +%Y%m%d%H%M%S)"
  docker rename "$name" "$old"
  docker stop "$old" >/dev/null
fi
docker run -d --name "$name" --network deploy_default --restart unless-stopped -v "$volume:/app/data" --env-file "$mail_env" -e ITHEURASIA_MAIL=1 -e ITHEURASIA_PUBLIC_URL=https://abitek.su:18443/itheurasia -e ITHEURASIA_SERVER_DEMO=1 -e ITHEURASIA_DEMO_DB_PATH=/app/data/app.sqlite -e NEXT_PUBLIC_ITHEURASIA_BASE_PATH=/itheurasia "$image" >/dev/null
started=1
for i in $(seq 1 30); do
  if docker exec "$proxy" wget -qO /dev/null http://itheurasia-app:3000/itheurasia/login; then break; fi
  sleep 1
done
docker exec "$proxy" wget -qO /dev/null http://itheurasia-app:3000/itheurasia/login
python3 - "$config" <<'PY'
import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
a='reverse_proxy @itheurasia itheurasia-site:3000'
b='reverse_proxy @itheurasia itheurasia-app:3000'
if s.count(a)==1: s=s.replace(a,b)
elif s.count(b)!=1: raise SystemExit('Unexpected Caddy route; no change made')
with open(p,'w',encoding='utf-8') as f:f.write(s)
PY
docker exec "$proxy" caddy validate --config /etc/caddy/Caddyfile >/dev/null
docker exec "$proxy" caddy reload --config /etc/caddy/Caddyfile >/dev/null
curl --silent --show-error --max-time 8 --noproxy abitek.su --connect-to abitek.su:18443:192.168.0.39:8443 --fail https://abitek.su:18443/itheurasia/login -o /dev/null
trap - ERR
printf 'Published /itheurasia. Pilot remains itheurasia-site. Caddy backup: %s\n' "$backup"
