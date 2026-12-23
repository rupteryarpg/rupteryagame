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
V=lambda n,a,b,fi=20,fo=120,s=0:fita(p(n,a,b,fi,fo),s) if s else p(n,a,b,fi,fo)
um=lambda y:y/np.sqrt((y**2).mean())
def pinga(y,lista,t60,corte,mistura=.55):
    """Gotas de caverna: (segundo, qual, semitons, lado, dB)."""
    G=hp(le('gotas'),700);D=[borda(G[int(a*SR):int(b*SR)],1,60) for a,b in ((1.12,1.75),(3.36,3.75),(4.55,5.5),(6.15,6.5))]
    for t,i,s,l,g in lista:poe(y,fita(D[i],s) if s else D[i],t,l,g,t60,mistura,corte,35)
def folego(y,t,g,s=-9,lado=0):
    """Bicho enorme que dorme longe: puxa o ar e solta num ronco."""
    a=borda(fita(p('rag-rosnado',.32,1.25,10,10),s),350,500);b=borda(fita(p('rag-rosnado',2.25,3.45,10,10),s-1.5),250,1400);v=lp(hp(tecido('brisa-alta',2,int(t*7)+1,fatia=2),220),650)
    x=np.zeros(int(5.2*SR));n=int(2*SR);x[:n]+=.5*um(v[:n])*np.sin(np.linspace(0,np.pi,n))**1.5
    for q,o,k in ((a,.15,.55),(b,2.35,1)):
        i=int(o*SR);q=q[:len(x)-i];x[i:i+len(q)]+=k*q/forca(q)
    poe(y,lp(x,520),t,lado,g,3,.7,650,70)
# --- ambientes (estéreo, 128 kbps)
def casa(P=32):
    y=.50*feq(largo('lareira',P,1),[(50,-26),(110,-10),(200,-6),(400,0),(2000,3),(7000,2),(14000,-4)])*onda(P,2,-4)
    y+=.19*feq(largo('caldeirao',P,11,centro=.7),[(80,-24),(250,-3),(700,0),(1500,-3),(4000,-18)])*[[.6,1.25]]*onda(P,12,-7)
    y+=.12*feq(largo('grilos',P,21,fatia=4),[(1500,-50),(3000,-6),(4300,0),(5600,-8),(9000,-30)])*onda(P,22,-6)
    y+=.20*feq(largo('vento-noite',P,31,fatia=4),[(60,-26),(150,-3),(420,-3),(900,-22),(3000,-50)])*onda(P,32,-14)
    y=um(y+.12*ronco(P,41,90,260))
    for t,q,l,g in ((3.5,V('madeira',1.58,1.98,s=-3),-.55,-1),(10.2,V('madeira',3.08,3.86,s=-2),.45,-4),(17.4,V('madeira',2.28,2.48,s=-4),-.2,-3),(22.8,V('madeira',1.0,1.36,s=-1),.7,0),(28.6,V('madeira',3.4,3.86,s=-5),-.7,-3)):poe(y,q,t,l,g,.45,.35,2600)
    return fecha(y,-24,-7)
def vorgath(P=32):
    y=.60*feq(largo('vulcao',P,1,fatia=4,troca=1.4,afina=(-6,-4)),[(25,-24),(50,-4),(200,1),(500,0),(1200,-8),(5000,-24)])*onda(P,2,-6)
    y+=.30*ronco(P,3,40,95)*onda(P,4,-9)
    y+=.46*feq(largo('brisa-alta',P,5,fatia=4,troca=1.4),[(80,-24),(250,-4),(600,2),(1400,2),(4000,-10)])*onda(P,6,-12)
    y+=.34*feq(largo('lava',P,7,centro=.3,fatia=3,afina=(-3,0)),[(60,-6),(150,0),(700,4),(2000,2)])*onda(P,8,-6)
    y=um(y+.10*feq(largo('lareira',P,9,centro=.2),[(800,-40),(2500,0),(9000,2)]))
    A=hp(le('almas'),220);C=hp(le('cond-lamento'),220)
    for t,q,l,g in ((4,borda(A[int(.3*SR):int(6.5*SR)],900,1800),-.45,-5),(19.5,borda(fita(A[int(.4*SR):int(5.5*SR)],-3),900,1800),.55,-5),(13.5,borda(fita(C,-4),150,900),.75,-8),(28,borda(fita(C[:int(2*SR)],-6),200,900),-.75,-9)):poe(y,q,t,l,g,2.6,.72,1900,60)
    return fecha(y,-22,-7)
