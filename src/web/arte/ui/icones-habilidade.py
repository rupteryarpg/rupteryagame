# Ícones das habilidades, 32×32: fundo de raios ou chuva de cor viva, desenho grande com contorno escuro e fio de luz em volta.
# O padrão vem das quatro folhas que o dono mandou em 23/12/2026 (só estudo: nenhuma imagem delas entra aqui nem no Git).
# Uso: python3 arte/ui/icones-habilidade.py [prévia.png]  → grava icones-art.js (a folha, a posição de cada ícone e qual tecla usa qual).
import os,sys,json,io,base64
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
from relevo import _r
N=32
RAMPA.update({
 'pele':_r('2a120c 4f2416 7d3f26 a9603a cf8a57 e9b583 f8d9b0 fff3dc'),'folha':_r('08190d 12351a 1f5a26 38853a 62b04a 9bd663 d3f29a f7ffdb'),
 'arcano':_r('170a33 2f1465 5524a4 8240d8 b06ff4 d6a8ff f0dcff ffffff'),'noite':_r('05050d 0d0d1e 181a35 272c52 3b4577 5a69a2 8c9dcc c8d5f0'),
 'gelo':_r('071830 0f3560 1c619a 3496cc 66c6ec a6e8fb dcfaff ffffff'),'lava':_r('1a0706 3d0d08 7a1b0a c23a0c f07a18 ffb93a ffe98a fffbe0')})
MATS[:]=list(RAMPA)
# Rampas de energia, do escuro ao branco.
E={k:_r(v) for k,v in {'fogo':'5a0d08 a81e0a e8480c ff8a18 ffc436 ffee8c fffbe2','gelo':'0c3a6e 1a6cae 33a4e0 70d6ff b4f0ff eafdff ffffff','arcano':'3a1478 6a2cc0 9a50f0 c488ff e4bcff f8e8ff ffffff',
 'luz':'7a4a0c b87a18 f0b030 ffd860 ffee9c fffad8 ffffff','folha':'14501c 2a8230 58b840 98e058 d0f88c f4ffd0 ffffff','chi':'0a3c5a 1470a0 28b0d8 68e4f4 b0fcff e8ffff ffffff','sangue':'4a0610 8c0e1c d02028 f85040 ff9878 ffd4bc ffffff',
 'aco':'3a4660 64789a 96aac8 c4d4e8 e6f0fa ffffff ffffff','raio':'1c2a90 3454d8 5c94ff 98ccff d0eeff f4fcff ffffff','sombra':'160a2c 2c1450 4c2484 7844c0 a878ec d8b8ff ffffff'}.items()}
# Fundos: escuro nas bordas, vivo no meio.
F={k:_r(v) for k,v in {'azul':'0a1446 10287c 1a48b4 2c74dc 54a4f4 98d0ff','ciano':'06283c 0a4a64 107a94 1ea8bc 50d0d8 a4f0ec','verde':'06280e 0c4a18 187a24 34a83a 6cd05a b8f09c','roxo':'1c0a40 341468 58249c 8040cc ac74ec d8b4ff',
 'rubro':'340408 5e080c 921014 c82a20 ec5c3c ffa07c','laranja':'3c1204 6c2406 a84408 dc7010 f8a030 ffd880','ouro':'3c2804 644408 98700c cca018 ecc83c ffec94','rosa':'3a0828 641044 9c2068 cc4490 ec7cb8 ffc0e0','cinza':'14161e 262a38 40485c 647088 92a0b8 ccd6e4','jade':'04241e 084438 0e6e58 1c9c7c 50c8a4 a8f0d4'}.items()}
def fundo(cor,tipo='raios',cx=16,cy=16,sem=1):
 R=np.random.RandomState(sem);Y,X=np.mgrid[0:N,0:N].astype(float);P=F[cor]
 if tipo=='raios':
  a=np.arctan2(Y-cy,X-cx);n=34;ks=(a+np.pi)/(2*np.pi)*n;faixa=R.rand(n+1);v=faixa[ks.astype(int)%n];d=np.hypot(X-cx,Y-cy)/21;v=.92-d*.72+(v-.5)*.42*np.clip(d*2.2,0,1)
 elif tipo=='chuva':
  col=np.repeat(R.rand(N),1);v=np.zeros((N,N));
  for x in range(N):
   y=0
   while y<N: h=R.randint(3,10);v[y:y+h,x]=R.rand();y+=h
  d=np.hypot((X-cx)*1.0,(Y-cy)*.7)/20;v=.86-d*.68+(v-.5)*.36+(col[None,:]-.5)*.16
 elif tipo=='diagonal':
  k=(X+Y).astype(int);f=R.rand(80);g=np.zeros((N,N))
  for q in range(64):
   m=k==q;s=np.floor((X-Y+40)/R.randint(5,12)).astype(int);r2=R.rand(40);g=np.where(m,r2[s%40],g)
  d=np.hypot(X-cx,Y-cy)/21;v=.88-d*.68+(f[k]-.5)*.22+(g-.5)*.3
 else:
  d=np.hypot(X-cx,Y-cy);v=.9-d/21*.7+(np.sin(d*1.9)*.5)*.22+(R.rand(N,N)-.5)*.12
 o=np.zeros((N,N,4),np.uint8);o[...,:3]=P[np.clip((v*len(P)).astype(int),0,len(P)-1)];o[...,3]=255
 for _ in range(7): x,y=R.randint(0,N,2);o[y,x,:3]=P[-1]
 return o
