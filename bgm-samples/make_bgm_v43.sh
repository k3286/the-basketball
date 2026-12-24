#!/bin/bash
# ザ・バスケ v4.3 BGM差し替え
# 通常: ヒップホップ候補 / リーチ: 疾走感ロック候補（声なし）
# 両者リーチ: リーチ曲と同じキー・リフを168→180BPMへ上げ、
# 低域・高域・倍音と圧縮で熱量を足した版（声なし）。
# すべて96kbpsの短いループで、ピークを抑えてから同梱する。
set -euo pipefail

PROJ="$HOME/workspace/the-basketball-android"
OUT="$PROJ/app/src/main/assets/app/bgm"
NORMAL_SRC="$HOME/workspace/the-basketball-bgm-candidate1.mp3"
REACH_SRC="$HOME/workspace/the-basketball-bgm-reach-candidate.mp3"
FINAL_CANDIDATE="$HOME/workspace/the-basketball-bgm-final-candidate.mp3"
mkdir -p "$OUT"

encode() {
  ffmpeg -y -v error -i "$1" -af "$2" \
    -c:a libmp3lame -b:a 96k -ar 44100 -ac 2 "$3"
}

# 候補曲の音量感は保ち、真ピークだけをリミッターで抑える。
encode "$NORMAL_SRC" \
  "alimiter=limit=0.76:attack=1:release=30:level=false:latency=true" \
  "$OUT/bgm-normal.mp3"
encode "$REACH_SRC" \
  "alimiter=limit=0.84:attack=1:release=30:level=false:latency=true" \
  "$OUT/bgm-reach.mp3"

# atempoは音程を保つため、キーとリフはリーチ曲のまま速くなる。
encode "$REACH_SRC" \
  "atempo=1.0714285714,bass=g=2.5:f=110:w=0.7,treble=g=1.5:f=6500:w=0.6,aexciter=amount=2:drive=3:blend=1:freq=6500:ceil=12000,acompressor=threshold=-18dB:ratio=3:attack=3:release=80:makeup=2.6,alimiter=limit=0.60:attack=1:release=30:level=false:latency=true" \
  "$OUT/bgm-final.mp3"
cp "$OUT/bgm-final.mp3" "$FINAL_CANDIDATE"

for f in "$OUT"/bgm-normal.mp3 "$OUT"/bgm-reach.mp3 "$OUT"/bgm-final.mp3; do
  ffprobe -v error -show_entries format=filename,duration,size,bit_rate \
    -of default=nw=1 "$f"
done
