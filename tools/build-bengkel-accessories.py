#!/usr/bin/env python3
"""PRD-97 phase 2: cut the owner's accessory sheet (2026-12-20, 10 x 10 items @ 256 px, transparent background) into
one WebP per item plus the registry file games/data/bengkel-accessories-sheet1.js.

  python3 tools/build-bengkel-accessories.py --sheet <owner sheet.png>   # first time: keep the source as 10 row strips
  python3 tools/build-bengkel-accessories.py                             # rebuild from the kept row strips
  python3 tools/build-bengkel-accessories.py --check                     # exit 1 if any output differs from a rebuild

The source is kept as lossless row strips under assets/bengkel-aksesori/src/ (each < 1 MB, so the heavy-image ratchet
holds). The sheet already has a transparent background, so there is no colour key: each item is its cell cropped to its
own alpha box (+4 px), longest side 192 px, WebP quality 90 with a lossless-quality alpha. Names and categories: PRD-97 section 3.3 (the owner may
rename any item by editing ITEMS below and rebuilding).
"""
import io
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/bengkel-aksesori/src'
OUT = ROOT / 'assets/bengkel-aksesori'
JS = ROOT / 'games/data/bengkel-accessories-sheet1.js'
CELL, PAD, SIDE, LONG_CELLS = 256, 4, 192, 1.2

