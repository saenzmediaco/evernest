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
C = dict(ink='#1D1D1B', sage='#C3CFB7', orange='#EE6A3C', cream='#F4F5F0', paper='#F6F7F3', white='#FFFFFF', black='#000000')

# ---------- symbol: "Vessel", an egg settled in a nest bowl ----------
# Two shapes in a 100 x 100 box: the egg (cut by a thin gap that follows the nest's curve) and the nest bowl.
EGG_D = 'M28.8,61.5 L28.6,60.6 L28.5,59.7 L28.3,58.8 L28.2,57.9 L28.1,56.9 L28.1,56 L28,55 L28,54 L28,52.7 L28,51.5 L28.1,50.2 L28.2,49 L28.3,47.7 L28.4,46.5 L28.6,45.2 L28.7,43.9 L28.9,42.7 L29.1,41.5 L29.4,40.2 L29.6,39 L29.9,37.8 L30.2,36.6 L30.5,35.4 L30.8,34.2 L31.2,33.1 L31.5,31.9 L31.9,30.8 L32.3,29.7 L32.7,28.6 L33.2,27.6 L33.6,26.5 L34.1,25.5 L34.6,24.5 L35.1,23.6 L35.7,22.6 L36.2,21.7 L36.8,20.9 L37.3,20 L37.9,19.2 L38.5,18.4 L39.1,17.7 L39.8,17 L40.4,16.4 L41.1,15.8 L41.8,15.2 L42.4,14.6 L43.1,14.2 L43.9,13.7 L44.6,13.3 L45.3,13 L46.1,12.7 L46.8,12.4 L47.6,12.3 L48.4,12.1 L49.2,12 L50,12 L50.8,12 L51.6,12.1 L52.4,12.3 L53.2,12.4 L53.9,12.7 L54.7,13 L55.4,13.3 L56.1,13.7 L56.9,14.2 L57.6,14.6 L58.2,15.2 L58.9,15.8 L59.6,16.4 L60.2,17 L60.9,17.7 L61.5,18.4 L62.1,19.2 L62.7,20 L63.2,20.9 L63.8,21.7 L64.3,22.6 L64.9,23.6 L65.4,24.5 L65.9,25.5 L66.4,26.5 L66.8,27.6 L67.3,28.6 L67.7,29.7 L68.1,30.8 L68.5,31.9 L68.8,33.1 L69.2,34.2 L69.5,35.4 L69.8,36.6 L70.1,37.8 L70.4,39 L70.6,40.2 L70.9,41.5 L71.1,42.7 L71.3,43.9 L71.4,45.2 L71.6,46.5 L71.7,47.7 L71.8,49 L71.9,50.2 L72,51.5 L72,52.7 L72,54 L72,55 L71.9,56 L71.9,56.9 L71.8,57.9 L71.7,58.8 L71.5,59.7 L71.4,60.6 L71.2,61.5 L70.6,61.9 L69.9,62.1 L69.3,62.2 L68.6,62.3 L67.9,62.5 L67.2,62.6 L66.5,62.7 L65.8,62.8 L65.1,62.9 L64.5,63 L63.8,63.1 L63.1,63.2 L62.4,63.3 L61.7,63.4 L61,63.4 L60.4,63.5 L59.7,63.6 L59,63.6 L58.3,63.7 L57.6,63.7 L56.9,63.8 L56.2,63.8 L55.6,63.9 L54.9,63.9 L54.2,63.9 L53.5,63.9 L52.8,64 L52.1,64 L51.4,64 L50.7,64 L50,64 L49.3,64 L48.6,64 L47.9,64 L47.2,64 L46.5,63.9 L45.8,63.9 L45.1,63.9 L44.4,63.9 L43.8,63.8 L43.1,63.8 L42.4,63.7 L41.7,63.7 L41,63.6 L40.3,63.6 L39.6,63.5 L39,63.4 L38.3,63.4 L37.6,63.3 L36.9,63.2 L36.2,63.1 L35.5,63 L34.9,62.9 L34.2,62.8 L33.5,62.7 L32.8,62.6 L32.1,62.5 L31.4,62.3 L30.7,62.2 L30.1,62.1 L29.4,61.9 Z'
BOWL_D = 'M8,59.5 C9,77 27,88 50,88 C73,88 91,77 92,59.5 C77,66 64,68.5 50,68.5 C36,68.5 23,66 8,59.5 Z'
BOX = 100.0
def sym_g(col, egg_col, tx=0, ty=0, k=1):
    return (f'<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.4f})">'
            f'<path fill="{egg_col}" d="{EGG_D}"/><path fill="{col}" d="{BOWL_D}"/></g>')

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
    capH = BOX * 0.40; gap = BOX * 0.12
    base = 50 + capH / 2
    t, tw = wm_el(txt, pad + BOX + gap, pad + base, capH)
    return svg(pad * 2 + BOX + gap + tw, BOX + 2 * pad, sym_g(col, egg, pad, pad) + t)
