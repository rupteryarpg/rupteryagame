"""Ícones que a régua reprovou (23/12/2026), refeitos com volume no padrão da folha original. Uso:
  python3 refeitos.py [prova.png]     grava refeitos.png e refeitos.json (ids na ordem); a prova põe o antigo em cima e o novo embaixo
  python3 refeitos.py --cola          cola na folha de armory.js e armory.css, cada um na casa que já tem"""
import sys,os,io,re,json,base64
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from entalhe import *
from remodela import remodela,original,RAMPAS
from auxiliares import cruz
g=np.random.default_rng(7);GRAO=np.kron(g.standard_normal((64,64)),np.ones((4,4)))[:N,:N]
def veio(u,w,f=1.7,k=.05):return k*np.sin(u*f+np.sin(w*2.1)*1.4)+k*.7*np.sin(u*.63+w*3)
# --- aljava: tubo de couro com costura, dois aros de metal, brasão e quatro flechas ---------------------------------------
def aljava(couro,pena,metal,gema,haste='madeira'):
    i=Peca();a,b=(8.6,28.2),(17.4,11.6);u,w,L=eixo(a,b);ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L
    P=[(12.6,9.6),(6.6,12.6),(3.4,20.4),(6.2,26.4)];q=np.linspace(0,1,15);B=lambda k:(1-q)**3*P[0][k]+3*(1-q)**2*q*P[1][k]+3*(1-q)*q*q*P[2][k]+q**3*P[3][k];xs,ys=B(0),B(1);pp=None  # correia rente ao tubo
    for k in range(14):mm,zz,uu,ww=cano((xs[k],ys[k]),(xs[k+1],ys[k+1]),.85);pp=i.poe(mm,zz-5,couro,-.05,parte=pp)
    for k,(o,alt,v) in enumerate(((-3.5,11.2,-.05),(3.8,9.4,-.02),(-1.3,13.4,.02),(1.4,11.8,.04))):              # flechas, da de trás para a da frente
        p=(b[0]-uy*o,b[1]+ux*o);q2=(p[0]+ux*alt+(-uy)*o*.42,p[1]+uy*alt+ux*o*.42);mm,zz,uu,ww=cano(p,q2,.6);i.poe(mm,zz-3+k*.7,haste)
        c=np.clip((uu-(alt-7))/7,0,1);larg=np.where(c<.25,c*7.4,1.85)*np.where(uu>alt-.9,.5,1);f=(uu>alt-7)&(uu<=alt+.4)&(np.abs(ww)<=larg);i.poe(f,-2.4+k*.7+.5*np.abs(ww),pena,v+.10-.20*(np.abs(ww)<.3)-.12*(((uu+np.abs(ww)*.9)%1.5)<.42)+.16*(ww<0))
    r=4.1+1.1*np.clip(u/L,0,1);corpo=(u>=0)&(u<=L)&(np.abs(w)<=r);zc=np.sqrt(np.maximum(0,r*r-w*w));t=.03*GRAO-.22*((np.abs(w-1.6)<.22)&(((u*.9)%1.3)<.75))
    p=i.poe(corpo,zc,couro,t);fundo=((u/1.4)**2+(w/3.9)**2<=1)&(u<0);i.poe(fundo,zc*.4,couro,-.2,parte=p)
    for u0,h,e in ((.6,1.9,.5),(L*.5,1.1,.3),(L-3,2.7,.6)):
        k=(u>=u0)&(u<=u0+h)&(np.abs(w)<=r+e);d=np.minimum(u-u0,u0+h-u);i.poe(k,np.sqrt(np.maximum(0,(r+e)**2-w*w))+.5+np.minimum(d,.5),metal if h>1.5 else couro,(-.2*((np.abs(((w+20)%2.6)-1.3)<.35)&(np.abs(u-u0-h/2)<.4)) if h>1.5 else -.12),brilho=.45 if h>1.5 else .1)
    k=(np.abs(u-L)<=1.1*np.sqrt(np.maximum(0,1-(w/4.8)**2)));i.poe(k&(u>L-.1),3,'sombra',-.25)                  # boca
    cx,cy=a[0]+ux*(L*.5+.5)+uy*.9,a[1]+uy*(L*.5+.5)-ux*.9;mm,zz=bola(cx,cy,2.4);i.poe(mm,zz+5.2,metal,brilho=.5);mm,zz=bola(cx,cy,1.4);i.poe(mm,zz+7,gema,.12,brilho=.9);return i.imagem()
