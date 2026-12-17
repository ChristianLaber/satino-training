# Satino brand training – review version (Module 0 and 1)

This repository contains only the finished game, published with GitHub Pages.
Open `index.html` in a browser via the Pages link – there is nothing to install or build.

| Folder / file | What it is |
| --- | --- |
| `index.html` | The page: layout, styles, start screen, buttons |
| `main.js` | The whole game logic (three.js 3D scene, character, rooms, interactions) |
| `lib/` | The 3D engine three.js and the animation library GSAP (local copies, no external CDN) |
| `models/` | 3D models of the lobby, the brand archive and both characters (`.glb`), baked light (`*_lm.png`), video poster |
| `textures/` | Material surfaces such as wood, stone tiles, plaster, leather, fabric (`.webp`) |
| `audio/` | English narration (`.mp3`) |
| `video/` | Satino brand video for the lobby screen |
| `fonts/` | Restart Hard, the Satino brand font (department OTFs converted to hinted woff2) |
| `texts.json` | All on-screen and narration texts in one place |
| `ASSETS.sha256` | Checksums, to verify every file is unchanged |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
