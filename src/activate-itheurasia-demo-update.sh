#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd "$HOME/itheurasia-site"

name=itheurasia-demo
volume=itheurasia-protected-demo-data
db=/var/lib/itheurasia-demo/demo.sqlite
label=su.abitek.itheurasia.protected-demo
origin=https://abitek.su:18443
base="$origin/itheurasia-demo"
backups="$PWD/demo-backups"
[[ ! -L "$backups" ]]
mkdir -p -m 700 -- "$backups"
[[ -O "$backups" && "$(stat -c %a "$backups")" == 700 ]]
exec 9>"$backups/.lock"
flock -n 9 || { echo "Another demo maintenance command is running" >&2; exit 1; }

fail() { echo "$*" >&2; exit 1; }
image_id() {
    [[ "$1" =~ ^itheurasia-site:demo-[a-f0-9]{16}$ ]] || fail "Invalid demo image tag"
    docker image inspect --format '{{.Id}}' "$1"
}
managed() {
    [[ "$(docker inspect --format '{{index .Config.Labels "su.abitek.itheurasia.protected-demo"}}' "$1")" == 1 ]] || return 1
    [[ "$(docker inspect --format '{{range .Mounts}}{{.Name}}:{{.Destination}}{{println}}{{end}}' "$1")" == "$volume:${db%/*}" ]]
}
check_volume() {
    [[ "$(docker volume inspect --format '{{.Driver}}:{{index .Labels "su.abitek.itheurasia.protected-demo"}}:{{len .Options}}' "$volume")" == local:1:0 ]] ||
        fail "Expected dedicated local demo volume"
}
offline() {
    local writers
    writers=$(docker ps -q --filter "volume=$volume")
    [[ -z "$writers" ]] || fail "Stop all containers using the demo volume before this operation"
}
helper() {
    docker run --rm "$@" --network none --cap-drop ALL --security-opt no-new-privileges:true \
        --mount "type=volume,source=$volume,target=${db%/*},volume-nocopy" "$image" node /app/demo-snapshot.mjs "$operation" "$db"
}
storage_status() {
    docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges:true \
        --mount "type=volume,source=$volume,target=${db%/*},volume-nocopy" "$image" sh -ec '
        [ "$(stat -c %u:%g:%a "$1")" = 10001:10001:700 ]
        if [ -e "$1/demo.sqlite" ]; then
            [ ! -L "$1/demo.sqlite" ] && [ "$(stat -c %u:%g:%a "$1/demo.sqlite")" = 10001:10001:600 ]
            echo present
        else
            [ ! -e "$1/demo.sqlite-wal" ] && [ ! -e "$1/demo.sqlite-shm" ] && [ ! -e "$1/demo.sqlite-journal" ]
            echo empty
        fi' sh "${db%/*}"
}
init_volume() {
    if ! docker volume inspect "$volume" >/dev/null 2>&1; then
        local labels=(--label "$label=1")
        if [[ -n "${initial_source:-}" ]]; then labels+=(--label "$label.initial-source=$initial_source"); fi
        docker volume create "${labels[@]}" "$volume" >/dev/null
    fi
    check_volume
    offline
    docker run --rm --network none --user 0:0 --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE \
        --security-opt no-new-privileges:true --mount "type=volume,source=$volume,target=${db%/*},volume-nocopy" \
        "$image" sh -ec '
        if [ "$(stat -c %u:%g:%a "$1")" = 10001:10001:700 ]; then exit 0; fi
        [ -z "$(ls -A "$1")" ]
        chmod 700 "$1"
        chown 10001:10001 "$1"' sh "${db%/*}"
}
snapshot() {
    local tmp final
    tmp=$(mktemp "$backups/.snapshot.XXXXXXXX")
    final="$backups/$1-$(date -u +%Y%m%dT%H%M%SZ)-${tmp##*.}.sqlite"
    if ! operation=backup helper >"$tmp" || ! test -s "$tmp"; then
        rm -f -- "$tmp"
        fail "The SQLite snapshot failed"
    fi
    sync "$tmp"
    mv -T -- "$tmp" "$final"
    sync "$backups"
    echo "$final"
}
load_access() {
    local file
    for file in .demo-access .demo-operator-password .demo-verify-code; do
        [[ -f "$file" && ! -L "$file" && -O "$file" && "$(stat -c %a "$file")" == 600 ]] ||
            fail "$file must be a regular file owned by the deployment user (0600)"
    done
    edge=$(<.demo-access)
    operator=$(<.demo-operator-password)
    code=$(<.demo-verify-code)
    [[ "$edge" =~ ^[a-f0-9]{36,128}$ && "$operator" =~ ^[a-f0-9]{48,128}$ && "$edge" != "$operator" &&
       "$code" =~ ^[0-9]{6}$ && "$code" != 123456 ]] || fail "Invalid protected demo credentials"
}
curl_edge() {
    curl --silent --show-error --max-time 8 --noproxy abitek.su --connect-to abitek.su:18443:192.168.0.39:8443 "$@"
}
authed() {
    printf 'user = "demo:%s"\n' "$edge" | curl_edge --config - "$@"
}
edge_closed() {
    local path status
    for path in '' /login /register /api/demo/auth /api/demo/projects /api/demo/monetization /api/demo/requests /_next/static/demo-smoke.js; do
        status=$(curl_edge -o /dev/null -w '%{http_code}' "$base$path") || return 1
        [[ "$status" == 401 ]] || return 1
    done
}
login_markup() {
    authed --fail "$base/login" | sed -nE 's|.*src="(/itheurasia-demo/_next/static/[^"?# ]+\.js)".*|\1|p'
}
smoke() {
    local asset data status
    for _ in {1..15}; do
        if data=$(authed --fail "$base/api/demo/auth" 2>/dev/null) &&
           [[ "$data" == *'"user":null'* && "$data" == *'"protectedDemo":true'* ]] &&
           asset=$(login_markup | sed -n '1p') && [[ -n "$asset" ]] &&
           authed --fail -o /dev/null "$origin$asset"; then
            edge_closed || return 1
            status=$(curl_edge -o /dev/null -w '%{http_code}' "$origin$asset") || return 1
            [[ "$status" == 401 ]] && return 0
            return 1
        fi
        sleep 1
    done
    return 1
}
restart_policy() {
    local policy
    policy=$(docker inspect --format '{{.HostConfig.RestartPolicy.Name}}' "$1")
    case "$policy" in no|unless-stopped|always) echo "$policy";; *) fail "Unexpected demo restart policy";; esac
}

