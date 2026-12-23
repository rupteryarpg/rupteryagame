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
def poe(y,x,t,lado=0,g=0,t60=0,mistura=.5,corte=3000,pre=20):
    """Detalhe solto aos t segundos, com posição no estéreo e a sala do lugar; o que sobra do fim volta ao começo."""
    x=c(x) if x.ndim==1 else x/np.abs(x).max();a=(lado+1)*np.pi/4;e=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
    if t60:
        s=sala(x,t60,1,corte,pre,int(t*10)+3,2);s=s-np.pad(x[:,None]*[[1,1]],((0,len(s)-len(x)),(0,0)));e=np.pad(e*(1-mistura),((0,len(s)-len(e)),(0,0)))+s*mistura
    ix=(int(t*SR)+np.arange(len(e)))%len(y)
    for i in range(0,len(ix),len(y)):y[ix[i:i+len(y)]]+=e[i:i+len(y)]*am(g)
def fecha(y,medio,teto,cima=None):
    """Volume final, limitado em volta do círculo."""
    N=len(y);y=y-y.mean(0)
    for _ in range(6):
        y=y*am(medio-db(np.sqrt((y**2).mean())));y=limita(np.concatenate([y,y,y]),am(teto),6)[N:2*N]
    return y
def arquivo(y):s=int(SOBRA*SR);return np.concatenate([y[-s:],y,y[:s]])
V=lambda n,a,b,fi=20,fo=120,s=0:fita(p(n,a,b,fi,fo),s) if s else p(n,a,b,fi,fo)
# --- ambientes (estéreo, 128 kbps)
def casa(P=32):
    y=.50*feq(largo('lareira',P,1),[(30,-30),(70,-8),(150,-4),(400,0),(2000,2),(6000,0),(14000,-6)])*onda(P,2,-4)
    y+=.17*feq(largo('caldeirao',P,11,centro=.7),[(80,-24),(250,-3),(700,0),(1500,-3),(4000,-18)])*[[.6,1.25]]*onda(P,12,-7)
    y+=.10*feq(largo('grilos',P,21,fatia=4),[(1500,-50),(3000,-6),(4300,0),(5600,-8),(9000,-30)])*onda(P,22,-6)
    y+=.20*feq(largo('vento-noite',P,31,fatia=4),[(60,-20),(150,0),(420,-3),(900,-22),(3000,-50)])*onda(P,32,-14)
    y+=.22*ronco(P,41,60,220)
    for t,q,l,g in ((3.5,V('madeira',1.58,1.98,s=-3),-.55,-17),(10.2,V('madeira',3.08,3.86,s=-2),.45,-20),(17.4,V('madeira',2.28,2.48,s=-4),-.2,-20),(22.8,V('madeira',1.0,1.36,s=-1),.7,-14),(28.6,V('madeira',3.4,3.86,s=-5),-.7,-19)):poe(y,q,t,l,g,.45,.35,2600)
    return fecha(y,-23,-7)
def vorgath(P=32):
    y=.62*feq(largo('vulcao',P,1,fatia=4,troca=1.4,afina=(-6,-4)),[(25,-20),(50,0),(200,1),(500,-1),(1200,-10),(5000,-26)])*onda(P,2,-6)
    y+=.42*ronco(P,3,38,90)*onda(P,4,-9)
    y+=.40*feq(largo('brisa-alta',P,5,fatia=4,troca=1.4),[(80,-24),(250,-3),(600,2),(1400,0),(4000,-14)])*onda(P,6,-12)
    y+=.30*feq(largo('lava',P,7,centro=.3,fatia=3,afina=(-3,0)),[(60,-6),(150,0),(700,4),(2000,2)])*onda(P,8,-6)
    y+=.09*feq(largo('lareira',P,9,centro=.2),[(800,-40),(2500,0),(9000,2)])
    A=hp(le('almas'),180);C=hp(le('cond-lamento'),200)
    for t,q,l,g in ((4,borda(A[int(.3*SR):int(6.5*SR)],900,1800),-.45,-15),(19.5,borda(fita(A[int(.4*SR):int(5.5*SR)],-3),900,1800),.55,-16),(13.5,borda(fita(C,-5),120,900),.75,-21),(28,borda(fita(C[:int(2*SR)],-7),200,900),-.75,-22)):poe(y,q,t,l,g,2.6,.75,1500,60)
    return fecha(y,-22,-7)
