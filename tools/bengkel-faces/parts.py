# Split every face into the layers the game animates, then pack one lossless atlas per sheet.
#   base   the face as drawn, with each open eye's pupil area filled with that eye's own white
#   pupil  the pupil (with its shine) of each open eye; it shifts sideways for a glance, never past the white
#   lid    a closed lid for each open eye: the eye's own frame colour, with a lash line of the face's own ink
#   mouth  the mouth component; it stretches down from its top edge when the face talks or laughs
# Every pixel of base, pupil and mouth is copied from the sheet; only the lid is painted, from the face's colours.
import sys, json, pickle, numpy as np
from PIL import Image
from scipy import ndimage
S, sheet, src, out_img, out_json = sys.argv[1:6]
F = pickle.load(open(src, 'rb'))
N4 = ndimage.generate_binary_structure(2, 1); N8 = np.ones((3, 3), bool)

def parts(f):
    a = np.array(Image.frombytes('RGBA', f['size'], f['img'])).astype(np.int32)
    h, w = a.shape[:2]; A = a[:, :, 3]; rgb = a[:, :, :3]; mx = rgb.max(2); mn = rgb.min(2)
    solid = A > 128
    white = (A > 200) & (mn > 175) & (mx - mn < 45)
    ink = rgb[solid & (mx < 90)]
    inkc = tuple(int(v) for v in np.median(ink, 0)) if len(ink) > 20 else (34, 30, 48)
    lab, n = ndimage.label(white, structure=N4)
    eyes = []
    for k in range(1, n + 1):
        reg = lab == k; area = int(reg.sum())
        if area < 20: continue
        # the opening: every pixel between the white's ends on its row AND on its column, so a pupil that touches the
        # eye's outline (the white then is a C, not a ring) still counts as inside
        ys_, xs_ = np.nonzero(reg); rs = np.zeros_like(reg); cs_ = np.zeros_like(reg)
        for y in np.unique(ys_): r_ = xs_[ys_ == y]; rs[y, r_.min():r_.max() + 1] = True
        for x in np.unique(xs_): c_ = ys_[xs_ == x]; cs_[c_.min():c_.max() + 1, x] = True
        filled = (rs & cs_) | reg
        # a pupil that touches the outline on one side breaks a row span for a line or two: close those gaps
        filled = ndimage.binary_fill_holes(ndimage.binary_closing(filled, structure=np.ones((5, 1)), border_value=0) | ndimage.binary_closing(filled, structure=np.ones((1, 5)), border_value=0) | filled)
        inner = filled & ~reg
        if inner.sum() < 6: continue
        dark = inner & (mx < 120)
        dl, dn = ndimage.label(dark, structure=N8)
        if not dn: continue
        sizes = ndimage.sum(dark, dl, range(1, dn + 1)); bd = dl == (1 + int(np.argmax(sizes)))
        if bd.sum() < .04 * filled.sum(): continue
        def round_pupil(m):
            ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); bw, bh = x1 - x0 + 1, y1 - y0 + 1
            if not (.6 <= bw / bh <= 1.7): return False
            cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
            probes = [(cy, x0 + round(.3 * bw)), (cy, x0 + round(.7 * bw)), (y0 + round(.3 * bh), cx), (y0 + round(.7 * bh), cx)]
            return all(inner[p] for p in probes)   # a round pupil, not an arc (a closed or happy eye)
        # the dark part, or the dark part with its shine (a shine can cut the dark in two)
        if not (round_pupil(bd) or round_pupil(inner)): continue
        # glance room: the white left of and right of the pupil on every pupil row
        iy, ix = np.nonzero(inner); room = []
        for y in range(iy.min(), iy.max() + 1):
            row = np.nonzero(filled[y])[0]; irow = np.nonzero(inner[y])[0]
            if len(irow): room.append(min(irow.min() - row.min(), row.max() - irow.max()))
        room = max(0, min(room) - 1) if room else 0
        sclera = tuple(int(v) for v in np.median(rgb[reg & (mn > 215)] if (reg & (mn > 215)).sum() > 5 else rgb[reg], 0))
        ring = ndimage.binary_dilation(filled, structure=N8, iterations=4) & ~ndimage.binary_dilation(filled, structure=N8, iterations=1) & solid & (mx >= 90) & ~white
        lid = tuple(int(v) for v in np.median(rgb[ring], 0)) if ring.sum() > 8 else inkc
        eyes.append(dict(filled=filled, inner=inner, room=int(room), sclera=sclera, lid=lid))
    # mouth: the widest piece under the eyes, near the middle (cheek marks sit at the sides, toppers on top)
    eye_bottom = max((np.nonzero(e['filled'])[0].max() for e in eyes), default=int(h * .45))
    cl, cn = ndimage.label(solid, structure=N8); mouth = None; best = 0
    for k in range(1, cn + 1):
        m = cl == k; ys, xs = np.nonzero(m); cnt = len(ys)
        if cnt < 25: continue
        mw, mh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        cx_ = (xs.min() + xs.max()) / 2
        if ys.min() < eye_bottom - 2 or mw < max(10, .18 * w) or mw < 1.2 * mh or not (.3 * w <= cx_ <= .7 * w): continue
        if any((m & e['filled']).any() for e in eyes): continue
        if ys.max() > best: best, mouth = ys.max(), m   # the lowest one: sunglasses sit above the mouth
    if mouth is None: mouth = tongue_mouth(a, rgb, A, mx, h, w)
    # an eye whose pupil reaches the outline cannot glance (its white would show a cut): it only blinks
    for e in eyes:
        reach = ndimage.binary_dilation(e['inner'], structure=N8, iterations=2) & ~e['filled'] & (mx < 120) & solid
        touching = (ndimage.binary_dilation(e['inner'] & (mx < 120), structure=N8, iterations=1) & reach).any()
        if touching: e['room'] = 0
    return a, eyes, mouth, inkc

