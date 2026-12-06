"""
Pictures for the G27 "At Home" and "Al-Qur'an" words, which the owner's asset
sheets do not contain. Source: Microsoft Fluent Emoji 3D (MIT licence,
github.com/microsoft/fluentui-emoji) -- see assets/spelling/obj/FLUENT-EMOJI-LICENSE.txt.

    ~/.venvs/kokoro/bin/python tools/spelling_fluent_pics.py

Each sprite gets a dark rim so it sits with the sheet art (which is outlined),
is trimmed to its content and written to assets/spelling/obj/<word>.webp.
Only concrete, unambiguous objects are used: the emoji "Mobile phone" draws a
tablet, so there is no "phone"; no figures of people or angels.
"""
import os, io, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'assets', 'spelling', 'obj')
BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/'
# jsDelivr answers 403 for some files of this repo (seen 2026-12-06: Hippopotamus); GitHub's raw host is the fallback
BASES = (BASE, 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/')
SRC = {
    # At Home -- only what the owner's sheets do not draw (bed, clock, key, spoon, broom, mirror, bucket,
    # basket, toothbrush, umbrella and toilet use the shared library since 2026-10-16)
    'sofa': 'Couch and lamp', 'bowl': 'Bowl with spoon', 'soap': 'Soap', 'radio': 'Radio', 'teapot': 'Teapot',
    'television': 'Television', 'candle': 'Candle', 'bathtub': 'Bathtub', 'sponge': 'Sponge',
    # Al-Qur'an ("quran" comes from the owner's sheet; moon, star and palm from the shared library since 2026-10-17)
    'mosque': 'Mosque', 'kaaba': 'Kaaba', 'camel': 'Camel', 'beads': 'Prayer beads', 'desert': 'Desert', 'sunrise': 'Sunrise',
    'prayer': 'Palms up together',
}
# PRD-66C S1 (2026-12-06): words the owner's sheets and the named library do not draw. Every picture was
# looked at after fetching; an emoji that can be read as another word was left out (no "pick", no "ox",
# no "rat", no "cricket", no "Pea pod"), and so was every person, weapon, drink with alcohol and pig. Fetched,
# looked at and dropped: fog (white blobs), ski (reads as a boot), nest, sunset (a city), chestnut, elevator
# and parachute (people), butter (reads as cheese), cyclone (a spiral), curry (soup), projector (a camera),
# shuttlecock (the racket dominates), loudspeaker (reads as a megaphone).
SRC.update({
    # animals
    'ant': 'Ant', 'badger': 'Badger', 'bat': 'Bat', 'beaver': 'Beaver', 'chipmunk': 'Chipmunk',
    'hippopotamus': 'Hippopotamus', 'leopard': 'Leopard', 'lizard': 'Lizard', 'moose': 'Moose',
    'orangutan': 'Orangutan', 'otter': 'Otter', 'raccoon': 'Raccoon', 'rhinoceros': 'Rhinoceros', 'sloth': 'Sloth',
    'snake': 'Snake', 'dinosaur': 'T-rex', 'mammoth': 'Mammoth', 'rooster': 'Rooster', 'buffalo': 'Water buffalo',
    'llama': 'Llama', 'seal': 'Seal', 'oyster': 'Oyster', 'coral': 'Coral', 'spider': 'Spider',
    'mosquito': 'Mosquito', 'fly': 'Fly', 'beetle': 'Beetle', 'worm': 'Worm', 'scorpion': 'Scorpion', 'swan': 'Swan',
    'dove': 'Dove', 'web': 'Spider web',
    # fruit and food
    'peach': 'Peach', 'lemon': 'Lemon', 'blueberry': 'Blueberries', 'olive': 'Olive', 'tangerine': 'Tangerine',
    'bagel': 'Bagel', 'burrito': 'Burrito', 'croissant': 'Croissant', 'dumpling': 'Dumpling', 'lollipop': 'Lollipop',
    'pie': 'Pie', 'pretzel': 'Pretzel', 'sandwich': 'Sandwich', 'spaghetti': 'Spaghetti', 'sushi': 'Sushi',
    'taco': 'Taco', 'waffle': 'Waffle',
    # kitchen
    'honey': 'Honey pot', 'salt': 'Salt', 'chopsticks': 'Chopsticks', 'knife': 'Kitchen knife',
    'jar': 'Jar',
    # vehicles
    'ambulance': 'Ambulance', 'canoe': 'Canoe', 'ferry': 'Ferry', 'speedboat': 'Speedboat',
    'locomotive': 'Locomotive', 'monorail': 'Monorail', 'wheelchair': 'Manual wheelchair', 'wheel': 'Wheel',
    'minibus': 'Minibus',
    # music
    'banjo': 'Banjo', 'saxophone': 'Saxophone', 'headphone': 'Headphone',
    # clothes
    'coat': 'Coat', 'dress': 'Dress', 'jeans': 'Jeans', 'swimsuit': 'One-piece swimsuit', 'sandal': 'Thong sandal',
    'vest': 'Safety vest', 'purse': 'Purse', 'handbag': 'Handbag', 'briefcase': 'Briefcase', 'watch': 'Watch',
    'hat': 'Womans hat', 'sneaker': 'Running shoe', 'crown': 'Crown',
    # house and school
    'shower': 'Shower', 'plug': 'Electric plug', 'telephone': 'Telephone',
    'lotion': 'Lotion bottle', 'frame': 'Framed picture', 'pill': 'Pill',
    'calendar': 'Calendar', 'clipboard': 'Clipboard', 'notepad': 'Spiral notepad', 'printer': 'Printer',
    'keyboard': 'Keyboard', 'newspaper': 'Newspaper', 'scroll': 'Scroll',
    # nature and sky
    'tulip': 'Tulip', 'hibiscus': 'Hibiscus', 'bouquet': 'Bouquet', 'clover': 'Four leaf clover',
    'feather': 'Feather', 'lightning': 'Cloud with lightning',
    'snow': 'Cloud with snow',
    # sports and toys
    'baseball': 'Baseball', 'volleyball': 'Volleyball', 'sled': 'Sled',
    'medal': 'Sports medal', 'stopwatch': 'Stopwatch',
    'joystick': 'Joystick', 'pawn': 'Chess pawn', 'ribbon': 'Ribbon', 'boomerang': 'Boomerang',
    # park, tools, camping
    'slide': 'Playground slide', 'carousel': 'Carousel horse', 'ticket': 'Ticket',
    'toolbox': 'Toolbox', 'clamp': 'Clamp', 'needle': 'Sewing needle', 'thread': 'Thread', 'yarn': 'Yarn',
    'brick': 'Brick', 'hook': 'Hook', 'barrel': 'Oil drum', 'hut': 'Hut', 'knot': 'Knot',
})
MAX = 192       # longest side, px -- sharper than the sheet crops, still tiny
RIM = 4         # outline width at MAX
PAD = 3         # clear margin outside the rim: a rim that touches the canvas edge reads as a crop to qa-g27-pics (b)
INK = (58, 40, 30)


def fetch(name):
    f = name.lower().replace(' ', '_')
    d = urllib.parse.quote(name)
    for base in BASES:
        for path in (f'{d}/3D/{f}_3d.png', f'{d}/Default/3D/{f}_3d_default.png'):
            try:
                return Image.open(io.BytesIO(urllib.request.urlopen(base + path, timeout=30).read())).convert('RGBA')
            except Exception:
                continue
    raise SystemExit('cannot fetch ' + name)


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
    if not PAD:
        return rim
    out = Image.new('RGBA', (rim.width + 2 * PAD, rim.height + 2 * PAD), (0, 0, 0, 0))
    out.alpha_composite(rim, (PAD, PAD))
    return out


def main():
    # a picture already on disk is kept byte-for-byte (the At Home and Al-Qur'an words must not change);
    # --force re-renders it, a word list after the flags renders only those words
    force = '--force' in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for word, name in SRC.items():
        if only and word not in only:
            continue
        if not force and os.path.exists(os.path.join(OUT, word + '.webp')):
            continue
        img = outline(fetch(name))
        assert np.asarray(img.getchannel('A')).max() == 255, word
        img.save(os.path.join(OUT, word + '.webp'), 'WEBP', quality=90, method=6)
        print('ok', word, img.size)


if __name__ == '__main__':
    main()
