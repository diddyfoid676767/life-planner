#!/bin/sh
# 2.106: sounds for the six new Souls bosses (web/sfx/l_* t_* w_* h_* v_* x_*.ogg), from the same CC0 library as
# fight-sfx-pack.sh (github.com/novincode/atomcut-library, mirroring opengameart.org and Kenney; each pack.json
# records CC0 1.0): 80 CC0 creature SFX, Monster sound effects 2, Monster sound pack vol. 1, Zombies sound pack,
# Swamp environment audio, 40 CC0 water/splash/slime SFX, 8 wet squish impacts, 25 CC0 mud SFX, 35 wooden cracks,
# Book flip sounds, Dialog vocal samples (whispers, demon), Magic spell SFX, 100 CC0 SFX, 20 sword sounds,
# 50 CC0 sci-fi SFX, Random SFX, Kenney Impact Sounds, and AtomCut's own CC0 impacts-risers pack.
# Usage: tools/fight-sfx-pack-2106.sh <atomcut-library/packs dir>
set -e
P=$1; OUT=web/sfx
C=$P/opengameart-80-cc0-creature-sfx/audio; M2=$P/opengameart-monster-sound-effects-2/audio; MV=$P/opengameart-monster-sound-pack-volume-1/audio
Z=$P/opengameart-zombies-sound-pack/audio; SW=$P/opengameart-swamp-environment-audio/audio; WA=$P/opengameart-40-cc0-water-splash-slime-sfx/audio
SQ=$P/opengameart-8-wet-squish-slurp-impacts/audio; MU=$P/opengameart-25-cc0-mud-sfx/audio; WO=$P/opengameart-35-wooden-crackshitsdestructions/audio
BK=$P/opengameart-book-flip-sounds/audio; W=$P/opengameart-dialog-vocal-samples/audio; MG=$P/opengameart-magic-spell-sfx/audio
O=$P/opengameart-100-cc0-sfx/audio; S=$P/opengameart-20-sword-sound-effects-attacks-and-clashes/audio; SF=$P/opengameart-50-cc0-sci-fi-sfx/audio
RS=$P/opengameart-random-sfx/audio; KI=$P/kenney-impact-sounds/audio; R=$P/impacts-risers/audio
enc() { ffmpeg -loglevel error -y "$@" -ac 1 -ar 32000 -c:a libvorbis -q:a 3; }
pt() { echo "aresample=44100,asetrate=44100*$1,aresample=44100"; }
NORM="loudnorm=I=-15:TP=-1.5:LRA=11"
CAVE="aecho=0.8:0.7:120|260|420:0.35|0.22|0.12"
OPEN="aecho=0.8:0.5:90|200:0.2|0.1"

# ---- the Drowned Leviathan: deep, wet, huge
enc -i $M2/monster-9.m4a -i $RS/trex-moan.m4a -i $WA/loop-bubbles-1.m4a -i $R/sub-drop.wav -filter_complex "[0]$(pt .55)[a];[1]$(pt .7),volume=.7[b];[2]atrim=0:3,volume=.5[c];[3]$(pt .8),volume=.6[d];[a][b][c][d]amix=4:normalize=0,lowpass=f=3200,$CAVE,$NORM,afade=t=out:st=2.6:d=0.8" -t 3.4 $OUT/l_roar.ogg
i=0; for f in splash-03 splash-07; do enc -i $WA/$f.m4a -af "$(pt .7),lowpass=f=5000,$OPEN,$NORM" -t 1.6 $OUT/l_splash$i.ogg; i=$((i+1)); done
enc -i $WA/splash-11.m4a -i $R/impact-deep.wav -filter_complex "[0]$(pt .6)[a];[1]volume=.8[b];[a][b]amix=2:normalize=0,$OPEN,$NORM" -t 1.6 $OUT/l_slam.ogg
enc -i $WA/slime-05.m4a -i $SQ/impactsplat03-mp3.m4a -filter_complex "[0]$(pt .7)[a];[1]$(pt .8),volume=.7[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/l_spit.ogg
enc -i $WA/bubble-02.m4a -i $WA/loop-bubbles-02.m4a -filter_complex "[0]$(pt .6)[a];[1]atrim=0:1.5,$(pt .7),volume=.6[b];[a][b]amix=2:normalize=0,$NORM,afade=t=out:st=1.1:d=0.4" -t 1.5 $OUT/l_bubble.ogg
enc -i $MG/magical-6-0.m4a -i $R/riser-short.wav -filter_complex "[0]$(pt .5)[a];[1]$(pt .7),volume=.7[b];[a][b]amix=2:normalize=0,lowpass=f=3500,$CAVE,$NORM" -t 2 $OUT/l_beam.ogg
enc -i $SQ/impactsplat06-mp3.m4a -i $MG/magical-3.m4a -filter_complex "[0]$(pt .9)[a];[1]$(pt 1.2),volume=.5[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/l_eye.ogg
enc -i $C/eat-03.m4a -i $KI/impact-punch-heavy-002.m4a -filter_complex "[0]$(pt .55)[a];[1]$(pt .7),volume=.8[b];[a][b]amix=2:normalize=0,$OPEN,$NORM" -t 1 $OUT/l_bite.ogg
enc -i $SQ/impactsplat01-mp3.m4a -i $M2/monster-3.m4a -filter_complex "[0]$(pt .8)[a];[1]atrim=0:1.2,$(pt .8),volume=.7[b];[a][b]amix=2:normalize=0,$OPEN,$NORM" -t 1.4 $OUT/l_cut.ogg

