#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
release="$(mktemp -d)"
trap 'rm -rf "$release"' EXIT
mkdir -p "$release/public"
cp "$root"/cloud/{index.js,identity.cjs,family.cjs,progress.cjs,ydb-progress-store.cjs,ydb-family-store.cjs,http.cjs,accounts.cjs,learning-state.js,daily-quest.js,reminders.cjs,package.json} "$release/"
cp "$root"/{app.js,content.js,olympiads.js,style.css,icon.svg} "$release/public/"
cp "$root"/cloud/{family-ui.js,reminders-ui.js,appearance.js,study.html,manifest.webmanifest,pilot-sw.js} "$release/public/"
python3 - "$release/public" <<'PY'
from PIL import Image, ImageDraw
from pathlib import Path
import sys
out=Path(sys.argv[1])
for n in (192,512):
 im=Image.new("RGB",(n,n),"#7151cc")
 d=ImageDraw.Draw(im)
 p=[(.50,.16),(.59,.39),(.84,.50),(.59,.60),(.50,.84),(.40,.60),(.16,.50),(.40,.39)]
 d.polygon([(round(x*n),round(y*n)) for x,y in p],fill="#fff7ce")
 d.ellipse((round(n*.742),round(n*.22),round(n*.835),round(n*.313)),fill="#fbce58")
 im.save(out/f"icon-{n}.png")
PY
python3 "$root/cloud/launch-art.py" "$release/public"
if [[ -f "$root/preview/build.py" ]]; then
 cat "$root/preview/interface-polish.css" >> "$release/public/style.css"
 python3 "$root/preview/build.py" "$release/public/preview"
 python3 "$root/preview/build.py" "$release/public/learning-v9" --family
 cp "$release/public/learning-v9/index.html" "$release/public/study.html"
 bash "$root/preview/pet-room/build-compat.sh" "$release/room-compat"
 python3 - "$root/preview/pet-room" "$release/public" <<'PYROOM'
from pathlib import Path
from shutil import copyfile
import sys
src,dst=map(Path,sys.argv[1:])
for route, mode, study, sound, label in [
 ('pet-room','family','/study','/learning-v9/sound.js','Гардероб и миссии домика сохраняются на этом устройстве'),
 ('preview/pet-room','preview','/preview/','/preview/sound.js','Закрытая тестовая копия')
]:
 out=dst/route
 out.mkdir(parents=True,exist_ok=True)
 html=(src/'index.html').read_text().replace('__ROOM_MODE__',mode).replace('__STUDY_URL__',study).replace('__SOUND_URL__',sound).replace('__ROOM_LABEL__',label)
 (out/'index.html').write_text(html)
 for f in ('room.css','room.js','room-theme.js','missions.js','pet-model-three.js','three-LICENSE.txt'):
  copyfile(src/f,out/f)
 for f in ('room.js','room-theme.js','pet-model-lite.js','daily-quest.js','food-missions.js'):
  copyfile(dst.parent/'room-compat'/f,out/f)
PYROOM
 rm -rf "$release/room-compat"
fi
out="${1:-$PWD/ostrova-android-pilot.zip}"
[[ "$out" = /* ]] || out="$PWD/$out"
(cd "$release"; zip -q -r "$out" .)
