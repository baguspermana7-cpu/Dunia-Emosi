"""
Pictures for English Adventure key words of the small-child mode that G27 does not draw (PRD-60D stage 2b).
Source: Microsoft Fluent Emoji 3D (MIT licence, github.com/microsoft/fluentui-emoji), same treatment as
tools/spelling_fluent_pics.py: dark rim, trimmed, longest side 192 px, webp.

    ~/.venvs/kokoro/bin/python tools/english_fluent_pics.py [out-dir]

Only concrete words whose emoji draws exactly that thing. The list is tools/english-pics-extra.json ("new").
--sheet also writes _sheet.png, every picture with its word, for the check by eye.
"""
import os, io, sys, json, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(ROOT, 'assets', 'english', 'pics')
BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/'
SRC = {w: tuple(v) for w, v in json.load(open(os.path.join(ROOT, 'tools', 'english-pics-extra.json'), encoding='utf-8'))['new'].items()}
MAX = 192
RIM = 4
INK = (58, 40, 30)


def fetch(name):
    f = name.lower().replace(' ', '_')
    d = urllib.parse.quote(name)
    for path in (f'{d}/3D/{f}_3d.png', f'{d}/Default/3D/{f}_3d_default.png'):
        try:
            req = urllib.request.Request(BASE + path, headers={'User-Agent': 'curl/8'})
            return Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=30).read())).convert('RGBA')
        except Exception:
            continue
    return None


def outline(im):
    im = im.crop(im.getchannel('A').getbbox())
    im.thumbnail((MAX - 2 * RIM, MAX - 2 * RIM), Image.LANCZOS)
    w, h = im.size
    canvas = Image.new('RGBA', (w + 2 * RIM, h + 2 * RIM), (0, 0, 0, 0))
    canvas.alpha_composite(im, (RIM, RIM))
    a = canvas.getchannel('A')
    grown = a.filter(ImageFilter.MaxFilter(2 * RIM + 1)).filter(ImageFilter.GaussianBlur(0.8))
    rim = Image.new('RGBA', canvas.size, INK + (0,))
    rim.putalpha(grown)
    rim.alpha_composite(canvas)
    return rim


def main():
    os.makedirs(OUT, exist_ok=True)
    bad = []
    for word, (name, _id) in SRC.items():
        src = fetch(name)
        if src is None:
            bad.append(word)
            continue
        img = outline(src)
        assert np.asarray(img.getchannel('A')).max() == 255, word
        img.save(os.path.join(OUT, word + '.webp'), 'WEBP', quality=90, method=6)
    print('written', len(SRC) - len(bad), 'of', len(SRC), 'missing:', ' '.join(bad) or 'none')
    # contact sheet for the human check: every picture with its word under it
    if '--sheet' in sys.argv:
        from PIL import ImageDraw
        words = [w for w in SRC if w not in bad]
        cols = 6
        rows = (len(words) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * 210, rows * 230), (255, 249, 231))
        d = ImageDraw.Draw(sheet)
        for i, w in enumerate(words):
            im = Image.open(os.path.join(OUT, w + '.webp')).convert('RGBA')
            x, y = (i % cols) * 210 + 9, (i // cols) * 230 + 4
            sheet.paste(im, (x + (192 - im.width) // 2, y + (192 - im.height) // 2), im)
            d.text((x + 4, y + 200), w, fill=(40, 30, 30))
        sheet.save(os.path.join(OUT, '_sheet.png'))


if __name__ == '__main__':
    main()