class Icone:
 def __init__(s,nome,cor,tipo='raios',cx=16,cy=16,sem=None,halo=None):
  s.nome=nome;s.bg=fundo(cor,tipo,cx,cy,sem or sum(map(ord,nome)));s.cor=cor;s.L=np.zeros((N,N,4),np.uint8);s.halo=halo;s.Y,s.X=np.mgrid[0:N,0:N].astype(float);s.atras=np.zeros((N,N,4),np.uint8);s.frente=np.zeros((N,N,4),np.uint8)
 def rel(s,f,**k):
  b=Relevo(N,N);f(b);b.B=b.B+np.where(b.M>=0,.09,0);im=np.array(b.pinta(contorno=k.pop('fio',True),ruido=k.pop('ruido',.04),amb=k.pop('amb',.38),forca=k.pop('forca',.72),luz=(-.45,-.66,.8),**k));a=im[...,3]>0;s.L[a]=im[a];return s
 # Energia: campo de 0 a 1 vira rampa; onde passa de `corta` aparece. `onde`: 'L' faz parte do desenho, 'atras' fica no fundo, 'frente' por cima do fio de luz.
 def ene(s,v,rampa,corta=.1,onde='L'):
  P=E[rampa];o=getattr(s,onde);a=v>corta;o[a,:3]=P[np.clip((v[a]*len(P)).astype(int),0,len(P)-1)];o[a,3]=255;return s
 def seg(s,p,q): (ax,ay),(bx,by)=p,q;vx,vy=bx-ax,by-ay;t=np.clip(((s.X-ax)*vx+(s.Y-ay)*vy)/((vx*vx+vy*vy) or 1e-9),0,1);return np.hypot(s.X-ax-t*vx,s.Y-ay-t*vy),t
 def fio(s,pts,w0,w1=None,rampa='luz',onde='L',forca=1):
  w1=w0 if w1 is None else w1;v=np.zeros((N,N));T=len(pts)-1
  for i,(a,b) in enumerate(zip(pts,pts[1:])): d,t=s.seg(a,b);u=(i+t)/T;w=w0+(w1-w0)*u;v=np.maximum(v,np.clip(1-d/np.maximum(w,.35),0,1)**.7*forca)
  return s.ene(v,rampa,.12,onde)
 # Lua de corte: entre dois círculos, afinando nas pontas.
 def lua(s,cx,cy,r,ang,abre=150,gros=5,rampa='luz',onde='L'):
  a=(np.degrees(np.arctan2(s.Y-cy,s.X-cx))-ang+180)%360-180;d=np.hypot(s.X-cx,s.Y-cy);u=np.clip(1-abs(a)/(abre/2),0,1);w=gros*np.sin(u*np.pi/2)**.8
  v=np.where((d<=r)&(d>=r-w)&(u>0),1-(r-d)/np.maximum(w,.5)*.75,0);return s.ene(v,rampa,.08,onde)
 def chama(s,cx,base,w,h,rampa='fogo',sem=1,inc=0,onde='L'):
  R=np.random.RandomState(sem);v=np.zeros((N,N))
  for dx,ww,hh in [(0,w,h)]+[(R.uniform(-w*.75,w*.75),w*R.uniform(.35,.55),h*R.uniform(.45,.75)) for _ in range(5)]:
   t=np.clip((base-s.Y)/hh,0,1);eixo=cx+dx*(1-t*.3)+np.sin(t*5+dx)*w*.16+inc*t*hh;larg=ww*np.sqrt(np.clip(1-t,0,1))*(.55+.9*t*(1-t)*1.6+.25*(1-t));ok=(s.Y<=base)&(s.Y>base-hh)
   v=np.maximum(v,np.where(ok,np.clip(1-abs(s.X-eixo)/np.maximum(larg,.4),0,1)**.62*(1.02-t*.62),0))
  return s.ene(np.clip(v,0,1),rampa,.12,onde)
 def bola(s,cx,cy,r,rampa,onde='L',k=.6): d=np.hypot(s.X-cx,s.Y-cy)/r;return s.ene(np.clip(1-d,0,1)**k,rampa,.08,onde)
 def estrela(s,x,y,r,rampa='luz',onde='frente'):
  v=np.zeros((N,N));dx,dy=abs(s.X-x),abs(s.Y-y);v=np.maximum(np.where(dy<.6,1-dx/(r+.5),0),np.where(dx<.6,1-dy/(r+.5),0));v=np.maximum(v,np.where((dx+dy)<=r*.34,.95,0));return s.ene(np.clip(v,0,1),rampa,.05,onde)
 def ponto(s,x,y,c,onde='frente'):
  o=getattr(s,onde)
  if 0<=int(x)<N and 0<=int(y)<N: o[int(y),int(x)]=(*c,255)
  return s
 def fecha(s):
  o=s.bg.copy();b=s.atras;a=b[...,3]>0;o[a]=b[a];L=s.L.copy();den=L[...,3]>0
  viz=lambda m:(lambda p:p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])(np.pad(m,1));viz8=lambda m:(lambda p:np.any([p[1+j:N+1+j,1+i:N+1+i] for j in(-1,0,1) for i in(-1,0,1)],0))(np.pad(m,1))
  esc=viz(den)&~den;tudo=den|esc;h1=viz(tudo)&~tudo;h2=viz8(tudo|h1)&~(tudo|h1);claro=np.array(s.halo or (255,253,240),float);P=F[s.cor]
  o[h2,:3]=(o[h2,:3]*.45+P[-1]*.55).astype(np.uint8);o[h1,:3]=claro.astype(np.uint8);o[esc,:3]=(12,8,16);o[den]=L[den];f=s.frente;a=f[...,3]>0;o[a]=f[a]
  return Image.fromarray(o)
gira=lambda pts,a,cx=0,cy=0:[(cx+x*np.cos(np.radians(a))-y*np.sin(np.radians(a)),cy+x*np.sin(np.radians(a))+y*np.cos(np.radians(a))) for x,y in pts]
# ── Peças. `a` é o ângulo em graus para onde a ponta aponta (0 = direita, -90 = cima).
def espada(b,cx,cy,a,L=26,w=2.7,mat='aco',guarda='ouro',joia='rubi',curva=0):
 q=lambda *p:gira(p,a,cx,cy);h=L/2;ini=-h+7.5
 c=[(ini+(h-ini)*i/8,-curva*np.sin(np.pi*(i/8)*.5)**2) for i in range(9)];b.poligono(q((ini,-w),(h-4,-w-curva*.8),(h,-curva),(h-4,w-curva*.8),(ini,w)),mat,alt=2,c=w,base=1)
 b.traco(q(*c[:-1]),.7,.4,'ferro' if mat=='aco' else mat,base=2.4,k=.5)
 b.traco(q((-h+1.5,0),(ini-1,0)),1.5,1.4,'madeira',base=2,k=1);b.traco(q((ini-.6,-5),(ini-.2,-2),(ini-.2,2),(ini-.6,5)),1.6,1.6,guarda,base=3,k=1);b.disco(*q((-h+.8,0))[0],2,joia,base=3,k=1)
def machado(b,cx,cy,a,L=26,t=1,mat='aco',duplo=False):
 q=lambda *p:gira(p,a,cx,cy);h=L/2;b.traco(q((-h,0),(h,0)),1.5,1.5,'madeira',base=2,k=1);b.disco(*q((-h,0))[0],1.8,'ouro',base=2,k=1)
 for s in ((1,-1) if duplo else (1,)):
  b.poligono(q((h-10*t,s*1),(h-12*t,s*8*t),(h-7*t,s*10.5*t),(h-1*t,s*9.6*t),(h+3*t,s*6*t),(h-2.5*t,s*1)),mat,alt=3,c=3.2,base=2)
  b.traco(q((h-12*t,s*8*t),(h-7*t,s*10.5*t),(h-1*t,s*9.6*t),(h+3*t,s*6*t)),.9,.9,'aco',base=5.2,k=.8)
 b.disco(*q((h-6*t,0))[0],2.3,'ouro',base=5,k=.8);b.traco(q((h,0),(h+2,0)),1.5,.6,'ouro',base=3,k=1)
def martelo(b,cx,cy,a,L=26,t=1,mat='ferro'):
 q=lambda *p:gira(p,a,cx,cy);h=L/2;b.traco(q((-h,0),(h-3,0)),1.6,1.6,'madeira',base=2,k=1);b.poligono(q((h-9*t,-8.5*t),(h,-8.5*t),(h,8.5*t),(h-9*t,8.5*t)),mat,alt=4,c=2.4,base=2)
 for s in(-1,1): b.poligono(q((h-10*t,s*6.4*t),(h+1*t,s*6.4*t),(h+1*t,s*9.4*t),(h-10*t,s*9.4*t)),'ouro',alt=4.6,c=1.4,base=2.4)
