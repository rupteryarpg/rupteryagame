# Ícones dos botões da interface, 16×16, em relevo, uma fila só: arte/entrada/ferro-icones.webp. A ordem de NOMES é a posição na fila (interface.css usa).
# Uso: python3 arte/ui/icones-menu.py [prévia.png]
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
N=16;I=[]
def ic(nome,f,ruido=.03):
 b=Relevo(N,N);f(b);b.B=b.B+np.where(b.M>=0,.1,0);I.append((nome,b.pinta(ruido=ruido,amb=.35,forca=.8,luz=(-.45,-.66,.8))));return b
gira=lambda pts,a,cx=0,cy=0:[(cx+x*np.cos(np.radians(a))-y*np.sin(np.radians(a)),cy+x*np.sin(np.radians(a))+y*np.cos(np.radians(a))) for x,y in pts]
def espada(b,cx,cy,a,L=15,w=1.3,j='rubi'):
 q=lambda *p:gira(p,a,cx,cy);h=L/2;b.poligono(q((-h+4.6,-w),(h-2,-w),(h,0),(h-2,w),(-h+4.6,w)),'aco',alt=1.6,c=1,base=2);b.traco(q((-h+1,0),(-h+4,0)),.9,.9,'madeira',base=2,k=1);b.traco(q((-h+4.2,-2.6),(-h+4.2,2.6)),1,1,'ouro',base=3,k=1);b.disco(*q((-h+.8,0))[0],1.2,j,base=3,k=1)
def bolsa(b): b.disco(7.5,10,6,'madeira',base=1,k=.7,ry=4.8);b.poligono([(4,5.4),(11,5.4),(12.6,8),(2.4,8)],'madeira',alt=3,c=2,base=3);b.traco([(4.4,5),(10.6,5)],1.1,1.1,'ouro',base=4,k=1);b.traco(b.curva((5,4),(7.5,.6),(10,4),n=8),.8,.8,'ouro',base=3,k=1);b.disco(7.5,8.6,1.7,'ouro',base=6,k=1)
def auto(b):
 b.anel(7.5,7.5,4.6,7,'esmeralda',base=2,k=1,de=-60,ate=80);b.anel(7.5,7.5,4.6,7,'esmeralda',base=2,k=1,de=120,ate=260);b.poligono([(9.6,12),(14.6,11),(11,15.2)],'esmeralda',alt=3,c=1,base=2);b.poligono([(5.4,3),(.4,4),(4,-.2)],'esmeralda',alt=3,c=1,base=2);espada(b,7.5,7.5,-45,11,1.1)
def alvo(b): b.disco(7.5,7.5,7,'carmim',base=1,k=.3);b.anel(7.5,7.5,3.2,5,'osso',base=3,k=.6);b.disco(7.5,7.5,1.7,'ouro',base=3,k=1);b.traco([(14.4,.6),(8.4,6.6)],.9,.9,'madeira',base=5,k=1);b.traco([(12.4,.4),(14.8,2.8)],1,1,'ouro',base=5,k=.8)
def analise(b):
 b.chapa(2,2,12,12,'osso',alt=2.4,c=1);b.traco([(2,2.2),(13.6,2.2)],1.6,1.6,'osso',base=3,k=1);b.traco([(2,13.6),(13.6,13.6)],1.6,1.6,'osso',base=3,k=1)
 for x,h,m in((4.6,3,'rubi'),(7.6,5.4,'ouro'),(10.6,7.6,'esmeralda')): b.chapa(x-1,12-h,2,h,m,alt=4.6,c=0)
