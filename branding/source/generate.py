"""Draws every EverNest logo file from one set of numbers.
Run: python3 branding/source/generate.py   (needs fonttools + uharfbuzz, and the fonts installed in mobile/)
"""
import json, os, pathlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = str(pathlib.Path(__file__).resolve().parents[1])
NM = str(pathlib.Path(__file__).resolve().parents[2] / 'mobile/node_modules/@expo-google-fonts')
FONT = f'{NM}/outfit/600SemiBold/Outfit_600SemiBold.ttf'
C = dict(ink='#1D1D1B', sage='#C3CFB7', orange='#EE6A3C', cream='#F7F6F1', white='#FFFFFF', black='#000000')

# ---------- symbol: "The Nest", seen from above ----------
# Eight soft squares gathered in a ring around one round egg, on a 5 x 5 grid inside a 64 x 64 box.
S, G = 10.0, 3.5               # square size and gap
U = S + G                       # grid step (5 * U - G = 64)
RX = 2.8                        # corner radius of the squares
RING = [(2, 0), (1, 1), (3, 1), (0, 2), (4, 2), (1, 3), (3, 3), (2, 4)]
EGG = (2, 2)
EGG_R = 5.4
def squares():
    return [(x * U, y * U) for x, y in RING]
def egg_center():
    return (EGG[0] * U + S / 2, EGG[1] * U + S / 2)
def sym_g(col, egg_col, tx=0, ty=0, k=1):
    r = ''.join(f'<rect x="{x:.2f}" y="{y:.2f}" width="{S}" height="{S}" rx="{RX}"/>' for x, y in squares())
    ex, ey = egg_center()
    return (f'<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.4f})"><g fill="{col}">{r}</g>'
            f'<circle cx="{ex:.2f}" cy="{ey:.2f}" r="{EGG_R}" fill="{egg_col}"/></g>')
BOX = 64.0

# ---------- wordmark: "EverNest" in Outfit SemiBold, outlined ----------
def wordmark(track=-0.02):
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

def lock_symbol(col, egg, pad=4):
    s = BOX + 2 * pad
    return svg(s, s, sym_g(col, egg, pad, pad))
def lock_h(col, egg, txt, pad=6):
    capH = BOX * 0.50; gap = BOX * 0.34
    base = BOX / 2 + capH / 2
    t, tw = wm_el(txt, pad + BOX + gap, pad + base, capH)
    return svg(pad * 2 + BOX + gap + tw, BOX + 2 * pad, sym_g(col, egg, pad, pad) + t)
def lock_v(col, egg, txt, pad=6):
    capH = BOX * 0.36
    _, tw = wm_el(txt, 0, 0, capH)
    W = max(tw, BOX) + 2 * pad
    base = pad + BOX + BOX * 0.30 + capH
    t, _ = wm_el(txt, (W - tw) / 2, base, capH)
    return svg(W, base + pad, sym_g(col, egg, (W - BOX) / 2, pad) + t)
def lock_wm(col, pad=4):
    capH = 40; t, tw = wm_el(col, pad, pad + capH, capH)
    return svg(tw + 2 * pad, capH + 2 * pad, t)
def app_icon(bg, col, egg, size=1024, scale=0.54, rx=0):
    k = size * scale / BOX; off = (size - BOX * k) / 2
    return svg(size, size, sym_g(col, egg, off, off, k), bg=bg, rx=rx)

VAR = {  # name: (squares, egg, text)
    'light': (C['ink'], C['orange'], C['ink']),
    'dark': (C['cream'], C['orange'], C['cream']),
    'sage': (C['ink'], C['orange'], C['white']),
    'black': (C['black'], C['black'], C['black']),
    'white': (C['white'], C['white'], C['white']),
}
out = {}
for v, (a, e, t) in VAR.items():
    out[f'logo/svg/evernest-symbol-{v}.svg'] = lock_symbol(a, e)
    out[f'logo/svg/evernest-horizontal-{v}.svg'] = lock_h(a, e, t)
    out[f'logo/svg/evernest-stacked-{v}.svg'] = lock_v(a, e, t)
    out[f'logo/svg/evernest-wordmark-{v}.svg'] = lock_wm(t)
out['app-icon/app-icon.svg'] = app_icon(C['sage'], C['ink'], C['orange'])
out['app-icon/app-icon-dark.svg'] = app_icon(C['ink'], C['cream'], C['orange'])
out['app-icon/android-foreground.svg'] = app_icon(None, C['ink'], C['orange'], scale=0.40)
out['app-icon/android-background.svg'] = svg(1024, 1024, '', bg=C['sage'])
out['app-icon/android-monochrome.svg'] = app_icon(None, C['white'], C['white'], scale=0.40)
out['app-icon/splash-light.svg'] = app_icon(None, C['ink'], C['orange'], scale=0.62)
out['app-icon/splash-dark.svg'] = app_icon(None, C['cream'], C['orange'], scale=0.62)
out['favicon/favicon.svg'] = app_icon(C['sage'], C['ink'], C['orange'], size=64, scale=0.70, rx=14)
for p, s in out.items():
    fp = os.path.join(ROOT, p); os.makedirs(os.path.dirname(fp), exist_ok=True); open(fp, 'w').write(s)
json.dump({'squares': squares(), 'size': S, 'rx': RX, 'egg': [*egg_center(), EGG_R], 'box': BOX,
           'wm': {'d': WM['d'], 'bounds': WM['bounds'], 'cap': WM['cap']}},
          open(os.path.join(ROOT, 'source', 'geometry.json'), 'w'))
print(len(out), 'files')
