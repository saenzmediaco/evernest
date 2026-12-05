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
EGG_D = 'M28.5,55.7 L28.3,54.8 L28.2,53.9 L28.1,52.9 L28.1,52.0 L28.0,51.0 L28.0,50.0 L28.0,48.7 L28.0,47.5 L28.1,46.2 L28.2,45.0 L28.3,43.7 L28.4,42.5 L28.6,41.2 L28.7,39.9 L28.9,38.7 L29.1,37.5 L29.4,36.2 L29.6,35.0 L29.9,33.8 L30.2,32.6 L30.5,31.4 L30.8,30.2 L31.2,29.1 L31.5,27.9 L31.9,26.8 L32.3,25.7 L32.7,24.6 L33.2,23.6 L33.6,22.5 L34.1,21.5 L34.6,20.5 L35.1,19.6 L35.7,18.6 L36.2,17.7 L36.8,16.9 L37.3,16.0 L37.9,15.2 L38.5,14.4 L39.1,13.7 L39.8,13.0 L40.4,12.4 L41.1,11.8 L41.8,11.2 L42.4,10.6 L43.1,10.2 L43.9,9.7 L44.6,9.3 L45.3,9.0 L46.1,8.7 L46.8,8.4 L47.6,8.3 L48.4,8.1 L49.2,8.0 L50.0,8.0 L50.8,8.0 L51.6,8.1 L52.4,8.3 L53.2,8.4 L53.9,8.7 L54.7,9.0 L55.4,9.3 L56.1,9.7 L56.9,10.2 L57.6,10.6 L58.2,11.2 L58.9,11.8 L59.6,12.4 L60.2,13.0 L60.9,13.7 L61.5,14.4 L62.1,15.2 L62.7,16.0 L63.2,16.9 L63.8,17.7 L64.3,18.6 L64.9,19.6 L65.4,20.5 L65.9,21.5 L66.4,22.5 L66.8,23.6 L67.3,24.6 L67.7,25.7 L68.1,26.8 L68.5,27.9 L68.8,29.1 L69.2,30.2 L69.5,31.4 L69.8,32.6 L70.1,33.8 L70.4,35.0 L70.6,36.2 L70.9,37.5 L71.1,38.7 L71.3,39.9 L71.4,41.2 L71.6,42.5 L71.7,43.7 L71.8,45.0 L71.9,46.2 L72.0,47.5 L72.0,48.7 L72.0,50.0 L72.0,51.0 L71.9,52.0 L71.9,52.9 L71.8,53.9 L71.7,54.8 L71.5,55.7 L71.5,56.2 L70.9,56.4 L70.4,56.5 L69.8,56.7 L69.2,56.8 L68.7,57.0 L68.2,57.1 L67.6,57.3 L67.0,57.4 L66.5,57.6 L65.9,57.7 L65.4,57.8 L64.9,57.9 L64.3,58.1 L63.8,58.2 L63.2,58.3 L62.6,58.4 L62.1,58.5 L61.5,58.6 L61.0,58.6 L60.5,58.7 L59.9,58.8 L59.3,58.9 L58.8,59.0 L58.2,59.0 L57.7,59.1 L57.1,59.1 L56.6,59.2 L56.1,59.2 L55.5,59.3 L55.0,59.3 L54.4,59.4 L53.8,59.4 L53.3,59.4 L52.8,59.4 L52.2,59.5 L51.6,59.5 L51.1,59.5 L50.6,59.5 L50.0,59.5 L49.4,59.5 L48.9,59.5 L48.3,59.5 L47.8,59.5 L47.2,59.4 L46.7,59.4 L46.1,59.4 L45.6,59.4 L45.0,59.3 L44.5,59.3 L44.0,59.2 L43.4,59.2 L42.9,59.1 L42.3,59.1 L41.8,59.0 L41.2,59.0 L40.7,58.9 L40.1,58.8 L39.5,58.7 L39.0,58.6 L38.5,58.6 L37.9,58.5 L37.4,58.4 L36.8,58.3 L36.2,58.2 L35.7,58.1 L35.2,57.9 L34.6,57.8 L34.0,57.7 L33.5,57.6 L32.9,57.4 L32.4,57.3 L31.9,57.1 L31.3,57.0 L30.8,56.8 L30.2,56.7 L29.6,56.5 L29.1,56.4 L28.5,56.2 Z'
BOWL_D = 'M17,56 C17,78 32,91 50,91 C68,91 83,78 83,56 C72,61.5 61,64 50,64 C39,64 28,61.5 17,56 Z'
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
    base = 49.5 + capH / 2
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