def lock_v(col, egg, txt, pad=6):
    capH = BOX * 0.25
    _, tw = wm_el(txt, 0, 0, capH)
    W = max(tw, BOX) + 2 * pad
    base = pad + BOX + BOX * 0.12 + capH
    t, _ = wm_el(txt, (W - tw) / 2, base, capH)
    return svg(W, base + pad, sym_g(col, egg, (W - BOX) / 2, pad) + t)
def lock_wm(col, pad=4):
    capH = 40; t, tw = wm_el(col, pad, pad + capH, capH)
    return svg(tw + 2 * pad, capH + 2 * pad, t)
def app_icon(bg, col, egg, size=1024, scale=0.54, rx=0):
    k = size * scale / BOX; off = (size - BOX * k) / 2
    return svg(size, size, sym_g(col, egg, off, off, k), bg=bg, rx=rx)

VAR = {  # name: (nest, egg, text)
    'light': (C['ink'], C['orange'], C['ink']),
    'dark': (C['sage'], C['orange'], C['cream']),
    'sage': (C['ink'], C['orange'], C['ink']),
    'black': (C['black'], C['black'], C['black']),
    'white': (C['white'], C['white'], C['white']),
}
out = {}
for v, (a, e, t) in VAR.items():
    out[f'logo/svg/evernest-symbol-{v}.svg'] = lock_symbol(a, e)
    out[f'logo/svg/evernest-horizontal-{v}.svg'] = lock_h(a, e, t)
    out[f'logo/svg/evernest-stacked-{v}.svg'] = lock_v(a, e, t)
    out[f'logo/svg/evernest-wordmark-{v}.svg'] = lock_wm(t)
out['app-icon/app-icon.svg'] = app_icon(C['ink'], C['white'], C['orange'], scale=0.66)
out['app-icon/app-icon-dark.svg'] = app_icon(C['ink'], C['sage'], C['orange'], scale=0.66)
out['app-icon/android-foreground.svg'] = app_icon(None, C['white'], C['orange'], scale=0.48)
out['app-icon/android-background.svg'] = svg(1024, 1024, '', bg=C['ink'])
out['app-icon/android-monochrome.svg'] = app_icon(None, C['white'], C['white'], scale=0.48)
out['app-icon/splash-light.svg'] = app_icon(None, C['ink'], C['orange'], scale=0.9)
out['app-icon/splash-dark.svg'] = app_icon(None, C['sage'], C['orange'], scale=0.9)
out['favicon/favicon.svg'] = app_icon(C['ink'], C['white'], C['orange'], size=64, scale=0.82, rx=14)
for p, s in out.items():
    fp = os.path.join(ROOT, p); os.makedirs(os.path.dirname(fp), exist_ok=True); open(fp, 'w').write(s)
json.dump({'egg': EGG_D, 'bowl': BOWL_D, 'box': BOX,
           'wm': {'d': WM['d'], 'bounds': WM['bounds'], 'cap': WM['cap']}},
          open(os.path.join(ROOT, 'source', 'geometry.json'), 'w'))
print(len(out), 'files')
