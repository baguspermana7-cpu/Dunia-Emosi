# Sheet B (the outlined sheet, owner 2026-12-19): erase the numbers, cut each cell (and each two-mouth G cell into a/b)
# into one face with its soft rim, write faces.pkl. Then: parts.py <dir> B faces.pkl faces-b.webp faces-b.json
#   python3 tools/bengkel-faces/cut-b.py <dir with sheet.png>
import json, sys, math
from PIL import Image, ImageDraw
S = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else S
src = Image.open(S + '/sheet.png').convert('RGBA'); W, H = src.size; px = src.load()
LT = [126, 277, 425, 575, 710, 833, 941, 1043, 1135, 1224]
CC = [72, 198, 322, 442, 566, 690, 813, 938, 1061, 1185]
BOUNDS = [0] + [(CC[i] + CC[i + 1]) / 2 for i in range(9)] + [W]
SPLIT = {65, 67, 68, 69, 73, 77, 78, 79, 82, 83, 84, 85, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99}

def components(alpha_ok):
    lab = [[0] * W for _ in range(H)]; comps = []
    for y in range(H):
        for x in range(W):
            if alpha_ok(x, y) and not lab[y][x]:
                k = len(comps) + 1; st = [(x, y)]; lab[y][x] = k; pts = []
                while st:
                    cx, cy = st.pop(); pts.append((cx, cy))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < W and 0 <= ny < H and not lab[ny][nx] and alpha_ok(nx, ny): lab[ny][nx] = k; st.append((nx, ny))
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                dark = sum(1 for p in pts if sum(px[p][:3]) < 200) / len(pts)
                comps.append(dict(id=k, pts=pts, box=[min(xs), min(ys), max(xs), max(ys)], dark=dark))
    return comps

def isdigit(c):
    b = c['box']; h = b[3] - b[1] + 1; w = b[2] - b[0] + 1
    return c['dark'] > 0.8 and 14 <= h <= 34 and w <= 28 and h >= 0.8 * w

# 1. erase the numbers: whole digit components, then dark pixels inside each label box that touch no colour
comps = components(lambda x, y: px[x, y][3] > 40)
for c in comps:
    if isdigit(c):
        for p in c['pts']: px[p] = (0, 0, 0, 0)
def colored(x, y):
    r, g, b, a = px[x, y]
    return a > 150 and (max(r, g, b) - min(r, g, b) > 70 or min(r, g, b) > 170)
for n in range(1, 101):
    r = (n - 1) // 10; c = (n - 1) % 10; half = 40 if n == 100 else 28
    x0, x1, y0, y1 = int(CC[c] - half), int(CC[c] + half), LT[r] - 3, min(H - 1, LT[r] + 31)
    kill = []
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            rr, gg, bb, a = px[x, y]
            if a == 0 or max(rr, gg, bb) >= 120: continue
            if any(colored(xx, yy) for xx in range(max(0, x - 2), min(W, x + 3)) for yy in range(max(0, y - 2), min(H, y + 3))): continue
            kill.append((x, y))
    for p in kill: px[p] = (0, 0, 0, 0)

# 2. cut the clean sheet at the valleys between cells (alpha is thinnest there), pixel by pixel
LX = json.load(open(__file__.rsplit('/', 1)[0] + '/labelx-b.json'))   # label centres per row, measured once on sheet B
occ = lambda x, y0, y1: sum(1 for y in range(y0, y1) if px[x, y][3] > 40)
hocc = [sum(1 for x in range(W) if px[x, y][3] > 40) for y in range(H)]
tops = [0]
for r in range(9):
    lo, hi = LT[r] + 10, LT[r] + 46
    tops.append(min(range(lo, hi), key=lambda y: (hocc[y], abs(y - (LT[r] + 24)))))
tops.append(H)
def labels(r):
    got = LX[r]; xs = []
    for c in CC: m = min(got, key=lambda g: abs(g - c)); xs.append(m if abs(m - c) < 20 else c)
    return xs
def valley(x0, x1, y0, y1, prefer):
    return min(range(int(x0), int(x1)), key=lambda x: (occ(x, y0, y1), abs(x - prefer)))
