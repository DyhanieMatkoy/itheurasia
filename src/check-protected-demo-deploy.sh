#!/usr/bin/env bash
# Run only against an empty, disposable Linux Docker daemon.
set -euo pipefail
umask 077
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
activate="$root/src/activate-itheurasia-demo-update.sh"
image=itheurasia-site:demo-1111111111111111
bad=itheurasia-site:demo-2222222222222222
DB=/var/lib/itheurasia-demo/demo.sqlite
export DOCKER_HOST="${ITHEURASIA_ISOLATED_DOCKER_HOST:?Set an explicit, disposable Docker socket}"
[[ "$DOCKER_HOST" =~ ^unix:///tmp/[^[:space:]]+/docker\.sock$ && -S "${DOCKER_HOST#unix://}" ]]
unset DOCKER_CONTEXT
[[ -z "$(docker ps -aq)" && -z "$(docker volume ls -q)" ]]
! docker network inspect deploy_default >/dev/null 2>&1 || { echo "Test network already exists" >&2; exit 1; }
docker network create deploy_default >/dev/null

stage=$(mktemp -d)
export HOME="$stage"
export CURL_CA_BUNDLE="$stage/tls/cert.pem"
export PATH="$stage/bin:$PATH"
mkdir "$stage/tls" "$stage/bin" "$stage/itheurasia-site"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=abitek.su -addext subjectAltName=DNS:abitek.su \
    -keyout "$stage/tls/key.pem" -out "$CURL_CA_BUNDLE" >/dev/null 2>&1
printf '%036d\n' 0 >"$HOME/itheurasia-site/.demo-access"
printf '%048d\n' 1 >"$HOME/itheurasia-site/.demo-operator-password"
echo 481502 >"$HOME/itheurasia-site/.demo-verify-code"

pwd_file="$HOME/itheurasia-site/.demo-access"
hash=$(docker run --rm --network none caddy:2-alpine caddy hash-password --plaintext "$(cat "$pwd_file")")
cat >"$stage/tls/Caddyfile" <<EOF
{
    auto_https disable_redirects
    admin off
}
https://abitek.su:8443 {
    tls /stage/cert.pem /stage/key.pem
    @itheurasia_demo {
        host abitek.su
        path /itheurasia-demo /itheurasia-demo/*
    }
    basic_auth @itheurasia_demo {
        demo $hash
    }
    reverse_proxy @itheurasia_demo itheurasia-demo:3000
}
EOF
docker run -d --name test-caddy --network deploy_default --mount "type=bind,source=$stage/tls,target=/stage,readonly" \
    caddy:2-alpine caddy run --config /stage/Caddyfile >/dev/null
export DEMO_TEST_CADDY
DEMO_TEST_CADDY=$(docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' test-caddy)
cat >"$stage/bin/curl" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
args=()
for arg in "$@"; do
    case "$arg" in
        abitek.su:18443:192.168.0.39:8443) args+=("abitek.su:18443:$DEMO_TEST_CADDY:8443");;
        https://abitek.su:18443/itheurasia-demo*) args+=("$arg");;
        *://*) echo "Unexpected test URL" >&2; exit 1;;
        *) args+=("$arg");;
    esac
done
exec /usr/bin/curl --noproxy abitek.su --resolve "abitek.su:18443:$DEMO_TEST_CADDY" "${args[@]}"
EOF
chmod 700 "$stage/bin/curl"

# Build the same image as the release, or reuse the image explicitly loaded in this disposable daemon.
if ! docker image inspect "$image" >/dev/null 2>&1; then
    docker build -t "$image" "$root/src/itheurasia-demo"
fi
if [[ "${ITHEURASIA_TEST_LEGACY:-}" == 1 ]]; then
    docker run -d --name itheurasia-demo --network deploy_default --restart unless-stopped \
        -e ITHEURASIA_SERVER_DEMO=1 -e ITHEURASIA_DEMO_DB_PATH=/tmp/legacy/demo.sqlite "$image" node server.js >/dev/null
else
    docker run -d --name itheurasia-demo --network deploy_default --restart unless-stopped node:24-alpine \
        node -e 'require("http").createServer((req,res)=>res.end(`<script src="/itheurasia-demo/_next/static/legacy.js"></script>`)).listen(3000)' >/dev/null
fi
tries=0
until curl -sf --connect-to abitek.su:18443:192.168.0.39:8443 --user "demo:$(cat "$pwd_file")" \
        https://abitek.su:18443/itheurasia-demo/login >/dev/null; do
    (( ++tries < 30 ))
    sleep 1
done
publish() {
    if [[ -z "${ITHEURASIA_TEST_RELEASE_ARCHIVE:-}" ]]; then
        bash "$activate" "$image"
    else
        local sha
        sha=$(sha256sum "$ITHEURASIA_TEST_RELEASE_ARCHIVE" | cut -d ' ' -f 1)
        mkdir -p "$HOME/itheurasia-site/releases"
        cp -- "$ITHEURASIA_TEST_RELEASE_ARCHIVE" "$HOME/itheurasia-site/releases/demo-$sha.tar.gz"
        bash "$root/src/tui-cmd/remote-deploy.sh" demo "$sha"
    fi
}
if [[ "${ITHEURASIA_TEST_LEGACY:-}" == 1 ]]; then
    if publish; then echo "Activated with unmigrated legacy data" >&2; exit 1; fi
    docker exec itheurasia-demo node -e '
      (async () => {
      const origin = "http://127.0.0.1:3000";
      const response = await fetch(origin + "/itheurasia-demo/api/demo/auth", {method:"POST",
        headers:{origin,"content-type":"application/json"}, body:JSON.stringify({action:"preset",role:"founder"})});
      if (!response.ok) throw Error(await response.text());
      const db = new (require("node:sqlite").DatabaseSync)(process.env.ITHEURASIA_DEMO_DB_PATH);
      db.exec("CREATE TABLE legacy_probe(marker TEXT)");
      db.prepare("INSERT INTO legacy_probe VALUES (?)").run("prior demo data");
      })().catch(error => { console.error(error); process.exitCode = 1; });
    ' >/dev/null
    docker update --restart=no itheurasia-demo >/dev/null
    docker stop itheurasia-demo >/dev/null
    mkdir "$stage/legacy"
    docker cp itheurasia-demo:/tmp/legacy/. "$stage/legacy"
    docker run --rm --network none --user "$(id -u):$(id -g)" \
        --mount "type=bind,source=$stage/legacy,target=/legacy" "$image" \
        node /app/demo-snapshot.mjs backup /legacy/demo.sqlite >"$stage/import.sqlite"
    bash "$activate" import "$image" "$stage/import.sqlite"
    bash "$activate" cutover "$image"
    docker exec itheurasia-demo node -e '
      const db = new (require("node:sqlite").DatabaseSync)(process.argv[1]);
      if (db.prepare("SELECT marker FROM legacy_probe").get().marker !== "prior demo data") process.exit(1);
    ' "$DB"
else
    publish
fi
bash "$activate" check
id=$(docker inspect --format '{{.Id}}' itheurasia-demo)
[[ "$(docker port itheurasia-demo)" == "" ]]
docker exec itheurasia-demo sh -ec '
    [ "$(id -u)" = 10001 ]
    [ "$(stat -c %u:%g:%a "${1%/*}")" = 10001:10001:700 ]
    [ "$(stat -c %u:%g:%a "$1")" = 10001:10001:600 ]
' sh "$DB"
docker exec test-caddy sh -ec '
    if wget -SO /dev/null --header="Host: abitek.su:18443" http://itheurasia-demo:3000/itheurasia-demo/api/demo/auth 2>/tmp/direct-status; then exit 1; fi
    grep -q "401 Unauthorized" /tmp/direct-status
    if wget -T 3 -qO /dev/null http://itheurasia-demo:3001/itheurasia-demo/login; then exit 1; fi
'

record() {
    docker exec -u 10001:10001 itheurasia-demo node -e '
      const db = new (require("node:sqlite").DatabaseSync)(process.argv[1]);
      db.exec("CREATE TABLE IF NOT EXISTS release_probe(value TEXT NOT NULL)");
      if (process.argv[2]) db.prepare("INSERT INTO release_probe VALUES (?)").run(process.argv[2]);
      else console.log(db.prepare("SELECT value FROM release_probe ORDER BY rowid").all().map(row => row.value).join(","));
    ' "$DB" "${1:-}"
}
record before
snapshot=$(bash "$activate" backup)
record after
bash "$activate" "$image"
[[ "$(record)" == before,after ]]
rollback=$(docker inspect --format '{{.Name}}' "$id")
bash "$activate" rollback "${rollback#/}"
[[ "$(docker inspect --format '{{.Id}}' itheurasia-demo)" == "$id" && "$(record)" == before,after ]]

printf 'FROM %s\nCMD ["node", "-e", "process.exit(1)"]\n' "$image" | docker build --network none -t "$bad" - >/dev/null
if bash "$activate" "$bad"; then echo "Bad release unexpectedly succeeded" >&2; exit 1; fi
[[ "$(docker inspect --format '{{.Id}}' itheurasia-demo)" == "$id" && "$(record)" == before,after ]]
bash "$activate" check

if bash "$activate" restore "$snapshot"; then echo "Restored a live database" >&2; exit 1; fi
docker stop itheurasia-demo >/dev/null
printf broken >"$stage/bad.sqlite"
if bash "$activate" restore "$stage/bad.sqlite"; then echo "Restored a broken snapshot" >&2; exit 1; fi
bash "$activate" restore "$snapshot"
docker start itheurasia-demo >/dev/null
bash "$activate" check
[[ "$(record)" == before ]]
echo "Isolated Docker/Caddy activation, network and file permissions, rollback on failure, manual rollback, backup and restore passed."
