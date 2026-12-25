"""Ícones das quests, 16 x 16, com o mesmo pincel de relevo dos botões do jogo (relevo.py): contorno preto fechado e de 4 a 6 tons por material.
As espadas e a caveira são as da barra (Hunt e Chefes), de icones-menu.py. Gera ../../quests-arte.js.
  python3 -I arte/ui/icones-quests.py [prova.png]"""
import sys,os,json,importlib.util
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from relevo import *
from contorno import webp
from PIL import Image
S_=importlib.util.spec_from_file_location('icones_menu',os.path.join(AQUI,'icones-menu.py'));MENU=importlib.util.module_from_spec(S_);S_.loader.exec_module(MENU)
N=16
def falar(b):
    b.poligono([(3.4,10),(7.6,10),(3.4,14.8)],'osso',alt=2,c=1,base=1);b.chapa(1,1.4,14,10,'osso',alt=3,c=1.4,corte=3)
    for x in (4.6,7.6,10.6):b.disco(x,6.2,1.1,'carmim',base=5,k=.7)
def ruptura(b):
    b.poligono([(7.6,.4),(11.4,4.6),(10,7.4),(12.4,10.4),(7.4,15),(3,10.8),(5,8),(3.4,4.8)],'violeta',alt=2.6,c=1.6,base=1);b.poligono([(7.6,3),(9.2,5.4),(8,7.6),(9.4,10.2),(7.4,12.6),(5.4,10.4),(7,8),(5.8,5.4)],'osso',alt=1.6,c=1,base=3.6,modo='poe')
    for x,h,i in ((2,5.4,-.6),(13.2,6.4,.5)):b.poligono([(x-1.4,15),(x-1.3+i,15-h*.6),(x+i*1.8,15-h),(x+1.4+i,15-h*.6),(x+1.4,15)],'violeta',alt=2.6,c=1.2,base=3)
def preso(b):
    b.anel(7.5,5.8,2.8,4.8,'aco',base=1,k=1);b.chapa(4.7,5,.9,4,'aco',alt=2,c=0);b.chapa(1.8,6.8,12,8,'ouro',alt=3.4,c=1.4,corte=2);b.disco(7.5,9.8,1.5,'ferro',base=6,k=.3);b.traco([(7.5,10),(7.5,12.8)],.8,.8,'ferro',base=6,k=.3)
def premio(b):
    b.chapa(1.4,7,13,7.6,'madeira',alt=2.6,c=1);b.poligono([(1.4,7),(2,3.4),(4,1.8),(11,1.8),(13.4,3.4),(14,7)],'madeira',alt=3.2,c=1.6,base=1)
    b.traco([(1.6,7.2),(13.8,7.2)],.9,.9,'ouro',base=4,k=1)
    for x in (3.4,12):b.traco([(x,2.4),(x,14)],.8,.8,'ouro',base=4,k=1)
    b.chapa(6,5.6,4,4.6,'ouro',alt=6,c=1);b.disco(7.6,8,.8,'ferro',base=8,k=.3)
def feito(b):b.traco([(2,8.2),(6,12.4),(13.6,3)],1.9,1.7,'esmeralda',base=2,k=1)
def nova(b):b.traco([(7.5,1.8),(7.5,9)],2.3,1.3,'ouro',base=2,k=1);b.disco(7.5,13.2,1.9,'ouro',base=2,k=1)
def volta(b):b.traco(b.curva((3.6,5),(4.2,.6),(8,1.6),(12,2.6),n=10)[:8]+b.curva((10.8,3),(12.6,6),(7.6,9),n=8),1.7,1.5,'ouro',base=2,k=1);b.disco(7.5,13.4,1.8,'ouro',base=2,k=1)
def juntar(b):
    b.poligono([(4.6,5.6),(10.4,5.6),(13.6,10.6),(12.4,14.6),(2.6,14.6),(1.4,10.6)],'madeira',alt=3.6,c=2.2,base=1);b.poligono([(4.2,1.6),(6,2.8),(7.5,1.2),(9,2.8),(10.8,1.6),(10,5),(5,5)],'madeira',alt=2.4,c=1.2,base=2)
    b.traco([(4.4,5.4),(10.6,5.4)],1.1,1.1,'ouro',base=4,k=1);b.disco(7.5,10.4,1.9,'ouro',base=5,k=.8)
def dungeon(b):
    b.poligono([(1.2,14.8),(1.2,6.4),(3.4,2.8),(7.5,1),(11.6,2.8),(13.8,6.4),(13.8,14.8),(10.6,14.8),(10.6,7.4),(9.4,5.2),(7.5,4.4),(5.6,5.2),(4.4,7.4),(4.4,14.8)],'aco',alt=3,c=1.4,base=2)
    for x in (6.1,8.9):b.traco([(x,5.2),(x,14.6)],.55,.55,'ferro',base=1,k=.6)
    b.traco([(4.4,9.6),(10.6,9.6)],.55,.55,'ferro',base=1,k=.6);b.disco(7.5,2.8,1.1,'ouro',base=6,k=.7)
I=dict(cacar=MENU.espadas,falar=falar,ruptura=ruptura,preso=preso,chefe=MENU.caveira,premio=premio,feito=feito,nova=nova,volta=volta,juntar=juntar,dungeon=dungeon)
def desenha(f):b=Relevo(N,N);f(b);b.B=b.B+np.where(b.M>=0,.1,0);return b.pinta(ruido=.03,amb=.35,forca=.8,luz=(-.45,-.66,.8))
def folha():
    s=Image.new('RGBA',(N*len(I),N))
    for i,f in enumerate(I.values()):s.paste(desenha(f),(i*N,0))
    return s
if __name__=='__main__':
    s=folha();open(os.path.join(AQUI,'..','..','quests-arte.js'),'w',encoding='utf8').write('// Ícones das quests. Gerado por arte/ui/icones-quests.py. Não editar à mão.\nconst QUESTS_ARTE='+json.dumps({'nomes':list(I),'src':webp(s)},separators=(',',':'))+';\n');print(len(I),'ícones')
    if len(sys.argv)>1:o=Image.new('RGBA',(s.width*8,s.height*8),(24,23,36,255));o.alpha_composite(s.resize((s.width*8,s.height*8),0));o.save(sys.argv[1])
