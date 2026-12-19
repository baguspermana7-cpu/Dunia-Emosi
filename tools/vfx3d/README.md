# 3D projectiles for Duel Kartu (owner 2026-12-19: "gunakan sculta utk buat 3d")

Each piece is modelled in Sculta (`*.sculta`, `~/.local/bin/sculta`), exported to glTF, rendered by Blender headless
as a 16-frame tumble (Cycles CPU, transparent film, Standard view transform so the colours stay saturated), then packed
into one 2048x128 lossy WebP strip in `games/assets/vfx3d/`. `games/vfx-poke.js` plays a strip as a looping
background-position step animation while the piece flies.

    sculta eval --scene --out leaf.glb leaf.sculta
    ~/tools/blender/blender -b --factory-startup -noaudio --python render.py -- leaf.glb frames leaf
    python3 pack.py . ../../games/assets/vfx3d leaf     # needs Pillow; reads frames/leaf-00..15.png

Pieces: leaf (grass, flying debris), rock (rock, ground, flying debris), ice, blade (steel), star (fairy), gem
(psychic), drop (water), glove (fighting).

Added 2026-12-19 ("banyak vfx utk pertarungan", in addition to the effects already there): flame (fire, dragon mix),
bolt (electric), feather (flying), bubble (poison, yellow-green), scale (dragon, orange), wisp (ghost, teal),
crescent (dark, crimson). They fly as impact debris (`SHATTER` in `games/vfx-poke.js`), so every type now throws
3D pieces. Colours follow `HUEFIX`: no violet anywhere.