def tongue_mouth(a, rgb, A, mx, h, w):
    # a mouth drawn into the face's outline: the pink tongue in the lower half, grown through the mouth's own dark
    # outline and dark red inside, never further than a box around the tongue
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    tongue = (A > 180) & (r > 215) & (g >= 70) & (g <= 135) & (b >= 95) & (b <= 170)
    tl, tn = ndimage.label(tongue, structure=N4); best = None; bs = 0
    for k in range(1, tn + 1):
        m = tl == k; ys, xs = np.nonzero(m)
        if ys.mean() > .55 * h and .25 * w <= xs.mean() <= .75 * w and len(ys) > bs: bs, best = len(ys), m   # cheeks sit at the sides
    if best is None or bs < 10: return None
    ys, xs = np.nonzero(best); tw, th = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    box = np.zeros_like(best)
    box[max(0, ys.min() - max(4, int(th * .7))):ys.max() + 5, max(0, xs.min() - max(3, int(tw * .35))):xs.max() + 1 + max(3, int(tw * .35))] = True
    mouthish = (A >= 30) & (tongue | (mx < 130) | ((r > 120) & (r < 200) & (g < 90) & (b < 120) & (r > b + 30))) & box
    grown = ndimage.binary_propagation(best, structure=N8, mask=mouthish | best)
    return grown | (ndimage.binary_dilation(grown, structure=N8) & (A > 0) & (A < 200))

def crop(img, mask, grow=1):
    m = ndimage.binary_dilation(mask, structure=N8, iterations=grow) & (img[:, :, 3] > 0) if grow else mask
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sub = m[y0:y1, x0:x1]; out[sub] = img[y0:y1, x0:x1][sub]
    return out, (int(x0), int(y0))

