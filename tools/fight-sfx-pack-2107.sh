#!/usr/bin/env bash
# 2.107: every boss-fight sound (g_ m_ l_ t_ w_ h_ v_ x_) is one recorded file from an open sound library,
# used as it is: only converted to mono ogg, trimmed to length, faded out at the cut and set to one loudness.
# Nothing is pitched, layered or mixed. Sources and licences: web/sfx/LICENSE.txt.
#   Z = 0 A.D. by Wildfire Games (CC BY-SA 3.0): git clone --depth 1 https://github.com/0ad/0ad /tmp/zad (sparse: binaries/data/mods/public/audio)
#   F = Flare, fantasycore mod (CC BY-SA 3.0): git clone --depth 1 https://github.com/flareteam/flare-game /tmp/flare
#   K = CC0 packs from opengameart.org and Kenney via github.com/novincode/atomcut-library -> /tmp/atomcut/packs
set -e
Z=${Z:-/tmp/zad/binaries/data/mods/public/audio}; F=${F:-/tmp/flare/mods/fantasycore/soundfx}; K=${K:-/tmp/atomcut/packs}
OUT=${OUT:-$(dirname "$0")/../web/sfx}
CR=$K/opengameart-80-cc0-creature-sfx/audio; CR2=$K/opengameart-80-cc0-creture-sfx-2/audio
BF=$K/opengameart-75-cc0-breaking-falling-hit-sfx/audio; S100=$K/opengameart-100-cc0-sfx/audio
KI=$K/kenney-impact-sounds/audio; KR=$K/kenney-rpg-audio/audio; WA=$K/opengameart-40-cc0-water-splash-slime-sfx/audio
MG=$K/opengameart-magic-spell-sfx/audio; DV=$K/opengameart-dialog-vocal-samples/audio; TS=$K/opengameart-fantasy-sound-effects-tinysized-sfx/audio
WS=$K/opengameart-8-wet-squish-slurp-impacts/audio; WD=$K/opengameart-35-wooden-crackshitsdestructions/audio
MW=$K/opengameart-100-cc0-metal-and-wood-sfx/audio; RS=$K/opengameart-random-sfx/audio; IR=$K/impacts-risers/audio
# name  source  [max seconds]  [start]
cat > /tmp/sfx2107.map <<MAP
g_roar $Z/actor/fauna/attack/lion3.ogg
g_roar2 $Z/actor/fauna/attack/lion1.ogg
g_roarbig $Z/actor/fauna/animal/lion_attack2.ogg 4
g_wake $CR/monster-04.m4a
g_breath $CR/monster-07.m4a
g_growl0 $CR2/roar-04.m4a
g_growl1 $CR2/roar-06.m4a
g_growl2 $CR/roar-01.m4a
g_snore $CR2/snore-02.m4a
g_step0 $CR2/stomp-01.m4a
g_step1 $BF/bfh1-rock-hit-01.m4a
g_step2 $KI/impact-mining-000.m4a
g_boom0 $Z/attack/impact/siegeprojectilehit_01.ogg
g_boom1 $Z/attack/impact/siegeprojectilehit_02.ogg
g_boom2 $Z/attack/impact/siegeprojectilehit_03.ogg
g_grind0 $BF/bfh1-rock-falling-01.m4a
g_grind1 $BF/bfh1-rock-falling-02.m4a
g_whoosh $IR/whoosh-low.wav
g_crumble0 $BF/bfh1-rock-breaking-01.m4a
g_crumble1 $BF/bfh1-rock-breaking-02.m4a
g_crumble2 $BF/bfh1-rock-breaking-03.m4a
g_rocks0 $BF/bfh1-rock-falling-03.m4a
g_rocks1 $BF/bfh1-rock-falling-04.m4a
g_clang0 $Z/attack/weapon/swordhit_10.ogg
g_clang1 $Z/attack/weapon/swordhit_12.ogg
g_clang2 $Z/attack/weapon/swordhit_14.ogg
g_swish0 $Z/attack/weapon/sword_attack_01.ogg
g_swish1 $Z/attack/weapon/sword_attack_03.ogg
g_swish2 $Z/attack/weapon/sword_attack_05.ogg
g_grunt0 $CR/grunt-02.m4a
g_grunt1 $CR/grunt-03.m4a
g_grunt2 $CR/grunt-01.m4a
g_pain0 $F/enemies/minotaur_hit.ogg
g_pain1 $CR/hurt-04.m4a
g_armour0 $KI/impact-plate-medium-000.m4a
g_armour1 $KI/impact-plate-medium-001.m4a
g_armour2 $KI/impact-plate-medium-002.m4a
g_crack0 $BF/bfh1-breaking-01.m4a
g_crack1 $BF/bfh1-breaking-02.m4a
g_hurt0 $Z/attack/impact/fleshimp_10.ogg
g_hurt1 $Z/attack/impact/fleshimp_11.ogg
g_hurtm0 $F/male_hit.ogg
g_hurtm1 $Z/attack/impact/fleshstab_01.ogg
g_hurth0 $F/male_die.ogg 1
g_hurth1 $Z/attack/impact/fleshstab_02.ogg
g_fire0 $Z/attack/fire/c_11.ogg 1.5
g_fire1 $Z/attack/fire/c_12.ogg 1.5
g_title $S100/gong-01.m4a
g_quake $F/powers/quake.ogg
m_toll $S100/gong-02.m4a
m_bell0 $S100/bell-01.m4a
m_bell1 $S100/bell-02.m4a
m_tick0 $KR/metal-click.m4a
m_tick1 $KR/metal-latch.m4a
m_whisper0 $DV/whisper-1.m4a
m_whisper1 $DV/whisper-2.m4a
m_roar $F/enemies/grave_attack.ogg 2.5
m_blade0 $Z/attack/weapon/sword_attack_07.ogg
m_blade1 $Z/attack/weapon/sword_attack_09.ogg
m_blade2 $Z/attack/weapon/sword_attack_11.ogg
m_scrape $TS/metal-knife-scrape-01.m4a
m_freeze $F/powers/freeze.ogg
m_sand $TS/compressed-air-spray-01.m4a
m_blink $F/powers/teleport.ogg
m_crash0 $Z/attack/destruction/building_collapse_large_01.ogg 2
m_crash1 $BF/bfh1-breaking-03.m4a
l_beam $MG/magical-4.m4a
l_bite $CR2/monster-12.m4a
l_bubble $WA/bubble-01.m4a
l_cut $WS/impactsplat02-mp3.m4a
l_eye $MG/magical-2.m4a
l_roar $RS/trex-moan.m4a
l_slam $WA/splash-03.m4a
l_spit $CR/spit-01.m4a
l_splash0 $WA/splash-05.m4a
l_splash1 $WA/splash-08.m4a
t_crack $WD/crack01-mp3.m4a
t_roar $Z/actor/fauna/animal/lion_attack1.ogg 3
t_root0 $MW/wood-cracking-01.m4a
t_root1 $MW/wood-cracking-02.m4a
t_smash $Z/attack/impact/siegeprojectilehit_04.ogg
t_spore $TS/compressed-air-spray-02.m4a
t_throw $Z/attack/weapon/jav_attack_01.ogg
w_bolt $F/powers/shock.ogg
w_book0 $K/opengameart-book-flip-sounds/audio/book-flip1.m4a
w_book1 $K/opengameart-book-flip-sounds/audio/book-flip5.m4a
w_drain $MG/magical-5.m4a
w_fire0 $F/powers/fireball.ogg
w_fire1 $Z/attack/fire/sz11.ogg 1.2
w_ink $WS/impactsplat03-mp3.m4a
w_laugh $F/enemies/zombie_ment.ogg 1.6
w_reveal $F/environment/teleporter.ogg 1.5
w_roar $CR/scream-01.m4a
w_slash $Z/attack/weapon/sword_attack_13.ogg
w_vanish $MG/magical-1-0.m4a
w_whisper0 $DV/whisper-3.m4a
w_whisper1 $DV/whisper-4.m4a
h_bite0 $CR2/attack-02.m4a
h_bite1 $CR2/monster-09.m4a
h_cut $Z/attack/impact/fleshstab_03.ogg
h_grow $WA/slime-03.m4a
h_hiss0 $CR2/breath-02.m4a
h_hiss1 $CR/monster-01.m4a
h_roar $CR2/roar-05.m4a
h_spit $CR/spit-02.m4a
h_splash0 $WA/splash-10.m4a
h_splash1 $WA/splash-12.m4a
h_tail $KI/impact-punch-heavy-001.m4a
v_hand $WS/impactsplat06-mp3.m4a
v_laugh $RS/oooo.m4a
v_mist $F/environment/cave_wind_loop.ogg 2.2
v_pop $S100/plop-01.m4a
v_ring $S100/bell-03.m4a
v_roar $F/enemies/wyvern_ment.ogg
v_whisper0 $DV/whisper-1.m4a
v_whisper1 $DV/whisper-3.m4a
v_whoosh $IR/whoosh-high.wav
x_breath $Z/ambient/weather/windgust_11.ogg 2
x_cleave0 $Z/attack/weapon/sword_attack_15.ogg
x_cleave1 $Z/attack/weapon/sword_attack_14.ogg
x_curse $MG/magical-3.m4a
x_drain $MG/magical-6-0.m4a
x_heart $F/heartbeat.ogg
x_pulse $MG/magical-7-0.m4a
x_roar $F/enemies/minotaur_die.ogg
x_rot $K/opengameart-25-cc0-mud-sfx/audio/mud-10.m4a
x_slam $KI/impact-plate-heavy-000.m4a
x_step0 $KI/footstep-concrete-000.m4a
x_step1 $KI/footstep-concrete-001.m4a
b_open $Z/attack/impact/shield_metal_05.ogg
MAP
while read -r n src len ss; do
  [ -f "$src" ] || { echo "missing $src"; exit 1; }
  pk=$(ffmpeg -nostdin -hide_banner -nostats -i "$src" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB/\1/p')
  g=$(awk -v p="$pk" 'BEGIN{printf "%.2f", -1-p}')
  af="volume=${g}dB"; tr=()
  if [ -n "$len" ]; then tr=(-t "$len"); af="$af,afade=t=out:st=$(awk -v l="$len" 'BEGIN{print l-0.3}'):d=0.3"; fi
  [ -n "$ss" ] && tr=(-ss "$ss" "${tr[@]}")
  ffmpeg -nostdin -v error -y -i "$src" "${tr[@]}" -af "$af" -ac 1 -ar 44100 -c:a libvorbis -q:a 4 "$OUT/$n.ogg"
done < /tmp/sfx2107.map
echo "packed $(wc -l < /tmp/sfx2107.map) sounds"