# --- livro: capa em perspectiva, folhas, lombada com nervuras, cantoneiras, gema e fecho ---------------------------------
def livro(capa,metal,gema,risco=.22):
    i=Peca();P=[(8.2,3.8),(24.4,2.4),(27.4,23.6),(10.8,26.6)];C=np.array(P)
    q=[(8.4,6),(26.4,4.6),(29.2,25.8),(12,29.4),(9.6,27)];m,d=poli(q);i.poe(m,-3+chanfro(d,.8,.8),capa,-.16)                      # contracapa
    m,d=poli([(10.8,26),(27.2,23),(28.4,25),(12.4,28.4)]);uu=(Y-26-(X-10.8)*-.18);i.poe(m,-1.4,'papel',.22-.30*((uu%1.0)<.34))  # folhas embaixo
    m,d=poli([(24.6,3.6),(26,5),(28.6,25),(27.2,23.4)]);i.poe(m,-1.2,'papel',.12-.26*(((X-Y*.13)%.9)<.34))                      # folhas do lado
    m,d=poli(P);t=.025*GRAO-risco*((d>2.3)&(d<2.85))-.10*((d>3.4)&(d<3.7));capap=i.poe(m,1.5+chanfro(d,1.1,.9),capa,t)
    mm,zz,uu,ww=cano((8.4,3.9),(11,26.5),1.9);i.poe(mm,zz+1.9,capa,.02)                                                           # lombada
    for v in (4.2,11,18):k=mm&(np.abs(uu-v)<.85);i.poe(k,zz+2.9,metal,brilho=.4)
    for (cx,cy),(sx,sy) in zip(P,((1,1),(-1,1),(-1,-1),(1,-1))):                                                                 # cantoneiras
        if sx>0:continue
        m2,d2=poli([(cx,cy),(cx+sx*5.2,cy+(-.09*5.2*sx if True else 0)),(cx+sx*.7*(-1 if False else 1),cy+sy*5.4)]);i.poe(m2&m,3.4+chanfro(d2,.8,.7),metal,brilho=.6)
    cx,cy=C.mean(0)+(.7,.2);mm,zz=anel(cx,cy,4.7,1.05);i.poe(mm,zz+2.8,metal,brilho=.6);mm,zz=bola(cx,cy,3.7);i.poe(mm,zz+2.6,gema,.02+.22*np.exp(-((X-cx-1.4)**2+(Y-cy-1.5)**2)/2.2),brilho=1.1)
    for an in (0,90,180,270):
        r=np.deg2rad(an+4);px,py=cx+np.cos(r)*6.7,cy+np.sin(r)*6.7;mm,zz=bola(px,py,1.05);i.poe(mm&m,zz+3,metal,brilho=.6)
    m2,d2=poli([(25,11.6),(28.6,11.2),(29,15),(25.5,15.4)]);i.poe(m2,3.8+chanfro(d2,.9,.9),metal,-.2*(np.hypot(X-27,Y-13.3)<.7),brilho=.5);return i.imagem()
# --- orbe: vidro com luz por dentro, presa em garras ----------------------------------------------------------------------
def orbe(cor,metal,gema=None):
    i=Peca();cx,cy,r=16,12.6,10
    m,z=anel(16,27,7.4,1.5,1.9);i.poe(((X-16)/8.8)**2+((Y-26.9)/2.9)**2<=1,np.sqrt(np.maximum(0,1-((Y-26.9)/2.9)**2))*2.6,metal,brilho=.5)
    m2,d2=poli([(11,24),(21,24),(23.4,26.4),(8.6,26.4)]);i.poe(m2,2.9+chanfro(d2,1,.8),metal,brilho=.5);mm,zz=bola(16,25.4,1.7);i.poe(mm,zz+3.6,gema or cor,.12,brilho=1)
    mm,zz=bola(cx,cy,r);dx,dy=X-cx,Y-cy;an=np.arctan2(dy,dx);ra=np.hypot(dx,dy)/r
    t=.34*np.exp(-((dx-3.6)**2+(dy-4.2)**2)/13)-.10*np.exp(-((dx+1)**2+(dy+1)**2)/30)+.10*np.sin(an*2+ra*7.5)*(ra<.86)*(ra>.12)-.16*(ra>.9)
    i.poe(mm,zz+4,cor,t,brilho=.4);k=((X-11.6)/2.3)**2+((Y-7.6)/1.5)**2<=1;i.poe(k,14.5,cor,.9,luz=True);i.poe(np.hypot(X-8.9,Y-11)<.75,14.5,cor,.8,luz=True)
    for pts in (((8.4,25.4),(5.9,20.6),(6.6,15.6)),((23.6,25.4),(26.1,20.6),(25.4,15.6)),((16,24.6),(16,21.8),(16,19.4))):       # garras
        pp=None
        for q,(a,b) in enumerate(zip(pts,pts[1:])):mm,zz,uu,ww=cano(a,b,1.45-.35*q,1.1-.5*q);pp=i.poe(mm,zz+13,metal,brilho=.5,parte=pp)
        mm,zz=bola(*pts[1],1.12);i.poe(mm,zz+13,metal,brilho=.5,parte=pp)
    return i.imagem()