def mapa(b): b.poligono([(1,3),(5.4,1.4),(10,3),(14.6,1.4),(14.6,12.6),(10,14.2),(5.4,12.6),(1,14.2)],'osso',alt=2.4,c=1.6);b.traco([(5.4,1.6),(5.4,12.6)],.5,.5,'bronze',base=2,k=.4);b.traco([(10,3),(10,14)],.5,.5,'bronze',base=2,k=.4);[b.traco(p,.9,.9,'rubi',base=4,k=.8) for p in([(9.6,5),(12.6,8)],[(12.6,5),(9.6,8)])];b.traco([(3,10.6),(5,8.6),(7.6,9.4)],.6,.6,'carmim',base=3,k=.6)
def espadas(b): espada(b,7.5,7.8,-45,17,1.2);espada(b,7.5,7.8,-135,17,1.2,'safira')
def caveira(b):
 for s in(-1,1): b.traco(b.curva((7.5+s*3,6),(7.5+s*7.4,6),(7.5+s*6.6,.6),n=8),1.6,.4,'ouro',base=2,k=1)
 b.disco(7.5,7.4,4.9,'osso',base=2,k=.7,ry=4.6);b.chapa(5,10.4,6,4,'osso',alt=4,c=1)
 for s in(-1,1): b.disco(7.5+s*2,8,1.4,'rubi',base=7,k=.4,brilho=.1)
 b.traco([(6.6,12.4),(6.6,14)],.4,.4,'ferro',base=5,k=.3);b.traco([(8.6,12.4),(8.6,14)],.4,.4,'ferro',base=5,k=.3)
def escudo(b): P=lambda k:[(7.5-6.4*k,7-5.8*k),(7.5,7-6.8*k),(7.5+6.4*k,7-5.8*k),(7.5+5.8*k,7+2.4*k),(7.5,7+8*k),(7.5-5.8*k,7+2.4*k)];b.poligono(P(1),'ouro',alt=3,c=1.4,base=1);b.poligono(P(.7),'safira',alt=1.6,c=3,base=3.4,modo='poe');b.traco([(7.5,3.4),(7.5,11)],.9,.8,'ouro',base=5,k=1);b.traco([(4.4,6),(10.6,6)],.9,.9,'ouro',base=5,k=1)
def taca(b): [b.anel(7.5+s*4.6,5,1.4,2.9,'ouro',base=1,k=1) for s in(-1,1)];b.poligono([(3,1.4),(12,1.4),(11,7),(8.6,9.6),(6.4,9.6),(4,7)],'ouro',alt=3.6,c=2.6,base=2);b.traco([(7.5,9),(7.5,12)],1,1,'ouro',base=2,k=1);b.chapa(4,12.4,8,2.6,'ouro',alt=3,c=1);b.disco(7.5,5,1.5,'rubi',base=7,k=.8)
def bandeira(b):
 b.traco([(3,.6),(3,15)],.9,.9,'madeira',base=2,k=1);b.disco(3,1,1.2,'ouro',base=3,k=1);b.poligono([(4,2),(13.6,2.4),(11.2,5.6),(13.6,9),(4,9.4)],'carmim',alt=2.4,c=2,base=1);b.disco(7.4,5.6,1.7,'ouro',base=4,k=.9)
def porta(b): b.poligono([(2,15),(2,6),(4,2.6),(7.5,1),(11,2.6),(13,6),(13,15)],'pedra',alt=3.4,c=1.6,base=1);b.poligono([(4.4,15),(4.4,7),(7.5,3.8),(10.6,7),(10.6,15)],'madeira',alt=1.4,c=1,base=2,modo='poe');[b.traco([(4.6,y),(10.4,y)],.6,.6,'ouro',base=3.4,k=.8) for y in(8.4,12.4)];b.disco(9.2,10.6,.9,'ouro',base=4,k=1)
def gente(b):
 for x,y,r,m in((11,5.4,2.6,'bronze'),(5.6,6,3.2,'aco')): b.disco(x,y,r,'osso',base=2 if m=='aco' else 1,k=.8);b.poligono([(x-r*1.45,15),(x-r*1.2,y+r+1),(x,y+r),(x+r*1.2,y+r+1),(x+r*1.45,15)],'carmim' if m=='aco' else 'safira',alt=3,c=2,base=1.4 if m=='aco' else .6)