def flecha(b,p,q,pena_='carmim',mat='aco',g=1):
 (ax,ay),(bx,by)=p,q;a=np.degrees(np.arctan2(by-ay,bx-ax));L=np.hypot(bx-ax,by-ay);f=lambda *z:gira(z,a,ax,ay);b.traco([p,q],.85*g,.85*g,'madeira',base=2,k=1);b.poligono(f((L-5*g,-2.8*g),(L+1.5*g,0),(L-5*g,2.8*g),(L-3.6*g,0)),mat,alt=2.4,c=1.6,base=2)
 for i in range(3):
  for s in(-1,1): b.traco(f((i*1.7*g,0),(i*1.7*g-2.2*g,s*2.6*g)),.75,.5,pena_,base=2.4,k=.8)
def escudo(b,cx,cy,t=1,campo='carmim',aro_='ouro',emb='cruz'):
 P=lambda k:[(cx-9*t*k,cy-10*t*k),(cx,cy-11.6*t*k),(cx+9*t*k,cy-10*t*k),(cx+8.6*t*k,cy+1.5*t*k),(cx+5*t*k,cy+8*t*k),(cx,cy+12*t*k),(cx-5*t*k,cy+8*t*k),(cx-8.6*t*k,cy+1.5*t*k)]
 b.poligono(P(1),aro_,alt=4,c=2,base=1);b.poligono(P(.74),campo,alt=2.4,c=5,base=4.4,modo='poe')
 if emb=='cruz': b.traco([(cx,cy-7*t),(cx,cy+7.5*t)],1.3*t,1.1*t,aro_,base=6.4,k=1);b.traco([(cx-5.4*t,cy-1.5*t),(cx+5.4*t,cy-1.5*t)],1.3*t,1.3*t,aro_,base=6.4,k=1)
 elif emb=='umbo': b.disco(cx,cy-1*t,3.6*t,aro_,base=6,k=1)
def orbe(b,cx,cy,r,mat='safira'): b.disco(cx,cy,r,mat,base=2,k=1);b.disco(cx-r*.38,cy-r*.42,r*.24,mat,base=2+r,k=1,brilho=.5)
def dedo(b,pts,r0=1.9,r1=1.5,mat='pele',base=3): b.traco(pts,r0,r1,mat,base=base,k=.9)
def mao(b,cx,cy,a=0,t=1,mat='pele',manga='carmim'):
 # Palma aberta para a frente; `a` gira. Dedos para cima.
 q=lambda *p:gira([(x*t,y*t) for x,y in p],a,cx,cy);b.traco(q((0,15),(0,8)),4.6*t,4.2*t,manga,base=1,k=.7);b.traco(q((-4.2,8.4),(4.2,8.4)),1.5*t,1.5*t,'ouro',base=4,k=1)
 b.poligono(q((-5,6.5),(-5.6,-1),(5.2,-1.6),(5.2,6)),mat,alt=3,c=3,base=2)
 for x,l,i in ((-4.4,8.6,-1.2),(-1.4,10.6,-.3),(1.7,10.2,.6),(4.5,7.8,1.8)): dedo(b,q((x,-1),(x+i,-l)),1.75*t,1.35*t,mat)
 dedo(b,q((4.6,4),(8.4,.4),(9.4,-3)),1.9*t,1.4*t,mat)
def punho(b,cx,cy,a=0,t=1,mat='pele',manga='ferro'):
 q=lambda *p:gira([(x*t,y*t) for x,y in p],a,cx,cy);b.traco(q((-15,0),(-6,0)),4.8*t,5*t,manga,base=1,k=.8);b.traco(q((-6,-5),(-6,5)),1.7*t,1.7*t,'ouro',base=5,k=1)
 b.poligono(q((-5,-5.6),(3,-6),(5,-3),(5,4.6),(-1,6),(-5,5)),mat,alt=3.4,c=3,base=2)
 for i in range(4): dedo(b,q((1.4,-4.4+i*2.9),(5.6,-4.2+i*2.8)),1.65*t,1.65*t,mat,base=4)
 dedo(b,q((-3,4.6),(2,2.4),(4.2,.6)),1.7*t,1.5*t,mat,base=5.6)
def bota(b,cx,cy,t=1,mat='madeira',a=0):
 q=lambda *p:gira([(x*t,y*t) for x,y in p],a,cx,cy);b.poligono(q((-7,-11),(1,-11),(1.5,-1),(9,2.4),(10.5,6),(10,8),(-7,8)),mat,alt=4,c=3.4,base=1);b.poligono(q((-8,7),(11,7),(11,9.6),(3,9.6),(2,8.8),(-1,8.8),(-1.5,9.8),(-8,9.8)),'ferro',alt=3,c=1,base=2);b.traco(q((-7.6,-10),(1.6,-10)),1.8*t,1.8*t,'ouro',base=5,k=1);b.traco(q((-6.6,-3),(1.4,-3)),1.1*t,1.1*t,'ouro',base=5,k=1);b.disco(*q((2,-3))[0],1.5*t,'ouro',base=6,k=1)
def elmo(b,cx,cy,t=1,chifre=False,mat='aco',barba=None):
 q=lambda *p:[(cx+x*t,cy+y*t) for x,y in p]
 if chifre:
  for s in(-1,1): b.traco(b.curva(*q((s*6,-4),(s*15,-4),(s*13,-13)),n=12),3*t,.5,'osso',base=2,k=.9)
 if barba: b.poligono(q((-7,1),(7,1),(6,8),(3,11),(0,13),(-3,11),(-6,8)),barba,alt=3,c=3,base=1)
 b.poligono(q((-6.4,0),(6.4,0),(5.6,7),(0,9.4),(-5.6,7)),'pele' if barba or chifre else mat,alt=3,c=3,base=1);b.disco(cx,cy-2*t,8.4*t,mat,base=2,k=.6,ry=8*t);b.fura((b.Y>cy+1.5*t)&(np.abs(b.X-cx)<8.6*t)&(b.M==MATS.index(mat))&(b.Y>cy+.8*t)&((np.abs(b.X-cx)>6.6*t)))
 b.traco(q((-8,.4),(8,.4)),1.6*t,1.6*t,'ouro',base=5,k=1);b.traco(q((0,-9.6),(0,6)),1.3*t,1.1*t,'ouro',base=6,k=1)
def trompa(b,mat='osso',aro_='ouro'):
 c=b.curva((4,5),(3,30),(22,20),n=30);b.traco(c,1.3,6.6,mat,base=2,k=.75)
 for u,r in((.12,2.5),(.45,4),(.74,5.6)): x,y=c[int(u*30)];x2,y2=c[int(u*30)+1];a=np.degrees(np.arctan2(y2-y,x2-x))+90;b.traco(gira([(-r,0),(r,0)],a,x,y),1.4,1.4,aro_,base=5,k=1)
 b.disco(22.6,19.6,4.4,aro_,base=4,k=.7,ry=7.6);b.disco(23.4,19.4,2.6,'noite',base=8,k=.1,ry=5.6)
def pedra(b,cx,cy,r,mat='pedra',sem=4):
 R=np.random.RandomState(sem);n=9;P=[(cx+np.cos(i/n*6.283)*r*R.uniform(.86,1.1),cy+np.sin(i/n*6.283)*r*R.uniform(.82,1.05)) for i in range(n)];b.poligono(P,mat,alt=r*.62,c=r*.62,base=1)
 for i in range(3): a=R.rand()*6.28;b.traco([(cx+np.cos(a)*r*.2,cy+np.sin(a)*r*.2),(cx+np.cos(a+.5)*r*.8,cy+np.sin(a+.5)*r*.8)],.5,.3,'ferro',base=r*.62,k=.5)
