#!/bin/sh
# Build kangalife-reveal-v6-web.mp4: v5 with the direct drive and comparison chapter cut in before the finale.
# Needs: out/kangalife-reveal-v5-web.mp4, out/ex/driveV3.mp4 (294 frames), out/ex/compare.mp4 (393 frames).
#   npx remotion render src/index.ts DriveV3 out/ex/driveV3.mp4 --gl=swangle --concurrency=1 --crf=14
#   npx remotion render src/index.ts Compare out/ex/compare.mp4 --gl=swangle --concurrency=1 --crf=14
set -e
cd "$(dirname "$0")/.."
V5=out/kangalife-reveal-v5-web.mp4
ffmpeg -v error -y -i $V5 -vn -ac 2 -ar 48000 /tmp/orig.wav
python3 tools/extend-audio.py /tmp/orig.wav /tmp/extended.wav
ffmpeg -v error -y -i /tmp/extended.wav -c:a aac -b:a 192k /tmp/extended.m4a
ffmpeg -y -i $V5 -i out/ex/driveV3.mp4 -i out/ex/compare.mp4 -i /tmp/extended.m4a -filter_complex \
 "[0:v]trim=end_frame=1481,setpts=PTS-STARTPTS[h];\
  [1:v]setpts=PTS-STARTPTS[a];\
  [2:v]trim=end_frame=392,setpts=PTS-STARTPTS[b];\
  [0:v]trim=start_frame=1481,setpts=PTS-STARTPTS[t];\
  [h][a][b][t]concat=n=4:v=1:a=0[v]" -map "[v]" -map 3:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -r 30 -c:a copy -movflags +faststart -shortest out/kangalife-reveal-v6-web.mp4
