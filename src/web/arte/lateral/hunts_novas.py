"""Cenário das hunts novas (hunts.json): Cais dos Afogados, Fundição do Silêncio e Pomar de Dentes, dois trechos cada.
São montagens novas com a pintura do dono: as peças e os horizontes dos mundos dele (lateral-arte-rx-*, dg-*, dino) e os dois fundos que vieram no
pacote dos monstros (Fundição e Pomar, 750 x 300). Cada hunt tem a sua luz (paleta), o seu piso (costurado de vários pedaços, sem emenda à vista) e as
suas peças grandes. Formato: o das cenas pintadas (lateral-cenas.js); letras dos desenhos em vida.py.
Uso: python3 -I arte/lateral/hunts_novas.py <pasta do pacote de monstros> [cais fundicao pomar]      gera ../../lateral-arte-<hunt>.js
Hunt nova: uma função por trecho, no fim, e a linha em MAPAS."""
import sys,os,re,json,base64,io
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');RAPIDO='RAPIDO' in os.environ
W=2336;HC=284;MARGEM=144;BARRA=60           # chão: 2336 x 284, em (-144,-60) do trecho; a linha do horizonte é a 60 da imagem
HH=282;YH=258                                # horizonte: 282 de alto, em y -258
_J={}
def js(arq):
    if arq not in _J:
        t=open(f'{WEB}/lateral-arte-{arq}.js',encoding='utf8').read();m=re.search(r'const (\w+)=',t);_J[arq]=json.loads(t[m.end():].rstrip().rstrip(';'))
    return _J[arq]
def im(u):return np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')).astype(float)
_C={}
def cena(arq,k):
    if (arq,k) not in _C:
        J=js(arq);A={**J['arte'],**J['cenas'][k]['arte']};d=im(A['dados']).reshape(-1,4)[:,:3].reshape(-1).astype(int)
        _C[arq,k]={'D':json.loads(bytes(d[d>0].tolist()).decode('latin1')),**{n:im(A[n]) for n in ('horizonte','chao','folha')}}
    return _C[arq,k]
def peca(arq,k,i,n=1,passo=1):
    """Peça i da folha de uma cena. n quadros lado a lado, um a cada `passo`. Devolve (imagem, largura do quadro, brilho, vento)."""
    c=cena(arq,k);x,y,w,h=c['D']['s'][i][:4];L=c['D']['s'][i][5];v=c['D']['s'][i][4]
    return np.concatenate([c['folha'][y:y+h,x+q*passo*w:x+(q*passo+1)*w] for q in range(n)],1).copy(),w,L,v
# ───────────── cor
def cor(h):return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def luma(a):return (a[...,:3]*[.3,.59,.11]).sum(-1)
def luz(a,rampa,k=.8,quente=.0,sat=1.,frio=.0,verde=.0):
    """Troca a luz da pintura: cada claridade vira a cor da rampa (k: quanto). quente / frio: quanto se guarda do que já é fogo / água clara."""
    v=a[...,:3];l=luma(a)/255;p=[(i/(len(rampa)-1),cor(c)) for i,c in enumerate(rampa)];m=np.stack([np.interp(l,[q for q,_ in p],[c[i] for _,c in p]) for i in range(3)],-1)
    f=np.clip((v[...,0]-v[...,2]-46)/70,0,1)*np.clip((l-.30)/.18,0,1)*quente+np.clip((v[...,2]-v[...,0]-60)/60,0,1)*np.clip((l-.4)/.2,0,1)*frio+np.clip((v[...,1]-np.maximum(v[...,0],v[...,2])-8)/40,0,1)*verde
    g=l[...,None]*255;base=g+(v-g)*sat;o=a.copy();o[...,:3]=np.clip(base+(m-base)*k*(1-np.clip(f,0,1))[...,None],0,255);return o
