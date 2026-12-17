# Christmas snowglobe

[Open the card](https://nullberri.github.io/christmas/) in a WebGL 2 browser. Turn up the sound, tap the seal, then swipe the globe to turn it, and pinch or scroll to zoom in. Tap the parked sleigh for Santa’s flight.

## Build and publish

Run `npm ci` and `npm run build` from the repository root. The build bundles the Three.js scene, envelope artwork and soundtrack from `src-globe/` into one self-contained file at `docs/index.html`.

Open that file directly or run `npm run preview` with Python 3 installed and visit http://127.0.0.1:8000/. After edits, rebuild and commit both `docs/index.html` and `docs/sw.js` alongside the source. GitHub Pages publishes the `docs/` folder on `master`.

On HTTPS or localhost the installed card checks for updates at launch, on return to the foreground and when connectivity returns. A complete new build reloads the unopened envelope automatically. After the envelope opens, the current session stays on its original build through playback, gift stops, replays and the sleigh ride. The next launch loads the updated card. Offline launches use the last complete installation.

Use `?Demo=true` to bypass the countdown and show the seek bar. The bar follows the main card or Santa’s flight. Music continues during the gift stops. The pause button stops both sound and animation.

## Music

The card loops a two-minute score in `src-globe/music.mp3`. The arrangement uses only the first 17 seconds of `score/theme.mp3`. It samples the first bell for the new melody and carries the final notes across the loop.

To change the arrangement, edit `score/arrange.py` and run `python score/arrange.py` with Python 3.10 or newer, NumPy, and FFmpeg installed. Run `npm run build` to bundle the rendered track.

The [original gift page](https://nullberri.github.io/christmas/old/) is served from `docs/old/`. It contains the published files from `5de3f3c928366dd1f7583be2e1a860cd09b8ed6d` with the asset paths in the HTML and JavaScript changed from `/christmas/` to `./`. The snowglobe build leaves this folder untouched. The React source is in `legacy/`.

## Black Prius

The card embeds the Blender mesh from `src-globe/prius.json`. Run `blender -b --factory-startup --python-exit-code 1 -P art/prius.py` with Blender 5.3 to regenerate it, then run `npm run build`. Append `-- Prius.blend` to the Blender command to save the editable model as well. The card mirrors the body, instances the wheels and controls each light circuit in `src-globe/car.js`.

## Window displays

The eight miniature interiors share one baked texture, `src-globe/windows.jpg`. The normal build embeds it directly. To regenerate it, run `blender -b --factory-startup -P art/windows.py` from the repository root, then rebuild. The script uses Blender 5.3 with Cycles and selects OptiX when available.

## Santa’s wool

The card also embeds `src-globe/knit.jpg`, a tile of twisted yarn rendered in Cycles. Run `blender -b --factory-startup -P art/knit.py` from the repository root to regenerate it, then rebuild.

## Flight sky

Run `blender -b --factory-startup -P art/moon.py` to regenerate `src-globe/moon.jpg` in Blender 5.3. Cycles renders the crater relief and lava plains in grayscale. The flight shader adds moonlight and the halo. Rebuild the card after changing the image.
