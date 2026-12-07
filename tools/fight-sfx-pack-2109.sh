#!/usr/bin/env bash
# 2.109: impact sounds for boss fights: your hits landing, hits glancing off armour, swings that miss,
# you getting hit, guards. Each is one recorded file from 0 A.D. (CC BY-SA 3.0, see web/sfx/LICENSE.txt),
# only converted to mono ogg, trimmed, faded and set to one loudness. Nothing is pitched, layered or synthesized.
#   git clone --depth 1 --filter=blob:none --sparse https://github.com/0ad/0ad /tmp/zad && cd /tmp/zad && git sparse-checkout set binaries/data/mods/public/audio/attack
set -e
Z=${Z:-/tmp/zad/binaries/data/mods/public/audio}; OUT=${OUT:-$(dirname "$0")/../web/sfx}
cat > /tmp/sfx2109.map <<MAP
g_hit0 $Z/attack/weapon/swordhit_11.ogg
g_hit1 $Z/attack/weapon/swordhit_13.ogg
g_hit2 $Z/attack/weapon/swordhit_15.ogg
g_hit3 $Z/attack/weapon/swordhit_16.ogg
g_weak0 $Z/attack/weapon/swordhit_17.ogg
g_weak1 $Z/attack/weapon/swordhit_18.ogg
g_weak2 $Z/attack/weapon/swordhit_19.ogg
g_deflect0 $Z/attack/impact/shield_metal_01.ogg
g_deflect1 $Z/attack/impact/shield_metal_02.ogg
g_deflect2 $Z/attack/impact/shield_metal_03.ogg
g_whiff0 $Z/attack/weapon/pike_attack_01.ogg
g_whiff1 $Z/attack/weapon/pike_attack_04.ogg
g_whiff2 $Z/attack/weapon/spear_attack_02.ogg
g_phit0 $Z/attack/impact/fleshimp_12.ogg
g_phit1 $Z/attack/impact/fleshstab_01.ogg
g_phit2 $Z/attack/impact/fleshstab_02.ogg
g_block0 $Z/attack/impact/shield_metal_04.ogg
g_block1 $Z/attack/impact/shield_metal_05.ogg
g_block2 $Z/attack/impact/shield_metal_06.ogg
g_pguard $Z/attack/impact/shield_metal_10.ogg
MAP
while read -r n src len ss; do
  [ -f "$src" ] || { echo "missing $src"; exit 1; }
  pk=$(ffmpeg -nostdin -hide_banner -nostats -i "$src" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB/\1/p')
  g=$(awk -v p="$pk" 'BEGIN{printf "%.2f", -1-p}')
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src"); len=${len:-$(awk -v d="$d" 'BEGIN{print (d>1.2)?1.2:d}')}
  af="volume=${g}dB,afade=t=out:st=$(awk -v l="$len" 'BEGIN{print (l>.3)?l-0.15:0}'):d=0.15"
  ffmpeg -nostdin -v error -y -i "$src" -t "$len" -af "$af" -ac 1 -ar 44100 -c:a libvorbis -q:a 4 "$OUT/$n.ogg"
done < /tmp/sfx2109.map
echo "packed $(wc -l < /tmp/sfx2109.map) sounds"
