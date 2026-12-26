#!/usr/bin/env python3
"""Ambientes dos mapas de lado e sons presos a lugares, montados na mesa de som (oficina_som.py).
Uso: python3 som-ambientes.py [pasta de prova] [--grava] [filtro]
Tudo é montado num círculo de P segundos (inteiro): o que passa do fim continua no começo, então não existe emenda.
O arquivo leva 0,2 s a mais de cada lado e o jogo repete de 0,2 a 0,2+P (audio.js, `gira`): nem o MP3 nem o navegador criam buraco."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oficina_som import *
c=cheio;SOBRA=.2
def feq(x,pontos):
    """Equalizador no círculo: [(Hz, dB), ...], ligado em linha reta na escala de oitavas."""
    f=np.fft.rfftfreq(len(x),1/SR);g=am(np.interp(np.log2(np.maximum(f,1)),np.log2([p[0] for p in pontos]),[p[1] for p in pontos]));X=np.fft.rfft(x,axis=0);return np.fft.irfft((X.T*g).T,len(x),axis=0)
def tecido(nome,P,semente,fatia=2.6,troca=.8,afina=(0,0),de=0,ate=None):
    """Textura contínua sem repetição percebida: fatias sorteadas da gravação, costuradas em potência constante, em volta do círculo."""
    r=np.random.default_rng(semente);x=le(nome)[int(de*SR):None if ate is None else int(ate*SR)];x=c(x);N=int(P*SR);n=max(1,round(P/fatia));H=N//n;X=int(troca*SR);y=np.zeros(N);ant=-1
    for i in range(n):
        L=(H if i<n-1 else N-H*(n-1))+X;s=r.uniform(*afina);q=fita(x,s) if abs(s)>.05 else x
        if len(q)<=L:q=np.concatenate([q]*(L//len(q)+2))
        for _ in range(9):
            o=int(r.integers(0,len(q)-L));
            if abs(o-ant)>SR*.7:break
        ant=o;f=q[o:o+L].copy();e=np.sin(np.linspace(0,np.pi/2,X));f[:X]*=e;f[-X:]*=e[::-1];ix=(i*H+np.arange(L))%N;y[ix]+=f
    return y
def largo(nome,P,semente,centro=.5,**k):
    """Estéreo de verdade: cada lado sorteia as suas fatias, com um tanto igual nos dois."""
    a,b,m=(tecido(nome,P,semente+i,**k) for i in range(3));l=np.sqrt(1-centro**2);y=np.stack([l*a+centro*m,l*b+centro*m],1);return y/np.sqrt((y**2).mean())
def onda(P,semente,fundo=-8,n=4):
    """Sobe e desce devagar, fechando no círculo: rajada de vento, fogo que respira. De `fundo` dB a 0."""
    r=np.random.default_rng(semente);t=np.arange(int(P*SR))/SR;y=sum(np.sin(2*np.pi*(i+1)*t/P+r.uniform(0,6.28))/(i+1)**.6 for i in range(n));y=(y-y.min())/(y.max()-y.min());return am(fundo*(1-y))[:,None]
def ronco(P,semente,a,b,cor=1):
    """Ruído grave feito aqui, já em estéreo e no círculo."""
    r=np.random.default_rng(semente);N=int(P*SR);f=np.fft.rfftfreq(N,1/SR);g=np.where((f>a*.5)&(f<b*2),1/np.maximum(f,20)**cor,0)*np.exp(-np.maximum(0,np.log2(a/np.maximum(f,1)))*3)*np.exp(-np.maximum(0,np.log2(np.maximum(f,1)/b))*3)
    m=np.fft.rfft(r.standard_normal(N));y=np.stack([np.fft.irfft((m*.6+np.fft.rfft(r.standard_normal(N))*.8)*g,N) for _ in 'LR'],1);return y/np.sqrt((y**2).mean())
def forca(x):
    """Volume do trecho de 0,2 s mais forte: os ganhos de `poe` ficam em relação ao fundo, que tem volume médio 1."""
    q=x**2 if x.ndim==1 else (x**2).mean(1);h=min(len(q),int(.2*SR));s=np.cumsum(np.concatenate([[0],q]));return np.sqrt((s[h:]-s[:-h]).max()/h)
def poe(y,x,t,lado=0,g=0,t60=0,mistura=.5,corte=3000,pre=20):
    """Detalhe solto aos t segundos, g dB acima ou abaixo do fundo, com posição no estéreo e a sala do lugar; o que passa do fim volta ao começo."""
    a=(lado+1)*np.pi/4;e=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.41
    if t60:
        s=sala(x,t60,1,corte,pre,int(t*10)+3,2);s=s-np.pad(x[:,None]*[[1,1]],((0,len(s)-len(x)),(0,0)));e=np.pad(e*(1-mistura),((0,len(s)-len(e)),(0,0)))+s*mistura
    e=e*am(g)/forca(e);ix=(int(t*SR)+np.arange(len(e)))%len(y)
    for i in range(0,len(ix),len(y)):y[ix[i:i+len(y)]]+=e[i:i+len(y)]
def fecha(y,medio,teto,cima=None):
    """Volume final, limitado em volta do círculo."""
    N=len(y);y=y-y.mean(0)
    for _ in range(6):
        y=y*am(medio-db(np.sqrt((y**2).mean())));y=limita(np.concatenate([y,y,y]),am(teto),6)[N:2*N]
    return y
def arquivo(y):s=int(SOBRA*SR);return np.concatenate([y[-s:],y,y[:s]])
def encaixa(y,kbps,n=16):
    """Gira o círculo, 22 ms por vez a partir do ponto mais quieto, até a volta do laço cair onde o MP3 decodificado encaixa melhor. Devolve (som, arquivo)."""
    h=int(.4*SR);e=np.convolve((np.concatenate([y,y[:h]])**2).sum(1),np.ones(h),'valid')[:len(y)];y=np.roll(y,-int(e.argmin())-h//2,0);i=int(SOBRA*SR);j=i+len(y);T=[]
    for k in range(n):z=np.roll(y,-977*k,0);b=mp3(arquivo(z),kbps);x=decodifica(b,2);T.append((np.abs(x[i-1:i+1]-x[j-1:j+1]).max(),k,z,b))
    return min(T,key=lambda q:q[:2])[2:]
V=lambda n,a,b,fi=20,fo=120,s=0:fita(p(n,a,b,fi,fo),s) if s else p(n,a,b,fi,fo)
um=lambda y:y/np.sqrt((y**2).mean())
def pinga(y,lista,t60,corte,mistura=.55,pre=35,paredes=()):
    """Gotas de caverna: (segundo, qual, semitons, lado, dB)."""
    G=hp(le('gotas'),700);D=[borda(G[int(a*SR):int(b*SR)],1,60) for a,b in ((1.12,1.75),(3.36,3.75),(4.55,5.5),(6.15,6.5))]
    for t,i,s,l,g in lista:q=fita(D[i],s) if s else D[i];poe(y,eco(q,paredes) if paredes else q,t,l,g,t60,mistura,corte,pre)
def folego(y,t,g,s=-9,lado=0):
    """Bicho enorme que dorme longe: puxa o ar e solta num ronco."""
    a=borda(fita(p('rag-rosnado',.32,1.25,10,10),s),350,500);b=borda(fita(p('rag-rosnado',2.25,3.45,10,10),s-1.5),250,1400);v=lp(hp(tecido('brisa-alta',2,int(t*7)+1,fatia=2),220),650)
    x=np.zeros(int(5.2*SR));n=int(2*SR);x[:n]+=.5*um(v[:n])*np.sin(np.linspace(0,np.pi,n))**1.5
    for q,o,k in ((a,.15,.55),(b,2.35,1)):
        i=int(o*SR);q=q[:len(x)-i];x[i:i+len(q)]+=k*q/forca(q)
    poe(y,lp(x,520),t,lado,g,3,.7,650,70)
# --- ambientes (estéreo, 128 kbps)
def casa(P=32):
    """Lareira acesa, panela no fogo, vento e grilos do lado de fora, madeira que estala."""
    f=um(feq(largo('lareira',P,1,fatia=5,troca=1.2),[(40,-30),(90,-16),(200,-9),(500,0),(2500,1),(7000,0),(14000,-6)]))+.8*um(feq(largo('efeitos/fogueira',P,41,fatia=2.5),[(60,-24),(200,-8),(600,0),(8000,0)]))
    y=.50*um(f)*onda(P,2,-3)+.11*feq(largo('vulcao',P,31,fatia=5,troca=1.6,afina=(2,4)),[(60,-26),(150,-4),(420,0),(900,-14),(3000,-40)])*onda(P,32,-12)
    y+=.08*feq(largo('caldeirao',P,11,centro=.7,fatia=5,troca=1.2),[(80,-24),(250,-3),(700,0),(1500,-3),(4000,-18)])*[[.6,1.25]]*onda(P,12,-8)
    y=um(y+.06*feq(largo('grilos',P,21,fatia=5,troca=1.4),[(1500,-50),(3000,-6),(4300,0),(5600,-8),(9000,-30)])*onda(P,22,-6))
    for t,q,l,g in ((3.5,V('madeira',1.58,1.98,s=-3),-.55,-2),(10.2,V('madeira',3.08,3.86,s=0),.45,-5),(17.4,V('madeira',2.28,2.48,s=-4),-.2,-3),(22.8,V('madeira',1.0,1.36,s=-1),.7,-1),(28.6,V('madeira',3.4,3.86,s=-5),-.7,-3)):poe(y,q,t,l,g,.45,.35,2600)
    return fecha(y,-26,-9) # casa é lugar de ficar: no volume do ambiente de cidade que tocava antes
def vorgath(P=32):
    """Fundo do inferno: vento quente, terra que ronca e, longe, almas em coro."""
    y=.62*feq(largo('vulcao',P,1,fatia=5,troca=1.6,afina=(-5,-3)),[(25,-24),(50,-4),(200,1),(600,0),(1500,-7),(5000,-22)])*onda(P,2,-7)
    y+=.30*ronco(P,3,40,95)*onda(P,4,-9)
    y+=.40*feq(largo('brisa-alta',P,5,fatia=5,troca=1.6),[(80,-24),(250,-4),(600,1),(1400,1),(4000,-10)])*onda(P,6,-13)
    y+=.32*feq(largo('lava',P,7,centro=.4,fatia=5,troca=1.2,afina=(-7,-5)),[(60,-8),(140,0),(500,2),(1200,0),(4000,-12)])*onda(P,8,-10)
    y=um(y+.03*feq(largo('lareira',P,9,centro=.2,fatia=5,troca=1),[(700,-40),(2200,0),(9000,2)])*onda(P,10,-8))
    A=hp(le('almas'),220);C=borda(hp(le('cond-lamento'),220),150,700);M=le('meteoro')
    for t,q,l,g,r,m,c in ((4,borda(A[int(.3*SR):int(6.5*SR)],900,1800),-.45,-7,2.6,.72,1900),(19.5,borda(fita(A[int(.4*SR):int(5.5*SR)],-3),900,1800),.55,-7,2.6,.72,1900),(13.5,C,.75,-6,1.8,.55,3000),(28,borda(C[:int(2*SR)],150,900),-.75,-8,2.2,.65,2400),(10.2,lp(fita(borda(M[:int(2.4*SR)],5,500),-7),420),.2,2,3,.6,500)):poe(y,q,t,l,g,r,m,c,60)
    return fecha(y,-22,-7)
def cursed(P=36):
    """Cemitério à noite: vento em rajadas, grilos ralos, coruja, corrente e um sino que o vento traz."""
    y=.55*feq(largo('vulcao',P,1,fatia=5,troca=1.8,afina=(3,5)),[(60,-26),(140,-8),(400,0),(1200,1),(3000,-4),(8000,-14)])*onda(P,2,-12)
    y+=.40*feq(largo('brisa-alta',P,3,centro=.35,fatia=5,troca=1.8,afina=(1,3)),[(120,-24),(300,-3),(700,0),(1800,1),(6000,-6)])*onda(P,4,-14,5)
    y+=.08*feq(largo('vento',P,3,centro=.4,fatia=5,troca=1.8,afina=(-3,0)),[(150,-18),(400,0),(900,0),(2500,-14)])*onda(P,4,-16,5)
    y=um(y+.06*feq(largo('grilos',P,5,fatia=5,troca=1.4,afina=(-2,-1)),[(1500,-50),(2800,-4),(4300,0),(7000,-14)])*onda(P,6,-9))
    K=lp(hp(le('coruja'),450,4),2600);R=borda(lp(hp(le('corrente'),700),9000),20,300);B=lp(hp(le('sino'),110),1900);k=borda(K[int(.74*SR):int(2.55*SR)],40,250)
    for t,q,l,g,r,m in ((6.5,k,-.55,0,1.8,.45),(9.1,fita(k,-.4),-.55,-3,1.8,.5),(23.5,fita(k,-1.6),.6,-3,1.9,.55),(14.5,R,.4,2,.7,.25),(27.4,fita(R,-1.5),-.65,-1,.9,.3),(32,borda(fita(B,-3),4,1200),-.15,0,3.2,.55)):poe(y,q,t,l,g,r,m,2200 if r>1.5 else 3500,50)
    return fecha(y,-23,-7)
def nerethis(P=32):
    y=.34*feq(largo('lago',P,1,centro=.3,fatia=3.4,troca=1.2),[(60,-26),(150,-6),(600,2),(2500,3),(7000,-4)])*onda(P,2,-7)
    y+=.36*ronco(P,3,95,300,.7)*onda(P,4,-7)
    y=um(y+.30*feq(largo('vulcao',P,5,fatia=4,troca=1.5,afina=(-2,0)),[(60,-18),(150,-3),(420,0),(900,-14)])*onda(P,6,-9))
    pinga(y,((1.3,0,0,-.6,2),(4.9,2,-2,.45,4),(8.0,1,1,.75,-1),(10.6,3,-3,-.3,-1),(13.9,2,2,-.75,1),(17.2,0,-4,.2,2),(20.1,1,-1,.6,-2),(22.7,2,0,-.5,3),(26.3,3,2,.35,-2),(29.4,0,2,.7,1)),2.9,3800)
    A=hp(le('almas'),150);poe(y,borda(fita(A[int(.5*SR):int(5*SR)],-8),1200,2200),15,-.2,-9,3,.85,900,60)
    return fecha(y,-23.5,-7)
def altheon(P=36):
    """Templo no alto: brisa larga, sinos de vento e andorinhas ao longe."""
    y=um(.50*feq(largo('brisa-alta',P,1,centro=.35,fatia=5,troca=1.8,afina=(1,3)),[(120,-34),(250,-8),(600,0),(1500,1),(5000,-2),(10000,-10)])*onda(P,2,-12)+.03*feq(largo('folhas',P,3,centro=.2,fatia=5,troca=1.5),[(600,-34),(1800,-6),(4000,0),(9000,-3)])*onda(P,2,-14))
    S=hp(le('sinos-vento'),500);A=borda(hp(le('andorinhas'),1200),60,400)
    for t,q,l,g,r,m in ((3.5,borda(S[int(.25*SR):int(7*SR)],5,1800),.45,-3,1.4,.3),(18.5,borda(fita(S[int(1.3*SR):int(7*SR)],-1),5,1600),-.5,-5,1.6,.35),(28.5,borda(fita(S[int(.25*SR):int(1.8*SR)],2),5,700),.15,-8,1.8,.35),(10.6,A,-.35,-7,1,.25),(24,fita(A,2),.6,-9,1.2,.3)):poe(y,q,t,l,g,r,m,8000,30)
    return fecha(y,-24,-7)
def bosque(P=40):
    # a floresta que o dono pediu de volta, inteira: só sai um pedaço de silêncio (17,4 a 20 s) para caber em 40 s
    F=le('ambientes/floresta',2);X=int(.4*SR);w=np.linspace(0,1,X)[:,None];a,b=F[:int(17.4*SR)],F[int(20*SR):int(42.7*SR)];q=np.concatenate([a[:-X],a[-X:]*np.sqrt(1-w)+b[:X]*np.sqrt(w),b[X:]])
    N=int(P*SR);y=np.zeros((N,2));y[:min(N,len(q))]+=borda(q,60,200)[:N];y=um(y)
    y=.95*y+.24*feq(largo('folhas',P,1,centro=.3,fatia=4,troca=1.6),[(120,-26),(400,-4),(1500,0),(5000,-2),(12000,-9)])*onda(P,2,-9)+.10*feq(largo('brisa-alta',P,5,fatia=5,troca=1.8),[(80,-26),(180,0),(900,0),(3000,-14)])*onda(P,2,-8)
    B=hp(le('passaros'),1900,4)[int(2.55*SR):int(4.05*SR)]
    for t,s,l,g,(u,v) in ((8.2,0,.55,-7,(0,1.5)),(18.8,-2,-.65,-10,(.35,1.5)),(25.6,2,.2,-12,(0,.8)),(35.2,1,-.4,-8,(0,1.5))):
        z=borda(B[int(u*SR):int(v*SR)],25,200);poe(y,fita(z,s) if s else z,t,l,g,.9,.4,5500,25)
    return fecha(y,-31,-11) # calmo como a floresta que ele aprovou, que mede o mesmo volume percebido
def dungeon(P=36):
    """Masmorra funda: ronco de caverna, gotas, corrente e alguma coisa grande respirando longe."""
    y=.50*feq(largo('vulcao',P,51,fatia=4,troca=1.5,afina=(-8,-6)),[(30,-26),(60,-6),(160,1),(420,0),(900,-9),(3000,-26)])*onda(P,52,-7)
    y+=.34*ronco(P,53,55,170)*onda(P,54,-6)
    y=um(y+.20*feq(largo('vento',P,55,centro=.3,fatia=5,troca=2,afina=(-9,-7)),[(120,-14),(260,0),(600,0),(1500,-18)])*onda(P,56,-14))
    for i,(l,g) in enumerate(((-.1,-1),(.05,-2),(.2,-1),(.05,-3),(-.2,-2))):folego(y,1.2+i*7.2,g,-9-.4*(i%2),l)
    pinga(y,((3.1,2,-4,.65,-2),(9.4,0,-3,-.7,-3),(14.2,3,-5,.3,-5),(18.9,2,-1,-.4,-2),(24.7,1,-4,.75,-5),(32.6,0,-6,-.2,-3)),3.3,2600,.62)
    R=lp(hp(le('corrente'),260),4200);T=lp(p('tentaculo',.85,1.6,5,500),260)
    for t,q,l,g in ((11.2,borda(fita(R[int(1.35*SR):int(3.1*SR)],-2),60,300),-.6,-5),(27.4,borda(fita(R[int(2.1*SR):int(3.8*SR)],-5),60,300),.5,-7),(20.6,fita(T,-6),.35,-1)):poe(y,q,t,l,g,2.6,.62,1800,60)
    return fecha(y,-22.5,-7)
# --- os sete mapas que voltaram em 23/12/2026. Rajada com hora marcada, lugar com eco próprio e poucos detalhes: calmo como o Bosque
def sopros(P,lista,fundo=-14):
    """Rajadas que fecham no círculo: [(segundo do auge, sobe, desce, dB), ...]. Entre elas sobra `fundo` dB."""
    t=np.arange(int(P*SR))/SR;y=np.full(len(t),am(2*fundo))
    for a,s,d,g in lista:u=(t-a+P/2)%P-P/2;q=np.clip(np.where(u<0,1+u/s,1-u/d),0,1);y+=(am(g)*q*q*(3-2*q))**2
    return np.sqrt(y)[:,None]
def treme(P,semente,dp=3,a=.12,b=2.4):
    """Turbulência: o vento nunca é liso. Sobe e desce ao acaso entre `a` e `b` Hz, `dp` dB de desvio, quase igual nos dois lados."""
    r=np.random.default_rng(semente);n=int(P*200);f=np.fft.rfftfreq(n,1/200);g=np.where((f>=a)&(f<=b),1/np.sqrt(np.maximum(f,.01)),0);z=[np.fft.irfft(g*np.exp(2j*np.pi*r.random(len(f))),n) for _ in range(3)];t=np.arange(int(P*SR))/SR;T=np.arange(n+1)/200;y=[]
    for c in (1,2):q=.8*z[0]+.6*z[c];q=np.clip(q/q.std(),-2.4,2.4);y.append(np.interp(t,T,np.append(q,q[0])))
    return am(dp*np.stack(y,1))
def eco(x,ms,g=.66,n=9,corte=3200):
    """Parede de tijolo perto: o som vai e volta entre os lados, mais fosco a cada batida."""
    y=np.concatenate([x,np.zeros(int(max(ms)*n*SR/1000)+1)]);f=x
    for k in range(1,n+1):
        f=lp(f,corte,1)*g
        for m in ms:i=int(m*k*SR/1000);y[i:i+len(f)]+=f/len(ms)**.5
    return y
def ambiencia(x,t60,corte,semente,paredes=None,cauda=.8):
    """O fundo inteiro dentro do lugar, em volta do círculo: cada lado com a sua parede e a sua cauda."""
    r=np.random.default_rng(semente);n=int(t60*1.2*SR);t=np.arange(n)/SR;h=np.stack([lp(r.standard_normal(n)*10**(-3*t/t60),corte) for _ in 'LR'],1);h*=cauda/np.sqrt((h**2).sum(0));d=np.zeros(32);d[0]=1
    for c in (0,1):b=eco(d,(paredes[c],),.74,14,corte)[:n] if paredes else d;h[:len(b),c]+=b
    N=len(x);return np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(h,N,axis=0),N,axis=0)
def congela(x,P,semente,notas,folga=.35,vozes=3):
    """Acorde parado: o espectro do trecho com fases sorteadas, que fecha no círculo. Guarda só `notas` (0 = Dó) e abre cada uma em `vozes` cents, para tremular em vez de apitar (muito aberto vira lamento)."""
    N=int(P*SR);M=np.abs(np.fft.rfft(x*np.hanning(len(x)),N))**2;f=np.fft.rfftfreq(N,1/SR);r=np.random.default_rng(semente);M=np.sqrt(sum(np.interp(f*2**(c/1200),f,M) for c in np.linspace(-vozes,vozes,11)))
    m=69+12*np.log2(np.maximum(f,1)/440);M=M*sum(np.exp(-(((m-k+6)%12-6)/folga)**4) for k in notas);return um(np.stack([np.fft.irfft(M*np.exp(2j*np.pi*r.random(len(M))),N) for _ in 'LR'],1))
def asa(y,t,de,ate,n=5,s=-6,g=0,passo=.58):
    """Asa grande que passa: cada batida é um baque macio com um sopro de ar; cresce e clareia ao chegar, desce de tom e some do outro lado."""
    B=le('brisa-alta')
    for i in range(n):
        u=2*i/(n-1)-1;k=1-abs(u);a=lp(hp(borda(fita(le('bestiario/w_gryphon/movimento-%d'%(1+i%2)),s+.4*(i%3)-1.2*u),110,240),90),700+1300*k);b=lp(hp(borda(B[int((1+i)*SR):int((1.6+i)*SR)],240,320),160),900+900*k);x=np.zeros(max(len(a),len(b)));x[:len(a)]+=a/forca(a);x[:len(b)]+=.8*b/forca(b)
        poe(y,x,t+i*passo*(1+.04*(i%2)),de+(ate-de)*i/(n-1),g-10*(1-k),1.4,.5-.25*k,2400,30)
def trovao(semente,dur=7):
    """Trovão longe: uma explosão grave espalhada em três rolos de ecos que se atrasam e escurecem."""
    r=np.random.default_rng(semente);x=fita(borda(le('meteoro')[:int(.9*SR)],3,300),-6);n=int(dur*SR);h=np.zeros(n)
    for a,d,q,g in ((0,.45,16,1),(1.2,.7,14,.75),(2.8,1.3,18,.5)):
        for v in r.exponential(d,q):
            if a+v<dur:h[int((a+v)*SR)]+=g*r.choice((-1,1))*r.uniform(.3,1)*np.exp(-v/d/1.6)
    z=fftconvolve(x,h)[:n];t=np.linspace(0,1,n)**.7;return borda(pico(grave(hp(lp(z,620,3)*(1-t)+lp(z,230,3)*t*1.4,45),110,-5),260,5,.7),160,2600)
def pedrinha(y,t,lado,g,s=4,t60=1,quica=(0,.24,.41,.53,.61,.67)):
    """Pedra pequena que cai e quica, cada vez mais junto e mais fraca."""
    D=[p('combate/rocha-%d'%a,b,c,1,22) for a,b,c in ((4,.225,.29),(3,.085,.135),(4,.085,.14),(3,.305,.36))]
    for i,q in enumerate(quica):poe(y,hp(fita(D[i%4],s+(i%3)*.7),500),t+q,lado+.04*i,g-1.7*i,t60,.42,4500,28)
def rodada(y,t,i,g,lado=0):
    """Roda d'água de madeira que gira devagar: o eixo range, a pá molhada bate e escorre."""
    a,b,s=((1.5,2.03,-5),(3.08,3.5,-6.5),(3.5,3.9,-5.5))[i%3];poe(y,eco(lp(hp(fita(p('madeira',a,b,15,90),s),160),2400),(13.7,17.9),.5,6),t,lado,g,.9,.45,2400,12)
    a,b=((1.35,2.75),(5.45,6.5))[i%2];poe(y,eco(lp(hp(fita(p('barco',a,b,60,260),-4-i%2),200),1900),(13.7,17.9),.5,6),t+.5,-lado,g-1.5,.9,.45,2000,12)
