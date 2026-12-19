# Sheet C (the glossy sheet, owner 2026-12-19; run with numpy/scipy: <dir>/c/sheet.png -> <dir>/c/faces.pkl): drop the haze, grid lines, numbers, the G marks and the footer; cut each cell into its face(s).
import sys, pickle, numpy as np
from PIL import Image
from scipy import ndimage
S = sys.argv[1]
a = np.array(Image.open(S + '/c/sheet.png').convert('RGBA')).astype(np.int32)
H, W = a.shape[:2]; A = a[:, :, 3]
solid = A > 128
lab, n = ndimage.label(solid, structure=np.ones((3, 3)))
objs = ndimage.find_objects(lab)
info = []
for k, sl in enumerate(objs, 1):
    m = lab[sl] == k; cnt = int(m.sum()); sub = a[sl]
    dark = float(((sub[:, :, :3].sum(2) < 200) & m).sum() / cnt)
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    info.append(dict(k=k, sl=sl, cnt=cnt, dark=dark, box=(x0, y0, x1, y1), cx=(x0 + x1) / 2, cy=(y0 + y1) / 2))
# digits: dark glyphs 14-34 px tall; group them into labels per row
dig = [c for c in info if c['dark'] > .6 and 14 <= c['box'][3] - c['box'][1] <= 34 and c['box'][2] - c['box'][0] <= 34 and c['box'][1] < 1225]
dig.sort(key=lambda c: c['cy'])
rows = []
for c in dig:
    if rows and abs(c['cy'] - rows[-1][-1]['cy']) < 14: rows[-1].append(c)
    else: rows.append([c])
labels = []
for r in rows:
    r.sort(key=lambda c: c['cx']); g = []
    for c in r:
        if g and c['box'][0] - g[-1][-1]['box'][2] < 10: g[-1].append(c)
        else: g.append([c])
    labels.append([(sum(c['cx'] for c in gg) / len(gg), min(c['box'][1] for c in gg), max(c['box'][3] for c in gg), gg) for gg in g])
assert len(labels) == 10, len(labels)
# a label drawn over its face (63: the digits sit on the mouth) is one component with the face: put the label back at
# its column (median of the other rows) and erase only the near-black pixels in its box
colx = [float(np.median([r[i][0] for r in labels if len(r) == 10])) for i in range(10)]
MERGED = []
for ri, r in enumerate(labels):
    if len(r) == 10: continue
    ly0, ly1 = int(np.median([l[1] for l in r])), int(np.median([l[2] for l in r]))
    for ci, cx in enumerate(colx):
        if any(abs(l[0] - cx) < 30 for l in r): continue
        r.append((cx, ly0, ly1, [])); MERGED.append((ri * 10 + ci + 1, int(cx), ly0, ly1))
    r.sort(key=lambda l: l[0])
assert all(len(r) == 10 for r in labels), [len(r) for r in labels]
erase = np.zeros_like(solid)
for r in labels:
    for (_, ly0, ly1, gg) in r:
        for c in gg: erase[c['sl']] |= lab[c['sl']] == c['k']
GCELL = set()
# grid lines: long thin grey runs (a component, or the thin part of one that touches a face)
grey = solid & (np.abs(a[:, :, 0] - a[:, :, 1]) < 24) & (np.abs(a[:, :, 1] - a[:, :, 2]) < 24) & (a[:, :, :3].max(2) < 215)
hl = ndimage.binary_opening(grey, structure=np.ones((1, 41))); vl = ndimage.binary_opening(grey, structure=np.ones((41, 1)))
thick = ndimage.binary_dilation(ndimage.binary_opening(grey, structure=np.ones((6, 6))), structure=np.ones((5, 5)))   # a grey SHAPE, not a line
lines = ndimage.binary_dilation((hl | vl) & ~thick, structure=np.ones((3, 3))) & grey & ~thick
erase |= lines
print('grid-line pixels', int(lines.sum()))
# the superscript G (small dark glyph right of a label, above its baseline) and the footer line
for c in info:
    x0, y0, x1, y1 = c['box']
    if c['box'][1] >= 1225: erase[c['sl']] |= lab[c['sl']] == c['k']; continue
    if c['dark'] > .6 and y1 - y0 <= 14 and x1 - x0 <= 16:
        for ri, r in enumerate(labels):
            for ci, (lx, ly0, ly1, _) in enumerate(r):
                if ly0 - 8 <= c['cy'] <= (ly0 + ly1) / 2 and 0 < c['cx'] - lx < 50: erase[c['sl']] |= lab[c['sl']] == c['k']; GCELL.add(ri * 10 + ci + 1)
