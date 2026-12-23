# Cenas vivas da visão lateral: separa do fundo o que se mexe (planta, copa, cipó, lanterna, água, queda, ilha) e grava os
# dados que lateral-vida.js desenha. Um Palco é uma lista de desenhos em ordem: `f` (atrás de quem anda) e `g` (na frente).
# As peças que se mexem vão juntas numa folha só; a água vai em dois mapas (_agua e _refl); os números, em _dados.
import base64,io,json,hashlib,sys
from cena import *
BARRA=34 # linhas de chão acima do horizonte, para a margem do rio
HP=pal('653637 864639 a9603b c38349 dfa35e f2c575') # seixos da margem do lago de Sylvaren
def lerp(pts,x):
    """curva suave por pontos (x,y)"""
    X=[p[0] for p in pts];Y=[p[1] for p in pts];i=np.clip(np.searchsorted(X,x)-1,0,len(X)-2);a=np.array(X)[i];b=np.array(X)[i+1];u=np.clip((x-a)/np.maximum(1,b-a),0,1);u=u*u*(3-2*u);return np.array(Y)[i]*(1-u)+np.array(Y)[i+1]*u
def maior(a,junto=2,minimo=0):
    """tira pedaços soltos da peça: fica o maior e o que encosta nele"""
    m=a[...,3]>127;l,n=nd.label(nd.binary_dilation(m,iterations=junto))
    if n<2:return a
    t=nd.sum(m,l,range(1,n+1));o=a.copy();k=int(np.argmax(t))+1;fora=np.isin(l,[i+1 for i in range(n) if i+1!=k and t[i]<max(minimo,t[k-1]*.2)]);o[fora]=0;return recorta(o)
def desquadra(a,seed,pe=.30,q=9):
    """copa que a folha original corta reto nos lados e no alto: a beira passa a acabar em pontas"""
    h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);n=(fbm(w,h,11,9,seed,3,g=.65)-.5)*2;d=np.minimum(np.minimum(xx,w-1-xx),yy*1.0);canto=np.hypot(np.maximum(0,.34-np.minimum(xx,w-1-xx)/w)*w,np.maximum(0,.34-yy/h)*h)
    m=(d+n*q>q*.55)&(canto+n*6<w*.30)|(yy>h*(1-pe));o=a.copy();o[~m]=0;return maior(o,1)
def junta(*L):
    """empilha peças do mesmo tamanho"""
    o=L[0].copy()
    for a in L[1:]:cola(o,a,0,0)
    return o