sprites = []   # (key, array)
meta = []
for f in F:
    tag = f['tag'].replace('-1', 'a').replace('-2', 'b')
    a, eyes, mouth, inkc = parts(f)
    h, w = a.shape[:2]
    base = a.copy()
    rec = dict(id=sheet + tag, n=f['no'], t=tag, w=w, h=h, eyes=[], mouth=None)
    if f.get('donor'): rec['donor'] = f['donor']
    for i, e in enumerate(eyes):
        # the pupil sprite carries 1 px of its soft edge; the hole under it is 2 px wider, so no ring of grey edge
        # stays behind when it moves
        pmask = ndimage.binary_dilation(e['inner'], structure=N8) & e['filled']
        pupil, (px0, py0) = crop(a, pmask, 0)
        e['hole'] = ndimage.binary_dilation(e['inner'], structure=N8, iterations=2) & e['filled']
        if e['room'] > 0:
            # the white under the pupil, grown in from the white around it (the white is shaded, a flat fill shows)
            hole = e['hole']; img = base[:, :, :3].astype(float); known = e['filled'] & ~hole
            img[hole] = e['sclera']
            for _ in range(120):
                acc = np.zeros_like(img); cnt = np.zeros(hole.shape)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    sh = np.roll(np.roll(img, dy, 0), dx, 1); ok = np.roll(np.roll(known | hole, dy, 0), dx, 1)
                    acc += sh * ok[:, :, None]; cnt += ok
                img[hole] = (acc[hole] / np.maximum(cnt[hole], 1)[:, None])
            base[hole, :3] = np.clip(np.round(img[hole]), 0, 255).astype(np.int32); base[hole, 3] = 255
        # the lid: the eye's whole opening in the frame colour, a soft lower edge, and the lash line across it
        fy, fx = np.nonzero(e['filled']); y0, y1, x0, x1 = fy.min(), fy.max() + 1, fx.min(), fx.max() + 1
        lid = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sub = e['filled'][y0:y1, x0:x1]
        # the lid reaches 1 px past the white so the white's soft rim never peeks round a closed eye
        grow = ndimage.binary_dilation(e['filled'], structure=N8)
        fy, fx = np.nonzero(grow); y0, y1, x0, x1 = fy.min(), fy.max() + 1, fx.min(), fx.max() + 1
        lid = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sub = grow[y0:y1, x0:x1]
        lid[sub] = list(e['lid']) + [255]
        hh, ww = lid.shape[:2]; yy, xx = np.mgrid[0:hh, 0:ww]
        # the lash line: an arc that sags in the middle (a closed eye), about 1/9 of the eye tall, at 62 % of its height
        t = (xx - (ww - 1) / 2) / max(1, (ww - 1) / 2); line_y = hh * .58 + hh * .14 * (1 - t * t)
        thick = max(1.6, hh * .11)
        d = np.abs(yy - line_y); cov = np.clip(thick / 2 + .5 - d, 0, 1) * sub
        for c in range(3): lid[:, :, c] = (lid[:, :, c] * (1 - cov) + inkc[c] * cov).astype(np.uint8)
        # the edge of the opening keeps the sheet's own soft rim: lid alpha follows the white's alpha there
        lid[:, :, 3] = np.where(sub, 255, 0)
        sprites.append((rec['id'] + '/p' + str(i), pupil)); sprites.append((rec['id'] + '/l' + str(i), lid))
        rec['eyes'].append(dict(p=[px0, py0, pupil.shape[1], pupil.shape[0]], l=[int(x0), int(y0), ww, hh], room=e['room']))
    if mouth is not None:
        m, (mx0, my0) = crop(a, mouth, 1)
        sprites.append((rec['id'] + '/m', m)); rec['mouth'] = [mx0, my0, m.shape[1], m.shape[0]]
    sprites.append((rec['id'] + '/b', base.astype(np.uint8)))
    meta.append(rec)

# shelf packing, tallest first, 2 px gutter
PAD = 2; WIDTH = 2048
order = sorted(range(len(sprites)), key=lambda i: -sprites[i][1].shape[0])
x = y = shelf = 0; pos = {}
for i in order:
    sh, sw = sprites[i][1].shape[:2]
    if x + sw + PAD > WIDTH: x = 0; y += shelf + PAD; shelf = 0
    pos[sprites[i][0]] = (x, y); x += sw + PAD; shelf = max(shelf, sh)
H = y + shelf
atlas = np.zeros((H, WIDTH, 4), np.uint8)
for key, arr in sprites:
    px_, py_ = pos[key]; atlas[py_:py_ + arr.shape[0], px_:px_ + arr.shape[1]] = arr
Image.fromarray(atlas).save(out_img, lossless=True, quality=100, method=6)
for rec in meta:
    rec['b'] = list(pos[rec['id'] + '/b'])
    for i, e in enumerate(rec['eyes']): e['pa'] = list(pos[rec['id'] + '/p' + str(i)]); e['la'] = list(pos[rec['id'] + '/l' + str(i)])
    if rec['mouth']: rec['ma'] = list(pos[rec['id'] + '/m'])
json.dump(meta, open(out_json, 'w'), separators=(',', ':'))
# a lossless round trip: the atlas holds every sheet pixel unchanged
back = np.array(Image.open(out_img).convert('RGBA')); vis = atlas[:, :, 3] > 0
print(sheet, 'faces', len(meta), 'open eyes', sum(len(r['eyes']) for r in meta), 'mouths', sum(1 for r in meta if r['mouth']),
      'atlas', WIDTH, 'x', H, 'exact', bool((back[vis] == atlas[vis]).all() and (back[:, :, 3] == atlas[:, :, 3]).all()))