mode=${1:-}
name_after_interrupt="$backups/switch.state"
if [[ -e "$name_after_interrupt" && "$mode" != check ]]; then
    fail "Unfinished demo switch. Inspect $name_after_interrupt before continuing."
fi

case "$mode" in
    backup)
        managed "$name" || fail "Backup requires the managed demo container"
        check_volume
        image=$(docker inspect --format '{{.Image}}' "$name")
        [[ "$(storage_status)" == present ]] || fail "Demo database is missing"
        snapshot manual
        exit
        ;;
    restore)
        [[ -f "${2:-}" ]] || fail "Usage: $0 restore SNAPSHOT"
        managed "$name" || fail "Restore requires the managed demo container"
        check_volume
        offline
        image=$(docker inspect --format '{{.Image}}' "$name")
        snapshot before-restore
        operation=restore helper -i <"$2"
        echo "Snapshot restored. Start the demo and run the check command."
        exit
        ;;
    import)
        [[ -f "${3:-}" ]] || fail "Usage: $0 import IMAGE SNAPSHOT"
        image=$(image_id "$2")
        init_volume
        [[ "$(storage_status)" == empty ]] || fail "Import requires an empty demo volume"
        operation=restore helper -i <"$3"
        exit
        ;;
    check)
        load_access
        smoke
        echo "Protected demo verified"
        exit
        ;;
