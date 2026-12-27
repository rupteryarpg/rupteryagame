# Caderno de Caça: folha de pergaminho, capa e lombada de couro, selos de cera dos quatro graus. Tudo desenhado aqui, em 1x; o jogo mostra em 2x.
# Uso: python3 arte/ui/caderno.py [pasta da prévia]  → grava arte/entrada/caderno-*.webp
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
SAI=os.path.join(AQUI,'..','entrada');PREV=sys.argv[1] if len(sys.argv)>1 else None;PECAS={}
def grava(nome,im): PECAS[nome]=im;im.save(os.path.join(SAI,'caderno-'+nome+'.webp'),lossless=True,quality=100,method=6)
# Ruído liso que fecha em si mesmo (período w × h), somando ondas de fase sorteada.
def onda(w,h,R,oitavas):
 Y,X=np.mgrid[0:h,0:w];o=np.zeros((h,w))
 for f,p in oitavas:
  for _ in range(5):
   a,b=R.randint(-f,f+1),R.randint(-f,f+1)
   if a or b: o+=p*np.sin(2*np.pi*(a*X/w+b*Y/h)+R.rand()*6.283)
 return o/np.abs(o).max()
PAPEL=np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in '5a3a1e 7d5730 a37a48 bb9660 ccaa74 d8ba86 e2c896 ebd5a8'.split()],np.uint8)
def cor(v): return PAPEL[np.clip(v,0,7).astype(int)]
# ── Folha em 9 fatias (canto de 16, meio de 64). Miolo com manchas e fibras; borda comida, escura, e as folhas de baixo aparecendo à direita e embaixo.
def folha(nome,semente,ouro=False):
 C,M=16,64;S=2*C+M;R=np.random.RandomState(semente);mancha=onda(M,M,R,[(1,1),(2,.8),(4,.5)]);fibra=onda(M,M,R,[(9,1),(15,.8)])
 idx=lambda n:(np.arange(S)-C)%M
 q=np.ix_(idx(S),idx(S));v=5.75+mancha[q]*.95+fibra[q]*.42+(R.rand(M,M)[q]-.5)*.5
 # Quanto a borda foi comida, em cada lado: 0 a 2 px, repetindo a cada 64.
 come=[np.clip(np.round(1+1.3*onda(M,1,R,[(3,1),(7,.8)])[0]),0,2)[idx(S)] for _ in range(4)]
 Y,X=np.mgrid[0:S,0:S];fim=S-1-3 # três fios de folha embaixo e à direita
 d=np.minimum(np.minimum(X-come[0][Y],fim-X-come[1][Y]),np.minimum(Y-come[2][X],fim-Y-come[3][X]));canto=np.minimum(np.minimum(X+Y,(fim-X)+Y),np.minimum(X+(fim-Y),(fim-X)+(fim-Y)));d=np.minimum(d,canto-3)
 v=v-np.clip(5.5-d,0,5.5)*.42-(d<1)*1.6;v[(d>=1)&(d<2)&((X-come[0][Y]<3)|(Y-come[2][X]<3))]+=1.5 # fio de luz em cima e à esquerda
 o=np.zeros((S,S,4),np.uint8);dentro=d>=0
 for k,c in ((3,2),(2,4),(1,2)): # folhas de baixo
  f=(X>=k+3)&(Y>=k+3)&(X<=fim+k)&(Y<=fim+k)&((fim+k-X)+(fim+k-Y)>2)&(X+(fim+k-Y)>k+5)&(Y+(fim+k-X)>k+5);o[f,:3]=PAPEL[c];o[f,3]=255
 o[dentro,:3]=cor(np.floor(v))[dentro];o[dentro,3]=255
 if ouro: # página dominada: cercadura de ouro com cantoneira
  P=RAMPA['ouro'].astype(np.uint8);reto=np.minimum(np.minimum(X,fim-X),np.minimum(Y,fim-Y));L=lambda a,b:(reto>=a)&(reto<b)
  o[L(4,5),:3]=P[2];o[L(5,6),:3]=P[5];o[L(6,7),:3]=P[3]
  for cx in(6,fim-6):
   for cy in(6,fim-6):
    a=abs(X-cx)+abs(Y-cy)
    o[a<=4,:3]=P[1];o[a<=3,:3]=P[4];o[a<=2,:3]=P[6];o[(a<=2)&((X>cx)|(Y>cy)),:3]=P[3];o[a<=1,:3]=RAMPA['rubi'][4].astype(np.uint8)
 return Image.fromarray(o)
