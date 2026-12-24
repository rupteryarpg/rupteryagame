"""Ícones do Ferreiro e da bolsa trancada, 32 x 32, com o mesmo pincel de relevo dos botões do jogo (relevo.py). Aparecem em 2x.
  vender: saco de couro aberto, com moedas · forja: bigorna com martelo e brasa · joias: três gemas lapidadas · loja: escudo e espada
  trancada: bolsa de couro com corrente e cadeado
Gera ../../ferreiro-arte.js.   python3 -I arte/ui/icones-ferreiro.py [prova.png]"""
import sys,os,json
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from relevo import *
from contorno import webp
from PIL import Image
N=32
def moeda(b,x,y,r=3.4,base=0):
    b.disco(x,y,r,'ouro',base=base,k=.55,ry=r*.82);b.anel(x,y,r-1.5,r-.2,'ouro',base=base+1.2,k=.8)
def saco(b,mat='couro',boca=True):
    # corpo de couro com barriga, dobras e boca amarrada
    b.poligono([(9,12),(5.4,17),(4,22.6),(5.6,28),(9.4,30.4),(21.6,30.4),(25.6,28),(27,22.6),(25.4,17),(22,12)],mat,alt=6.4,c=6,base=1)
    for x0,x1 in ((11.6,8.2),(15.5,15.2),(19.6,22.8)):b.traco([(x0,13.4),((x0+x1)/2,18),(x1,24)],.8,.4,mat,base=6.2,k=.9)
def vender(b):
    saco(b,'madeira')
    b.poligono([(8.4,12.6),(6.4,8.6),(9.6,9.8),(12,7.4),(15.5,9.4),(19,7.2),(21.6,9.8),(24.8,8.4),(22.6,12.6)],'madeira',alt=3.4,c=1.4,base=4)
    for x,y in ((12,7.6),(18.8,7),(15.4,5.2)):moeda(b,x,y,3.3,base=5)
    b.traco([(8.6,12.8),(15.5,14.2),(22.4,12.8)],1.3,1.3,'carmim',base=8,k=1)
    for x,y in ((4.6,27.3),(26.8,27.5),(22.8,27.8)):moeda(b,x,y,3,base=7) # a última linha fica livre para o contorno
def forja(b):
    b.poligono([(1.4,13.4),(8,11.6),(28.6,11.6),(28.6,17),(22.6,18.6),(20.4,21.4),(20.4,24.4),(24.8,27.4),(24.8,30.4),(7.4,30.4),(7.4,27.4),(11.8,24.4),(11.8,21.4),(9.4,18.6),(3.6,16.8)],'ferro',alt=6,c=3,base=1,)
    b.chapa(8,11.4,21,2.6,'aco',alt=7.6,c=1);b.chapa(24.6,12.6,1.8,1.8,'ferro',alt=2,c=0,modo='poe')
    b.traco([(13,10.4),(24.4,2.6)],1.3,1.2,'madeira',base=8,k=1);b.poligono([(8.2,6.6),(12.6,3.6),(17,9.4),(12.6,12)],'aco',alt=4,c=1.6,base=8)
    for x,y,r in ((4.4,8.4,1),(6.8,4.2,.8),(19.4,8.8,.8),(3,4,.6)):b.disco(x,y,r,'ouro',base=4,k=1,brilho=.35)
def tom(b,pts,v):
    """clareia ou escurece uma face"""
    q=Relevo(N,N);q.poligono(pts,'aco',alt=1,c=.1);b.B=np.where(q.M>=0,b.B+v,b.B)
def gema(b,x,y,w,h,mat,base=0):
    # corte de esmeralda: mesa clara, cintura larga e pavilhão em ponta
    b.poligono([(x-w*.55,y-h*.5),(x+w*.55,y-h*.5),(x+w,y-h*.12),(x,y+h*.62),(x-w,y-h*.12)],mat,alt=4.4,c=3,base=base)
    # faces: mesa clara em cima, a da esquerda acesa, a da direita na sombra
    tom(b,[(x-w*.42,y-h*.42),(x+w*.42,y-h*.42),(x+w*.6,y-h*.14),(x-w*.6,y-h*.14)],.2);tom(b,[(x-w*.9,y-h*.1),(x-w*.4,y-h*.1),(x,y+h*.52)],.1);tom(b,[(x+w*.9,y-h*.1),(x+w*.4,y-h*.1),(x,y+h*.52)],-.16)
    b.traco([(x-w*.45,y-h*.08),(x,y+h*.5)],.3,.3,mat,base=base+4.8,k=1,brilho=.16);b.traco([(x-w*.86,y-h*.12),(x+w*.86,y-h*.12)],.35,.35,mat,base=base+4.8,k=1,brilho=.1)
