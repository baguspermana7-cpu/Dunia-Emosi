#!/usr/bin/env python3
"""FigCraft mockup, Bengkel Balok phone screen (PRD-62 8.x). Owner 2026-11-29: "terlalu basic dan ai design slop".
Direction: a wooden workbench. Blocks are chunky pressed tiles (side wall, top light, stud), tools sit on a rail,
stamps sit on a shelf as real thumbnails, colour is picked from paint pots instead of an unlabelled slider."""
import json
steps, nid = [], [2]
def cmd(c, p):
    steps.append({'command': c, 'params': p}); nid[0] += 1; return nid[0] - 1
def rect(par, x, y, w, h, fill, r=0, stroke=None, sw=0, name=None):
    props = {'fill': fill, 'cornerRadius': r}
    if stroke: props.update({'stroke': stroke, 'strokeWeight': sw, 'strokeAlign': 'inside'})
    p = {'x': x, 'y': y, 'width': w, 'height': h, 'parent': par, 'props': props}
    if name: p['name'] = name
    return cmd('shape.rectangle', p)
def oval(par, x, y, w, h, fill, stroke=None, sw=0):
    props = {'fill': fill}
    if stroke: props.update({'stroke': stroke, 'strokeWeight': sw})
    return cmd('shape.ellipse', {'x': x, 'y': y, 'width': w, 'height': h, 'parent': par, 'props': props})
def text(par, s, x, y, size, color, w=None, style='Bold', align='left'):
    p = {'text': s, 'x': x, 'y': y, 'parent': par, 'props': {'fontFamily': 'Inter', 'fontStyle': style, 'fontSize': size, 'fill': color, 'textAlign': align}}
    if w: p['width'] = w
    return cmd('text.create', p)
INK, WOOD, WOOD2, PAPER, LINE, SUN = '#2B1D14', '#8A5A33', '#6E4526', '#FBF1DC', '#E7D8B8', '#FFC93C'
def block(par, x, y, s, top, side, num=None):
    rect(par, x, y + 5, s, s, side, 6)                 # side wall
    rect(par, x, y, s, s, top, 6, INK, 2)              # face
    rect(par, x + 5, y + 4, s - 10, 5, '#FFFFFF', 3)   # light
    if num: text(par, num, x, y + s / 2 - 9, 15, INK, s, 'Bold', 'center')
    else: oval(par, x + s / 2 - 5, y + s / 2 - 4, 10, 10, side)
F = cmd('frame.create', {'x': 0, 'y': 0, 'width': 390, 'height': 844, 'name': 'bengkel-phone', 'props': {'fill': PAPER, 'clip': True}})
# paper grid
for i in range(1, 13): rect(F, i * 32 - 1, 64, 1, 560, LINE)
for j in range(0, 18): rect(F, 0, 64 + j * 32, 390, 1, LINE)
# header: a wooden beam
rect(F, 0, 0, 390, 64, WOOD); rect(F, 0, 58, 390, 6, WOOD2)
rect(F, 12, 10, 44, 44, PAPER, 12, INK, 2); text(F, '<', 12, 20, 20, INK, 44, 'Bold', 'center')
text(F, 'Bengkel Balok', 68, 19, 21, '#FFF6E5')
for k, t in enumerate(['urung', 'rak']): rect(F, 278 + k * 52, 10, 44, 44, PAPER, 12, INK, 2); text(F, t, 278 + k * 52, 26, 10, INK, 44, 'Medium', 'center')
# a build on the grid: stair of 10 in three colours
cols = [('#FF7A59', '#C94F33'), ('#FFC93C', '#C99211'), ('#4FB6A6', '#2F8576'), ('#6C8CFF', '#3F5FD0')]
n = 1
for r in range(4):
    for c in range(r + 1):
        top, side = cols[r]; block(F, 128 + c * 32, 224 + r * 32, 32, top, side, str(n)); n += 1
for c in range(3): block(F, 96 + c * 32, 416, 32, '#B58BE8', '#7F55B8')
# ghost of the next stamp
rect(F, 256, 160, 64, 32, '#FF7A59', 6, INK, 2, 'ghost'); cmd('node.set', {'ids': [nid[0] - 1], 'props': {'opacity': 0.45, 'dashes': [5, 4]}})
# tool rail (left)
rect(F, 10, 84, 60, 250, '#FFFDF6', 20, INK, 2)
for k, t in enumerate(['cap', 'hapus', 'ambil', 'geser']):
    on = k == 0
    rect(F, 16, 92 + k * 60, 48, 48, SUN if on else PAPER, 14, INK, 2); text(F, t, 16, 110 + k * 60, 10, INK, 48, 'Bold', 'center')
# zoom (right)
rect(F, 336, 84, 44, 190, '#FFFDF6', 20, INK, 2); text(F, '+', 336, 92, 20, INK, 44, 'Bold', 'center'); rect(F, 356, 126, 4, 100, LINE, 2); oval(F, 347, 150, 22, 22, SUN, INK, 2); text(F, '-', 336, 236, 20, INK, 44, 'Bold', 'center')
# readout chip
rect(F, 84, 84, 170, 40, INK, 12); text(F, 'Tangga 4', 96, 90, 13, '#FFF6E5'); text(F, '10 kotak   x 3  y 2', 96, 106, 10, '#E7D8B8', None, 'Medium')
# paint pots
rect(F, 0, 624, 390, 64, '#F3E3C2'); rect(F, 0, 624, 390, 2, INK)
for k, (top, side) in enumerate([('#FF7A59', '#C94F33'), ('#FFC93C', '#C99211'), ('#8BD450', '#5C9E2A'), ('#4FB6A6', '#2F8576'), ('#6C8CFF', '#3F5FD0'), ('#B58BE8', '#7F55B8'), ('#FF8FB8', '#C85A86')]):
    oval(F, 14 + k * 46, 640, 36, 36, side); oval(F, 14 + k * 46, 636, 36, 36, top, INK, 3 if k == 0 else 2)
rect(F, 338, 634, 40, 44, PAPER, 12, INK, 2); text(F, 'terang', 338, 650, 9, INK, 40, 'Medium', 'center')
# stamp shelf
rect(F, 0, 688, 390, 156, WOOD); rect(F, 0, 688, 390, 6, WOOD2)
rect(F, 8, 716, 40, 88, PAPER, 14, INK, 2); text(F, '<', 8, 748, 20, INK, 40, 'Bold', 'center')
rect(F, 342, 716, 40, 88, PAPER, 14, INK, 2); text(F, '>', 342, 748, 20, INK, 40, 'Bold', 'center')
for k in range(4):
    on = k == 1; x = 56 + k * 71
    rect(F, x, 706 if on else 716, 64, 88, SUN if on else '#FFFDF6', 14, INK, 3 if on else 2)
    for c in range(k + 1): block(F, x + 32 - (k + 1) * 6 + c * 12, (706 if on else 716) + 30, 12, cols[k][0], cols[k][1])
    text(F, ['Satu', 'Tangga 4', 'Petak 3', 'Lembar 10'][k], x, (706 if on else 716) + 66, 10, INK, 64, 'Bold', 'center')
text(F, 'Rak stempel  2 dari 71', 0, 814, 11, '#FFF6E5', 390, 'Medium', 'center')
json.dump(steps, open('script.json', 'w'))