CATS = [('kepala', 'Kepala'), ('pakaian', 'Pakaian'), ('musik', 'Musik'), ('main', 'Mainan'), ('benda', 'Benda')]
# row by row as on the sheet: id, Indonesian name, category
ITEMS = [
    ('glasses-round', 'Kacamata bulat', 'kepala'), ('crown', 'Mahkota', 'kepala'), ('mic', 'Mikrofon', 'musik'),
    ('mask-star', 'Topeng bintang', 'kepala'), ('skirt', 'Rok', 'pakaian'), ('top-hat', 'Topi tinggi', 'kepala'),
    ('glove-star', 'Sarung tangan bintang', 'pakaian'), ('glasses-star', 'Kacamata bintang', 'kepala'),
    ('guitar-star', 'Gitar bintang', 'musik'), ('teddy', 'Boneka beruang', 'main'),

    ('shoes-glitter', 'Sepatu kilau', 'pakaian'), ('fur-pad', 'Bantal bulu', 'benda'), ('glove-blue', 'Sarung tangan biru', 'pakaian'),
    ('dice', 'Dadu', 'main'), ('feather-band', 'Bando bulu pelangi', 'kepala'), ('headband', 'Ikat kepala', 'kepala'),
    ('mirror', 'Cermin', 'benda'), ('sunglasses', 'Kacamata hitam', 'kepala'), ('stage-disc', 'Panggung bulat', 'benda'),
    ('palette', 'Palet cat', 'benda'),

    ('bow', 'Pita', 'pakaian'), ('piano', 'Piano', 'musik'), ('backpack', 'Ransel', 'pakaian'),
    ('ballet-shoes', 'Sepatu balet', 'pakaian'), ('tie', 'Dasi', 'pakaian'), ('box', 'Kardus', 'benda'),
    ('frame', 'Bingkai', 'benda'), ('baton', 'Tongkat dirigen', 'musik'), ('cane', 'Tongkat jalan', 'benda'),
    ('cake', 'Kue ulang tahun', 'benda'),

    ('basketball', 'Bola basket', 'main'), ('roller', 'Rol cat', 'benda'), ('paint-bucket', 'Ember cat', 'benda'),
    ('garland', 'Kalung bunga', 'pakaian'), ('mask-pink', 'Topeng pink', 'kepala'), ('flower-hat', 'Topi bunga', 'kepala'),
    ('duck', 'Bebek karet', 'main'), ('ruler', 'Penggaris', 'benda'), ('magnet', 'Magnet', 'benda'),
    ('domino', 'Domino', 'main'),

    ('watch', 'Jam tangan', 'pakaian'), ('clapper', 'Papan klep', 'benda'), ('popcorn', 'Berondong', 'benda'),
    ('rainbow-steps', 'Tangga pelangi', 'main'), ('castle', 'Istana', 'benda'), ('comb', 'Sisir pelangi', 'benda'),
    ('jump-boots', 'Sepatu lompat', 'pakaian'), ('bunting', 'Bendera hias', 'benda'), ('shooting-star', 'Bintang jatuh', 'benda'),
    ('bulb', 'Bola lampu', 'benda'),

    ('ring-stack', 'Menara cincin', 'main'), ('abacus', 'Sempoa', 'main'), ('puzzle', 'Keping puzzle', 'main'),
    ('key', 'Kunci', 'benda'), ('book', 'Buku', 'benda'), ('hard-hat', 'Helm proyek', 'kepala'),
    ('butterfly-wings', 'Sayap kupu-kupu', 'pakaian'), ('umbrella', 'Payung', 'benda'), ('scepter', 'Tongkat raja', 'benda'),
    ('star-gold', 'Bintang emas', 'benda'),

    ('soccer-ball', 'Bola sepak', 'main'), ('safari-hat', 'Topi safari', 'kepala'), ('skateboard', 'Papan luncur', 'main'),
    ('circus-tent', 'Tenda sirkus', 'benda'), ('trophy', 'Piala', 'benda'), ('rocket', 'Roket', 'main'),
    ('whistle', 'Peluit', 'musik'), ('disco-ball', 'Bola disko', 'benda'), ('drum', 'Drum', 'musik'),
    ('trumpet', 'Terompet', 'musik'),

    ('triangle-bell', 'Segitiga musik', 'musik'), ('megaphone', 'Toa', 'musik'), ('headphones', 'Headphone', 'kepala'),
    ('music-note', 'Not musik', 'musik'), ('magic-wand', 'Tongkat sihir', 'benda'), ('party-hat', 'Topi pesta', 'kepala'),
    ('gift', 'Kado', 'benda'), ('balloon', 'Balon', 'main'), ('unicycle', 'Sepeda roda satu', 'main'),
    ('cannon', 'Meriam', 'main'),

    ('hoop', 'Simpai', 'main'), ('treasure-map', 'Peta harta', 'benda'), ('binoculars', 'Teropong', 'benda'),
    ('compass', 'Kompas', 'benda'), ('magnifier', 'Kaca pembesar', 'benda'), ('pirate-hat', 'Topi bajak laut', 'kepala'),
    ('chest', 'Peti harta', 'benda'), ('spyglass', 'Teropong panjang', 'benda'), ('sailboat', 'Perahu layar', 'main'),
    ('space-helmet', 'Helm antariksa', 'kepala'),

    ('planet', 'Planet', 'benda'), ('moon', 'Bulan', 'benda'), ('ufo', 'Piring terbang', 'main'),
    ('train', 'Kereta', 'main'), ('race-car', 'Mobil balap', 'main'), ('finish-flag', 'Bendera finis', 'benda'),
    ('medal', 'Medali', 'pakaian'), ('goal', 'Gawang', 'main'), ('racket', 'Raket tenis', 'main'),
    ('lightning', 'Petir', 'benda'),
]
assert len(ITEMS) == 100 and len({i[0] for i in ITEMS}) == 100

