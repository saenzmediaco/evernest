import math, json, os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

import pathlib
ROOT=str(pathlib.Path(__file__).resolve().parents[1])
NM=str(pathlib.Path(__file__).resolve().parents[2]/'mobile/node_modules/@expo-google-fonts')
FONTS={'serif':f'{NM}/newsreader/500Medium/Newsreader_500Medium.ttf','sans':f'{NM}/manrope/500Medium/Manrope_500Medium.ttf'}
C=dict(ivory='#F5F1E9',sage='#899486',forest='#39473D',taupe='#B7A997',charcoal='#343632',white='#FFFFFF',black='#000000')

# ---------- symbol: an "e" held in a nest ----------
def arc(cx,cy,r,a0,a1,n=96):
    pts=[(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
    return pts
def d(pts,move=True): return ("M" if move else "L")+" L".join(f"{x:.2f},{y:.2f}" for x,y in pts)
ER,ECY,BR,BCY,GAP=9.5,24.5,22,28.5,35
def symbol_paths():
    e=f"M{32-ER:.2f},{ECY} L{32+ER:.2f},{ECY} "+d(arc(32,ECY,ER,0,-360+GAP,140),False)
    bowl=d(arc(32,BCY,BR,8,172,120))
    return [e,bowl]
SYM=symbol_paths()
SYM_BOX=(10,ECY-ER,54,BCY+BR)   # content box (without stroke)
def sym_g(col,sw,tx=0,ty=0,k=1):
    p="".join(f'<path d="{x}"/>' for x in SYM)
    return f'<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.4f})" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{p}</g>'

# ---------- wordmark outlines ----------
def wordmark(kind, track=0.0):
    path=FONTS[kind]; f=TTFont(path); gs=f.getGlyphSet(); upem=f['head'].unitsPerEm
    cap=f['OS/2'].sCapHeight
    blob=hb.Blob.from_file_path(path); face=hb.Face(blob); font=hb.Font(face)
    buf=hb.Buffer(); buf.add_str("EverNest"); buf.guess_segment_properties(); hb.shape(font,buf,{"kern":True,"liga":True})
    names=[f.getGlyphOrder()[i.codepoint] for i in buf.glyph_infos]
    x=0; parts=[]
    for n,pos in zip(names,buf.glyph_positions):
        pen=SVGPathPen(gs); gs[n].draw(TransformPen(pen,(1,0,0,-1,x+pos.x_offset,0))); parts.append(pen.getCommands())
        x+=pos.x_advance+track*upem
    x-=track*upem
    bp=BoundsPen(gs); xx=0
    return dict(d=" ".join(parts),width=x,cap=cap,upem=upem)
WM={'serif':wordmark('serif',-0.005),'sans':wordmark('sans',-0.015)}

def wm_g(kind,col,x,baseline,capH):
    w=WM[kind]; k=capH/w['cap']
    return f'<path transform="translate({x:.2f} {baseline:.2f}) scale({k:.5f})" fill="{col}" d="{w["d"]}"/>', w['width']*k

def svg(w,h,body,bg=None,rx=0,title='EverNest'):
    b=f'<rect width="{w:.0f}" height="{h:.0f}" rx="{rx}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{title}"><title>{title}</title>{b}{body}</svg>\n'

SW=2.7
def lock_symbol(col,sw=SW,pad=4):
    x0,y0,x1,y1=SYM_BOX; p=sw/2+pad
    w=x1-x0+2*p; h=y1-y0+2*p
    s=max(w,h)
    return svg(s,s,sym_g(col,sw,(s-w)/2-x0+p,(s-h)/2-y0+p))
def lock_h(kind,col,colT=None,pad=6):
    colT=colT or col
    x0,y0,x1,y1=SYM_BOX; symH=y1-y0
    capH=symH*0.56; gap=symH*0.36
    base=y0+symH/2+capH/2+0.5
    g=sym_g(col,SW)
    t,tw=wm_g(kind,colT,x1+SW/2+gap,base,capH)
    W=(x1+SW/2+gap+tw)-(x0-SW/2)+2*pad; H=symH+SW+2*pad
    return svg(W,H,f'<g transform="translate({pad-x0+SW/2:.2f} {pad-y0+SW/2:.2f})">{g}{t}</g>')
def lock_v(kind,col,colT=None,pad=6):
    colT=colT or col
    x0,y0,x1,y1=SYM_BOX; symW=x1-x0; symH=y1-y0
    capH=symH*0.42
    _,tw=wm_g(kind,colT,0,0,capH)
    W=max(tw,symW+SW)+2*pad
    sx=(W-symW)/2-x0; sy=pad-y0+SW/2
    base=pad+symH+SW+symH*0.38+capH
    t,_=wm_g(kind,colT,(W-tw)/2,base,capH)
    H=base+pad+capH*0.05
    return svg(W,H,sym_g(col,SW,sx,sy)+t)
def lock_wm(kind,col,pad=4):
    capH=40; t,tw=wm_g(kind,col,pad,pad+capH,capH)
    return svg(tw+2*pad,capH+2*pad+capH*0.02,t)
def app_icon(bg=C['forest'],fg=C['ivory'],size=1024,rx=0,scale=0.60,sw=2.5):
    x0,y0,x1,y1=SYM_BOX; k=size*scale/(x1-x0)
    cw=(x1-x0)*k; ch=(y1-y0)*k
    tx=(size-cw)/2-x0*k; ty=(size-ch)/2-y0*k - size*0.01
    return svg(size,size,sym_g(fg,sw,tx,ty,k),bg=bg,rx=rx)
def fav(bg=C['forest'],fg=C['ivory'],size=64,sw=3.6,rx=14):
    return app_icon(bg,fg,size,rx,0.72,sw)

VAR={'light':(C['forest'],C['forest']),'dark':(C['ivory'],C['ivory']),'black':(C['black'],C['black']),'white':(C['white'],C['white'])}
out={}
for v,(a,b) in VAR.items():
    out[f'logo/svg/evernest-symbol-{v}.svg']=lock_symbol(a)
    out[f'logo/svg/evernest-horizontal-{v}.svg']=lock_h('serif',a,b)
    out[f'logo/svg/evernest-stacked-{v}.svg']=lock_v('serif',a,b)
    out[f'logo/svg/evernest-wordmark-{v}.svg']=lock_wm('serif',b)
    out[f'logo/svg/evernest-horizontal-sans-{v}.svg']=lock_h('sans',a,b)
    out[f'logo/svg/evernest-stacked-sans-{v}.svg']=lock_v('sans',a,b)
    out[f'logo/svg/evernest-wordmark-sans-{v}.svg']=lock_wm('sans',b)
out['app-icon/app-icon.svg']=app_icon()
out['app-icon/app-icon-dark.svg']=app_icon(C['charcoal'],C['ivory'])
out['app-icon/android-foreground.svg']=app_icon(None,C['ivory'],scale=0.42,sw=2.5)
out['app-icon/android-monochrome.svg']=app_icon(None,C['white'],scale=0.42,sw=2.5)
out['app-icon/android-background.svg']=svg(1024,1024,'',bg=C['forest'])
out['app-icon/splash-light.svg']=app_icon(None,C['forest'],scale=0.80,sw=2.4)
out['app-icon/splash-dark.svg']=app_icon(None,C['ivory'],scale=0.80,sw=2.4)
out['favicon/favicon.svg']=fav()
for p,s in out.items():
    fp=os.path.join(ROOT,p); os.makedirs(os.path.dirname(fp),exist_ok=True); open(fp,'w').write(s)
json.dump({'sym':SYM,'box':SYM_BOX,'sw':SW,'wm':{k:{'d':v['d'],'width':v['width'],'cap':v['cap']} for k,v in WM.items()}},open(os.path.join(ROOT,'source','geometry.json'),'w'))
print(len(out),'svgs')
