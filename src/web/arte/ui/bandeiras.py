"""Bandeiras de 16 × 11 px do seletor de idioma (idioma.js), numa tira: pt, en, es, ru, zh. Contorno e sombra na paleta do kit.
Uso: python3 arte/ui/bandeiras.py → arte/ui/bandeiras.png (vai embutida em idioma.css)."""
from PIL import Image
import base64,io,os,re
W,H=16,11;C=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5))+(255,)
def nova(f):
    im=Image.new('RGBA',(W,H));px=im.load()
    for y in range(H):
        for x in range(W):px[x,y]=C(f(x,y))
    return im
def br(x,y):
    dx,dy=abs(x-7.5),abs(y-5)
    if dx*dx+dy*dy<=5.6:return '#f2efe2' if y==5 and 5<x<10 else '#2a4b9b'
    return '#f3c53a' if dx/6.6+dy/4.4<=1.02 else '#2f8a3f'
def us(x,y):
    if x<7 and y<6:return '#f2efe2' if y in(1,3) and x in(2,4) or y in(2,4) and x in(1,3,5) else '#2c3f7d'
    return '#c23a3f' if y%2==0 else '#f2efe2'
es=lambda x,y:'#c23a3f' if y<3 or y>7 else ('#b5652c' if x in(4,5) and 4<=y<=6 else '#f3c53a')
ru=lambda x,y:'#f2efe2' if y<4 else '#3557a8' if y<7 else '#c23a3f'
ESTRELA={(3,2),(2,3),(3,3),(4,3),(3,4),(2,5),(4,5),(7,2),(8,4),(7,6)}
zh=lambda x,y:'#f3c53a' if (x,y) in ESTRELA else '#c8313a'
def acaba(im):
    px=im.load()
    for y in range(H):
        for x in range(W):
            r,g,b,a=px[x,y];k=1.12 if y==1 and 0<x<W-1 else .82 if y==H-2 else 1
            px[x,y]=tuple(min(255,int(v*k)) for v in(r,g,b))+(a,)
            if x in(0,W-1) or y in(0,H-1):px[x,y]=C('#1a1420')
    for q in((0,0),(W-1,0),(0,H-1),(W-1,H-1)):px[q]=(0,0,0,0)
    return im
t=Image.new('RGBA',(W*5,H))
for n,f in enumerate((br,us,es,ru,zh)):t.paste(acaba(nova(f)),(n*W,0))
aqui=os.path.dirname(os.path.abspath(__file__));t.save(aqui+'/bandeiras.png',optimize=True)
b=io.BytesIO();t.save(b,'PNG',optimize=True);u='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
css=os.path.join(aqui,'../../idioma.css')
if os.path.exists(css):s=open(css).read();open(css,'w').write(re.sub(r'(--bandeiras:url\()[^)]*\)',lambda m:m[1]+u+')',s))
print(t.size,len(u))