def asas(b,cx,cy,t=1,mat='osso'):
 for s in(-1,1):
  for i,(ex,ey,l) in enumerate([(5,10,3),(10,8,3.2),(13,4,3.4),(14.4,-2,3.4),(13.6,-8,3.2),(10,-12,3)]):
   b.traco(b.curva((cx+s*2,cy+2),(cx+s*(ex*.55+2)*t,cy+(ey*.35-3)*t),(cx+s*ex*t,cy+ey*t),n=14),l*t,mat=mat,base=1+i*.5,k=.6,raio=lambda u:np.sin(np.pi*np.clip(u*.82+.16,0,1))**.7)
I=[]
def ic(nome,cor,tipo='raios',**k): i=Icone(nome,cor,tipo,**k);I.append(i);return i
# ── Knight
ic('k-atk','azul').rel(lambda b:espada(b,15.5,16.5,-45,30,3.1)).estrela(24,8,3,'aco')
i=ic('k-corte','rubro','diagonal');i.lua(15,18,15,-45,190,6.5,'luz');i.rel(lambda b:espada(b,13,19,-45,22,2.5)).estrela(26,11,2.4)
i=ic('k-brado','laranja',cx=25,cy=15);i.rel(trompa)
for r in(6,9.6,13.2): i.lua(20,18,r+1,-18,78,1.9,'luz')
i=ic('k-carga','ciano','diagonal',cx=22);[i.fio([(1,y),(l,y)],.6,1.4,'chi','atras') for y,l in((6,14),(11,10),(17,9),(23,11),(28,15))];i.rel(lambda b:escudo(b,19,16,1.08,'safira','ouro')).estrela(25,8,3,'chi')
i=ic('k-giro','jade','anel');i.lua(16,16,15,-60,190,5,'chi','atras').lua(16,16,15,120,190,5,'chi','atras');i.rel(lambda b:espada(b,16,16,-45,25,2.9)).estrela(23,9,3,'chi')
# ── Centurião
ic('c-atk','rubro').rel(lambda b:espada(b,15.5,16.5,-45,27,3.8,joia='ouro')).estrela(24,8,3,'aco')
i=ic('c-golpe','laranja',cx=22,cy=10);i.rel(lambda b:escudo(b,13,18,1.02,'carmim','ouro','umbo'));i.bola(24,9,6,'luz').estrela(24,9,7)
i=ic('c-brado','ouro',cx=25,cy=15);i.rel(lambda b:trompa(b,'bronze','ouro'))
for r in(6,9.6,13.2): i.lua(20,18,r+1,-18,78,1.9,'luz')
ic('c-muralha','azul','chuva').rel(lambda b:(escudo(b,6,19,.66,'safira'),escudo(b,26,19,.66,'safira'),escudo(b,16,16,1.02,'carmim')))
ic('c-legiao','rubro','diagonal').rel(lambda b:[(b.traco([(1+x,29+y),(15+x,11+y)],1.3,1.3,'madeira',base=2,k=1),b.poligono(gira([(-4,-2.6),(5.6,0),(-4,2.6),(-2.4,0)],-52,18+x,7.4+y),'aco',alt=2.6,c=2,base=2)) for x,y in((-1,-6),(5.4,0),(11.8,6))])
# ── Viking
ic('v-atk','ciano').rel(lambda b:machado(b,14.5,17.5,-45,28,1.02)).estrela(25,13,3,'aco')
i=ic('v-runa','azul','chuva');i.rel(lambda b:pedra(b,16,17,12,'noite',7));i.fio([(19,3),(13,14),(19,15),(12,29)],2.3,1.5,'raio').estrela(16,15,5,'raio')
i=ic('v-impeto','rubro','diagonal')
for x,y in((-6,-1),(1.5,1),(9,3)): c=Relevo(1,1).curva((17+x,1+y),(18+x,14+y),(5+x,28+y),n=12);i.fio(c[:6],.6,2.9,'fogo').fio(c[5:],2.9,.5,'fogo')
i=ic('v-machado','laranja','anel');i.lua(16,16,15.4,200,250,4.4,'luz','atras');i.rel(lambda b:machado(b,16,16,-60,23,.92,duplo=True))
i=ic('v-furia','rubro');i.rel(lambda b:(elmo(b,16,15.5,.94,True,'aco','lava'),b.disco(13,18.8,1.6,'rubi',base=9,k=1,brilho=.3),b.disco(19,18.8,1.6,'rubi',base=9,k=1,brilho=.3)));i.ponto(12,18,(255,240,150)).ponto(18,18,(255,240,150))
# ── Anão
ic('d-atk','laranja').rel(lambda b:machado(b,16,16.5,-45,28,.98,duplo=True)).estrela(27,9,2.4,'aco')
i=ic('d-martelo','ouro',cx=10,cy=22);i.bola(8,25,7,'fogo').estrela(8,25,8,'fogo','L');i.rel(lambda b:martelo(b,18,14,135,24,.95))
for x,y in((3,17),(2,28),(14,29),(12,20)): i.ponto(x,y,(255,240,160)).ponto(x+1,y,(255,170,50))
i=ic('d-pedra','ciano','diagonal',cx=20,cy=12);[i.fio([(2+x,30-y),(14+x*.7,20-y*.7)],.5,1.5,'luz','atras') for x,y in((0,0),(6,-1),(-1,7),(0,14))];i.rel(lambda b:pedra(b,19,13,10.6,'bronze',5),ruido=.2)
i=ic('d-forja','rubro',cx=16,cy=10);i.chama(16,19,11,19,sem=4);i.rel(lambda b:(b.poligono([(4,18),(28,18),(26,22),(20,23.5),(20,26),(25,29.5),(7,29.5),(12,26),(12,23.5),(6,22)],'ferro',alt=4,c=2.4,base=1),b.traco([(4,18.6),(28,18.6)],1.2,1.2,'aco',base=4,k=1)))
i=ic('d-erupcao','laranja',cx=16,cy=9);i.rel(lambda b:b.poligono([(1,30),(9,17),(12,18.5),(16,17),(20,18.5),(23,17),(31,30)],'ferro',alt=4,c=4,base=1),ruido=.3);i.chama(16,20,7,20,sem=2)
for p in([(16,19),(14,24),(16,30)],[(12,19),(9,25),(8,30)],[(20,19),(23,25),(25,30)]): i.fio(p,1.4,1,'fogo')
for x,y in((5,7),(26,5),(9,3),(28,12),(3,13)): i.rel(lambda b,x=x,y=y:pedra(b,x,y,2.2,'lava',x))
# ── Arcanista
def cajado(b,cx,cy,a,L,orb='arcano',g='ouro'):
 q=lambda *p:gira(p,a,cx,cy);h=L/2;b.traco(q((-h,0),(h-6,0)),1.4,1.5,'madeira',base=2,k=1);b.traco(b.curva(*q((h-7,0),(h-6,-6),(h+1,-5)),n=10),1.4,.6,g,base=3,k=1);b.traco(b.curva(*q((h-7,0),(h-6,6),(h+1,5)),n=10),1.4,.6,g,base=3,k=1);b.traco(q((h-9,-1.8),(h-9,1.8)),1.2,1.2,g,base=3,k=1);orbe(b,*q((h-2,0))[0],3.8,orb)
