#!/usr/bin/env bash
set -euo pipefail
image=${1:?image required}
name=itheurasia-app
volume=itheurasia-app-data
catalogue="${name}-catalog-${image##*:}"
old_catalogue=""
catalogue_started=0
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
# OAuth belongs to the new application, never to the pilot container.
# This optional server-side file is provisioned separately and is not in release archives.
google_env=${ITHEURASIA_GOOGLE_ENV_FILE:-$HOME/itheurasia-site/google-oauth.env}
if [[ -f "$google_env" ]]; then
  python3 - "$google_env" >> "$mail_env" <<'PY'
import os, stat, sys
p=sys.argv[1]
s=os.stat(p)
if s.st_uid != os.getuid() or stat.S_IMODE(s.st_mode) & 0o077:
    sys.exit('OAuth environment file must be owned by deploy user and have mode 600')
allowed={'ITHEURASIA_GOOGLE_ENABLED','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'}
values={}
for line in open(p, encoding='utf-8'):
    line=line.rstrip('\n')
    if not line or line.startswith('#'): continue
    key,sep,value=line.partition('=')
    if not sep or key not in allowed or key in values or '\r' in value or '\x00' in value:
        sys.exit('Invalid OAuth environment file')
    values[key]=value
enabled=values.get('ITHEURASIA_GOOGLE_ENABLED','0')
if enabled not in ('0','1'):
    sys.exit('Invalid OAuth enable flag')
if enabled=='1' and (not values.get('GOOGLE_CLIENT_ID','').endswith('.apps.googleusercontent.com') or not values.get('GOOGLE_CLIENT_SECRET')):
    sys.exit('OAuth credentials are incomplete')
for key,value in values.items(): print(key+'='+value)
PY
else
  printf 'ITHEURASIA_GOOGLE_ENABLED=0\n' >> "$mail_env"
fi
mkdir -p "$(dirname "$backup")"
cp "$config" "$backup"
rollback() {
  cp "$backup" "$config"
  docker exec "$proxy" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
  if [[ "$started" == 1 ]]; then docker rm -f "$name" >/dev/null 2>&1 || true; fi
  if [[ "$catalogue_started" == 1 ]]; then docker rm -f "$catalogue" >/dev/null 2>&1 || true; fi
  if [[ -n "$old" ]]; then docker rename "$old" "$name"; docker start "$name" >/dev/null; fi
}
trap rollback ERR
docker volume create "$volume" >/dev/null
docker run --rm --user 0:0 -v "$volume:/app/data" --entrypoint sh "$image" -c 'chown 10001:10001 /app/data'
if docker inspect "$name" >/dev/null 2>&1; then
  old_catalogue=$(docker inspect "$name" --format '{{index .Config.Labels "itheurasia.project-catalog"}}')
  old="${name}-previous-$(date -u +%Y%m%d%H%M%S)"
  docker rename "$name" "$old"
  docker stop "$old" >/dev/null
fi
docker run -d --name "$catalogue" --user 10001:10001 --network deploy_default --restart unless-stopped -v "$volume:/app/data" -e ITHEURASIA_DEMO_DB_PATH=/app/data/app.sqlite "$image-project-catalog" >/dev/null
catalogue_started=1
for i in $(seq 1 30); do
  if docker exec "$catalogue" python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3430/health',timeout=2)"; then break; fi
  sleep 1
done
docker exec "$catalogue" python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3430/health',timeout=2)"
docker run -d --name "$name" --label "itheurasia.project-catalog=$catalogue" -e "ITHEURASIA_PROJECT_CATALOG_URL=http://$catalogue:3430" --network deploy_default --restart unless-stopped -v "$volume:/app/data" --env-file "$mail_env" -e ITHEURASIA_MAIL=1 -e ITHEURASIA_PUBLIC_URL=https://abitek.su:18443/itheurasia -e ITHEURASIA_SERVER_DEMO=1 -e ITHEURASIA_DEMO_DB_PATH=/app/data/app.sqlite -e NEXT_PUBLIC_ITHEURASIA_BASE_PATH=/itheurasia "$image" >/dev/null
started=1
for i in $(seq 1 30); do
  if docker exec "$proxy" wget -qO /dev/null http://itheurasia-app:3000/itheurasia/login; then break; fi
  sleep 1
done
docker exec "$proxy" wget -qO /dev/null http://itheurasia-app:3000/itheurasia/login
docker exec "$proxy" wget -qO /dev/null http://itheurasia-app:3000/itheurasia/api/demo/industries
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
if [[ "$old_catalogue" == "${name}-catalog-"* && "$old_catalogue" != "$catalogue" ]]; then docker stop "$old_catalogue" >/dev/null || true; fi
printf 'Published /itheurasia. Pilot remains itheurasia-site. Caddy backup: %s\n' "$backup"