def engrenagem(b):
 for a in range(0,360,45): b.traco([(7.5,7.5),(7.5+np.cos(np.radians(a))*6.6,7.5+np.sin(np.radians(a))*6.6)],1.5,1.3,'aco',base=1,k=1)
 b.anel(7.5,7.5,2.2,5.6,'aco',base=2,k=1);b.fura_disco(7.5,7.5,1.9)
def som(b): b.poligono([(1.4,5.6),(4,5.6),(8,2),(8,13),(4,9.6),(1.4,9.6)],'ouro',alt=3,c=2,base=1);b.anel(7,7.5,3.6,4.9,'osso',base=2,k=.8,de=-48,ate=48);b.anel(7,7.5,6.4,7.8,'osso',base=2,k=.8,de=-48,ate=48)
def tela(b):
 for fx in(0,1):
  for fy in(0,1): m=lambda x,y:((15-x) if fx else x,(15-y) if fy else y);b.traco([m(1.6,6),m(1.6,1.6),m(6,1.6)],1.1,1.1,'ouro',base=2,k=1);b.traco([m(2,2),m(5.4,5.4)],.9,.9,'ouro',base=2,k=1)
def bug(b):
 for y,k in((6,-2),(8.6,0),(11,2)): b.traco([(1.4,y+k*.6),(7.5,y),(13.6,y+k*.6)],.7,.7,'ferro',base=1,k=1,brilho=.12)
 b.traco([(5.6,3),(4,.8)],.6,.5,'ferro',base=1,k=1,brilho=.12);b.traco([(9.4,3),(11,.8)],.6,.5,'ferro',base=1,k=1,brilho=.12);b.disco(7.5,9.2,4.2,'esmeralda',base=2,k=.8,ry=5.2);b.disco(7.5,4,2.4,'ferro',base=3,k=.8,brilho=.1);b.traco([(7.5,5),(7.5,14)],.5,.5,'ferro',base=5.4,k=.4)
