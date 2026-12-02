#!/bin/sh
# Blast Drop's winners' break-up before the Chaos Lab 2 build-up (2026-11-26): a winner cracks
# with light and flies apart at once (0.07 s), the burst sound plays as the cascade starts and
# the build sound is 1.04 s. Puts back the rig, the code, the sprite, the builder and the tool
# settings.
#   sh restore.sh
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/../../.." && pwd)"
TOOLS="$(cd "$APP/../../../tools" && pwd)"
ART="$(cd "$APP/../../../art-review/blast-shaft" && pwd)"
cp "$HERE"/bsShatter/* "$APP/static/assets/spines/bsShatter/"
cp "$HERE"/audio/* "$APP/static/assets/audio/"
cp "$HERE/SymbolShatter.svelte" "$HERE/TumbleSymbol.svelte" "$APP/src/components/"
cp "$HERE/constants.ts" "$HERE/bookEventHandlerMap.ts" "$APP/src/game/"
cp "$HERE/build_shatter.py" "$ART/"
cp "$HERE/bs-heavy.py" "$TOOLS/audio-pipeline/"
cp "$HERE/master-audio.js" "$TOOLS/"
cp "$HERE/games/sfx_bs_win_build.mp3" "$TOOLS/audio-pipeline/games/blast-shaft/"
# the manifest's note of the stretch (its duration is read by bs-heavy.py's measure only)
python3 - "$TOOLS/audio-pipeline/manifest-blast-shaft.json" <<'PY'
import json, sys
p = sys.argv[1]; m = json.load(open(p))
for e in m["sounds"]:
    if e["name"] == "sfx_bs_win_build":
        e["duration"] = 1.04; e.pop("review_2026_11_26_fuse", None)
json.dump(m, open(p, "w"), indent="\t", ensure_ascii=False)
PY
sed -i '' 's#round6/parts/win_a_build_fuse.mp3#round6/parts/win_a_build.mp3#' "$TOOLS/audio-pipeline/bs-heavy.py"
echo "restored: the winners' break-up as before the build-up"
