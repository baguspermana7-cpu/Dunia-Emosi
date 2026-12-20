#!/usr/bin/env python3
"""PRD-102: alpha mask of the open sky in the stadium plate gym2_m.webp.

The painted stadium is a daytime picture. ArenaLight draws its sun, moon, stars and night sky wash only where this
mask is opaque, so the disc never lands on a tree or a stand. Output: assets/background/Gym pokemon/gym2_m.sky.webp
(RGBA, white with the sky as alpha, 298x533 = the plate / 3; scaled with the plate by mask-size: cover).

  python3 tools/make-sky-mask.py            write the mask and print the covered share
  python3 tools/make-sky-mask.py --check    only print the numbers (exit 1 if the mask touches the stands/trees)
"""
import sys
from PIL import Image, ImageChops, ImageFilter

SRC = 'assets/background/Gym pokemon/gym2_m.webp'
DST = 'assets/background/Gym pokemon/gym2_m.sky.webp'
W, H = 298, 533
TOP = 0.245            # the stand roof sits below this fraction of the plate height; nothing under it is sky


def build():
    im = Image.open(SRC).convert('RGB').resize((W, H), Image.LANCZOS)
    r, g, b = im.split()
    blue = ImageChops.subtract(b, r).point(lambda v: 255 if v > 38 else 0)             # clear blue sky
    airy = ImageChops.subtract(b, g).point(lambda v: 255 if v > -6 else 0)             # not green (trees)
    blue = ImageChops.multiply(blue, airy)
    lo = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v > 196 else 0)   # white cloud
    cloud = ImageChops.multiply(lo, airy)
    m = ImageChops.lighter(blue, cloud)
    cut = Image.new('L', (W, H), 0)
    cut.paste(255, (0, 0, W, int(H * TOP)))
    m = ImageChops.multiply(m, cut)
    m = m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    return m


def main():
    m = build()
    hist = m.histogram()
    share = sum(hist[128:]) / float(W * H)
    below = m.crop((0, int(H * TOP) + 4, W, H))
    leak = sum(below.histogram()[16:])
    print('sky covers %.1f %% of the plate; %d opaque px below the roofline' % (share * 100, leak))
    if '--check' in sys.argv:
        sys.exit(1 if leak else 0)
    out = Image.new('RGBA', (W, H), (255, 255, 255, 0))
    out.putalpha(m)
    out.save(DST, 'WEBP', lossless=True, quality=100, method=6)
    import os
    print('wrote', DST, os.path.getsize(DST), 'bytes')


main()