def botinha(b): b.poligono([(3.4,1.6),(8,1.6),(8.4,7.6),(13.4,10),(14,13),(3.4,13)],'madeira',alt=3,c=2.2,base=1);b.traco([(3,14),(14,14)],1,1,'ferro',base=2,k=1);b.traco([(3.4,2),(8.2,2)],1.1,1.1,'ouro',base=4,k=1);b.traco([(4,7),(8.2,7)],.7,.7,'ouro',base=4,k=1)
def mira(b): b.anel(7.5,7.5,4.2,6,'rubi',base=2,k=1);[b.traco(p,1,1,'ouro',base=3,k=1) for p in([(7.5,.4),(7.5,4)],[(7.5,11),(7.5,14.6)],[(.4,7.5),(4,7.5)],[(11,7.5),(14.6,7.5)])];b.disco(7.5,7.5,1.1,'ouro',base=3,k=1)
def pvp(b): [b.traco(p,1.3,1.3,'osso',base=1,k=1) for p in([(1.6,5),(13.4,14)],[(13.4,5),(1.6,14)])];[b.disco(x,y,1.6,'osso',base=1.4,k=.9) for x,y in((1.6,4.4),(13.4,4.4),(1.6,14),(13.4,14))];b.disco(7.5,6.4,4.6,'osso',base=3,k=.7,ry=4.4);b.chapa(5.4,9.4,5,3,'osso',alt=5,c=1);[b.disco(7.5+s*1.9,6.8,1.3,'rubi',base=8,k=.4,brilho=.1) for s in(-1,1)]
def casa_(b): b.chapa(3,8,10,7,'osso',alt=2,c=1);b.poligono([(7.5,.8),(15,8),(13,9.4),(7.5,4.4),(2,9.4),(0,8)],'carmim',alt=3,c=1.4,base=2);b.chapa(6,10.4,4,5,'madeira',alt=3,c=1);b.disco(8.8,12.6,.6,'ouro',base=4,k=1)
def moeda(b): b.disco(7.5,7.5,6.6,'ouro',base=1,k=.25);b.anel(7.5,7.5,5,6.6,'ouro',base=2.6,k=.9);b.traco([(7.5,4.4),(7.5,10.6)],1,1,'ouro',base=3.4,k=1);b.traco([(5.4,7.5),(9.6,7.5)],1,1,'ouro',base=3.4,k=1)
def menu(b): [b.traco([(2.6,y),(12.6,y)],1.4,1.4,'ouro',base=2,k=1) for y in(3.4,7.6,11.8)]
def fechar(b): [b.traco(p,1.6,1.6,'osso',base=2,k=1) for p in([(3.4,3.4),(11.8,11.8)],[(11.8,3.4),(3.4,11.8)])]
def treino(b): b.traco([(7.5,1),(7.5,15)],1.4,1.4,'madeira',base=1,k=1);b.traco([(1.6,6),(13.4,6)],1.3,1.3,'madeira',base=1,k=1);b.disco(7.5,3.6,2.6,'osso',base=2,k=.8);b.poligono([(4.6,6.6),(10.4,6.6),(10,12),(5,12)],'bronze',alt=3,c=2,base=2)
def livro(b):
 b.poligono([(.6,3.4),(7.5,4.8),(14.4,3.4),(14.4,13.4),(7.5,14.8),(.6,13.4)],'carmim',alt=1.8,c=1.2,base=1)
 for s in(-1,1): b.poligono([(7.5,4.2),(7.5+s*3,2.6),(7.5+s*6,2.4),(7.5+s*6,11.8),(7.5+s*3,12),(7.5,13.4)],'osso',alt=2.6,c=2,base=2);[b.traco([(7.5+s*1.8,y+.7),(7.5+s*4.8,y)],.35,.35,'madeira',base=5,k=.3) for y in(5.4,7.4,9.4)]
 b.traco([(7.5,4),(7.5,13.6)],.6,.6,'bronze',base=4,k=.8);b.traco([(10.6,2.2),(10.6,6.6)],.9,.9,'rubi',base=6,k=.9)
def caderno(b): # caderno de couro fechado com a caveira na capa e os fechos
 b.chapa(3.4,1.8,11,13,'osso',alt=2.4,c=.6);b.chapa(2,1,11.4,12.6,'madeira',alt=4.6,c=1.4);b.chapa(1.4,1,2.6,12.6,'carmim',alt=6,c=1);[b.traco([(12.2,y),(14.6,y)],.8,.8,'ouro',base=5,k=1) for y in(4.2,10.4)]
 b.disco(8,6.4,3.3,'osso',base=5,k=.7,ry=3);b.chapa(6.4,8.4,4,2.8,'osso',alt=7,c=1);[b.disco(8+s*1.4,6.8,1.05,'rubi',base=9,k=.3,brilho=.1) for s in(-1,1)]
def balao(b): # balão de fala com duas linhas de escrita
 b.poligono([(1,3.2),(3,1.4),(12,1.4),(14,3.2),(14,9),(12,10.8),(7.8,10.8),(3.8,14.8),(4.4,10.8),(3,10.8),(1,9)],'osso',alt=3,c=1.4,base=1);[b.traco(p,.75,.75,'carmim',base=5,k=.4) for p in([(4,4.6),(11,4.6)],[(4,7.6),(8.6,7.6)])]
def pata(b): # pets: almofada e quatro dedos
 b.poligono([(4.2,13.4),(3.4,11),(5.6,8.2),(7.5,7.4),(9.4,8.2),(11.6,11),(10.8,13.4),(7.5,12.8)],'bronze',alt=3.6,c=2.2,base=1)
 for x,y,rx,ry in((2.4,7.2,1.7,2.1),(5.4,3.6,1.7,2.3),(9.6,3.6,1.7,2.3),(12.6,7.2,1.7,2.1)): b.disco(x,y,rx,'bronze',base=2,k=1,ry=ry)
