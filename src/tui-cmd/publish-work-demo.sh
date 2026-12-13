#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/itheurasia-site"
archive=$1
release=$(mktemp -d releases/work-demo.XXXXXXXX)
tar -xzf "$archive" -C "$release"
docker build -t itheurasia-work:local "$release/work"
docker build --build-arg NEXT_PUBLIC_ITHEURASIA_BASE_PATH=/itheurasia-demo -f "$release/web/Dockerfile.site" -t itheurasia-demo:work "$release/web"
docker volume create itheurasia-demo-work-data >/dev/null
docker volume create itheurasia-demo-web-data >/dev/null
config=/srv/ctm/current/reverse-proxy/Caddyfile.kassir
backup="$HOME/itheurasia-site/backups/Caddyfile.work.$(date -u +%Y%m%d%H%M%S)"
cp "$config" "$backup"
old="itheurasia-demo-previous-$(date -u +%Y%m%d%H%M%S)"
renamed=0
started=0
rollback() {
 cp "$backup" "$config"
 docker exec deploy_reverse-proxy_1 caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
 if [[ "$started" == 1 ]]; then docker rm -f itheurasia-demo >/dev/null 2>&1 || true; fi
 if [[ "$renamed" == 1 ]]; then docker rename "$old" itheurasia-demo >/dev/null 2>&1 || true; docker start itheurasia-demo >/dev/null 2>&1 || true; fi
}
trap rollback ERR
if docker inspect itheurasia-work >/dev/null 2>&1; then echo 'Work service already exists, refusing to replace' >&2; exit 1; fi
docker run -d --name itheurasia-work --network deploy_default --restart unless-stopped -v itheurasia-demo-work-data:/data itheurasia-work:local >/dev/null
docker run --rm --user 0:0 -v itheurasia-demo-web-data:/app/data --entrypoint sh itheurasia-demo:work -c 'chown 10001:10001 /app/data'
docker rename itheurasia-demo "$old"
renamed=1
docker stop "$old" >/dev/null
docker run -d --name itheurasia-demo --network deploy_default --restart unless-stopped -v itheurasia-demo-web-data:/app/data -e ITHEURASIA_SERVER_DEMO=1 -e ITHEURASIA_DEMO_DB_PATH=/app/data/demo.sqlite -e ITHEURASIA_WORK_CATALOG_URL=http://itheurasia-work:3420 itheurasia-demo:work >/dev/null
started=1
for i in $(seq 1 40); do
 if docker exec deploy_reverse-proxy_1 wget -qO /dev/null http://itheurasia-demo:3000/itheurasia-demo/login && docker exec itheurasia-work python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3420/health')"; then break; fi
 sleep 1
done
docker exec deploy_reverse-proxy_1 wget -qO /dev/null http://itheurasia-demo:3000/itheurasia-demo/login
docker exec itheurasia-work python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3420/health')"
python3 - "$config" <<'PY'
import re,sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
s,n=re.subn(r'    basic_auth @itheurasia_demo \{\n[^\n]*\n    \}\n','',s)
if n!=1: raise SystemExit('Unexpected demo authentication configuration')
open(p,'w',encoding='utf-8').write(s)
PY
docker exec deploy_reverse-proxy_1 caddy validate --config /etc/caddy/Caddyfile >/dev/null
docker exec deploy_reverse-proxy_1 caddy reload --config /etc/caddy/Caddyfile >/dev/null
curl --silent --show-error --max-time 8 --noproxy abitek.su --connect-to abitek.su:18443:192.168.0.39:8443 --fail https://abitek.su:18443/itheurasia-demo/login -o /dev/null
trap - ERR
printf 'Published; previous demo container %s, Caddy backup %s\n' "$old" "$backup"
