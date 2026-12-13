# Christmas snowglobe

[Open the card](https://nullberri.github.io/christmas/) in a WebGL 2 browser. Turn up the sound, tap the seal, then swipe the globe to find the message.

## Build and publish

Run `npm ci` and `npm run build` from the repository root. The build bundles the Three.js scene, envelope artwork and soundtrack from `src-globe/` into one self-contained file at `docs/index.html`.

Open that file directly or run `npm run preview` with Python 3 installed and visit http://127.0.0.1:8000/. After edits, rebuild and commit the updated HTML alongside the source. GitHub Pages publishes the `docs/` folder on `master`.

The earlier React gift page is preserved in `legacy/` with its own package files and Vite configuration.
