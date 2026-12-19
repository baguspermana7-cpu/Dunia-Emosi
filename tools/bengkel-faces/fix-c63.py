# 63 (sheet C): the number was printed over its mouth; the visible tips give the width and the line, the lips come
# from 54 (same pink lips, same style), pixels copied, resized only if the width differs
import sys, pickle, numpy as np
from PIL import Image
from scipy import ndimage
S = sys.argv[1]; F = pickle.load(open(S + '/c/faces.pkl', 'rb')); by = {f['tag']: f for f in F}
def arr(f): return np.array(Image.frombytes('RGBA', f['size'], f['img']))
def pinkmask(a): r, g, b, al = [a[:, :, i].astype(int) for i in range(4)]; return (al > 60) & (r > 190) & (g < 175) & (b > 110) & (r - g > 60)
t = arr(by['63']); h, w = t.shape[:2]
pm = pinkmask(t); pm[:h - 26] = False
ys, xs = np.nonzero(pm); x0, x1, y0 = xs.min(), xs.max(), ys.min()
# remove the tips and their soft rim
kill = ndimage.binary_dilation(pm, iterations=2) & (np.arange(h)[:, None] >= y0 - 1)
t[kill] = 0
d = arr(by['54']); dm = pinkmask(d); dm[:int(d.shape[0] * .6)] = False
lab, n = ndimage.label(ndimage.binary_dilation(dm, iterations=1)); big = max(range(1, n + 1), key=lambda k: (lab == k).sum())
reg = ndimage.binary_dilation(lab == big, iterations=2) & (d[:, :, 3] > 0)
yy, xx = np.nonzero(reg); m = d[yy.min():yy.max() + 1, xx.min():xx.max() + 1].copy(); m[~reg[yy.min():yy.max() + 1, xx.min():xx.max() + 1]] = 0
mw = x1 - x0 + 1 + 4
mouth = Image.fromarray(m)
if abs(mouth.size[0] - mw) > 2: mouth = mouth.resize((mw, round(mouth.size[1] * mw / mouth.size[0])), Image.LANCZOS)
need = y0 - 2 + mouth.size[1] + 3
canvas = Image.new('RGBA', (w, max(h, need)), (0, 0, 0, 0)); canvas.paste(Image.fromarray(t), (0, 0))
canvas.alpha_composite(mouth, (int(x0) - 2, int(y0) - 2))
by['63']['img'] = canvas.tobytes(); by['63']['size'] = canvas.size; by['63']['donor'] = '54'
print('63 tips', x0, x1, y0, 'donor 54 mouth', m.shape[1], 'x', m.shape[0], '->', mouth.size)
pickle.dump(F, open(S + '/c/faces.pkl', 'wb'))