# --- bastão de monge: vara com veio, empunhadura enrolada e ponteiras -----------------------------------------------------
def bastao(vara,metal,punho,tipo=None,gema=None):
    i=Peca();a,b=(4.2,28.2),(27.6,4.8);m,z,u,w=cano(a,b,1.75);L=eixo(a,b)[2];t=veio(u,w)
    if tipo=='bambu':
        no=np.minimum.reduce([np.abs(u-v) for v in (6.2,12.4,20.8,27)]);m=(u>=0)&(u<=L)&(np.abs(w)<=1.8+.5*(no<.6));z=np.sqrt(np.maximum(0,2.3**2-w*w));t=-.30*((no>.55)&(no<1.05))+.12*(no<.5)
        for (px,py),(qx,qy) in (((10,21.6),(5.2,16.8)),((21.8,11.2),(27.2,14.4))):
            mm,zz,uu,ww=cano((px,py),(qx,qy),1.7);l=np.hypot(qx-px,qy-py);i.poe((uu>=0)&(uu<=l)&(np.abs(ww)<=1.75*np.sin(np.pi*np.clip(uu/l,0,1))**.7),2.6-.5*np.abs(ww),'verde',.08-.25*(np.abs(ww)<.25))
    if tipo=='racha':t=t+.0;fenda=np.abs(w-.9*np.sin(u*.9))<.34
    p=i.poe(m,z,vara,t)
    if tipo=='racha':i.poe(m&fenda,z+.3,gema,.42,luz=True,parte=p)
    m2=(u>=11.2)&(u<=20.6)&(np.abs(w)<=2.35);i.poe(m2,np.sqrt(np.maximum(0,2.35**2-w*w))+.5,punho,-.30*(((u+w*.9)%2.1)<.55),brilho=.1)
    for u0 in (10.4,20.4):k=(u>=u0)&(u<=u0+1.1)&(np.abs(w)<=2.6);i.poe(k,np.sqrt(np.maximum(0,2.6**2-w*w))+.8,metal,brilho=.5)
    for u0,s in ((0,1),(L-3.8,-1)):
        k=(u>=u0-.2)&(u<=u0+4)&(np.abs(w)<=2.45);i.poe(k,np.sqrt(np.maximum(0,2.45**2-w*w))+.6,metal,-.26*(np.abs(u-(u0+(2.9 if s>0 else .9)))<.3),brilho=.6)
    for (px,py) in (a,b):
        if tipo=='argola' and px>20:continue
        if tipo=='garra' and px>20:continue
        if tipo in('cristal','racha'):
            d=1 if px>20 else -1;m2,d2=poli([(px-d*1.2-1.6,py+d*1.2-1.6),(px+d*3.1,py-d*3.1),(px-d*1.2+1.6,py+d*1.2+1.6)]);i.poe(m2,2+chanfro(d2,1.2,1.4),gema,.10+.22*((X-px)+(Y-py)<0),brilho=.7);continue
        mm,zz=bola(px,py,2.3);i.poe(mm,zz+1.6,metal,brilho=.8)
    if tipo=='argola':                                                                                                               # cajado de peregrino: aro com argolas
        mm,zz=anel(25.2,7,4.9,1.05);i.poe(mm,zz+2,metal,brilho=.6);mm,zz=bola(25.2,1.9,1.3);i.poe(mm,zz+3,metal,brilho=.7)
        for cx,cy in ((20.4,10.6),(23.4,13),(29.2,10.4)):mm,zz=anel(cx,cy,1.9,.62);i.poe(mm,zz+3.6,metal,.05,brilho=.6)
        mm,zz=bola(25.2,7,1.7);i.poe(mm,zz+1,gema,.1,brilho=1)
    if tipo=='garra':                                                                                                                # Azgarath: brasa presa em três garras
        mm,zz=bola(26.4,5.8,3.4);i.poe(mm,zz+2,gema,.10+.2*np.exp(-((X-27.4)**2+(Y-6.8)**2)/3),brilho=.8)
        for p0,p1 in (((23.2,7),(23.8,2.6)),((25.4,9.2),(29.8,8.4)),((24,8.6),(26.8,5.2))):mm,zz,uu,ww=cano(p0,p1,1.1,.4);i.poe(mm,zz+5,metal,brilho=.5)
    return i.imagem()
# --- contas de oração: cada conta é uma esfera, três de metal, pingente ----------------------------------------------------
def contas(cor,metal,pingente,borla,forma='cruz'):
    i=Peca();cx,cy,rx,ry=16,12.2,9.7,9.3;m,z=anel(cx,cy,rx,.6,ry);i.poe(m,z-3,borla,-.1);n=15
    for k in range(n):
        an=np.pi/2+2*np.pi*(k+.5)/n;px,py=cx+np.cos(an)*rx,cy+np.sin(an)*ry;me=k in(3,7,11);r=2.55 if me else 2.28;mm,zz=bola(px,py,r)
        t=-.28*(np.abs((X-px)*-np.sin(an)+(Y-py)*np.cos(an))<.28)*(np.hypot(X-px,Y-py)<r*.9)*(0 if not me else 1)+.02*GRAO;i.poe(mm,zz+(1.6 if me else 1)+.02*k,metal if me else cor,t,brilho=.7)
    mm,zz=bola(16,22.4,2.1);i.poe(mm,zz+3.4,metal,brilho=.8)
    if forma=='cruz':
        for a,b in (((16,23.6),(16,30.2)),((12.9,26.4),(19.1,26.4))):mm,zz,uu,ww=cano(a,b,1.12);i.poe(mm,zz+2.6,pingente,.05,brilho=.6,parte=99)
    else:
        for o in (-1.5,0,1.5):mm,zz,uu,ww=cano((16+o*.5,24),(16+o*1.35,30.4),.95);i.poe(mm,zz+2.2,borla,.04-.2*(uu>5.6),parte=None)
        k=(np.abs(Y-25)<.7)&(np.abs(X-16)<1.9);i.poe(k,4,metal,brilho=.5)
    return i.imagem()
# --- cetros e báculos -------------------------------------------------------------------------------------------------------
def cabo(i,mat,metal,a=(4.6,28),b=(19.6,13),r=1.35):
    m,z,u,w=cano(a,b,r);L=eixo(a,b)[2];i.poe(m,z,mat,veio(u,w,1.7,.04) if mat in('madeira','couro','terra') else 0,brilho=.4)
    for v in (5.2,6.9,14,15.7):k=(np.abs(u-v)<.6)&(np.abs(w)<=r+.75);i.poe(k,np.sqrt(np.maximum(0,(r+.75)**2-w*w))+.4,metal,brilho=.5)
    mm,zz=bola(*a,2.35);i.poe(mm,zz+1,metal,brilho=.8);k=(u>=L-1.8)&(u<=L+.8)&(np.abs(w)<=r+1.5);i.poe(k,np.sqrt(np.maximum(0,(r+1.5)**2-w*w))+.6,metal,brilho=.6)