faces = []
for r in range(10):
    y0, y1 = tops[r], tops[r + 1]; xs = labels(r)
    cuts = [0] + [valley((xs[i] + xs[i + 1]) / 2 - 30, (xs[i] + xs[i + 1]) / 2 + 30, y0, y1, (xs[i] + xs[i + 1]) / 2) for i in range(9)] + [W]
    for c in range(10):
        n = r * 10 + c + 1; L0, R0 = cuts[c], cuts[c + 1]
        parts = [(L0, R0, str(n))]
        if n in SPLIT:
            wdt = R0 - L0; m = valley(L0 + wdt * .3, R0 - wdt * .3, y0, y1, (L0 + R0) / 2)
            parts = [(L0, m, str(n) + '-1'), (m, R0, str(n) + '-2')]
        for (a0, a1, tag) in parts:
            faces.append(dict(no=n, tag=tag, rect=(a0, y0, a1, y1)))
for f in faces:
    a0, y0, a1, y1 = f['rect']
    ok = lambda x, y: a0 <= x < a1 and y0 <= y < y1 and px[x, y][3] > 40
    seen = set(); cs = []
    for y in range(y0, y1):
        for x in range(a0, a1):
            if ok(x, y) and (x, y) not in seen:
                st = [(x, y)]; seen.add((x, y)); pts = []
                while st:
                    cx, cy = st.pop(); pts.append((cx, cy))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            q = (cx + dx, cy + dy)
                            if q not in seen and ok(*q): seen.add(q); st.append(q)
                xs_ = [p[0] for p in pts]; ys_ = [p[1] for p in pts]
                cs.append(dict(pts=pts, box=[min(xs_), min(ys_), max(xs_), max(ys_)], amax=max(px[p][3] for p in pts)))
    big = max((len(c['pts']) for c in cs), default=0)
    def keep(c):
        n_ = len(c['pts']); b_ = c['box']
        if c['amax'] < 150: return False                                   # a translucent fringe on its own
        if n_ < 20 and (b_[0] <= a0 + 1 or b_[2] >= a1 - 2): return False   # a sliver the cut left at the side
        if n_ < 8: return False                                             # a speck
        return True
    f['cs'] = [c for c in cs if keep(c)]
    f['dropped'] = len(cs) - len(f['cs'])
def tongue(r, g, b, a): return a > 180 and r > 215 and 70 <= g <= 135 and 95 <= b <= 170
def region(seed_ok, pts_set, start):
    st = [start]; seen = {start}
    while st:
        x, y = st.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q in pts_set and q not in seen and seed_ok(q): seen.add(q); st.append(q)
    return seen

