# Christmas card fidelity handoff

Continue from branch `codex/christmas-polish`, visual pass `24f08a0`. The branch is pushed. Pages publishes from master, so verify which revision you are viewing. Preserve the 51-second main sequence, two gift holds, 22-second Santa ride, camera paths, personalized text, sound and touch controls. The goal is visual polish.

## Run and inspect

- Run `npm ci`, `npm run build`, then `npm run preview`. Open http://127.0.0.1:8000/?Demo=true with Playwright at 430 × 932. Scrub with #seek. Check for shader errors and try the offline file. Commit docs/index.html and docs/sw.js with any source changes.
- Compare main seconds 2.2, 3.4 (driver-side front fender), 4.7, 7.5, 14, 25, 33, 39.85, 41 and 46. Swipe to see the back and pinch to inspect details. Tap the parked sleigh after the finale. Check ride seconds 2, 3, 5.6, 8.5, 11.8, 13, 15.9 and 17.8.
- The current worktree's ignored coverage/ folder holds temporary comparison frames and debug scripts. They are optional and not in Git. Use the shipped Demo for acceptance. The production smoke test loaded and sought to 14 seconds without errors. A separate debug pass validated 508 geometries and sampled both stories. Physical phone performance is unverified.
- Blender 5.3.1 detected the headless RTX 5080 via OptiX. README describes rebuilding the eight rooms in art/windows.py. The browser used integrated AMD graphics. Keep all assets local and the card self-contained.

## Priorities for the next pass

1. Profile the flyover and Molino approach on mobile. The flyover can exceed 1.5 million triangles including the reflection. Split large static batches by block for culling and investigate cheaper distant geometry and reflection passes. Compare frame time and memory at the same viewport before adding more detail.
2. Give the skyline in src-globe/santa.js varied roof profiles, lit side windows and softer atmospheric depth. Check suspended light strings from the reverse landing camera. Refine garage materials, ceiling fixtures and the blue wagon in parking.js. Add natural snowbanks and more variation along the route without obscuring the characters.
3. Check wheel arch highlights, rear quarter reflections and glass during the full orbit. In car.js the lamp follows the actual panel using onSkin. Keep it flush. The original protruding lamp looked like the hood stopped early. The fixed-height flank normals avoid pinching when the arch cuts into the body.
4. Retain the miniature style. core.js controls batched finishes, depth contact shading and edge smoothing. town.js and ornaments.js build the village. village.js, drive.js and santa.js share characters and harnesses. direct.js owns the globe, road, reflection and dissolve. Test both sides of the globe and preserve legibility.

Check account usage regularly. The user wants changes committed and pushed by roughly 97% usage. Confirm the remote branch and clean status before finishing.
