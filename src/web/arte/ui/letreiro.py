# Letreiro da tela de entrada em pixel art. A base é o letreiro dourado antigo (arte/fontes/letreiro-base.webp): daqui sai só o contorno das letras;
# o volume, a luz e as cores são do kit de ferro e ouro (relevo.py). 1 pixel daqui = 1 pixel de arte; a tela mostra em 2x (1,5x no celular).
# Uso: python3 -I arte/ui/letreiro.py [pasta da prévia]  → grava arte/entrada/letreiro.webp (tira vertical: quadro parado e o brilho passando).
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from relevo import *
W,H,QUADROS=240,70,12 # quadro do letreiro na arte e tamanho da tira
LARG,X0,Y0=234,3,1    # largura das letras dentro do quadro e folga do contorno
OURO,SAF=RAMPA['ouro'],RAMPA['safira']
def dist(m,R):
 # Distância de cada ponto de dentro até a borda, exata até R (colunas primeiro, linhas depois).
 h,w=m.shape;g=np.full((h,w),R*1.);q=np.where(m,R*1.,0)
 for d in (range(h),range(h-1,-1,-1)):
  k=np.zeros(w)
  for y in d: k=np.where(m[y],np.minimum(k+1,R),0);q[y]=np.minimum(q[y],k)
 o=np.full((h,w),R*R*1.);p=np.pad(q,((0,0),(R,R)))
 for d in range(-R,R+1): o=np.minimum(o,d*d+p[:,R+d:R+d+w]**2)
 return np.sqrt(o)
def reduz(a,w,h):
 return np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((w,h),Image.BOX)).astype(float)
def base():
 im=np.asarray(Image.open(os.path.join(AQUI,'..','fontes','letreiro-base.webp')).convert('RGBA')).astype(float);a=im[33:356,13:1212]
 r,g,b=a[...,0],a[...,1],a[...,2];ouro=(a[...,3]>128)&(a[...,:3]@[.299,.587,.114]>60)&(r>b) # só o metal: sem a borda escura e sem a pedra azul
 # Tapa os riscos escuros de dentro das letras (reflexo da base): ponto sem metal com metal em volta por quase todos os lados.
 for R,k in((2,.6),(5,.62),(8,.66)):
  s=np.pad(ouro.astype(float),((R+1,R),(R+1,R))).cumsum(0).cumsum(1);n=2*R+1;ouro|=(s[n:,n:]-s[:-n,n:]-s[n:,:-n]+s[:-n,:-n])/n/n>k
 return ouro
M=base();E=M.shape[1]/LARG;h=round(M.shape[0]/E)
f=reduz(M*255.,LARG,h)/255;letra=f>.5
# Bisel: duas faces lisas que se encontram no fio do meio da haste, como letra talhada em metal.
D=dist(M,60);gy,gx=np.gradient(D);n=np.hypot(gx,gy)+1e-6;face=np.where(D>1,(-gx/n*-.5+-gy/n*-.86),0) # +1 = face virada para a luz (cima e esquerda)
fio=np.clip(D/14,0,1);S=reduz(np.where(M,face,0),LARG,h)/np.maximum(f,.2);P=reduz(np.where(M,D,0),LARG,h)/np.maximum(f,.2)/E
yy=np.mgrid[0:h,0:LARG][0]/h
v=3.85+2.15*np.clip(S,-1,1)-1.9*(yy-.42)+np.where(P>2.6,.3,0)
tom=np.clip(np.round(v),1,6).astype(int)
def viz(m): p=np.pad(m,1);return p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:] # cima, baixo, esquerda, direita
c,b,e,d=viz(letra);p=np.pad(letra,1);letra&=~(~c&~e&~d&p[2:,:-2]&p[2:,2:]) # calombo de 1 px
c,b,e,d=viz(letra);topo=letra&~c;pe=letra&~b
tom=np.where(topo,np.maximum(tom,6),tom);tom=np.where(pe&~topo,np.minimum(tom,2),tom)
# Tira ponto solto: tom que nenhum vizinho tem vira o do vizinho mais parecido.
for _ in range(2):
 t=np.where(letra,tom,-9);V=viz(t+9);V=[k-9 for k in V];so=letra&~np.any([k==tom for k in V],0)&~topo
 tom=np.where(so,np.round(np.median([np.where(k<0,tom,k) for k in V],0)).astype(int),tom)
def quadro(brilho=None,pedra=0):
 o=np.zeros((H,W,4),np.uint8);L=np.zeros((H,W),bool);L[Y0:Y0+h,X0:X0+LARG]=letra;T=np.zeros((H,W),int);T[Y0:Y0+h,X0:X0+LARG]=tom
 # Espessura: 2 px de ouro velho para baixo, e o contorno escuro em volta de tudo.
 parede=np.zeros_like(L)
 for k in(1,2): parede[k:]|=L[:-k]
 parede&=~L;corpo=L|parede;q=np.zeros_like(L)
 for a in viz(corpo): q|=a
 fora=q&~corpo;baixo=np.zeros_like(L);baixo[1:]=corpo[:-1]|fora[:-1];o[(baixo|fora)&~corpo]=(6,5,10,255)
 o[parede,:3]=OURO[1];o[parede,3]=255;p1=np.zeros_like(L);p1[1:]=L[:-1];o[parede&p1,:3]=OURO[2]
 Y,X=np.mgrid[0:H,0:W]
 if brilho is not None:
  u=X+Y*.6-brilho;T=np.where(L&(abs(u)<4.5),np.minimum(T+2,7),np.where(L&(abs(u)<8.5),np.minimum(T+1,7),T))
 o[L,:3]=OURO[T[L]];o[L,3]=255
 # A pedra: losango de safira com quatro facetas e engaste de ouro.
 cx,cy=X0+round(.4945*LARG),Y0+round(.8125*h)
 for y in range(-7,8):
  for x in range(-6,7):
   m=abs(x)/5.2+abs(y)/6.4
   if m<=1:
    k=(5 if x<=0 else 3) if y<0 else (3 if x<0 else 1)
    if m<.34:k=5 if y<1 else 4
    if m>.8:k=max(0,k-2)
    if (x,y) in((-1,-2),(-1,-3),(0,-3)):k=7
    o[cy+y,cx+x]=(*SAF[min(7,k+pedra)],255)
   elif m<=1.32: o[cy+y,cx+x]=(*OURO[6 if y<0 and x<=0 else 5 if y<0 else 4 if x<0 else 3],255)
   elif m<=1.55 and not L[cy+y,cx+x]: o[cy+y,cx+x]=(6,5,10,255)
 return Image.fromarray(o)
if __name__=='__main__':
 passo=(W+H*.6+20)/(QUADROS-1);T=[quadro()]+[quadro(-10+passo*(i+.5),(0,0,0,0,1,2,2,1,0,0,0)[i]) for i in range(QUADROS-1)]
 fita=Image.new('RGBA',(W,H*QUADROS))
 for i,q in enumerate(T): fita.paste(q,(0,H*i))
 fita.save(os.path.join(AQUI,'..','entrada','letreiro.webp'),lossless=True,quality=100,method=6);print(h,len(T[0].getcolors(999)),os.path.getsize(os.path.join(AQUI,'..','entrada','letreiro.webp')))
 if len(sys.argv)>1:
  os.makedirs(sys.argv[1],exist_ok=True);T[0].save(os.path.join(sys.argv[1],'letreiro-1x.png'));amplia(T[0],4).save(os.path.join(sys.argv[1],'letreiro-4x.png'));amplia(fita,2).save(os.path.join(sys.argv[1],'letreiro-tira.png'))