# PRD-97 phase 3: items a character holds. grips = points in the item's own box (-.5..5, x right, y down), measured on
# each picture over a .1 grid (scratch contact sheets, 2026-12-20). One grip = one hand, two = both hands. act = the
# behaviour of phase 4 (strum, sing, drum, blow, strike, keys, wave, hold). aim = the point turned to the mouth.
HOLD = {
    'mic': {'grips': [[0, .25]], 'act': 'sing', 'aim': [0, -.38]},
    'guitar-star': {'grips': [[.25, -.2], [-.05, .08]], 'act': 'strum'},
    'drum': {'grips': [[-.22, -.18], [.22, -.18]], 'act': 'drum'},
    'trumpet': {'grips': [[-.1, .05]], 'act': 'blow', 'aim': [-.47, .05]},
    'megaphone': {'grips': [[-.15, .32]], 'act': 'blow', 'aim': [-.45, 0]},
    'whistle': {'grips': [[-.05, .1]], 'act': 'blow', 'aim': [-.4, .3]},
    'triangle-bell': {'grips': [[0, -.42], [.37, .42]], 'act': 'strike'},
    'piano': {'grips': [[-.2, .1], [.2, .1]], 'act': 'keys'},
    'baton': {'grips': [[-.38, .38]], 'act': 'wave'},
    'magic-wand': {'grips': [[-.3, .35]], 'act': 'wave'},
    'scepter': {'grips': [[0, .2]], 'act': 'wave'},
    'racket': {'grips': [[-.33, .33]], 'act': 'wave'},
    'finish-flag': {'grips': [[-.42, .25]], 'act': 'wave'},
    'umbrella': {'grips': [[0, .22]], 'act': 'hold'},
    'magnifier': {'grips': [[-.33, .35]], 'act': 'hold'},
    'spyglass': {'grips': [[.05, -.1]], 'act': 'hold'},
    'balloon': {'grips': [[-.12, .4]], 'act': 'hold'},
    'roller': {'grips': [[-.05, .15]], 'act': 'hold'},
    'key': {'grips': [[.15, -.2]], 'act': 'hold'},
    'cane': {'grips': [[-.1, -.18]], 'act': 'hold'},
    'paint-bucket': {'grips': [[.45, -.05]], 'act': 'hold'},
    'star-gold': {'grips': [[-.28, .38]], 'act': 'hold'},
    'palette': {'grips': [[.28, .18]], 'act': 'hold'},
    'teddy': {'grips': [[-.38, .05], [.38, .05]], 'act': 'hold'},
    'trophy': {'grips': [[-.4, -.2], [.4, -.2]], 'act': 'hold'},
    'book': {'grips': [[-.45, .2], [.45, .2]], 'act': 'hold'},
    'gift': {'grips': [[-.45, .1], [.45, .1]], 'act': 'hold'},
    'basketball': {'grips': [[-.45, 0], [.45, 0]], 'act': 'hold'},
    'soccer-ball': {'grips': [[-.45, 0], [.45, 0]], 'act': 'hold'},
    'hoop': {'grips': [[-.45, 0], [.45, 0]], 'act': 'hold'},
}
assert set(HOLD) <= {i[0] for i in ITEMS}
assert all(1 <= len(h['grips']) <= 2 and all(-.5 <= v <= .5 for g in h['grips'] for v in g) for h in HOLD.values())


def webp(image, **options):
    buf = io.BytesIO()
    image.save(buf, 'WEBP', **options)
    return buf.getvalue()


def keep_source(sheet):
    im = Image.open(sheet).convert('RGBA')
    assert im.size == (CELL * 10, CELL * 10), im.size
    SRC.mkdir(parents=True, exist_ok=True)
    for r in range(10):
        (SRC / f'row-{r + 1:02d}.webp').write_bytes(webp(im.crop((0, r * CELL, CELL * 10, (r + 1) * CELL)), lossless=True, method=6))


def build():
    files, meta = {}, []
    for r in range(10):
        row = Image.open(SRC / f'row-{r + 1:02d}.webp').convert('RGBA')
        for c in range(10):
            item_id, name, cat = ITEMS[r * 10 + c]
            cell = row.crop((c * CELL, 0, (c + 1) * CELL, CELL))
            box = cell.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            x0, y0, x1, y1 = box
            cut = cell.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(CELL, x1 + PAD), min(CELL, y1 + PAD)))
            cut.thumbnail((SIDE, SIDE), Image.LANCZOS)
            files[OUT / f'{item_id}.webp'] = webp(cut, quality=90, alpha_quality=100, method=6)
            k = LONG_CELLS / max(cut.width, cut.height)
            meta.append({'id': item_id, 'name': name, 'cat': cat, 'src': f'../assets/bengkel-aksesori/{item_id}.webp',
                         'w': round(cut.width * k, 3), 'h': round(cut.height * k, 3), **({'hold': HOLD[item_id]} if item_id in HOLD else {})})
    cats = [{'id': cid, 'name': cname, 'items': [m for m in meta if m['cat'] == cid]} for cid, cname in CATS]
    for cat in cats:
        for m in cat['items']:
            del m['cat']
    body = ',\n'.join('  ' + json.dumps(c, ensure_ascii=False) for c in cats)
    files[JS] = ('// GENERATED by tools/build-bengkel-accessories.py from the owner\'s accessory sheet (PRD-97 phase 2). Do not edit;\n'
                 '// rename items in the tool and rebuild. Registers five categories of picture accessories.\n'
                 ';(function () {\n  \'use strict\'\n  if (!globalThis.BengkelAccessories) return\n  const CATS = [\n'
                 + body + '\n  ]\n  for (const cat of CATS) globalThis.BengkelAccessories.register(cat)\n})()\n').encode()
    return files