esac

load_access
edge_closed || fail "Existing Caddy route did not require Basic Auth on all demo paths"
if [[ "$mode" != cutover ]]; then
    [[ -n "$(login_markup)" ]] || fail "Existing Caddy route did not serve the demo login with these credentials"
fi

previous="itheurasia-demo-rollback-$(date -u +%Y%m%dT%H%M%SZ)-$$"
old=$(docker inspect --format '{{.Id}}' "$name")
policy=$(restart_policy "$old")
running=$(docker inspect --format '{{.State.Running}}' "$old")
if [[ "$mode" == cutover ]]; then
    [[ "$running" == false && "$policy" == no ]] || fail "Cutover requires the legacy demo stopped with restart disabled"
else
    [[ "$running" == true ]] || fail "The existing demo must be running"
fi

if [[ "${1:-}" == rollback ]]; then
    target="${2:?rollback container required}"
    [[ "$target" =~ ^itheurasia-demo-rollback-[0-9]{8}T[0-9]{6}Z-[0-9]+$ ]] || fail "Invalid demo rollback container"
    managed "$old" && managed "$target" || fail "Manual rollback requires two managed demo releases"
    [[ "$(docker inspect --format '{{.State.Status}}' "$target")" == exited ]] || fail "Rollback container must be stopped"
    image=$(docker inspect --format '{{.Image}}' "$old")
    check_volume