# ---------- palco ----------
class Grupo:
    """peças que se mexem numa camada: f = fração da câmera, rep = largura em que a camada se repete"""
    def __init__(s,p,f,rep,frente,alto=0):s.p=p;s.f=f;s.o=p.op(*(['p',f,rep,[]]+([1] if alto else [])),frente=frente)
    def poe(s,img,x,dy=0,perfil=None,vira=0,luz=None):
        """x = meio do pé, em px do mapa; dy = linha do pé em relação ao horizonte"""
        h,w=img.shape[:2];s.o[3].append([s.p.peca(img,perfil,luz),int(round(x))-w//2,int(dy)-h]+([1] if vira else []));return s
    def pendura(s,img,x,y,perfil=None,vira=0,luz=None):
        """x = meio do gancho; y = linha do gancho"""
        h,w=img.shape[:2];s.o[3].append([s.p.peca(img,perfil,luz),int(round(x))-w//2,int(y)]+([1] if vira else []));return s
class Palco:
    def __init__(s,chave,fundo,baixo):
        s.chave=chave;s.fundo=fundo;s.baixo=baixo;s.f=[];s.g=[];s.im={};s.pecas=[];s._id={};s.mapas=[];s.sons=[];s.plano=vazio(LARG,HOR+28);s.terra=None;s.fila=[];s.frente=[];s.vida={}
    @property
    def chao(s):return None if s.terra is None else s.terra[BARRA:] # do horizonte para baixo; as BARRA linhas de cima são a nossa margem
    def op(s,*o,frente=False):o=list(o);(s.g if frente else s.f).append(o);return o
    def peca(s,img,perfil=None,luz=None):
        img=np.ascontiguousarray(img);k=(hashlib.md5(img.tobytes()).hexdigest(),img.shape,json.dumps([perfil,luz]))
        if k not in s._id:s._id[k]=len(s.pecas);s.pecas.append([img,list(perfil) if perfil is not None else None,luz])
        return s._id[k]
    # -- desenhos --
    def camada(s,nome,img,f,y=None,deriva=0,alfa=1,resp=0,vai=0,frente=False):
        s.im[nome]=img;return s.op('c',nome,f,-img.shape[0] if y is None else y,deriva,alfa,resp,vai,frente=frente)
    def fixo(s,nome,img,x=0,y=None,frente=False):
        """imagem parada da faixa (fração 1); x em px do mapa"""
        s.im[nome]=img;return s.op('i',nome,x,-img.shape[0] if y is None else y,frente=frente)
    def grupo(s,f=1,rep=0,frente=False,alto=0):return Grupo(s,f,rep,frente,alto) # alto: y conta do alto da tela
    def faixa(s,nome,img,f,y,perfil,seg=32,deriva=0,x=0,frente=False):
        """faixa comprida que balança: copa, moita, capim. Para f=1, x é o começo em px do mapa"""
        s.im[nome]=img;return s.op('f',nome,f,y,list(perfil),seg,deriva,x,frente=frente)
    def quadros(s,L,f=1,rep=0,frente=False):
        """L=[(folha com n quadros lado a lado, n, x do meio, y do pé, quadros/s, atraso)]"""
        o=s.op('q',f,rep,[],frente=frente)
        for a,n,x,y,r,*z in L:w=a.shape[1]//n;o[3].append([s.peca_q(a,n),n,int(x)-w//2,int(y)-a.shape[0],r]+z)
        return o
    def peca_q(s,a,n):
        i=s.peca(a);s.pecas[i].append(n) if len(s.pecas[i])<4 else None;return i
    def nevoa(s,f,y,h,cor,alfa,vel,semente,frente=False):return s.op('n',f,y,h,'#'+cor,alfa,vel,semente,frente=frente)
    def manchas(s,y,h,cor,alfa,vel,semente,malha=32,corte=.52,soma=1,frente=False):
        """luz que atravessa a copa (soma=1) ou sombra de nuvem (soma=0) passeando no chão"""
        return s.op('n',1,y,h,'#'+cor,alfa,vel,semente,malha,corte,soma,frente=frente)
    def solta(s,tipo,n,cores,y0,y1,frente=True):return s.op('s',tipo,n,[['#'+q for q in c] if isinstance(c,(list,tuple)) else '#'+c for c in cores],y0,y1,frente=frente)
    def alma(s,L,frente=False):
        """L=[(folha, n, x, y, dx, dy, período, cor, raio)]"""
        return s.op('z',[[s.peca_q(a,n),n,*r] for a,n,*r in L],frente=frente)
    def poe(s,img,x,dy=3,sombra_=True,k=.6):s.fila.append((dy,len(s.fila),img,x+MARGEM,sombra_,k))
    def fecha(s,mato=None):
        for dy,_,img,x,so,k in sorted(s.fila,key=lambda q:q[:2]):
            base(s.plano,img,x,HOR+dy)
            if so and s.chao is not None:s.sombra(img,x-MARGEM,dy,k)
        s.fila=[]
        if mato is not None:cola(s.plano,mato,0,HOR+8-mato.shape[0])
    def sombra(s,img,x,dy,k=.6):
        """sombra de contato no chão para peça que fica fora do plano"""
        l=(img[-4:,:,3]>0).any(0).nonzero()[0];x+=MARGEM;c=x-img.shape[1]//2+(l.min()+l.max())/2;larg=min(74,max(8,(l.max()-l.min())*.58+4));sombra(s.chao[-CHAO:],c+3,dy+1,larg,min(8,max(3,larg*.16)),k)
    # -- gravação --
    def folha(s):
        """empacota as peças em prateleiras"""
        W=1024;x=y=h=0;pos=[None]*len(s.pecas)
        for i in sorted(range(len(s.pecas)),key=lambda i:-s.pecas[i][0].shape[0]):
            a=s.pecas[i][0];ph,pw=a.shape[:2];assert pw<=2048,(s.chave,i,pw);W=max(W,pw)
            if x+pw>W:x=0;y+=h+1;h=0
            pos[i]=(x,y);x+=pw+1;h=max(h,ph)
        o=vazio(W,y+h)
        for (x,y),p in zip(pos,s.pecas):cola(o,p[0],x,y)
        L=[]
        for (x,y),(a,p,l,*n) in zip(pos,s.pecas):
            e=[x,y,a.shape[1]//(n[0] if n else 1),a.shape[0]]
            if p or l:e.append(p or 0)
            if l:e.append(l)
            L.append(e)
        return o,L
    def exporta(s):
        for (i,x,y) in s.frente:s.g.insert(0,['p',1,0,[[s.peca(i),x,y]]])
        d={'f':s.f,'g':s.g};im=dict(s.im)
        if s.pecas:im['folha'],d['s']=s.folha()
        if s.mapas:
            W=max(m['agua'].shape[1] for m in s.mapas);H=sum(m['agua'].shape[0] for m in s.mapas);A=vazio(W,H);R=vazio(W,H);y=0;d['a']=[]
            for m in s.mapas:
                h,w=m['agua'].shape[:2];A[y:y+h,:w]=m['agua'];R[y:y+h,:w]=m['refl'];d['a'].append([m['x'],m['y'],w,h,0,y,m['est']]);y+=h
            im['agua']=A;im['refl']=R
        im['dados']=texto_img(json.dumps(d,separators=(',',':')));return im
def texto_img(t):
    """texto dentro de uma imagem: os números da cena baixam com a arte, não com o código inicial"""
    b=t.encode('latin-1');w=128;n=len(b);h=(n+w*3-1)//(w*3);a=np.zeros(h*w*3,np.uint8);a[:n]=np.frombuffer(b,np.uint8);o=np.full((h,w,4),255,np.uint8);o[...,:3]=a.reshape(h,w,3);return o
def grava_mapa(mapa,palcos,nota):
    """troca no arquivo do jogo só as cenas dadas; o resto do arquivo fica como está"""
    N='LATERAL_'+mapa.upper();arq=WEB+'/lateral-arte-'+mapa+'.js';arte={};cenas={}
    try:
        t=open(arq,encoding='utf8').read();v=json.loads(t[t.index('{'):t.rindex('}')+1]);arte,cenas=v['arte'],v['cenas']
    except Exception:pass
    for p in palcos:
        arte={k:v for k,v in arte.items() if not k.startswith(p.chave+'_')};im=p.exporta();nomes=[]
        for n,a in im.items():
            if n[0]=='*':arte[mapa+'_'+n[1:]]=uri(a)
            else:arte[p.chave+'_'+n]=uri(a)
            nomes.append(n)
        cenas[p.chave]=dict(fundo='#'+p.fundo,baixo='#'+p.baixo,arte=nomes,vida=dict(sons=p.sons))
    usados={(mapa+'_'+n[1:] if n[0]=='*' else k+'_'+n) for k,c in cenas.items() if 'arte' in c for n in c['arte']}
    if all('arte' in c for c in cenas.values()):arte={k:v for k,v in arte.items() if k in usados}
    open(arq,'w',encoding='utf8').write('// '+nota+'\n// Gerado por arte/lateral/'+mapa+'.py. Não editar à mão.\nconst '+N+'='+json.dumps(dict(arte=arte,cenas=dict(sorted(cenas.items()))),separators=(',',':'))+';\n')
    print(arq,sum(len(v) for v in arte.values())//1024,'KB',{k:len(v)//1024 for k,v in arte.items()})
def roda_vivo(mapa,cenas,nota):
    """python3 <mapa>.py [cena...]: redesenha as cenas dadas (ou todas) e grava no arquivo do jogo"""
    q=sys.argv[1:];grava_mapa(mapa,[f() for f in cenas if not q or f.__name__ in q],nota)
# ---------- perfis de balanço: [y preso, y solto, desvio, poses de cada lado, tufo] ----------
def raiz(img,desvio=2.0,poses=3,tufo=9,preso=.92,solto=0):
    """planta de raiz presa: a ponta vai, o pé fica. preso e solto em fração da altura"""
    h=img.shape[0];return [int(h*preso),int(h*solto),desvio,poses,tufo]
def penduro(img,desvio=2.0,poses=3,tufo=0,preso=0,solto=1.0):
    h=img.shape[0];return [int(h*preso),max(int(h*preso)+1,int(h*solto)),desvio,poses,tufo]
def apara(tira_,ini,fim,seed=3):
    """deixa a tira só entre as colunas ini e fim, com a ponta rala"""
    r=np.random.RandomState(seed);x=np.arange(tira_.shape[1]);k=np.minimum(x-ini,fim-x)/26.;o=tira_.copy();o[:,r.rand(len(x))>k]=0;return o
# ---------- rio ----------
def seixos(o,xs,ys,seed,p=HP,tam=(3,6),falha=.12):
    """fileira de pedrinhas redondas ao longo de uma linha, como a margem do lago de Sylvaren"""
    r=random.Random(seed);x=0;H,W=o.shape[:2]
    while x<len(xs):
        w=r.randrange(*tam)+1;h=max(2,int(w*.62+r.random()));X=xs[x];Y=ys[x]+r.randrange(-1,2)
        if r.random()>falha:
            for j in range(h):
                l=w/2*(1-abs((j+.5)/h*2-1)**2.4)**.5
                for i in range(int(round(-l)),int(round(l))+1):
                    a=int(X+i);b=int(Y-h//2+j)
                    if 0<=a<W and 0<=b<H:
                        t=.72-.5*(j/h)-.12*(i/max(1,l))+(r.random()-.5)*.15;k=0 if j==h-1 or abs(i)>=l-.2 and j>h*.4 else int(max(1,min(len(p)-1,t*len(p))));o[b,a,:3]=p[k];o[b,a,3]=255
        x+=max(2,int(w*(.8+r.random()*.35)))
def beira_longe(W,yt,seed,p_terra,p_mato,p_seixo=HP,alt=(6,13),campo=12,fios=1.0,pedra=False,raizes=None,pontas=46):
    """barranco do outro lado do rio: campo de mato no alto, parede de terra ou pedra, seixos na linha d'água.
       Devolve a imagem (com a linha y=0 do vetor em `y0`)"""
    y0=int(min(yt)-alt[1]-campo-26);H=int(max(yt)-y0+4);o=vazio(W,H);xx=np.arange(W);yy=np.arange(H)[:,None]+y0
    e=np.clip(np.minimum(xx,W-1-xx)/pontas,0,1);e=e*e*(3-2*e) # nas pontas o barranco baixa até a água
    a=(alt[0]+(alt[1]-alt[0])*linha(W,70,seed,3)+2*(linha(W,9,seed+1,2)-.5))*e;cima=yt-a;fim=cima-campo*(.55+.9*linha(W,120,seed+2,3))*e-1
    m=(yy>=cima)&(yy<yt+1);par=(rocha(m,seed+3,p_terra,9,.7,contorno=False,volume=0,desce=.6) if pedra else escarpa(m,seed+3,p_terra,2,5,.55,False));o[m]=par[m]
    g=(yy>=fim)&(yy<cima);k=relva(W,H,p_mato,seed+4,.9);o[g,:3]=p_mato[np.clip(k,0,len(p_mato)-1)][g];o[g,3]=255
    s=(yy>=yt-2)&(yy<yt+1);o[s&m,:3]=(o[s&m,:3]*.6).astype(np.uint8)
    r=random.Random(seed+5) # capim que cai por cima do barranco e sobe na beira de trás
    for x in range(W):
        if r.random()<.75*fios:
            t=int(cima[x]-y0);l=1+int(r.random()**1.6*5);c=r.randrange(2,len(p_mato)-1)
            for j in range(l):
                if 0<=t+j<H:o[t+j,x,:3]=p_mato[max(0,c-j//2)];o[t+j,x,3]=255
        if r.random()<.55*fios:
            t=int(fim[x]-y0);l=2+int(r.random()**2*9*(.3+.7*e[x]));c=r.randrange(1,max(2,len(p_mato)-3))
            for j in range(l):
                X=x+(1 if j>l*.6 and r.random()<.7 else 0)
                if 0<=t-j<H and X<W:o[t-j,X,:3]=p_mato[min(len(p_mato)-1,c+j//3)];o[t-j,X,3]=255
    if raizes is not None: # raízes finas que descem pela parede até a água
        for _ in range(int(W/46)):
            x=r.randrange(4,W-4);y=cima[x]-y0
            for j in range(int(a[x])+r.randrange(0,3)):
                x=max(1,min(W-2,x+r.choice((-1,0,0,1))));b=int(y+j)
                if 0<=b<H:o[b,x,:3]=raizes[r.randrange(2,4)];o[b,x,3]=255;o[b,x+1,:3]=raizes[1];o[b,x+1,3]=255
    if p_seixo is not None:seixos(o,xx,(yt-1-y0),seed+6,p_seixo,(2,6),.22)
    return o,y0
class Rio:
    """corpo d'água da faixa. topo e baixo: pontos (x,y) da linha do outro lado e da nossa, em px do mapa e do horizonte"""
    def __init__(s,topo,baixo,seed,tortos=(3.2,2.4),pontas=True):
        s.xa=int(topo[0][0]);s.xb=int(topo[-1][0]);s.W=s.xb-s.xa;x=np.arange(s.W)+s.xa;s.seed=seed
        s.yt=lerp(topo,x)+(linha(s.W,64,seed,4,g=.6)-.5)*2*tortos[0];s.yb=lerp(baixo,x)+(linha(s.W,48,seed+1,4,g=.6)-.5)*2*tortos[1]
        s.y0=int(np.floor(s.yt.min()))-1;s.h=int(np.ceil(s.yb.max()))-s.y0+2;yy=np.arange(s.h)[:,None]+s.y0;s.m=(yy>=s.yt)&(yy<=s.yb);s.pedras=[];s.jatos=[];s.sombras=[];s.calmo=[];s.luzes=[];s.forca=1
    def pedra(s,x,y,rx,ry=None):s.pedras.append((x,y,rx,ry or max(1.5,rx*.42)));return s
    def queda(s,x,larg,y,f=1.0):s.jatos.append((x,larg,y,f));return s
    def mapa(s,atras,x,est,tons=9,fundo=1.2,raso=4.0,rasura=6.0,longe=1.4,mistura='0d3a5a',m_f=.34,escala=1.15,tinge=.10,ceu_=None,beira_forte=1.0,agita=1.0):
        """atras: o que está em pé atrás (HOR+28 linhas, faixa inteira); ceu_: paleta do céu no reflexo, do longe ao perto"""
        W,h=s.W,s.h;yy,xx=np.mgrid[0:h,0:W].astype(float);m=s.m;baixo=(yy+s.y0)>s.yb;cima=(yy+s.y0)<s.yt
        db=nd.distance_transform_edt(~baixo);dt=nd.distance_transform_edt(~cima);n1=fbm(W,h,70,12,s.seed+5,3)-.5;n2=fbm(W,h,16,4,s.seed+6,2)-.5
        t=fundo+raso*np.exp(-(db+n2*5)/rasura)+longe*np.exp(-dt/2.6)*.0+longe*np.exp(-np.abs(dt-9)/9)*.5+n1*2.2*.8;t-=1.3*np.exp(-dt/1.6)
        f=140*beira_forte*np.exp(-np.maximum(0,db-1)/1.5)+110*beira_forte*np.exp(-np.maximum(0,dt-1)/1.1);g=118*agita+n1*60
        for (x0,y0,rx,ry) in s.pedras:
            dx=(xx+s.xa-x0)/(rx+.6);dy=(yy+s.y0-y0)/(ry+.4);d=np.hypot(dx,dy)-1;f+=np.where(d>-.4,250*np.exp(-np.maximum(0,d)*rx/1.25),0);u=(xx+s.xa-x0)/(rx*4.5);e=(u>0)&(u<1)&(np.abs(yy+s.y0-y0)<ry*.9+u*3+1);f+=np.where(e,95*(1-u),0);t-=1.0*np.exp(-np.maximum(0,d)*rx/3.);g+=40*np.exp(-np.maximum(0,d)*rx/6)
        for (x0,l,y0,q) in s.jatos:
            dx=np.maximum(0,np.abs(xx+s.xa-x0)-l/2)/1.6;dy=np.maximum(0,(yy+s.y0-y0))*1.25;d=np.hypot(dx,dy);f+=255*q*np.exp(-d/8.);g+=110*q*np.exp(-d/24.);t+=2.6*q*np.exp(-d/16.)
        for (x0,l,k) in s.sombras:t-=k*np.exp(-((xx+s.xa-x0)/l)**2)
        for (x0,l,k) in s.calmo:g*=1-k*np.exp(-((xx+s.xa-x0)/l)**2)
        A=vazio(W,h);A[...,0]=np.where(m,np.clip(t*16,1,tons*16-1),0);A[...,1]=np.where(m,np.clip(f,0,255),0);A[...,2]=np.where(m,np.clip(g,20,255),0);A[...,3]=np.where(m,255,0)
        # reflexo: cada coluna virada na própria linha d'água, puxada para a cor do fundo e em poucas cores
        R=vazio(W,h);cx=np.arange(W)+s.xa+MARGEM;ok=(cx>=0)&(cx<atras.shape[1]);cc=np.clip(cx,0,atras.shape[1]-1);linha_=np.round(s.yt).astype(int)
        k=yy-(linha_-s.y0);sy=(HOR+linha_-2-np.round(k*escala)).astype(int);v=(k>=0)&(sy>=0)&m&ok;S=atras[np.clip(sy,0,atras.shape[0]-1),np.broadcast_to(cc,(h,W))]
        op=S[...,3]>127
        if ceu_ is not None:
            u=np.clip(k/max(1,h)*1.0+n1*.5,0,.999);c=tinta(u,ceu_,.12);S=np.where(op[...,None],S,c);op=op|(k>=0)
        cor=S[...,:3]*(1-m_f)+pal(mistura)[0]*m_f;som=np.clip(k/9,0,1)*.22+.80;cor=cor*som[...,None]
        some=1.02-k/h*.95-.55*np.exp(-db/4.)+(fbm(W,h,22,3.2,s.seed+8,3)-.5)*1.5+(bay(h,W)-.5)*.12;v&=op&(some>.42);R[v,:3]=np.clip(cor,0,255)[v];R[v,3]=255
        if v.any():
            q=Image.fromarray(R[...,:3],'RGB').quantize(28,dither=Image.Dither.NONE).convert('RGB');R[v,:3]=np.array(q)[v]
        s.p=dict(agua=A,refl=R,x=int(s.xa),y=int(s.y0),est=est);return s.p
def queda(w,h,seed,p,n=8,borda=2.5,topo=7,larga=1.12,fios=(2.4,30),veloz=2):
    """cascata em n quadros que se repetem: fios em duas velocidades, lábio aceso no alto e fervura no pé. p do escuro ao claro"""
    W=int(w*larga)+18;P=h//2*2;o=vazio(W*n,h+10);xx=np.arange(W)-(W-1)/2;np_=len(p)
    def tex(dx,dy,s): # repete em P linhas
        a=ruido(W,P,dx,dy,s);b=np.roll(ruido(W,P,dx,dy,s+1),P//2,0);u=np.abs(np.arange(P)/P*2-1)[:,None];u=u*u*(3-2*u);return a*(1-u)+b*u
    P=max(24,int(round(fios[1]*2/n))*n);A=tex(fios[0],fios[1],seed);B=tex(fios[0]*2.1,fios[1]*.62,seed+9);r=random.Random(seed)
    lado=ruido(2,h+10,2,13,seed+3)[:,:1]*borda*2-borda;lado2=ruido(2,h+10,2,9,seed+4)[:,:1]*borda*2-borda
    for q in range(n):
        yy=np.arange(h+10)[:,None];u=np.clip(yy/h,0,1);half=(w/2)*(1+(larga-1)*u**1.6);tr=ruido(2,h+10,2,7,seed+20)[:,:1]
        i1=(yy-q*P//n)%P;i2=(yy-(q*P*veloz)//n)%P;t=.50+(A[i1[:,0]]-.5)*1.15+(B[i2[:,0]]-.5)*.75;e=np.abs(xx)/np.maximum(1,half)
        t=t-.30*e**3+.10*np.sin(xx*.9+seed)-.10*(u>.12);t=np.where(yy<topo,.86-.05*yy+(A[i1[:,0]]-.5)*.5,t);t+=.34*np.clip((yy-h+13)/13,0,1)
        m=(xx>-half+lado)&(xx<half-lado2)&(yy<h+2);f=tinta(np.clip(t,.02,.98),p,.22,m)
        dy=(xx-0)/half[0];cur=np.round(2.2*dy*dy).astype(int) # lábio curvo: a água dobra na pedra
        for x in range(W):
            if cur[x]>0:f[:,x]=np.roll(f[:,x],cur[x],0);f[:cur[x],x]=0
        # fervura
        for k in range(int(w/2.6)):
            a=r.random();x=(k+.5)/(w/2.6)*2-1;fase=(q/n+((k*7)%11)/11)%1;R=2.2+2.8*math.sin(math.pi*fase)+(1-abs(x))*1.6;cx=x*(w/2+4)*larga+W/2;cy=h+3-math.sin(math.pi*fase)*4-(1-abs(x))*1.5
            Y,X=np.mgrid[0:h+10,0:W];d=((X-cx)/(R*1.15))**2+((Y-cy)/R)**2;mm=d<1;c=p[-1] if fase<.55 else p[-2];f[mm,:3]=c;b=mm&(Y>cy+R*.30);f[b,:3]=p[-3];f[mm,3]=255
        r=random.Random(seed+1)
        for k in range(int(w/3)): # gotas que pulam
            fase=(q/n+r.random())%1;x=(r.random()*2-1);X=int(W/2+x*(w/2+3+fase*5));Y=int(h-1-14*math.sin(math.pi*fase)*r.random());
            if 0<=X<W and 0<=Y<h+10:f[Y,X,:3]=p[-1];f[Y,X,3]=255
        r=random.Random(seed);cola(o,f,q*W,0)
    return o
def nossa_margem(c,rios,seed,p_seixo=HP,rampa=80,tam=(3,6),falha=.16):
    """o chão termina na curva de cada rio, com seixos na beira; devolve a linha de cima do chão (y por coluna da faixa)"""
    yb=(linha(LARG,60,seed,3)-.5)*3-1
    for r in rios:
        a=r.xa+MARGEM;b=a+r.W;yb[max(0,a):b]=r.yb[max(0,-a):r.W][:LARG-max(0,a)]
        for x0,s,v in ((a,-1,r.yb[0]),(b-1,1,r.yb[-1])):
            for k in range(rampa):
                x=x0+s*(k+1)
                if 0<=x<LARG:u=(1-(k+1)/rampa)**2;yb[x]=yb[x]*(1-u)+v*u
    yy=np.arange(CHAO+BARRA)[:,None]-BARRA;c.terra[yy<yb]=0
    if p_seixo is not None:
        for r in rios:
            sx=[x for x in range(max(0,r.xa+MARGEM+6),min(LARG,r.xb+MARGEM-6))];seixos(c.terra,sx,[yb[x]+BARRA for x in sx],seed+9,p_seixo,tam,falha)
    return yb
def nenufares(c,rio,L,seed,n,xs):
    """folhas boiando em dois compassos. L: desenhos; xs: faixas (de, até) onde se juntam"""
    r=random.Random(seed);G=([],[])
    for k in range(n):
        a,b=xs[r.randrange(len(xs))];x=r.randrange(a,b);i=x-rio.xa;y=int(rio.yt[i]+(rio.yb[i]-rio.yt[i])*(.35+.5*r.random()));a=L[r.randrange(len(L))];G[k%2].append([c.peca(a),x-a.shape[1]//2,y-a.shape[0]//2])
    for g,per,f in zip(G,(5.2,6.4),(.1,.55)):c.op('b',.62,per,f,[['p',1,0,g]])
def pedras_do_rio(c,rio,p,musgo,nome='pedras'):
    """desenha as pedras do leito no lugar em que o mapa da água pôs a espuma"""
    pd=vazio(LARG,HOR+28)
    for i,(x,y,rx,ry) in enumerate(rio.pedras):base(pd,rocha(silhueta(int(rx*2.3),int(rx*1.5),lambda u:math.sin(math.pi*u)**.5*.86,i+5,1.5,7),i+31,p,9,musgo=musgo,contorno=True),x+MARGEM,HOR+y+3)
    m=pd[...,3].any(0).nonzero()[0];l=pd[...,3].any(1).nonzero()[0];c.fixo(nome,recorta(pd),int(m[0])-MARGEM,int(l[0])-HOR)
def nenufar(seed,p,flor=None,w=13):
    """folha de nenúfar vista de lado, com corte e flor"""
    h=max(4,w//3);o=vazio(w+2,h+6);r=random.Random(seed);cx=(w+1)/2;cy=h/2+4;yy,xx=np.mgrid[0:h+6,0:w+2].astype(float);d=((xx-cx)/(w/2))**2+((yy-cy)/(h/2))**2;m=d<=1;a=r.random()*.8-.4;m&=~((np.abs((yy-cy)*2.4-(xx-cx)*a)<1.1)&(xx>cx+1))
    t=.62-.35*(yy-cy)/h*2+.2*((xx-cx)/w<0);o[m]=tinta(t,p,.2)[m];b=m&~np.roll(m,-1,0);o[b,:3]=p[0];
    if flor is not None:
        x=int(cx-w*.18);y=int(cy)-1
        for dx,dy,c in ((-2,0,1),(2,0,1),(-1,-1,2),(1,-1,2),(0,-2,3),(0,-1,3),(-1,0,2),(1,0,2),(0,0,0)):o[y+dy,x+dx,:3]=flor[c];o[y+dy,x+dx,3]=255
    return o
def junco(h,seed,p,taboa=None,n=7,larg=16):
    """touceira de juncos: folhas finas que abrem; taboa = cores da espiga"""
    r=random.Random(seed);o=vazio(larg,h);L=sorted([(r.random(),i) for i in range(n)])
    for z,i in L:
        x=larg/2+(i-(n-1)/2)*larg/n*.55;a=h*(.55+.45*r.random());s=((i-(n-1)/2)/n*1.1+(r.random()-.5)*.35)
        for j in range(int(a)):
            t=j/a;X=int(round(x+s*t*t*larg*.55));Y=h-1-j
            if 0<=X<larg:o[Y,X,:3]=p[min(len(p)-1,int((.15+.55*t+.3*z)*len(p)))];o[Y,X,3]=255
        if taboa is not None and r.random()<.45:
            X=int(round(x+s*larg*.55))
            for j in range(5):
                for k in (0,1):
                    Y=int(h-1-a)+j-1
                    if 0<=X+k<larg and 0<=Y<h:o[Y,X+k,:3]=taboa[1 if k==0 else 0];o[Y,X+k,3]=255
    return o
def cipo(h,seed,p,folha=.35,larg=9):
    """cipó pendurado com folhinhas"""
    r=random.Random(seed);o=vazio(larg,h);x=larg/2.
    for j in range(h):
        x+=.35*math.sin(j*.16+seed);x=max(2,min(larg-3,x));X=int(x);o[j,X,:3]=p[1];o[j,X,3]=255
        if r.random()<folha and j>3:
            s=r.choice((-1,1))
            for k in (1,2):
                if 0<=X+s*k<larg:o[j+(k==2):j+2,X+s*k,:3]=p[min(len(p)-1,2+k+(r.random()<.4))];o[j+(k==2):j+2,X+s*k,3]=255
    return o