def estrela(cx,cy,R0,r0,n,rot=0):return poli([(cx+np.cos(rot+np.pi*k/n)*(R0 if k%2==0 else r0),cy+np.sin(rot+np.pi*k/n)*(R0 if k%2==0 else r0)) for k in range(2*n)])
def cetro(tipo,mat,metal,cor,luz='luz'):
    i=Peca();c=(22.6,9.4);cabo(i,mat,metal)
    if tipo=='cruz':
        for a,b in (((22.6,2.4),(22.6,16.4)),((15.8,9.2),(29.4,9.2))):
            mm,zz,uu,ww=cano(a,b,1.5);i.poe(mm,zz+1.6,metal,brilho=.5,parte=90)
        for q in ((22.6,2.6),(22.6,16),(16,9.2),(29.2,9.2)):mm,zz=bola(*q,1.95);i.poe(mm,zz+1.8,metal,brilho=.8,parte=90)
        mm,zz=anel(22.6,9.2,4.3,.8);i.poe(mm,zz+1,metal,brilho=.5);mm,zz=bola(22.6,9.2,2.5);i.poe(mm,zz+3.4,cor,.12,brilho=1.1)
    if tipo=='pavao':
        for k in range(5):
            an=np.deg2rad(-162+k*36);px,py=c[0]+np.cos(an)*6.1,c[1]+np.sin(an)*6.1;mm,zz=bola(px,py,2.7);i.poe(mm,zz+.5+.1*k,cor,.02,brilho=.4);mm,zz=bola(px,py,1.3);i.poe(mm,zz+3,'azul',.05,brilho=.6);i.poe(np.hypot(X-px,Y-py)<.55,6,metal,.2)
        mm,zz=anel(c[0],c[1],4.4,1.0);i.poe(mm,zz+3,metal,brilho=.6);mm,zz=bola(*c,3.6);i.poe(mm,zz+3.4,cor,.10+.24*np.exp(-((X-c[0]-1.3)**2+(Y-c[1]-1.4)**2)/3),brilho=1.1)
    if tipo=='mar':
        mm,zz=bola(*c,5.6);dx,dy=X-c[0],Y-c[1];t=.26*np.exp(-((dx-2)**2+(dy-2.2)**2)/5)+.13*np.sin(dy*1.9+np.sin(dx*1.2)*1.2);i.poe(mm,zz+2.4,cor,t,brilho=.8)
        for pts in (((18,13),(16.2,8.4),(18.4,3.4)),((20.4,15.4),(26,16.6),(30,13))):
            pp=None
            for a,b in zip(pts,pts[1:]):mm,zz,uu,ww=cano(a,b,1.35,.8);pp=i.poe(mm,zz+5,metal,brilho=.6,parte=pp)
            mm,zz=bola(*pts[1],1.3);i.poe(mm,zz+5,metal,brilho=.6,parte=pp)
        mm,zz=bola(29.4,3.4,1.6);i.poe(mm,zz+2,cor,.2,brilho=1)
    if tipo=='vigia':                                                                                                                # cajado curvo com lanterna no miolo
        pts=[(19.4,13.2),(17.6,8),(19.6,3.9),(24,2.8),(28,5.6),(28.2,10.4),(24.8,13)];pp=None
        for q,(a,b) in enumerate(zip(pts,pts[1:])):
            r=1.75-.13*q;mm,zz,uu,ww=cano(a,b,r,r-.13);pp=i.poe(mm,zz+1.4,metal,brilho=.55,parte=pp);mm,zz=bola(*b,r-.1);i.poe(mm,zz+1.4,metal,brilho=.55,parte=pp)
        mm,zz=bola(23,8,2.9);i.poe(mm,zz+2,cor,.16+.25*np.exp(-((X-23.8)**2+(Y-8.9)**2)/2.4),brilho=1.1);mm,zz=anel(23,8,3.1,.5);i.poe(mm,zz+4,metal,-.05,brilho=.4)
    if tipo=='sol':
        m,d=estrela(c[0],c[1],8.6,5.2,12,.13);i.poe(m,.8+chanfro(d,1.6,1.4),metal,.04,brilho=.5);mm,zz=anel(c[0],c[1],4.9,.85);i.poe(mm,zz+2.2,metal,-.06,brilho=.5);mm,zz=bola(*c,4.2);i.poe(mm,zz*.8+2.6,cor,.14,brilho=.9)
    if tipo=='astro':
        m,d=estrela(c[0],c[1],8.8,2.5,4,0);i.poe(m,1.4+chanfro(d,1.8,2.2),cor,.10,brilho=.8);m,d=estrela(c[0],c[1],5.8,2.3,4,np.pi/4);i.poe(m,1+chanfro(d,1.4,1.4),cor,-.04,brilho=.6)
        mm,zz=anel(c[0],c[1],5.1,.62);i.poe(mm,zz+.4,metal,.02,brilho=.6);mm,zz=bola(*c,2.5);i.poe(mm,zz+3,luz,.2,brilho=.9)
    return i.imagem()
