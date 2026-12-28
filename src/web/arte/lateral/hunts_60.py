"""Os cenários das 17 hunts do 60 ao 100, do pacote do dono (Rupterya_17_Hunts_Fontes, 28/12/2026). O pacote fica fora do Git.
A arte e a montagem são as dele: `node gerar.cjs <0 a 16>` e `node compilar.cjs <0 a 16>`, na pasta do pacote, dão os modulos/lateral-arte-<mapa>.js.
Aqui só entra o que faltava para o jogo:
1. Alto: o céu do pacote acaba 119 px acima do horizonte, a conta da tela deitada; no celular em pé sobrava uma faixa lisa em cima. Dali para cima vai a
   cor do próprio céu ou teto, com nuvem baixa, escurecendo até o fundo da cena (a mesma conta de retoques_do_pacote.py), e lustre, sino, lanterna,
   casulo e colmeia ganham a corrente ou o fio que os segura. Na tela deitada nada disso aparece: os pixels dele não mudam.
2. Sons presos ao lugar (fogo, queda, barco, rio, lava, vento).
3. WebP sem perda mais apertado, conferido pixel a pixel. CACHE=<pasta> guarda os já apertados.
Uso: python3 -I hunts_60.py <pasta do pacote montado> [<mapa> ...]     grava lateral-arte-<mapa>.js em src/web"""
import sys,os,io,json,math,base64,hashlib,subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
P=sys.argv[1].rstrip('/')+'/';WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
CAT=json.load(open(P+'catalogo.json',encoding='utf8'))
CENAS=json.loads(subprocess.check_output(['node','-e','process.stdout.write(JSON.stringify(require(process.argv[1])))',os.path.abspath(P+'cenas.cjs')]))
FOGO={'brasa':.35,'forno':.4,'chama':.3,'vela':.12,'caldeira':.25};QUEDA={'bica':.3,'cano2':.3,'cano':.3,'sluice':.35,'ariete':.25,'nascente':.25,'fonte':.25}
VENTO=dict(salinas=(.35,.15),mosteiro=(.35,.15),caravana=(.4,.4),geleira=(.55,.55),piche=(.25,0),teatro=(0,.2),jardimossos=(.35,.35),estacao=(.3,.45),barragem=(.3,0),
           enxame=(.35,0),mangueolhos=(.25,.25),arquivo=(0,.15),recife=(.5,.5),invertida=(.4,.25),poco=(.4,.45),ossario=(.4,.15),bazar=(.3,.45))
RIO=dict(salinas=.4,geleira=.3,barragem=.4,mangueolhos=.35);LAVA=dict(piche=.35)
def sons(i,k,z):
    L=[]
    for q in CENAS[i][1+z].split():
        x,_,_,op=(q.split(':')+['',''])[:4];x=int(x);op=op.replace('~','')
        if op in FOGO:L.append(['fogo',x,190,FOGO[op]])
        if op in QUEDA:L.append(['lavaqueda' if k=='piche' else 'fonte' if op in('fonte','nascente') else 'queda',x,360,QUEDA[op]])
        if op=='barco':L.append(['barco',x,420,.3])
    for n,D in(('rio',RIO),('lava',LAVA)):
        if k in D:L.append([n,1024,1500,D[k]])
    if VENTO[k][z]:L.append(['vento',1024,1500,VENTO[k][z]])
    return L
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47;SOBE=148
def abre(u):return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
def suave(a,s,eixo):
    n=a.shape[eixo];q=np.fft.rfftfreq(n);g=np.exp(-2*(np.pi*q*s)**2);f=np.fft.rfft(a,axis=eixo);return np.fft.irfft(f*g.reshape([-1 if i==eixo else 1 for i in range(a.ndim)]),n,axis=eixo)
def alto(im,fundo):
    a=np.asarray(im.convert('RGB')).astype(float);H,W=a.shape[:2];S=SOBE;cor=np.array([int(fundo[i:i+2],16) for i in(1,3,5)],float)
    base=suave(np.median(a[:14],axis=0),46,0);r=np.random.default_rng(S*W+int(a[0,0].sum()))
    def nuvem(sx,sy):v=suave(suave(r.standard_normal((S,W)),sx,1),sy,0);return v/v.std()
    n=np.clip((nuvem(34,4.5)+.5*nuvem(13,2.4))/1.3,-1.6,1.6);n=np.round(n*1.6)/1.6                              # nuvem em degraus
    # Junto da emenda cada coluna segue a cor do desenho dele (arco, torre, cortina) e vai se desfazendo na bruma conforme sobe.
    topo=a[:3].mean(0);D=[0,4,9,18,34,60,S];G=[topo]+[suave(topo,x,0) for x in(1.2,3,7,16,30)]+[base];d=S-np.arange(S)-1.;b2=np.empty((S,W,3))
    for i in range(6):
        q=(d>=D[i])&(d<=D[i+1]);v=((d[q]-D[i])/(D[i+1]-D[i]))[:,None,None];b2[q]=G[i][None]*(1-v)+G[i+1][None]*v
    t=((S-np.arange(S))/S)[:,None,None];ceu=b2*(1-.62*np.clip(t*1.15,0,1)**1.25)*(1+.075*n[...,None]*(1-t*.75));m=np.clip((t-.55)/.45,0,1)**1.4;ceu=ceu*(1-m)+cor*m
    y,x=np.mgrid[0:S,0:W];ceu=np.round((ceu+BAY[y%4,x%4][...,None]*7)/6)*6
    # Os 3 px de cima do desenho dele ficam atrás da borda da tela deitada (câmera a 116 px): ali a emenda se desfaz.
    o=np.concatenate([ceu,a]);k=np.array([.25,.5,.75])[:,None,None];o[S:S+3]=a[:3]*k+ceu[-1][None]*(1-k);return Image.fromarray(np.clip(o,0,255).astype(np.uint8))
