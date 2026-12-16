#!/bin/sh
# Build kangalife-reveal-v7-web.mp4: the v3 direct drive film (Reveal3) with a v2 versus v3 and four-way comparison block
# cut in before the finale, and the soundtrack extended with a 40 beat loop.
# Needs (all 1920x1080, 30 fps), rendered with --gl=swangle --concurrency=1 --crf=14:
#   out/v7/r3a.mp4 (Reveal3 frames 0-869), out/v7/r3b.mp4 (870-1739), out/v7/A.mp4 (DriveV3, 147), out/v7/B.mp4 (Compare, 343)
#   out/kangalife-reveal-v5-web.mp4 (source of the original soundtrack)
set -e
cd "$(dirname "$0")/.."
V5=out/kangalife-reveal-v5-web.mp4
printf "file 'r3a.mp4'\nfile 'r3b.mp4'\n" > out/v7/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/v7/list.txt -c copy out/v7/r3.mp4
ffmpeg -v error -y -i $V5 -vn -ac 2 -ar 48000 /tmp/orig.wav
python3 tools/extend-audio.py /tmp/orig.wav /tmp/extended.wav
ffmpeg -v error -y -i /tmp/extended.wav -c:a aac -b:a 192k /tmp/extended.m4a
ffmpeg -y -i out/v7/r3.mp4 -i out/v7/A.mp4 -i out/v7/B.mp4 -i /tmp/extended.m4a -filter_complex \
 "[0:v]trim=end_frame=1481,setpts=PTS-STARTPTS[h];\
  [1:v]setpts=PTS-STARTPTS[a];\
  [2:v]setpts=PTS-STARTPTS[b];\
  [0:v]trim=start_frame=1481,setpts=PTS-STARTPTS[t];\
  [h][a][b][t]concat=n=4:v=1:a=0[v]" -map "[v]" -map 3:a -c:v libx264 -crf 22 -maxrate 9M -bufsize 18M -preset medium -pix_fmt yuv420p -r 30 -c:a copy -movflags +faststart -shortest out/kangalife-reveal-v7-web.mp4