# PRD-97 B1/B2: what a cut must satisfy. Dark items are where a colour key would have punched holes (the sheet's
# background is transparent, so none is used; these points prove it stays that way)
DARK_POINTS = {'top-hat': [(.5, .45), (.5, .75)], 'sunglasses': [(.3, .5), (.7, .5)], 'mic': [(.5, .3), (.5, .75)]}
MAX_ITEM, MAX_TOTAL, MIN_FRINGE = 40 * 1024, 2560 * 1024, .6


def laws(pictures):
    """pictures: {item id: webp bytes}. Returns a list of failures (empty = every law holds)."""
    fails, total = [], 0
    for item_id, data in pictures.items():
        total += len(data)
        if len(data) > MAX_ITEM:
            fails.append(f'B1 {item_id}: {len(data)} bytes > {MAX_ITEM}')
        im = Image.open(io.BytesIO(data)).convert('RGBA')
        w, h = im.size
        if any(im.getpixel(c)[3] for c in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]):
            fails.append(f'B2 {item_id}: a corner is not transparent')
        for x, y in DARK_POINTS.get(item_id, []):
            if im.getpixel((int(w * x), int(h * y)))[3] < 230:
                fails.append(f'B2 {item_id}: hole at {x},{y} (alpha {im.getpixel((int(w * x), int(h * y)))[3]})')
        lum = lambda p: .2126 * p[0] + .7152 * p[1] + .0722 * p[2]
        px = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
        fringe, solid = [lum(p) for p in px if 25 <= p[3] <= 150], [lum(p) for p in px if p[3] >= 250]
        if fringe and solid and sum(fringe) / len(fringe) < MIN_FRINGE * sum(solid) / len(solid):
            fails.append(f'B2 {item_id}: dark rim (edge luminance under {MIN_FRINGE} of the inside)')
    if total > MAX_TOTAL:
        fails.append(f'B1 total {total} bytes > {MAX_TOTAL}')
    missing = set(DARK_POINTS) - set(pictures)
    if missing:
        fails.append('B2 dark items missing: ' + ', '.join(sorted(missing)))
    return fails


def main(argv):
    if '--sheet' in argv:
        keep_source(argv[argv.index('--sheet') + 1])
    files = build()
    if '--check' in argv:
        stale = [str(p.relative_to(ROOT)) for p, data in files.items() if not p.exists() or p.read_bytes() != data]
        fails = laws({p.stem: p.read_bytes() for p in files if p.suffix == '.webp' and p.exists()})
        for line in (['stale: ' + ', '.join(stale[:5])] if stale else []) + fails[:10]:
            print('FAIL ' + line)
        if not stale and not fails:
            print(f'PASS bengkel accessories: fresh, {len(files) - 1} pictures, B1 sizes and B2 alpha hold')
        return 1 if stale or fails else 0
    OUT.mkdir(parents=True, exist_ok=True)
    for p, data in files.items():
        p.write_bytes(data)
    total = sum(len(d) for p, d in files.items() if p.suffix == '.webp')
    print(f'bengkel accessories: {len(files) - 1} pictures, {total // 1024} kB, biggest {max(len(d) for p, d in files.items() if p.suffix == ".webp") // 1024} kB')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