def corrente(tipo):
    """fio de seda ou corrente, SOBE+4 px de alto e 5 de largo"""
    o=np.zeros((SOBE+4,5,4),np.uint8)
    if tipo=='seda':
        for y in range(len(o)):o[y,2]=(206,198,216,255) if (y//5)%3 else (150,138,170,255);o[y,1 if (y//17)%2 else 3]=(122,110,142,255) if y%17<6 else (0,0,0,0)
        return o
    e,m,c=(38,24,24,255),(112,76,38,255),(186,142,74,255)
    for y in range(len(o)):
        q=y%9
        if q<6:o[y,1]=m;o[y,3]=e;o[y,2]=c if q in(0,5) else (0,0,0,0)
        else:o[y,2]=m if q!=7 else c
    return o
# Onde cada peça pendurada se prende: [tipo, lugar na largura (0 a 1), ...]. A peça é a do arquivo cenas.cjs do pacote (`teto`).
PRENDE={'mosteiro':[('seda',.21),('seda',.5),('seda',.86)],'enxame':[('ferro',.055)]}
def pendura(o,ops,k):
    """acha as peças que começam em y -118 e põe a corrente logo atrás de cada uma"""
    im=abre(o['folha']).convert('RGBA');a=np.asarray(im);H,W=a.shape[:2];n=0;novos={}
    for t in sorted({t for t,_ in PRENDE.get(k,[('ferro',.5)])}):
        c=corrente(t);a=np.concatenate([a,np.zeros((len(c)+2,W,4),np.uint8)]);a[H+2:H+2+len(c),:5]=c;novos[t]=len(ops['s']);ops['s'].append([0,H+2,5,len(c),None,None]);H=len(a)
    f=[]
    for q in ops['f']:
        if q[0]=='p' and q[1]==1 and len(q[3])==1 and q[3][0][2]==-118:
            i,x,y,vira=q[3][0];w=ops['s'][i][2]
            for t,l in PRENDE.get(k,[('ferro',.5)]):f.append(['p',1,0,[[novos[t],round(x+w*(1-l if vira else l))-2,-118-SOBE,0]]]);n+=1
        f.append(q)
    ops['f']=f
    if n:b=io.BytesIO();Image.fromarray(a).save(b,'WEBP',lossless=True,quality=80,method=3,exact=False);o['folha']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    return n
def dados(ops):
    t=json.dumps(ops,separators=(',',':')).encode();assert all(0<c<128 for c in t);h=math.ceil(len(t)/768);b=io.BytesIO()
    Image.frombytes('RGB',(256,h),t+bytes(768*h-len(t))).save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def le(u):return json.loads(bytes(c for c in abre(u).convert('RGB').tobytes() if c))
def aperta(s):
    f=os.environ.get('CACHE') and os.path.join(os.environ['CACHE'],hashlib.sha1(s.encode()).hexdigest())
    if f and os.path.exists(f):return open(f).read()
    r=_aperta(s)
    if f:open(f,'w').write(r)
    return r
def _aperta(s):
    b=base64.b64decode(s);im=Image.open(io.BytesIO(b));o=io.BytesIO();im.save(o,'WEBP',lossless=True,quality=100,method=6);c=o.getvalue()
    if len(c)>=len(b):return s
    x,y=np.array(im.convert('RGBA')),np.array(Image.open(io.BytesIO(c)).convert('RGBA'));m=x[...,3]>0
    assert (x[...,3]==y[...,3]).all() and (x[m]==y[m]).all();return base64.b64encode(c).decode()
if __name__=='__main__':
    quer=sys.argv[2:]
    with ProcessPoolExecutor() as p:
        for i,m in enumerate(CAT):
            k=m['cenas'][0][:-1]
            if quer and k not in quer:continue
            t=open(P+'modulos/'+m['arquivo'],encoding='utf8').read();a=t.index('=')+1;o=json.loads(t[a:].rstrip().rstrip(';'));antes=len(t)
            for c,C in o['cenas'].items():
                A=C['arte'];ops=le(A['dados']);assert ops['f'][0]==['c','longe',.292,-119,0,1];b=io.BytesIO();alto(abre(A['longe']),C['fundo']).save(b,'WEBP',lossless=True,quality=80,method=3)
                A['longe']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();ops['f'][0][3]-=SOBE;C['n']=pendura(A,ops,k);A['dados']=dados(ops)
            L=[(c,n) for c in o['cenas'] for n in o['cenas'][c]['arte'] if n!='dados'];cab='data:image/webp;base64,'
            for (c,n),s in zip(L,p.map(aperta,[o['cenas'][c]['arte'][n].removeprefix(cab) for c,n in L])):o['cenas'][c]['arte'][n]=cab+s
            pend=[C.pop('n') for C in o['cenas'].values()]
            for z,c in enumerate(m['cenas']):o['cenas'][c]['vida']['sons']=sons(i,k,z)
            t='// '+m['nome']+': cenário do dono. Gerado por arte/lateral/hunts_60.py. Não editar à mão.\nconst '+m['constante']+'='+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\n'
            open(os.path.join(WEB,m['arquivo']),'w',encoding='utf8').write(t);print(k,antes//1024,'>',len(t)//1024,'KB','penduradas',pend,flush=True)