def cursed(P=36):
    y=.55*feq(largo('vento-noite',P,1,fatia=4.5,troca=1.6),[(50,-20),(120,-4),(400,0),(2000,1),(6000,-3),(12000,-10)])*onda(P,2,-11)
    y+=.30*feq(largo('vento',P,3,centro=.4,fatia=5,troca=1.8,afina=(-3,0)),[(150,-18),(400,0),(900,0),(2500,-14)])*onda(P,4,-16,5)
    y+=.11*feq(largo('grilos',P,5,fatia=4,afina=(-2,-1)),[(1500,-50),(2800,-4),(4300,0),(7000,-14)])*onda(P,6,-8)
    y+=.26*ronco(P,7,45,140)*onda(P,8,-6)
    K=lp(hp(le('coruja'),420),2600);R=lp(le('corrente'),5200);B=lp(le('sino'),1700)
    for t,q,l,g,r,m in ((6.5,borda(K[int(.72*SR):int(2.6*SR)],40,250),-.55,-13,1.8,.5),(23.5,borda(fita(K[int(.72*SR):int(2.6*SR)],-1.5),40,250),.6,-16,1.8,.55),(15,borda(R[int(1.4*SR):int(3.1*SR)],60,300),.4,-19,1.0,.4),(28.2,borda(fita(R[int(2.1*SR):int(3.8*SR)],-3),60,300),-.65,-22,1.2,.5),(32,borda(fita(B,-3),4,1200),-.15,-11,3.2,.6)):poe(y,q,t,l,g,r,m,1900,50)
    return fecha(y,-22.5,-7)
def nerethis(P=32):
    y=.42*feq(largo('lago',P,1,centro=.3,fatia=3.4,troca=1.2),[(60,-20),(150,-3),(600,2),(2500,3),(7000,-4)])*onda(P,2,-7)
    y+=.50*ronco(P,3,70,260,.7)*onda(P,4,-7)
    y+=.24*feq(largo('vulcao',P,5,fatia=4,troca=1.5,afina=(-2,0)),[(60,-14),(150,0),(420,-2),(900,-20)])*onda(P,6,-9)
    G=hp(le('gotas'),700);D=[borda(G[int(a*SR):int(b*SR)],1,60) for a,b in ((1.12,1.75),(3.36,3.75),(4.55,5.5),(6.15,6.5))]
    for t,i,s,l,g in ((1.3,0,0,-.6,-12),(4.9,2,-2,.45,-9),(8.0,1,1,.75,-15),(10.6,3,-3,-.3,-15),(13.9,2,2,-.75,-13),(17.2,0,-4,.2,-12),(20.1,1,-1,.6,-16),(22.7,2,0,-.5,-11),(26.3,3,2,.35,-16),(29.4,0,2,.7,-13)):poe(y,fita(D[i],s) if s else D[i],t,l,g,2.9,.55,3800,35)
    A=hp(le('almas'),150);poe(y,borda(fita(A[int(.5*SR):int(5*SR)],-8),1200,2200),15,-.2,-24,3,.85,900,60)
    return fecha(y,-23,-7)
def altheon(P=36):
    y=.55*feq(largo('brisa-alta',P,1,centro=.35,fatia=5,troca=1.8),[(60,-30),(140,-8),(400,0),(1000,2),(3000,-2),(8000,-12)])*onda(P,2,-9)
    y+=.20*feq(largo('folhas',P,3,centro=.2,fatia=4,troca=1.5),[(300,-30),(1200,-6),(3500,0),(9000,-3)])*onda(P,2,-12)
    S=hp(lp(le('sinos-vento'),7500),500);A=hp(le('andorinhas'),1900)
    for t,q,l,g,r in ((3.5,borda(S[int(.25*SR):int(7*SR)],5,1800),.45,-12,1.8),(18.5,borda(fita(S[int(1.3*SR):int(7*SR)],-3),5,1600),-.5,-14,2),(28.5,borda(fita(S[int(.25*SR):int(1.8*SR)],2),5,700),.15,-19,2.2),(11.5,borda(A[int(.3*SR):int(3.1*SR)],150,500),-.35,-20,1.2),(25,borda(fita(A[int(1.6*SR):int(4.5*SR)],1.5),150,500),.6,-23,1.4)):poe(y,q,t,l,g,r,.45,5000,30)
    return fecha(y,-23.5,-7)
