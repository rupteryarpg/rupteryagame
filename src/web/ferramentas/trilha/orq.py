# Orquestra de bolso: toca notas com as gravações CC0 da VSCO 2 CE e da VCSL, com sala, fraseado e mesa de som
import json,re,math,subprocess,os
import numpy as np,soxr
from scipy.signal import butter,sosfilt,oaconvolve
SR=44100;BASE=os.environ.get('TRILHA','.')+'/' # pasta de trabalho, com as gravações e o índice
R=json.load(open(BASE+'indice.json'));G={}
for r in R:G.setdefault(r['inst'],[]).append(r)
_N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def n(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s);return 12*(int(m[3])+1)+_N[m[1]]+(m[2]=='#')-(m[2]=='b')
# jeito de cada instrumento: tipo (s = sustenta, p = pinça), ataque, soltura, lado (-1 a 1), sala, corte de graves, corte de agudos, ganho
J={'cello':('s',.16,.55,.34,.34,45,7000,1.),'cello_t':('s',.25,.6,.34,.4,60,6500,.8),'cello_s':('p',.002,.18,.3,.3,60,9000,1.),
'viola':('s',.18,.55,.12,.36,120,7500,.9),'viola_t':('s',.3,.7,.12,.42,130,6500,.7),'viola_s':('p',.002,.16,.1,.3,130,9500,.9),
'violino':('s',.2,.6,-.34,.38,170,8500,.85),'violino_t':('s',.35,.8,-.34,.45,180,7000,.6),'violino_s':('p',.002,.14,-.32,.32,180,10000,.85),
'solo':('s',.07,.4,-.12,.36,180,9500,1.),'baixo':('s',.12,.5,.2,.22,28,4000,1.),'baixo_p':('p',.002,.35,.14,.2,30,5000,1.25),'baixo_s':('p',.002,.2,.2,.22,32,6000,1.),
'harpa':('p',.001,1.6,-.42,.36,60,9000,1.),'harpa_f':('p',.001,1.5,-.3,.32,70,9000,1.),'strum':('p',.001,.7,.16,.24,80,8500,1.),
'trompa':('s',.09,.45,-.2,.5,70,5500,1.),'trombone':('s',.06,.35,.3,.45,50,6000,1.),'oboe':('s',.05,.3,.1,.36,200,8500,.9),'flauta':('s',.06,.35,-.08,.4,220,9000,.9),
'clarinete':('s',.07,.35,.12,.36,130,7500,.9),'fagote':('s',.05,.3,.18,.34,70,6000,.95),'doce':('s',.05,.3,-.06,.38,220,8500,.9),'doce_a':('s',.05,.3,-.06,.38,260,8500,.85),
'cravo':('p',.001,.4,-.26,.3,110,9500,.8),'salterio':('s',.12,.8,.4,.55,260,8000,.5),'orgao':('s',.12,.7,0.,.45,60,6500,.8),'orgao_p':('s',.15,.8,0.,.35,26,2500,1.),'taca':('s',.6,2.2,-.45,.6,300,8000,.45),'sino':('p',.001,3.,.42,.55,200,9000,.55),
'timpano':('p',.001,2.5,.12,.42,30,5000,1.),'timpano_r':('s',.2,1.5,.12,.42,30,5000,1.),'bumbo':('p',.001,2.,0.,.4,25,3500,1.),'tambor':('p',.001,2.,-.1,.42,30,5000,1.),'gongo':('p',.02,5.,.2,.5,40,7000,1.),'prato':('p',.01,4.,-.2,.5,200,11000,1.)}
_c={}
def amostra(r,ratio):
    k=(r['npy'],round(ratio,5))
    if k not in _c:
        y=np.load(BASE+r['npy'])
        if sum(v.nbytes for v in _c.values())>3.5e8:_c.clear()
        _c[k]=y if abs(ratio-1)<1e-4 else soxr.resample(y,SR*ratio,SR,'HQ').astype(np.float32)
    return _c[k]
def camadas(i):
    L={}
    for r in G[i]:L.setdefault(r['v'],[]).append(r)
    return sorted(L.values(),key=lambda l:np.median([r['rms'] for r in l]))
CAM={i:camadas(i) for i in G}
def filtro(x,lo,hi):
    x=sosfilt(butter(2,lo,'hp',fs=SR,output='sos'),x,axis=0);return sosfilt(butter(1,min(hi,20000),'lp',fs=SR,output='sos'),x,axis=0)
def sala(seg=3.1,seed=5,brilho=1.):
    """resposta de um salão de pedra: primeiras reflexões e cauda que escurece com o tempo"""
    r=np.random.RandomState(seed);N=int(seg*SR);t=np.arange(N)/SR;o=np.zeros((N,2))
    for a,b,rt,g in((60,250,seg*.95,.8),(250,1000,seg*.82,1.),(1000,3000,seg*.6,.8*brilho),(3000,8000,seg*.33,.45*brilho)):
        z=r.randn(N,2);z=sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),z,axis=0);o+=g*z/np.sqrt((z**2).mean())*np.exp(-6.9*t/rt)[:,None]
    o*=np.minimum(1,t/.045)[:,None]**1.3
    for k in range(14):
        d=int(SR*r.uniform(.011,.075));o[d]+=r.uniform(-1,1,2)*2.6*math.exp(-d/SR*16)
    return (o/np.sqrt((o**2).sum())).astype(np.float32)