# ---- Grothmar: wood, earth and a troll's bellow
enc -i $MV/monster-4.m4a -i $C/grunt-03.m4a -i $R/sub-drop.wav -filter_complex "[0]$(pt .6)[a];[1]$(pt .55),volume=.7[b];[2]volume=.5[c];[a][b][c]amix=3:normalize=0,lowpass=f=3500,$OPEN,$NORM,afade=t=out:st=2:d=0.7" -t 2.8 $OUT/t_roar.ogg
enc -i $WO/impactwood05-mp3.m4a -i $R/impact-deep.wav -i $MU/mud-04.m4a -filter_complex "[0]$(pt .55)[a];[1]volume=.9[b];[2]$(pt .7),volume=.6[c];[a][b][c]amix=3:normalize=0,$OPEN,$NORM" -t 1.6 $OUT/t_smash.ogg
i=0; for f in crack03 crack07; do enc -i $WO/$f-mp3.m4a -i $MU/mud-12.m4a -filter_complex "[0]$(pt .6)[a];[1]$(pt .8),volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/t_root$i.ogg; i=$((i+1)); done
enc -i $R/whoosh-low.wav -i $C/grunt-01.m4a -filter_complex "[0]$(pt .7)[a];[1]$(pt .6),volume=.7[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/t_throw.ogg
enc -i $SQ/impactsplat05-mp3.m4a -i $RS/muck-bubbles.m4a -filter_complex "[0]$(pt 1.1)[a];[1]atrim=0:1,volume=.5[b];[a][b]amix=2:normalize=0,highpass=f=200,$NORM" -t 1 $OUT/t_spore.ogg
enc -i $WO/crack09-mp3.m4a -af "$(pt .7),$OPEN,$NORM" -t 1.2 $OUT/t_crack.ogg

# ---- the Midnight Wraith: fire, paper, whispers and a shriek
enc -i $Z/zombie-14.m4a -i $W/whisper-2.m4a -i $W/demon-2.m4a -i $R/riser-short.wav -filter_complex "[0]$(pt 1.15)[a];[1]$(pt .8),volume=1.1[b];[2]$(pt .9),volume=.7[c];[3]volume=.5[d];[a][b][c][d]amix=4:normalize=0,highpass=f=150,$CAVE,$NORM,afade=t=out:st=2:d=0.8" -t 2.8 $OUT/w_roar.ogg
enc -i $SF/teleport-01.m4a -i $W/whisper-4.m4a -filter_complex "[0]$(pt .6)[a];[1]$(pt .8),volume=.8[b];[a][b]amix=2:normalize=0,$CAVE,$NORM" -t 1.1 $OUT/w_vanish.ogg
i=0; for f in magical-1-0 magical-4; do enc -i $MG/$f.m4a -i $R/whoosh-high.wav -filter_complex "[0]$(pt .75)[a];[1]volume=.4[b];[a][b]amix=2:normalize=0,lowpass=f=6000,$NORM" -t 1.2 $OUT/w_fire$i.ogg; i=$((i+1)); done
enc -i $MG/magical-2.m4a -af "$(pt 1.1),$OPEN,$NORM" -t 1 $OUT/w_bolt.ogg
i=0; for f in book-flip3 book-flip8; do enc -i $BK/$f.m4a -i $R/whoosh-high.wav -filter_complex "[0]$(pt .85)[a];[1]$(pt 1.2),volume=.3[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/w_book$i.ogg; i=$((i+1)); done
enc -i $SQ/impactsplat07-mp3.m4a -i $WA/slime-09.m4a -filter_complex "[0]$(pt .9)[a];[1]$(pt .8),volume=.7[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/w_ink.ogg
enc -i $MG/magical-7-0.m4a -i $W/whisper-3.m4a -filter_complex "[0]$(pt .6)[a];[1]$(pt .7),volume=.7[b];[a][b]amix=2:normalize=0,lowpass=f=4000,$CAVE,$NORM" -t 2.2 $OUT/w_drain.ogg
enc -i $W/demon-4.m4a -af "$(pt 1.25),highpass=f=200,$CAVE,$NORM" -t 1.8 $OUT/w_laugh.ogg
enc -i $S/sword-8.m4a -i $R/whoosh-high.wav -filter_complex "[0]$(pt .8)[a];[1]$(pt .9),volume=.5[b];[a][b]amix=2:normalize=0,$NORM" -t 0.9 $OUT/w_slash.ogg
i=0; for f in whisper-1 whisper-2; do enc -i $W/$f.m4a -af "$(pt .75),lowpass=f=3500,$CAVE,$NORM,afade=t=out:st=1.2:d=0.4" -t 1.6 $OUT/w_whisper$i.ogg; i=$((i+1)); done
enc -i $O/glass-02.m4a -i $MG/magical-5.m4a -filter_complex "[0]$(pt 1.1)[a];[1]$(pt 1.2),volume=.6[b];[a][b]amix=2:normalize=0,$CAVE,$NORM" -t 1.4 $OUT/w_reveal.ogg