def cursed(P=36):
    y=.55*feq(largo('vento-noite',P,1,fatia=4.5,troca=1.6),[(50,-26),(120,-9),(400,0),(2000,1),(6000,-3),(12000,-10)])*onda(P,2,-11)
    y+=.30*feq(largo('vento',P,3,centro=.4,fatia=5,troca=1.8,afina=(-3,0)),[(150,-18),(400,0),(900,0),(2500,-14)])*onda(P,4,-16,5)
    y+=.12*feq(largo('grilos',P,5,fatia=4,afina=(-2,-1)),[(1500,-50),(2800,-4),(4300,0),(7000,-14)])*onda(P,6,-8)
    y=um(y+.13*ronco(P,7,60,160)*onda(P,8,-6))
    K=lp(hp(le('coruja'),520,4),2600);R=lp(hp(le('corrente'),300),5200);B=lp(hp(le('sino'),110),1900);k=borda(K[int(.74*SR):int(2.55*SR)],40,250)
    for t,q,l,g,r,m in ((6.5,k,-.55,-3,1.8,.45),(9.1,fita(k,-.4),-.55,-5,1.8,.5),(23.5,fita(k,-1.6),.6,-6,1.9,.55),(15,borda(R[int(1.4*SR):int(3.1*SR)],60,300),.4,-6,1.0,.4),(28.2,borda(fita(R[int(2.1*SR):int(3.8*SR)],-3),60,300),-.65,-9,1.2,.5),(32,borda(fita(B,-3),4,1200),-.15,-3,3.2,.55)):poe(y,q,t,l,g,r,m,2200,50)
    return fecha(y,-23,-7)
def nerethis(P=32):
    y=.34*feq(largo('lago',P,1,centro=.3,fatia=3.4,troca=1.2),[(60,-26),(150,-6),(600,2),(2500,3),(7000,-4)])*onda(P,2,-7)
    y+=.36*ronco(P,3,95,300,.7)*onda(P,4,-7)
    y=um(y+.30*feq(largo('vulcao',P,5,fatia=4,troca=1.5,afina=(-2,0)),[(60,-18),(150,-3),(420,0),(900,-14)])*onda(P,6,-9))
    pinga(y,((1.3,0,0,-.6,2),(4.9,2,-2,.45,4),(8.0,1,1,.75,-1),(10.6,3,-3,-.3,-1),(13.9,2,2,-.75,1),(17.2,0,-4,.2,2),(20.1,1,-1,.6,-2),(22.7,2,0,-.5,3),(26.3,3,2,.35,-2),(29.4,0,2,.7,1)),2.9,3800)
    A=hp(le('almas'),150);poe(y,borda(fita(A[int(.5*SR):int(5*SR)],-8),1200,2200),15,-.2,-9,3,.85,900,60)
    return fecha(y,-23.5,-7)
def altheon(P=36):
    y=.50*feq(largo('brisa-alta',P,1,centro=.35,fatia=5,troca=1.8),[(80,-34),(180,-10),(450,0),(1000,2),(3000,0),(8000,-8)])*onda(P,2,-9)
    y=um(y+.24*feq(largo('folhas',P,3,centro=.2,fatia=4,troca=1.5),[(300,-34),(1200,-6),(3500,0),(9000,-3)])*onda(P,2,-12))
    S=hp(lp(le('sinos-vento'),7500),600);A=hp(le('andorinhas'),1900,4)
    for t,q,l,g,r in ((3.5,borda(S[int(.25*SR):int(7*SR)],5,1800),.45,-5,1.8),(18.5,borda(fita(S[int(1.3*SR):int(7*SR)],-3),5,1600),-.5,-6,2),(28.5,borda(fita(S[int(.25*SR):int(1.8*SR)],2),5,700),.15,-11,2.2),(11.5,borda(A[int(.3*SR):int(3.1*SR)],150,500),-.35,-10,1.2),(25,borda(fita(A[int(1.6*SR):int(4.5*SR)],1.5),150,500),.6,-13,1.4)):poe(y,q,t,l,g,r,.45,5000,30)
    return fecha(y,-24,-7)
