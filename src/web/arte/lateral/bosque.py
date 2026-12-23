# Bosque de Sylvaren, refeito em 23/12/2026 no padrão dos trechos novos. 1: manhã dourada na Clareira, com a árvore-mãe, a cascata do
# arco-íris e o ídolo de pedra. 2: o fundo da mata, verde-azulado, com a árvore de rosto, os cogumelos gigantes e a ruína engolida.
# Moitas, flores e árvores pequenas são da folha do próprio bosque; o que é grande é desenhado aqui, na paleta dela.
# As dungeons usam fl, cogumelo, samambaia, orelhas, P_COPA e P_MATO: não mude o que eles devolvem.
import sys
from pecas import *
from pecas import _seixos
from ceus import *
from cnossos import Sitio,rodape_ruina,capim_da_frente
P_COPA=pal('1e1936 2a1f47 152d37 184641 146044 1f7a39 389137 57a727 7ac131 9ad927 c0e728 e4f52d')
P_COPA2=pal('17182f 1d2a40 173c46 18534a 1d6b4c 2f8450 4c9c52 75b85a a5d46c')
P_TRONCO=pal('1e1428 31203a 432334 5f3433 713446 864437 995232 b36c3b d88e51')
P_TRONCO_S=pal('17142a 231c38 33263f 47334a 5e4452 7a5a5c 97786a')
P_MATO=pal('13302f 184641 1b5921 196c1e 258221 439c23 64b82d 89d937')
_F={}
def fl(nome,x,y,w,h):
    if nome not in _F:_F[nome]=folha('bosque-vento-arte.js',nome)
    a=_F[nome][y:y+h,x:x+w].copy();a[...,3]=np.where(a[...,3]>140,255,0);return recorta(a)
def gigante(w,h,seed,p,r0=30,inclina=0,raizes=5,galhos_=True):
    """tronco que atravessa a tela inteira: raízes grossas no pé, casca em fios, musgo do lado da luz"""
    r=random.Random(seed);o=vazio(w,h);cx=w//2
    for i in range(raizes):
        s=-1 if i%2 else 1;d=r0*(.55+1.25*(i+1)/raizes)*(.8+.4*r.random());z=.55+.45*r.random()
        tubo(o,[(cx+s*r0*.25,h-r0*2.0,r0*.40),(cx+s*r0*.72,h-r0*1.05*z,r0*.32),(cx+s*r0*1.02,h-r0*.52*z,r0*.24),(cx+s*(r0+d*.38),h-r0*.22,r0*.15),(cx+s*(r0+d*.75),h-r0*.09,r0*.08),(cx+s*(r0+d),h-1,1.4)],p,seed+i)
    tubo(o,[(cx,h-4,r0*1.12),(cx+1,h-r0*.8,r0*.98),(cx+3,h-r0*2,r0*.84),(cx+inclina*.4,h*.45,r0*.74),(cx+inclina,-6,r0*.68)],p,seed+20,casca=.62)
    if galhos_:
        for k in range(2):
            y=h*(.12+.22*r.random());s=1 if k else -1;galhos(o,cx+inclina*.7+s*r0*.5,y,(-.35 if s>0 else -2.8),54,r0*.26,p,seed+k*5,3)
    m=o[...,3]>0;n=fbm(w,h,16,30,seed+31,2);yy,xx=np.mgrid[0:h,0:w];esq=m&~np.roll(m,5,1);g=m&(n>.70)&(xx<cx+r0*.1)|esq&(n>.50);g=nd.median_filter(quebra(g,seed+35,7,11),3)&m;t=.12+.75*ruido(w,h,2.6,4.5,seed+33)-.25*(np.roll(g,-2,0)<g)+.3*(np.roll(g,2,0)<g);v=tinta(t,P_MATO[1:7],.25);o[g]=v[g]
    return o
def cogumelo(s,cor,p=None):
    c=pal(cor);h=int(16*s);w=int(18*s);o=vazio(w,h+2);yy,xx=np.mgrid[0:h+2,0:w].astype(float);cx=w/2-.5;m=np.abs(xx-cx)<(1.6*s)*(1+.5*yy/h);m&=yy>h*.4;o[m,:3]=pal('d9c9a4')[0];o[m&(xx>cx+.4*s),:3]=pal('a08a74')[0];o[m,3]=255
    d=((xx-cx)/(w/2-1))**2+((yy-h*.5)/(h*.5))**2;m=(d<1)&(yy<h*.55);t=.75-.35*(xx-cx)/(w/2)-.5*(yy/(h*.55))+.2;o[m,:3]=c[np.clip((t*len(c)).astype(int),0,len(c)-1)[m]];o[m,3]=255
    r=random.Random(int(s*10))
    for _ in range(int(4*s)):
        x=r.randrange(2,w-3);y=r.randrange(1,max(2,int(h*.45)))
        if m[y,x]and m[y,x+1]:o[y,x:x+2,:3]=pal('fff4d8')[0]
    return contorna(o,'1e1428')
def samambaia(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):
        a=-1.57+(k-4)*.30+(r.random()-.5)*.15;L=h*(.75+.25*r.random());x=w/2;y=h-1.
        for i in range(int(L)):
            t=i/L;a+=(.035 if a>-1.57 else -.035)*t*1.4;x+=math.cos(a);y+=math.sin(a);f=(1-t)*4+1
            for s in (-1,1):
                for j in range(int(f)):
                    X=int(x+s*j*abs(math.sin(a))+j*.3*math.cos(a));Y=int(y+j*.5+abs(math.cos(a))*s*j*.7)
                    if 0<=X<w and 0<=Y<h and i%2==0:o[Y,X,:3]=p[min(len(p)-1,int((.35+.55*(1-abs(t-.6))+(.1 if s<0 else -.1))*len(p)))];o[Y,X,3]=255
    return o