i=ic('a-atk','roxo',cx=22,cy=10);i.rel(lambda b:cajado(b,14.5,17.5,-45,30,'arcano')).estrela(23,9,5,'arcano')
i=ic('a-raio','azul','diagonal',cx=21,cy=11);[i.fio([(2+x,29+y),(18,14)],.5,2.6,'arcano') for x,y in((-2,-5),(2,0),(7,1))];i.bola(20,12,8.4,'arcano').estrela(20,12,7,'arcano')
def relogio(b):
 b.anel(16,16,10.6,14.2,'ouro',base=2,k=1);b.disco(16,16,10.8,'noite',base=1,k=.12)
 for a in range(0,360,30): b.disco(16+np.cos(np.radians(a))*8.8,16+np.sin(np.radians(a))*8.8,1.05 if a%90 else 1.5,'ouro',base=4,k=1)
 b.traco([(16,16),(16,8.6)],1.2,.8,'gelo',base=5,k=1,brilho=.2);b.traco([(16,16),(21.4,19)],1.2,.8,'gelo',base=5,k=1,brilho=.2);b.disco(16,16,1.8,'ouro',base=6,k=1)
ic('a-passo','roxo').rel(relogio).estrela(26,6,3,'arcano').estrela(5,26,2.4,'arcano')
i=ic('a-cristal','rosa','chuva')
def lanca(b,x,y,l,w,mat='arcano'): b.poligono([(x,y+l),(x-w,y+l*.55),(x-w*.5,y),(x+w*.5,y-1),(x+w,y+l*.5)],mat,alt=3,c=w,base=1);b.traco([(x-.2,y+1),(x-.2,y+l-3)],.5,.3,mat,base=5,k=.6,brilho=.3)
i.rel(lambda b:(lanca(b,7,2,17,3),lanca(b,25,1,18,3.2),lanca(b,16,5,23,4.2)));i.estrela(16,28,5,'arcano')
i=ic('a-vortice','azul','anel');v=np.zeros((N,N));a=np.arctan2(i.Y-16,i.X-16);d=np.hypot(i.X-16,i.Y-16);v=np.clip((np.sin(a*2+d*.62)*.5+.5)**1.6*(1.05-abs(d-8.5)/7.4),0,1);v[d>14.6]=0;v[d<4]=0;i.ene(v,'arcano',.14);i.rel(lambda b:b.disco(16,16,4.6,'noite',base=1,k=.3),amb=1);i.lua(16,16,5.4,-120,150,1.4,'arcano')
# ── Pyromancer
i=ic('p-atk','azul',cx=16,cy=20);i.chama(16,29,9.5,27,sem=6);i.chama(16,29,4.4,13,'luz',sem=2)
i=ic('p-cometa','ciano','diagonal',cx=11,cy=21);[i.fio([(29-x,2+y),(12,20)],.8,5,'fogo') for x,y in((0,1),(7,0),(0,8))];i.bola(11,21,9,'fogo',k=.45).estrela(9,19,3)
i=ic('p-furacao','roxo',cx=16,cy=20);v=np.zeros((N,N));u=np.clip((29.5-i.Y)/27,0,1);cx=15.5+2.6*np.sin(u*4.4)*u;w=2.8+9.8*u**1.1;d=(i.X-cx)/w
b=np.sin((np.arcsin(np.clip(d,-1,1))+u*8.6+.9)*2)*.5+.5;v=np.where((abs(d)<=1)&(i.Y<=29.5)&(i.Y>=2)&(b>np.clip((u-.62)*2.1,0,.72)),(.3+.66*b**2.2)*(1.12-.42*abs(d)**2)*(1.1-.2*u),0);i.ene(v,'fogo',.12)
for p_ in([(4,30),(9,31.4),(16,31.4)],[(28,29.4),(23,31.2),(17,31.4)]): i.fio(Relevo(1,1).curva(*p_,n=8),.5,1.5,'fogo')
for x,y in((3,13),(28,17),(5,22),(26,25)): i.ponto(x,y,(255,240,160)).ponto(x,y+1,(255,150,50))
def dragao(b):
 for p,q,r,w in(((11,9),(5,7),(1,0),2.6),((14,8),(11,3),(10,-3),2.2)): b.traco(b.curva(p,q,r,n=10),w,.4,'osso',base=2,k=.9)
 b.poligono([(0,32),(0,17),(6,9),(13,6.4),(19,8),(24,11),(30,11.6),(31,14.6),(27,16.4),(19,16.6),(15,19),(12,26),(12,32)],'carmim',alt=5,c=4.6,base=1)
 b.poligono([(11,19),(18,20.4),(24,21.4),(23.6,24.4),(17,25.6),(10,25)],'carmim',alt=4,c=2.6,base=1)
 for x,y in((3,13),(1,18),(1,23)): b.poligono([(x+3,y-2),(x-3,y-4.6),(x+1,y+3)],'ouro',alt=3,c=1.4,base=3)
 b.traco([(13,10),(19,11.6)],1.4,.9,'ouro',base=6,k=1);b.disco(16.6,12.6,1.8,'ouro',base=6.6,k=1,brilho=.25);b.disco(28.6,12.6,.9,'noite',base=7,k=.4)
 for x in(19,22.4,25.6): b.poligono([(x-.6,16),(x+2,16),(x+.7,19.6)],'osso',alt=2,c=1,base=5)
i=ic('p-sopro','laranja',cx=22,cy=24);i.rel(dragao);v=np.zeros((N,N))
for q,w in(((33,29),5.2),((26,33),4.4),((34,22),3.4)): d,t=i.seg((19,18.6),q);v=np.maximum(v,np.clip(1-d/(1.2+w*t),0,1)**.6*(1.06-t*.42))
i.ene(v,'fogo',.12)
i=ic('p-meteoro','rubro','diagonal')
for x,y,r in((22,9,4.2),(8,14,4.4),(19,23,6.2)):
 [i.fio([(x+r*2.4+k,y-r*2.6+j),(x,y)],.6,r*.95,'fogo') for k,j in((0,0),(-3,-1),(2,3))];i.rel(lambda b,x=x,y=y,r=r:pedra(b,x,y,r*.92,'lava',int(x)));i.lua(x,y,r+1,135,160,1.6,'luz')
# ── Clériga
def cetro(b): b.traco([(4,28),(20,12)],1.5,1.6,'ouro',base=2,k=1);b.anel(22,10,3.6,6.4,'ouro',base=3,k=1);orbe(b,22,10,3.6,'safira');[b.traco([(22+np.cos(a)*5.6,10+np.sin(a)*5.6),(22+np.cos(a)*9,10+np.sin(a)*9)],1.5,.4,'ouro',base=3,k=1) for a in np.radians([-135,-45,45,-90,0])];b.disco(4,28,2,'ouro',base=2,k=1)
i=ic('s-atk','ouro',cx=22,cy=10);i.rel(cetro).estrela(22,10,4)
i=ic('s-lanca','azul','chuva',cx=16,cy=12);i.fio([(16,-2),(16,22)],3,3.4,'luz');i.rel(lambda b:(b.poligono([(16,30),(11,20),(13.4,8),(16,2),(18.6,8),(21,20)],'ouro',alt=4,c=4,base=1),b.traco([(16,4),(16,27)],.9,.6,'osso',base=6,k=1,brilho=.35)));i.estrela(16,28,6)
def prece(b):
 for s in(-1,1): b.poligono([(16+s*.4,4.5),(16+s*3.4,7),(16+s*4.6,16),(16+s*6.4,22),(16+s*3,25),(16+s*.4,24)],'pele',alt=3.4,c=2.6,base=1);dedo(b,[(16+s*4.4,18),(16+s*6.4,13.4)],1.5,1.1);b.poligono([(16+s*2,23),(16+s*7,20.5),(16+s*13,29),(16+s*10,32),(16+s*5,32)],'osso',alt=3,c=2.4,base=1.5)
 b.traco([(16,5),(16,24)],.5,.5,'pele',base=-.5,k=.4,modo='poe')