def bosque(P=40):
    # a floresta que o dono pediu de volta, inteira: só sai um pedaço de silêncio (17,4 a 20 s) para caber em 40 s
    F=le('ambientes/floresta',2);X=int(.4*SR);w=np.linspace(0,1,X)[:,None];a,b=F[:int(17.4*SR)],F[int(20*SR):int(42.7*SR)];q=np.concatenate([a[:-X],a[-X:]*np.sqrt(1-w)+b[:X]*np.sqrt(w),b[X:]])
    N=int(P*SR);y=np.zeros((N,2));y[:min(N,len(q))]+=borda(q,60,200)[:N];y=um(y)
    y=.95*y+.24*feq(largo('folhas',P,1,centro=.3,fatia=4,troca=1.6),[(120,-26),(400,-4),(1500,0),(5000,-2),(12000,-9)])*onda(P,2,-9)+.10*feq(largo('brisa-alta',P,5,fatia=5,troca=1.8),[(80,-26),(180,0),(900,0),(3000,-14)])*onda(P,2,-8)
    B=hp(le('passaros'),1900,4)[int(2.55*SR):int(4.05*SR)]
    for t,s,l,g,(u,v) in ((8.2,0,.55,-7,(0,1.5)),(18.8,-2,-.65,-10,(.35,1.5)),(25.6,2,.2,-12,(0,.8)),(35.2,1,-.4,-8,(0,1.5))):
        z=borda(B[int(u*SR):int(v*SR)],25,200);poe(y,fita(z,s) if s else z,t,l,g,.9,.4,5500,25)
    return fecha(y,-26.5,-8)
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
LUGAR={
 'rio':lambda:(um(feq(tecido('rio',9,1),[(60,-30),(150,-8),(400,0),(3000,2),(9000,0)])),-23),
 'queda':lambda:(um(feq(tecido('queda-agua',8,2,fatia=2),[(40,-20),(120,-2),(800,0),(5000,2)])),-22),
 'lava':lambda:(um(um(feq(inteiro('lava',10),[(45,-10),(120,0),(600,5),(2000,6)]))+.5*um(feq(tecido('caldeirao',10,3,afina=(-10,-8)),[(60,-20),(120,0),(900,2),(3000,0)]))+.22*um(feq(tecido('lareira',10,4),[(700,-40),(2500,0),(9000,3)]))),-22.5),
 'lavaqueda':lambda:(um(um(feq(tecido('queda-agua',9,5,fatia=2.2,afina=(-13,-11)),[(35,-14),(80,0),(400,0),(1500,-8),(5000,-20)]))+.8*um(feq(tecido('lavaqueda',9,6,ate=6.3),[(50,-10),(150,0),(1000,3),(6000,2)]))+.2*um(feq(tecido('lareira',9,7),[(700,-40),(2500,0),(9000,3)]))),-22.5),
 'fogo':lambda:(um(um(feq(tecido('lareira',10,8,fatia=3.3),[(40,-20),(110,-4),(300,0),(2000,4),(9000,3)]))+.55*um(feq(tecido('efeitos/fogueira',10,9,fatia=3.3),[(60,-14),(200,-2),(1500,0),(8000,0)]))),-23.5),
 'fonte':lambda:(um(feq(tecido('fonte',8,10,fatia=2),[(80,-30),(300,-6),(700,0),(6000,1)])),-24),
 'barco':lambda:(um(feq(inteiro('barco',10),[(60,-14),(150,0),(3000,1),(9000,-4)])),-25),
 'vento':lambda:(um(feq(inteiro('vento',10),[(90,-14),(300,0),(1200,2),(4000,4)])),-24),
 'dg':lambda:(um(boca_dungeon()),-23.5)}
AMB=dict(casa=casa,vorgath=vorgath,cursed=cursed,nerethis=nerethis,altheon=altheon,bosque=bosque,dungeon=dungeon)
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')];pasta=a[0] if a else '/home/claude/work/som/pronto-amb';filtro=a[1] if len(a)>1 else '';G={'ambientes':{},'lugares':{}}
    for grupo,D in (('ambientes',AMB),('lugares',LUGAR)):
        os.makedirs(f'{pasta}/{grupo}',exist_ok=True)
        for n,f in D.items():
            if filtro and filtro not in f'{grupo}/{n}':continue
            y=f()
            if grupo=='lugares':y=fecha(y[0],y[1],-6)
            b=mp3(arquivo(y),128 if grupo=='ambientes' else 96);G[grupo][f'{grupo}/{n}.mp3']=b;open(f'{pasta}/{grupo}/{n}.mp3','wb').write(b);np.save(f'{pasta}/{grupo}/{n}.npy',y.astype(np.float32));print(grupo,n,round(len(y)/SR,3),'s',len(b)//1024,'KB',flush=True)
    if '--grava' in sys.argv:
        for g,s in G.items():
            if s:
                if not os.path.exists(f'{WEB}/audio-{g}.json'):open(f'{WEB}/audio-{g}.json','w').write('{\n  \n}\n')
                grava(s,g);print('gravados em audio-'+g+'.json')
