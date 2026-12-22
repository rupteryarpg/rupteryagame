# Todos os quadros de um efeito do PVFX Foundry, numerados, com a âncora (cruz) e o tempo de cada um. Olhe a folha antes de escolher o efeito.
# python3 -I ferramentas/quadros-pvfx.py /pasta/do/pacote saida.png zoom familia/efeito ...
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
B=Path(sys.argv[1]);P={e['id']:e for e in json.load(open(B/'pack.json'))['effects']}
out,z,ids=sys.argv[2],int(sys.argv[3]),sys.argv[4:];W=2000;blocos=[]
for i in ids:
    e=P[i];w,h=e['size'];m=json.load(open(B/'effects'/i/'lit/grid/manifest.json'));im=Image.open(B/'effects'/i/'lit/grid/sprite-sheet.png').convert('RGBA')
    cw,ch=w*z+4,h*z+13;col=max(1,W//cw);n=e['frames'];o=Image.new('RGBA',(W,14+-(-n//col)*ch),(74,76,88,255));d=ImageDraw.Draw(o)
    d.text((3,1),f"{i} {w}x{h} ancora {e['pivot']} {n}q {'laco' if e['loop'] else ''}",fill=(255,230,120))
    for k in range(n):
        s=m['frames'][k]['sheet'];q=im.crop((s['x'],s['y'],s['x']+w,s['y']+h)).resize((w*z,h*z),0);x,y=k%col*cw,14+k//col*ch
        d.rectangle((x,y+11,x+w*z,y+11+h*z),outline=(110,112,125));o.alpha_composite(q,(x,y+11));dur=m['frames'][k]['duration'];ms=dur['numerator_ms']/dur['denominator']
        px,py=x+e['pivot'][0]*z,y+11+e['pivot'][1]*z;d.line((px-4,py,px+4,py),fill=(255,0,255));d.line((px,py-4,px,py+4),fill=(255,0,255))
        d.text((x+1,y),f"{k}{' VAZIO' if not q.getbbox() else ''} {ms:.0f}",fill=(255,255,255))
    blocos.append(o)
o=Image.new('RGB',(W,sum(b.height+4 for b in blocos)));y=0
for b in blocos:o.paste(b.convert('RGB'),(0,y));y+=b.height+4
o.save(out);print(o.size)