i=ic('s-prece','verde',cx=16,cy=12);i.rel(prece);
for x,y,r in((6,9,2.2),(26,8,2.6),(24,17,1.8),(8,17,1.6)): i.ene(np.where(((abs(i.X-x)<.6)&(abs(i.Y-y)<=r))|((abs(i.Y-y)<.6)&(abs(i.X-x)<=r)),.9,0),'folha',.1,'frente')
i=ic('s-solo','ouro','anel',cx=16,cy=20);v=np.where(abs(np.hypot((i.X-16),(i.Y-23)*2.3)-13)<1.5,.95,0);v=np.maximum(v,np.where(abs(np.hypot((i.X-16),(i.Y-23)*2.3)-8)<.9,.6,0));i.ene(v,'luz',.1,'atras');i.rel(lambda b:(b.traco([(16,3),(16,24)],2.4,2.4,'ouro',base=3,k=1),b.traco([(9.4,9.6),(22.6,9.6)],2.4,2.4,'ouro',base=3,k=1),b.disco(16,9.6,2.6,'rubi',base=5,k=1)));i.estrela(16,3,3)
i=ic('s-milagre','rosa',cx=16,cy=13);
folha_=lambda u:np.sin(np.pi*np.clip(u*.8+.18,0,1))**.7
for ex,ey,l in((6,12,2.6),(10.5,10,2.8),(13.6,5.4,3),(14.6,-.6,3.1),(13.6,-7,3.1),(10,-12.6,3)):
 for s_ in(-1,1): i.rel(lambda b,s_=s_,ex=ex,ey=ey,l=l:b.traco(b.curva((16+s_*2.4,18.6),(16+s_*(ex*.5+3),18+ey*.3-3),(16+s_*ex,18+ey),n=14),l,mat='osso',base=1,k=.7,brilho=.2,raio=folha_))
i.bola(16,16,6,'luz',k=.5).estrela(16,15,9);i.ene(np.where(abs(np.hypot((i.X-16),(i.Y-4)*2.2)-6)<1.1,.8,0),'luz',.1,'atras')
# ── Arqueiro
def arco(b): b.traco(b.curva((6,3),(27,3),(29,26),n=18),1.9,1.7,'madeira',base=2,k=1);b.traco(b.curva((12,5),(23,7),(27,18),n=8),1,1,'folha',base=3.6,k=1);[b.disco(x,y,1.9,'ouro',base=3,k=1) for x,y in((6,3),(29,26))]
i=ic('q-atk','verde');i.rel(lambda b:(b.traco(b.curva((5,4),(27,5),(28,27),n=20),2.3,2.3,'madeira',base=2,k=1),b.traco(b.curva((13,6.4),(23,9),(25.6,19),n=8),1.3,1.3,'ouro',base=4,k=1),[b.disco(x,y,2.1,'ouro',base=3,k=1) for x,y in((5,4),(28,27))]));i.rel(lambda b:flecha(b,(7,25),(27,5),'carmim','aco',1.35));i.fio([(5,4),(8,24)],.62,.62,'aco','frente').fio([(8,24),(28,27)],.62,.62,'aco','frente')
i=ic('q-lamina','ciano','diagonal',cx=23,cy=9);i.fio(Relevo(1,1).curva((1,20),(10,33),(22,12),n=10),.6,2.6,'folha');i.rel(lambda b:flecha(b,(6,27),(27,5),'folha','ouro',1.7)).estrela(27,5,4,'folha')
def olho(b): b.poligono([(2,16),(8,9.5),(16,7.4),(24,9.5),(30,16),(24,22.5),(16,24.6),(8,22.5)],'osso',alt=3,c=3,base=1);b.disco(16,16,6.6,'folha',base=3.4,k=.3,brilho=.2);b.disco(16,16,4.2,'ouro',base=5.6,k=.2,brilho=.18);b.poligono([(16,10),(18,16),(16,22),(14,16)],'noite',alt=.5,c=1,base=8)
i=ic('q-salto','rubro');i.rel(olho);v=np.where(abs(np.hypot(i.X-16,i.Y-16)-12.6)<1.2,.75,0);v[(abs(i.X-16)<2.4)|(abs(i.Y-16)<2.4)]=0
for p,q in(((16,0),(16,6)),((16,26),(16,32)),((0,16),(5,16)),((27,16),(32,16))): v=np.maximum(v,np.where(i.seg(p,q)[0]<1.1,.9,0))
i.ene(v,'sangue',.1).ponto(18,13,(255,255,255)).ponto(19,13,(255,255,255))
ic('q-leque','jade',cx=7,cy=26).rel(lambda b:[flecha(b,(7+np.cos(np.radians(a))*4,27+np.sin(np.radians(a))*4),(7+np.cos(np.radians(a))*24,27+np.sin(np.radians(a))*24),'carmim','aco',1.3) for a in(-84,-44,-4)]+[flecha(b,(7+np.cos(np.radians(a))*4,27+np.sin(np.radians(a))*4),(7+np.cos(np.radians(a))*27,27+np.sin(np.radians(a))*27),'carmim','ouro',1.3) for a in(-64,-24)])
ic('q-chuva','azul','diagonal').rel(lambda b:[flecha(b,(x+8,y-16),(x,y),'carmim','aco',1.35) for x,y in((4,20),(13.5,29),(23,20))])
# ── Samurai
ic('m-atk','rosa').rel(lambda b:espada(b,15.5,16.5,-45,32,1.9,curva=2.4)).estrela(26,7,3,'aco')
i=ic('m-dois','rubro','diagonal');i.lua(6,30,27,-48,96,5,'luz').lua(26,30,27,-132,96,5,'aco').estrela(16,11,5)
i=ic('m-corrida','jade','chuva',cx=20);[i.fio([(0,y),(l,y)],.5,1.5,'chi','atras') for y,l in((5,13),(10,9),(16,10),(22,8),(27,11))];i.rel(lambda b:bota(b,18,15,1.02,'noite'))
i=ic('m-ruptura','laranja',cx=22,cy=10);i.rel(lambda b:b.poligono([(0,32),(0,21),(9,19),(20,20),(32,18),(32,32)],'bronze',alt=4,c=4,base=1),ruido=.35);i.fio([(1,29),(8,25),(12,27),(19,23),(24,25),(31,20)],2.6,1.6,'fogo');i.rel(lambda b:espada(b,18,11,135,24,1.9,curva=-1.6))
i=ic('m-lua','roxo','chuva');i.rel(lambda b:(b.disco(16,16,12.6,'osso',base=1,k=.4),[b.disco(x,y,r,'pedra',base=2,k=.2) for x,y,r in((12,12,2.2),(20,19,3),(13,21,1.6))]));[i.fio(p,.4,1.9,'sangue') for p in([(2,27),(30,6)],[(4,4),(29,27)])];i.estrela(16,16.5,6,'sangue')
# ── Monge
ic('g-atk','ouro','diagonal').rel(lambda b:(b.traco([(4,28),(28,4)],2,2,'madeira',base=2,k=1),[b.traco([(x-1.4,32-x-1.4),(x+1.4,32-x+1.4)],1.4,1.4,'ouro',base=4,k=1) for x in(6.5,11,21,25.5)])).estrela(27,5,3)
i=ic('g-chi','azul',cx=16,cy=13);i.bola(16,13,15,'chi',k=.9);i.rel(lambda b:mao(b,15,16,0,1.02,'pele','laranja' if 'laranja' in RAMPA else 'bronze'));i.estrela(25,7,3,'chi').estrela(6,8,2.4,'chi')
# Golpe Duplo (E): o cajado bate e a segunda batida vem logo atrás, em chi. Um estalo para cada uma.
i=ic('g-duplo','ciano','diagonal',cx=20,cy=12)
i.fio([(-1,22),(17,4)],3.8,3.8,'chi')
i.rel(lambda b:(b.traco([(6,31),(25,12)],2.3,2.3,'madeira',base=4,k=1),[b.traco([(x-1.6,37-x-1.6),(x+1.6,37-x+1.6)],1.5,1.5,'ouro',base=6,k=1) for x in(9.5,22.5)]))
i.estrela(19,3.6,5.2,'chi').estrela(26.6,10.6,6,'luz').ponto(23,3,(255,255,255)).ponto(30,16,(255,255,255)).ponto(29,5,(176,252,255))
# Cajado Celeste (R): o cajado aceso em azul, com o chi subindo dele como fogo. É o que se vê no herói enquanto dura.
i=ic('g-celeste','azul',cx=16,cy=15)
i.chama(7.5,29,5.6,19,'chi',sem=5).chama(15,22,6.4,20,'chi',sem=9).chama(23.5,14,5,13,'chi',sem=3)
i.rel(lambda b:(b.traco([(4,28.6),(28,6.6)],2.5,2.5,'gelo',base=6,k=1),[b.traco([(x-1.7,32.3-x*.92-1.9),(x+1.7,32.3-x*.92+1.9)],1.5,1.5,'safira',base=9,k=1) for x in(8.4,23.6)]))
i.fio([(5.4,26.6),(26.4,7.4)],.4,.8,'chi','frente').estrela(28,6,3.6,'chi').ponto(4,8,(255,255,255)).ponto(28,20,(176,252,255)).ponto(12,3,(176,252,255))
i=ic('g-mil','rubro',cx=4,cy=16)
for y0,y1,l in((9,1.5,23),(23,30.5,23),(12.6,8.6,27),(19.4,23.4,27),(16,16,29)): i.rel(lambda b,y0=y0,y1=y1,l=l:(b.traco([(-2,y0),(l-4,y1+(y0-y1)*.16)],1.9,1.9,'madeira',base=2,k=1),b.traco([(l-7,y1+(y0-y1)*.28),(l-2,y1+(y0-y1)*.08)],2.2,1.9,'ouro',base=3,k=1)));i.estrela(l,y1,3,'luz')
# ── Poções
def frasco(liq):
 def f(b):
  b.disco(16,20,9.4,'gelo',base=1,k=.8);b.chapa(12.6,4,7.8,10,'gelo',alt=4,c=2);b.disco(16,20.6,7.8,liq,base=5,k=.9);b.fura((b.M==MATS.index(liq))&(b.Y<16.4));b.disco(16,17,7,'noite',base=4,k=.1,ry=2) if False else None
  b.traco([(11.8,10.4),(20.2,10.4)],1.5,1.5,'ouro',base=5,k=1);b.poligono([(12.6,1),(19.4,1),(19.4,5),(12.6,5)],'madeira',alt=4,c=1.6,base=3)
 return f