# ---- the Hydra: hisses, wet bites and a swamp
enc -i $M2/monster-14.m4a -i $C/alien-03.m4a -i $SW/beast-1.m4a -filter_complex "[0]$(pt .7)[a];[1]$(pt .6),volume=.7[b];[2]atrim=0:2.5,volume=.6[c];[a][b][c]amix=3:normalize=0,lowpass=f=3500,$OPEN,$NORM,afade=t=out:st=2:d=0.7" -t 2.8 $OUT/h_roar.ogg
i=0; for f in breath bug-02; do enc -i $C/$f.m4a -af "$(pt 1.3),highpass=f=1500,$NORM" -t 1.2 $OUT/h_hiss$i.ogg; i=$((i+1)); done
i=0; for f in eat-01 eat-04; do enc -i $C/$f.m4a -i $KI/impact-punch-heavy-001.m4a -filter_complex "[0]$(pt .7)[a];[1]$(pt .8),volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 0.8 $OUT/h_bite$i.ogg; i=$((i+1)); done
enc -i $WA/slime-12.m4a -af "$(pt .85),$NORM" -t 0.9 $OUT/h_spit.ogg
i=0; for f in splash-05 splash-09; do enc -i $WA/$f.m4a -i $MU/mud-08.m4a -filter_complex "[0]$(pt .8)[a];[1]volume=.5[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/h_splash$i.ogg; i=$((i+1)); done
enc -i $SQ/impactsplat08-mp3.m4a -i $C/hurt-04.m4a -filter_complex "[0]$(pt .8)[a];[1]$(pt .6),volume=.7[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/h_cut.ogg
enc -i $WA/slime-03.m4a -i $C/burble-02.m4a -filter_complex "[0]$(pt .6)[a];[1]$(pt .7),volume=.7[b];[a][b]amix=2:normalize=0,$NORM" -t 1.4 $OUT/h_grow.ogg
enc -i $R/whoosh-low.wav -i $MU/mud-15.m4a -filter_complex "[0]$(pt .6)[a];[1]$(pt .7),volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/h_tail.ogg

