#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/itheurasia-site"
name=itheurasia-pilot-check
volume=itheurasia-pilot-check-data
docker volume create "$volume" >/dev/null
start() {
    local options=(
        --name "$name" --network none --cap-drop ALL --security-opt no-new-privileges:true
        -v "$volume:/app/data" -e PILOT_DB_PATH=/app/data/pilot.sqlite
        -e PILOT_PUBLIC_ORIGIN=https://abitek.su:18443
        -e PILOT_INVITE_CODE=stage-invitation -e PILOT_OPERATOR_PASSWORD=stage-secret
        -e SMTP_HOST=127.0.0.1 -e SMTP_USER=sender@example.invalid
        -e SMTP_PASS=stage-no-mail -e SMTP_TO=recipient@example.invalid
    )
    docker run -d "${options[@]}" itheurasia-site:pilot >/dev/null
    for i in {1..15}; do
        if docker exec "$name" node -e 'fetch("http://127.0.0.1:3000/itheurasia", { headers: {"accept-language":"ru"}}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'; then
            return
        fi
        sleep 1
    done
    docker logs --tail 30 "$name"
    return 1
}
start
docker cp check-pilot.mjs "$name:/tmp/check-pilot.mjs"
docker exec "$name" node /tmp/check-pilot.mjs
docker stop -t 3 "$name" >/dev/null
docker rm "$name" >/dev/null
start
docker cp check-pilot.mjs "$name:/tmp/check-pilot.mjs"
docker exec "$name" node /tmp/check-pilot.mjs after-restart
docker stop -t 3 "$name" >/dev/null
docker rm "$name" >/dev/null
docker volume rm "$volume" >/dev/null
