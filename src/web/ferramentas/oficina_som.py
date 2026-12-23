"""Mesa de som do Rupterya: corta, afina, filtra, soma, nivela e grava. Usada por som-monstros.py e som-ambientes.py.
Precisa de ffmpeg, numpy e scipy. As gravações ficam fora do repositório (SOM_BRUTO); os sons que o jogo já tem saem dos audio-*.json."""
import base64,json,os,subprocess,tempfile
import numpy as np
from scipy.ndimage import maximum_filter1d
from scipy.signal import fftconvolve,lfilter,sosfilt,butter
SR=44100
WEB=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRUTO=os.environ.get('SOM_BRUTO','/home/claude/work/som/bruto')
_lido,_banco={},{}
db=lambda v:20*np.log10(max(1e-9,float(v)))
am=lambda g:10**(g/20)
def _ff(args,dados=None):
    r=subprocess.run(['ffmpeg','-v','error',*args],input=dados,capture_output=True)
    if r.returncode:raise RuntimeError(r.stderr.decode()[:400])
    return r.stdout
def decodifica(origem,ch=1):
    a=['-i','-'] if isinstance(origem,bytes) else ['-i',origem]
    x=np.frombuffer(_ff([*a,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],origem if isinstance(origem,bytes) else None),np.float32).astype(np.float64)
    return x if ch==1 else x.reshape(-1,ch)
def banco(grupo):
    if grupo not in _banco:_banco[grupo]=json.load(open(f'{WEB}/audio-{grupo}.json'))
    return _banco[grupo]
def le(nome,ch=1):
    """'dia-riso' é gravação de SOM_BRUTO; 'combate/garra-1' é som do próprio jogo."""
    k=(nome,ch)
    if k not in _lido:
        if '/' in nome:
            g=banco(nome.split('/')[0]);c=next(q for q in (nome+'.mp3',nome+'.wav',nome) if q in g);_lido[k]=decodifica(base64.b64decode(g[c]),ch)
        else:_lido[k]=decodifica(next(f'{BRUTO}/{nome}.{e}' for e in ('opus','mp3','wav') if os.path.exists(f'{BRUTO}/{nome}.{e}')),ch)
    return _lido[k].copy()
# --- cortar e moldar
def borda(x,fi=2,fo=20):
    """Entrada e saída em meia onda de cosseno, em ms."""
    x=x.copy();a,b=min(len(x),int(SR*fi/1000)),min(len(x),int(SR*fo/1000));e=lambda n:.5-.5*np.cos(np.pi*np.arange(n)/max(1,n))
    if a:x[:a]=(x[:a].T*e(a)).T
    if b:x[-b:]=(x[-b:].T*e(b)[::-1]).T
    return x
def p(nome,a=0,b=None,fi=2,fo=20,ch=1):
    x=le(nome,ch);return borda(x[int(a*SR):None if b is None else int(b*SR)],fi,fo)
def forma(x,pontos):
    """Desenho de volume: [(segundo, dB), ...]."""
    t=np.arange(len(x))/SR;g=am(np.interp(t,*zip(*pontos)));return (x.T*g).T
def fita(x,s,s2=None):
    """Afina como fita: muda a altura e a duração juntas (bicho maior ou menor). Com s2, escorrega de s até s2 semitons."""
    n=len(x)
    if s2 is None:v=np.full(n*4,2**(s/12))
    else:v=2**(np.linspace(s,s2,n)/12);v=np.concatenate([v,np.full(n*3,v[-1])])
    q=np.cumsum(v)-v[0];q=q[q<n-1]
    if v.max()>1.01:x=passa(x,min(.98,1/v.max())*SR*.49,'low',4)
    return np.interp(q,np.arange(n),x) if x.ndim==1 else np.stack([np.interp(q,np.arange(n),c) for c in x.T],1)