def joias(b):
    # a grande em cima e duas embaixo, com um vão entre elas: juntas e apontando para baixo viravam um coração
    gema(b,8,21.6,6.6,12.4,'safira',1);gema(b,23.8,21.6,6.6,12.4,'esmeralda',1);gema(b,15.9,8.8,8.6,14.2,'rubi',1)
    for x,y in ((28.4,5),(3.6,6.2),(28.6,13.2)):
        b.traco([(x-1.6,y),(x+1.6,y)],.5,.5,'osso',base=3,k=1,brilho=.3);b.traco([(x,y-1.6),(x,y+1.6)],.5,.5,'osso',base=3,k=1,brilho=.3)
def loja(b):
    # espada atrás do escudo
    b.poligono([(25.4,2.9),(29.8,1.6),(28.4,6),(12,23.4),(8.2,19.6)],'aco',alt=3,c=1.6,base=1);b.traco([(28.4,3),(10.4,21.2)],.5,.4,'aco',base=5,k=1,brilho=.1)
    b.traco([(4.6,19.6),(12.6,27.4)],1.5,1.5,'ouro',base=5,k=1);b.traco([(8,24),(3.2,28.8)],1.4,1.3,'couro',base=4,k=1);b.disco(2.8,29.2,1.8,'ouro',base=4,k=1)
    P=[(10.6,7.4),(18.8,5.2),(27,7.4),(26.6,18),(23.6,24.6),(18.8,29.4),(14,24.6),(11,18)]
    b.poligono(P,'aco',alt=4.6,c=2.4,base=7);b.poligono([(12.6,9.2),(18.8,7.6),(25,9.2),(24.6,17.4),(22,23.2),(18.8,26.4),(15.6,23.2),(13,17.4)],'safira',alt=2,c=1,base=9.4,modo='poe')
    b.poligono([(18.8,10.2),(20.4,14.4),(24,15.4),(20.6,17.4),(18.8,22.6),(17,17.4),(13.6,15.4),(17.2,14.4)],'ouro',alt=1.8,c=1,base=11.4)
def cadeado(b,x,y,e=1,base=10):
    b.anel(x,y-3.6*e,2.2*e,4.0*e,'aco',base=base-2,k=1,de=180,ate=360);b.chapa(x-4*e,y-4.0*e,1.8*e,2.6*e,'aco',alt=base-1,c=0);b.chapa(x+2.3*e,y-4.0*e,1.8*e,2.6*e,'aco',alt=base-1,c=0)
    b.chapa(x-5.4*e,y-2.2*e,10.8*e,8.6*e,'ouro',alt=base+1.6,c=1.8,corte=2);b.disco(x,y+1.2*e,1.4*e,'ferro',base=base+4,k=.3);b.traco([(x,y+1.6*e),(x,y+3.8*e)],.7*e,.6*e,'ferro',base=base+4,k=.3)
def trancada(b):
    # a bolsa amarrada e, na frente, o cadeado grande com o arco inteiro à vista
    saco(b,'violeta')
    b.poligono([(9.4,11.8),(6.6,6.6),(10.6,8),(12.8,4.6),(15.5,7.2),(18.4,4.4),(20.8,8),(24.8,6.4),(21.8,11.8)],'violeta',alt=3.6,c=1.6,base=3)
    b.traco([(9,12.2),(15.5,13.4),(22,12.2)],1.3,1.3,'ouro',base=8,k=1)
    b.anel(15.6,18.4,2.6,4.6,'aco',base=11,k=.9,de=180,ate=360);b.chapa(11,18,2,3.4,'aco',alt=11.6,c=.4);b.chapa(18.2,18,2,3.4,'aco',alt=11.6,c=.4)
    b.chapa(9,20.6,13.2,9,'ouro',alt=13,c=.7);b.chapa(10.6,22.2,10,5.8,'ouro',alt=12.4,c=.4)
    b.disco(15.6,24,1.5,'ferro',base=15,k=.2);b.traco([(15.6,24.4),(15.6,27)],.8,.7,'ferro',base=15,k=.2)
I=dict(vender=vender,forja=forja,joias=joias,loja=loja,trancada=trancada)
def desenha(f):b=Relevo(N,N);f(b);b.B=b.B+np.where(b.M>=0,.05,0);return b.pinta(ruido=.05,amb=.4,forca=.75,luz=(-.45,-.66,.8))
def folha():
    s=Image.new('RGBA',(N*len(I),N))
    for i,f in enumerate(I.values()):s.paste(desenha(f),(i*N,0))
    return s
if __name__=='__main__':
    s=folha();open(os.path.join(AQUI,'..','..','ferreiro-arte.js'),'w',encoding='utf8').write('// Ícones do Ferreiro e da bolsa trancada. Gerado por arte/ui/icones-ferreiro.py. Não editar à mão.\nconst FERREIRO_ARTE='+json.dumps({'nomes':list(I),'w':N,'src':webp(s)},separators=(',',':'))+';\n')
    if len(sys.argv)>1:o=Image.new('RGBA',(s.width*8,s.height*8),(24,23,36,255));o.alpha_composite(s.resize((s.width*8,s.height*8),0));o.save(sys.argv[1])
