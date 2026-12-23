# Interface do Rupterya em ferro negro e ouro velho (pedido do dono em 23/12/2026: MU Online e Path of Exile, em pixel art).
# Uso: python3 arte/ui/ferro.py [pasta da prévia]  → grava arte/entrada/ferro-*.webp. Tudo desenhado aqui, em 1x; o jogo mostra em 2x.
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
SAI=os.path.join(AQUI,'..','entrada');PREV=sys.argv[1] if len(sys.argv)>1 else None;PECAS={}
def grava(nome,im):
 # Paleta própria, sem perda: menos de 256 cores por peça.
 PECAS[nome]=im;im.save(os.path.join(SAI,'ferro-'+nome+'.webp'),lossless=True,quality=100,method=6)
R=27 # raio do vidro dos globos
pena=lambda u:np.sin(np.pi*np.clip(u*.8+.2,0,1))**.8
def asa(b,cx,cy,E=1):
 # Seis lâminas de ferro com fio de ouro, abertas como a asa de um gárgula. A de cima fica na frente.
 L=[(-20,27,-44,30,-50,20),(-24,22,-50,20,-54,5),(-26,15,-52,8,-54,-11),(-27,7,-50,-5,-51,-26),(-27,-1,-45,-16,-43,-38),(-24,-9,-36,-24,-31,-43)]
 for i,(ax,ay,mx,my,ex,ey) in enumerate(L):
  c=b.curva((cx+ax*E,cy+ay),(cx+mx*E,cy+my),(cx+ex*E,cy+ey),n=22)
  b.traco(c,5.6,mat='ferro',base=.4+i*.7,k=.62,raio=pena);b.traco(c[3:],1,.35,'ouro',base=3.6+i*.7,k=.8)
def aro(b,cx,cy,joia='rubi'):
 b.anel(cx,cy,R-.4,R+7.4,'ferro',base=4,k=.95,modo='poe')
 b.anel(cx,cy,R+4.6,R+7.6,'ouro',base=6.2,k=1);b.anel(cx,cy,R-.4,R+1.7,'ouro',base=5.6,k=1)
 for a0 in range(0,360,15):
  a=np.radians(a0+7.5);b.disco(cx+np.cos(a)*(R+3.1),cy+np.sin(a)*(R+3.1),.9,'ouro',base=7.2,k=1)
 for a0,g in ((-90,1.25),(-35,.9),(35,.9),(90,1.25),(145,.9),(-145,.9)):
  a=np.radians(a0);px,py=np.cos(a),np.sin(a);tx,ty=-py,px;v=1 if a0 in(-90,-35,145) else -1
  p0=(cx+px*(R+8.6*g),cy+py*(R+8.6*g));p2=(cx+px*(R-4.2*g),cy+py*(R-4.2*g));p1=(cx+px*(R+3)+tx*2.2*v,cy+py*(R+3)+ty*2.2*v)
  b.traco(b.curva(p0,p1,p2),3.2*g,.5,'ouro',base=8,k=1)
  for s in(-1,1): b.traco(b.curva((cx+px*(R+6),cy+py*(R+6)),(cx+px*(R+8)+tx*s*4*g,cy+py*(R+8)+ty*s*4*g),(cx+px*(R+4.5)+tx*s*7*g,cy+py*(R+4.5)+ty*s*7*g)),1.6*g,.5,'ouro',base=7.4,k=1)
  b.disco(cx+px*(R+6),cy+py*(R+6),2.3*g,joia,base=10,k=.9,brilho=.08)
 return cx,cy
def fura_vidro(b,cx,cy): b.fura((np.hypot(b.X-cx,b.Y-cy)<=R-1)&(b.H<9))
def casa(b,x,y,L=36,mat='ouro'):
 b.chapa(x,y,L,L,mat,alt=5,c=1);b.chapa(x+1,y+1,L-2,L-2,'ferro',alt=4,c=0);b.fura((b.X>=x+2)&(b.X<x+L-2)&(b.Y>=y+2)&(b.Y<y+L-2))
