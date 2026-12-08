#!/bin/sh
# Boss-fight music (2.125). Sources are in the FreePD collection (github.com/0lhi/freepd, CC0 1.0).
# Usage: tools/boss-music-pack-2125.sh <freepd checkout>   Converts each to stereo Opus-in-ogg 64k, max 120 s, 1.5 s fade in, 4 s fade out.
set -e; S="$1"; O="$(dirname "$0")/../web/music"
pack() { # name source
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$S/$2"); t=$(awk -v d="$d" 'BEGIN{print (d>120)?120:d}')
  ffmpeg -y -v error -i "$S/$2" -t "$t" -af "afade=t=in:d=1.5,afade=t=out:st=$(awk -v t="$t" 'BEGIN{print t-4}'):d=4,loudnorm=I=-20:TP=-2" -map_metadata -1 -c:a libopus -b:a 64k "$O/$1.ogg"
}
pack somnus "Epic/Strength of the Titans.mp3"
pack morrow "Electronic/Chronos.mp3"
pack leviathan "Horror/The Abyss.mp3"
pack grothmar "Epic/Ancient Rite.mp3"
pack wraith "Horror/Nightmare.mp3"
pack hydra "Epic/The Enemy.mp3"
pack veil "Horror/Mysterious Lights.mp3"
pack withering "Epic/Black Knight.mp3"
