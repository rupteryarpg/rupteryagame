# Cenas vivas da visão lateral: separa do fundo o que se mexe (planta, copa, cipó, lanterna, água, queda, ilha) e grava os
# dados que lateral-vida.js desenha. Um Palco é uma lista de desenhos em ordem: `f` (atrás de quem anda) e `g` (na frente).
# As peças que se mexem vão juntas numa folha só; a água vai em dois mapas (_agua e _refl); os números, em _dados.
#
# Formato dos desenhos (o que `op` guarda e LateralVida.T desenha). f = fração da câmera (1 = preso na faixa); rep = largura em que se repete.
#  ['c',img,f,y|None=alto da tela,px/s,transparência,respira,vaivém]   ['i',img,x,y]
#  ['p',f,rep,[[peça,x,y,virada?]],alto?]      peça da folha: [x,y,larg,alt,perfil?,[luz x,luz y,raio,cor]?]
#  ['f',img,f,y|None,perfil,pedaço,px/s,x]     perfil: [y preso,y solto,desvio em px,poses de cada lado,tufo em px (0 = peça dura)]
#  ['q',f,rep,[[peça do 1º quadro,quadros,x,y,por segundo,atraso]]]     ['b',altura,período,fase,[desenhos],de lado,período]   ['a',nº da água]
#  ['n',f,y,altura,cor,transparência,px/s,semente,malha=128,corte=.36,soma?]   malha < 128: manchas de sol ou de sombra no chão
#  ['d',[[peça,x,y de cima,y de baixo,segundos,atraso 0 a 1,vaivém em px]]]     cai devagar e recomeça do alto
#  ['l',[[x,y,raio,cor,achatamento?]]]         ['h',[[x,y do pé,tamanho,'v|a|c|m|g',raio da luz]]]
#  ['v',[[x,y,altura,abertura,cor,bolas,px/s,raio]],f,rep]             ['z',[[peça,quadros,x,y,dx,dy,período,cor,raio]]]
#  ['s','folha|vagalume|brasa|borboleta|poeira',quantas a cada 640 px,cores,y mais alto,y mais baixo]     ['g',[[x,y de onde cai,y onde bate]],cor]
#  ['e',tipo,período em s,y,...]: bando (cor, ritmo, 'm' morcego ou 'a' ave), peixe e bolha (cores, nº da água), estrela (cor),
#                                 olhos (cor, x, y, duração), pedra (cores, x, largura, y da lava)
#  água: [x,y,larg,alt,x no mapa,y no mapa,{p: paleta do fundo ao brilho, e: [espuma], v: [px/s, px/s], b: brilho, k: força da onda, r: quanto reflete,
#         c: onde a crista acende, q: usa os quadros do rio das caves, f: lava, l: [f,x,rep,largura,cor] da lua}]
import base64,io,json,hashlib,sys
from cena import *
BARRA=60 # linhas de chão acima do horizonte, para a margem do rio e os morros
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
        s.chave=chave;s.fundo=fundo;s.baixo=baixo;s.f=[];s.g=[];s.im={};s.pecas=[];s._id={};s.mapas=[];s.sons=[];s.FG=[];s.LZ=[];s.plano=vazio(LARG,HOR+28);s.terra=None;s.fila=[];s.vaos=[]
    @property
    def chao(s):return None if s.terra is None else s.terra[BARRA:] # do horizonte para baixo; as BARRA linhas de cima são a nossa margem
    def op(s,*o,frente=False):o=list(o);(s.g if frente else s.f).append(o);return o
    def peca(s,img,perfil=None,luz=None):
        img=np.ascontiguousarray(img);k=(hashlib.md5(img.tobytes()).hexdigest(),img.shape,json.dumps([perfil,luz]))
        if k not in s._id:s._id[k]=len(s.pecas);s.pecas.append([img,list(perfil) if perfil is not None else None,luz])
        return s._id[k]
    # -- desenhos --
    def camada(s,nome,img,f,y=None,deriva=0,alfa=1,resp=0,vai=0,frente=False,topo=False):
        s.im[nome]=img;return s.op('c',nome,f,None if topo else -img.shape[0] if y is None else y,deriva,alfa,resp,vai,frente=frente) # topo: preso no alto da tela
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
    def confere(s,meia=75,baixa=34):
        """os vãos guardam lugar para as entradas de dungeon: avisa se há peça alta ou água dentro de um deles"""
        for v in s.vaos:
            m=s.plano[HOR-150:HOR,v-meia+MARGEM:v+meia+MARGEM,3]>0;q=[]
            if m.any() and 150-m.any(1).argmax()>baixa:q.append('plano %d px'%(150-m.any(1).argmax()))
            for o in s.f:
                if o[0]=='p' and o[1]==1 and not o[2]:
                    for i,x,y,*_ in o[3]:
                        a=s.pecas[i][0];h,w=a.shape[:2];z=a[max(0,-150-y):,max(0,v-meia-x):max(0,v+meia-x),3]>0
                        if h>baixa and (y>-150 or h>-150-y):
                            if z.any() and -(max(y,-150)+z.any(1).argmax())>baixa:q.append('peça %dx%d em x=%d'%(w,h,x+w//2))
            for a in s.mapas:
                z=a['agua'][:,max(0,v-meia-a['x']):max(0,v+meia-a['x']),3]
                if z.any():q.append('água')
            print('  vão',s.chave,v,'livre' if not q else 'OCUPADO: '+', '.join(q))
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
        d={'f':s.f,'g':s.g};im=dict(s.im)
        if s.pecas:im['folha'],d['s']=s.folha()
        if s.mapas:
            W=max(m['agua'].shape[1] for m in s.mapas);H=sum(m['agua'].shape[0] for m in s.mapas);A=vazio(W,H);R=vazio(W,H);y=0;d['a']=[]
            for m in s.mapas:
                h,w=m['agua'].shape[:2];A[y:y+h,:w]=m['agua'];R[y:y+h,:w]=m['refl'];d['a'].append([m['x'],m['y'],w,h,0,y,m['est']]);y+=h
            im['agua']=A;im['refl']=R
        im['dados']=texto_img(json.dumps(d,separators=(',',':')));return im
RIO0='081522 0a1f2f|0d3343 11505b|23747d|5fa598|92dbbb|ddffe9';RIO2='460c1a|77101b|98171a|b61c13|d9270e|f23b0c|fd5011|ff7312|ff9718|ffd342|fff48a'
def quadros_do_rio(n,cores):
    """os 12 quadros de 128 x 128 do rio das caves (submundo-arte.js); cada grupo de cores vira um nível (vezes 16)"""
    a=folha('submundo-arte.js','rio%d'%n);o=np.full(a.shape[:2]+(4,),255,np.uint8);k=np.zeros(a.shape[:2],np.uint8)
    for i,g in enumerate(cores.split('|')):
        for c in pal(g):k[(a[...,:3]==c).all(-1)]=i
    o[...,:3]=(k*16)[...,None];return o
def texto_img(t):
    """texto dentro de uma imagem: os números da cena baixam com a arte, não com o código inicial"""
    b=t.encode('latin-1');w=128;n=len(b);h=(n+w*3-1)//(w*3);a=np.zeros(h*w*3,np.uint8);a[:n]=np.frombuffer(b,np.uint8);o=np.full((h,w,4),255,np.uint8);o[...,:3]=a.reshape(h,w,3);return o
def grava_mapa(mapa,palcos,nota):
    """troca no arquivo do jogo só as cenas dadas; o resto do arquivo fica como está. `arte` do mapa: imagens que servem aos dois trechos (nome com *)"""
    N='LATERAL_'+mapa.upper();arq=WEB+'/lateral-arte-'+mapa+'.js';arte={};cenas={}
    try:
        t=open(arq,encoding='utf8').read();v=json.loads(t[t.index('{'):t.rindex('}')+1]);arte,cenas=v['arte'],v['cenas']
    except Exception:pass
    for p in palcos:
        im=p.exporta();arte.update({n[1:]:uri(a) for n,a in im.items() if n[0]=='*'})
        cenas[p.chave]=dict(fundo='#'+p.fundo,baixo='#'+p.baixo,vida=dict(sons=p.sons,vaos=p.vaos),arte={n:uri(a) for n,a in im.items() if n[0]!='*'});p.confere()
    open(arq,'w',encoding='utf8').write('// '+nota+' Gerado por arte/lateral/'+mapa+'.py. Não editar à mão.\nconst '+N+'='+json.dumps(dict(arte=arte,cenas=dict(sorted(cenas.items()))),separators=(',',':'))+';\n')
    L=dict(arte);L.update({k+'_'+n:v for k,c in cenas.items() for n,v in c['arte'].items()});print(arq,sum(len(v) for v in L.values())//1024,'KB',{k:len(v)//1024 for k,v in L.items()})
def roda_vivo(mapa,cenas,nota):
    """python3 <mapa>.py [cena...]: redesenha as cenas dadas (ou todas) e grava no arquivo do jogo"""
    q=sys.argv[1:];grava_mapa(mapa,[f() for f in cenas if not q or f.__name__ in q],nota)
# ---------- perfis de balanço: [y preso, y solto, desvio, poses de cada lado, tufo] ----------
def raiz(img,desvio=2.0,poses=3,tufo=9,preso=.92,solto=0):
    """planta de raiz presa: a ponta vai, o pé fica. preso e solto em fração da altura"""
    h=img.shape[0];return [int(h*preso),int(h*solto),desvio,poses,tufo]
def penduro(img,desvio=2.0,poses=3,tufo=0,preso=0,solto=1.0):
    h=img.shape[0];return [int(h*preso),max(int(h*preso)+1,int(h*solto)),desvio,poses,tufo]
def segue(tira_,curva,margem=0):
    """desloca cada coluna de uma tira pela curva (y) dada"""
    h,w=tira_.shape[:2];d=np.round(curva).astype(int);a=int(d.min());H=h+int(d.max())-a;o=vazio(w,H)
    for x in range(w):o[d[x]-a:d[x]-a+h,x]=tira_[:,x]
    return o,a
def penhasco(w,h,seed,p,musgo,boca,tam=15):
    """rochedo por onde a cascata desce: mais alto dos lados, com o lábio baixo no meio. boca=(centro, largura, y do lábio)"""
    c,l,y=boca
    def f(u):
        x=u*w;a=math.sin(math.pi*min(1,max(0,u)))**.42;b=.86+.10*math.sin(u*11+seed)+.06*math.sin(u*23)
        q=min(1,1.7*max(0,1-abs(x-c)/(l*.8)));return a*b*(1-q)+min(a*b,(h-y)/h)*q
    m=quebra(silhueta(w,h,f,seed,3,14),seed+3,3,10);return rocha(m,seed,p,tam,.72,musgo=musgo,volume=.6,desce=.4)
def labio(img,x,meia=11):
    """linha em que o rochedo acaba na boca da cascata: a água nasce daí, nunca do meio da pedra"""
    return int(np.median([(img[:,k,3]>127).argmax() for k in range(x-meia,x+meia+1)]))
def apara(tira_,ini,fim,seed=3):
    """deixa a tira só entre as colunas ini e fim, com a ponta rala"""
    r=np.random.RandomState(seed);x=np.arange(tira_.shape[1]);k=np.minimum(x-ini,fim-x)/26.;o=tira_.copy();o[:,r.rand(len(x))>k]=0;return o
def crua(k):
    """peça do atlas na caixa inteira, sem recorte: serve para pôr quadros de animação lado a lado sem tremer"""
    a,K=atlas();x,y,w,h=K[k][:4];o=a[y:y+h,x:x+w].copy();o[...,3]=np.where(o[...,3]>140,255,0);return o
def em_quadros(ks):
    """quadros do atlas lado a lado, com o mesmo recorte para todos"""
    L=[crua(k) for k in ks];H=max(a.shape[0] for a in L);W=max(a.shape[1] for a in L);Q=[vazio(W,H) for _ in L]
    for o,a in zip(Q,L):base(o,a,W//2,H) # folhas de tamanhos diferentes: alinha pelo pé
    L=Q;m=np.any([a[...,3]>0 for a in L],0);ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];return np.concatenate([a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1] for a in L],1)
# ---------- luzes que se mexem ----------
def lampiao(c,g,x,dy,luz=(42,'#ffd84a'),lado=1,cor=None):
    """poste com a lanterna pendurada na corrente: o poste fica, a lanterna balança e leva a luz junto"""
    a=peca('lamp') if cor is None else cor(peca('lamp'));l=a[13:42,25:41].copy();p=a.copy();p[13:,25:]=0
    if lado<0:p=vira(p);l=vira(l)
    c.poe(p,x,dy);h,w=a.shape[:2];esq=x-w//2+(25 if lado>0 else 0);g.o[3].append([c.peca(l,[0,14,2.4,4,0],[8 if lado>0 else 7,19,luz[0],luz[1]]),esq,dy-h+13]);c.LZ.append([x+(12 if lado>0 else -12),dy+6,int(luz[0]*.95),luz[1],.36])
def braseiro(c,x,dy,k='c',r=.8,raio=46,nome='brazier',cor=None):
    """pedestal com fogo vivo no lugar da chama pintada"""
    a=peca(nome).copy();y=22 if nome=='brazier' else 3
    if nome=='brazier':
        R,G,B=[a[...,i].astype(int) for i in range(3)];m=(G>R+22)&(np.arange(a.shape[0])[:,None]<24);a[m]=0
    if cor is not None:a=cor(a)
    c.poe(a,x,dy);c.FG.append([x,dy-a.shape[0]+y-(0 if nome=='brazier' else 0),r,k,raio]);c.LZ.append([x,dy+5,int(raio*.9),HALO_[k],.34])
HALO_=dict(v='#ff9a3a',a='#4aa8e8',c='#3fe0d0',m='#b060f0',g='#7ce060')
def velas(c,x,dy,k='v',raio=26,chao_=1):
    """o maço de velas do Cursed, cada uma com a sua chama"""
    a=peca('candles').copy();R,G,B=[a[...,i].astype(int) for i in range(3)];m=(R>215)&(B<130)&(R-B>90);a[m]=0;c.poe(a,x,dy);h,w=a.shape[:2]
    for i,(u,v) in enumerate(((2,13),(8,8),(12,15),(17,11))):c.FG.append([x-w//2+u,dy-h+v-1,.2,k,raio if i==1 else 0])
    if chao_:c.LZ.append([x,dy+3,int(raio*1.1),HALO_[k],.36])
def lanterna(c,x,dy,luz=(30,'#ffd84a'),nome='light',cor=None):
    a=peca(nome) if cor is None else cor(peca(nome));c.poe(a,x,dy);c.LZ+=[[x,dy-a.shape[0]+(11 if nome=='light' else 9),luz[0],luz[1]],[x,dy+4,luz[0],luz[1],.36]]
def reflexo(img,cor='0a2c3c',f=.58,fim=46,seed=5,some=.72):
    """a peça virada, escurecida e em farrapos, para pôr logo abaixo dela na água; balança com [0,altura,...]"""
    S=img[::-1];h,w=S.shape[:2];k=np.arange(h)[:,None]/h;R=S.copy();R[...,:3]=(S[...,:3]*(1-f)+pal(cor)[0]*f);R[(S[...,3]<128)|(k*1.25+(fbm(w,h,16,2.4,seed,2)-.5)*1.1>some)]=0;return R[:fim]
def linha_dagua(w,seed,cor='c2f2e6',cor2='6fc8c8',falha=.42):
    """dois quadros da espuma que corre no pé de quem boia: tracinhos de tamanhos diferentes"""
    L=[]
    for q in range(2):
        r=random.Random(seed+q*7);o=vazio(w,3);x=2
        while x<w-6:
            l=r.randrange(2,9)
            if r.random()>falha:y=r.randrange(0,2);o[y,x:x+l,:3]=pal(cor if r.random()<.6 else cor2)[0];o[y,x:x+l,3]=255
            x+=l+r.randrange(1,5)
        L.append(o)
    return np.concatenate(L,1)
def fogo_fatuo():
    """os dois quadros da chama azul do cemitério antigo, lado a lado"""
    a,b=peca('spirit20'),peca('spirit21');h=max(a.shape[0],b.shape[0]);w=max(a.shape[1],b.shape[1]);o=vazio(w*2,h);base(o,a,w//2,h);base(o,b,w+w//2,h);return o
def fantasma(k='0'):
    a,b=peca('spirit%s0'%k),peca('spirit%s1'%k);h=max(a.shape[0],b.shape[0]);w=max(a.shape[1],b.shape[1]);o=vazio(w*2,h);cola(o,a,(w-a.shape[1])//2,0);cola(o,b,w+(w-b.shape[1])//2,0);return o
def tingida(a,cor,f,y0,y1):
    """clarão da água na pedra: puxa para a cor, mais forte perto da linha y1, em pontilhado"""
    h,w=a.shape[:2];yy=np.arange(h)[:,None];k=np.clip((yy-y0)/max(1,y1-y0),0,1)*f;q=(np.floor(np.clip(k+(bay(h,w)-.5)*.14,0,.999)*7)/7)[...,None];o=a.copy();o[...,:3]=(a[...,:3]*(1-q)+pal(cor)[0]*q).round();return o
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
    pe,pd=pontas if isinstance(pontas,tuple) else (pontas,pontas);e=np.clip(np.minimum(xx/pe if pe else xx*0+1.,(W-1-xx)/pd if pd else xx*0+1.),0,1);e=e*e*(3-2*e) # nas pontas o barranco baixa até a água (0 = segue para fora da tela)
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
    def __init__(s,topo,baixo,seed,tortos=(3.2,2.4),morros=(),rampa=84,fim=None):
        """fim: (x, y) a partir de x a água dobra para a frente até y e fecha o caminho.
           morros: [(x, meia largura, y da crista)] a nossa margem sobe e o rio passa escondido por trás"""
        s.xa=int(topo[0][0]);s.xb=int(topo[-1][0]);s.W=s.xb-s.xa;x=np.arange(s.W)+s.xa;s.seed=seed
        s.yt=lerp(topo,x)+(linha(s.W,64,seed,4,g=.6)-.5)*2*tortos[0];s.yb=lerp(baixo,x)+(linha(s.W,48,seed+1,4,g=.6)-.5)*2*tortos[1]
        for x0,l,y in morros:u=np.clip((np.abs(x-x0-14*(linha(s.W,90,seed+int(x0),2)-.5))-l)/rampa,0,1);u=u*u*(3-2*u);s.yb=s.yb*u+(y+(linha(s.W,60,seed+2,3)-.5)*7)*(1-u)
        if fim:u=np.maximum(0,x-fim[0]+5*(linha(s.W,26,seed+5,2)-.5)*(x>fim[0]-20));k=1-np.exp(-(u/17.)**1.25);s.yb=s.yb*(1-k)+(fim[1]+(linha(s.W,30,seed+6,3)-.5)*7)*k
        s.y0=int(np.floor(s.yt.min()))-1;s.h=int(np.ceil(s.yb.max()))-s.y0+2;yy=np.arange(s.h)[:,None]+s.y0;s.m=(yy>=s.yt)&(yy<=s.yb);s.pedras=[];s.jatos=[];s.sombras=[];s.calmo=[];s.luzes=[];s.forca=1
    @classmethod
    def da_mascara(k,m,xa,y0,seed):
        """água de forma livre (gruta alagada, tanque de fonte): m é a máscara, com o canto em (xa,y0)"""
        s=k.__new__(k);s.m=m;s.h,s.W=m.shape;s.xa=int(xa);s.xb=s.xa+s.W;s.y0=int(y0);s.seed=seed;s.yt=np.where(m.any(0),m.argmax(0),s.h-1)+s.y0+0.;s.yb=s.y0+s.h-1.-np.where(m.any(0),m[::-1].argmax(0),0);s.livre=True;s.pedras=[];s.jatos=[];s.sombras=[];s.calmo=[];return s
    livre=False
    def pedra(s,x,y,rx,ry=None,f=1.0):s.pedras.append((x,y,rx,ry or max(1.5,rx*.42),f));return s
    def queda(s,x,larg,y,f=1.0):s.jatos.append((x,larg,y,f));return s
    def mapa(s,atras,x,est,tons=9,fundo=1.2,raso=4.0,rasura=6.0,longe=1.4,mistura='0d3a5a',m_f=.34,escala=1.15,tinge=.10,ceu_=None,beira_forte=1.0,agita=1.0):
        """atras: o que está em pé atrás (HOR+28 linhas, faixa inteira); ceu_: paleta do céu no reflexo, do longe ao perto"""
        W,h=s.W,s.h;yy,xx=np.mgrid[0:h,0:W].astype(float);m=s.m;baixo=(yy+s.y0)>s.yb;cima=(yy+s.y0)<s.yt
        db=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1] if s.livre else nd.distance_transform_edt(~baixo);dt=db if s.livre else nd.distance_transform_edt(~cima);n1=fbm(W,h,70,12,s.seed+5,3)-.5;n2=fbm(W,h,16,4,s.seed+6,2)-.5
        t=fundo+raso*np.exp(-(db+n2*5)/rasura)+longe*np.exp(-dt/2.6)*.0+longe*np.exp(-np.abs(dt-9)/9)*.5+n1*2.2*.8;t-=1.3*np.exp(-dt/1.6)
        f=140*beira_forte*np.exp(-np.maximum(0,db-1)/1.5)+110*beira_forte*np.exp(-np.maximum(0,dt-1)/1.1);g=118*agita+n1*60
        for (x0,y0,rx,ry,fo) in s.pedras:
            dx=(xx+s.xa-x0)/(rx+.6);dy=(yy+s.y0-y0)/(ry+.4);d=np.hypot(dx,dy)-1;f+=np.where(d>-.4,250*fo*np.exp(-np.maximum(0,d)*rx/1.25),0);u=(xx+s.xa-x0)/(rx*4.5);e=(u>0)&(u<1)&(np.abs(yy+s.y0-y0)<ry*.9+u*3+1);f+=np.where(e,95*(1-u),0);t-=1.0*np.exp(-np.maximum(0,d)*rx/3.);g+=40*np.exp(-np.maximum(0,d)*rx/6)
        for (x0,l,y0,q) in s.jatos:
            dx=np.maximum(0,np.abs(xx+s.xa-x0)-l/2)/1.6;dy=np.maximum(0,(yy+s.y0-y0))*1.25;d=np.hypot(dx,dy);f+=255*q*np.exp(-d/8.);g+=110*q*np.exp(-d/24.);t+=2.6*q*np.exp(-d/16.)
        for (x0,l,k) in s.sombras:t-=k*np.exp(-((xx+s.xa-x0)/l)**2)
        for (x0,l,k) in s.calmo:g*=1-k*np.exp(-((xx+s.xa-x0)/l)**2)
        A=vazio(W,h);A[...,0]=np.where(m,np.clip(t*16,1,tons*16-1),0);A[...,1]=np.where(m,np.clip(f,0,255),0);A[...,2]=np.where(m,np.clip(g,20,255),0);A[...,3]=np.where(m,255,0)
        # reflexo: cada coluna virada na própria linha d'água, puxada para a cor do fundo e em poucas cores
        ha=min(h,64);R=vazio(W,h);cx=np.arange(W)+s.xa+MARGEM;ok=(cx>=0)&(cx<atras.shape[1]);cc=np.clip(cx,0,atras.shape[1]-1);linha_=np.round(s.yt).astype(int)
        k=yy-(linha_-s.y0);sy=(HOR+linha_-2-np.round(k*escala)).astype(int);v=(k>=0)&(sy>=0)&m&ok;S=atras[np.clip(sy,0,atras.shape[0]-1),np.broadcast_to(cc,(h,W))]
        op=S[...,3]>127
        if ceu_ is not None:
            u=np.clip(k/max(1,ha)*1.0+n1*.5,0,.999);c=tinta(u,ceu_,.12);S=np.where(op[...,None],S,c);op=op|(k>=0)
        cor=S[...,:3]*(1-m_f)+pal(mistura)[0]*m_f;som=np.clip(k/9,0,1)*.22+.80;cor=cor*som[...,None]
        some=1.02-k/ha*.95-.55*np.exp(-db/4.)+(fbm(W,h,22,3.2,s.seed+8,3)-.5)*1.5+(bay(h,W)-.5)*.12;v&=op&(some>.42);R[v,:3]=np.clip(cor,0,255)[v];R[v,3]=255
        if v.any():
            q=Image.fromarray(R[...,:3],'RGB').quantize(28,dither=Image.Dither.NONE).convert('RGB');R[v,:3]=np.array(q)[v]
        s.p=dict(agua=A,refl=R,x=int(s.xa),y=int(s.y0),est=est);return s.p
LAVA=dict(p=RIO2.replace('|',' ').split(),e=['fff48a','ffd342'],v=[9,15],f=1,q=1)
def mapa_de_lava(s,est=LAVA,crosta=.67):
    """tons da lava: 4 é o neutro dos quadros do Hades antigo; beira e pedra esfriam e escurecem, queda esquenta"""
    W,h=s.W,s.h;yy,xx=np.mgrid[0:h,0:W].astype(float);m=s.m;db=nd.distance_transform_edt((yy+s.y0)<=s.yb);dt=nd.distance_transform_edt((yy+s.y0)>=s.yt);n=fbm(W,h,64,9,s.seed+5,3)-.5
    t=4.4+n*2.6-2.8*np.exp(-np.maximum(0,db-1)/1.8)-2.4*np.exp(-np.maximum(0,dt-1)/1.6);t-=2.4*np.clip((fbm(W,h,30,5,s.seed+9,3)-crosta)*14,0,1);f=np.zeros((h,W))
    for (x0,y0,rx,ry,fo) in s.pedras:d=np.hypot((xx+s.xa-x0)/(rx+.6),(yy+s.y0-y0)/(ry+.4))-1;f+=np.where(d>-.4,190*fo*np.exp(-np.maximum(0,d)*rx/1.6),0);t-=1.6*np.exp(-np.maximum(0,d)*rx/3.)*fo
    for (x0,l,y0,q) in s.jatos:d=np.hypot(np.maximum(0,np.abs(xx+s.xa-x0)-l/2)/1.6,np.maximum(0,(yy+s.y0-y0))*1.2);f+=230*q*np.exp(-d/7.);t+=3.2*q*np.exp(-d/20.)
    A=vazio(W,h);A[...,0]=np.where(m,np.clip(t*16,1,175),0);A[...,1]=np.where(m,np.clip(f,0,255),0);A[...,2]=np.where(m,160,0);A[...,3]=np.where(m,255,0);s.p=dict(agua=A,refl=vazio(W,h),x=int(s.xa),y=int(s.y0),est=est);return s.p
def queda(w,h,seed,p,n=8,borda=2.5,topo=7,larga=1.12,fios=(2.4,30),veloz=2,espuma=1.0):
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
            a=r.random();x=(k+.5)/(w/2.6)*2-1;fase=(q/n+((k*7)%11)/11)%1;R=(2.2+2.8*math.sin(math.pi*fase)+(1-abs(x))*1.6)*espuma;cx=x*(w/2+4)*larga+W/2;cy=h+3-(math.sin(math.pi*fase)*4+(1-abs(x))*1.5)*espuma
            Y,X=np.mgrid[0:h+10,0:W];d=((X-cx)/(R*1.15))**2+((Y-cy)/R)**2;mm=d<1;c=p[-1] if fase<.55 else p[-2];f[mm,:3]=c;b=mm&(Y>cy+R*.30);f[b,:3]=p[-3];f[mm,3]=255
        r=random.Random(seed+1)
        for k in range(int(w/3)): # gotas que pulam
            fase=(q/n+r.random())%1;x=(r.random()*2-1);X=int(W/2+x*(w/2+3+fase*5));Y=int(h-1-14*math.sin(math.pi*fase)*r.random());
            if 0<=X<W and 0<=Y<h+10:f[Y,X,:3]=p[-1];f[Y,X,3]=255
        r=random.Random(seed);cola(o,f,q*W,0)
    return o
def nossa_margem(c,rios,seed,p_seixo=HP,rampa=80,tam=(3,6),falha=.16,relevo=1.0,lasca=None,elevacoes=(),limiar=-12):
    """o chão termina na curva de cada rio, com seixos na beira; onde a curva passa por cima do rio vira morro.
       Devolve a linha de cima do chão (y por coluna da faixa) e as colunas de crista (morro).
       elevacoes: [(x, meia largura, y)] lombadas (y negativo) e recortes na beira de trás (y positivo) onde não há rio"""
    yb=(linha(LARG,60,seed,3)-.5)*3-1;agua=np.zeros(LARG,bool);xm=np.arange(LARG)-MARGEM
    for x0,l,y in elevacoes:u=np.clip((np.abs(xm-x0-12*(linha(LARG,80,seed+int(x0)%97,2)-.5))-l)/(46 if y<0 else 30),0,1);u=u*u*(3-2*u);yb=yb*u+(y+(linha(LARG,44,seed+2,3)-.5)*(6 if y<0 else 9))*(1-u)
    for r in rios:
        a=r.xa+MARGEM;b=a+r.W;i,j=max(0,-a),min(r.W,LARG-a);yb[a+i:a+j]=r.yb[i:j];agua[a+i:a+j]=(r.yb>r.yt+1.5)[i:j]
        for x0,s,v in ((a,-1,r.yb[0]),(b-1,1,r.yb[-1])):
            for k in range(rampa):
                x=x0+s*(k+1)
                if 0<=x<LARG:u=(1-(k+1)/rampa)**2;yb[x]=yb[x]*(1-u)+v*u
    H=CHAO+BARRA;yy=np.arange(H)[:,None]-BARRA;d=yy-yb;alto=np.clip((-yb-8)/26,0,1)
    # luz do morro: crista acesa, lado direito na sombra, em degraus pontilhados
    g=np.gradient(nd.gaussian_filter1d(yb,9));k=1+relevo*alto*(.20*np.exp(-np.maximum(0,d)/4.)-(.30*np.clip(g*1.7,-.35,1))*np.exp(-np.maximum(0,d)/34.));k=np.round((k+(bay(H,LARG)-.5)*.07)*14)/14
    c.terra[...,:3]=np.clip(c.terra[...,:3]*k[...,None],0,255).astype(np.uint8);morro=(yb<limiar)&~agua;ponta_=np.clip(nd.distance_transform_edt(np.pad(morro,1,constant_values=True))[1:-1]/28.,0,1) # a rocha da crista nasce fina nas pontas
    if lasca is not None: # beira de rocha na crista: lasca=(paleta, altura, musgo)
        p,al,mu=lasca;m=(yy>=yb)&(yy<yb+al*ponta_*(.45+.9*linha(LARG,34,seed+3,3)))&morro;rr=escarpa(m,seed+4,p,3,6,.7,True);c.terra[m]=rr[m];z=m&(yy<yb+1.5+3*linha(LARG,13,seed+5,2)*(linha(LARG,40,seed+6,2)>.42));c.terra[z]=tinta(.5+.5*ruido(LARG,H,3,3,seed+7),mu,.2)[z]
    c.terra[yy<yb]=0
    if p_seixo is not None:
        for r in rios:
            P=[]
            for x in range(max(1,r.xa+MARGEM+6),min(LARG,r.xb+MARGEM-6)):
                if agua[x]:
                    n=max(1,int(abs(yb[x]-yb[x-1]))) if agua[x-1] else 1;P+=[(x-1+(k+1)/n,yb[x-1]+(yb[x]-yb[x-1])*(k+1)/n if n>1 else yb[x]) for k in range(n)] # em barranco íngreme, uma pedra por pixel de subida
            seixos(c.terra,[q[0] for q in P],[q[1]+BARRA for q in P],seed+9,p_seixo,tam,falha)
    return yb,morro
def crista(c,g,yb,onde,pecas,seed,passo=(5,13),desvio=2.2):
    """capim na linha de cima dos morros, tufo a tufo, para o vento correr pela crista"""
    r=random.Random(seed);x=0
    while x<LARG:
        if onde[x]:a=pecas[r.randrange(len(pecas))];g.poe(a,x-MARGEM,int(yb[x])+3,raiz(a,desvio,3,4,1))
        x+=r.randrange(*passo)
def ponta(lado):
    """posição espelhada: o fim do trecho 1 (lado 1) e o começo do trecho 2 (-1) usam as mesmas medidas"""
    return (lambda x:x) if lado>0 else (lambda x:2047-x)
def porta(a,m,p,ferro=None,seed=3,sombra_=4,ripas=0):
    """fecha um vão com duas folhas de porta. m: máscara do vão na peça; p: paleta da folha; ferro: paleta das cintas"""
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;h=y1-y0;w=x1-x0;yy,xx=np.mgrid[0:h,0:w].astype(float);c=(w-1)/2.;u=np.abs(xx-c);q=pal(ferro) if isinstance(ferro,str) else ferro
    t=.46+(ruido(w,h,3 if ripas else 7,16 if ripas else 6,seed)-.5)*.42-.10*(xx-c)/w-.10*yy/h
    if ripas:t=np.where(np.floor(xx/ripas)!=np.floor((xx-1)/ripas),t-.26,t)
    else:
        e=np.minimum(np.minimum(u-1.5,w/2-2.5-u),np.minimum(yy-6,h-4-yy));t=np.where((e>=1)&(e<2),t-.22,np.where((e>=2)&(e<3),t+.18,t))
    o=tinta(np.clip(t,.02,.98),p,.15)
    if q is not None:
        for f_ in (.24,.74):
            b=(yy>=int(h*f_))&(yy<int(h*f_)+3);o[b,:3]=q[1];b2=(yy==int(h*f_));o[b2,:3]=q[-2];b3=b&(xx%5==2)&(yy==int(h*f_)+1);o[b3,:3]=q[-1]
        for s in (-1,1):
            X=int(round(c+s*3.4));Y=int(h*.52)
            for dx,dy in ((0,-1),(-1,0),(1,0),(-1,1),(1,1),(0,2)):o[min(h-1,Y+dy),max(0,min(w-1,X+dx)),:3]=q[-1 if dy<1 else -2]
    z=u<.8;o[z,:3]=p[0];z=(xx-c>=.8)&(xx-c<1.8);o[z,:3]=np.clip(o[z,:3]*1.25,0,255).astype(np.uint8);mm=m[y0:y1,x0:x1];d=nd.distance_transform_edt(np.pad(mm,1))[1:-1,1:-1];cima=np.cumsum(mm,0)
    k=np.where(cima<=sombra_,.50,1)*np.where((d<=1.5),.62,1);o[...,:3]=(o[...,:3]*k[...,None]).astype(np.uint8);r=a[y0:y1,x0:x1];r[mm]=o[mm];return a
def ordena(c,ga,*gs):
    """árvores (ga), depois o plano parado e, por cima dele, os outros grupos, na ordem"""
    tira_=lambda g:c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)));tira_(ga);c.op('i','plano',-MARGEM,-HOR)
    for g in gs:tira_(g)
def miudos(c,seed,p,yb,onde=lambda x:True,n=66,alto=22,alt=(3,11),dens=1.1,desvio=2.4):
    """capim que responde ao vento: a fileira do pé das peças e tufos soltos no chão"""
    cap=capim(LARG,alto,seed,p,dens,alt);cap[:,yb>30]=0 # onde a água fecha o mapa não há capim
    cap,a=segue(cap,np.where(yb>5,np.minimum(yb,30),np.clip(yb,-6,6)*.8));c.faixa('capim',cap,1,a-alto+9,[cap.shape[0]-1,2,desvio,3,5],32,0,-MARGEM);g=c.grupo();r=random.Random(seed);T=[junco(9+i*2,seed+i,p[2:],None,6,14) for i in range(4)]
    for k in range(n):
        x=r.randrange(-130,2180);y=r.choice((r.randrange(12,40),r.randrange(136,168)));a=T[r.randrange(4)]
        if onde(x):g.poe(a,x,y,raiz(a,2.2,3,4,1))
def barreira(c,g,L):
    """fim do mapa: peças em fila, do fundo para a frente, depois da última casa. L=[(imagem, x, y do pé, perfil ou None)]"""
    for a,x,y,pf in sorted(L,key=lambda q:q[2]):
        if y<CHAO-60:c.sombra(a,x,y)
        g.poe(a,x,y,pf)
FIM=lambda centro:((LARG-MARGEM-6,LARG,centro+BARRA,-26),) # o caminho se fecha no mato depois da última casa
PASSA=lambda lado,centro,meia:((LARG-MARGEM-190,LARG,centro+BARRA,meia),) if lado>0 else ((0,MARGEM+190,centro+BARRA,meia),)
def placa(seed,p,musgo=None,h=40):
    """placa de madeira com ponta de seta, para a direita: o caminho segue"""
    w=40;o=vazio(w,h+2);yy,xx=np.mgrid[0:h+2,0:w].astype(float);n=ruido(w,h+2,3,14,seed);m=(np.abs(xx-15.5)<2.6)&(yy>3);o[m]=tinta(.30+.45*n-.10*(xx-15),p[:6],.2)[m]
    b=(yy>=8)&(yy<20)&(xx>=3)&(xx<34-np.abs(yy-13.5)*.95);t=.62+.45*(ruido(w,h+2,16,1.8,seed+1)-.5)-.022*(yy-8);o[b]=tinta(t,p[2:],.2)[b];o[b&(yy<9),:3]=p[-1];o[b&(yy>=19),:3]=p[2];o[b&(np.abs(yy-14)<.6)&(ruido(w,h+2,7,3,seed+2)>.35),:3]=p[3]
    for x,y in ((13,10),(18,10),(13,17),(18,17)):o[y,x,:3]=p[0]
    if musgo is not None:
        z=(o[...,3]>0)&(yy>h-9+4*ruido(w,h+2,3,9,seed+4));o[z]=tinta(.3+.6*ruido(w,h+2,3,3,seed+5),musgo,.2)[z]
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def nenufares(c,rio,L,seed,n,xs):
    """folhas boiando em dois compassos. L: desenhos; xs: faixas (de, até) onde se juntam"""
    r=random.Random(seed);G=([],[])
    for k in range(n):
        a,b=xs[r.randrange(len(xs))];x=r.randrange(a,b);i=x-rio.xa;y=int(rio.yt[i]+(rio.yb[i]-rio.yt[i])*(.35+.5*r.random()));a=L[r.randrange(len(L))];G[k%2].append([c.peca(a),x-a.shape[1]//2,y-a.shape[0]//2])
    for g,per,f in zip(G,(5.2,6.4),(.1,.55)):c.op('b',.62,per,f,[['p',1,0,g]])
def pedras_do_rio(c,rio,p,musgo,nome='pedras'):
    """desenha as pedras do leito no lugar em que o mapa da água pôs a espuma"""
    pd=vazio(LARG,HOR+28)
    for i,(x,y,rx,ry,_) in enumerate(rio.pedras):base(pd,rocha(silhueta(int(rx*2.3),int(rx*1.5),lambda u:math.sin(math.pi*u)**.5*.86,i+5,1.5,7),i+31,p,9,musgo=musgo,contorno=True),x+MARGEM,HOR+y+3)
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