def tom(x,s,ritmo=1):
    """Afina sem mudar a duração."""
    return np.frombuffer(_ff(['-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'rubberband=pitch={2**(s/12):.6f}:tempo={ritmo}:pitchq=quality','-f','f32le','-'],x.astype('<f4').tobytes()),np.float32).astype(np.float64)
# --- filtrar
def passa(x,f,tipo='high',ordem=2):return sosfilt(butter(ordem,np.clip(np.asarray(f,float)/(SR/2),1e-4,.999),tipo,output='sos'),x,axis=0)
hp=lambda x,f,o=2:passa(x,f,'high',o)
lp=lambda x,f,o=2:passa(x,f,'low',o)
bp=lambda x,a,b,o=2:passa(x,(a,b),'band',o)
def _rbj(x,tipo,f,g,q):
    A=10**(g/40);w=2*np.pi*f/SR;c,al=np.cos(w),np.sin(w)/2/q;r=2*np.sqrt(A)*al
    if tipo=='pico':b,a=(1+al*A,-2*c,1-al*A),(1+al/A,-2*c,1-al/A)
    elif tipo=='grave':b,a=(A*(A+1-(A-1)*c+r),2*A*(A-1-(A+1)*c),A*(A+1-(A-1)*c-r)),(A+1+(A-1)*c+r,-2*(A-1+(A+1)*c),A+1+(A-1)*c-r)
    else:b,a=(A*(A+1+(A-1)*c+r),-2*A*(A-1+(A+1)*c),A*(A+1+(A-1)*c-r)),(A+1-(A-1)*c+r,2*(A-1-(A+1)*c),A+1-(A-1)*c-r)
    return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
pico=lambda x,f,g,q=1:_rbj(x,'pico',f,g,q)
grave=lambda x,f,g:_rbj(x,'grave',f,g,.7)
agudo=lambda x,f,g:_rbj(x,'agudo',f,g,.7)
def satura(x,d=2):
    k=np.abs(x).max()+1e-9;return np.tanh(x/k*d)/np.tanh(d)*k
def sala(x,t60=.5,mistura=.2,corte=3500,pre=12,semente=1,ch=1):
    """Eco de sala: ruído que decai, com os agudos sumindo antes. mistura = quanto de sala por cima do som seco."""
    r=np.random.default_rng(semente);n=int(t60*1.2*SR);t=np.arange(n)/SR;S=[]
    for c in range(ch):
        h=r.standard_normal(n)*10**(-3*t/t60);h=.6*lp(h,corte)+.4*lp(h*10**(-3*t/t60),corte*2);h[:int(SR*.004)]*=np.linspace(0,1,int(SR*.004));h=np.concatenate([np.zeros(int(SR*pre/1000)),h]);S.append(h/np.sqrt((h**2).sum()))
    seco=x if x.ndim==1 else x.mean(1);m=[fftconvolve(seco,h) for h in S]
    if ch==1:y=mistura*m[0];y[:len(x)]+=x;return y
    y=mistura*np.stack(m,1);y[:len(x)]+=x if x.ndim==2 else x[:,None];return y
# --- juntar
def mix(dur,*partes):
    """Cada parte é (som, começo em s, ganho em dB)."""
    n=int(dur*SR);y=np.zeros(n)
    for x,t,g in partes:
        a=int(t*SR);
        if a<0:x=x[-a:];a=0
        q=x[:max(0,n-a)];y[a:a+len(q)]+=q*am(g)
    return y
def cheio(x):
    """Pico em 0 dB, para os ganhos da mistura quererem dizer a mesma coisa em qualquer gravação."""
    return x/(np.abs(x).max()+1e-12)
def limita(x,teto,ms=3):
    """Limitador com antecipação: abaixa só os picos acima do teto, sem quebrar a onda."""
    L=int(SR*ms/1000);m=np.abs(x) if x.ndim==1 else np.abs(x).max(1);g=np.minimum(1,teto/np.maximum(1e-9,maximum_filter1d(m,2*L+1)));w=np.hanning(2*L+1);g=np.convolve(np.pad(g,L,'edge'),w/w.sum(),'valid')
    return (x.T*g).T
def k(x):
    """Volume percebido (filtro K do BS.1770) no trecho de 400 ms mais forte."""
    y=x if x.ndim==1 else x
    y=lfilter([1.53090959,-2.65116903,1.16916686],[1,-1.66363794,.71250127],y,axis=0);y=lfilter([1,-2,1],[1,-1.98916967,.98919159],y,axis=0)
    q=(y**2) if y.ndim==1 else (y**2).sum(1);h=int(.4*SR);q=np.concatenate([q,np.zeros(max(0,h-len(q)))]);c=np.cumsum(np.concatenate([[0],q]));return -.691+10*np.log10((c[h:]-c[:-h]).max()/h+1e-12)
def nivela(x,medio,teto):
    """Volume médio e pico em dB, como o volumedetect mede."""
    x=x-x.mean(0)
    for _ in range(8):x=x*am(medio-db(np.sqrt((x**2).mean())));x=limita(x,am(teto))
    return x
# --- gravar
def mp3(x,kbps):
    """Grava em arquivo de verdade: só assim o ffmpeg volta e escreve quanto silêncio o MP3 põe no começo (o jogo e o navegador descontam)."""
    ch=1 if x.ndim==1 else x.shape[1]
    with tempfile.TemporaryDirectory() as d:
        _ff(['-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',f'{kbps}k','-map_metadata','-1',d+'/s.mp3'],x.astype('<f4').tobytes());return open(d+'/s.mp3','rb').read()
def grava(sons,grupo):
    """Põe {chave: bytes} em audio-<grupo>.json e na ordem do banco; troca o que já existir."""
    arq=f'{WEB}/audio-{grupo}.json';txt=open(arq).read();b=json.loads(txt);o=json.load(open(f'{WEB}/audio-order.json'))
    for c,v in sons.items():
        assert c.startswith(grupo+'/');b[c]=base64.b64encode(v).decode()
        if c not in o:
            irmaos=[i for i,q in enumerate(o) if q.startswith(grupo+'/')];o.insert(irmaos[-1]+1 if irmaos else len(o),c)
    ind=next((n for n in (1,2,4) if txt.startswith('{\n'+' '*n+'"')),2 if len(b)==len(sons) else None)
    json.dump(b,open(arq,'w'),ensure_ascii=False,indent=ind);open(arq,'a').write('\n' if txt.endswith('\n') else '')
    json.dump(o,open(f'{WEB}/audio-order.json','w'),ensure_ascii=False,indent=2);open(f'{WEB}/audio-order.json','a').write('\n')