def escuro(a,k=.42,tom='0c1016',f=.35):o=a.copy();o[...,:3]=a[...,:3]*k*(1-f)+cor(tom)*f;return o
def ruido(h,w,passo,s):
    r=np.random.default_rng(s).random((h//passo+3,w//passo+3));return np.asarray(Image.fromarray((r*255).astype(np.uint8)).resize((w+2*passo,h+2*passo),Image.BICUBIC)).astype(float)[passo:passo+h,passo:passo+w]/255
# ───────────── emendas
def corte(d):
    """Caminho de menor diferença, de cima a baixo: devolve, por linha, a coluna do corte."""
    h,w=d.shape;c=d.copy()
    for y in range(1,h):
        a=np.pad(c[y-1],1,constant_values=1e9);c[y]+=np.minimum(np.minimum(a[:-2],a[1:-1]),a[2:])
    s=[int(c[-1].argmin())]
    for y in range(h-2,-1,-1):x=s[-1];a=max(0,x-1);s.append(a+int(c[y,a:min(w,x+2)].argmin()))
    return np.array(s[::-1])
def emenda(a,b,ov):
    """Junta b à direita de a, com `ov` colunas em comum, pelo corte que menos aparece."""
    x=a[:,-ov:];y=b[:,:ov];d=np.abs(x[...,:3]-y[...,:3]).sum(-1)+np.abs(x[...,3]-y[...,3])+1;s=corte(d);m=np.arange(ov)[None,:]<s[:,None];return np.concatenate([a[:,:-ov],np.where(m[...,None],x,y),b[:,ov:]],1)
def costura(fontes,largura,passo=(170,300),ov=64,seed=1,tenta=14):
    """Piso comprido feito de pedaços sorteados das `fontes` (faixas de mesma altura): cada pedaço novo é o que melhor casa com o anterior."""
    r=np.random.default_rng(seed);o=None;ult=None
    def pega(w):
        while True:
            f=int(r.choice(len(fontes),p=np.array([q.shape[1] for q in fontes])/sum(q.shape[1] for q in fontes)));q=fontes[f]
            if q.shape[1]>=w:return f,int(r.integers(0,q.shape[1]-w+1))
    while o is None or o.shape[1]<largura:
        w=int(r.integers(*passo))+ov;w=min(w,max(q.shape[1] for q in fontes));cand=[pega(w) for _ in range(tenta)]
        if o is None:f,x=cand[0]
        else:
            def nota(c):
                f,x=c;d=np.abs(o[:,-ov:,:3]-fontes[f][:,x:x+ov,:3]).mean();return d+(60 if ult and ult[0]==f and abs(ult[1]-x)<70 else 0)
            f,x=min(cand,key=nota)
        q=fontes[f][:,x:x+w];o=q.copy() if o is None else emenda(o,q,ov);ult=(f,x)
    return o[:,:largura]
def horizonte(partes,ov=70,volta=True):
    """Partes já com 282 de alto, da esquerda para a direita. A de baixo casa pelo corte; o alto, que é só névoa, por mistura."""
    o=partes[0]
    def une(a,b):
        n=emenda(a,b,ov);k=np.linspace(0,1,ov)[None,:,None];alto=a[:138,-ov:]*(1-k)+b[:138,:ov]*k;n[:138,a.shape[1]-ov:a.shape[1]]=alto;return n
    for p in partes[1:]:o=une(o,p)
    if volta:
        ini=o[:,:ov].copy();o=o[:,ov:];o=une(o,ini)
    o[...,3]=255;return o
def do_jogo(arq,k,x0,x1,vira=False):
    h=cena(arq,k)['horizonte']
    if h.shape[0]==274:h=np.concatenate([h[2:],np.repeat(h[-1:],10,0)],0)
    a=h[:,x0:x1];return a[:,::-1] if vira else a
def do_dono(a,base,topo_='15131f'):
    """Fundo de 750 x 300 do pacote: a linha `base` fica no horizonte; por cima, a cor do alto sobe e escurece, como nas outras cenas."""
    n=YH-base;h=a[:base+HH-YH].copy();c=nd.gaussian_filter1d(a[1:9,:,:3].mean(0),46,axis=0,mode='nearest');L=np.linspace(0,1,n)[:,None,None];r=ruido(n,a.shape[1],1,4)*.0+nd.gaussian_filter(np.random.default_rng(5).random((n,a.shape[1])),(1.6,26),mode='wrap');r=(r-r.mean())/r.std()
    t=cor(topo_)*(1-L**.9)+c[None]*(L**.9)*(.80+.035*r[...,None]);t=np.concatenate([t,np.full((n,a.shape[1],1),255.)],2);o=np.concatenate([t,h],0)
    for i in range(16):y=n+i;k=(1-i/16)**1.5;o[y,:,:3]=o[y,:,:3]*(1-k)+(c*.86)*k
    return o
# ───────────── trecho
class Trecho:
    def __init__(s,chave,fundo='#191423',baixo='#100e18'):s.k=chave;s.fundo=fundo;s.baixo=baixo;s.S=[];s.im={};s.f=[];s.g=[];s.meio=[];s.pes=[];s.quad=[];s.longe=[];s.luzes=[];s.perto=[];s.sons=[];s.vaos=[];s.extra=[];s.alto=[]
    def guarda(s,a,w=None,brilho=None,vento=None):
        for i,q in enumerate(s.S):
            if q[0] is a:return i
        s.S.append((a,w or a.shape[1],brilho,vento));return len(s.S)-1
    def poe(s,p,x,pe=0,vira=0,sombra_=.55,g=0,brilho=None,plano='pes'):
        """Peça em pé: x do meio, pe quanto o pé entra no chão. plano: pes (com quem anda), longe (0.6 da câmera) ou alto (pendurada em y = pe)."""
        a,w,L,v=p if isinstance(p,tuple) else (p,p.shape[1],None,None);i=s.guarda(a,w,brilho or L,v);y=pe if plano=='alto' else pe-a.shape[0];getattr(s,plano if plano!='pes' or not g else 'perto').append([i,int(x-w/2),y,int(vira)])
        if plano=='pes' and not g and sombra_:l=(a[-5:,:w,3]>60).any(0).nonzero()[0];l=l if len(l) else np.arange(w);e=(l.min()+l.max())/2;e=w-1-e if vira else e;s.sombras=getattr(s,'sombras',[])+[(x-w/2+e,pe,(l.max()-l.min())*.56+6,sombra_)]
        return i
    def frente(s,p,x,y,vira=0,k=.42,tom='0a0c14'):
        a,w,L,v=p if isinstance(p,tuple) else (p,p.shape[1],None,None);b=escuro(a[:,:w],k,tom);s.perto.append([s.guarda(b),int(x-w/2),y,int(vira)])
    def anima(s,p,n,x,y,r,fase=0):a,w=p[:2];s.quad.append([s.guarda(a,w),n,int(x),int(y),r,fase])
    def grava(s,horiz,chao,nevoa_longe,nevoa_perto,soltas,par=.285,faixas=()):
        for x,y,r,k in getattr(s,'sombras',[]):
            yy,xx=np.mgrid[0:HC,0:W].astype(float);d=((xx-x-MARGEM)/r)**2+((yy-BARRA-y-1)/max(4,r*.17))**2;m=np.clip(1.25-d,0,1)*k;q=np.floor(m*6+((xx.astype(int)&1)*2+(yy.astype(int)&1))/4)/6;chao[...,:3]*=(1-np.clip(q,0,k))[...,None]
        # folha: prateleiras
        lin=[];x=y=alt=0;R=[]
        for a,w,L,v in s.S:
            h,ww=a.shape[:2]
            if x+ww>2040:y+=alt+3;x=alt=0
            R.append([x,y,w,h,v,L]);x+=ww+3;alt=max(alt,h)
        F=np.zeros((y+alt,max(r[0]+a[0].shape[1] for r,a in zip(R,s.S)),4))
        for r,a in zip(R,s.S):F[r[1]:r[1]+a[0].shape[0],r[0]:r[0]+a[0].shape[1]]=a[0]
        s.im={'horizonte':horiz,'chao':chao,'folha':F}
        f=[['c','horizonte',par,-YH,0,1],nevoa_longe]
        if s.longe:f.append(['p',.62,0,s.longe])
        for n,(a,y) in enumerate(faixas):s.im['faixa%d'%n]=a;f.append(['i','faixa%d'%n,-MARGEM,y])
        f.append(['i','chao',-MARGEM,-BARRA])
        if s.alto:f.append(['p',1,0,s.alto])
        f.append(['p',1,0,s.pes])
        if s.quad:f.append(['q',1,0,s.quad])
        f+=s.extra
        if s.luzes:f.append(['l',s.luzes])
        f.append(nevoa_perto);g=[['p',1,0,s.perto]]+soltas
        s.D={'f':f,'g':g,'a':[],'s':[r[:4]+[r[4],r[5]] for r in R]};return s
    def sai(s):
        def uri(a):
            b=io.BytesIO();Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8),'RGBA').save(b,'WEBP',lossless=True,**(dict(quality=10,method=0) if RAPIDO else dict(quality=100,method=6)));return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
        t=json.dumps(s.D,separators=(',',':'),ensure_ascii=True).encode();w=128;h=-(-len(t)//(3*w));a=np.zeros(h*w*3,np.uint8);a[:len(t)]=list(t);o=np.full((h*w,4),255,np.uint8);o[:,:3]=a.reshape(-1,3);b=io.BytesIO();Image.fromarray(o.reshape(h,w,4),'RGBA').save(b,'PNG',optimize=True)
        for n in s.im:
            if n=='chao' or n=='horizonte':s.im[n]=cores(s.im[n])
        return dict(fundo=s.fundo,baixo=s.baixo,vida=dict(sons=s.sons,vaos=s.vaos),arte={**{n:uri(a) for n,a in s.im.items()},'dados':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()})
def cores(a,n=250):
    """Fecha a imagem em até 250 cores (acima de 256 o webp dobra de peso)."""
    v=Image.fromarray(np.clip(a[...,:3]+.5,0,255).astype(np.uint8),'RGB').quantize(n,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB');o=a.copy();o[...,:3]=np.asarray(v);o[...,3]=np.where(a[...,3]>127,255,0);return o
def franja(arq,k,x0=0):
    """A beira de cima (mato, pedrinha) e o escuro de baixo do chão de uma cena: faixa de 2336."""
    return cena(arq,k)['chao'][:HC].copy()
def poe_piso(ch,piso,y0,y1,seed,serra=5):
    """Troca o miolo do chão `ch` (da linha y0 à y1 da imagem) pelo `piso`, com a beira serrilhada."""
    h=y1-y0;r1=(ruido(1,W,9,seed)[0]*2-1)*serra;r2=(ruido(1,W,9,seed+1)[0]*2-1)*serra;Y=np.arange(HC)[:,None];m=(Y>=y0+r1[None])&(Y<y1+r2[None]);p=np.zeros_like(ch);n=min(piso.shape[0],HC-y0+serra);p[y0-serra:y0-serra+n]=piso[:n];m&=p[...,3]>0;ch[m]=p[m];return ch
def desce(ch,y0=218,y1=262,cor_='0a0a10'):
    """O chão some no escuro embaixo, em degraus pontilhados."""
    Y=np.arange(HC)[:,None];k=np.clip((Y-y0+(ruido(HC,W,7,3)-.5)*16)/(y1-y0),0,1);b=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16;q=np.clip(np.floor(k*9+np.tile(b,(HC//4+1,W//4+1))[:HC,:W])/9,0,1);ch[...,:3]=ch[...,:3]*(1-q[...,None])+cor(cor_)*q[...,None];return ch
def com(p,fn):return (fn(p[0]),)+tuple(p[1:])
def abre(p):return np.asarray(Image.open(p).convert('RGBA')).astype(float)
# ───────────── Fundição do Silêncio: pedra fria e azulada, ferro e fogo laranja. O fundo e o piso são os que vieram com os monstros.
FERRO='07070d 14161f 262a38 3d4356 5a6277 7d8798 a9b2bd dfe4e6'.split()
def mureta(a,seed=3,largura=W):
    """A mureta do fundo dele, solta do que está atrás: três módulos de pilar a pilar, repetidos fora de ordem."""
    M=[]
    for x0,x1,p0,p1 in ((8,170,96,112),(170,359,278,293),(359,551,465,480)):
        q=a[99:135,x0:x1].copy();m=np.zeros(q.shape[:2],bool);m[15:]=True;m[1:,3:30]=True;m[8:,:32]=True;m[12:,p0-x0:p1-x0]=True;q[~m]=0;M.append(q)
    r=np.random.default_rng(seed);o=[];n=0;u=-1
    while n<largura:
        k=int(r.choice([i for i in range(3) if i!=u]));u=k;o.append(M[k]);n+=M[k].shape[1]
    return np.concatenate(o,1)[:,:largura]
def fundo_da_fundicao(P):
    a=abre(P+'/02-Fundicao/art/fundo.png');b=a.copy()
    for x0,x1,de in ((4,44,48),(94,114,120),(166,204,126),(274,298,300),(355,392,316),(461,484,486),(547,588,500),(638,656,612),(680,716,610)):b[96:116,x0:x1]=b[96:116,de:de+x1-x0]          # os pilares da mureta saem do fundo
    return a,b
def carvao(a,lado):
    """Os cochos de brasa dos cantos do fundo dele, para a frente da tela."""
    q=(a[246:300,0:186] if lado==0 else a[238:300,566:750]).copy();return q
def fundicao(P):
    a,b=fundo_da_fundicao(P);piso=[a[134:300,125:560]]
    gelo=lambda x,k=.72:luz(x,FERRO,k,quente=1.,sat=.8)
    ped=lambda x0,x1,v=False:gelo(do_jogo('rx-pedra','rx_pedra4',x0,x1,v));cam=lambda x0,x1,v=False:luz(do_jogo('dg-campanario','dg_campanario3',x0,x1,v),FERRO,.62,quente=.55,sat=.9)
    def chao_(seed,brasa=()):
        ch=luz(franja('rx-pedra','rx_pedra4'),FERRO,.9,sat=.5);ch[...,:3]*=.92;pi=costura(piso,W,seed=seed);ch[:58]=0;ch[58:HC,:,3]=255;p=np.concatenate([pi,np.repeat(pi[-24:][::-1],1,0),pi[-60:-24][::-1]],0);n=min(p.shape[0],HC-58);ch[58:58+n]=p[:n];return desce(ch,214,250,'07080d')
    nev=[['n',.31,-120,131,'#c46a3a',.12,11,236,32,.47,1],['n',1,0,165,'#10131f',.16,16,74,32,.44,0]]
    solto=lambda:[['s','poeira',18,['#8d97a8','#c98a58','#dfe4e6'],-112,123],['s','brasa',20,['#ffce95','#ef8653','#d67a43'],-110,70]]
    engr,wg=peca('dg-campanario','dg_campanario3',7,13,4)[:2];F={i:gelo(peca('rx-pedra','rx_pedra4',i)[0],.55) for i in (10,13)};fogo={i:peca('rx-pedra','rx_pedra4',q,8)[:2] for i,q in ((10,45),(13,49),(0,46),(1,47),(2,48))}
    def forno(t,i,x,vira=0,fase=0):          # a fornalha, com o fogo vivo na boca e a luz no piso
        a=F[i];h,w=a.shape[:2];t.poe(a,x,9,vira);fx,fy=(42,52) if i==10 else (47,54);fw=fogo[i][1];X=x-w/2+(w-fx-fw if vira else fx);t.anima(fogo[i],8,int(X),9-h+fy,9,fase);t.luzes+=[[int(X+fw/2),9-h+fy+12,58,'#ff9a3a',.7],[int(X+fw/2),24,92,'#ff8a3a',.24]];t.sons.append(['fogo',x,190,.35])
    engr=luz(engr,FERRO,.35,sat=.8)
    corr=lambda i:luz(peca('dg-campanario','dg_campanario3',i)[0],FERRO,.45,sat=.7);bigorna=gelo(peca('rx-pedra','rx_pedra4',11)[0],.5);guin=luz(peca('rx-pedra','rx_pedra2',11)[0],FERRO,.35,sat=.95)
    vagao=peca('rx-pedra','rx_pedra2',10)[0].copy();v=vagao;l=luma(v);cinza=((v[...,2]>v[...,0]-22)&(l>58))|((v[...,:3].max(-1)-v[...,:3].min(-1)<.40*v[...,:3].max(-1))&(l>100));cinza=nd.binary_closing(nd.binary_opening(cinza,np.ones((2,2))),np.ones((3,3)));cinza[44:88]=False;v[cinza]=luz(v,'0a0b12 171a24 2a2f3d 424a5b 66708a'.split(),1.)[cinza]          # pedra clara vira minério de ferro
    pilar=peca('dg-campanario','dg_campanario3',17)[0][:,:66].copy();pilar[14:128,57:]=0;pilar[:14,63:]=0;pilar=luz(pilar,FERRO,.75,quente=.5,sat=.7)
    escom=lambda i:luz(peca('rx-pedra','rx_pedra4',i)[0],FERRO,.85,sat=.4)
    # 1. A Fundição: o rosto de pedra, os andaimes e as quedas de metal
    t=Trecho('fundicao1');h=horizonte([do_dono(b,134),ped(560,960),cam(150,560),ped(1500,1700)]);h=np.roll(h,-40,1)
    for x,i in ((-90,2),(250,5),(640,3),(1010,8),(1500,1),(1880,4)):t.poe(escuro(escom(i),.62,'1a1e2c'),x,2,plano='longe')
    forno(t,10,420);t.poe(guin,770,7);t.poe(vagao,1290,12);forno(t,13,1560,1,5);t.poe(escom(9),2010,8);t.poe(pilar,-20,8);t.poe(pilar,1905,8,1)
    for x,i,y in ((610,10,-250),(905,14,-262),(1180,11,-244),(1445,12,-258),(1790,15,-240)):t.poe(corr(i),x,y,plano='alto')
    t.anima((engr,wg,None),13,560,-92,2.2,3);t.anima((engr,wg,None),13,1660,-82,2.2,9)
    t.luzes+=[[1080,6,110,'#ff8a3a',.24]]
    for x,l in ((-60,0),(500,1),(1120,0),(1700,1),(2120,0)):q=carvao(a,l);t.frente(recorta_piso(q,l),x,138,k=.80)
    t.sons+=[['lava',1080,900,.25],['vento',1024,1500,.2]];t.vaos=[176,1072,1744]
    m1=t.grava(h,chao_(11),*nev,solto(),faixas=[(mureta(a,3),-36)])
    # 2. A sala das fornalhas: rodas dentadas atrás de tudo, bigorna no meio
    t=Trecho('fundicao2');h=horizonte([cam(130,620),ped(1240,1700),gelo(do_jogo('rx-pedra','rx_pedra3',1880,2190),.8),cam(420,790),ped(150,560,True)])
    for x,i in ((-60,3),(330,8),(760,1),(1180,5),(1600,2),(1990,4)):t.poe(escuro(escom(i),.62,'1a1e2c'),x,2,plano='longe')
    forno(t,13,250);forno(t,10,540,1,3);t.poe(bigorna,1016,11);bx=1016-63;by=11-119;t.anima(fogo[0],8,bx+34,by-1,9,1);t.anima(fogo[1],8,bx+6,by+60,9,1);t.anima(fogo[2],8,bx+105,by+57,9,1);t.poe(vagao,1420,12,1);forno(t,13,1700,0,6);t.poe(pilar,820,8);t.poe(pilar,1205,8,1);t.poe(guin,2060,7,1);t.poe(pilar,20,8)
    for x,i,y in ((160,12,-250),(420,11,-262),(700,15,-236),(930,9,-250),(1110,10,-250),(1330,14,-244),(1590,13,-262),(1880,11,-240)):t.poe(corr(i),x,y,plano='alto')
    for x,y,q in ((655,-104,0),(704,-70,6),(1290,-96,3),(1880,-78,8)):t.anima((engr,wg,None),13,x,y,2.2,q)
    t.luzes+=[[1016,-78,50,'#ffb45a',.6],[1016,10,120,'#ff8a3a',.26]]
    for x,l in ((120,1),(640,0),(1180,1),(1520,0),(1960,1)):q=carvao(a,l);t.frente(recorta_piso(q,l),x,138,k=.80)
    t.sons+=[['fogo',1016,200,.4],['vento',1024,1500,.2]];t.vaos=[368,1296,1904]
    m2=t.grava(h,chao_(23),*nev,solto(),faixas=[(mureta(a,8),-36)]);return [m1,m2]
def recorta_piso(q,lado):
    """Solta os cochos do piso cinza-azulado em volta: a água entra pela beira e para no contorno escuro."""
    l=luma(q);v=q[...,:3];piso=(v[...,2]>v[...,0]+4)&(l>52);r=nd.label(nd.binary_opening(piso,np.ones((2,2))))[0];fora=np.zeros_like(piso);h,w=piso.shape
    bordas=set(r[0].tolist())|set((r[:,-1] if lado==0 else r[:,0]).tolist());bordas.discard(0);fora=np.isin(r,list(bordas));fora=nd.binary_dilation(fora,iterations=2)&((l>44)|(v[...,2]>v[...,0]+8));o=q.copy();o[fora]=0
    k,n=nd.label(o[...,3]>0);t=nd.sum(o[...,3]>0,k,range(1,n+1));o[~np.isin(k,[i+1 for i in range(n) if t[i]>240])]=0;return o
# ───────────── Cais dos Afogados: noite de lua baixa, sombra violeta e claridade verde; madeira molhada, corrente e lanterna.
MARE='07060f 131127 222545 2f4260 3e6a74 659a90 a6cdb0 eaf4d6'.split()
MADEIRA='0a0912 1c1823 352c37 544648 736159 91796a b19a84 d2bfa3'.split()
def tabuado(seed,largura=W,h=150):
    """O tablado do cais: tábuas compridas, mais largas perto de quem olha, cada uma com o seu tom, veio, nó, prego e junta."""
    r=np.random.default_rng(seed);o=np.zeros((h,largura,4));o[...,3]=255;P=np.array([cor(c) for c in MADEIRA]);y=0;B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
    veio=nd.gaussian_filter(r.random((h,largura)),(.55,15),mode='wrap');veio=(veio-veio.mean())/veio.std();gasto=nd.gaussian_filter(r.random((h,largura)),(9,44),mode='wrap');gasto=(gasto-gasto.mean())/gasto.std();t=np.zeros((h,largura));linhas=[]
    while y<h:
        a=int(round(7.5+6*y/h+r.normal()*.5));linhas.append((y,a));x=-int(r.integers(0,150))
        while x<largura:
            c=int(r.integers(84,216));x0=max(0,x);x1=min(largura,x+c);y1=min(h,y+a);q=np.s_[y:y1,x0:x1]
            if x1-x0>3:
                t[q]=3.55+r.normal()*.42+veio[q]*.42+gasto[q]*.30;t[y,x0:x1]+=.75;t[y1-1,x0:x1]=.55+.35*(veio[y1-1,x0:x1]>.6)          # luz na quina de cima, junta escura embaixo
                if y1-2>y:t[y1-2,x0:x1]-=.55
                t[y:y1,x1-1]=.5;t[y:y1-1,x0]+=.35
                for px in (x0+4,x1-6):
                    for py in (y+2,y1-4):
                        if y<=py<h and 0<=px<largura:t[py,px]=1.1;t[max(0,py-1),px]+=.9          # pregos
                if r.random()<.45 and x1-x0>50:          # nó da madeira
                    nx=int(r.integers(x0+16,x1-16));ny=y+a//2;yy,xx=np.mgrid[y:y1,x0:x1];d=np.hypot((xx-nx)/7.,(yy-ny)/2.6);t[q]-=np.where(d<1,.9*(1-d),0);t[q]+=np.where((d>1)&(d<1.7),.25,0)
                if r.random()<.30:          # lasca na ponta
                    e=int(r.integers(5,14));t[y+a//2:y1,x1-e:x1]=.7
            x+=c
        y+=a
    k=np.clip(np.floor(t+B[np.arange(h)[:,None]%4,np.arange(largura)[None]%4]*.62),0,len(P)-1).astype(int);o[...,:3]=P[k];return o,linhas
def relevo(a,k=1.7,s=7):
    """Puxa o contraste miúdo: a junta e o veio da tábua aparecem sem clarear o piso."""
    v=a[...,:3];m=nd.gaussian_filter(v,(s,s,0),mode='nearest');o=a.copy();o[...,:3]=np.clip(m+(v-m)*k,0,255);return o
def buracos(ch,seed,n,linhas):
    """Tábua que falta: a água escura aparece embaixo, com a sombra da beira de cima e um fio de luz na de baixo."""
    r=np.random.default_rng(seed);ag=luz(cena('rx-mar','rx_mar2')['chao'],MARE,.75,sat=.8);feitos=[]
    for _ in range(400):
        if len(feitos)>=n:break
        w=int(r.integers(40,110));y,h=linhas[int(r.integers(0,len(linhas)))];h-=1;x=int(r.integers(30,W-w-30))
        if any(abs(x-a)<(w+c)*.62+30 and abs(y-b)<30 for a,b,c in feitos):continue
        feitos.append((x,y,w));m=np.zeros((h,w),bool);a=b=0
        for l in range(h):          # ponta partida em lascas, cada uma de 1 a 3 linhas
            if l%int(r.integers(1,4))==0:a=int(r.integers(0,15));b=int(r.integers(0,15))
            m[l,a:w-b]=True
        p=ag[118:118+h,x:x+w].copy();p[...,:3]=p[...,:3]*.95+4;p[:3,:,:3]*=.40;p[3:5,:,:3]*=.72;ch[y:y+h,x:x+w][m]=p[m];q=ch[y+h-1,x:x+w];q[m[h-1],:3]=q[m[h-1],:3]*.4+cor('a6cdb0')*.45
    return feitos
def cais(P):
    noite=lambda a,k=.74:luz(a,MARE,k,quente=.8,sat=.75);noitef=lambda a,k=.66:luz(a,MARE,k,quente=.35,sat=.8);E1=lambda i:com(peca('dg-enseada','dg_enseada1',i),noitef);M1=lambda i:com(peca('rx-mar','rx_mar1',i),lambda a:luz(a,MARE,.5,quente=1.,sat=.8));M2=lambda i:com(peca('rx-mar','rx_mar2',i),lambda a:luz(a,MARE,.5,quente=1.,sat=.8));M3=lambda i:com(peca('rx-mar','rx_mar3',i),lambda a:luz(a,MARE,.5,quente=1.,sat=.8))
    ens=lambda x0,x1,v=False,k=1,q=.34:luz(do_jogo('dg-enseada','dg_enseada%d'%k,x0,x1,v),MARE,.90,quente=0,sat=.5);mar=lambda x0,x1,v=False:luz(do_jogo('rx-mar','rx_mar2',x0,x1,v),MARE,.86,quente=.6,sat=.6)
    corr=lambda i:luz(peca('dg-campanario','dg_campanario3',i)[0],MARE,.5,sat=.6);anc=com(peca('dg-enseada','dg_enseada4',11),noitef);guin=luz(peca('rx-pedra','rx_pedra2',11)[0],MARE,.62,sat=.7)
    def chao_(seed,madeira=1.,furos=16):
        ch=luz(franja('dg-enseada','dg_enseada1'),MARE,.72,sat=.7);pi,li=tabuado(seed);pi[...,:3]*=.84+.34*nd.gaussian_filter(ruido(pi.shape[0],W,130,seed),3)[...,None];poe_piso(ch,pi,76,212,seed);f=buracos(ch,seed+4,furos,[(71+a,h) for a,h in li if 12<a<118]);return ch,f
    brilho=com(peca('dg-enseada','dg_enseada1',44,12),lambda a:luz(a,MARE,.5,sat=.7))
    nev=[['n',.32,-124,130,'#7fb8a4',.16,14,233,32,.46,1],['n',1,0,165,'#2a2750',.20,15,52,32,.40,0]]
    solto=lambda:[['n',1,60,120,'#8fb8b0',.07,-12,91,48,.46,0],['s','poeira',26,['#a6cdb0','#8a7fc0','#eaf4d6'],-108,122],['s','vagalume',6,[['#6fd0b0','#d8ffe0'],['#8a7fd8','#e6e0ff']],-65,41]]
    def agua(t,f,seed):          # brilho da água nas tábuas que faltam e na beira
        r=np.random.default_rng(seed)
        for x,y,w in f[::2]:t.anima(brilho,12,x-MARGEM+w//2-21,y-BARRA-24,6,int(r.integers(0,12)))
        for x in range(60,2048,230):t.anima(brilho,12,x+int(r.integers(-60,60)),-22,6,int(r.integers(0,12)))
    # 1. O cais: o tablado, o guindaste, a proa encalhada e as lanternas
    t=Trecho('cais1','#131127','#07060f');h=horizonte([ens(0,600),mar(1120,1500),ens(770,1290),ens(0,190,True)])
    for x,i in ((-70,4),(200,0),(560,1),(860,4),(1180,0),(1540,1),(1880,4)):t.poe(com(E1(i),lambda a:escuro(a,.72,'222545',.3)),x,2,plano='longe')
    ch,f=chao_(31);t.poe(M1(9),96,8);t.poe(E1(13),250,7);t.poe(anc,470,10);t.poe(guin,760,7);t.poe(M1(9),930,8);t.poe(M1(11),1190,12);t.poe(E1(9),1390,7);t.poe(E1(16),1590,12);t.poe(M1(9),1800,8,1);t.poe(E1(11),2010,6);t.poe(E1(15),620,5)
    for x,i,y in ((330,11,-262),(560,9,-250),(1040,10,-250),(1480,12,-240),(1930,15,-262)):t.poe(corr(i),x,y,plano='alto')
    agua(t,f,3)
    for x,i,y in ((-80,'e11',150),(210,'e9',156),(560,'e15',154),(900,'e13',158),(1260,'e11',152),(1660,'e9',156),(2060,'e15',152)):t.frente(E1(int(i[1:])),x,y,k=.40,tom='07060f')
    t.sons=[['rio',1024,1500,.4],['barco',1190,420,.35],['barco',1590,420,.3],['vento',1024,1500,.3]];t.vaos=[304,1040,1904]
    m1=t.grava(h,ch,*nev,solto(),par=.265)
    # 2. O estaleiro: os cascos, a figura de proa e os mastros quebrados
    t=Trecho('cais2','#131127','#07060f');h=horizonte([mar(0,520),ens(170,560,True),mar(1100,1360,True),ens(380,760,k=2),ens(0,330)])
    for x,i in ((-60,1),(240,4),(640,0),(980,4),(1300,1),(1620,0),(1960,4)):t.poe(com(E1(i),lambda a:escuro(a,.72,'222545',.3)),x,2,plano='longe')
    ch,f=chao_(47,furos=24);t.poe(E1(16),150,12,1);t.poe(M2(10),420,9);t.poe(E1(9),580,7,1);t.poe(M1(9),760,8);t.poe(M2(11),1010,11);t.poe(M2(9),1190,8);t.poe(E1(12),1390,11);t.poe(M1(9),1580,8,1);t.poe(M2(13),1760,8,1);t.poe(E1(17),1890,7);t.poe(E1(11),2040,6)
    for x,i,y in ((280,12,-240),(690,15,-262),(880,10,-250),(1290,11,-262),(1500,14,-244),(1990,9,-250)):t.poe(corr(i),x,y,plano='alto')
    agua(t,f,8)
    for x,i,y in ((40,15,152),(400,9,156),(780,11,152),(1100,13,158),(1480,15,150),(1800,9,156),(2120,11,152)):t.frente(E1(i),x,y,k=.40,tom='07060f')
    t.sons=[['rio',1024,1500,.4],['barco',150,420,.3],['barco',1010,420,.35],['vento',1024,1500,.3]];t.vaos=[304,880,1680]
    m2=t.grava(h,ch,*nev,solto(),par=.265);return [m1,m2]
# ───────────── Pomar de Dentes: o jardim em ruína do fundo dele, tomado por árvore de pera e flor que morde.
SEIVA='0a0d08 1a2012 333420 57502e 85723f b59a58 dcc98c f8f2cf'.split();TARDE='0a0c10 1b2420 33452c 5a6c34 90924a c8b066 ecd898 fff8dc'.split()
def desenha(m,cores_):          # figura miúda escrita à mão: uma letra por ponto
    c={k:cor(v) for k,v in cores_.items()};o=np.zeros((len(m),max(map(len,m)),4))
    for y,l in enumerate(m):
        for x,q in enumerate(l):
            if q in c:o[y,x,:3]=c[q];o[y,x,3]=255
    return o
PERA=desenha(["....k.....","....kk....","...khk....","...kgmk...","..kghmk...","..kgmmdk..",".kghmmmdk.",".kgmmmmdk.","kghmmmmmdk","kgkwkwkwdk","kmwkwkwkdk","kmmmmmmddk",".kmmmmddk.","..kkkkkk.."],dict(k='1d1a10',h='f2f0a0',g='c8cf58',m='9aa83a',d='647426',w='f4ecd4'))
def presas(seed,n=4,alto=(11,23)):
    """Presas curvas que saem da terra, uma atrás da outra, com contorno e quatro tons."""
    r=np.random.default_rng(seed);W_=n*9+18;H_=alto[1]+5;o=np.zeros((H_,W_,4));T=[cor(c) for c in ('6e5c44','a8946c','d8c796','f6edcf')]
    for q in r.permutation(n):
        h=int(r.integers(*alto));x0=9+q*9+int(r.integers(-1,2));inc=(q-(n-1)/2)*.9+r.normal()*1.2;m=np.zeros((H_,W_),bool);t=np.zeros((H_,W_))
        for y in range(h):
            z=y/h;c=x0+inc*z*z*4;w=3.9*(1-z)**.75+.5;xs=np.arange(int(np.ceil(c-w)),int(np.floor(c+w))+1);xs=xs[(xs>0)&(xs<W_-1)];m[H_-2-y,xs]=True;t[H_-2-y,xs]=(xs-c)/max(w,1)-.35+.5*(1-z)*(y<4)
        b=nd.binary_dilation(m)&~m;o[b]=[34,24,20,255];k=np.digitize(-t,[-.55,-.05,.45]);
        for g in range(4):o[m&(k==g)]=[*T[g],255]
    return o
def pomar(P):
    a=abre(P+'/03-Pomar/art/fundo.png');piso=[a[132:300,130:545]];velha=lambda a,k=.62:luz(a,SEIVA,k,quente=.3,sat=.85,verde=.6);tarde=lambda a,k=.5:luz(a,TARDE,k,quente=.35,sat=.85,verde=.45)
    G1=lambda i,k='rx_gosma1':com(peca('rx-gosma',k,i),lambda a:luz(a,SEIVA,.55,quente=.3,sat=.8,verde=.7));D2=lambda i:com(peca('dino','dino2',i),lambda a:luz(a,TARDE,.28,quente=.8,sat=.95,verde=.6));gos=lambda x0,x1,v=False:luz(do_jogo('rx-gosma','rx_gosma1',x0,x1,v),'0d0b08 241b10 47331f 73522f a0733f c49a5a e2c78a fbf0cc'.split(),.74,quente=.2,sat=.8,verde=.85)
    def flor(i):          # a flor que morde: pétala clara, garganta escura
        p=peca('rx-gosma','rx_gosma2',i);return (luz(p[0],'120a10 33121e 63213a 9a3a4c cf6a58 eda276 f8d8a8 fff4dc'.split(),.62,sat=.9,verde=.8),p[1],[p[2][0],p[2][1],p[2][2],'#ffb07a'],p[3])
    def arvore(t,i,x,vira=0,seed=1):          # a árvore com as peras penduradas nos cipós
        p=D2(i);b=p[0].copy();h,w=b.shape[:2];r=np.random.default_rng(seed);n=0
        for _ in range(80):
            if n>=(6 if i==10 else 4):break
            X=int(r.integers(12,w-22));col=np.nonzero(b[:int(h*.62),X+4,3]>127)[0]
            if not len(col):continue
            Y=int(col.max())-int(r.integers(2,9))
            if Y<h*.22 or Y+14>h*.72 or (b[Y+6:Y+13,X:X+10,3]>127).mean()>.45:continue
            q=PERA if n%2 else PERA[:,::-1];m=q[...,3]>0;b[Y:Y+14,X:X+10][m]=q[m];n+=1
        t.poe((b,)+p[1:],x,10,vira)
    def dentes(t,xs,pe=6):
        for k,x in enumerate(xs):t.poe(presas(x,3+k%3),x,pe+k%3,k%2,.35)
    # 1. O jardim em ruína
    def chao1(seed):
        ch=luz(franja('rx-gosma','rx_gosma2'),SEIVA,.55,sat=.8,verde=.6);pi=costura(piso,W,seed=seed);pi=np.concatenate([pi,pi[-40:][::-1]],0);poe_piso(ch,pi,72,280,seed,6);return desce(ch,212,252,'0a0c08')
    nev=[['n',.31,-120,131,'#c8b868',.13,11,312,32,.47,1],['n',1,0,165,'#1a2414',.15,16,210,32,.44,0]]
    solto=lambda:[['s','poeira',26,['#e8dc90','#b8c860','#f8f2cf'],-112,123],['s','vagalume',8,[['#a8b83a','#eaf08a'],['#c86a4a','#ffd8a0']],-65,60]]
    t=Trecho('pomar1','#1a2012','#0a0d08');h=horizonte([do_dono(a,130),gos(470,930),gos(1080,1300,True)])
    for x,i in ((-60,1),(210,0),(520,3),(840,1),(1160,0),(1500,3),(1850,1)):t.poe(com(G1(i),lambda q:escuro(q,.75,'33412a',.25)),x,2,plano='longe')
    arvore(t,10,330,0,3);t.poe(flor(9),560,7);t.poe(G1(15),700,8);t.poe(D2(12),850,7);arvore(t,13,1160,1,5);t.poe(flor(12),1330,8,1);t.poe(G1(13,'rx_gosma4'),1500,9);arvore(t,10,1760,1,9);t.poe(flor(9),1960,7);t.poe(D2(14),60,6);t.poe(G1(16),2090,6)
    dentes(t,(190,450,960,1410,1640,1880))
    for x,i,k,y in ((-90,34,0,150),(230,27,1,154),(560,40,0,150),(930,30,1,156),(1290,34,0,150),(1620,27,1,154),(2050,40,0,150)):t.frente(G1(i),x,y,k,.95,'0a0d08')
    t.sons=[['queda',420,520,.35],['vento',1024,1500,.3]];t.vaos=[176,1040,1648]
    m1=t.grava(h,chao1(13),*nev,solto())
    # 2. O pomar velho, a céu aberto
    amb=lambda x0,x1,v=False:luz(do_jogo('rx-ambar','rx_ambar2',x0,x1,v),TARDE,.72,quente=0,sat=.6,verde=.3);din=lambda x0,x1,v=False:luz(do_jogo('dino','dino2',x0,x1,v),TARDE,.66,quente=.2,sat=.7,verde=.3)
    def chao2(seed):
        c=cena('dino','dino2')['chao'];ch=luz(franja('dino','dino2'),TARDE,.35,sat=.8,verde=.5);pi=costura([c[72:222]],W,passo=(260,420),seed=seed);pi=luz(pi,'0c0a0c 221a18 3d3022 5c4a2e 7e6a3e a08c56 c4b27c e6dcae'.split(),.55,sat=.75,verde=.75);poe_piso(ch,pi,74,214,seed,6);return ch
    t=Trecho('pomar2','#1b2420','#0a0c10');h=horizonte([amb(520,1010),din(0,420),amb(780,1120,True),din(860,1240)])
    for x,i in ((-60,0),(250,3),(560,6),(900,0),(1240,3),(1560,6),(1900,0)):t.poe(com(D2(i),lambda q:escuro(q,.8,'33452c',.2)),x,2,plano='longe')
    arvore(t,13,150,0,21);t.poe(flor(12),330,8);arvore(t,10,560,1,22);t.poe(D2(9),760,7);t.poe(flor(9),900,7,1);arvore(t,10,1140,0,23);t.poe(D2(12),1330,7,1);arvore(t,13,1500,1,24);t.poe(flor(12),1650,8);arvore(t,10,1880,0,25);t.poe(D2(14),2050,6);t.poe(flor(9),2130,7)
    dentes(t,(250,440,670,1010,1410,1750,1985))
    for x,i,k,y in ((-70,27,0,148),(260,24,1,156),(610,31,0,150),(960,29,1,152),(1330,34,0,152),(1700,27,1,148),(2070,31,0,150)):t.frente(D2(i),x,y,k,.95,'0a0c10')
    t.sons=[['vento',1024,1500,.4]];t.vaos=[272,976,1712];nev=[['n',.31,-120,131,'#d8c878',.16,11,187,32,.47,1],['n',1,0,165,'#1a1e14',.14,16,15,32,.44,0]]
    m2=t.grava(h,chao2(17),*nev,solto());return [m1,m2]
MAPAS={'cais':cais,'fundicao':fundicao,'pomar':pomar}
if __name__=='__main__':
    P=sys.argv[1]
    for m in sys.argv[2:] or list(MAPAS):
        L=MAPAS[m](P);t='// Cenário da hunt '+m+', montado com a pintura do dono. Gerado por arte/lateral/hunts_novas.py. Não editar à mão.\nconst LATERAL_'+m.upper()+'='+json.dumps(dict(arte={},cenas={c.k:c.sai() for c in L}),separators=(',',':'))+';\n';open(f'{WEB}/lateral-arte-{m}.js','w',encoding='utf8').write(t);print(m,len(t)//1024,'KB')