# ---- the Grey Veil: wind, whispers and a wail through fog
enc -i $W/female-light-2.m4a -i $RS/hollow-wind.m4a -i $W/whisper-3.m4a -filter_complex "[0]$(pt .6)[a];[1]atrim=0:3,volume=.8[b];[2]$(pt .7),volume=.8[c];[a][b][c]amix=3:normalize=0,lowpass=f=4000,$CAVE,$NORM,afade=t=in:d=0.3,afade=t=out:st=2.4:d=0.8" -t 3.2 $OUT/v_roar.ogg
i=0; for f in whisper-3 whisper-4; do enc -i $W/$f.m4a -af "$(pt .85),$CAVE,$NORM,afade=t=out:st=1.3:d=0.4" -t 1.7 $OUT/v_whisper$i.ogg; i=$((i+1)); done
enc -i $R/whoosh-low.wav -i $RS/hollow-wind.m4a -filter_complex "[0]$(pt .8)[a];[1]atrim=1:2.2,asetpts=PTS-STARTPTS,volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 1.2 $OUT/v_whoosh.ogg
enc -i $R/swell.wav -i $RS/hollow-wind.m4a -filter_complex "[0]$(pt .8)[a];[1]atrim=0:2,volume=.6[b];[a][b]amix=2:normalize=0,lowpass=f=3000,$NORM,afade=t=out:st=1.5:d=0.5" -t 2 $OUT/v_ring.ogg
enc -i $W/female-light-4.m4a -af "$(pt .8),$CAVE,$NORM" -t 1.8 $OUT/v_laugh.ogg
enc -i $RS/hollow-wind.m4a -af "atrim=start=3:end=5.2,asetpts=PTS-STARTPTS,$(pt .8),$NORM,afade=t=in:d=0.2,afade=t=out:st=1.6:d=0.5" -t 2.1 $OUT/v_mist.ogg
enc -i $R/whoosh-high.wav -i $O/glass-01.m4a -filter_complex "[0]areverse,$(pt 1.1)[a];[1]$(pt .8),volume=.4[b];[a][b]amix=2:normalize=0,$CAVE,$NORM" -t 1 $OUT/v_pop.ogg
enc -i $MU/mud-19.m4a -i $W/whisper-1.m4a -filter_complex "[0]$(pt .8)[a];[1]atrim=0:0.6,$(pt .9),volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/v_hand.ogg

# ---- the Withering: armour, a greatsword, curses and a dead breath
enc -i $Z/zombie-5.m4a -i $W/demon-1.m4a -i $R/sub-drop.wav -filter_complex "[0]$(pt .65)[a];[1]$(pt .7),volume=.8[b];[2]volume=.5[c];[a][b][c]amix=3:normalize=0,lowpass=f=3500,$CAVE,$NORM,afade=t=out:st=2:d=0.8" -t 2.8 $OUT/x_roar.ogg
i=0; for f in sword-clash-3 sword-clash-6; do enc -i $S/$f.m4a -i $KI/footstep-concrete-001.m4a -filter_complex "[0]atrim=0:0.2,$(pt .5),volume=.4[a];[1]$(pt .7)[b];[a][b]amix=2:normalize=0,$NORM" -t 0.5 $OUT/x_step$i.ogg; i=$((i+1)); done
i=0; for f in sword-2 sword-6; do enc -i $S/$f.m4a -i $R/whoosh-low.wav -filter_complex "[0]$(pt .65)[a];[1]$(pt .8),volume=.6[b];[a][b]amix=2:normalize=0,$NORM" -t 1 $OUT/x_cleave$i.ogg; i=$((i+1)); done
enc -i $S/sword-clash-9.m4a -i $R/impact-deep.wav -filter_complex "[0]$(pt .5)[a];[1]volume=.9[b];[a][b]amix=2:normalize=0,$OPEN,$NORM" -t 1.4 $OUT/x_slam.ogg
enc -i $MG/magical-6-0.m4a -i $W/demon-3.m4a -filter_complex "[0]$(pt .5)[a];[1]$(pt .6),volume=.6[b];[a][b]amix=2:normalize=0,lowpass=f=3500,$CAVE,$NORM" -t 2.2 $OUT/x_drain.ogg
enc -i $R/impact-deep.wav -i $MG/magical-3.m4a -filter_complex "[0]$(pt 1.2),volume=.7[a];[1]$(pt .6),volume=.8[b];[a][b]amix=2:normalize=0,$OPEN,$NORM" -t 1.2 $OUT/x_pulse.ogg
enc -i $RS/muck-bubbles.m4a -i $MU/mud-22.m4a -filter_complex "[0]atrim=0:1.5,$(pt .6)[a];[1]$(pt .6),volume=.7[b];[a][b]amix=2:normalize=0,$NORM,afade=t=out:st=1.1:d=0.4" -t 1.5 $OUT/x_rot.ogg
enc -i $W/demon-2.m4a -i $O/bell-01.m4a -filter_complex "[0]$(pt .55)[a];[1]$(pt .45),volume=.5[b];[a][b]amix=2:normalize=0,$CAVE,$NORM" -t 2 $OUT/x_curse.ogg
enc -i $O/glass-03.m4a -i $MG/magical-5.m4a -filter_complex "[0]$(pt .7)[a];[1]$(pt .8),volume=.6[b];[a][b]amix=2:normalize=0,$CAVE,$NORM" -t 1.4 $OUT/x_heart.ogg
enc -i $C/breath.m4a -af "$(pt .55),lowpass=f=2500,$CAVE,$NORM" -t 1.8 $OUT/x_breath.ogg
