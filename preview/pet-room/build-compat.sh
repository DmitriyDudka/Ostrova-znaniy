#!/usr/bin/env bash
set -euo pipefail
out="$(realpath -m "$1")"
cd "$(dirname "$0")"
esbuild="./node_modules/.bin/esbuild"
if [[ ! -x "$esbuild" ]]; then npm ci --cache /tmp/plusha-npm-cache --no-audit --no-fund; fi
mkdir -p "$out"
for f in room room-theme pet-model food-missions; do
 dest="$f"; [[ "$f" != pet-model ]] || dest=pet-model-lite
 "$esbuild" "$f.js" --target=chrome60 --outfile="$out/$dest.js" --log-level=warning
done

"$esbuild" "../../cloud/daily-quest.js" --target=chrome60 --outfile="$out/daily-quest.js" --log-level=warning