# --- relicário: lanterna de quatro colunas com chama ----------------------------------------------------------------------
def relicario(metal,luz,detalhe=None):
    i=Peca();detalhe=detalhe or metal;mm,zz=anel(16,4.6,2.9,.95);i.poe(mm,zz-1,metal,brilho=.6)
    m,d=poli([(6.2,13),(12.6,7.4),(19.4,7.4),(25.8,13)]);i.poe(m,2.4+chanfro(d,2.4,2.2),metal,-.16*(np.abs(((X-16)/(Y-3.5))*9%2.4-1.2)<.22),brilho=.4)
    mm,zz=bola(16,7.4,2.1);i.poe(mm,zz+3,detalhe,.06,brilho=.8)
    v=(X>8.4)&(X<23.6)&(Y>13)&(Y<25.4);dx,dy=X-16,(Y-20.4);ch=np.abs(dx)<=2.9*np.clip((dy+6.2)/5.5,0,1)**.8*np.clip((4.2-dy)/2.6,0,1)
    i.poe(v,0,luz,.02+.46*np.exp(-(dx**2/16+dy**2/20)),luz=True);i.poe(v&ch,.3,luz,.72-.25*(np.hypot(dx,dy-2.2)<1.2),luz=True)
    for cx,r in ((8.6,1.25),(12.9,.72),(19.1,.72),(23.4,1.25)):mm,zz,uu,ww=cano((cx,13),(cx,25.6),r);i.poe(mm,zz+1.6,metal,brilho=.5)
    mm,zz,uu,ww=cano((8.6,19.2),(23.4,19.2),.55);i.poe(mm&(np.abs(X-16)>3.3),zz+1.4,metal,-.05)
    for y,x0,r in ((13.4,5.4,1.45),(26,6.2,1.55),(28.7,4.9,1.45)):mm,zz,uu,ww=cano((x0,y),(32-x0,y),r);i.poe(mm,zz+2.6,metal,-.14*((uu%3.1)<.45)*(y>20),brilho=.5)
    for x in (6,26):mm,zz=bola(x,13.4,1.7);i.poe(mm,zz+3.2,detalhe,.04,brilho=.8)
    return i.imagem()
# --- troféus e insígnias ---------------------------------------------------------------------------------------------------
def medalha():
    i=Peca()
    for a,b,k in (((8.2,2.4),(17.4,15),0),((23.8,2.4),(14.6,15),1)):
        m,z,u,w=cano(a,b,3);i.poe(m,1+k*.8-np.abs(w)*.08,'rubro',.10+.06*(u%2.2<1.1)-.05);i.poe(m&(np.abs(w)<.85),1.6+k*.8,'ouro',.1)
    mm,zz=anel(16,20.6,8,1.6);i.poe(mm,zz+3,'ouro',-.14*(((np.arctan2(Y-20.6,X-16)*12/np.pi)%2)<.7),brilho=.6);mm,zz=bola(16,20.6,7.4);i.poe(mm,zz*.22+2.6,'aco',.05,brilho=.5)
    for a,b,r in (((16,15.4),(16,25.8),.95),((12.8,23),(19.2,23),.8)):mm,zz,uu,ww=cano(a,b,r);i.poe(mm,zz+5.2,'ouro',.05,brilho=.6,parte=80)
    m,d=poli([(16,13.6),(17.7,17.6),(14.3,17.6)]);i.poe(m,5.6+chanfro(d,.7,.6),'ouro',.1,brilho=.6,parte=80);mm,zz=bola(16,11.6,2);i.poe(mm,zz+4,'ouro',brilho=.8);return i.imagem()
def distintivo():
    i=Peca();m,d=poli([(6,4.4),(16,2.6),(26,4.4),(27,15),(22.6,24),(16,29.6),(9.4,24),(5,15)]);i.poe(m,chanfro(d,1.6,2),'bronze',.02,brilho=.5);i.poe(m&(d>2.3),1.2+chanfro(d-2.3,1,.4),'ferro',.05*GRAO*.6-.05,brilho=.3)
    for s in (-1,1):                                                                                                                  # focinho de kobold: orelhas, olhos e presas
        m2,d2=poli([(16+s*2.4,9.4),(16+s*8,7),(16+s*6.4,13.4)]);i.poe(m2,3+chanfro(d2,1,1),'bronze',.04,brilho=.4);mm,zz=bola(16+s*2.9,13,1.35,1.0);i.poe(mm,zz+7,'brasa',.35,luz=True)
        m2,d2=poli([(16+s*1.2,19.4),(16+s*3.7,19),(16+s*2.8,24.6)]);i.poe(m2,7+chanfro(d2,.8,.8),'osso',.08,brilho=.4)
    m2,d2=poli([(11,10),(21,10),(22,14.4),(19.2,20.6),(12.8,20.6),(10,14.4)]);i.poe(m2,3.4+chanfro(d2,2.2,2.2),'bronze',-.04+.03*GRAO,brilho=.3);mm,zz=bola(16,17.4,2,1.3);i.poe(mm,zz+5.4,'terra',-.05)
    for q in ((8.4,7),(23.6,7),(16,26.4)):mm,zz=bola(*q,1.05);i.poe(mm,zz+2,'ouro',brilho=.9)
    return i.imagem()
def idolo():
    i=Peca();m,z,u,w=cano((16,29.4),(16,8),7.2,6.4);sulco=-.20*((np.abs(w-3.9+.5*np.sin(u*.7))<.26)|(np.abs(w+4.6-.4*np.sin(u*.9))<.24));i.poe(m,z,'madeira',veio(w*2,u*.5,1.2,.05)+sulco+.02*GRAO)
    for s in (-1,1):                                                                                                                  # folhas da coroa
        for q,(px,py) in enumerate(((5,6.2),(9.4,2.4))):
            a=(16+s*2.2,9.6);b=(16+s*(16-px),py);mm,zz,uu,ww=cano(a,b,2);l=np.hypot(b[0]-a[0],b[1]-a[1]);i.poe((uu>0)&(uu<l)&(np.abs(ww)<2.5*np.sin(np.pi*np.clip(uu/l,0,1))**.75),8.5-q-.5*np.abs(ww),'verde',.10-.24*(np.abs(ww)<.27))
        mm,zz=bola(16+s*3.1,15.4,2.5,1.9);i.poe(mm,zz*.2+6.6,'terra',-.18);mm,zz=bola(16+s*3,15.5,1.45,1.15);i.poe(mm,zz+7.4,'jade',.5,luz=True)
        mm,zz,uu,ww=cano((16+s*.9,13.4),(16+s*6,11.8),1.15);i.poe(mm,zz+7.6,'madeira',.06)
    mm,zz=bola(16,5.4,2.6);i.poe(mm,zz+7,'rubro',.08,brilho=.8);m2,d2=poli([(14.6,15),(17.4,15),(18.4,20),(13.6,20)]);i.poe(m2,7+chanfro(d2,1.4,1.6),'madeira',.05)
    k=(np.abs(X-16)<4.2)&(np.abs(Y-23.4)<1.7);i.poe(k,7.2,'terra',-.2)
    for x in (12.6,14.9,17.1,19.4):m2,d2=poli([(x-.95,21.8),(x+.95,21.8),(x,24.4)]);i.poe(m2,8+chanfro(d2,.5,.4),'osso',.1)
    mm,zz,uu,ww=cano((7.6,28.6),(24.4,28.6),1.5);i.poe(mm,zz+5.5,'verde',.02+.10*GRAO*.6);return i.imagem()