class Obra:
    def __init__(s,bpm,tempos,seed=1,cauda=9.):
        s.bpm=bpm;s.b=60/bpm;s.N=int(round(tempos*s.b*SR));s.C=int(cauda*SR);s.f={};s.r=np.random.RandomState(seed);s.dur=s.N/SR;s.log={}
    def _pista(s,k,inst):
        # cada pista mora em disco: são dezenas, e juntas não cabem na memória
        if k not in s.f:
            a=f'/tmp/pistas/{os.getpid()}_{len(s.f)}.f32';os.makedirs('/tmp/pistas',exist_ok=True);s.f[k]=[np.memmap(a,np.float32,'w+',shape=(s.N+s.C,2)),inst];os.unlink(a)
        return s.f[k][0]
    def toca(s,inst,tempo,dur,midi,vel=.6,ganho=1.,curva=None,liga=False,solto=.012,desaf=0.,nome=None,exato=None,sempre=None):
        """tempo e dur em tempos do compasso; curva = [(fração, ganho)...]; liga = emenda na nota anterior"""
        if midi is not None:midi+=getattr(s,'tr',0)
        tipo,at,so,lado,rv,lo,hi,g=J[inst];cam=CAM[inst];L=cam[min(len(cam)-1,int(vel*len(cam)))]
        if exato:L=[r for r in G[inst] if re.search(exato,r['f'])]
        if midi is None:c=L;ratio=1.
        else:
            d=min(abs(r['midi']-midi) for r in L);c=[r for r in L if abs(r['midi']-midi)<=d+.01]
        e=c[s.r.randint(len(c))]
        if midi is not None:ratio=2**((midi+desaf-(e['midi']+e['cent']))/12)
        y=amostra(e,ratio);n_=int(dur*s.b*SR);ini=int(tempo*s.b*SR+s.r.normal(0,solto)*SR)
        amp=g*ganho*(.16+.84*vel**1.5)*.09/max(.004,e['rms'])
        if tipo=='s':
            pula=int(.09*SR) if liga else 0;y=y[pula:];n_+=int(.07*SR) if liga is not None else 0;tot=n_+int(so*SR)
            if len(y)<tot:                                   # nota mais longa que a gravação: emenda o miolo com ele mesmo
                a,b=int(len(y)*.32),int(len(y)*.86);x=min(int(1.1*SR),(b-a)//3);seg=y[a:b].copy();o=y[:b].copy();w=np.sqrt(np.linspace(0,1,x))[:,None]
                while len(o)<tot:o=np.concatenate([o[:-x],o[-x:]*w[::-1]+seg[:x]*w,seg[x:]])
                y=o
            y=y[:tot].copy();e_=np.ones(len(y));A=int((.05 if liga else at)*SR);e_[:A]*=np.sin(np.linspace(0,np.pi/2,A))**2;S=int(so*SR);z=min(S,len(y));e_[-z:]*=np.cos(np.linspace(0,np.pi/2,z))**2
            if curva:e_*=np.interp(np.linspace(0,1,len(e_)),[q[0] for q in curva],[q[1] for q in curva])
        else:
            tot=min(len(y),n_+int(so*SR));y=y[:tot].copy();e_=np.ones(tot);S=min(int(so*SR),tot);e_[-S:]*=np.cos(np.linspace(0,np.pi/2,S))**2
        y*=(e_*amp)[:,None].astype(np.float32)
        k=nome or inst;buf=s._pista(k,inst);ini%=s.N;fim=min(len(buf),ini+len(y));buf[ini:fim]+=y[:fim-ini]
    def melodia(s,inst,tempo,txt,vel=.6,forma=(.85,1.08,.9),**k):
        """'A4:2 D5:1 -:1 | ...' com frase que cresce e volta"""
        P=[q for q in txt.replace('|',' ').split()];tot=sum(float(q.split(':')[1]) for q in P);t=0;ant=False
        for q in P:
            a,d=q.split(':');d=float(d)
            if a!='-':
                u=t/tot;v=vel*np.interp(u,[0,.55,1],forma)*(1.05 if (t%4)==0 else .97)
                s.toca(inst,tempo+t,d,n(a),float(np.clip(v,.05,1)),liga=ant,curva=[(0,.82),(.35,1.),(1,.86)] if J[inst][0]=='s' else None,**k);ant=J[inst][0]=='s'
            else:ant=False
            t+=d
        return tempo+tot
    def mistura(s,niveis,seg=3.1,brilho=1.,molhado=1.,alvo=-19.5,saida='x'):
        seco=np.zeros((s.N+s.C+int(seg*SR)+10,2),np.float32);env=np.zeros((s.N+s.C,2),np.float32)
        for k,(b,inst) in s.f.items():
            tipo,at,so,lado,rv,lo,hi,g=J[inst];x=b if getattr(s,'filtrado',0) else filtro(b,lo,hi);w_=np.sqrt((x[:len(x)//17640*17640]**2).reshape(-1,17640,2).mean((1,2))+1e-14);at_=w_[w_>w_.max()*.09];ativo=20*np.log10(np.sqrt((at_**2).mean()));db=niveis.get(k,niveis.get(inst,-30.));x*=10**((db-ativo)/20);s.log[k]=(round(db-ativo,1),round(len(at_)/len(w_)*100));p=lado;L=math.cos((p+1)*math.pi/4)*1.414;Rr=math.sin((p+1)*math.pi/4)*1.414
            # estreita um pouco o estéreo da gravação e põe a família no lugar dela no palco
            m=x.mean(1,keepdims=True);x=m+.65*(x-m);x=x*np.array([L,Rr],np.float32)
            seco[:s.N+s.C]+=x*(1-rv*.35);env+=x*rv
        ir=sala(seg,brilho=brilho);w=np.stack([oaconvolve(env[:,c],ir[:,c]) for c in(0,1)],1);seco[:len(w)]+=w[:len(seco)]*1.25*molhado
        y=seco[:s.N].copy();re_=seco[s.N:];q=min(len(re_),s.N);y[:q]+=re_[:q]            # a cauda do fim entra no começo: laço sem emenda
        ar=sosfilt(butter(1,4800,'hp',fs=SR,output='sos'),np.concatenate([y[-SR:],y]),axis=0)[SR:];y=(y+.38*ar).astype(np.float32)          # um pouco de ar por cima
        # mesa: cola leve e teto
        p_=(y**2).mean(1)[::64];lento=np.sqrt(np.convolve(np.concatenate([p_[-400:],p_,p_[:400]]),np.ones(400)/400,'same')[400:-400]+1e-9);ref=np.percentile(lento,60);gr=np.minimum(1.35,np.maximum(.55,(lento/ref)**-getattr(s,'cola',.32)));gr=np.interp(np.arange(len(y)),np.arange(len(gr)+1)*64,np.append(gr,gr[0]));y*=gr[:,None].astype(np.float32)
        for _ in range(2):
            import soundfile as sf;tmp=f'/tmp/_m{os.getpid()}.wav';sf.write(tmp,y,SR,subtype='FLOAT');t=subprocess.run(['ffmpeg','-hide_banner','-i',tmp,'-af','ebur128=framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',t)[-1]);y*=10**((alvo-I)/20)
            z=np.abs(y)>.7;y=np.where(z,np.sign(y)*(.7+.25*np.tanh((np.abs(y)-.7)/.25)),y).astype(np.float32)
        lra=re.findall(r'LRA:\s+([\d.]+) LU',t)[-1];sf.write(f'{BASE}{saida}.wav',y,SR,subtype='PCM_16');print(saida,round(s.dur,1),'s  pico',round(float(np.abs(y).max()),2),'LRA',lra,s.log);return y
# ---------- harmonia
AC={'m':(0,3,7),'M':(0,4,7),'m7':(0,3,7,10),'M7':(0,4,7,11),'7':(0,4,7,10),'sus':(0,5,7),'sus2':(0,2,7),'madd9':(0,3,7,14),'dim':(0,3,6),'5':(0,7)}
def acorde(s):
    m=re.match(r'([A-G][#b]?)(madd9|m7|M7|sus2|sus|dim|m|7|5)?(?:/([A-G][#b]?))?$',s);pc=lambda q:n(q+'4')%12;r=pc(m[1]);return [(r+i)%12 for i in AC[m[2] or 'M']],pc(m[3]) if m[3] else r,r
def perto(pc,alvo):return min((pc+12*o for o in range(1,9)),key=lambda q:abs(q-alvo))
def vozes(pcs,lo,hi,ant,k=3):
    """abre o acorde na região, andando o mínimo a partir do acorde anterior"""
    import itertools
    todas=[p for p in range(lo,hi+1) if p%12 in pcs];M=None
    for c in itertools.combinations(todas,k):
        if len({q%12 for q in c})<min(k,len(set(pcs[:3]))):continue
        if min(b-a for a,b in zip(c,c[1:]))<3:continue
        custo=sum(abs(a-b) for a,b in zip(c,ant)) if ant else abs(np.mean(c)-(lo+hi)/2)*k
        if M is None or custo<M[0]:M=(custo,c)
    return M[1]
for r in R:
    if re.search(r'G_4_v3_RR1|Spic_F_1_v1_rr2|Spic_G0_v1_rr2|Spic_C1_v3_rr1|Spic_D1_v3_rr1',r['npy']):r['cent']=0.
for r in G['timpano']+G['timpano_r']:
    r['midi']={'1':41.43,'2':46.6,'3':49.4,'4':52.0,'5':54.6}[re.search(r'Timpani(\d)',r['f'])[1]];r['cent']=0.
CAM['timpano']=camadas('timpano')