grava('folha',folha('folha',7));grava('ouro',folha('ouro',11,True))
# ── Capa: couro com grão, costura e cantoneiras de latão, em 9 fatias (canto de 20, meio de 40).
def capa():
 C,M=20,40;S=2*C+M;R=np.random.RandomState(5);g=onda(M,M,R,[(3,1),(6,.9),(11,.9)]);i=(np.arange(S)-C)%M
 b=Relevo(S,S);b.chapa(0,0,S,S,'carmim',alt=4,c=3);b.chapa(5,5,S-10,S-10,'carmim',alt=2.6,c=1,modo='poe');b.H+=g[np.ix_(i,i)]*.55;b.B-=.16
 for k in range(S):
  if (k-C)%8 in(0,1,2,3):
   for p in((k,3),(k,S-4),(3,k),(S-4,k)):
    if C-6<=k<=S-C+5: b._poe((b.X==p[0])&(b.Y==p[1]),np.full((S,S),5.6),'osso','poe',-.18)
 for fx in(0,1):
  for fy in(0,1):
   m=lambda x,y:((S-1-x) if fx else x,(S-1-y) if fy else y);b.poligono([m(0,0),m(15,0),m(13,4),m(4,13),m(0,15)],'ouro',alt=3.4,c=1.6,base=4);b.traco([m(3,3),m(8,3)],.8,.8,'bronze',base=6.4,k=.6);b.traco([m(3,3),m(3,8)],.8,.8,'bronze',base=6.4,k=.6);b.disco(*m(5.4,5.4),1.7,'rubi',base=7,k=.8)
 return b.pinta(ruido=.12,contorno=False)
