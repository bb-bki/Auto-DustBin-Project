"""Extend the reveal soundtrack by 686 frames (22.87 s) so a new chapter can be cut in before the finale.

The block repeats the music that ends at the cut (frame 1481 of v5, beat 117 of src/beats.ts), so the loop closes with no
seam at its end and only the start needs a 40 ms equal-power crossfade. Usage:
  ffmpeg -i kangalife-reveal-v5-web.mp4 -vn -ac 2 -ar 48000 orig.wav
  python tools/extend-audio.py orig.wav extended.wav
"""
import sys

import numpy as np
import soundfile as sf

CUT_FRAME, BLOCK_FRAMES, FPS, XF = 1481, 686, 30, 0.04
x, sr = sf.read(sys.argv[1])
n = lambda t: int(round(t * sr))
tc = CUT_FRAME / FPS
s2 = tc - BLOCK_FRAMES / FPS
tail, pre = x[n(tc - XF) : n(tc)], x[n(s2 - XF) : n(s2)]
k = np.linspace(0, 1, len(tail))[:, None]
mix = tail * np.cos(k * np.pi / 2) + pre * np.sin(k * np.pi / 2)
out = np.concatenate([x[: n(tc - XF)], mix, x[n(s2) : n(tc)], x[n(tc) :]])
sf.write(sys.argv[2], out, sr, subtype="PCM_16")
print(f"{len(out) / sr:.3f} s")