INK = (30, 27, 51, 255)
out = []
for f in faces:
    pts = [p for c in f['cs'] for p in c['pts']]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    pad = 2; X0, Y0 = min(xs) - pad, min(ys) - pad; fw, fh = max(xs) - X0 + 1 + pad, max(ys) - Y0 + 1 + pad
    img = Image.new('RGBA', (fw, fh), (0, 0, 0, 0)); ip = img.load()
    for p in pts: ip[p[0] - X0, p[1] - Y0] = px[p]
    # the soft antialiased rim the alpha > 40 cut left behind: 1 px around the face, never a grey grid line
    ps = set(pts)
    for (x, y) in pts:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                q = (x + dx, y + dy)
                if q in ps or not (0 <= q[0] < W and 0 <= q[1] < H): continue
                r_, g_, b_, a_ = px[q]
                if a_ == 0 or (max(r_, g_, b_) - min(r_, g_, b_) < 25 and a_ < 60): continue
                if 0 <= q[0] - X0 < fw and 0 <= q[1] - Y0 < fh: ip[q[0] - X0, q[1] - Y0] = px[q]
    pset = {(p[0] - X0, p[1] - Y0) for p in pts}
    # mouth: the component that holds the largest tongue region, when it stands on its own
    tg = {p for p in pset if tongue(*ip[p])}; best = set(); left = set(tg)
    while left:
        r = region(lambda q: q in tg, tg, next(iter(left))); left -= r
        if len(r) > len(best): best = r
    mouth = None
    if len(best) >= 10:
        b0 = next(iter(best)); g0 = (b0[0] + X0, b0[1] + Y0)
        owner = next(c for c in f['cs'] if g0 in set(c['pts']))
        if len(owner['pts']) < 0.35 * len(pts):
            mp = {(p[0] - X0, p[1] - Y0) for p in owner['pts']}
            mx = [p[0] for p in mp]; my = [p[1] for p in mp]
            mouth = dict(box=[min(mx), min(my), max(mx) + 1, max(my) + 1], pts=mp)
        else:
            mouth = dict(attached=True)
    # eyes: white regions with an enclosed pupil
    white = {p for p in pset if min(ip[p][:3]) > 175 and max(ip[p][:3]) - min(ip[p][:3]) < 45 and ip[p][3] > 200}
    eyes = []; used = set(); left = set(white)
    while left:
        r = region(lambda q: q in white, white, next(iter(left))); left -= r
        if len(r) < 25 or r & used: continue
        ex = [p[0] for p in r]; ey = [p[1] for p in r]; bx0, by0, bx1, by1 = min(ex), min(ey), max(ex), max(ey)
        box = {(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1)}
        wall = set(r)
        for (x, y) in r:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1): wall.add((x + dx, y + dy))
        st = [q for q in box if (q[0] in (bx0, bx1) or q[1] in (by0, by1)) and q not in wall]; outside = set(st)
        while st:
            x, y = st.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q in box and q not in wall and q not in outside: outside.add(q); st.append(q)
        inner = {q for q in box - outside - r if q in pset}
        dark = {q for q in inner if max(ip[q][:3]) < 120}
        bd = set(); dl = set(dark)
        while dl:
            rr = region(lambda q: q in dark, dark, next(iter(dl))); dl -= rr
            if len(rr) > len(bd): bd = rr
        filled = r | inner
        isopen = False
        if len(bd) >= 0.04 * len(filled):
            dx_ = [p[0] for p in bd]; dy_ = [p[1] for p in bd]; x0_, x1_, y0_, y1_ = min(dx_), max(dx_), min(dy_), max(dy_)
            w_, h_ = x1_ - x0_ + 1, y1_ - y0_ + 1; cx_, cy_ = (x0_ + x1_) // 2, (y0_ + y1_) // 2
            probes = [(cx_, y0_ + round(.3 * h_)), (cx_, y0_ + round(.7 * h_)), (x0_ + round(.3 * w_), cy_), (x0_ + round(.7 * w_), cy_)]
            isopen = all(q in inner for q in probes) and 0.6 <= w_ / h_ <= 1.7   # a round pupil; an arc is white in its middle
        used |= filled
        eyes.append(dict(open=isopen, filled=filled, inner=inner, box=[bx0, by0, bx1 + 1, by1 + 1], sclera=r))
    out.append(dict(tag=f['tag'], no=f['no'], img=img, pset=pset, mouth=mouth, eyes=eyes))

json.dump([dict(tag=o['tag'], size=o['img'].size, mouth=None if not o['mouth'] else ('attached' if o['mouth'].get('attached') else o['mouth']['box']),
                eyes=[[e['open'], e['box']] for e in o['eyes']]) for o in out], open(OUT + '/faces-meta-raw.json', 'w'))
import pickle; pickle.dump([dict(tag=o['tag'], no=o['no'], img=o['img'].tobytes(), size=o['img'].size, mouth=o['mouth'], eyes=o['eyes']) for o in out], open(OUT + '/faces.pkl', 'wb'))
print('faces', len(out), 'mouth sep', sum(1 for o in out if o['mouth'] and not o['mouth'].get('attached')), 'attached', sum(1 for o in out if o['mouth'] and o['mouth'].get('attached')), 'none', sum(1 for o in out if not o['mouth']),
      'open eyes', sum(1 for o in out for e in o['eyes'] if e['open']), 'closed eyes', sum(1 for o in out for e in o['eyes'] if not e['open']))