def nucleo():
    i=Peca();cx,cy=16,16;an=np.arctan2(Y-cy,X-cx);ra=np.hypot(X-cx,Y-cy);b=12.3+.9*np.sin(an*3+.6)+.5*np.sin(an*5);m=ra<=b;z=np.sqrt(np.maximum(0,1-(ra/b)**2))*9
    i.poe(m,z,'verde',-.10+.40*np.exp(-((X-21)**2+(Y-22)**2)/30)-.12*np.exp(-((X-15)**2+(Y-14)**2)/26),brilho=.3);mm,zz=bola(15.2,16.6,5.6,5);i.poe(mm,9.2+zz*.3,'jade',-.12+.30*np.exp(-((X-16.8)**2+(Y-18.4)**2)/7),luz=True)
    mm,zz=bola(15,16.4,2.5);i.poe(mm,12+zz,'brasa',.18,brilho=.8,luz=True)
    for x,y,r in ((23.4,11,1.35),(21.4,24,1.1),(9.4,22.6,1.25),(24.8,18,.8)):mm,zz=anel(x,y,r,.42);i.poe(mm,14,'verde',.62,luz=True)
    i.poe(((X-10.6)/3)**2+((Y-8.6)/1.5)**2<=1,15,'verde',.95,luz=True);i.poe(np.hypot(X-7,Y-12.4)<.8,15,'verde',.8,luz=True);return i.imagem()
def flauta():
    i=Peca();alt=(23.4,20.6,17.8,15,12.4,9.8)
    for k,h in enumerate(alt):
        x=5.2+k*4.1;y0=4.6+k*.45;m,z,u,w=cano((x,y0),(x+.7,y0+h),2.05);i.poe(m,z,'bambu' if k%2 else 'creme',veio(u,w,.8,.03)-.28*(np.abs(u-h*.55)<.32),brilho=.35);k2=((X-x)/2.05)**2+((Y-y0)/.95)**2<=1;i.poe(k2,3,'terra',-.2);k3=k2&(((X-x)/1.25)**2+((Y-y0)/.5)**2>1);i.poe(k3,3.2,'creme',.28)
    for y,c in ((9.4,'rubro'),(14.6,'couro')):
        mm,zz,uu,ww=cano((2.8,y),(28.8 if y<12 else 22.4,y+1.4),1.3);i.poe(mm,zz+2.6,c,-.26*(((uu+ww)%1.7)<.45),brilho=.2)
    mm,zz=bola(28.4,10.9,1.8);i.poe(mm,zz+4,'ouro',brilho=.9);mm,zz,uu,ww=cano((28.6,12),(27.4,18.6),1.2,.5);i.poe(mm,zz+3,'rubro',.05);return i.imagem()
def olho(iris,esclera,veia,pupila=2.7,ri=5.9,fenda=False):
    i=Peca()
    for a,b,r in (((8.6,22.6),(4.4,28.2),1.7),((11.6,24.4),(9.8,29.8),1.3),((6.4,19),(2.6,22.4),1.2)):mm,zz,uu,ww=cano(a,b,r,r*.45);i.poe(mm,zz-1,veia,-.02-.16*((uu%1.8)<.5))
    mm,zz=bola(16.6,15,12);i.poe(mm,zz,esclera,-.02,brilho=.5)
    for a,b,c in (((5.4,13),(8.6,14.2),(10.4,12.8)),((7.4,21.2),(10.2,19.2),(11.8,20.4)),((9.6,5.4),(11.4,8.2),(13,8.4)),((21.6,25.6),(21.4,22.8),(22.8,21.6))):
        for p,q in ((a,b),(b,c)):m2,z2,uu,ww=cano(p,q,.42);i.poe(m2,zz+.2,veia,.12,luz=True)
    cx,cy=18.6,15.6;m2,z2=bola(cx,cy,ri);an=np.arctan2(Y-cy,X-cx);ra=np.hypot(X-cx,Y-cy)/ri;i.poe(m2,12+z2*.4,iris,-.04+.12*np.sin(an*11)*(ra>.4)+.26*np.exp(-((X-cx-1.8)**2+(Y-cy-2.2)**2)/6)-.26*(ra>.86),brilho=.2)
    k=(((X-cx)/1.15)**2+((Y-cy)/4.3)**2<=1) if fenda else np.hypot(X-cx,Y-cy)<=pupila;i.poe(k,15,'sombra',-.35,luz=True);i.poe(((X-cx+2.1)/1.45)**2+((Y-cy+2.5)/1.15)**2<=1,17,esclera,.95,luz=True);i.poe(np.hypot(X-cx-2,Y-cy-2.6)<.6,17,esclera,.5,luz=True);return i.imagem()
