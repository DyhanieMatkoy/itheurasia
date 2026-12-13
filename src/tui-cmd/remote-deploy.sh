#!/usr/bin/env bash
set -euo pipefail
target="${1:?target required}"
sha="${2:?sha required}"
[[ "$target" == demo || "$target" == pilot ]]
[[ "$sha" =~ ^[0-9a-f]{64}$ ]]
cd "$HOME/itheurasia-site"
archive="releases/${target}-${sha}.tar.gz"
[[ -f "$archive" ]]
printf '%s  %s\n' "$sha" "$archive" | sha256sum --check --status
work="releases/${target}-${sha}"
if [[ "$target" == demo ]]; then
    work=$(mktemp -d "$work.XXXXXXXX")
    echo "Demo release directory: $work"
else
    [[ ! -e "$work" ]] || { echo "Release already exists: $work" >&2; exit 1; }
    mkdir -m 700 "$work"
fi
tar -xzf "$archive" -C "$work"
image="itheurasia-site:${target}-${sha:0:16}"
if [[ "$target" == demo ]]; then
    docker build -t "$image-project-catalog" "$work/project-catalog"
    docker build -f "$work/source/Dockerfile.site" -t "$image" "$work/source"
else
    docker build -t "$image" "$work/source"
fi
bash "$work/activate.sh" "$image"
