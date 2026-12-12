# FastNoiseLite (vendored)

- Source: https://github.com/Auburn/FastNoiseLite, tag `v1.1.1`, file `JavaScript/FastNoiseLite.js`
- sha256: `5429dd4a9ca8bd7aaabd167157e058304efb75f237094d1ea3fd87464215aa65`
- License: MIT (`LICENSE` in this folder, copied from the same tag)
- Form: ES module (`export default class FastNoiseLite`). Load it with dynamic `import()`; no build step.
- No network calls and no eval in the file (checked with grep when vendored).
- Used by: `games/gym-card.js` (procedural foil and field textures for Duel Kartu).
- Gate: `tools/test-vendor-fastnoiselite.mjs` (sha256 pin, determinism, value range).

Update: download the new tag's file, update the sha256 here and in the gate, run the gate.
