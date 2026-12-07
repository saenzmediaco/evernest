"""Draws every EverNest logo file from one set of numbers.
Run: python3 branding/source/generate.py   (needs fonttools + uharfbuzz)
Then: node branding/source/render-png.js branding/source/png-jobs.json   (PNG copies; see README)
"""
import json, math, os, pathlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = str(pathlib.Path(__file__).resolve().parents[1])
FONT = str(pathlib.Path(__file__).resolve().parent / 'fonts/Poppins-SemiBold.ttf')

# Official EverNest palette
C = dict(coral='#F06455', yellow='#FFBE45', teal='#36A99A', blue='#536ACB', cream='#FFF4E7', navy='#29364D',
         softcoral='#E9A18C', softteal='#A9D5C8', white='#FFFFFF', black='#000000')
RIBBONS = [C['coral'], C['softcoral'], C['blue'], C['teal']]  # top to bottom

# ---------- symbol: "Crossing ribbons", a nest seen from the side ----------
# Four thin curved ribbons, each tilted a little the other way, so they cross like woven strands.
SW = 4.2      # ribbon thickness at normal sizes
SW_SMALL = 6  # thicker ribbons for favicons and tiny sizes
def ribbon(i):
    dy = i * 9
    y0, y1, y2 = 56 + dy * 0.6, 74 + dy, 82 + dy
    d = f'M12,{y0:.1f} C14,{y1:.1f} 30,{y2:.1f} 50,{y2:.1f} C70,{y2:.1f} 86,{y1:.1f} 88,{y0:.1f}'
    return d, (-6 if i % 2 == 0 else 6), 50, 70 + dy