def soprado(x,larg=180,semente=1,n=1024):
    """Tira a voz e deixa o sopro: o mesmo desenho de volume e de faixas, com ruído no lugar das notas."""
    r=np.random.default_rng(semente);w=np.hanning(n+1)[:-1];q=np.pad(x,(n,n));y=np.zeros(len(q));k=np.ones(max(1,int(larg*n/SR)));k/=len(k)
    for i in range(0,len(q)-n,n//4):M=np.sqrt(np.convolve(np.abs(np.fft.rfft(q[i:i+n]*w))**2,k,'same'));y[i:i+n]+=np.fft.irfft(M*np.exp(2j*np.pi*r.random(len(M))),n)*w
    return y[n:n+len(x)]/1.5
def esgoto(P=36):
    """Galeria de tijolo: água entre as pedras, cano que engole, goteira com eco curto, a roda de madeira, corrente e um guincho longe."""
    W=(13.7,17.9);r=np.random.default_rng(4)
    y=um(feq(largo('fonte',P,1,centro=.3,fatia=4,troca=1.2,afina=(-11,-8)),[(80,-34),(130,-6),(190,1),(400,1),(620,-7),(1100,-17),(3000,-28),(7000,-36)]))*onda(P,2,-8,7)+.5*um(feq(largo('rio',P,5,centro=.4,fatia=4,troca=1.2,afina=(-3,-1)),[(110,-30),(180,-3),(330,0),(600,-7),(1100,-16),(4000,-28),(8000,-36)]))*onda(P,6,-8,5)
    y=um(ambiencia(y,.85,1900,7,W,.55))+.33*um(feq(largo('fonte',P,9,centro=.1,fatia=3),[(1600,-36),(3000,-12),(5000,-1),(8000,0),(12000,-5)]))*onda(P,10,-10,6);y=um(y)
    A=hp(le('azu-agua'),170);D=[(.31,.53),(.6,.9),(1.2,1.37),(1.9,1.99),(2.07,2.19),(2.25,2.5),(2.75,3.1),(3.18,3.4)]
    for t in np.cumsum(r.uniform(.7,2.3,23))%P:a,b=D[int(r.integers(8))];poe(y,eco(lp(borda(fita(A[int(a*SR):int(b*SR)],r.uniform(-3,2)),8,60),1500),W,.5,5),t,r.uniform(-.7,.7),r.uniform(-7,-1),.9,.5,1700,12)
    pinga(y,((.9,0,-2,.55,5),(1.32,1,-1,.55,0),(5.6,2,-3,-.6,3),(8.7,0,-2,.55,2),(12.9,3,0,-.2,-2),(15.2,0,-2,.55,3),(15.66,1,-1,.55,0),(20.8,2,-1,-.6,3),(23.4,0,-2,.55,1),(28.1,3,-1,.1,-3),(30.6,0,-2,.55,1),(34.3,2,-3,-.6,3)),.8,3600,.42,12,W)
    for i,t in enumerate((3.1,10.4,17.6,24.9,32.0)):rodada(y,t,i,-.8*(i%2),-.15)
    R=lp(hp(le('corrente'),350),6500);G=hp(le('rat-guincho'),1300)
    for t,q,l,g in ((7.0,borda(fita(R[int(1.38*SR):int(2.56*SR)],-2),40,250),-.55,1),(26.3,borda(fita(R[int(2.62*SR):int(3.56*SR)],-3),40,250),.6,-1)):poe(y,eco(q,W,.55,7),t,l,g,.9,.45,3600,12)
    for t,q,l,g in ((13.9,borda(fita(G[int(.33*SR):int(.88*SR)],-.5),15,90),.75,-2),(29.4,borda(fita(G[int(1.05*SR):int(1.5*SR)],-1),15,90),-.8,-3)):poe(y,eco(q,W,.6,9,2800),t,l,g,1.3,.75,2800,45)
    return fecha(y,-25,-8)
def cnossos(P=40):
    """Ruína ao sol: vento seco que passa entre as colunas e para, cigarra rala, pedrinha que cai e o touro bem longe."""
    V=[(5.5,3,4.5,0),(21,2.2,4.6,-2),(33.4,2.6,3.6,-1)];G=sopros(P,V,-19);S=sopros(P,[(a+.4,s*.8,d*.8,g) for a,s,d,g in V],-26)
    y=um(feq(largo('brisa-alta',P,1,centro=.35,fatia=5,troca=1.6,afina=(6,9)),[(320,-38),(700,-12),(1250,-2),(2600,1),(5000,0),(10000,-9)]))*G*treme(P,12,3)+.40*um(feq(largo('vento',P,3,centro=.3,fatia=5,troca=1.8,afina=(-5,-3)),[(140,-20),(300,-2),(480,0),(800,-6),(1800,-24)]))*sopros(P,[(8,3,3.4,0),(23,3,3.4,-1),(35,2.5,3,-2)],-22)
    y=um(y+.72*um(feq(largo('folhas',P,5,centro=.2,fatia=4,troca=1.4,afina=(2,4)),[(1800,-40),(3600,-6),(6500,0),(12000,-3)]))*S*treme(P,12,3.5)+.05*um(feq(largo('brisa-alta',P,7,fatia=5,troca=1.8),[(100,-14),(250,0),(1200,-3),(4000,-14)])))
    C=hp(le('cigarra-so'),2600,4)
    for t,a,b,s,l,g in ((10.4,.3,5.45,0,-.55,-6),(23.6,.9,5.45,.3,.6,-8),(36.4,.3,4.6,.6,-.15,-10)):poe(y,borda(fita(C[int(a*SR):int(b*SR)],s),900,90),t,l,g,.9,.35,9000,25)
    for t,l,g,s in ((2.4,.5,-10,4),(17.4,-.45,-8,6),(28.6,.15,-8,3)):pedrinha(y,t,l,g,s)
    T=hp(le('touro'),90);T=soprado(T)+.1*T;T=hp(pico(grave(T,260,-12),850,6,.7),170)
    for t,a,b,s,l,g in ((16.3,1.7,2.8,0,.25,-1),(18.3,3.55,4.5,-.5,.25,-3),(30.0,1.7,2.75,-1,-.35,-3)):poe(y,borda(fita(T[int(a*SR):int(b*SR)],s),260,320),t,l,g,2.1,.6,2200,80)
    return fecha(y,-29,-9)
def atrio(P=36):
    """Manhã clara no pátio: estandarte ao vento, fonte do outro lado, pardais, pombo e gente treinando muito ao fundo."""
    V=[(4.2,2.2,4,0),(16.2,1.8,5,-2),(27.2,2.4,4.2,-1)];G=sopros(P,V,-21)
    y=um(feq(largo('brisa-alta',P,1,centro=.35,fatia=5,troca=1.6,afina=(-3,-1)),[(120,-30),(210,-9),(340,-1),(560,-3),(1100,-8),(3000,-14),(9000,-24)]))*G*treme(P,13,3)*.85+.36*um(feq(largo('folhas',P,3,centro=.2,fatia=4,troca=1.4),[(900,-36),(2600,-5),(4800,0),(12000,-5)]))*G*treme(P,13,3.5)
    y+=.24*um(ambiencia(feq(largo('fonte',P,5,centro=.6,fatia=3),[(800,-30),(1600,-7),(2800,0),(5200,0),(9000,-9)]),1.2,5200,6,cauda=1.1))*[[1.25,.6]];y=um(y)
    E=hp(le('estandarte'),170);B=[(.5,1.3),(2.05,2.85),(3.55,4.6),(4.9,5.95),(6.4,7.3)]
    for t,i,g in ((2.9,0,-1),(4.4,2,2),(6.3,1,-2),(15.3,4,1),(16.8,3,0),(25.9,1,-1),(27.3,2,1),(29.2,0,-3)):a,b=B[i];poe(y,lp(borda(fita(E[int(a*SR):int(b*SR)],-1.5+.4*(i%3)),60,180),3400),t,.5-.05*i,g,.9,.3,3200,24)
    Q=hp(le('pardais'),2000,4)
    for t,i,s,l,g in ((9.4,0,0,-.55,0),(9.95,2,-.6,-.5,-1),(10.7,3,.3,-.6,0),(20.9,1,-1,.65,-1),(21.5,4,-.8,.65,0),(31.9,3,.6,-.15,-3),(32.35,0,.4,-.1,-3),(33.3,2,.9,-.2,-3)):a=(.55,1.62,2.57,3.86,4.95)[i];poe(y,borda(fita(Q[int(a*SR):int((a+.32)*SR)],s),6,90),t,l,g,1,.38,7000,26)
    K=lp(hp(le('pombo'),200,4),1600,4)
    for t,a,b,s,l,g in ((11.9,1.12,4.5,0,-.6,0),(23.2,2.14,4.5,-.7,.35,-1)):poe(y,borda(fita(K[int(a*SR):int(b*SR)],s),40,200),t,l,g,1.5,.45,2200,40)
    A=[p('combate/aco-%d'%i,0,None,1,120) for i in (1,4)]+[p('magia/escudo',0,None,1,120)]
    for t,L in ((7.7,((0,0,5),(.52,1,4),(.86,0,7),(1.75,2,2))),(18.6,((0,1,6),(.44,2,3),(1.3,0,4),(1.66,1,5),(2.1,0,6))),(34.4,((0,2,1),(.6,0,5),(1.02,1,3)))):
        for d,i,s in L:poe(y,lp(hp(fita(A[i],s),420),3400),t+d,-.25+.12*(i-1),-6-(i==2),1.9,.8,2800,75)
    return fecha(y,-28,-9)
def eter(P=40):
    """Noite nas ilhas do céu: quase silêncio, brisa fina, cristal que canta e um sino de vento grave. Ré, Sol e Lá, com a música do mapa."""
    y=um(feq(largo('brisa-alta',P,1,centro=.25,fatia=5,troca=1.8,afina=(3,5)),[(260,-34),(520,-10),(900,0),(1700,-2),(3400,-9),(7000,-20),(12000,-32)]))*sopros(P,[(9,5,7,0),(27.5,6,7,-2)],-17)*treme(P,14,3)*.5
    y=um(y+.045*um(feq(largo('vulcao',P,3,centro=.2,fatia=5,troca=1.8,afina=(0,2)),[(40,-22),(80,-4),(170,0),(320,-9),(800,-34)]))*onda(P,4,-7,3))
    C=pico(hp(le('cristal'),180),820,20,6)[int(.6*SR):int(7.2*SR)];S=hp(le('sinos-vento'),500)
    for t,s,l,g in ((.8,4.54,-.35,-9),(14.2,-.46,.3,-8),(23.6,6.54,-.4,-9),(31.6,4.54,.25,-10)): # a tigela de cristal canta baixinho, por baixo da brisa (Sol, Ré, Lá)
        for k,d in ((-.02,-.3),(.02,.3)):poe(y,fita(borda(tom(C,s),900,1500),k),t,np.clip(l+d,-1,1),g,4.5,.7,4000,45)
    for t,i,l,g in ((4.4,0,-.5,-5),(7.9,1,.5,-4),(17.6,1,.35,-5),(19.2,0,-.15,-8),(26.8,0,-.55,-3),(35.4,1,.1,-6)): # faísca de vidro: duas oitavas do mesmo sininho
        a,b=((.4,1.3),(1.36,1.95))[i];q=[borda(fita(S[int(a*SR):int(b*SR)],k),2,m) for k,m in ((-6,600),(6,250))];x=q[0]/forca(q[0]);x[:len(q[1])]+=.3*q[1]/forca(q[1]);poe(y,x,t,l,g,4,.62,8000,45)
    for t,a,b,s,l,g in ((11.5,.38,2.6,-18,-.45,3),(21.2,1.3,2.7,-30,.3,1),(30.6,.38,1.9,-18,.55,1)):poe(y,lp(borda(fita(S[int(a*SR):int(b*SR)],s),12,2600),3200),t,l,g,4,.6,3000,60)
    return fecha(y,-28,-10)
def harpias(P=38):
    """Penhasco das harpias: rajada larga que atravessa, galho que range, asa grande que passa, grito de rapina longe e um trovão."""
    V=[(4.2,1.7,4.8,0),(12.2,1.3,3.4,-4),(19.6,2,5.4,0),(28.4,1.5,3.6,-3),(34.6,1.4,3,-2)];G=sopros(P,V,-14);F=sopros(P,V,-22)
    y=um(feq(largo('vento-noite',P,1,centro=.35,fatia=5,troca=1.6,afina=(-1,1)),[(45,-22),(75,-4),(150,-2),(260,-9),(500,-9),(1000,-5),(2500,-8),(8000,-15)]))*sopros(P,V,-22)*treme(P,16,3)*.42+.85*um(feq(largo('brisa-alta',P,3,centro=.3,fatia=5,troca=1.6,afina=(1,4)),[(180,-26),(330,-6),(600,0),(1100,0),(2000,-6),(4500,-15),(9000,-26)]))*G*treme(P,15,3.5)
    y+=.36*um(feq(largo('folhas',P,5,centro=.15,fatia=4,troca=1.2,afina=(-1,1)),[(900,-34),(2200,-3),(5000,0),(11000,-6)]))*F*treme(P,15,3.2)+.34*um(feq(largo('vento',P,7,centro=.3,fatia=5,troca=1.6,afina=(3,5)),[(300,-24),(650,0),(1000,0),(2200,-18)]))*F
    y[:,1]=np.roll(y[:,1],int(.45*SR));y=um(y)
    for t,n,a,b,s,l,g in ((4.9,'madeira',3.08,3.9,-6,-.5,4),(13.0,'barco',4.05,4.62,-5,.6,1),(20.3,'madeira',1.5,2.04,-7,.45,5),(22.0,'madeira',3.5,3.9,-5,.5,1),(29.1,'barco',3.9,4.4,-7,-.6,0),(35.3,'madeira',1.5,2.04,-4.5,-.35,2)):poe(y,lp(hp(fita(p(n,a,b,20,120),s),150),2600),t,l,g,.7,.3,2600,25)
    asa(y,7.9,-.95,.95,6,-5.5,-2);asa(y,24.0,.9,-.9,5,-7,0,.64)
    H=hp(le('gaviao'),1300,4)
    for t,a,b,s,l,g in ((10.2,.54,2.6,-.3,.7,-1),(16.2,.54,1.5,-1,-.75,-7),(17.4,.54,2.2,-.8,-.7,-4),(31.4,.54,2.4,.5,.3,-4)):
        for d,k in ((0,0),(.43,-9)):poe(y,lp(borda(fita(H[int(a*SR):int(b*SR)],s),6,420),5200-2000*(d>0)),t+d,l*(1-1.4*(d>0)),g+k,1.9,.42,3400,60)
    poe(y,trovao(5),22.6,-.25,4,2.5,.45,520,60)
    return fecha(y,-26.2,-7)
def coroa(P=40):
    """Escada da aurora: brisa morna, um acorde de luz quase imperceptível, pena que cai, folha e um sino pequeno. Tudo em Ré# maior, o tom da música do mapa."""
    V=[(8,4.5,7,0),(26,5,8,-2)];G=sopros(P,V,-22)
    y=um(feq(largo('brisa-alta',P,1,centro=.4,fatia=5,troca=1.8,afina=(-6,-4)),[(150,-32),(260,-10),(400,-1),(650,0),(1100,-3),(2200,-8),(4500,-14),(9000,-26)]))*G*treme(P,17,2,.08,1.2)+.07*um(feq(largo('folhas',P,3,centro=.2,fatia=4,troca=1.6,afina=(-2,0)),[(700,-34),(1700,-4),(3200,0),(6000,-4),(12000,-14)]))*sopros(P,V,-22)*treme(P,17,2.5,.08,1.2)
    B=hp(le('sino'),120);K=borda(fita(B,2),200,900);M=p('musicas/ninho',43,47,300,300)
    A=sum(congela(q,P,m,(n,))*onda(P,m,-14,3)*g for m,(q,n,g) in enumerate(((K,3,1),(K,7,.8),(K,10,.8),(M,3,.35),(M,10,.3)),3)) # cada nota acende e apaga no seu tempo: o sino aberto em Ré#, Sol e Lá#, com um fio da própria música
    y=um(.32*um(y)+.44*um(feq(A,[(150,-20),(310,0),(800,0),(1600,-6),(3200,-16),(8000,-34)])))
    for t,s,l,g in ((4.5,14,-.3,0),(19.6,26,.45,-5),(20.5,21,.35,-6),(33,14,.2,-4)):poe(y,lp(borda(fita(B,s),3,500),6500),t,l,g,3.6,.62,5200,50)
    N=le('folhas')
    for t,a,d,s,l,g in ((10.6,.2,1.5,2,-.5,-4),(23.7,2.6,1.3,3,.55,-5),(35.2,4.4,1.6,2.5,-.6,-8)):poe(y,borda(fita(hp(N,1600)[int(a*SR):int((a+d*1.2)*SR)],s),380,620),t,l,g,1.4,.4,6500,30) # folha seca que a brisa empurra no mármore
    for t,a,l,g in ((14.6,1.2,.6,-9),(29.8,3.4,-.55,-9),(38.4,5.4,-.1,-12)):q=borda(hp(lp(fita(N[int(a*SR):int((a+1.4)*SR)],-5),1900),330),300,900);poe(y,q*(.7+.3*np.cos(2*np.pi*5*np.arange(len(q))/SR)),t,l,g,1.8,.55,2400,35) # pena que desce rodando: quase só ar
    return fecha(y,-27.1,-8)
def muralhas(P=36):
    """Parede viva: puxa o ar, segura e solta devagar; a pedra ronca junto, a raiz range e um olho úmido vira perto."""
    r=np.random.default_rng(5);b=np.concatenate([[0],np.cumsum(r.uniform(.9,1.1,6))]);b*=P/b[-1];t=np.arange(int(P*SR))/SR;f=np.interp(t,b,np.arange(7));k=am(r.uniform(-2.5,0,6))[np.minimum(f.astype(int),5)];f%=1
    fase=lambda *v:(lambda q:q*q*(3-2*q))(np.interp(f,v[::2],v[1::2]))[:,None]
    A=um(feq(largo('vulcao',P,1,centro=.3,fatia=5,troca=1.6,afina=(-1,1)),[(90,-22),(170,0),(300,0),(480,-12),(1200,-34)]));M=um(feq(largo('brisa-alta',P,3,centro=.25,fatia=5,troca=1.6,afina=(-4,-2)),[(170,-26),(330,0),(520,0),(850,-10),(2500,-34)]));C=um(feq(largo('vento',P,5,centro=.2,fatia=5,troca=1.6,afina=(1,3)),[(300,-26),(650,0),(1000,0),(1700,-8),(4000,-24)]))
    y=treme(P,18,1.8,.4,5)*(.34*A*fase(0,.15,.1,.3,.4,.35,.5,.3,.66,1,.86,.3,1,.15)+.85*M*fase(0,.1,.2,.8,.4,.45,.47,.25,.56,1,.72,.5,.88,.1,1,.1)+.95*C*fase(0,.05,.14,.5,.33,1,.43,.12,.5,.45,.6,.2,.72,.04,1,.05))*k[:,None]
    y=um(y+.13*ronco(P,7,48,110)*fase(0,.35,.3,.6,.6,1,.85,.5,1,.35)+.20*um(feq(largo('vento',P,9,centro=.2,fatia=5,troca=2,afina=(-8,-6)),[(110,-18),(210,0),(400,0),(800,-16)]))*onda(P,10,-14,5))
    for i,(a,c,s,l,g) in enumerate(((3.08,3.9,-9,-.55,0),(1.5,2.04,-10,.5,4),(3.5,3.9,-8,.65,3),(1.5,2.04,-8,-.4,2))):poe(y,lp(hp(fita(p('madeira',a,c,40,200),s),110),1500),b[(0,2,3,5)[i]]+.9,l,g,1.1,.42,1600,30)
    O=lp(hp(le('olh-molhado'),300),2600,3)[int(1.08*SR):int(2.08*SR)]
    for i,(l,g,s) in enumerate(((.8,-5,-4),(-.75,-7,-5),(.45,-10,-3.5),(-.8,-5,-4.5),(.75,-8,-5.5),(-.5,-9,-4))):poe(y,borda(fita(O,s),90,260),b[i]+4+.35*(i%3),l,g,.5,.25,2400,14)
    Q=lp(le('tentaculo')[int(.66*SR):int(1.7*SR)],1100)
    for i,s,l,g in ((1,-7,.3,7),(4,-9,-.35,8)):poe(y,borda(fita(Q,s),200,700),b[i]+3.1,l,g,1.8,.55,700,50)
    return fecha(y,-24,-7)
def mosca(d,f,s):
    """Uma mosca que passa: dente de serra com o tom que escorrega (o mesmo desenho de som-monstros.py)"""
    n=int(d*SR);t=np.arange(n)/SR;r=np.random.default_rng(s);w=np.interp(t,np.linspace(0,d,9),r.uniform(-.10,.10,9));q=2*np.pi*np.cumsum(f*(1+w))/SR;x=sum(np.sin(q*k+r.uniform(0,6))/k**.85 for k in range(1,13))*(.65+.35*np.sin(2*np.pi*r.uniform(18,28)*t));return borda(lp(hp(x/np.abs(x).max(),160),3200),int(d*280),int(d*420))
def plague(P=36):
    """Vila empesteada: ar parado, charco que borbulha, moscas que passam perto, um sino rachado e a tosse de quem ficou."""
    y=.50*feq(largo('vulcao',P,1,fatia=5,troca=1.8,afina=(0,2)),[(60,-22),(150,-4),(420,0),(1000,-8),(3000,-24)])*onda(P,2,-9)+.22*ronco(P,3,60,150)*onda(P,4,-9)
    y+=.20*feq(largo('caldeirao',P,5,centro=.5,fatia=5,troca=1.2,afina=(-9,-7)),[(60,-16),(120,0),(500,1),(1400,-4),(3500,-18)])*onda(P,6,-9);y=um(y+.05*feq(largo('grilos',P,7,fatia=5,troca=1.4,afina=(-7,-5)),[(900,-40),(1900,-4),(3000,0),(5000,-16)])*onda(P,8,-8))
    for i,(t,d,f,l) in enumerate(((1.5,2.6,190,-.8),(6.8,1.8,232,.7),(12.4,3.2,172,.2),(18.9,2.0,214,-.6),(24.6,2.8,196,.85),(31.2,2.2,240,-.3))):poe(y,mosca(d,f,40+i),t,l,-13 if i%2 else -11,.5,.18,3000,20)
    B=lp(hp(le('sino'),110),1500);T=lp(hp(le('cond-voz'),200),1700);D=borda(fita(p('sli-morte',.43,1.08,30,220),-5),20,200)
    for t,q,l,g,r,m in ((9.6,borda(fita(B,-6),4,1500),.5,-4,3.2,.6),(27.8,borda(fita(B,-7),4,1500),-.55,-6,3.2,.6),(16.2,borda(fita(T[int(.98*SR):int(1.4*SR)],-5),20,160),-.75,-8,1.8,.6),(16.7,borda(fita(T[int(.98*SR):int(1.3*SR)],-6),20,160),-.75,-10,1.8,.6),(22.3,D,.4,-12,.7,.3),(34.0,D,-.5,-13,.7,.3)):poe(y,q,t,l,g,r,m,1900,50)
    return fecha(y,-24,-7)
# --- sons de lugar (mono, 96 kbps)
def inteiro(nome,P):
    """Gravação que já nasceu em laço: só confirma a emenda com 0,25 s de troca."""
    x=le(nome);N=int(P*SR);X=int(.25*SR);x=np.concatenate([x,x[:X]])[:N+X];e=np.sin(np.linspace(0,np.pi/2,X));y=x[:N].copy();y[:X]=x[:X]*e+x[N:N+X]*e[::-1] if len(x)>=N+X else y[:X];return y
def boca_dungeon(P=8):
    """Entrada de dungeon: sopro grave que sai do buraco, com sussurro e corrente lá no fundo."""
    y=.7*feq(largo('vento',P,61,fatia=2.7,troca=1,afina=(-10,-8)),[(60,-14),(110,3),(210,4),(420,0),(1000,-10),(3000,-24)])+.6*feq(largo('brisa-alta',P,63,fatia=2.7,troca=1,afina=(-6,-4)),[(60,-14),(120,2),(300,2),(700,-2),(2000,-16)])
    y=um(y*onda(P,64,-9,2)+.25*ronco(P,65,60,150));W=hp(le('sussurro-magia'),1300);A=hp(le('almas'),220);R=lp(hp(le('corrente'),300),3400)
    for t,q,g in ((1.2,borda(fita(W[int(.4*SR):int(1.5*SR)],-3),350,500),-10),(3.6,borda(fita(A[int(.6*SR):int(2.9*SR)],-5),500,900),-8),(6.0,borda(fita(R[int(1.5*SR):int(2.7*SR)],-3),60,300),-9)):poe(y,q,t,0,g,1.6,.65,2200,40)
    return y.mean(1)
def ventania(P=10):
    """Rajada que passa na fresta de pedra."""
    v=um(tecido('brisa-alta',P,1,fatia=5,troca=1.5,afina=(2,4)))*onda(P,2,-12)[:,0]+.6*um(tecido('vulcao',P,3,fatia=5,troca=1.5,afina=(6,8)))*onda(P,5,-12)[:,0]
    f=um(feq(tecido('vento',P,4,fatia=5,troca=1.8,afina=(-2,0)),[(150,-18),(400,0),(900,0),(2500,-14)]))*onda(P,6,-14)[:,0]
    return feq(um(v)+.3*f,[(90,-20),(250,-4),(600,1),(2000,2),(6000,-2)])
def brasa(P,s):return um(feq(tecido('lareira',P,s,fatia=P/2,troca=1),[(600,-40),(2000,0),(9000,3)]))
def poca_lava(P=10):
    """Lava parada: ronco, bolha grossa que sobe devagar e brasa estalando."""
    return .7*um(feq(tecido('lava',P,5,fatia=5,troca=1.2,afina=(-5,-3)),[(35,-10),(90,0),(400,3),(1500,3),(6000,-6)]))+um(feq(tecido('caldeirao',P,3,fatia=5,troca=1,afina=(-13,-11)),[(45,-14),(90,0),(400,2),(1200,-1),(3000,-10)]))+.18*brasa(P,4)
def queda_lava(P=9):
    """Lava que despenca: massa grave e grossa caindo, chiado de brasa por cima."""
    q=um(feq(tecido('queda-agua',P,5,fatia=4.5,troca=1.2,afina=(-13,-11)),[(35,-14),(80,0),(400,0),(1200,-7),(4000,-18)]));l=um(feq(tecido('lava',P,6,fatia=4.5,troca=1.2,afina=(-5,-3)),[(40,-12),(100,0),(400,3),(1500,2),(6000,-6)]))
    return q+.8*l+.35*um(feq(tecido('lavaqueda',P,6,ate=6.3,fatia=4.5,troca=1,afina=(-7,-5)),[(50,-10),(150,0),(1000,1),(4000,-4)]))+.2*brasa(P,7)
LUGAR={
 'rio':lambda:(um(feq(tecido('rio',9,1),[(60,-30),(150,-8),(400,0),(3000,2),(9000,0)])),-23),
 'queda':lambda:(um(feq(tecido('queda-agua',8,2,fatia=2),[(40,-20),(120,-2),(800,0),(5000,2)])),-22),
 'lava':lambda:(um(poca_lava()),-22.5),
 'lavaqueda':lambda:(um(queda_lava()),-22.5),
 'fogo':lambda:(um(um(feq(tecido('lareira',10,8,fatia=3.3),[(40,-20),(110,-4),(300,0),(2000,4),(9000,3)]))+.55*um(feq(tecido('efeitos/fogueira',10,9,fatia=3.3),[(60,-14),(200,-2),(1500,0),(8000,0)]))),-23.5),
 'fonte':lambda:(um(feq(tecido('fonte',8,10,fatia=2),[(80,-30),(300,-6),(700,0),(6000,1)])),-24),
 'barco':lambda:(um(feq(inteiro('barco',10),[(60,-14),(150,0),(3000,1),(9000,-4)])),-25),
 'vento':lambda:(um(ventania()),-24),
 'dg':lambda:(um(boca_dungeon()),-23.5)}
AMB=dict(casa=casa,vorgath=vorgath,cursed=cursed,nerethis=nerethis,altheon=altheon,bosque=bosque,dungeon=dungeon,esgoto=esgoto,cnossos=cnossos,atrio=atrio,eter=eter,harpias=harpias,coroa=coroa,muralhas=muralhas,plague=plague)
VOLTARAM=('esgoto','cnossos','atrio','eter','harpias','coroa','muralhas') # os sete de 23/12/2026
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')];pasta=a[0] if a else '/home/claude/work/som/pronto-amb';filtro=a[1] if len(a)>1 else '';G={'ambientes':{},'lugares':{}}
    for grupo,D in (('ambientes',AMB),('lugares',LUGAR)):
        os.makedirs(f'{pasta}/{grupo}',exist_ok=True)
        for n,f in D.items():
            if filtro and filtro not in f'{grupo}/{n}':continue
            y=f()
            if grupo=='lugares':y=fecha(y[0],y[1],-6)
            y,b=encaixa(y,128) if n in VOLTARAM else (y,mp3(arquivo(y),128 if grupo=='ambientes' else 96));G[grupo][f'{grupo}/{n}.mp3']=b;open(f'{pasta}/{grupo}/{n}.mp3','wb').write(b);np.save(f'{pasta}/{grupo}/{n}.npy',y.astype(np.float32));print(grupo,n,round(len(y)/SR,3),'s',len(b)//1024,'KB',flush=True)
    if '--grava' in sys.argv:
        for g,s in G.items():
            if s:
                if not os.path.exists(f'{WEB}/audio-{g}.json'):open(f'{WEB}/audio-{g}.json','w').write('{\n  \n}\n')
                grava(s,g);print('gravados em audio-'+g+'.json')