else
    if [[ "$mode" == cutover ]]; then image=$(image_id "${2:?demo image required}"); else image=$(image_id "${1:?demo image required}"); fi
    if managed "$old"; then
        [[ "$mode" != cutover ]] || fail "Use normal activation for a managed demo"
        check_volume
        [[ "$(storage_status)" == present ]] || fail "Expected existing persistent demo database"
    elif [[ "$mode" == cutover ]]; then
        check_volume
        [[ "$(storage_status)" == present ]] || fail "Import a verified legacy snapshot before cutover"
    else
        mount_count=$(docker inspect --format '{{len .Mounts}}' "$old")
        [[ "$mount_count" == 0 ]] || fail "Legacy demo has mounts. Establish database provenance and plan a separate offline cutover."
        legacy_db=$(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$old" | sed -n 's/^ITHEURASIA_DEMO_DB_PATH=//p')
        legacy_diff=$(docker diff "$old")
        [[ -z "$legacy_db" ]] && ! grep -qiE '\.(sqlite3?|db)(-(wal|shm|journal))?$' <<<"$legacy_diff" ||
            fail "Legacy demo may have a database. Stop it and import a verified snapshot for offline cutover."
        initial_source=$old
        init_volume
        volume_source=$(docker volume inspect --format '{{index .Labels "su.abitek.itheurasia.protected-demo.initial-source"}}' "$volume")
        [[ "$volume_source" == "$initial_source" ]] ||
            fail "The dedicated volume was not provisioned from this legacy container. Review its provenance before cutover."
        storage_status >/dev/null
    fi
fi

candidate_id=
write_state() {
    local state
    state=$(mktemp "$backups/.switch.XXXXXXXX")
    printf 'previous-id=%s\nprevious-name=%s\nprevious-policy=%s\nprevious-running=%s\ncandidate-id=%s\nrollback-target=%s\n' \
        "$old" "$previous" "$policy" "$running" "$candidate_id" "${target:-}" >"$state"
    sync "$state"
    mv -T -- "$state" "$name_after_interrupt"
    sync "$backups"
}
recover() {
    local status=$?
    trap - EXIT INT TERM
    if (( status != 0 )); then
        set +e
        echo "Demo activation failed. Recovering previous container $old." >&2
        if [[ -n "$candidate_id" ]]; then
            if [[ "$(docker inspect --format '{{.State.Running}}' "$candidate_id")" == true ]]; then
                docker stop -t 15 "$candidate_id" >/dev/null || exit "$status"
            fi
            if [[ "$mode" == rollback ]]; then
                docker update --restart=no "$candidate_id" >/dev/null || exit "$status"
                if [[ "$(docker inspect --format '{{.Name}}' "$candidate_id")" != "/$target" ]]; then
                    docker rename "$candidate_id" "$target" || exit "$status"
                fi
            else
                docker rm "$candidate_id" >/dev/null || exit "$status"
            fi
        fi
        if [[ "$(docker inspect --format '{{.Name}}' "$old")" != "/$name" ]]; then
            docker rename "$old" "$name" || { echo "Manual recovery required for $old" >&2; exit "$status"; }
        fi
        docker update --restart="$policy" "$old" >/dev/null || exit "$status"
        if [[ "$running" == true ]]; then
            docker start "$old" >/dev/null || { echo "Manual start required for $old" >&2; exit "$status"; }
            if managed "$old"; then
                smoke || { echo "Previous release started but failed the protected smoke check" >&2; exit "$status"; }
            else
                local ready=no
                for _ in {1..10}; do
                    if [[ -n "$(login_markup 2>/dev/null)" ]]; then ready=yes; break; fi
                    sleep 1
                done
                if [[ "$ready" != yes ]] || ! edge_closed; then
                    echo "Previous legacy release started but failed the HTTPS smoke check" >&2
                    exit "$status"
                fi
            fi
        fi
        rm -f -- "$name_after_interrupt"
    fi
    exit "$status"
}
write_state
trap recover EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
docker update --restart=no "$old" >/dev/null
if [[ "$running" == true ]]; then docker stop -t 15 "$old" >/dev/null; fi
offline
status=$(storage_status)
if [[ "$status" == present ]]; then snapshot before-release; fi
docker rename "$old" "$previous"

if [[ "${1:-}" == rollback ]]; then
    candidate_id=$(docker inspect --format '{{.Id}}' "$target")
    write_state
    docker rename "$candidate_id" "$name"
else
    export ITHEURASIA_SERVER_DEMO=1 ITHEURASIA_DEMO_DB_PATH="$db" ITHEURASIA_DEMO_ORIGIN="$origin"
    export ITHEURASIA_DEMO_EDGE_PASSWORD="$edge" ITHEURASIA_DEMO_OPERATOR_PASSWORD="$operator" ITHEURASIA_DEMO_VERIFY_CODE="$code"
    candidate_id=$(docker create --name "$name" --label "$label=1" --restart=no --network deploy_default --init \
        --security-opt no-new-privileges:true --cap-drop ALL --log-opt max-size=10m --log-opt max-file=3 \
        --mount "type=volume,source=$volume,target=${db%/*},volume-nocopy" \
        -e ITHEURASIA_SERVER_DEMO -e ITHEURASIA_DEMO_DB_PATH -e ITHEURASIA_DEMO_ORIGIN \
        -e ITHEURASIA_DEMO_EDGE_PASSWORD -e ITHEURASIA_DEMO_OPERATOR_PASSWORD -e ITHEURASIA_DEMO_VERIFY_CODE "$image")
    write_state
    unset ITHEURASIA_DEMO_EDGE_PASSWORD ITHEURASIA_DEMO_OPERATOR_PASSWORD ITHEURASIA_DEMO_VERIFY_CODE
fi
docker start "$candidate_id" >/dev/null
smoke || fail "Protected HTTPS/SQLite smoke check failed"
[[ "$(storage_status)" == present ]] || fail "Persistent database was not created with the expected permissions"
docker update --restart=unless-stopped "$candidate_id" >/dev/null
trap - EXIT INT TERM
rm -- "$name_after_interrupt"
echo "Demo verified. Previous container: $previous"