def bosque(P=40):
    # a floresta que o dono pediu de volta, inteira: só sai um pedaço de silêncio (17,2 a 20,2 s e 42,5 a 44,5 s) para caber em 40 s
    F=le('ambientes/floresta',2);X=int(.4*SR);w=np.linspace(0,1,X)[:,None];a,b,d=F[:int(17.4*SR)],F[int(20*SR):int(42.7*SR)],F[int(44.4*SR):]
    def cola(u,v):return np.concatenate([u[:-X],u[-X:]*np.sqrt(1-w)+v[:X]*np.sqrt(w),v[X:]])
    q=cola(a,b);N=int(P*SR);y=np.zeros((N,2));y[:min(N,len(q))]+=borda(q,60,200)[:N];y/=np.sqrt((y**2).mean())
    y=.95*y+.26*feq(largo('folhas',P,1,centro=.3,fatia=4,troca=1.6),[(120,-24),(400,-4),(1500,0),(5000,-2),(12000,-9)])*onda(P,2,-9)+.10*feq(largo('brisa-alta',P,5,fatia=5,troca=1.8),[(60,-24),(180,0),(900,0),(3000,-14)])*onda(P,2,-8)
    B=hp(le('passaros'),1700)[int(2.55*SR):int(4.05*SR)]
    for t,s,l,g,(u,v) in ((8.2,0,.55,-15,(0,1.5)),(18.8,-2,-.65,-19,(.35,1.5)),(24.6,2,.2,-22,(0,.8)),(33.4,1,-.4,-17,(0,1.5))):
        z=borda(B[int(u*SR):int(v*SR)],25,200);poe(y,fita(z,s) if s else z,t,l,g,.9,.4,5500,25)
    return fecha(y,-26.5,-8)
# --- sons de lugar (mono, 96 kbps)
um=lambda y:y/np.sqrt((y**2).mean())
def inteiro(nome,P):
    """Gravação que já nasceu em laço: só confirma a emenda com 0,25 s de troca."""
    x=le(nome);N=int(P*SR);X=int(.25*SR);x=np.concatenate([x,x[:X]])[:N+X];e=np.sin(np.linspace(0,np.pi/2,X));y=x[:N].copy();y[:X]=x[:X]*e+x[N:N+X]*e[::-1] if len(x)>=N+X else y[:X];return y
LUGAR={
 'rio':lambda:(um(feq(tecido('rio',9,1),[(60,-30),(150,-8),(400,0),(3000,2),(9000,0)])),-23),
 'queda':lambda:(um(feq(tecido('queda-agua',8,2,fatia=2),[(40,-20),(120,-2),(800,0),(5000,2)])),-22),
 'lava':lambda:(um(um(feq(inteiro('lava',10),[(45,-10),(120,0),(600,5),(2000,6)]))+.5*um(feq(tecido('caldeirao',10,3,afina=(-10,-8)),[(60,-20),(120,0),(900,2),(3000,0)]))+.22*um(feq(tecido('lareira',10,4),[(700,-40),(2500,0),(9000,3)]))),-22.5),
 'lavaqueda':lambda:(um(um(feq(tecido('queda-agua',9,5,fatia=2.2,afina=(-13,-11)),[(35,-14),(80,0),(400,0),(1500,-8),(5000,-20)]))+.8*um(feq(tecido('lavaqueda',9,6,ate=6.3),[(50,-10),(150,0),(1000,3),(6000,2)]))+.2*um(feq(tecido('lareira',9,7),[(700,-40),(2500,0),(9000,3)]))),-22.5),
 'fogo':lambda:(um(um(feq(tecido('lareira',10,8,fatia=3.3),[(40,-20),(110,-4),(300,0),(2000,4),(9000,3)]))+.55*um(feq(tecido('efeitos/fogueira',10,9,fatia=3.3),[(60,-14),(200,-2),(1500,0),(8000,0)]))),-23.5),
 'fonte':lambda:(um(feq(tecido('fonte',8,10,fatia=2),[(80,-30),(300,-6),(700,0),(6000,1)])),-24),
 'barco':lambda:(um(feq(inteiro('barco',10),[(60,-14),(150,0),(3000,1),(9000,-4)])),-25),
 'vento':lambda:(um(feq(inteiro('vento',10),[(90,-14),(300,0),(1200,2),(4000,4)])),-24)}
AMB=dict(casa=casa,vorgath=vorgath,cursed=cursed,nerethis=nerethis,altheon=altheon,bosque=bosque)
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
