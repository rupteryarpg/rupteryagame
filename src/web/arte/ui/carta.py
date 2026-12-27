# Carta do herói e medalhas do ranking, no mesmo ferro negro e ouro velho das janelas (ferro.py, relevo.py). Quem desenha a carta é carta.js.
# Uso: python3 arte/ui/carta.py [prévia.png]  → grava arte/carta/moldura.webp e arte/entrada/ranking-medalhas.webp. Tudo em 1x: a carta sai em 4x (1080 × 1344).
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
SAI=os.path.join(AQUI,'..','carta');os.makedirs(SAI,exist_ok=True)
W,H=270,336           # a carta inteira, em pixels de arte
X0,Y0,X1,Y1=11,47,259,268 # a janela da cena
CASAS=[(12,48+i*44) for i in range(5)]+[(216,48+i*44) for i in range(5)] # 42 × 42, a mesma casa da mochila
def moldura():
 b=Relevo(W,H);m=lambda fx,fy:(lambda x,y:((W-1-x) if fx else x,(H-1-y) if fy else y))
 # O corpo: ferro grosso com fio de ouro, como a janela do jogo.
 b.chapa(0,0,W,H,'ferro',alt=5,c=2,corte=3);b.chapa(2,2,W-4,H-4,'ferro',alt=4,c=0,corte=3,modo='poe')
 b.chapa(5,5,W-10,H-10,'ouro',alt=5.6,c=1,corte=2,modo='poe');b.chapa(7,7,W-14,H-14,'ferro',alt=2.4,c=0,modo='poe')
 # Cabeçalho: placa do nome entre dois fios, com as pontas em garra. Pé: chapa escovada.
 b.chapa(8,8,W-16,37,'ferro',alt=2.6,c=1,modo='poe');b.chapa(8,43,W-16,4,'ouro',alt=5,c=1,modo='poe')
 b.chapa(8,268,W-16,4,'ouro',alt=5,c=1,modo='poe');b.chapa(8,272,W-16,H-280,'ferro',alt=2.6,c=1,modo='poe')
 # Só o meio é aberto: atrás das duas colunas de peças fica ferro liso, para a cena não aparecer em tiras entre uma casa e outra.
 b.chapa(X0,Y0,45,Y1-Y0,'ferro',alt=1.2,c=0,modo='poe');b.chapa(X1-45,Y0,45,Y1-Y0,'ferro',alt=1.2,c=0,modo='poe')
 b.fura((b.X>=56)&(b.X<214)&(b.Y>=Y0)&(b.Y<Y1))
 for x in(55,214): b.traco([(x,Y0),(x,Y1)],1.3,1.3,'ouro',base=2.4,k=1)
 for k in range(5):
  for x in(55,214): b.disco(x,69+k*44,2.4,'ouro',base=4,k=1);b.disco(x,69+k*44,1.1,'rubi',base=7,k=.8,brilho=.08)
 # Filigrana nos quatro cantos, com rubi.
 for fx in(0,1):
  for fy in(0,1):
   q=m(fx,fy)
   if fy:
    b.traco([q(x,y) for x,y in b.curva((3,26),(2,3),(26,3),n=18)],2.9,1.1,'ouro',base=6,k=1)
    b.traco([q(x,y) for x,y in b.curva((6,22),(15,22),(15,13),(10,13),n=14)],1.6,.8,'ouro',base=6,k=1)
    b.traco([q(x,y) for x,y in b.curva((22,6),(22,15),(13,15),(13,10),n=14)],1.6,.8,'ouro',base=6,k=1)
   b.disco(*q(6,6),4.8,'ouro',base=7,k=.8);b.disco(*q(6,6),2.8,'rubi',base=10,k=.9,brilho=.06)
 # Dois medalhões: nível à esquerda, a marca da classe à direita.
 for cx in(27.5,W-28.5):
  s=1 if cx<W/2 else -1
  for v in(-1,1): b.traco(b.curva((cx+s*16,26+v*3),(cx+s*25,26+v*9),(cx+s*38,26+v*13),n=12),2.1,.4,'ouro',base=6,k=1)
  b.anel(cx,26.5,15,20.5,'ferro',base=6,k=.9,modo='poe');b.anel(cx,26.5,18.2,20.8,'ouro',base=8,k=1);b.anel(cx,26.5,14.6,16.4,'ouro',base=7.4,k=1)
  for a0 in(0,90,180,270):
   a=np.radians(a0);b.disco(cx+np.cos(a)*19,26.5+np.sin(a)*19,2.6,'ouro',base=9,k=1);b.disco(cx+np.cos(a)*19,26.5+np.sin(a)*19,1.4,'rubi',base=12,k=.8,brilho=.06)
 # Placa do Poder, que nasce dos chifres e entra na cena.
 px,pw,py,ph=61,148,256,32
 for s,x in((1,px+4),(-1,px+pw-5)):
  b.traco(b.curva((x,py+8),(x-s*16,py+2),(x-s*13,py-11),n=14),3.2,.5,'osso',base=5,k=.9)
  b.traco(b.curva((x,py+20),(x-s*14,py+22),(x-s*24,py+29),n=12),2.2,.4,'ouro',base=5,k=1)
 b.chapa(px,py,pw,ph,'ferro',alt=7,c=2,corte=4);b.chapa(px+2,py+2,pw-4,ph-4,'ouro',alt=8,c=1,corte=3,modo='poe');b.chapa(px+4,py+4,pw-8,ph-8,'ferro',alt=4.4,c=1,corte=2,modo='poe')
 for x in(px+4,px+pw-5): b.disco(x,py+ph/2-.5,3.8,'ouro',base=9,k=1);b.disco(x,py+ph/2-.5,2.2,'rubi',base=12,k=.9,brilho=.08)
 im=b.pinta(ruido=.12);o=np.array(im)
 # Vidro dos medalhões e o rebaixo escuro da placa do nome, do Poder e do pé.
 P=RAMPA['ferro']
 for cx in(27.5,W-28.5):
  d=np.hypot(b.X-cx,b.Y-26.5);o[d<=14.4]=(16,14,22,255);o[(d<=14.4)&(d>13)&(b.Y<26)]=(6,5,10,255)
 def rebaixa(x,y,w,h):
  ok=(b.X>=x)&(b.X<x+w)&(b.Y>=y)&(b.Y<y+h);o[ok,:3]=(o[ok,:3]*.42+np.array((12,10,17))*.58).astype(np.uint8);o[ok&((b.Y==y)|(b.X==x)),:3]=(5,4,8);o[ok&((b.Y==y+h-1)|(b.X==x+w-1)),:3]=P[4].astype(np.uint8)
 rebaixa(68,11,W-136,31);rebaixa(px+10,py+7,pw-20,ph-14)
 for x in(16,137): rebaixa(x,292,117,18)
 # Casas vazias: ferro escuro por trás de cada peça.
 for x,y in CASAS:
  k=Relevo(42,42);k.chapa(0,0,42,42,'ferro',alt=4,c=1);k.chapa(1,1,40,40,'bronze',alt=4.6,c=0,modo='poe');k.chapa(2,2,38,38,'ferro',alt=3,c=0,modo='poe');q=np.array(k.pinta(ruido=.12));d=np.minimum(np.minimum(k.X-3,38-k.X),np.minimum(k.Y-3,38-k.Y))
  q[d>=0]=(17,14,21,255);q[(d>=0)&((k.X<5)|(k.Y<5))]=(7,6,10,255);q[(d>=0)&((k.X>36)|(k.Y>36))&(k.X>=5)&(k.Y>=5)]=(31,26,35,255);o[y:y+42,x:x+42]=q
 return Image.fromarray(o)
