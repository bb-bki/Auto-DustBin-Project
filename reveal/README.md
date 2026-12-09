# Auto-DustBin product reveal

**Needs updating.** The film and the deck show the push rod mechanism. A direct-drive hinge (v3, `hardware/cad-design/v3/`, `docs/cad/DESIGN-v3.md`) replaces it, and its test print is in progress. After the new design has been tried and tested, rebuild the model from the v3 demo, update the overlays and timeline (`src/Overlay2.tsx`, `src/timeline2.ts`, `src/Scene2.tsx`, `public/smart-bin.glb`), re-render and replace the stills. Do not publish the current film as final.

12 second (360 frames, 30 fps, 1920x1080) Remotion + Three.js reveal of the v2 smart bin, plus a follow-on deck (`npm run deck`, now with lessons, next design and test plan slides).

- Model: `public/smart-bin.glb` is a copy of `hardware/cad-design/v2/demo/demo_closed.glb` (the v2 push rod model; the v3 equivalent is `hardware/cad-design/v3/demo/demo_closed.glb`. Rebuild with `python src/build_demo.py` in the CAD folder, then copy).
- Mesh names: `node tools/inspect-glb.mjs public/smart-bin.glb`
- Timeline, camera and callout anchors: `src/timeline.ts` (single source of truth)
- Preview: `npm install && npm run studio`
- Render: `npx remotion render src/index.ts Reveal out/smart-bin-reveal.mp4 --concurrency=1`
  On a headless box without a GPU add `--gl=swangle`. Keep concurrency at 1 there: two tabs produced corrupted frames.
- Deck: `npm run deck` (needs `out/stills/f250.jpg` and `out/stills/f340c.jpg`)