grava('capa',capa())
# ── Lombada: o vinco entre as duas páginas, com a sombra e a costura. Repete de cima para baixo.
def lombada():
 W,H=20,32;o=np.zeros((H,W,4),np.uint8);P=RAMPA['carmim'].astype(np.uint8);O=RAMPA['osso'].astype(np.uint8)
 for x in range(W):
  t=abs(x-(W-1)/2)/(W/2);o[:,x,:3]=P[1 if t<.12 else 2 if t<.5 else 3 if t<.8 else 1];o[:,x,3]=255
 for y in range(H):
  if y%16 in range(3,9):
   k=(y%16)-3;o[y,6+k//2:9+k//2,:3]=O[4 if k%2 else 5];o[y,11+k//2:14+k//2,:3]=O[4 if k%2 else 5]
  if y%16 in(2,9): o[y,5:15,:3]=P[0]
 return Image.fromarray(o)
grava('lombada',lombada())
# ── Selos de cera. 24 × 24: vazio (só o risco a tinta), I, II, III e Dominado. E os mesmos em 12 × 12, para as cartas.
NUM={1:[(0,-3.4,0,3.4)],2:[(-1.7,-3.4,-1.7,3.4),(1.7,-3.4,1.7,3.4)],3:[(-3,-3.4,-3,3.4),(0,-3.4,0,3.4),(3,-3.4,3,3.4)]}
def selo(g):
 N=24;c=11.5
 if not g:
  o=np.zeros((N,N,4),np.uint8);Y,X=np.mgrid[0:N,0:N];d=np.hypot(X-c,Y-c);a=np.degrees(np.arctan2(Y-c,X-c))%30;f=(abs(d-9.2)<.62)&(a<21);o[f,:3]=PAPEL[1];o[f,3]=230;return Image.fromarray(o)
 b=Relevo(N,N);R=np.random.RandomState(g*3);m={1:'verde',2:'safira',3:'carmim',4:'ouro'}[g]
 # A cera escorre: gomos de tamanhos diferentes em volta.
 for k in range(11):
  a=k*2*np.pi/11+R.rand()*.3;r=8+R.rand()*1.1;b.disco(c+np.cos(a)*r,c+np.sin(a)*r,2.5+R.rand()*.8,m,base=.4,k=.8)
 b.disco(c,c,9.6,m,base=1.6,k=.12);b.anel(c,c,6.8,8.4,m,base=2.6,k=1);b.disco(c,c,6.8,m,base=1.2,k=.05,modo='poe')
 if g<4:
  for x0,y0,x1,y1 in NUM[g]: b.traco([(c+x0,c+y0),(c+x1,c+y1)],.95,.95,'osso' if g!=2 else 'osso',base=2.6,k=1.1)
  L=NUM[g];w=max(abs(q[0]) for q in L)+1.7
  for s in(-1,1): b.traco([(c-w,c+s*4),(c+w,c+s*4)],.8,.8,'osso',base=2.6,k=1)
 else: b.disco(c,c,6.2,'bronze',base=.6,k=.05,modo='poe',brilho=-.3)
 b.B=b.B+np.where(b.M>=0,.08,0);im=b.pinta(ruido=.04,amb=.3,forca=.85)
 if g<4: return im
 # Dominado: a caveira chifruda, ponto a ponto (o = osso claro, s = osso na sombra, x = olho, d = dente, c = chifre).
 D=["c..........c","cc........cc","cc..oooo..cc",".ccoooooocc.","..oooooooo..","..oxxooxxs..","..oxxooxxs..","..oooxxoos..","...osoosos..","....odod....","....sdsd...."]
 K={'o':RAMPA['osso'][7],'s':RAMPA['osso'][5],'x':RAMPA['carmim'][1],'d':RAMPA['osso'][3],'c':RAMPA['osso'][6]};o=np.array(im)
 for y,l in enumerate(D):
  for x,k in enumerate(l):
   if k!='.':
    o[6+y,6+x,:3]=K[k];o[6+y,6+x,3]=255
 o[11:13,8,:3]=RAMPA['rubi'][3];o[11:13,14,:3]=RAMPA['rubi'][3]
 return Image.fromarray(o)
S=Image.new('RGBA',(24*5,24))
for g in range(5): S.paste(selo(g),(24*g,0))
grava('selos',S)
def selinho(g):
 N=12;c=5.5
 if not g:
  o=np.zeros((N,N,4),np.uint8);Y,X=np.mgrid[0:N,0:N];d=np.hypot(X-c,Y-c);f=(abs(d-4.4)<.55)&((X+Y)%3!=0);o[f,:3]=PAPEL[1];o[f,3]=220;return Image.fromarray(o)
 b=Relevo(N,N);m={1:'verde',2:'safira',3:'carmim',4:'ouro'}[g];b.disco(c,c,5.2,m,base=1,k=.35)
 for k in range(6): a=k*np.pi/3+.4;b.disco(c+np.cos(a)*4.4,c+np.sin(a)*4.4,1.4,m,base=.6,k=.7)
 im=b.pinta(ruido=.02,amb=.3,forca=.8);o=np.array(im);P=RAMPA['osso'].astype(np.uint8)
 if g<4:
  for x in {1:[5],2:[4,6],3:[3,5,7]}[g]: o[3:9,x,:3]=P[7];o[3:9,x+1 if g==1 else x,:3]=P[7];o[8,x,:3]=P[5]
 else:
  for y,xs in {3:(3,4,5,6,7,8),4:(3,4,5,6,7,8),5:(3,5,6,8),6:(3,4,5,6,7,8),7:(4,5,6,7),8:(4,7)}.items():
   for x in xs: o[y,x,:3]=P[7 if y<6 else 5]
  for x in(4,7): o[5,x,:3]=RAMPA['rubi'][2]
  for x,y in((2,2),(9,2),(2,3),(9,3)): o[y,x,:3]=P[6];o[y,x,3]=255
 return Image.fromarray(o)
S=Image.new('RGBA',(12*5,12))
for g in range(5): S.paste(selinho(g),(12*g,0))
grava('selinhos',S)
if PREV:
 os.makedirs(PREV,exist_ok=True)
 for n,im in PECAS.items(): amplia(im,6).save(os.path.join(PREV,n+'.png'))
print({n:(im.size,os.path.getsize(os.path.join(SAI,'caderno-'+n+'.webp'))) for n,im in PECAS.items()})