# Medalhas dos três primeiros: três desenhos, não um só em três cores. 1º coroa, 2º louros com estrela, 3º escudo com espadas. 24 × 20 cada.
def medalhas():
 F=Image.new('RGBA',(72,20))
 b=Relevo(24,20)
 b.poligono([(2,5),(6.6,10),(11.5,1.4),(16.4,10),(21,5),(19,15),(4,15)],'ouro',alt=3.6,c=1.8,base=1);b.chapa(3,13,17,5,'ouro',alt=6,c=1,corte=1);b.traco([(4.4,15.4),(18.6,15.4)],.5,.5,'bronze',base=6.4,k=.4)
 for x,y,r in((2.4,4.4,1.7),(11.5,1.9,1.9),(20.6,4.4,1.7)): b.disco(x,y,r,'ouro',base=5,k=1)
 b.disco(11.5,10.6,2.3,'rubi',base=6,k=.9,brilho=.08)
 for x in(7,16): b.disco(x,15.4,1.3,'safira',base=7,k=.8,brilho=.08)
 F.paste(b.pinta(ruido=.03,forca=.85),(0,0))
 b=Relevo(24,20)
 for s in(-1,1):
  C=b.curva((11.5,18),(11.5+s*11,16),(11.5+s*8.6,1.6),n=16);b.traco(C,.9,.6,'aco',base=2,k=1)
  for i in range(2,16,2):
   x,y=C[i];a=np.arctan2(C[min(16,i+1)][1]-C[i-1][1],C[min(16,i+1)][0]-C[i-1][0])
   for v in(-1,1): b.traco([(x,y),(x+np.cos(a+v*.9)*3.8,y+np.sin(a+v*.9)*3.8)],1.5,.5,'aco',base=3,k=1)
 E=[(11.5+np.cos(np.radians(-90+i*36))*(5.6 if i%2==0 else 2.4),8.6+np.sin(np.radians(-90+i*36))*(5.6 if i%2==0 else 2.4)) for i in range(10)];b.poligono(E,'aco',alt=3,c=2,base=4);b.B=b.B+np.where(b.M>=0,.16,0)
 F.paste(b.pinta(ruido=.02,forca=.85),(24,0))
 b=Relevo(24,20)
 for s in(-1,1): b.traco([(11.5-s*9.6,1.6),(11.5+s*8.4,17)],1.2,1.2,'aco',base=2,k=1);b.traco([(11.5+s*8.6,13.4),(11.5+s*4.8,17.2)],1,1,'bronze',base=4,k=1);b.disco(11.5+s*9.6,18,1.3,'bronze',base=4,k=1)
 Q=lambda k:[(11.5-6.4*k,9-5.6*k),(11.5,9-7*k),(11.5+6.4*k,9-5.6*k),(11.5+5.6*k,9+3*k),(11.5,9+8.4*k),(11.5-5.6*k,9+3*k)]
 b.poligono(Q(1),'bronze',alt=4,c=1.6,base=4);b.poligono(Q(.66),'carmim',alt=2,c=1.4,base=5,modo='poe');b.disco(11.5,8.6,1.8,'bronze',base=8,k=1)
 F.paste(b.pinta(ruido=.03,forca=.85),(48,0));return F
M=moldura();M.save(os.path.join(SAI,'moldura.webp'),lossless=True,quality=100,method=6);D=medalhas();D.save(os.path.join(AQUI,'..','entrada','ranking-medalhas.webp'),lossless=True,quality=100,method=6)
if len(sys.argv)>1:
 o=Image.new('RGBA',(W*4+72*8+30,H*4),(52,60,78,255));o.alpha_composite(M.resize((W*4,H*4),0),(0,0));o.alpha_composite(D.resize((72*8,160),0),(W*4+20,20));o.save(sys.argv[1])