def caveira(b,cx,cy,e=1,chifre='osso'):
 for s in(-1,1):
  b.traco(b.curva((cx+s*4*e,cy-3*e),(cx+s*13*e,cy-5*e),(cx+s*15*e,cy-13*e),n=12),2.6*e,.5,chifre,base=5,k=.9)
  b.traco(b.curva((cx+s*5*e,cy+3*e),(cx+s*12*e,cy+4*e),(cx+s*22*e,cy+1*e),n=12),2.4*e,.4,'ouro',base=5,k=.9)
  b.traco(b.curva((cx+s*5*e,cy+4*e),(cx+s*10*e,cy+7*e),(cx+s*17*e,cy+6*e),n=12),1.8*e,.4,'ouro',base=5,k=.9)
 b.disco(cx,cy-1,6.2*e,'osso',base=5,k=.8,ry=5.6*e);b.chapa(cx-3*e,cy+3*e,6*e+1,5*e,'osso',alt=8,c=1)
 for s in(-1,1): b.disco(cx+s*2.6*e,cy,1.7*e,'rubi',base=11,k=.4,brilho=.12)
# ── A doca: dois globos, canal da experiência, duas poções e cinco habilidades.
def doca():
 W,H=456,90;b=Relevo(W,H);cy=46;cxe,cxd=56,W-57;asa(b,cxe,cy,1);asa(b,cxd,cy,-1);x0,x1,y0=cxe-8,cxd+8,36
 b.chapa(x0,y0,x1-x0+1,H-y0+4,'ferro',alt=5,c=2,modo='poe');b.chapa(x0,y0+2,x1-x0+1,H-y0+4,'ouro',alt=5.4,c=0,modo='poe');b.chapa(x0,y0+3,x1-x0+1,H-y0+4,'pedra',alt=3.2,c=1,modo='poe')
 xi=(W-268)//2;b.chapa(xi-1,y0+4,270,9,'ouro',alt=5.2,c=1);b.fura((b.X>=xi)&(b.X<xi+268)&(b.Y>=y0+5)&(b.Y<y0+12))
 xs=[xi,xi+37]+[xi+83+i*37 for i in range(5)]
 for x in xs: casa(b,x,y0+15)
 cxm=xi+78;b.traco([(cxm,y0+17),(cxm,H-3)],2.2,2.2,'ouro',base=4,k=1);b.disco(cxm,y0+33,3.4,'rubi',base=6,k=.9)
 for x in (xi-9,xi+277):
  for y in (y0+7,y0+48): b.rebite(x,y)
 caveira(b,W//2-1,y0-3);aro(b,cxe,cy,'rubi');aro(b,cxd,cy,'safira');fura_vidro(b,cxe,cy);fura_vidro(b,cxd,cy)
 grava('doca',b.pinta(ruido=.12));return {'globos':[cxe,cxd,cy],'casas':xs,'yCasa':y0+15,'xp':[xi,y0+5,268,7]}
MEDIDAS=doca()
for n,j in (('vida','rubi'),('mana','safira')):
 b=Relevo(76,76);aro(b,38,38,j);fura_vidro(b,38,38);grava('aro-'+n,b.pinta(ruido=.12))
# ── Janelas: ferro grosso, filete de ouro, cantos de filigrana com joia. 9 fatias de 22 px.
def janela(joia='rubi'):
 S,E=22,16;W=S*2+E;b=Relevo(W,W)
 b.chapa(0,0,W,W,'ferro',alt=5,c=2);b.chapa(2,2,W-4,W-4,'ferro',alt=4,c=0,modo='poe')
 b.chapa(5,5,W-10,W-10,'ouro',alt=5.6,c=1,modo='poe');b.chapa(7,7,W-14,W-14,'ferro',alt=2.4,c=0,modo='poe')
 b.fura((b.X>=9)&(b.X<W-9)&(b.Y>=9)&(b.Y<W-9))
 for fx in(0,1):
  for fy in(0,1):
   m=lambda x,y:((W-1-x) if fx else x,(W-1-y) if fy else y)
   b.traco([m(x,y) for x,y in b.curva((3,20),(2,3),(20,3),n=16)],2.7,1.1,'ouro',base=6,k=1)
   b.traco([m(x,y) for x,y in b.curva((6,18),(13,18),(13,12),(9,12),n=14)],1.5,.8,'ouro',base=6,k=1)
   b.traco([m(x,y) for x,y in b.curva((18,6),(18,13),(12,13),(12,9),n=14)],1.5,.8,'ouro',base=6,k=1)
   b.disco(*m(6,6),4.6,'ouro',base=7,k=.8);b.disco(*m(6,6),2.7,joia,base=10,k=.9,brilho=.06)
 return b.pinta(ruido=.1)
grava('janela',janela())
def janela_fina():
 S,E=10,12;W=S*2+E;b=Relevo(W,W);b.chapa(0,0,W,W,'ferro',alt=4,c=1);b.chapa(2,2,W-4,W-4,'ouro',alt=5,c=1,modo='poe');b.chapa(4,4,W-8,W-8,'ferro',alt=2,c=0,modo='poe');b.fura((b.X>=5)&(b.X<W-5)&(b.Y>=5)&(b.Y<W-5))
 for fx in(0,1):
  for fy in(0,1):
   m=lambda x,y:((W-1-x) if fx else x,(W-1-y) if fy else y)
   b.traco([m(x,y) for x,y in b.curva((2,9),(2,2),(9,2),n=10)],1.9,.8,'ouro',base=5,k=1);b.disco(*m(3,3),2.2,'ouro',base=7,k=.8)
 return b.pinta(ruido=.1)
grava('fina',janela_fina())
# ── Fundo: couro escuro com losangos costurados e cravos de bronze. Emenda nos quatro lados (48×32, para caber em 96×64).
def couro():
 W,H=48,32;R=np.random.RandomState(5);Y,X=np.mgrid[0:H,0:W];P=RAMPA['couro']*.8;o=np.zeros((H,W,4),np.uint8);o[...,3]=255
 u=(X*2/3+Y)%16;v=(X*2/3-Y)%16;n=R.rand(H,W);t=1.5+(n>.86)*.6-(n<.12)*.5;t=np.where((u<1)|(v<1),.3,t);t=np.where(((u>=1)&(u<2))|((v>=1)&(v<2)),2.5,t);o[...,:3]=P[np.clip(np.round(t),0,7).astype(int)]
 B=RAMPA['bronze'];
 for cx,cy in((0,0),(24,0),(12,8),(36,8),(0,16),(24,16),(12,24),(36,24)):
  if (cx+cy)%48==0 or (cx+cy)%48==36:
   for dx,dy,k in((0,0,3),(1,0,2),(0,1,2),(1,1,1)): o[(cy+dy)%H,(cx+dx)%W,:3]=B[k]*.72
 return Image.fromarray(o)
grava('couro',couro())
# Chapa de ferro escovada, para faixas de título e a barra do topo.
def chapa():
 W,H=48,32;R=np.random.RandomState(9);P=RAMPA['ferro'];t=np.full((H,W),2.0)
 for _ in range(120): y,x,l=R.randint(H),R.randint(W),R.randint(4,16);t[y,[(x+i)%W for i in range(l)]]+=R.choice([-.8,.8])
 o=np.zeros((H,W,4),np.uint8);o[...,3]=255;o[...,:3]=P[np.clip(np.round(t),1,3).astype(int)];return Image.fromarray(o)
grava('chapa',chapa())
def faixa():
 # Cabeçalho fino: chapa com fio de ouro em cima e embaixo.
 c=np.array(chapa())[:16].copy();O=RAMPA['ouro'];c[0,:,:3]=RAMPA['ferro'][4];c[12,:,:3]=O[2];c[13,:,:3]=O[4];c[14,:,:3]=O[1];c[15,:,:3]=(6,6,10);c[13,::6,:3]=O[5];return Image.fromarray(c)
grava('faixa',faixa())
def linha():
 # Linha de lista: plaqueta escura com fio de bronze.
 W=20;b=Relevo(W,W);o=np.array(Image.new('RGBA',(W,W),(24,24,33,255)));d=np.minimum(np.minimum(b.X,W-1-b.X),np.minimum(b.Y,W-1-b.Y));B=RAMPA['bronze'];o[d==0]=(6,6,10,255);o[d==1]=(*B[2].astype(int),255);o[(d==1)&((b.Y==1)|(b.X==1))]=(*B[3].astype(int),255);o[d==2]=(13,13,19,255);o[(d==3)&(b.Y==3)]=(38,39,52,255)
 for x in(1,W-2):
  for y in(1,W-2): o[y,x]=(*RAMPA['ouro'][5].astype(int),255)
 return Image.fromarray(o)
grava('linha',linha())
# ── Placa de título: ferro escovado entre dois fios de ouro.
def placa():
 S,W,H=14,44,28;b=Relevo(W,H);b.chapa(0,0,W,H,'ferro',alt=4,c=1);b.chapa(0,2,W,H-4,'ouro',alt=5,c=0,modo='poe');b.chapa(0,3,W,H-6,'ferro',alt=2.6,c=1,modo='poe')
 b.chapa(3,5,W-6,H-10,'ferro',alt=3.4,c=1,modo='poe')
 for x in(0,W-1):
  s=1 if x==0 else -1
  b.traco(b.curva((x,3),(x+s*9,6),(x+s*9,H/2-.5),n=10),1.7,1,'ouro',base=5,k=1);b.traco(b.curva((x,H-4),(x+s*9,H-7),(x+s*9,H/2-.5),n=10),1.7,1,'ouro',base=5,k=1);b.disco(x+s*4,H/2-.5,2.4,'rubi',base=6,k=.9)
 return b.pinta(ruido=.2)
grava('placa',placa())
# ── Botões: chapa em relevo com aro. Normal (ferro), ouro (ação principal), rubro (fechar, perigo), verde (vender) e apagado.
def tecla(mat,aro_,alt=4.6,fundo=None):
 W,H=28,22;b=Relevo(W,H);b.chapa(0,0,W,H,'ferro',alt=2.6,c=1,corte=3);b.chapa(1,1,W-2,H-2,aro_,alt=5,c=1,corte=3,modo='poe');b.chapa(3,3,W-6,H-6,mat,alt=alt,c=2,corte=1,modo='poe')
 for x in(3,W-4):
  for y in(3,H-4): b.disco(x,y,1.5,aro_,base=5,k=1)
 return b.pinta(ruido=0) # sem risco: o meio estica
for n,m,a in (('ferro','ferro','bronze'),('ouro','ouro','ouro'),('rubro','carmim','ouro'),('verde','verde','ouro'),('ativa','bronze','ouro'),('violeta','violeta','ouro'),('apagado','pedra','ferro')): grava('tecla-'+n,tecla(m,a))
# Plaqueta: o mesmo botão para alturas pequenas (até uns 34 px na tela): contorno, um fio de metal e chapa com luz em cima.
def plaqueta(mat,aro_):
 W,H=16,14;P,A=RAMPA[mat],RAMPA[aro_];o=np.zeros((H,W,4),np.uint8);k={'ferro':(2,3,4,1),'ouro':(3,4,6,2),'bronze':(3,4,5,2),'carmim':(3,4,5,2),'verde':(2,3,5,1),'violeta':(2,3,5,1),'pedra':(2,2,3,1)}[mat]
 for y in range(H):
  for x in range(W):
   d=min(x,y,W-1-x,H-1-y);c=min(x,W-1-x)+min(y,H-1-y)
   if c<1: continue
   if d==0 or c<2: v=(6,6,10)
   elif d==1: v=A[5] if y==1 else A[2] if y==H-2 else A[4]
   elif y==2: v=P[k[2]]
   elif y>=H-3: v=P[k[3]]
   else: v=P[k[1]] if y<6 else P[k[0]]
   o[y,x]=(*[int(q) for q in v],255)
 return Image.fromarray(o)
for n,m,a in (('ferro','ferro','bronze'),('ouro','ouro','ouro'),('rubro','carmim','ouro'),('verde','verde','ouro'),('ativa','bronze','ouro'),('violeta','violeta','ouro'),('apagado','pedra','ferro')): grava('plaqueta-'+n,plaqueta(m,a))
# ── Casa de item, rebaixo de lista e etiqueta de tecla.
def encaixe(mat='bronze',L=26):
 b=Relevo(L,L);b.chapa(0,0,L,L,'ferro',alt=4,c=1);b.chapa(1,1,L-2,L-2,mat,alt=4.6,c=0,modo='poe');b.chapa(2,2,L-4,L-4,'ferro',alt=3,c=0,modo='poe')
 o=b.pinta(ruido=.12);q=np.array(o);d=np.minimum(np.minimum(b.X-3,L-4-b.X),np.minimum(b.Y-3,L-4-b.Y));q[d>=0]=(16,13,19,255);q[(d>=0)&((b.X<5)|(b.Y<5))]=(7,6,10,255);q[(d>=0)&((b.X>L-6)|(b.Y>L-6))&(b.X>=5)&(b.Y>=5)]=(30,25,33,255);return Image.fromarray(q)
grava('casa',encaixe());grava('casa-ouro',encaixe('ouro'))
def rebaixo():
 W=20;b=Relevo(W,W);b.chapa(0,0,W,W,'ferro',alt=3,c=0);o=b.pinta(ruido=.1,contorno=False);q=np.array(o);d=np.minimum(np.minimum(b.X-1,W-2-b.X),np.minimum(b.Y-1,W-2-b.Y));q[d>=0]=(13,11,16,235);q[(d==0)&((b.X==1)|(b.Y==1))]=(3,3,6,255);q[(d==0)&((b.X==W-2)|(b.Y==W-2))]=(70,58,48,255);q[d<0]=(9,8,12,255);return Image.fromarray(q)
grava('rebaixo',rebaixo())
b=Relevo(20,13);b.chapa(1,1,18,11,'ouro',alt=3,c=1,corte=2);b.chapa(2,2,16,9,'ferro',alt=2.2,c=0,corte=1,modo='poe');grava('etiqueta',b.pinta(ruido=.05))
# ── Retrato: aro com quatro garras.
def retrato():
 b=Relevo(44,44);b.anel(21.5,21.5,14.6,20,'ferro',base=4,k=.9,modo='poe');b.anel(21.5,21.5,17.8,20.4,'ouro',base=6,k=1);b.anel(21.5,21.5,14.4,16,'ouro',base=5.4,k=1)
 for a0 in(45,135,225,315):
  a=np.radians(a0);px,py=np.cos(a),np.sin(a);b.traco([(21.5+px*22,21.5+py*22),(21.5+px*14,21.5+py*14)],2.6,.6,'ouro',base=7,k=1);b.disco(21.5+px*18.4,21.5+py*18.4,1.7,'rubi',base=9.5,k=.9)
 b.fura_disco(21.5,21.5,13.8);return b.pinta(ruido=.12)
grava('retrato',retrato())
# ── Barra do chefe: fina no meio, para não tapar o rosto dele; caveiras de chifres nas pontas. O nome vai dentro da barra.
def chefe():
 W,H=120,32;b=Relevo(W,H);y=7;b.chapa(16,y-3,W-32,16,'ferro',alt=5,c=1);b.chapa(16,y-1,W-32,12,'ouro',alt=5.6,c=1,modo='poe');b.chapa(16,y,W-32,10,'ferro',alt=3,c=0,modo='poe');b.fura((b.X>=30)&(b.X<W-30)&(b.Y>=y+1)&(b.Y<y+9))
 for s,x in((1,18),(-1,W-19)):
  b.traco(b.curva((x+s*2,y+5),(x+s*20,y-6),(x+s*30,y-2),n=12),2.2,.4,'ouro',base=6,k=1);b.traco(b.curva((x+s*2,y+5),(x+s*20,y+16),(x+s*30,y+12),n=12),2.2,.4,'ouro',base=6,k=1)
  caveira(b,x,y+9,1.15)
 return b.pinta(ruido=.12)
grava('chefe',chefe())
if PREV:
 os.makedirs(PREV,exist_ok=True);n=list(PECAS);W=1500;x=y=h=0;o=Image.new('RGBA',(W,1500),(52,46,58,255))
 for k in n:
  im=PECAS[k];e=3 if im.width<470 else 2;q=im.resize((im.width*e,im.height*e),Image.NEAREST)
  if x+q.width>W: x=0;y+=h+10;h=0
  o.alpha_composite(q,(x,y));x+=q.width+12;h=max(h,q.height)
 o.crop((0,0,W,y+h)).save(os.path.join(PREV,'ferro.png'))
import json;json.dump(MEDIDAS,open(os.path.join(AQUI,'ferro.json'),'w'));print(MEDIDAS,{k:v.size for k,v in PECAS.items()})