for (no, cx, ly0, ly1) in MERGED:
    box = (slice(ly0 - 2, ly1 + 3), slice(cx - 26, cx + 27))
    erase[box] |= (a[box][:, :, :3].max(2) < 110) & solid[box]
keep = solid & ~erase
print('merged labels', MERGED)
print('G cells', len(GCELL), sorted(GCELL))
# cells: column cuts halfway between label centres, row band from the previous label row's bottom to this one's top
faces = []
for ri, r in enumerate(labels):
    top = 0 if ri == 0 else max(l[2] for l in labels[ri - 1]) + 1
    bot = min(l[1] for l in r)
    xs = [l[0] for l in r]
    cuts = [0] + [int((xs[i] + xs[i + 1]) / 2) for i in range(9)] + [W]
    for ci in range(10):
        no = ri * 10 + ci + 1
        cell = np.zeros_like(keep); cell[top:bot, cuts[ci]:cuts[ci + 1]] = True
        m = keep & cell
        cl, cn = ndimage.label(m, structure=np.ones((3, 3)))
        comps = []
        for k, sl in enumerate(ndimage.find_objects(cl), 1):
            mm = cl == k; c = int(mm.sum())
            if c < 8: continue
            px_ = a[mm]; sat = float((px_[:, :3].max(1) - px_[:, :3].min(1)).mean())
            if min(sl[1].stop - sl[1].start, sl[0].stop - sl[0].start) <= 4 and sat < 30:
                print('line piece', no, sl[1].start, sl[0].start, sl[1].stop - sl[1].start, sl[0].stop - sl[0].start); continue
            # a sliver cut by the cell edge belongs to the neighbour; a piece touching the edge is kept only if large
            comps.append(dict(m=mm, cnt=c, x0=sl[1].start, x1=sl[1].stop, y0=sl[0].start, y1=sl[0].stop))
        groups = [comps]
        if no in GCELL:   # G: tens face + units face, split at the widest empty column
            occ = np.zeros(W, bool)
            for c in comps: occ[c['x0']:c['x1']] = True
            xs_ = np.nonzero(occ)[0]; best = (0, None); run = None
            for x in range(xs_[0], xs_[-1]):
                if not occ[x]:
                    run = x if run is None else run
                else:
                    if run is not None and x - run > best[0]: best = (x - run, (run + x) // 2)
                    run = None
            sx = best[1]
            if sx is None or best[0] < 3:   # the two faces touch: cut at the thinnest column of the middle 30-70 %
                L, R = xs_[0], xs_[-1]; colsum = sum(c['m'].sum(0) for c in comps)
                lo, hi = int(L + .3 * (R - L)), int(L + .7 * (R - L))
                sx = lo + int(np.argmin(colsum[lo:hi]))
                print('touching', no, 'cut', sx, 'thinnest', int(colsum[sx]))
            groups = [[c for c in comps if (c['x0'] + c['x1']) / 2 < sx], [c for c in comps if (c['x0'] + c['x1']) / 2 >= sx]]
        for gi, gr in enumerate(groups):
            fm = np.zeros_like(keep)
            for c in gr: fm |= c['m']
            # keep the soft antialiased rim (1 px around the solid face), drop the haze everywhere else
            rim = ndimage.binary_dilation(fm, structure=np.ones((5, 5))) & (A > 0) & ~erase & ~lines
            ys, xs2 = np.nonzero(fm)
            pad = 3; X0, Y0, X1, Y1 = xs2.min() - pad, ys.min() - pad, xs2.max() + 1 + pad, ys.max() + 1 + pad
            img = np.zeros((Y1 - Y0, X1 - X0, 4), np.uint8)
            sel = (fm | rim)[Y0:Y1, X0:X1]
            img[sel] = a[Y0:Y1, X0:X1][sel]
            tag = str(no) + ('ab'[gi] if len(groups) == 2 else '')
            faces.append(dict(tag=tag, no=no, img=Image.fromarray(img).tobytes(), size=(X1 - X0, Y1 - Y0)))
pickle.dump(faces, open(S + '/c/faces.pkl', 'wb'))
print('faces', len(faces))
