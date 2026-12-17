# folha de contato sobre um chão escuro e um claro:  python3 ver.py saida.png escala nome...
import sys,magos
from PIL import Image,ImageDraw
def folha(nomes,saida,esc=2,larg=1560,lin=1,fundo=(70,72,84,255)):
    L=[]
    for n in nomes:
        fr,(w,h,*_r)=getattr(magos,n)();k=max(1,min(len(fr),larg//(w*esc+4)));r=Image.new('RGBA',(larg,h*esc+14),fundo);d=ImageDraw.Draw(r);d.text((3,1),f'{n} {w}x{h} {len(fr)}q',fill=(255,255,255,255))
        for j in range(k):
            f=fr[round(j*(len(fr)-1)/max(1,k-1))].resize((w*esc,h*esc),0);r.alpha_composite(f,(j*(w*esc+4),13))
        L.append(r)
    o=Image.new('RGBA',(larg,sum(x.height for x in L)),fundo);y=0
    for r in L:o.paste(r,(0,y));y+=r.height
    o.convert('RGB').save(saida);print(saida,o.size)
folha(sys.argv[3:],sys.argv[1],int(sys.argv[2]))