def ferradura():
    i=Peca();cx,cy=16,13.4;k=np.hypot((X-cx)/9.6,(Y-cy)/10.2);w=(k-1)*9.6;ab=(Y>cy+2)&(np.abs(X-cx)<4.2+(Y-cy)*.05);m=(np.abs(w)<=3.6)&(Y<25)&~ab&~((Y>cy+6)&(np.abs(X-cx)<3.4))
    i.poe(m,np.sqrt(np.maximum(0,3.6**2-w*w))*.55,'celeste',-.02,brilho=.6);i.poe(m&(np.abs(w)<.95),2.6,'azul',-.12)
    for an in np.deg2rad([-198,-168,-138,-90,-42,-12,18]):px,py=cx+np.cos(an)*9.6,cy+np.sin(an)*10.2;i.poe(np.hypot(X-px,Y-py)<.95,4,'ouro',.12,luz=True)
    for s in (-1,1):m2,d2=poli([(cx+s*4.6,23),(cx+s*11.2,22),(cx+s*11.6,26),(cx+s*5,27)]);i.poe(m2,2+chanfro(d2,1,1.1),'ouro',.02,brilho=.6)
    for s in (-1,1):                                                                                                                  # asa pequena de cada lado
        for q in range(3):mm,zz,uu,ww=cano((cx+s*(10.6),12.4+q*2.4),(cx+s*(14.8-q*.7),8.4+q*3),1.25,.5);i.poe(mm,zz+1.2-q*.3,'prata',.10)
    return i.imagem()