def poeira(b): # Poeira Estelar: a estrela de quatro pontas e dois grãos
 b.poligono([(6.6,.6),(8.2,5.8),(13.2,7.6),(8.2,9.4),(6.6,14.6),(5,9.4),(0,7.6),(5,5.8)],'violeta',alt=4,c=2.6,base=1);b.disco(6.6,7.6,1.8,'safira',base=5,k=.8,brilho=.12)
 for x,y,r in((12.8,2.6,1.5),(12.4,12.8,1.2)): b.poligono([(x,y-r*1.4),(x+r*1.4,y),(x,y+r*1.4),(x-r*1.4,y)],'safira',alt=3,c=.8,base=1)
def bau(b): # depot: baú de madeira com cintas e fecho de ouro
 b.poligono([(1,7.4),(1,4.6),(3,2.4),(12,2.4),(14,4.6),(14,7.4)],'madeira',alt=4.4,c=2.4,base=1);b.chapa(1,8,14,6.4,'madeira',alt=3,c=1)
 for x in(3.4,11.6): b.traco([(x,2.8),(x,14)],.9,.9,'ouro',base=4,k=1)
 b.traco([(1,7.6),(14,7.6)],.8,.8,'ferro',base=4,k=1);b.chapa(6,6.4,3.4,4,'ouro',alt=7,c=.8);b.disco(7.5,8.4,.6,'ferro',base=9,k=.2)
def barraca(b): # a loja: toldo listrado, balcão de madeira e a moeda à mostra
 b.chapa(1,10.6,14,4.6,'madeira',alt=4,c=1);[b.chapa(x,5,2,6,'bronze',alt=3,c=.6) for x in(1.8,12)]
 for k in range(5): m='carmim' if k%2==0 else 'osso';x=.4+k*3;b.poligono([(1.8+k*2.5,.8),(4.2+k*2.5,.8),(x+3,5),(x+2.6,6.4),(x+1.5,7.2),(x+.4,6.4),(x,5)],m,alt=2.6,c=1.6,base=3 if m=='carmim' else 3.2)
 b.disco(7.5,11.2,2.7,'ouro',base=7,k=.7)
for n,f in (('bolsa',bolsa),('auto',auto),('estilo',alvo),('analise',analise),('mapa',mapa),('hunt',espadas),('chefes',caveira),('guilda',escudo),('ranking',taca),('gvg',bandeira),('lobby',porta),('online',gente),('interface',engrenagem),('som',som),('tela',tela),('bug',bug),('mov',botinha),('alvo',mira),('pvp',pvp),('casa',casa_),('ouro',moeda),('menu',menu),('fechar',fechar),('treino',treino),('livro',livro),('caderno',caderno),('chat',balao),('pata',pata),('poeira',poeira),('bau',bau),('barraca',barraca)): ic(n,f)
NOMES=[n for n,_ in I]
if __name__=='__main__': # icones-quests.py usa os desenhos daqui sem gravar nada
 S=Image.new('RGBA',(N*len(I),N))
 for k,(n,im) in enumerate(I): S.paste(im,(k*N,0))
 S.save(os.path.join(AQUI,'..','entrada','ferro-icones.webp'),lossless=True,quality=100,method=6)
 if len(sys.argv)>1:
  e=6;C=12;o=Image.new('RGB',(C*(N*e+10),-(-len(I)//C)*(N*e+10)),(46,42,54))
  for k,(n,im) in enumerate(I): q=im.resize((N*e,N*e),Image.NEAREST);o.paste(q,(k%C*(N*e+10)+5,k//C*(N*e+10)+5),q)
  o.save(sys.argv[1])
 print(len(I),NOMES)
