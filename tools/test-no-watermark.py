#!/usr/bin/env python3
"""Gate: no picture carries an image generator's watermark (2026-12-18).

Found by eye: 11 shipped backgrounds (every 'Gym pokemon' painting, two G13C landscape gyms) had the generator's
light four-point star in the bottom-right corner. This scans the bottom-right corner of every picture under assets/
that is at least 400 px on its short side and fails on a star-shaped bright blob there.

  python3 tools/test-no-watermark.py              # every picture under assets/
  python3 tools/test-no-watermark.py <dir|file>   # only these (used for the red proof on the old pictures)

Star test, on the largest blob brighter than the corner's border median by 35 (any hue: a star over blue water is
tinted blue): area 150-6000 px, bounding box nearly square (0.8-1.25), fill 28-47 % of the box (the star measures 35-36 %;
flowers and a sprite's claws that tripped the first version measured 57-59 %), its centre in the middle of the box, and the four tips on the box edges' midpoints.
"""
import sys, os, glob
from collections import deque
from PIL import Image

MIN_SIDE = 400


def corner_star(im):
    w, h = im.size
    s = int(min(w, h) * 0.14)
    x0, y0 = w - s, h - s
    c = im.crop((x0, y0, w, h)).convert('RGB')
    cw, ch = c.size
    px = list(c.get_flattened_data() if hasattr(c, "get_flattened_data") else c.getdata())
    br = [(p[0] + p[1] + p[2]) / 3 for p in px]
    border = [br[i] for i in range(cw)] + [br[(ch - 1) * cw + i] for i in range(cw)] + [br[j * cw] for j in range(ch)] + [br[j * cw + cw - 1] for j in range(ch)]
    border.sort()
    med = border[len(border) // 2]
    hot = [b >= med + 35 for b in br]
    seen = bytearray(cw * ch)
    best = []
    for i in range(cw * ch):
        if not hot[i] or seen[i]:
            continue
        comp = []
        q = deque([i])
        seen[i] = 1
        while q:
            k = q.popleft()
            comp.append(k)
            x, y = k % cw, k // cw
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < cw and 0 <= ny < ch:
                    n = ny * cw + nx
                    if hot[n] and not seen[n]:
                        seen[n] = 1
                        q.append(n)
        if len(comp) > len(best):
            best = comp
    if not (150 <= len(best) <= 6000):
        return None
    xs = [k % cw for k in best]
    ys = [k // cw for k in best]
    bx0, bx1, by0, by1 = min(xs), max(xs), min(ys), max(ys)
    bw, bh = bx1 - bx0 + 1, by1 - by0 + 1
    if not (0.8 <= bw / bh <= 1.25):
        return None
    fill = len(best) / (bw * bh)
    if not (0.28 <= fill <= 0.47):
        return None
    cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
    if abs(cx - (bx0 + bx1) / 2) > bw * 0.08 or abs(cy - (by0 + by1) / 2) > bh * 0.08:
        return None
    # the four tips: the blob touches each box edge near that edge's middle
    pts = set(best)
    mid = lambda a, b: (a + b) // 2
    def near(x, y):
        return any(((y + dy) * cw + (x + dx)) in pts for dx in range(-int(bw * 0.12), int(bw * 0.12) + 1) for dy in (0,))
    tips = [near(mid(bx0, bx1), by0), near(mid(bx0, bx1), by1)]
    tips += [any((yy * cw + bx0) in pts for yy in range(mid(by0, by1) - int(bh * 0.12), mid(by0, by1) + int(bh * 0.12) + 1)),
             any((yy * cw + bx1) in pts for yy in range(mid(by0, by1) - int(bh * 0.12), mid(by0, by1) + int(bh * 0.12) + 1))]
    if not all(tips):
        return None
    return (x0 + bx0, y0 + by0, bw, bh, round(fill, 2))


def main():
    args = sys.argv[1:] or ['assets']
    files = []
    for a in args:
        if os.path.isdir(a):
            files += [f for f in glob.glob(os.path.join(a, '**', '*'), recursive=True) if f.lower().endswith(('.webp', '.png', '.jpg', '.jpeg'))]
        else:
            files.append(a)
    scanned, hits = 0, []
    for f in sorted(files):
        try:
            with Image.open(f) as im:
                if min(im.size) < MIN_SIDE:
                    continue
                scanned += 1
                r = corner_star(im)
        except Exception:
            continue
        if r:
            hits.append((f, r))
    for f, r in hits:
        print(f'  FAIL watermark star in {f} at x {r[0]} y {r[1]}, {r[2]}x{r[3]} px, fill {r[4]}')
    print(f'test-no-watermark: {scanned} pictures scanned, {len(hits)} with a generator star')
    sys.exit(1 if hits else 0)


if __name__ == '__main__':
    main()