def _bbox(sw):
    xs, ys = [], []
    for i in range(4):
        d, rot, cx, cy = ribbon(i)
        n = [float(v) for v in d.replace('M', '').replace('C', ' ').replace(',', ' ').split()]
        segs = [(n[0:2], n[2:4], n[4:6], n[6:8]), (n[6:8], n[8:10], n[10:12], n[12:14])]
        a = math.radians(rot)
        for p0, p1, p2, p3 in segs:
            for k in range(101):
                t = k / 100
                x = sum(c * p[0] for c, p in zip([(1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3], [p0, p1, p2, p3]))
                y = sum(c * p[1] for c, p in zip([(1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3], [p0, p1, p2, p3]))
                rx = cx + (x - cx) * math.cos(a) - (y - cy) * math.sin(a)
                ry = cy + (x - cx) * math.sin(a) + (y - cy) * math.cos(a)
                xs.append(rx); ys.append(ry)
    h = sw / 2
    return min(xs) - h, min(ys) - h, max(xs) + h, max(ys) + h
BB = _bbox(SW)   # drawing bounds of the symbol in its own units
BOX = 100.0      # the symbol is centred in a 100 x 100 square
SYM_W = BB[2] - BB[0]; SYM_H = BB[3] - BB[1]
SYM_K = 96 / SYM_W   # fit the width with a little room
SYM_TX = (BOX - SYM_W * SYM_K) / 2 - BB[0] * SYM_K
SYM_TY = (BOX - SYM_H * SYM_K) / 2 - BB[1] * SYM_K
SYM_TOP = (BOX - SYM_H * SYM_K) / 2   # empty space above/below the ribbons in the 100 box

def sym_inner(cols, sw=SW):
    o = ''
    for i, c in enumerate(cols):
        d, rot, cx, cy = ribbon(i)
        o += (f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" '
              f'transform="rotate({rot} {cx} {cy:.1f})"/>')
    return o
def sym_g(cols, tx=0, ty=0, k=1, sw=SW):
    """The symbol inside a 100 x 100 box, placed at (tx, ty) and scaled by k."""
    return (f'<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.4f})">'
            f'<g transform="translate({SYM_TX:.3f} {SYM_TY:.3f}) scale({SYM_K:.5f})">{sym_inner(cols, sw)}</g></g>')

# ---------- wordmark: "EverNest" in Poppins SemiBold, outlined ----------
def wordmark(track=-0.01):
    f = TTFont(FONT); gs = f.getGlyphSet(); upem = f['head'].unitsPerEm
    face = hb.Face(hb.Blob.from_file_path(FONT)); font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str('EverNest'); buf.guess_segment_properties(); hb.shape(font, buf, {'kern': True})
    x = 0; parts = []; bp = BoundsPen(gs)
    for i, p in zip(buf.glyph_infos, buf.glyph_positions):
        n = f.getGlyphOrder()[i.codepoint]
        pen = SVGPathPen(gs); gs[n].draw(TransformPen(pen, (1, 0, 0, -1, x + p.x_offset, 0))); parts.append(pen.getCommands())
        gs[n].draw(TransformPen(bp, (1, 0, 0, -1, x + p.x_offset, 0)))
        x += p.x_advance + track * upem
    return dict(d=' '.join(parts), bounds=bp.bounds, cap=f['OS/2'].sCapHeight)
WM = wordmark()

def wm_el(col, x, baseline, capH):
    k = capH / WM['cap']; x0, _, x1, _ = WM['bounds']
    return f'<path transform="translate({x - x0 * k:.2f} {baseline:.2f}) scale({k:.5f})" fill="{col}" d="{WM["d"]}"/>', (x1 - x0) * k

def svg(w, h, body, bg=None, rx=0):
    b = f'<rect width="{w:.0f}" height="{h:.0f}" rx="{rx}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="EverNest"><title>EverNest</title>{b}{body}</svg>\n'

def lock_symbol(cols, pad=4):
    s = BOX + 2 * pad
    return svg(s, s, sym_g(cols, pad, pad))
def lock_h(cols, txt, pad=6):
    # symbol cropped to its own height, name centred on it
    sh = BOX - 2 * SYM_TOP; capH = sh * 0.42; gap = BOX * 0.08
    t, tw = wm_el(txt, pad + BOX + gap, pad + sh / 2 + capH / 2, capH)
    return svg(pad * 2 + BOX + gap + tw, sh + 2 * pad, sym_g(cols, pad, pad - SYM_TOP) + t)
def lock_v(cols, txt, pad=6):
    sh = BOX - 2 * SYM_TOP; capH = BOX * 0.2
    _, tw = wm_el(txt, 0, 0, capH)
    W = max(tw, BOX) + 2 * pad
    base = pad + sh + BOX * 0.12 + capH
    t, _ = wm_el(txt, (W - tw) / 2, base, capH)
    return svg(W, base + pad, sym_g(cols, (W - BOX) / 2, pad - SYM_TOP) + t)
def lock_wm(col, pad=4):
    capH = 40; t, tw = wm_el(col, pad, pad + capH, capH)
    return svg(tw + 2 * pad, capH + 2 * pad, t)
def app_icon(bg, cols, size=1024, scale=0.6, rx=0, sw=SW):
    k = size * scale / BOX; off = (size - BOX * k) / 2
    return svg(size, size, sym_g(cols, off, off, k, sw), bg=bg, rx=rx)

ONE = lambda c: [c] * 4
VAR = {  # name: (ribbon colors, text color)
    'light': (RIBBONS, C['navy']),   # on cream or white
    'dark': (RIBBONS, C['cream']),   # on navy
    'black': (ONE(C['black']), C['black']),
    'white': (ONE(C['white']), C['white']),
}
out = {}
for v, (cols, t) in VAR.items():
    out[f'logo/svg/evernest-symbol-{v}.svg'] = lock_symbol(cols)
    out[f'logo/svg/evernest-horizontal-{v}.svg'] = lock_h(cols, t)
    out[f'logo/svg/evernest-stacked-{v}.svg'] = lock_v(cols, t)
    out[f'logo/svg/evernest-wordmark-{v}.svg'] = lock_wm(t)
out['app-icon/app-icon.svg'] = app_icon(C['cream'], RIBBONS, scale=0.66)
out['app-icon/app-icon-dark.svg'] = app_icon(C['navy'], RIBBONS, scale=0.66)
out['app-icon/android-foreground.svg'] = app_icon(None, RIBBONS, scale=0.5)
out['app-icon/android-background.svg'] = svg(1024, 1024, '', bg=C['cream'])
out['app-icon/android-monochrome.svg'] = app_icon(None, ONE(C['white']), scale=0.5)
out['app-icon/splash-light.svg'] = app_icon(None, RIBBONS, scale=0.9)
out['app-icon/splash-dark.svg'] = app_icon(None, RIBBONS, scale=0.9)
out['favicon/favicon.svg'] = app_icon(C['cream'], RIBBONS, size=64, scale=0.86, rx=14, sw=SW_SMALL)
for p, s in out.items():
    fp = os.path.join(ROOT, p); os.makedirs(os.path.dirname(fp), exist_ok=True); open(fp, 'w').write(s)
json.dump({'ribbons': [dict(zip(['d', 'rotate', 'cx', 'cy'], ribbon(i))) for i in range(4)], 'colors': RIBBONS,
           'stroke': SW, 'stroke_small': SW_SMALL, 'box': BOX,
           'fit': {'tx': SYM_TX, 'ty': SYM_TY, 'k': SYM_K, 'top': SYM_TOP},
           'wm': {'d': WM['d'], 'bounds': WM['bounds'], 'cap': WM['cap']}},
          open(os.path.join(ROOT, 'source', 'geometry.json'), 'w'))
print(len(out), 'files', 'fit', round(SYM_TX, 3), round(SYM_TY, 3), round(SYM_K, 5), 'top', round(SYM_TOP, 2), 'wm', WM['bounds'], WM['cap'])
