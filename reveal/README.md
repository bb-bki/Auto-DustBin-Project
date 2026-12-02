# Auto-DustBin product reveal

12 second (360 frames, 30 fps, 1920x1080) Remotion + Three.js reveal of the v2 smart bin, plus a 6 slide follow-on deck.

- Model: `public/smart-bin.glb` is a copy of `hardware/cad-design/v2/demo/demo_closed.glb` (rebuild with `python src/build_demo.py` in the CAD folder, then copy).
- Mesh names: `node tools/inspect-glb.mjs public/smart-bin.glb`
- Timeline, camera and callout anchors: `src/timeline.ts` (single source of truth)
- Preview: `npm install && npm run studio`
- Render: `npx remotion render src/index.ts Reveal out/smart-bin-reveal.mp4 --concurrency=1`
  On a headless box without a GPU add `--gl=swangle`. Keep concurrency at 1 there: two tabs produced corrupted frames.
- Deck: `npm run deck` (needs `out/stills/f250.jpg` and `out/stills/f340c.jpg`)