for n,l,c in(('pocao-vida','rubi','verde'),('pocao-mana','safira','roxo')):
 i=ic(n,c);i.rel(frasco(l));[i.ponto(x,y,(255,255,255)) for x,y in((11,17),(11,18),(12,16),(10,19))];[i.ponto(x,y,(255,220,210) if l=='rubi' else (210,235,255)) for x,y in((18,22),(20,19),(15,24))]
# ── Efeitos negativos no herói (males.js), pedidos pelo dono em 25/12/2026: "um Escudo quebrado -30% de defesa física"
def racha(b): return 16+np.array([2.2,-1.6,1.4,-2.4])[(b.Y//5).astype(int)%4]*(1-abs((b.Y%5)-2.5)/2.5)
def metade(dx,dy,lado):
 def f(b): escudo(b,16+dx,15.5+dy,1.12,'safira','aco');r=racha(b)+dx;b.fura(b.X>r-.6 if lado<0 else b.X<r+.6)
 return f
i=ic('x-armadura','rubro',cx=16,cy=16);i.rel(metade(-2.4,-.4,-1));i.rel(metade(2.6,1.4,1))
for x,y in((15,3),(17,8),(15,27),(18,30)): i.ponto(x,y,(255,240,190))
i=ic('x-lento','verde',cx=16,cy=22);i.rel(lambda b:b.disco(16,28.5,15,'folha',base=1,k=.5,ry=4.4));i.rel(lambda b:bota(b,17,14.5,1.02,'madeira'))
i.rel(lambda b:(b.traco([(8,27),(9,20)],2.2,1.1,'folha',base=5,k=.9),b.traco([(15,28),(15.6,21.6)],2,1,'folha',base=5,k=.9),b.traco([(23,28),(24,22)],2.1,1,'folha',base=5,k=.9),b.disco(5,24,1.7,'folha',base=4,k=1),b.disco(28,23,1.4,'folha',base=4,k=1)))
i=ic('x-pedra','ciano',cx=16,cy=14);i.rel(lambda b:elmo(b,16,15.5,1.02,False,'pedra','pedra'),ruido=.45)
i.rel(lambda b:[pedra(b,x,y,r,'pedra',int(x)) for x,y,r in((5,29,4.4),(14,30.4,4.6),(23,29.6,4.4),(30,30,3.4))],ruido=.3)
for p_ in([(20,3),(18,7),(21,11)],[(8,12),(11,14),(9,18)]): [i.ponto(int(x),int(y),(26,24,34)) for (ax,ay),(bx,by) in zip(p_,p_[1:]) for x,y in((ax+(bx-ax)*t,ay+(by-ay)*t) for t in np.linspace(0,1,6))]
i=ic('x-queima','rubro',cx=16,cy=20);i.chama(8,31,6.4,17,sem=3);i.chama(24,31,6.4,19,sem=9);i.chama(16,31,9.4,28,sem=5);i.chama(16,31,4,12,'luz',sem=2)
def caveira(b,mat='osso'):
 b.disco(16,13.4,9,mat,base=2,k=.8);b.poligono([(10.6,19),(21.4,19),(20.4,27),(11.6,27)],mat,alt=4,c=2,base=2)
 for x in(12.2,19.8): b.disco(x,14.6,2.7,'noite',base=9,k=.2)
 b.poligono([(16,17.4),(14.6,20.4),(17.4,20.4)],'noite',alt=9,c=.6,base=4)
 for x in(13.4,16,18.6): b.traco([(x,23),(x,26.6)],.5,.5,'noite',base=9,k=.2)
i=ic('x-veneno','roxo',cx=16,cy=16);i.rel(caveira);i.rel(lambda b:([b.traco([(x,3+abs(x-16)*.32),(x,y)],2.3,1.5,'folha',base=9,k=1) for x,y in((9,12),(13,8),(17.4,10.6),(22,7.4),(24,14))],[b.disco(x,y,1.9,'folha',base=9,k=1) for x,y in((9,13),(17.4,11.4),(24,15))]))
for x,y,r in((4,24,2.2),(27.6,25,2.6),(6.4,29,1.4)): i.rel(lambda b,x=x,y=y,r=r:b.disco(x,y,r,'folha',base=2,k=1,brilho=.3))
i=ic('x-sangue','cinza',cx=16,cy=13)
i.rel(lambda b:[b.traco(b.curva((x0,2+k*2),(x0+3,14),(x0-3,27-k*2),n=12),.7,2.5-abs(k-1)*.5,'carmim',base=3,k=1) for k,x0 in enumerate((9,16.4,23.6))])
for x0,k in((9.6,0),(16.6,1),(23.4,2)): i.fio([(x0+.6,6+k),(x0+1.2,13),(x0-.6,20)],.3,.9,'sangue','frente')
def gota(x,y,r): return lambda b:(b.disco(x,y,r,'rubi',base=2,k=1),b.poligono([(x-r*.86,y-r*.4),(x,y-r*2.5),(x+r*.86,y-r*.4)],'rubi',alt=3,c=r,base=2),b.disco(x-r*.35,y-r*.1,r*.3,'rubi',base=r+3,k=1,brilho=.6))
i.rel(gota(7,27,2.7));i.rel(gota(16.6,25.6,4));i.rel(gota(25.6,27.4,2.6))
i=ic('x-poca','verde',cx=16,cy=20);i.rel(lambda b:b.disco(16,24,14.4,'folha',base=1,k=.5,ry=6.6));i.ene(np.clip(1-np.hypot((i.X-16)/11,(i.Y-23.4)/4),0,1)**.8,'folha',.1)
for x,y,r in((10,20,3.4),(20,15.4,4.4),(14,9.4,2.6),(25,8,2)): i.rel(lambda b,x=x,y=y,r=r:orbe(b,x,y,r,'folha'))
i=ic('x-alma','roxo',cx=16,cy=18);i.chama(16,32,11.6,31,'folha',sem=7);i.chama(6,31,5,14,'folha',sem=4);i.chama(26,31,5,16,'folha',sem=11);i.rel(lambda b:(b.disco(16,18,6.4,'osso',base=2,k=.8),b.poligono([(12.4,22),(19.6,22),(19,27.4),(13,27.4)],'osso',alt=3,c=1.6,base=2),[b.disco(x,18.8,2,'noite',base=8,k=.2) for x in(13.4,18.6)]))
# Sono (Tecelão de Sonhos, rupturas): lua minguante e a letra do sono.
i=ic('x-sono','roxo',cx=16,cy=16)
def lua(b): b.disco(13,17,10.4,'osso',base=3,k=.8);b.fura(np.hypot(b.X-18.6,b.Y-13.4)<9.2)
i.rel(lua)
for x,y,t in((19,14,8),(24,5,5)): i.rel(lambda b,x=x,y=y,t=t:b.traco([(x,y),(x+t,y),(x,y+t),(x+t,y+t)],1.1,1.1,'ouro',base=8,k=.6))
# Qual ícone cada classe mostra em cada tecla; `geral` é a poção do H e `itens` os frascos sem fundo, da mochila.
TECLAS={"glad":{"space":"k-atk","q":"k-corte","e":"k-brado","r":"k-carga","f":"k-giro"},
 "cent":{"space":"c-atk","q":"c-golpe","e":"c-brado","r":"c-muralha","f":"c-legiao"},
 "viking":{"space":"v-atk","q":"v-runa","e":"v-impeto","r":"v-machado","f":"v-furia"},
 "dwarf":{"space":"d-atk","q":"d-martelo","e":"d-pedra","r":"d-forja","f":"d-erupcao"},
 "mage":{"space":"a-atk","q":"a-raio","e":"a-passo","r":"a-cristal","f":"a-vortice"},
 "pyro":{"space":"p-atk","q":"p-cometa","e":"p-furacao","r":"p-sopro","f":"p-meteoro"},
 "clerig":{"space":"s-atk","q":"s-lanca","e":"s-prece","r":"s-solo","f":"s-milagre"},
 "arch":{"space":"q-atk","q":"q-lamina","e":"q-salto","r":"q-leque","f":"q-chuva"},
 "sam":{"space":"m-atk","q":"m-dois","e":"m-corrida","r":"m-ruptura","f":"m-lua"},
 "monk":{"space":"g-atk","q":"g-chi","e":"g-duplo","r":"g-celeste","f":"g-mil"}}
GERAL={"h": "pocao-vida"};ITENS={"pocao-de-vida": "obj-vida", "pocao-de-mana": "obj-mana"}
def objeto(liq):
 i=Icone('obj','cinza');i.rel(frasco(liq));[i.ponto(x,y,(255,255,255)) for x,y in((11,17),(11,18),(12,16),(10,19))];L=i.L.copy();a=i.frente[...,3]>0;L[a]=i.frente[a];return Image.fromarray(L)
if __name__=='__main__':
 P=[(i.nome,i.fecha()) for i in I]+[('obj-vida',objeto('rubi')),('obj-mana',objeto('safira'))];C=9;S=Image.new('RGBA',(C*N,-(-len(P)//C)*N));pos={}
 for k,(n,im) in enumerate(P): x,y=k%C*N,k//C*N;S.paste(im,(x,y));pos[n]=[x,y]
 usados={v for t in TECLAS.values() for v in t.values()}|set(GERAL.values())|set(ITENS.values());falta=usados-set(pos);assert not falta,falta
 b=io.BytesIO();S.save(b,'WEBP',lossless=True,quality=100,method=6);src='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
 open(os.path.join(AQUI,'..','..','icones-art.js'),'w',encoding='utf8').write('// Gerado por arte/ui/icones-habilidade.py.\nconst ICONES='+json.dumps({'src':src,'n':N,'pos':pos,'teclas':TECLAS,'geral':GERAL,'itens':ITENS},separators=(',',':'),ensure_ascii=False)+';\n')
 if len(sys.argv)>1:
  e=5;o=Image.new('RGB',(C*(N*e+8),-(-len(P)//C)*(N*e+8)),(46,36,34))
  for k,(n,im) in enumerate(P): q=im.resize((N*e,N*e),Image.NEAREST);o.paste(q,(k%C*(N*e+8)+4,k//C*(N*e+8)+4),q)
  o.save(sys.argv[1])
 print(len(P),'ícones',S.size,len(src)//1024,'KB')