def crista():
    i=Peca();L=[((10,28),(5,21),(8,14),(4.6,8)),((13,28.6),(11.6,19),(14.6,11),(11.8,3)),((16.6,28.8),(18,20),(17,12.6),(20,4.4)),((20,28.4),(23.4,21),(21.8,15.4),(26.6,9.4)),((22.6,28),(27.6,23.4),(26.4,19.4),(29,16.4))]
    for k in (0,4,3,1,2):
        P=L[k];pp=None;t=np.linspace(0,1,26);B=lambda a,b,c,d:(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;xs=B(*[p[0] for p in P]);ys=B(*[p[1] for p in P])
        for q in range(25):
            r=3.5*(1-(q/25)**1.7)+.35;mm,zz,uu,ww=cano((xs[q],ys[q]),(xs[q+1]+1e-3,ys[q+1]),r);pp=i.poe(mm,zz+(2 if k in(1,2) else .5)+.1*k,'brasa',.10-.30*q/25+(.10 if k==2 else 0),parte=pp);mm,zz=bola(xs[q],ys[q],r);i.poe(mm,zz+(2 if k in(1,2) else .5)+.1*k,'brasa',.10-.30*q/25+(.10 if k==2 else 0),parte=pp)
    m,d=poli([(7,25.6),(16,27.6),(25,25.6),(23.6,30),(16,31),(8.4,30)]);i.poe(m,7+chanfro(d,1.2,1.4),'ouro',.02,brilho=.6);mm,zz=bola(16,28.8,1.7);i.poe(mm,zz+9,'rubi',.12,brilho=1);return i.imagem()
def cura(im,x,y):return cruz(im,x,y)
def paleta(im,n=15):
    """No máximo n cores, como a folha original: a mais rara entra na mais parecida."""
    a=np.array(im);v=a[...,3]>0;c,k=np.unique(a[v][:,:3],axis=0,return_counts=True);c=[tuple(map(int,q)) for q in c];k=dict(zip(c,map(int,k)));troca={}
    while len(k)>n:
        r=min((q for q in k if q!=tuple(map(int,FORA))),key=lambda q:k[q]);p=min((q for q in k if q!=r),key=lambda q:(q[0]-r[0])**2*.3+(q[1]-r[1])**2*.59+(q[2]-r[2])**2*.2);k[p]+=k.pop(r);troca[r]=p
    for y,x in zip(*np.where(v)):
        q=tuple(map(int,a[y,x,:3]))
        while q in troca:q=troca[q]
        a[y,x,:3]=q
    return Image.fromarray(a)
def casa(x,y,mapa):
    """Ícone da folha original (coluna, linha) com outros materiais: troféu do mesmo tipo sai do mesmo desenho."""
    from remodela import folha
    return remodela(folha()[0].crop((x*32,y*32,x*32+32,y*32+32)),mapa)
ITENS={
 'aljava-de-vigilmar':lambda:aljava('couro','rubro','aco','azul'),'aljava-de-sylvaren':lambda:aljava('couro_verde','creme','ouro','jade'),'aljava-de-azgarath':lambda:aljava('carmim','sol','ouro','brasa'),'aljava-das-rupturas':lambda:aljava('noite','roxo','prata','magenta'),
 'aljava-do-sol-nascente':lambda:aljava('bronze','luz','ouro','sol'),'aljava-do-oni':lambda:aljava('ferro','carmim','ouro','rubi','osso'),'aljava-da-cripta':lambda:aljava('pedra','jade','prata','verde','osso'),
 'grimorio-de-elarion':lambda:livro('couro','aco','azul'),'tomo-de-ossyr':lambda:livro('azul','prata','gelo'),'tomo-de-azgarath':lambda:livro('rubro','ouro','sol'),'codice-de-morvane':lambda:livro('sombra','aco','verde'),'tomo-da-aurora':lambda:livro('creme','ouro','sol',.3),
 'orbe-de-elarion':lambda:orbe('azul','aco'),'orbe-de-caelgard':lambda:orbe('gelo','prata','azul'),'orbe-do-ladrao-de-almas':lambda:orbe('roxo','ferro','magenta'),'orbe-de-solmere':lambda:orbe('sol','ouro','rubro'),'orbe-da-cripta':lambda:orbe('jade','pedra','verde'),
 'bastao-de-freixo':lambda:bastao('madeira','aco','couro'),'bastao-de-bambu':lambda:bastao('bambu','couro','rubro','bambu'),'cajado-dos-peregrinos':lambda:bastao('madeira','ouro','creme','argola','rubi'),'bastao-de-kharveth':lambda:bastao('pedra','bronze','carmim','racha','magenta'),
 'bastao-de-azgarath':lambda:bastao('carmim','ouro','terra','garra','brasa'),'bastao-das-rupturas':lambda:bastao('noite','prata','sombra','racha','roxo'),
 'contas-de-elarion':lambda:contas('madeira','ouro','ouro','rubro'),'contas-de-caelgard':lambda:contas('gelo','prata','celeste','azul'),'contas-da-aurora':lambda:contas('sol','ouro','luz','rubro'),'contas-da-forja':lambda:contas('brasa','bronze','ferro','carmim','borla'),
 'contas-do-oni':lambda:contas('carmim','ouro','osso','ferro','borla'),'contas-dos-esquecidos':lambda:contas('jade','prata','osso','sombra'),
 'cetro-das-novicas':lambda:cetro('cruz','madeira','prata','azul'),'cetro-de-hera':lambda:cetro('pavao','ouro','ouro','jade'),'cetro-das-mares':lambda:cetro('mar','prata','prata','azul'),'baculo-dos-vigias':lambda:cetro('vigia','couro','ouro','sol'),
 'baculo-da-aurora':lambda:cetro('sol','creme','ouro','luz'),'lumenar':lambda:cetro('astro','prata','ouro','celeste'),
 'relicario-de-elarion':lambda:relicario('aco','luz','ouro'),'relicario-da-aurora':lambda:relicario('ouro','celeste','rubro'),'relicario-da-fonte':lambda:cura(relicario('ouro','jade','prata'),25,25),'relicario-da-chama':lambda:cura(relicario('bronze','brasa','rubro'),25,25),
 'relicario-do-eclipse':lambda:cura(relicario('ferro','rubi','magenta'),25,25),'relicario-da-vigilia':lambda:cura(relicario('prata','gelo','jade'),25,25),
 'insignia-de-vigilmar':medalha,'insignia-kobold':distintivo,'idolo-de-sylvaren':idolo,'nucleo-de-ossyr':nucleo,'flauta-do-satiro':flauta,'olho-sepulcral':lambda:olho('roxo','osso','carmim'),'olho-do-ciclope':lambda:olho('sol','creme','rubro',2.4,6.8,True),
 'ferradura-celeste':ferradura,'crista-flamejante':crista,
 'escama-de-jade':lambda:casa(1,12,{'*':('jade',1.35,0)}),'presa-rubra':lambda:casa(2,12,{'*':('rubi',.72,-10)}),'nucleo-de-sangue':lambda:casa(6,12,{'*':('carmim',.92,0)}),'chifre-do-abismo':lambda:casa(9,12,{'*':('roxo',.80,-6)}),
 'anel-de-morvane':lambda:casa(3,8,{'cinza':('obsidiana',1.15,6),'azul':'roxo','ciano':'roxo'})}
if __name__=='__main__':
    im={k:paleta(f()) for k,f in ITENS.items()};ids=list(im);T=Image.new('RGBA',(32*len(ids),32))
    for n,k in enumerate(ids):T.paste(im[k],(32*n,0))
    T.save(os.path.join(AQUI,'refeitos.png'));json.dump(ids,open(os.path.join(AQUI,'refeitos.json'),'w'));print(len(ids),'ícones')
    if '--cola' in sys.argv:
        WEB=os.path.join(AQUI,'..','..');js=open(os.path.join(WEB,'armory.js'),encoding='utf8').read();css=open(os.path.join(WEB,'armory.css'),encoding='utf8').read()
        velho=re.search(r"base\.src='data:image/webp;base64,([^']+)'",js).group(1);vcss=re.search(r'\.kt-icon\{[^}]*?url\(["\']?data:image/webp;base64,([A-Za-z0-9+/=]+)',css).group(1) # vale a folha do armory.js; a do CSS sai igual
        F=Image.open(io.BytesIO(base64.b64decode(velho))).convert('RGBA');k=js.index('const sheet={');pos=json.loads(js[k+12:js.index('},anims=',k)+1])
        dono={}
        for q,c in pos.items():dono.setdefault(tuple(c),[]).append(q)
        for q,m in im.items():
            c=tuple(pos[q]);assert dono[c]==[q],(q,'divide a casa com',dono[c]);F.paste(m,(c[0]*32,c[1]*32))
        b=io.BytesIO();F.save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);novo=base64.b64encode(b.getvalue()).decode()
        open(os.path.join(WEB,'armory.js'),'w',encoding='utf8').write(js.replace(velho,novo));open(os.path.join(WEB,'armory.css'),'w',encoding='utf8').write(css.replace(vcss,novo));print('colados na folha',F.size)
    elif len(sys.argv)>1:
        c=16;l=(len(ids)+c-1)//c;P=Image.new('RGBA',(c*36,l*76),(46,33,24,255))
        for n,k in enumerate(ids):x,y=(n%c)*36+2,(n//c)*76+2;P.alpha_composite(original(k),(x,y));P.alpha_composite(im[k],(x,y+36))
        P.resize((P.width*3,P.height*3),Image.NEAREST).convert('RGB').save(sys.argv[1])
