# Cadeado do inventário e das lojas, em pixel art, nas cores do kit de ferro e ouro (ferro.py). Dois desenhos: fechado (item trancado) e aberto
# (botão de trancar). python3 -I arte/ui/cadeado.py escreve arte/ui/cadeado-fechado.png e cadeado-aberto.png e mostra os dois em base64 para oficina.css.
import base64,io,os
from PIL import Image
COR={'.':(0,0,0,0),'o':'14100c','1':'f4f6fb','2':'b9c1d2','3':'7d8597','4':'4a5060','H':'fff0b8','G':'f0c25c','g':'d99a35','d':'a56a22','D':'6e4214','k':'2a1a0a'}
ARCO=['....ooooo....','...o11223o...','..o12ooo33o..','..o1o...o3o..','..o2o...o3o..','..o2o...o4o..']
ABERTO=['.......ooooo...','......o11223o..','.....o12ooo33o.','.....o1o...o3o.','.....o2o...ooo.','.....o2o.......']
CORPO=['ooooooooooooo','oHHHHHHHHHHGo','oHGGGGGGGGGgo','oGGGGokoGGggo','oGGGGkkkGGggo','oGGGGGkGgggdo','oGGGgokogggdo','ogggggggdddDo','oddddddDDDDDo','ooooooooooooo']
aqui=os.path.dirname(os.path.abspath(__file__))
def faz(linhas,nome):
    w=max(map(len,linhas));linhas=[l.ljust(w,'.') for l in linhas];im=Image.new('RGBA',(w,len(linhas)))
    for y,l in enumerate(linhas):
        for x,c in enumerate(l):
            v=COR[c];im.putpixel((x,y),v if isinstance(v,tuple) else tuple(int(v[i:i+2],16) for i in (0,2,4))+(255,))
    b=io.BytesIO();im.save(b,'PNG');open(os.path.join(aqui,nome),'wb').write(b.getvalue());return im,base64.b64encode(b.getvalue()).decode()
if __name__=='__main__':
    for nome,l in (('cadeado-fechado.png',ARCO+CORPO),('cadeado-aberto.png',ABERTO+CORPO)):
        im,b=faz(l,nome);print(nome,im.size,b)
