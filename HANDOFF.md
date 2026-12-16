# Christmas card fidelity handoff

Continue from the tip of `codex/christmas-polish`. Pages publishes from master, so verify which revision you are viewing. Preserve the 55-second main sequence, two gift holds, 22-second Santa ride, camera paths, personalized text, sound and touch controls. The goal is visual polish.

## Run and inspect

- Run `npm ci`, `npm run build`, then `npm run preview`. Open http://127.0.0.1:8000/?Demo=true with Playwright at 430 Ã— 932. Scrub with #seek. Check for shader errors and try the offline file. Commit docs/index.html and docs/sw.js with any source changes.
- Compare main seconds 2.2, 3.4 (driver-side front fender), 4.7, 7.5, 14, 19, 23, 25, 29, 33, 33.85, 39.85, 41 and 46. Swipe to see the back and pinch to inspect details. Tap the parked sleigh after the finale. Check ride seconds 2, 3, 5.6, 8.5, 10, 11.8, 13, 15.9 and 17.8.
- The current worktree's ignored coverage/ folder holds temporary comparison frames and debug scripts. They are optional and not in Git. Use the shipped Demo for acceptance. Chrome touch emulation at 430 × 932 and 2× pixel density passed the countdown, holds at 16.75 and 39.85, swipe, pinch, sleigh tap, ride return and offline reload. Verify on physical hardware after deployment.
- Blender 5.3.1 detected the headless RTX 5080 via OptiX. README describes rebuilding the eight rooms in art/windows.py. The browser used integrated AMD graphics. Keep all assets local and the card self-contained.

## Street and garage pass

- Inspect the curb beside the gift carrier at 19 seconds and both returns onto Molino at 29–31. In drive.js the car follows the right lane, with the divider half a lane to its left. The route texture stores pavement in red, amber paint in green and white paint in blue. Match its bounds to the lookup in direct.js if extending the route.
- At 33–34 seconds check the market cross street, clock, tree silhouettes and clear garage entrance. At ride second 10 check the brick stairwell and upper garage windows. The reverse shot hides the suspended cables with the west frontage that supports them.
- With the same 430 × 932 desktop Chrome setup, submitted triangles including reflections fell from about 1.27M to 0.97M at main second 33 and 1.52M to 1.44M at ride second 3. These are scene counts, not phone frame rates. Keep the detailed reflections unless device measurements show a problem.

## Preservation checks

1. Check wheel arch highlights, rear quarter reflections and glass during the full orbit. In car.js the lamp follows the actual panel using onSkin. Keep it flush. The original protruding lamp looked like the hood stopped early. The fixed-height flank normals avoid pinching when the arch cuts into the body.
2. Retain the miniature style. core.js controls batched finishes, depth contact shading and edge smoothing. town.js and ornaments.js build the village. village.js, drive.js and santa.js share characters and harnesses. direct.js owns the globe, road, reflection and dissolve. Test both sides of the globe and preserve legibility.

Check account usage regularly. The user wants changes committed and pushed by roughly 97% usage. Confirm the remote branch and clean status before finishing.
