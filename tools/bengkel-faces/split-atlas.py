# Split a picture-face atlas into lossless WebP pieces under the 1 MB image ratchet (PRD-63 E3), cutting only on rows
# no sprite crosses. Prints [file, y0] per piece for games/data/bengkel-faces.js.
#   python3 tools/bengkel-faces/split-atlas.py <atlas.webp> <out prefix> <clean rows, comma separated>
import sys, io, os
from PIL import Image
src, prefix, rows = sys.argv[1], sys.argv[2], [int(r) for r in sys.argv[3].split(',')]
LIMIT = 950_000
im = Image.open(src); W, H = im.size
def size(y0, y1):
    b = io.BytesIO(); im.crop((0, y0, W, y1)).save(b, 'WEBP', lossless=True, quality=100, method=6, exact=True); return b.tell()
cuts, y0 = [], 0
while y0 < H:
    best = None
    for y in [r for r in rows if r > y0] + [H]:
        if size(y0, y) <= LIMIT: best = y
        else: break
    assert best, 'no clean row keeps the piece under the limit from y=%d' % y0
    cuts.append((y0, best)); y0 = best
for i, (a, b) in enumerate(cuts):
    p = '%s-%d.webp' % (prefix, i + 1)
    piece = im.crop((0, a, W, b)); piece.save(p, 'WEBP', lossless=True, quality=100, method=6, exact=True)
    back = Image.open(p).convert('RGBA'); orig = piece.convert('RGBA')
    exact = all(x == y for x, y in zip(back.getdata(), orig.getdata()) if y[3])
    print(os.path.basename(p), a, b, os.path.getsize(p), 'exact', exact)