AGUA=dict(p='0a1238 062258 003862 005672 067782 039974 16b897 46d3b5 8ae5ca c8f8e0'.split(),e=['f0fff6','8ae5ca'],v=[15,26],b='b7fbdf')
P_QUEDA=pal('06405e 0b6078 128490 2fae a8'.replace('2fae a8','2faea8')+' 6fd6c0 b4f2dc f4fff8')
def moitas(w,h,seed,p,cor=None,f=0,n=12):
    r=random.Random(seed);d=vazio(w*2,h);P=[(int((k+r.random()*.6)*w/n),h-6,r.randrange(24,52),r.randrange(9,20)) for k in range(n)];d=massa(w*2,h,[(x+w*k,y,a,b) for x,y,a,b in P for k in (0,1)],seed,p,(10,17),.9)[:,w//2:w//2+w].copy();return nevoa(d,cor,f) if cor else d
def tronco_caido(w,h,seed,p,musgo):
    """tronco deitado que fecha o caminho, com o corte à mostra e raízes na outra ponta"""
    o=vazio(w,h);r=random.Random(seed)
    for k in range(5):a=-.9+k*.45;tubo(o,[(w-30,h-24,9),(w-14,h-24+16*math.sin(a),5),(w-4,h-24+27*math.sin(a),1.5)],p,seed+k)
    tubo(o,[(16,h-20,17),(w*.5,h-22,18),(w-24,h-24,17)],p,seed+9,casca=.7);yy,xx=np.mgrid[0:h,0:w].astype(float);d=np.hypot((xx-15)/10.,(yy-h+20)/17.);m=d<1;an=.35+.3*np.sin(d*17)+.25*(1-d);o[m]=tinta(an,p[3:],.15)[m];b=m&(d>.88);o[b,:3]=p[1]
    z=(o[...,3]>0)&~m;t_=z&~np.roll(z,5,0);g=nd.median_filter(quebra(t_&(fbm(w,h,16,9,seed+3,2)>.40),seed+4,3,9),3)&z;o[g]=tinta(.35+.6*ruido(w,h,3,3,seed+5),musgo,.25)[g];return o

# ---------- o que é grande ----------
def relevo(z,m,p,seed,luz=(-.55,-.62,.56),forca=1.,fundo=.0,grao=.16,ao=.0,pont=.14):
    """esculpe: z é a altura de cada ponto (em px, para fora da tela) e a luz bate nela em poucos tons. ao: o quanto a cava escurece"""
    h,w=z.shape;gx=nd.sobel(z,1)/8.*forca;gy=nd.sobel(z,0)/8.*forca;n=np.sqrt(gx*gx+gy*gy+1);l=(-gx*luz[0]-gy*luz[1]+luz[2])/n
    t=.10+.80*l+(fbm(w,h,13,9,seed,3)-.5)*grao*2+(fbm(w,h,60,44,seed+1,2)-.5)*.30-fundo
    if ao:t=t-ao*np.clip(nd.gaussian_filter(z,5)-z,0,6)/6.
    return tinta(np.clip(t,.02,.98),p,pont,m)
@guarda
def colosso(w,h,seed,p,r0,cordoes=9,topo=.80,torce=.7,raizes=((-2.6,1.,.30),(-1.9,.93,.26),(-1.25,1.,.30),(-.62,1.05,.26),(.05,1.03,.22),(.66,1.06,.27),(1.3,1.,.31),(2.0,.95,.25),(2.8,1.,.29)),musgo=None,q=.60,claro=1.18,breu_=.46,nos=3,galho=None):
    """tronco colossal: um feixe de cordões grossos que descem torcendo do alto, e raízes separadas que nascem dele e se abrem no chão.
       raizes=[(alcance em raios, altura do pé em fração de h, grossura)]. Devolve a peça, com o pé na última linha"""
    r=random.Random(seed);cx=w/2.;o=vazio(w,h);yy,xx=grade(w,h);n0=h*.60
    if galho: # galho partido que sai de lado
        for y,s,l in galho:tubo(o,curva([(cx,h*y+14,r0*.34),(cx+s*r0*.8,h*y,r0*.27),(cx+s*(r0+l*.5),h*y-l*.24,r0*.19),(cx+s*(r0+l),h*y-l*.62,r0*.12)]),p,seed+int(l),casca=.66)
    fr=[(abs(a[0]),i) for i,a in enumerate(raizes)]
    for _,i in sorted(fr,reverse=True): # raízes: as de longe primeiro
        u,b,g=raizes[i];s=1 if u>0 else -1;a=min(abs(u),1.);e=r0*g*r.uniform(.92,1.1);yb=h*b;x1=cx+s*a*r0*.80;L=max(0,abs(u)-.8)*r0;P=[(cx+s*a*r0*.66,h*.40,e*.80),(x1,n0,e*1.08)]
        P+=[(x1+s*L*.16,h*.76,e*1.12),(x1+s*L*.36+r.uniform(-5,5),h*.875,e*.90),(x1+s*L*.62+r.uniform(-6,6),yb-e*.42,e*.62),(x1+s*L*.86,yb-e*.20,e*.36),(x1+s*L,yb,1.6)] if L>r0*.2 else [(x1+s*r0*.10,h*.80,e*1.2),(x1+s*r0*.22,yb+e*.2,e*1.25)]
        t=vazio(w,h);tubo(t,curva(P),p,seed+i*5,casca=.66);mm=t[...,3]>0;projeta(o,mm,-4,3,.52,5);projeta(o,mm,5,4,.46,5);cola(o,t,0,0)
    for i,u in enumerate(sorted([-1+2*(k+.5)/cordoes+r.uniform(-.07,.07) for k in range(cordoes)],key=lambda u:-abs(u)+r.uniform(-.25,.25))):
        e=r0*(.23+.10*r.random());v=r.uniform(-.30,.30)*torce;t=vazio(w,h);tubo(t,curva([(cx+(u*topo+v)*r0,-14,e*.95),(cx+(u*topo-v*.4)*r0,h*.22,e*.86),(cx+(u*.84+v*.7)*r0,h*.42,e*.95),(cx+u*.84*r0,h*.62,e*1.02),(cx+u*.98*r0,h*.80,e*.80),(cx+u*1.16*r0,h*.90,e*.34)]),p,seed+60+i*3,casca=.66);mm=t[...,3]>0;projeta(o,mm,4,2,.60,5);cola(o,t,0,0)
    m=o[...,3]>0
    for k in range(nos): # nós da madeira
        a=r.uniform(-.55,.45);x=cx+a*r0;y=h*r.uniform(.12,.60);R=r0*r.uniform(.12,.20);d=np.hypot((xx-x)/R,(yy-y)/(R*1.35))+(fbm(w,h,8,8,seed+k,2)-.5)*.3;z=(d<1.2)&m;t=.52+.26*np.cos(d*10.5)-.16*((xx-x)+(yy-y))/R-.34*(d<.34);o[z]=tinta(np.clip(t,.04,.9),p,.15)[z]
    k=claro-(claro-breu_)*onda((xx-cx+r0*.70)/(r0*1.85));k=np.where(xx>cx+r0,np.clip(k+.20*onda((xx-cx-r0)/(r0*.8)),0,claro),k)*(.66+.34*onda(yy/(h*.45)));k=np.floor((k+(bay(h,w)-.5)*.07)*13)/13;o[...,:3]=np.clip(o[...,:3]*k[...,None],0,255)
    if musgo is not None: # musgo nas costas das raízes e em línguas compridas do lado da luz
        n=fbm(w,h,9,40,seed+31,3);n2=fbm(w,h,46,30,seed+32,2);cima=m&~np.roll(m,5,0)&(yy>h*.62)&(n2>.40);g=m&((n+.20*n2-.12*np.abs((xx-cx)/r0+.45))>q)&(n2>.44)|cima;g=nd.median_filter(quebra(g,seed+35,3,7),3)&m;t=.12+.62*ruido(w,h,2.6,4,seed+33)-.22*(np.roll(g,-2,0)<g)+.26*(np.roll(g,2,0)<g);v_=tinta(np.clip(t*np.clip(k+.06,.45,1.),.02,.98),musgo,.2);o[g]=v_[g]
    return o
def pe_solto(a,seed,alto=9):
    """o pé da peça grande não acaba em linha: cada trecho some num ponto diferente, para a terra subir nele"""
    h,w=a.shape[:2];b=np.clip(alto*1.5*(linha(w,22,seed,3)-.22)+3*(linha(w,4,seed+1,2)-.5),0,alto+3).astype(int);o=a.copy();o[np.arange(h)[:,None]>h-1-b]=0;return o
def beira_acesa(a,cor_,de=(-1,-1),f=.8,esp=2):return recorte_de_sol(a,cor_,de,f,esp)
def arco_iris(w,h,cx,cy,R,alfa=96,esp=3,de=.10,ate=.92):
    """arco de luz na névoa da cascata: sete faixas de 3 px, em degraus de transparência que somem nas duas pontas"""
    yy,xx=grade(w,h);d=np.hypot(xx-cx,(yy-cy)*1.06);a=np.arctan2(cy-yy,xx-cx)/np.pi;k=np.floor((R-d)/esp).astype(int);C=pal('f0503c f89a3c fbe45a 7edc6a 58c8d8 5a7ae0 a06ad0');z=(k>=0)&(k<7)&(yy<cy);u=np.clip((a-de)/(ate-de),0,1);I=np.clip(np.sin(np.pi*u)*1.5,0,1)*(1-.35*(np.abs(k-3)>2));o=vazio(w,h);o[z,:3]=C[np.clip(k,0,6)][z];A=np.floor(I*5+(bay(h,w)-.5)*.5)/5*alfa;o[z,3]=np.clip(A,0,255)[z];o[o[...,3]==0]=0;return o
def idolo(w,h,seed,p,musgo,cipo_=None):
    """o guardião de Sylvaren: cabeça de pedra meio enterrada, esculpida em relevo, de olhos fechados, com espiral na testa e musgo no alto"""
    yy,xx=grade(w,h);cx=w*.5;X=(xx-cx)/(w*.44);Y=(yy-h*.50)/(h*.50);z=np.zeros((h,w));m=(np.abs(X)**2.7+np.abs(np.where(Y<0,Y,Y*.82))**2.9)<.98;m=quebra(m,seed,2.4,13)
    z+=26*np.clip(1-np.abs(X)**2.6,0,1)**.55*np.clip(1-np.clip(-Y-.45,0,1)**2*2.4,0,1)
    g=lambda x,y,a,b,k:k*np.exp(-((X-x)/a)**2-((Y-y)/b)**2)
    z+=7*np.exp(-((Y+.20-.16*np.abs(X))/.085)**2)*(np.abs(X)<.86) # sobrancelha
    for s in (-1,1):z+=g(s*.42,-.02,.22,.10,-9)+g(s*.42,.01,.17,.075,7)-3.2*np.exp(-((Y-.055-.10*(1-((X-s*.42)/.2)**2))/.022)**2)*(np.abs(X-s*.42)<.21)+g(s*.52,.30,.20,.14,4)
    z+=11*np.clip(1-np.abs(X)/(.10+.13*np.clip((Y+.2)/.5,0,1)),0,1)**.8*((Y>-.24)&(Y<.27)) # nariz
    z+=6*np.exp(-((Y-.44)/.055)**2)*(np.abs(X)<.40)+5*np.exp(-((Y-.57)/.050)**2)*(np.abs(X)<.34)-8*np.exp(-((Y-.505+.05*X*X)/.020)**2)*(np.abs(X)<.42) # boca
    a=np.arctan2(Y+.50,X*.9);d=np.hypot(X*.9,Y+.50);z-=3.4*(np.abs(((d*13-a/6.2832)%1)-.5)>.34)*(d<.21) # espiral da testa
    for s in (-1,1):q=np.abs(X-s*.80);z-=3*(np.abs(((Y*5.2+.2)%1)-.5)>.38)*(q<.10)*(Y>-.4)*(Y<.6)
    z=nd.gaussian_filter(z,.7);o=relevo(z,m,p,seed+1,forca=.95,ao=.34,grao=.15);trinca(o,seed+3,p,7,comp=(12,40))
    n=fbm(w,h,17,12,seed+5,3);gm=m&((n-.30*(Y+.72)>.60)|((z>nd.gaussian_filter(z,3)+1.1)&(n>.60)&(Y<.3)));gm=nd.median_filter(quebra(gm,seed+6,4,9),3)&m;t=.26+.62*ruido(w,h,3,3,seed+7)-.26*(np.roll(gm,-2,0)<gm)+.26*(np.roll(gm,2,0)<gm)-.18*X;v=tinta(np.clip(t,.02,.98),musgo,.2);o[gm]=v[gm];g2=m&(fbm(w,h,26,40,seed+9,3)-.34*X>.70);g2=nd.median_filter(quebra(g2,seed+10,4,9),3)&m;o[g2]=v[g2];musgo_em(o,seed+8,musgo,.40,(3,11));return contorna(o,'%02x%02x%02x'%tuple((p[0]*.7).astype(int)))
def cogumelao(h,w,seed,cor_,inc=0.,caule='1c2636 30465a 52788a 88aca8 c2dec8 ecf8e0',saia=1,velho=0):
    """cogumelo mais alto que o herói: chapéu com gomos e pintas, lâminas acesas embaixo, saia rasgada e caule em fios. Devolve a peça e o ponto da luz"""
    q=pal(cor_);n=len(q);W=int(w*1.18)+26;o=vazio(W,h+4);yy,xx=grade(W,h+4);topo=int(w*.40);x1=W/2+inc*.35;x0=W/2-inc*.65;P=pal(caule);tubo(o,curva([(x0-inc*.1,h+4,w*.155),(x0,h*.84,w*.105),(x0+inc*.30,h*.55,w*.082),(x1-inc*.05,topo+h*.10,w*.088),(x1,topo-2,w*.11)]),P,seed,casca=.50,fios=4)
    b=vazio(W,h+4);X=(xx-x1)/(w/2.);X=np.clip(X,-1.6,1.6);Yb=topo+4-5*X*X;d=X*X+((yy-topo)/(topo-1.))**2;lam=(np.abs(X)<.93)&(yy>=Yb-w*.10*np.sqrt(np.clip(1-X*X,0,1))-1)&(yy<Yb+w*.045*np.sqrt(np.clip(1-X*X,0,1))+2);an=np.arcsin(np.clip(X,-1,1))*w*.42;tl=.62+.30*(np.floor(an)%3==0)-.24*np.abs(X)+.30*np.clip((yy-Yb)/6.,-.6,.6);b[lam]=tinta(np.clip(tl,.05,.98),q[max(0,n-6):],.1)[lam]
    m=(d<1)&(yy<Yb+1.5*np.sin(xx*.55+seed)-w*.030);t=.66-.30*X-.46*((yy-0)/topo)+(fbm(W,h+4,w*.16,w*.10,seed+1,3)-.5)*.50+.06*np.cos(an*.30);t=np.where((yy>Yb-w*.075)&m,t-.12,t);e=m&~np.roll(m,-2,0);Q=np.concatenate([(q[:1]*.5).astype(np.uint8),q[:-1]]);b[m]=tinta(np.clip(t,.02,.98),Q,.18)[m];b[e,:3]=q[-2];r=random.Random(seed)
    for k in range(int(w/5)): # pintas que acompanham o arredondado
        a=r.uniform(-.86,.86);g=r.uniform(.12,.88);cy=topo-(topo-3)*math.sqrt(max(0,1-a*a))*g;cxp=x1+a*w/2;R=(1.1+w*.022*r.random())*(1.1-.35*abs(a));z=m&(((xx-cxp)/(R*(1-.4*abs(a))))**2+((yy-cy)/(R*.72))**2<1);b[z,:3]=q[-1];z=z&(yy>cy+R*.2);b[z,:3]=q[-2]
    if saia: # anel rasgado do caule
        ys=topo+h*.17;xs=x1-inc*.10;s=(np.abs(xx-xs)<w*.17*(.6+.5*np.clip((yy-ys)/9.,0,1)))&(yy>=ys)&(yy<ys+7+4*ruido(W,2,3,2,seed+4)[0]);o[s]=tinta(np.clip(.80-.05*(yy-ys)-.03*(xx-xs),.05,.98),P,.15)[s]
    so=(o[...,3]>0)&(yy>topo)&(yy<topo+h*.16);o[so,:3]=(o[so,:3]*.5+q[n-3]*.42).astype(np.uint8);cola(o,b,0,0);return contorna(o,'0a1420'),(x1-W/2.,topo+w*.05)
def rosto(o,cx,cy,k,seed,p,brilho,escuro_='0a0a14'):
    """abre o rosto no tronco: dois olhos de órbita funda, nariz de nó e a boca que é o oco, com a casca dobrada em volta. Devolve as luzes"""
    H,W=o.shape[:2];yy,xx=grade(W,H);n=(fbm(W,H,9,7,seed,3)-.5);B=pal(brilho);luzes=[];cola_=o.copy()
    def cava(x,y,a,b,inc=0.,miolo=0.):
        X=(xx-x);Y=(yy-y-inc*X);d=np.sqrt((X/a)**2+(Y/b)**2)+n*.34;v=(d<1)&(o[...,3]>0);aro=(d>=1)&(d<1.62)&(o[...,3]>0);t=.42+.20*np.sin((d-1)*11.)-.26*(X/a*.4+Y/b*.9)+n*.7-.10*(X/a);t=np.where(d<1.12,.70-.28*(Y/b)-.12*(X/a),t);o[aro]=tinta(np.clip(t,.04,.95),p,.15)[aro];o[v,:3]=pal(escuro_)[0]
        f=np.clip(1-d,0,1)+(Y/b)*.34*miolo;z=v&(d<.90);u=vazio(W,H);u[...,:3]=pal(escuro_)[0];g=np.clip((f*1.4-(1-miolo))+(bay(H,W)-.5)*.16,0,.999);u[...,:3]=np.where((g>.16)[...,None],B[np.clip((g*len(B)).astype(int),0,len(B)-1)],u[...,:3]);o[z,:3]=u[z,:3];s=v&~np.roll(v,3,0);o[s,:3]=pal(escuro_)[0];return v
    for s in (-1,1):
        cava(cx+s*31*k,cy-20*k,15*k,9.5*k,-s*.30,0.);X=xx-(cx+s*30*k);Y=yy-(cy-18.5*k);d=np.hypot(X/(4.4*k),Y/(5.0*k));z=d<1;o[z,:3]=B[np.clip(((1.1-d)*len(B)).astype(int),0,len(B)-1)][z];luzes.append((cx+s*30*k,cy-18*k,26*k))
        tubo(o,curva([(cx+s*9*k,cy-23*k,4.6*k),(cx+s*24*k,cy-35*k,6.6*k),(cx+s*44*k,cy-37*k,5.4*k),(cx+s*58*k,cy-28*k,2.4)]),p,seed+s+3,casca=.6) # sobrancelha de raiz
    tubo(o,curva([(cx+1,cy-26*k,3.4*k),(cx-2*k,cy-8*k,6.8*k),(cx+1*k,cy+5*k,9.2*k),(cx+3*k,cy+10*k,4*k)]),p,seed+7,casca=.6)
    v=cava(cx+1,cy+34*k,29*k,14*k,.0,.55);r=random.Random(seed)
    for i in range(5): # dentes de lasca, em cima e embaixo
        x=cx+(-20+10*i+r.uniform(-2,2))*k;l=r.uniform(5,10)*k;y=cy+(21+3.0*abs(i-2)*.8)*k if i%2==0 else cy+(47-2.2*abs(i-2))*k;d_=1 if i%2==0 else -1
        for j in range(int(l)):
            a=int((1-j/l)*3.2*k);Y=int(y+d_*j);o[Y,int(x-a):int(x+a)+1,:3]=p[4 if d_>0 else 5];o[Y,int(x-a),:3]=p[6];o[Y,int(x+a),:3]=p[2]
    luzes.append((cx,cy+36*k,40*k));return luzes
# ---------- chão ----------
def _folhas(seed,n=26):
    """formas de folha caída: 5 a 9 px, viradas para todo lado, com a beira de cima clara e a de baixo escura"""
    r=random.Random(seed);S=[]
    for i in range(n):
        a=r.uniform(-.9,.9);l=r.uniform(2.6,4.6);g=r.uniform(1.1,1.9);q=[]
        for y in range(-4,5):
            for x in range(-6,7):
                u=(x*math.cos(a)+y*1.7*math.sin(a))/l;v=(-x*math.sin(a)+y*1.7*math.cos(a))/g
                if abs(u)<1 and abs(v)<(1-u*u)**.8:q.append((x,y,.13 if v<-.25 else -.13 if v>.35 else 0.))
        q+=[(x,y+1,-.30) for x,y,t in q if (x,y+1) not in {(b,c) for b,c,_ in q}][:4];S.append(q)
    K=max(len(q) for q in S);return np.array([(q+[q[-1]]*K)[:K] for q in S])
def folhico(w,h,seed,p,novas,quantas=.05,grao=.60,dens=.034):
    """chão de folha caída: folhas pequenas viradas para todo lado, maiores perto de quem olha. As pardas se juntam em manchas quietas; só as
       que ainda têm cor saem nítidas"""
    r=np.random.RandomState(seed+1);man=fbm(w,h,150,44,seed+2,3)-.5;m2=fbm(w,h,40,15,seed+3,3)-.5;T=.45+man*.80+m2*.40;o=vazio(w,h);o[...,3]=255;o[...,:3]=p[np.clip((T-.10)*len(p),0,len(p)-1).astype(int)]
    n=int(w*h*dens);y=np.sort(r.rand(n))*h;x=r.rand(n)*w;S=_folhas(seed);s=S[r.randint(0,len(S),n)];e=(.92+.66*np.clip((y-BARRA)/170.,0,1))[:,None];X=np.clip(np.round(x[:,None]+s[...,0]*e),0,w-1).astype(int);Y=np.clip(np.round(y[:,None]+s[...,1]*e),0,h-1).astype(int);yi=y.astype(int);xi=x.astype(int);t=T[yi,xi][:,None]+((r.rand(n)-.5)*.24)[:,None]*grao+s[...,2]*grao*.8
    f=(r.rand(n)<quantas*(1+2.2*(m2[yi,xi]>.05)));q=r.randint(0,len(novas),n);C=p[np.clip(t*len(p),0,len(p)-1).astype(int)];o[Y[~f].ravel(),X[~f].ravel(),:3]=C[~f].reshape(-1,3);o=aquieta(o,256,3)
    for i,k in enumerate(novas):k=pal(k) if isinstance(k,str) else k;z=f&(q==i);C[z]=k[np.clip((t[z]+.14)*len(k),0,len(k)-1).astype(int)]
    for a,b in ((0,1),(1,0),(0,0)):o[np.clip(Y[f]+a*(s[f][...,1]<1),0,h-1).ravel(),np.clip(X[f]+b,0,w-1).ravel(),:3]=C[f].reshape(-1,3)
    return o
def almofadas(w,h,seed,p,tam=(9,30),ach=.42,grao=.07,man_=.66,fio=.22):
    """musgo em almofadas: montinhos de tamanhos soltos que se fundem, com a luz em cima, a baixada escura e fiapos curtos"""
    r=np.random.RandomState(seed);P=[]
    for y in np.arange(-10,h+20,3.2):
        e=.55+.45*min(1,max(0,(y-BARRA)/150.));n=int(w/(26*e)*.42)+1;P+=[(r.rand()*(w+40)-20,y+r.rand()*4,(tam[0]+(tam[1]-tam[0])*r.rand()**1.8)*e) for _ in range(n)]
    P=np.array(P);yy,xx=grade(w,h);wx=(fbm(w,h,14,8,seed+4,2)-.5)*7;wy=(fbm(w,h,14,8,seed+5,2)-.5)*4;d,i=cKDTree(P[:,:2]/[1,ach]).query(np.stack([(xx+wx).ravel(),((yy+wy)/ach).ravel()],1),k=7);R=P[i,2];z=((R*R-d*d)/R).max(1).reshape(h,w);z=np.maximum(z,-6.)
    z=nd.gaussian_filter(z,.8);gx=nd.sobel(z,1)/8.;gy=nd.sobel(z,0)/8.*ach*1.5;l=(-gx*-.42-gy*-.80+.62)/np.sqrt(gx*gx+gy*gy+1);man=fbm(w,h,170,50,seed+2,3)-.5
    t=.10+.50*l+.012*np.clip(z,-8,12)+man*man_+(ruido(w,h,3,2,seed+3)-.5)*grao;k=np.clip(t*len(p),0,len(p)-1).astype(int);k=limpa(k,3);rr=random.Random(seed+6)
    for _ in range(int(w*h*.010*fio)): # fiapos
        x=rr.randrange(2,w-3);y=rr.randrange(4,h-1);a=rr.randrange(2,4 if y<BARRA+60 else 6);c=min(len(p)-1,k[y,x]+rr.choice((1,1,2)));s=rr.choice((-1,0,1))
        for j in range(a):k[y-j,min(w-1,max(0,x+(s if j>1 else 0)))]=c
    o=vazio(w,h);o[...,3]=255;o[...,:3]=p[k];return o
def mistura_chao(a,b,m,p_beira,seed,alto=(2,6),dens=.66,sombra_=.70):
    """põe b onde m, com a beira em pontas e a sombra dela no que fica embaixo"""
    o=a.copy();o[m]=b[m];s=~m&(np.roll(m,1,0)|np.roll(m,2,0));o[s,:3]=(o[s,:3]*sombra_).astype(np.uint8);franja(o,~m,p_beira,seed,alto,dens,sombra_=.84);return o
def raizes_no_piso(c,L,seed,p,cobre=.34,musgo=None,onde=None):
    """raízes meio enterradas que cruzam o chão: só o dorso aparece, com a sombra delas. L=[[(x,y,raio)...]] em px do mapa"""
    H=CHAO+BARRA;V=[]
    for i,P in enumerate(L):
        xs=[q[0] for q in P];a=int(max(0,min(xs)+MARGEM-34));b=int(min(LARG,max(xs)+MARGEM+34));w=b-a;T=c.terra[:,a:b];Q=[(x+MARGEM-a,y+BARRA,r) for x,y,r in P];t=vazio(w,H);tubo(t,curva(Q),p,seed+i,casca=.62);m=t[...,3]>0;ok=m&(T[...,3]>0)&(fbm(w,H,30,14,seed+i+40,3)>cobre)
        if onde is not None:ok&=onde[:,a:b]
        if musgo is not None:g=ok&~np.roll(m,3,0)&(ruido(w,H,12,9,seed+i+7)>.46);t[g]=tinta(.4+.5*ruido(w,H,3,3,seed+i+8),musgo,.2)[g]
        projeta(T,ok,2,3,.60,3);T[ok]=t[ok];V.append([(x,y,r) for x,y,r in P])
    return V
def fita_dagua(P,seed,ach=.42,torto=5.):
    """máscara de um riacho que corta o chão. P=[(x,y,meia largura)] em px do mapa, do fundo para a frente. Devolve (máscara, x, y do canto)"""
    C=np.array(curva(P,14));x0=int((C[:,0]-C[:,2]).min())-14;x1=int((C[:,0]+C[:,2]).max())+14;y0=int(C[:,1].min())-4;y1=int(C[:,1].max())+3;w=x1-x0;h=y1-y0;yy,xx=grade(w,h);wx=(fbm(w,h,22,12,seed,3)-.5)*2*torto;wy=(fbm(w,h,22,12,seed+1,3)-.5)*torto
    d,i=cKDTree(C[:,:2]/[1,ach]).query(np.stack([(xx+x0+wx).ravel(),((yy+y0+wy)/ach).ravel()],1));return nd.median_filter((d.reshape(h,w)<C[i,2].reshape(h,w)).astype(np.uint8),3)>0,x0,y0
def no_chao(m,x0,y0):
    """a mesma máscara, no tamanho do chão da faixa"""
    h,w=m.shape;X=x0+MARGEM;Y=y0+BARRA;M=np.zeros((CHAO+BARRA,LARG),bool);a,b=max(0,Y),min(CHAO+BARRA,Y+h);e,f=max(0,X),min(LARG,X+w);M[a:b,e:f]=m[a-Y:b-Y,e-X:f-X];return M
def raso(c,m,x0,y0,seed,est,ceu_,mistura,atras=None,beira=None,pedras=(),m_f=.26,fundo=2.2,raso_=1.5,agita=.7,espuma=.5,longe=.6,escala=1.15,escurece=.60):
    """lâmina d'água por cima do chão, viva: entra depois do chão na ordem do desenho. pedras: [(x,y,rx)] que levantam espuma. Devolve o número dela"""
    T=c.terra;M=no_chao(m,x0,y0)
    for k,v in ((5,.86),(2,escurece)):z=nd.binary_dilation(M,iterations=k)&~M&(T[...,3]>0);T[z,:3]=(T[z,:3]*v).astype(np.uint8)
    if beira is not None:n=ruido(LARG,T.shape[0],9,4,seed+3);z=nd.binary_dilation(M,iterations=1)&~M&(n>.46)&(T[...,3]>0);T[z,:3]=beira[np.clip((n*len(beira)).astype(int),0,len(beira)-1)][z]
    R=Rio.da_mascara(m,x0,y0,seed)
    for q in pedras:R.pedra(*q,None,.5)
    R.mapa(vazio(LARG,HOR+28) if atras is None else atras,0,est,ceu_=ceu_,mistura=mistura,m_f=m_f,fundo=fundo,raso=raso_,rasura=5,longe=longe,beira_forte=espuma,agita=agita,escala=escala);c.mapas.append(R.p);return len(c.mapas)-1
def degraus_no_vau(M,seed,p,musgo,tam=(22,40),falta=.22,so=None):
    """pedras de atravessar: de tamanhos bem diferentes, fora de fila, uma ou outra faltando (ali a água só molha o pé). Devolve [(peça, x, y do pé)]"""
    r=random.Random(seed);L=[];dupla=set()
    for j in range(5):
        for k in range(64):
            x=32*k+16;y=16+32*j;q=lambda x:M[y+BARRA-5:y+BARRA+6,x+MARGEM-8:x+MARGEM+9].mean()>.5
            if not q(x) or (k,j) in dupla or r.random()<falta or (so and not so(x,y)):continue
            if q(x+32) and r.random()<.24:dupla.add((k+1,j));w=r.randrange(52,64);x+=16
            else:w=r.randrange(*tam)
            h=int(max(8,w*r.uniform(.26,.36)));L.append((pedra_de_mata(w,h,seed+k*7+j,p,musgo,.20+.36*r.random()),x+r.randrange(-6,7),y+h//2+4+r.randrange(-3,4)))
    return L
def poe_degraus(c,nome,L):
    o=vazio(LARG,CHAO)
    for a,x,y in sorted(L,key=lambda q:q[2]):base(o,a,x+MARGEM,y)
    xs=np.where(o[...,3].any(0))[0];ys=np.where(o[...,3].any(1))[0];c.fixo(nome,recorta(o),int(xs[0])-MARGEM,int(ys[0]))
def pedra_de_mata(w,h,seed,p,musgo,q=.50):
    """pedra chata que aflora na mata: escura, com o musgo tomando o tampo"""
    a=lajedo(w,h,seed,p,musgo,5);H,W=a.shape[:2];m=a[...,3]>0;n=fbm(W,H,16,7,seed+3,3);g=m&(n>1-q)&(np.arange(H)[:,None]<H*.74);g=nd.median_filter(g.astype(np.uint8),3)>0;t=.34+.5*ruido(W,H,3,2.4,seed+4)-.24*(np.roll(g,-1,0)<g)+.24*(np.roll(g,1,0)<g);v=tinta(np.clip(t,.02,.98),musgo,.2);a[g&m]=v[g&m];return a
def rochedo(w,h,seed,p,musgo,boca,luz_=None):
    """rochedo da cascata: lombos de pedra em planos, cada um com a sua altura e a sua sombra, patamar com mato e o lábio por onde a água cai"""
    o=vazio(w,h);c,l,y=boca;r=random.Random(seed);L=[(.50,1.0,.98,0),(.17,.42,.74,1),(.86,.40,.80,1),(.31,.30,.93,1),(.71,.30,.97,1),(.07,.26,.40,2),(.95,.24,.46,2),(.24,.20,.52,2),(.79,.22,.56,2)]
    for i,(u,a,b,z) in enumerate(L):
        W=int(w*a);H=int(h*b);f=falesia(W,H,seed+i*7,p,musgo,None,3+z,(5,13));x=int(w*u-W/2)
        if z==0 or abs(w*u-c)<W/2+l*.5: # abre a garganta da água
            X=np.arange(W)+x;q=np.clip(1.6*np.clip(1-np.abs(X-c)/(l*(.95-.12*z)),0,1),0,1);corta=(h-y)*q+(H+9)*(1-q);f[(H-1-np.arange(H))[:,None]>corta[None]+(ruido(W,2,7,2,seed+i)[0]-.5)*7]=0
        m=f[...,3]>0;f[...,:3]=np.clip(f[...,:3]*(.80+.13*z),0,255);t=vazio(w,h);base(t,f,x+W//2,h);projeta(o,t[...,3]>0,6,3,.55,5);cola(o,t,0,0)
    k=1.10-.34*onda((np.arange(w)/w-.25)/.75);d=np.exp(-((np.arange(w)-c)/(l*.55))**2)*.30;k=(k-d)[None]*np.ones((h,1));k=np.floor((k+(bay(h,w)-.5)*.06)*14)/14;o[...,:3]=np.clip(o[...,:3]*k[...,None],0,255);b=o[...,3]>0;return o
def sol_no_chao(T,seed,cor_=(1.16,1.12,.92),limiar=.57,y=(4,166),incl=.8,k=34):
    """manchas de sol que passaram pela copa: claras, deitadas, de borda nítida"""
    H,W=T.shape[:2];yy,xx=grade(W,H);n=fbm(W*1,H,k*2.2,k*.62,seed,3);X=np.clip((xx-(yy-BARRA)*incl).astype(int),0,W-1);z=(n[np.arange(H)[:,None],X]>limiar)&(yy>BARRA+y[0])&(yy<BARRA+y[1])&(T[...,3]>0);z=nd.binary_opening(z,iterations=1);e=nd.binary_erosion(z,iterations=2)|(z&((xx+yy)%2==0));T[e,:3]=np.clip(T[e,:3]*np.array(cor_)+4,0,255).astype(np.uint8);return z
# ---------- a mata ao longe ----------
@guarda
def troncos_longe(w,h,seed,cor_,f,grupos,r0,p=P_TRONCO_S,luz=None):
    """troncos de grossuras bem diferentes, em grupos com clareira entre eles. grupos=[(x, quantos, abre)]. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h);L=[(r.random(),x+r.uniform(-a,a),r0[0]+(r0[1]-r0[0])*r.random()**2.2) for x,n,a in grupos for _ in range(n)]
    for i,(z,x,q) in enumerate(sorted(L,key=lambda v:v[2])):
        a=gigante(int(q*7)+8,h-r.randrange(0,9),seed+i,p,q,r.uniform(-22,22),4,r.random()<.5)
        if luz:a=beira_acesa(a,luz,(-1,-1),.6,2)
        cola(o,a,int(x),h-a.shape[0],True)
    return nevoa(o,cor_,f)
@guarda
def copa_longe(w,h,seed,cor_,f,L,p=P_COPA2,tam=(18,32),dens=.55):
    """copa que pende do alto, em cachos de tamanhos soltos. L=[(x, y do meio, rx, ry)]. Repete na largura"""
    P=[(x+w*k,y,a,b) for x,y,a,b in L for k in (0,1)];m=massa(w*2,h,P,seed,p,tam,dens)[:,w//2:w//2+w];m=np.concatenate([m[:,w-w//2:],m[:,:w-w//2]],1);ys=np.where(m[...,3].any(1))[0];return nevoa(m[:ys.max()+3],cor_,f)
def cachos(w,seed,n,y=(0,60),rx=(40,90),ry=(16,34),vaos_=()):
    """espalha cachos de copa na largura, deixando abertos os trechos de vaos_=[(x, meia largura)]"""
    r=random.Random(seed);L=[]
    for i in range(n):
        x=(i+r.random())*w/n;a=r.uniform(*rx)
        if any(min(abs(x-v),w-abs(x-v))<l for v,l in vaos_):continue
        L.append((x,r.uniform(*y),a,r.uniform(*ry)))
    return L
def moita(w,h,seed,p,flor=None):return sebe(w,h,seed,p,flor,(7,12))
def cipos(c,g,L,seed,p):
    """cipós pendurados. L=[(x,y do gancho,comprimento)]"""
    for i,(x,y,h) in enumerate(L):a=cipo(h,seed+i,p,.5);g.pendura(a,x,y,penduro(a,3.0,4,0))
def passagem(c,lado,g,mo,p_placa,p_musgo,flor):
    """o caminho segue para o trecho vizinho: dois arbustos, a placa e flores. As mesmas medidas nas duas pontas"""
    X=ponta(lado);pl=placa(61,p_placa,p_musgo);pl=pl if lado>0 else vira(pl);pf=raiz(mo,1.3,2,7,.85,.1)
    g.poe(mo,X(1958),8,pf);g.poe(pl,X(2010),11);c.sombra(pl,X(2010),11);g.poe(mo,X(2062),9,pf);g.poe(flor,X(1984),12,raiz(flor,2,3,4,1));g.poe(flor,X(2036),13,raiz(flor,2,3,4,1))
    b=mo[:22];g.poe(b,X(1990),176,raiz(b,1.2,2,7,.95,.1));g.poe(flor,X(2018),177,raiz(flor,2,3,4,1));g.poe(b,X(2098),177,raiz(b,1.2,2,7,.95,.1))
def orelhas(o,L,cor='0e3a50 14506a 1f86a0 45c4c8 a8f8e0'):
    """cogumelos de prateleira presos na casca, com o chapéu dos que crescem no chão e sombra embaixo. L=[(x,y,larg)]"""
    p=pal(cor)
    for x,y,w in L:
        h=int(w*.52);yy,xx=np.mgrid[0:h+3,0:w].astype(float);cx=(w-1)/2;m=((xx-cx)/(w/2))**2+((yy-h)/h)**2<=1.02;m&=yy<=h;a=vazio(w,h+3);t=.86-.34*(xx-cx)/(w/2)-.30*(yy/h);a[m]=tinta(t,p[1:],.15)[m];z=m&(yy>=h);a[z,:3]=p[4];z=(yy==h+1)&(np.abs(xx-cx)<w*.32);a[z,:3]=p[0];a[z,3]=255
        s=o[y+h:y+h+6,x-w//2+1:x+w//2];k=s[...,3]>0;s[k,:3]=(s[k,:3]*.55).astype(np.uint8);cola(o,contorna(a,'0a1c28'),x-w//2-1,y-1)

def ao_longe(T,cor_,f):
    """o fundo do chão já pega a cor do ar, em degraus: quanto mais perto do horizonte, menos contraste"""
    h,w=T.shape[:2];yy=np.arange(h)[:,None]-BARRA;k=np.clip(1-(yy+18)/66.,0,1)**1.25*f;q=np.clip(np.floor((k+(bay(h,w)-.5)*.045)*18+.5)/18,0,1)[...,None];T[...,:3]=np.where(T[...,3:]>0,T[...,:3]*(1-q)+pal(cor_)[0]*q,0).astype(np.uint8)
def poupa(a,n=48,lim=10):
    """fecha em n cores e alisa só onde o contraste é fraco: folha, fresta e raiz ficam nítidas, o grão que não se vê deixa de pesar"""
    if set(np.unique(a[...,3]).tolist())-{0,255}:return a
    b=indexa(a,n);l=luma(b);z=np.abs(l-nd.median_filter(l,3))<lim;c=aquieta(b,256,3);b[z]=c[z];return b
def leve(c,cores=None):
    """última linha do trecho: poupa cores nas imagens grandes, deixa a água em degraus largos e passa por `enxuga`. cores: {imagem: (quantas, limite)}"""
    C=dict(chao=(34,26),plano=(58,16),rochedo=(40,14),degraus=(40,14),copa1=(14,20),copa2=(16,20),copa3=(20,20),longe=(12,14),meio=(16,14),perto=(16,18),folha=(60,14));C.update(cores or {})
    for k,q in C.items():
        if k in c.im:c.im[k]=poupa(c.im[k],*q)
    if 'chao' in c.im:b=c.im['chao'];b[BARRA+176:]=aquieta(b[BARRA+176:],256,5)
    for m in c.mapas: # t em quartos de tom, espuma e força em degraus: o motor só usa os andares largos
        a=m['agua'];v=a[...,3]>0;a[...,0]=np.where(v,np.maximum(1,a[...,0]//4*4),0);a[...,1]=np.where(v,a[...,1]//8*8,0);a[...,2]=np.where(v,np.maximum(20,a[...,2]//16*16),0);m['refl']=poupa(m['refl'],24,18)
    enxuga(c);f=c.folha;c.folha=lambda:(lambda a,d:(poupa(a,*C['folha']),d))(*f());return c
def fecho_de_mata(c,yb,seed,p_mato,rod,alto_,p_cipo,folhas,po,extra=()):
    """o que serve aos dois: capim, beira escura da frente, copa no alto com cipós, folhas e poeira"""
    relva_viva(c,seed,p_mato[:-1],yb,lambda x:True,26,18,(3,10),.42,2.8);c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is c.gc.o)))
    for q in extra:q()
    if c.LZ:c.op('l',c.LZ)
    c.camada('rodape',rodape_ruina(1700,seed+5,rod),1.2,130,frente=True);capim_da_frente(c,seed+15,rod);c.faixa('alto',alto_,1.15,None,[0,46,3,4,12],32,frente=True);cipos_da_copa(c,alto_,1.15,seed+25,p_cipo,20,(16,50));c.solta('folha',18,folhas,-60,150);c.solta('poeira',26,po,-104,120)
def cipos_da_copa(c,copa,f,seed,p,n,h=(18,46)):
    """cipós pendurados na beira de baixo da copa do primeiro plano"""
    g=c.grupo(f,copa.shape[1],True,alto=1);r=random.Random(seed);L=[cipo(r.randrange(*h),seed+i,p,.4) for i in range(5)]
    for _ in range(n):
        x=r.randrange(copa.shape[1]);ys=np.where(copa[:,x,3]>0)[0]
        if len(ys):a=L[r.randrange(5)];g.pendura(a,x,int(ys[-1])-3,penduro(a,3.2,4,0))
def plano_da_mata(c,*gs):
    c.fecha();deita_sombras(c);sombra_da_frente(c.terra,-BARRA,.34,126,48.);ao_longe(c.terra,*c.ar);c.fixo('chao',c.terra,-MARGEM,-BARRA);c.f.insert(c.lugar,c.f.pop());c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);ordena_(c,*gs)
def ordena_(c,*gs):
    for g in gs:c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
MU=pal('1a3324 24482a 33602c 487a34 66963e 8ab04c b2ca66 dce292');FO=pal('2a2026 3c2c2c 523c32 6a503a 846844 9e8250 b89e62 d2bc7c');NOVAS=('7a4020 a85a28 d08038 f0b058','8a7a28 b8a838 dccc58','3c6a2c 5c8c38 84b04c');PT=pal('1e1428 33203a 4a2836 643a34 80503a 9c6a40 bc8a4c dcae62 f4d488');PE=pal('1d2630 2f3c44 46545a 606e68 7e8c78 9ea888 c0c69c e0e2b8')
def bosque1():
    c=Sitio('bosque1','dce294','101a16',sx=.55,sy=.27,k=(.58,.58,.66));c.vaos=[336,1072,1712];OU='fff0b4';c.ar=('dce294',.30)
    c.camada('ceu',ceu(1024,300,'74a85a 90bc62 b0ce6e cedd80 e6ea98 f6f2b2 fffad2',5,.12,.6,1.1),.03,-292)
    c.camada('longe',troncos_longe(1024,300,11,'d6e090',.72,((90,5,80),(300,3,40),(470,4,60),(790,6,110)),(5,16)),.10,-292);c.faixa('copa1',copa_longe(1024,250,13,'c8d882',.70,cachos(1024,13,8,(70,214),(44,104),(22,46),((285,60),(600,50)))),.10,-292,[150,240,1.4,2,14],64)
    c.faixa('moitas0',moitas(1024,58,29,P_COPA2,'c4d47e',.62,8),.13,-50,[52,8,1.4,2,10],32);c.camada('luz',raios(1024,250,3,'fff6c0',7,-.55),.16,-250,0,.42,.45,5);c.nevoa(.18,-70,60,'fbf6c4',.34,4,5)
    c.camada('meio',troncos_longe(1024,300,21,'9cba66',.50,((40,3,60),(520,4,80),(850,2,40)),(9,22),luz='f6f0a8'),.24,-292);c.faixa('copa2',copa_longe(1024,250,23,'8cb05e',.46,cachos(1024,23,10,(60,206),(46,108),(20,42),((280,90),(690,60)))),.24,-292,[150,236,1.8,2,13],64)
    c.faixa('moitas1',moitas(1024,60,31,P_COPA2,'94b864',.44,9),.30,-54,[54,8,1.6,2,10],32);c.nevoa(.36,-54,50,'f8f4b8',.26,6,7)
    c.camada('perto',troncos_longe(1408,300,41,'4c7a40',.34,((180,2,60),(640,3,100),(1190,3,80)),(15,31),luz='e8e488'),.52,-292);c.faixa('copa3',copa_longe(1408,240,43,'3f7040',.30,cachos(1408,43,9,(40,196),(50,112),(20,38),((390,110),(930,90)))),.52,-292,[140,226,2.2,3,12],32)
    c.camada('luz2',raios(1408,250,33,'fffbd0',5,-.6),.60,-250,0,.17,.6,7);c.faixa('moitas2',moitas(1408,64,45,P_COPA2,'3f7440',.24,10),.52,-50,[58,8,2,2,10],32)
    # ---- chão da mata: folha caída, musgo em almofadas, raiz, pedra e o regato
    H=CHAO+BARRA;yy,xx=grade(LARG,H);Y=yy-BARRA;g_=fbm(LARG,H,170,44,645,4,g=.56)+.20*onda((26-Y)/44.)+.16*onda((Y-128)/40.);c.terra=mistura_chao(folhico(LARG,H,641,FO,NOVAS,.024),almofadas(LARG,H,643,MU),g_>.585,MU,647);c.terra=indexa(pisado(c.terra,649,.55,92,64),72);sol_no_chao(c.terra,651,(1.20,1.15,.94),.585)
    corte(c.terra,170+BARRA,pal('1e1428 31203a 432334 5f3433 713446 8a5a40'),'101a16',66)
    mae=beira_acesa(pe_solto(colosso(560,300,71,PT,84,musgo=MU[:7],galho=((.30,1,60),)),70),OU);X=1392
    raizes_no_piso(c,[[(X-140,0,19),(X-196,14,16),(X-252,32,12),(X-306,54,8),(X-376,64,5),(X-446,60,1.5)],[(X-84,8,20),(X-122,30,16),(X-160,58,12),(X-222,88,8.5),(X-272,120,6),(X-338,134,1.6)],[(X-20,12,20),(X+6,48,15),(X-16,90,10),(X+30,132,7),(X+16,172,3)],[(X+80,8,20),(X+128,28,16),(X+176,52,11),(X+206,84,8),(X+270,102,5),(X+338,98,1.5)],[(X+150,2,18),(X+214,20,13),(X+272,34,9),(X+338,42,5),(X+402,36,1.4)],[(880,170,8),(806,150,7),(742,154,5),(690,172,2)],[(2100,20,11),(2040,44,8),(1976,54,6),(1900,48,1.5)],[(-60,12,16),(-14,38,12),(54,60,8),(128,62,1.5)],[(90,176,9),(170,152,7),(262,150,5),(330,164,1.5)]],653,PT,.30,MU[1:7])
    for i,(x,y,w,h) in enumerate(((214,66,96,22),(262,84,40,12),(422,58,52,13),(700,64,88,21),(752,82,36,11),(786,138,66,17),(1000,128,104,24),(1064,146,44,13),(1130,62,46,13),(1560,140,92,21),(1622,124,40,12),(1690,74,58,15),(1790,132,70,18),(1936,88,86,20),(1996,104,38,11),(96,132,64,16))):a=pedra_de_mata(w,h,711+i*3,PE[:7],MU[1:],.46+.10*(i%3));sombra(c.terra,x+MARGEM+2,y+BARRA-3,w*.52,5,.66);base(c.terra,a,x+MARGEM,y+BARRA)
    m,x0,y0=fita_dagua([(596,-8,15),(572,12,18),(604,40,21),(646,68,24),(612,98,28),(556,126,33),(532,156,39),(556,186,44)],655);M=no_chao(m,x0,y0);ST=degraus_no_vau(M,657,PE[:7],MU[1:6]);RG=dict(p='1c4038 265648 36705a 4c8c6e 6caa86 98c8a0 c8e4bc f8fbe0'.split(),e=['fffbe8','c8e4bc'],v=[10,18],b='fffbd8',r=60,k=.8);ag=raso(c,m,x0,y0,661,RG,pal('f6f2b2 cedd80 90bc62 5a8a5a'),'2c4c38',beira=pal('6c5a3e 8e7a50 b4a06a d8c890'),pedras=[(x,y-4,a.shape[1]*.44) for a,x,y in ST])
    # ---- a cascata e o rio
    r1=Rio([(424,-9),(470,-30),(560,-37),(700,-39),(810,-35),(880,-24),(938,-8)],[(424,-7),(470,2),(560,7),(700,8),(810,4),(880,-3),(938,-7)],1701);r2=Rio([(1794,-9),(1846,-34),(1930,-40),(2040,-39),(2192,-42)],[(1794,-7),(1846,1),(1930,4),(2040,-1),(2192,-5)],1703);atras=vazio(LARG,HOR+28);g=c.grupo();PM=MU
    vv=[fl('arvores',i*80,0,79,96) for i in (0,1)]+[fl('extras',i*80,0,80,96) for i in (0,1)];mo=fl('detalhes',0,0,32,32);pe=fl('detalhes',32,0,32,32);to=fl('detalhes',64,0,32,32)
    def longe_(a,x,rio,d=5,pf=None):y=int(rio.yt[int(x)-rio.xa]-9-d);g.poe(a,x,y,pf);base(atras,a,x+MARGEM,HOR+y)
    gg=beira_acesa(colosso(300,224,75,PT,44,7,musgo=MU[:7],nos=1,raizes=((-2.2,1.,.34),(-1.2,.96,.32),(-.4,1.02,.30),(.6,1.02,.30),(1.5,.97,.34),(2.4,1.,.32))),OU);longe_(gg,1932,r2,-4)
    for x,i,q in ((452,1,r1),(790,3,r1),(862,0,r1),(1826,3,r2),(2070,2,r2)):longe_(vv[i],x,q,6+i%2*2,raiz(vv[i],2.6,4,9,.74,.05))
    for x,a,q in ((770,mo,r1),(826,pe,r1),(900,mo,r1),(1862,mo,r2),(2010,pe,r2),(2110,mo,r2)):longe_(a,x,q,3,raiz(a,1.2,2,7,.8,.1) if a is mo else None)
    PB=pal('2a1a2a 432334 5f3433 7a4a35 90703e a68247 c9a666')
    for q,s_,pt in ((r1,1711,40),(r2,1713,(40,0))):lon,yl=beira_longe(q.W,q.yt,s_,PB,PM,SEX,alt=(6,12),campo=13,raizes=PT,pontas=pt);c.fixo('margem%d'%s_,lon,q.xa,yl);cola(atras,lon,q.xa+MARGEM,HOR+yl)
    pen=beira_acesa(rochedo(330,184,1731,PE,MU[1:6],(176,74,34)),OU,f=.5);xc=606;base(atras,pen,xc+MARGEM,HOR-22);c.fixo('rochedo',pen,xc-165,-22-184);g=c.grupo();cv=[cipo(h,s_,P_COPA[2:9],.5) for h,s_ in ((34,3),(26,5),(46,8))];xq=xc-165+176;lb=labio(pen,176);q=queda(58,184-lb+22-15-10,1741,pal('1f6a6a 2f8a84 4cac9c 7accb0 b0e6c8 e0f8dc ffffff'),8,topo=6,fios=(2.6,34));nq=q.shape[1]//8;base(atras,q[:,:nq],xq+MARGEM,HOR-15)
    for x,y,i in ((xq-46,-118,0),(xq-62,-96,1),(xq+44,-122,2),(xq+66,-104,0),(xq+90,-84,1),(xq-88,-72,2)):g.pendura(cv[i],x,y,penduro(cv[i],2.8,4,0))
    for x,y,rx in ((484,-12,9),(516,-22,7),(560,-8,7),(700,-14,10),(744,-24,7),(806,-10,8),(866,-14,6)):r1.pedra(x,y,rx)
    for x,y,rx in ((1880,-10,8),(1916,-26,7),(2046,-14,9),(2096,-26,7)):r2.pedra(x,y,rx)
    r1.queda(xq,66,-19);AG=dict(p='12463c 1c5e4e 2a7a62 409474 64b088 94cca0 c4e4b8 f4fbdc'.split(),e=['ffffff','c4e4b8'],v=[13,22],b='fffbd8',r=40,k=.9)
    for i,q_ in enumerate((r1,r2)):q_.mapa(atras,0,AG,ceu_=pal('f6f2b2 b0ce6e 6a9a62 2f6a5a'),mistura='1c5e4e',m_f=.30,fundo=1.6);c.mapas.append(q_.p);c.op('a',len(c.mapas)-1)
    c.quadros([(q,8,xq,-15,11)]);c.op('v',[[xq-18,-20,34,7,'#f4fbe8',6,9,4],[xq+16,-20,40,7,'#f4fbe8',6,8,4]]);pedras_do_rio(c,type('P',(),dict(pedras=r1.pedras+r2.pedras)),PE,MU[3:])
    ai=arco_iris(236,118,112,116,108,138,4);c.camada('arco',np.concatenate([vazio(xq+18-112+130,118),ai,vazio(2400-(xq+18-112+130)-236,118)],1),1,-112,0,1,.45)
    yb,cr=nossa_margem(c,[r1,r2],1751,SEX,elevacoes=[(x,l,y) for x,l,y in ((-60,60,-18),(150,60,-9),(336,84,-22),(1072,90,-24),(1392,190,-9),(1712,84,-23))],limiar=-6);luz_na_crista(c,yb,'f0eea0',.6);c.lugar=len(c.f);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    c.f.pop();c.op('a',ag);poe_degraus(c,'vau',ST);PJ=pal('1c3a24 2c5a2c 3f7a34 64983e 98be54 d4e48c');jj=[junco(20+i*3,40+i,PJ,pal('4a2a1e 8a4f2c'),6+i%3) for i in range(5)];tu=[junco(9+i*2,70+i,MU[2:],None,6,14) for i in range(4)];crista(c,c.grupo(),yb,cr,tu[:3],1757);g=c.grupo();r=random.Random(29)
    for k in range(34):
        x=r.choice((r.randrange(440,520),r.randrange(680,930),r.randrange(1810,2180)));q_=r1 if x<1000 else r2;a=jj[r.randrange(5)]
        if q_.yb[x-q_.xa]>q_.yt[x-q_.xa]+14:g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    # ---- o que fica em pé
    e=beira_acesa(colosso(330,300,73,PT,46,7,musgo=MU[:7],nos=1,raizes=((-2.4,1.,.34),(-1.3,.95,.32),(-.5,1.04,.30),(.5,1.03,.30),(1.4,.96,.34),(2.6,1.,.32))),OU);c.em(pe_solto(e,72),-34,12,.8);assenta_largo(c,X,13,215,12,.58);c.em(mae,X,18,.8)
    cipos(c,c.gb,[(X-104,-134,70),(X-66,-140,54),(X-30,-150,40),(X+58,-142,82),(X+96,-136,60),(X+130,-122,44)],1791,MU[1:7])
    ido=beira_acesa(idolo(126,148,5,PE,MU[2:]),OU,f=.6);assenta_largo(c,884,13,74,8);c.em(deita(ido,3),884,12,.7);c.em(monte(150,26,83,PE,MU[3:],12),884,17,0);VM='7a1f2c a8323a d6503f ef8a5a';RX='5a2a6a 8446a0 b56fd0 e3a8f0'
    for x,s_,k,d in ((832,1.4,RX,17),(850,.9,RX,19),(944,1.2,VM,16),(X-206,1.6,VM,18),(X-186,1.0,VM,20),(X+214,1.5,RX,17),(X+236,1.0,RX,18),(238,1.3,VM,12),(222,.8,VM,13),(462,1.1,RX,13)):c.em(cogumelo(s_,k),x,d,.8)
    c.em(pe,430,11);c.em(fl('detalhes',96,0,32,32),720,12);c.em(to,1630,10)
    sa=[samambaia(48+8*i,30+5*i,s_,MU[1:6]) for i,s_ in enumerate((3,5,9))];fl_=[fl('detalhes',i*32,32,32,32) for i in range(4)]
    for x,i,d in ((66,1,13),(252,0,11),(778,2,14),(X-150,2,21),(X+98,1,24),(X-244,1,15),(1820,1,13),(2092,2,14)):c.vivo(sa[i],x,d,raiz(sa[i],2.4,4,6,1),c.gb,.8)
    for x,w,h,s_,f_ in ((186,56,34,91,'e8e0a0 f4ecb8 fffbe0 ffffff'),(1000,44,26,93,None),(1146,46,28,95,'c05080 e078a0 f8a8c4 ffe0ec'),(1652,50,28,97,None),(2140,70,46,99,None)):a=moita(w,h,s_,P_COPA[2:],f_);c.vivo(a,x,11,raiz(a,2.0,3,8,.92,0),c.gb,.8)
    r=random.Random(9)
    for x in range(-130,2190,46):
        if r.random()<.42 and not 1925<x<2090:a=fl_[r.randrange(4)];c.gb.poe(a,x+r.randrange(-12,12),11+r.randrange(5),raiz(a,2,3,4,1))
    passagem(c,1,c.gb,mo,P_TRONCO,MU[2:],fl_[0]);r=random.Random(31)
    for k in range(60):x=r.randrange(-120,2180);y=r.choice((r.randrange(16,44),r.randrange(134,168)));a=tu[r.randrange(4)] if r.random()<.75 else fl_[r.randrange(4)];(c.gb if y<60 else c.gc).poe(a,x,y,raiz(a,2,3,4,1)) if not M[y+BARRA,x+MARGEM] else None
    plano_da_mata(c,c.ga,c.gb);al=copa_longe(1408,76,681,'0f1c1c',.0,cachos(1408,681,12,(-24,6),(30,110),(14,30),((330,110),(980,90))),pal('0c1618 10242a 143a30 1c5236 2c6e38 4a8c3c 84b84c'),(9,17),1.1)
    def luzes():c.manchas(4,164,'fff2a0',.13,1.8,41,64,.55);c.camada('feixe',feixes(47,[(120,-262,40,.62,330),(250,-262,64,.62,350),(980,-262,46,.62,330),(1090,-262,70,.62,360),(1560,-262,54,.62,340),(1690,-262,30,.62,320)],'fff4b8'),1,-HOR,0,.30,.45)
    fecho_de_mata(c,yb,1781,MU[1:],pal('0c1816 10261e 183a26 24522c 3a6e34 5c8c40'),al,pal('0f1c18 143024 1c4a2c 2c6a34 46883c 6ca84a'),[['66963e','b2ca66'],['b8a838','f0e07a'],['a85a28','f0b058'],['487a34','8ab04c']],['fff2b4','ffffe6'],(luzes,))
    c.solta('borboleta',5,[['f8e070','5a3a1e'],['f49ac0','4a2038'],['9ad8f8','1e3a5a']],-40,70);c.op('e','peixe',7,8,['#2f6a5a','#e8f4d8','#fffbe0'],1);c.op('e','bando',23,-84,'#4a6a3a',7,'a')
    c.sons=[['queda',xq,300,.9],['rio',620,260,.5],['rio',2000,330,.45],['vento',1024,1400,.35]];return leve(c,dict(chao=(30,28)))
SEX=pal('4a3230 6c4a3c 90694a b48c5e d2b07a ecd49c')
P_AZ=pal('0c1c30 12304a 1a4a5c 266470 3c8484 62a898 98ccb0 d0ecc8');T2=pal('14122a 241c3a 33283f 46364a 5e4852 7a6060 987c6c b89c80 d8c09c');MV=pal('0c2430 12343c 184a46 1f6450 2f8058 56a060 8cc474 ccec9c');PR=pal('18222e 283642 3a4a54 50646a 6c8280 8ea49a b4c4b0 dce4cc');LZA='7fe8d8'
AZC='0c2c48 12486a 1c7c98 3cb8c4 84e6dc d8fff4';VIC='241a54 40308a 6650bc 9484e6 c4b8fa f4eeff';VEC='0c3a34 14604a 2a9660 68cc74 b4f08c f2ffd0'
def arcos_de_raiz(w,h,seed,L,p,cor_,f,luz=None):
    """raízes colossais que saem do chão, sobem e voltam a entrar, com a mata aparecendo por baixo. L=[(x0, x1, altura, raio)]. Repete na largura"""
    b=vazio(w*2,h);r=random.Random(seed)
    for i,(x0,x1,al,R) in enumerate(L):
        for k in (0,w):
            m=(x0+x1)/2+k;d=(x1-x0)/2;t=vazio(w*2,h);tubo(t,curva([(m-d-R*1.4,h+10,R*1.35),(m-d*.86,h-al*.42,R*1.08),(m-d*.40,h-al*.92,R*.86),(m+d*.12,h-al,R*.80),(m+d*.62,h-al*.74,R*.90),(m+d*.94,h-al*.26,R*1.12),(m+d+R,h+10,R*1.4)]),p,seed+i,casca=.66)
            for q in range(3):s=r.choice((-1,1)) if k==0 else s;u=.2+.3*q;X=m-d+2*d*u;tubo(t,curva([(X,h-al*(.55+.38*math.sin(u*3.1)),R*.34),(X+14*(1 if q%2 else -1),h-al*.40,R*.24),(X+24*(1 if q%2 else -1),h-al*.16,R*.16),(X+20*(1 if q%2 else -1),h+3,R*.2)]),p,seed+i*9+q,casca=.6)
            projeta(b,t[...,3]>0,5,4,.6,5);cola(b,t,0,0)
    o=dobra(b,w)
    if luz:o=beira_acesa(o,luz,(1,-1),.5,2);o=beira_acesa(o,luz,(-1,-1),.5,2)
    return nevoa(o,cor_,f)
def aceso(c,a,x,dy,luz=None,comp=.0,g=None,forca=1.):
    """cogumelo gigante: a peça, o clarão no chapéu e a mancha de luz no chão. luz=(dx, y do alto, raio, cor)"""
    c.em(a,x,dy,comp,1);dx,y,R,k=luz;c.LZ.append([int(x+dx),int(dy-a.shape[0]+y),int(R*.95),k]);c.LZ.append([int(x+dx*.5),int(dy+5),int(R*1.05),k,.34])
def abre_arco(a,seed):
    """tira o breu do vão: o arco volta a ser só pedra, com a mata aparecendo por ele"""
    h,w=a.shape[:2];yy,xx=grade(w,h);X=np.abs(xx-w*.50)/(w*.235);v=(yy>h*.34)&(X<1)&((yy>h*.52)|(X*X+((yy-h*.52)/(h*.21))**2<1));v=quebra(v,seed,1.6,8);o=a.copy();o[v]=0;b=nd.binary_dilation(v,iterations=2)&~v&(o[...,3]>0);o[b,:3]=np.clip(o[b,:3]*1.18+10,0,255).astype(np.uint8);return o
def fio_de_luz(c,V,seed,cores,n=12):
    """o miolo aceso das raízes: um fio fraco que nunca apaga, assado no chão, e o pulso que corre por ele"""
    T=c.terra;p=pal(cores);r=np.random.RandomState(seed)
    for P in V:
        C=curva([(x,y-g*.42,g) for x,y,g in P],10)
        for i,(x,y,g) in enumerate(C):
            for j in range(3):
                q=i+j/3.;a=C[min(len(C)-1,i+1)];X=int(x+(a[0]-x)*j/3.+MARGEM);Y=int(y+(a[1]-y)*j/3.+BARRA)
                if 1<=X<LARG-1 and 0<=Y<T.shape[0]-1 and T[Y,X,3] and (int(q*1.7)%9)<7:
                    T[Y,X,:3]=p[2 if (int(q*1.3)%7)<4 else 1]
                    for dx,dy in ((0,1),(1,0),(-1,0)):T[Y+dy,X+dx,:3]=(T[Y+dy,X+dx,:3]*.62+p[1]*.38).astype(np.uint8)
    pulsos(c,[[(x,y-g*.42,g) for x,y,g in P] for P in V],0,0,1,0,cores,n,8,seed)
def bosque2():
    c=Sitio('bosque2','245a62','0a141c',sx=.0,sy=.20,k=(.60,.66,.74));c.vaos=[336,976,1712];c.ar=('5fa090',.34);cl=lambda a,f=.55,e=2:beira_acesa(beira_acesa(a,'8fe8cc',(1,-1),f,e),'8fe8cc',(-1,-1),f*.8,e)
    c.camada('ceu',ceu(1024,300,'10283c 163a4a 1e505a 2c6a6c 44887e 6cac92 a0ceaa d0e8c4',15,.12,.6,1.1),.03,-292)
    c.camada('longe',troncos_longe(1024,300,111,'74b49c',.74,((90,4,70),(470,4,60),(800,4,80)),(5,16),P_TRONCO_S),.10,-292);c.faixa('copa1',copa_longe(1024,250,113,'5a9c8c',.68,cachos(1024,113,10,(70,214),(44,104),(22,46),((280,70),(650,60))),P_AZ),.10,-292,[150,240,1.4,2,14],64)
    c.camada('luz',raios(1024,250,13,'c8f4d8',5,-.35),.16,-250,0,.22,.6,6);c.nevoa(.18,-74,64,'a8dcc0',.34,-5,5)
    c.camada('meio',troncos_longe(1024,300,121,'3a7a78',.52,((30,3,50),(420,3,70),(780,3,60)),(9,24),P_TRONCO_S,luz='a8e4c8'),.24,-292);c.faixa('copa2',copa_longe(1024,250,123,'2f6a6c',.44,cachos(1024,123,10,(60,206),(46,108),(20,42),((210,80),(620,70))),P_AZ),.24,-292,[150,236,1.8,2,13],64)
    c.faixa('moitas1',moitas(1024,60,131,P_AZ,'3a7a76',.40,9),.30,-54,[54,8,1.6,2,10],32);c.nevoa(.36,-54,50,'9cdcc4',.30,-7,7)
    c.camada('perto',arcos_de_raiz(1408,180,141,((60,330,118,17),(430,560,70,11),(620,980,140,20),(1040,1180,60,10),(1160,1400,104,15)),T2,'1c4a56',.30,'9ce8cc'),.52,-172);c.faixa('moitas2',moitas(1408,64,145,P_AZ,'1c4c56',.24,10),.52,-50,[58,8,2,2,10],32);r=random.Random(149);q=c.grupo(.52,1408)
    for i in range(11):
        x=int((i+r.random())*128);s_=r.uniform(.9,1.9);k=(AZC,AZC,VIC,VEC)[i%4];a=nevoa(cogumelo(s_,k),'1c5a62',.22);q.poe(a,x,2)
    # ---- chão: musgo em almofadas, raízes com fio de luz e o vau
    H=CHAO+BARRA;yy,xx=grade(LARG,H);Y=yy-BARRA;TE=pal('1a1e30 28293c 3b3648 524756 6c5d64 897972 a99a88 c6bc9e');gg=fbm(LARG,H,150,40,745,4,g=.56)-.20*np.exp(-((Y-88)/36.)**2);mu=almofadas(LARG,H,743,MV,(12,40),man_=.56);c.terra=mistura_chao(folhico(LARG,H,741,TE,('1c4a4c 2c7068 58a084','3a2c50 584878 8878a8'),.05,.8),mu,gg>.375,MV,747);c.terra=indexa(pisado(c.terra,749,.55,92,60),72)
    corte(c.terra,170+BARRA,pal('17142a 231c38 33263f 47334a 5e4452 705660'),'0a141c',76);X=656
    V=raizes_no_piso(c,[[(X-140,0,19),(X-200,16,15),(X-262,38,11),(X-330,52,8),(X-410,46,5),(X-486,54,1.6)],[(X-84,8,20),(X-116,34,16),(X-176,66,12),(X-206,104,8.5),(X-280,132,6),(X-352,140,1.6)],[(X-16,12,20),(X+10,50,15),(X-20,94,10),(X+22,134,7),(X-4,172,3)],[(X+80,8,20),(X+122,32,16),(X+164,62,11),(X+226,84,8),(X+290,78,5),(X+350,90,1.5)],[(X+150,2,18),(X+206,20,13),(X+262,30,9),(X+322,24,5),(X+380,32,1.4)],[(1500,16,13),(1556,40,10),(1600,72,7),(1672,86,5),(1750,78,1.5)],[(1940,8,18),(1886,34,13),(1840,70,9),(1770,96,6),(1690,122,1.6)],[(2010,20,16),(1984,60,12),(1996,104,9),(1940,140,6),(1880,158,1.6)],[(60,170,9),(140,148,7),(230,146,5),(300,160,1.6)]],753,T2,.24,MV[2:]);fio_de_luz(c,V,757,'0e4a58 1c8a92 58d8cc c4fff0')
    for i,(x,y,w,h) in enumerate(((208,70,86,20),(262,92,40,12),(392,96,58,15),(596,150,74,18),(846,124,88,20),(904,142,40,12),(1436,132,80,19),(1486,114,36,11),(1640,142,60,15),(1800,140,84,20),(60,100,54,14),(1612,44,50,13))):a=pedra_de_mata(w,h,811+i*3,PR[:7],MV[2:],.50);sombra(c.terra,x+MARGEM+2,y+BARRA-3,w*.52,5,.62);base(c.terra,a,x+MARGEM,y+BARRA)
    m,x0,y0=fita_dagua([(1204,-10,44),(1190,18,56),(1232,54,66),(1210,96,78),(1172,140,90),(1190,190,100)],755,.40,8.);M=no_chao(m,x0,y0);ST=degraus_no_vau(M,759,PR[:7],MV[2:],(20,42),.30);VA=dict(p='0e2c3c 143e4c 1c5460 2a6e74 44908a 70b8a4 a8dcc4 e8fff0'.split(),e=['e8fff0','a8dcc4'],v=[6,10],b='c8fff0',r=80,k=.5)
    # ---- o rio: chega do trecho vizinho e volta a aparecer atrás do vau
    r1=Rio([(-144,-41),(0,-40),(120,-38),(196,-28),(244,-9)],[(-144,-5),(0,-3),(120,2),(196,0),(244,-7)],2711);r2=Rio([(1062,-9),(1104,-32),(1200,-40),(1330,-41),(1460,-38),(1560,-28),(1614,-9)],[(1062,-7),(1104,1),(1200,6),(1330,4),(1460,1),(1560,-2),(1614,-7)],2713);atras=vazio(LARG,HOR+28);g=c.grupo();mo=troca(fl('detalhes',0,0,32,32),MV,.05,.95);vv=[troca(fl('arvores',i*80,0,79,96),MV,.02,1) for i in (0,1)]
    def longe_(a,x,rio,d=5,pf=None):y=int(rio.yt[int(x)-rio.xa]-9-d);g.poe(a,x,y,pf);base(atras,a,x+MARGEM,HOR+y);return y
    gg_=cl(colosso(300,224,177,T2,42,7,musgo=MV[:7],nos=1,raizes=((-2.2,1.,.34),(-1.2,.96,.32),(-.4,1.02,.30),(.6,1.02,.30),(1.5,.97,.34),(2.4,1.,.32))));longe_(gg_,86,r1,-4)
    for x,s_,k,rio in ((-20,1.5,AZC,r1),(6,1.0,AZC,r1),(172,1.7,VIC,r1),(1118,1.6,AZC,r2),(1376,2.1,AZC,r2),(1402,1.3,AZC,r2),(1560,1.4,VEC,r2)):y=longe_(cogumelo(s_,k),x,rio,3);c.LZ.append([x,int(y-12*s_),int(20+10*s_),'#'+k.split()[3]])
    for x,rio in ((-70,r1),(40,r1),(204,r1),(1096,r2),(1160,r2),(1440,r2),(1586,r2)):longe_(mo,x,rio,3,raiz(mo,1.2,2,7,.8,.1))
    PB=pal('14142a 241e38 382c46 524254 72605e 92806c b4a484')
    for q,s_,pt in ((r1,2731,(0,40)),(r2,2733,40)):lon,yl=beira_longe(q.W,q.yt,s_,PB,MV,PR[2:],alt=(6,12),campo=13,raizes=T2,pontas=pt);c.fixo('margem%d'%s_,lon,q.xa,yl);cola(atras,lon,q.xa+MARGEM,HOR+yl)
    # degraus de pedra com a queda dupla
    pd=cl(rochedo(196,96,2741,PR,MV[2:],(98,46,30)),.45);xc=1262;base(atras,pd,xc+MARGEM,HOR-24);c.fixo('degraus',pd,xc-98,-24-96);QA=pal('0e3a50 165a70 20808c 3aa8a8 7ad8c8 b8f4e0 f0fff8');lb=labio(pd,98,8);q1=queda(30,96-lb+24-15-10,2751,QA,8,topo=4,fios=(2.4,22),espuma=.8);base(atras,q1[:,:q1.shape[1]//8],xc+MARGEM,HOR-15);cv=[cipo(h_,s_,MV[2:],.5) for h_,s_ in ((28,3),(20,5),(36,8))];g=c.grupo()
    for x,y,i in ((xc-46,-86,0),(xc-30,-100,2),(xc+36,-96,1),(xc+52,-88,0),(xc+70,-74,1)):g.pendura(cv[i],x,y,penduro(cv[i],2.4,4,0))
    for x,y,rx in ((-60,-24,7),(40,-14,8),(150,-24,6)):r1.pedra(x,y,rx)
    for x,y,rx in ((1130,-14,8),(1196,-26,6),(1330,-12,9),(1420,-26,7),(1500,-12,8)):r2.pedra(x,y,rx)
    r2.queda(xc,38,-19);AG=dict(p='081026 0a1c34 0e2f4a 13455e 1b5f74 28808c 3fa8a4 72d4c2 b0f2dc e4fff2'.split(),e=['e4fff2','8fe4d0'],v=[12,21],b='c8fff0')
    for q_ in (r1,r2):q_.mapa(atras,0,AG,ceu_=pal('d0e8c4 6cac92 2c6a6c 163a4a 0c2440'),mistura='0a2038',m_f=.36,fundo=1.2);c.mapas.append(q_.p);c.op('a',len(c.mapas)-1)
    c.quadros([(q1,8,xc,-15,11)]);c.op('v',[[xc-10,-20,24,5,'#d8f8ec',5,8,3],[xc+12,-20,28,5,'#d8f8ec',5,8,3]]);pedras_do_rio(c,type('P',(),dict(pedras=r1.pedras+r2.pedras)),PR,MV[3:])
    yb,cr=nossa_margem(c,[r1,r2],2771,PR[2:],elevacoes=[(x,l,y) for x,l,y in ((336,84,-22),(656,190,-9),(976,74,-23),(1712,84,-23),(1900,110,-12),(2110,60,-20))],limiar=-6);luz_na_crista(c,yb,'9ce8c0',.55);ag=raso(c,m,x0,y0,761,VA,pal('d0e8c4 8cc8a8 4a9088 2a6a70 1a4a5a'),'143e4c',beira=PR[2:],pedras=[(x,y-4,a.shape[1]*.42) for a,x,y in ST],fundo=1.4,raso_=2.2);c.lugar=len(c.f);c.fixo('chao',c.terra,-MARGEM,-BARRA);c.f.pop();c.op('a',ag);poe_degraus(c,'vau',ST)
    PJ=pal('10302e 1b5c42 2f8a4e 5fb060 9ad47a d0f0a0');jj=[junco(20+i*3,140+i,PJ,pal('3a2430 7a5040'),6+i%3) for i in range(5)];tu=[junco(9+i*2,170+i,MV[2:],None,6,14) for i in range(4)];crista(c,c.grupo(),yb,cr,tu[:3],2777);g=c.grupo();r=random.Random(29)
    for k in range(34):
        x=r.choice((r.randrange(-140,200),r.randrange(1090,1130),r.randrange(1330,1590)));q_=r1 if x<400 else r2;a=jj[r.randrange(5)]
        if q_.yb[x-q_.xa]>q_.yt[x-q_.xa]+14 and not M[int(yb[x+MARGEM])+6+BARRA,x+MARGEM]:g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    # ---- marco: a árvore de rosto
    oca=colosso(560,300,171,T2,88,musgo=MV[:7],nos=0);LR=rosto(oca,280,226,.98,9,T2,'0e3a50 1a6a80 34a8b0 7ae0d0 d8fff0');orelhas(oca,[(192,238,20),(204,228,13),(182,220,14),(360,244,22),(374,232,14),(354,216,15),(382,220,12),(206,176,17),(348,168,16)]);oca=cl(pe_solto(oca,172));assenta_largo(c,X,13,215,12,.55);c.em(oca,X,18,.0,1)
    for x,y,q_ in LR:c.LZ.append([int(X-280+x),int(18-300+y),int(q_*1.25),'#58d0c8'])
    for x,y,w in ((192,238,20),(182,220,14),(360,244,22),(374,232,14),(206,176,17)):c.LZ.append([X-280+x,18-300+y+3,int(12+w),'#45c4c8'])
    # ---- marco: os cogumelos gigantes
    for x,dy,h,w,s_,k,inc in ((1106,13,132,112,3,AZC,10),(1084,17,76,56,5,VIC,-6),(1146,21,50,38,7,AZC,5),(1350,14,116,96,9,AZC,-10),(1398,18,80,60,11,VIC,8),(1318,21,46,34,13,VEC,-4),(832,14,98,76,15,AZC,8),(866,18,54,42,17,VIC,-5),(470,14,72,54,19,VIC,-7),(444,18,42,32,21,AZC,4),(1832,14,92,66,23,VIC,-8),(1812,20,44,34,25,AZC,4)):a,(dx,yl)=cogumelao(h,w,s_,k,inc);aceso(c,cl(a,.4,1),x,dy,(dx,yl,int(w*.72+14),'#'+k.split()[3]))
    # ---- marco: a ruína engolida
    XR=1500;ar_=troca(cresce(R('arcao'),1.16,3),PR,.02,.98);ar_=abre_arco(ar_,7);ar_=ferida(ar_,7,7,PR[2:],(5,12));hh,ww=ar_.shape[:2];o=vazio(ww+120,hh+34);base(o,ar_,o.shape[1]//2,o.shape[0]-6);cx=o.shape[1]//2;hh=o.shape[0]
    for i,P in enumerate(([(cx+46,-8,17),(cx+30,26,14),(cx+44,64,12),(cx+66,100,12),(cx+92,hh-10,15),(cx+120,hh+4,8)],[(cx+38,-8,12),(cx+4,22,10),(cx-34,34,9),(cx-58,70,8),(cx-56,110,8),(cx-82,hh-6,10),(cx-112,hh+3,5)],[(cx+50,10,9),(cx+20,40,6),(cx+2,58,4.5),(cx-6,84,3),(cx-2,104,1.2)],[(cx+58,50,8),(cx+34,84,6),(cx+40,118,6),(cx+22,hh+2,6)],[(cx-54,60,6),(cx-30,84,4),(cx-34,110,2),(cx-28,126,1)])):raizona(o,P,T2,2801+i,fios=3)
    musgo_em(o,2811,MV[2:],.38,(2,9));trepadeira(o,2813,MV[1:],16,(12,44),pal('84e6dc c4b8fa'));assenta_largo(c,XR,13,92,8);c.em(cl(o),XR,16,.0,1);c.em(cl(troca(fuste(.62,61,quebrada=20),PR)),1416,14,.0,1);c.em(cl(troca(bloco(44,22,63,gira=-9),PR)),1590,17,.0,1);c.em(troca(bloco(28,15,65,gira=14),PR),1440,21,.0,1)
    # ---- o fim: a raiz-mãe fecha o caminho
    fm=cl(colosso(420,300,191,T2,70,9,musgo=MV[:7],nos=2,raizes=((-2.7,1.,.32),(-1.8,.94,.30),(-1.1,1.02,.30),(-.4,1.05,.28),(.5,1.,.30),(1.4,1.,.34),(2.2,.95,.3))));c.em(pe_solto(fm,192),1990,16,.0,1);orl=[(1948,-60,18),(1938,-48,12),(1956,-36,14)]
    sa=[samambaia(48+8*i,30+5*i,s_,MV[1:6]) for i,s_ in enumerate((23,29,33))];fl_=[fl('detalhes',i*32,32,32,32) for i in (1,3)]
    for x,i,d in ((236,0,12),(428,1,13),(X-168,2,21),(X+112,1,23),(1086,1,19),(1434,2,18),(1566,1,19),(1830,1,16),(1900,2,22)):c.vivo(sa[i],x,d,raiz(sa[i],2.4,4,6,1),c.gb,.0)
    for x,w,h,s_ in ((262,40,26,191),(1056,40,26,193),(1650,44,26,195),(906,44,26,197)):a=moita(w,h,s_,MV[1:]);c.vivo(a,x,11,raiz(a,2.0,3,8,.92,0),c.gb,.0)
    r=random.Random(19)
    for x in range(-130,1880,42):
        if r.random()<.5 and not -40<x<130 and not M[14+BARRA,x+MARGEM]:a=fl_[r.randrange(2)];c.gb.poe(a,x+r.randrange(-10,10),11+r.randrange(5),raiz(a,2,3,4,1))
    passagem(c,-1,c.gb,mo,T2,MV[2:],fl_[0]);BR=[(tronco_caido(150,58,2791,T2,MV[2:]),2150,98,None)];r=random.Random(43)
    for y in range(20,178,12):
        for x in (2090+r.randrange(0,26),2138+r.randrange(0,40)):a=(mo,sa[0],sa[1],moita(56,34,int(y*3+x),MV[1:]))[r.randrange(4)];BR.append((a,x+(18 if 60<y<106 else 0),y+r.randrange(0,7),raiz(a,1.4,2,7,.88,.1)))
    for x,y,s_,k in ((2084,60,1.5,AZC),(2100,128,1.9,VIC),(2122,150,1.2,AZC)):BR.append((cogumelo(s_,k),x,y,None));c.LZ.append([x,int(y-12*s_),int(22+10*s_),'#'+k.split()[3]])
    barreira(c,c.gc,BR)
    for k in range(56):
        x=r.randrange(-120,1880);y=r.choice((r.randrange(16,42),r.randrange(134,168)));a=tu[r.randrange(4)] if r.random()<.8 else fl_[r.randrange(2)]
        if not M[y+BARRA,x+MARGEM]:(c.gb if y<60 else c.gc).poe(a,x,y,raiz(a,2,3,4,1))
    plano_da_mata(c,c.ga,c.gb);al=copa_longe(1408,76,781,'0b1220',.0,cachos(1408,781,12,(-24,6),(30,110),(14,30),((420,100),(1060,90))),pal('070d18 0b1a26 10303a 164a48 1f6654 3a8a64 74b880'),(9,17),1.1);r=random.Random(787)
    for i in range(5):x=int((i+.2+.6*r.random())*281);b=vazio(1408,76);s_=r.choice((-1,1));tubo(b,curva([(x-s_*60,-8,8),(x,14,7),(x+s_*36,34,4.6),(x+s_*62,62,1.2)]),pal('070b16 0e1424 161c30 20283c'),i,fios=3);cola(al,b,0,0,atras=True)
    def luzes():c.op('e','olhos',13,'#e8f58d',330,-58,3.6);c.manchas(4,164,'9adcc0',.12,1.3,43,64,.55);c.nevoa(1.0,-36,48,'b0ecd4',.18,-6,19);c.nevoa(1.0,112,60,'8fd8c4',.10,8,23)
    fecho_de_mata(c,yb,2781,MV[1:],pal('060c16 0a1a24 102e34 18483f 246a4c 44945c'),al,pal('0b1220 123036 164640 1f6048 347e50 5a9a60'),[['1f6450','56a060'],['24704a','8cc474'],['40308a','9484e6']],['b4fff0','e8fff8'],(luzes,))
    c.solta('vagalume',34,[['c8e85a','fbff9a'],['5fe0c4','d8fff4'],['a898f0','f0ecff'],['5fe0c4','d8fff4']],-96,150);c.solta('brasa',14,['8cf0dc','d8fff4'],-90,140);c.op('e','peixe',9,8,['#1d5068','#c8f0e0','#dffcf4'],1)
    c.sons=[['queda',xc,220,.55],['rio',60,330,.5],['rio',1330,320,.45],['rio',1200,160,.35],['vento',1024,1400,.35]];return leve(c)
if __name__=='__main__': roda_vivo('bosque',[bosque1,bosque2],'Arte dos dois trechos do Bosque de Sylvaren, feita com as folhas do próprio bosque e pincéis próprios.')
