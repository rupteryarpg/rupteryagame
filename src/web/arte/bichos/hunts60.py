"""Os 51 monstros das hunts do 60 ao 100 e os três do Pomar, com a arte que o dono desenhou (pacote Rupterya-Monstros-Aprovados, 29/12/2026). O pacote
fica fora do Git.
Uso: python3 -I hunts60.py <pasta do pacote: monstros.json e sprites/> [--grava]     sem --grava só faz a prova em $PROVA (padrão /tmp)
O desenho é o dele, no pixel nativo, com a borda como veio (sete têm borda macia). Aqui só: vira tudo para a direita, como o resto do jogo; põe todo pé na
mesma linha do chão; e a dor começa com um clarão. Quem não vier no pacote fica no kit como está: o Escriba de Nervos (45) ainda tem a arte de 28/12.
Os seis do Cais e da Fundição vêm no pacote com o desenho que já estava no jogo e ficam em sprites-hunts.js (hunts.py).
Sete trazem o tempo de cada pose (temposMs): o golpe e a queda viram uma lista de quadros por instante (`seq`), e o parado, doze quadros de 1/8 s.
A tabela daqui casa o número do pacote com o id do jogo; velocidade, golpe e efeito ficam em hunts.json."""
import sys,os,io,json,base64
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..','..');KIT=os.path.join(WEB,'sprites-hunts-60.js');P=sys.argv[1].rstrip('/')+'/'
C,AX,PE=96,48,83      # célula de 96, pivô [48,83]: o pé pisa na linha 82
F=8                   # folga dos lados: `ajustes` empurra para fora da célula as poses mais largas
IDS=dict(zip(range(7,61),'''pd_pera pd_tronco pd_flor sl_tesoura sl_ermitao sl_camarao mo_traca mo_broca mo_abade cv_faqueira cv_porteiro cv_atirador ge_bode ge_urso ge_foca
 pi_brasinha pi_carvoeiro pi_chamine te_bailarina te_rei te_ponto jo_cervo jo_coveiro jo_coruja es_maquinista es_picotador es_passageira
 ba_ariete ba_carcereiro ba_garca en_vespa en_escaravelho en_louva mg_sapo mg_salamandra mg_ra ar_cao ar_atlas ar_escriba re_moreia re_raia re_peixe
 in_querubim in_penitente in_serafim po_chacal po_brutamontes po_olho os_raptor os_tatu os_mamute bz_bolsa bz_balanca bz_tapete'''.split()))
VOA={'mo_traca':14,'jo_coruja':17,'es_picotador':16,'es_maquinista':16,'es_passageira':16,'en_vespa':28,'re_moreia':18,'re_raia':17,'re_peixe':16,'in_querubim':20,'in_serafim':17,'po_olho':15,'bz_tapete':17,'bz_bolsa':32}   # quem não pisa, ou anda aos pulos sobre rodas (a Bolsa): quadros por segundo do andar
UM_ABAIXO={14,15,*range(19,52),53,54}   # pisam uma linha mais baixo que os demais
TIQUE=.02;QUEDA=.88          # segundos de cada passo da lista de quadros, e quanto dura a queda no jogo (RPBestiary.state)
yy,xx=np.mgrid[:C,:C]
cheio=lambda f:f[...,3]>0
def emenda_do_rei(f,andando):
    """o recorte das peças do Rei de Papelão deixou uma fresta de 1 px entre o tambor e a capa (andar) e um risco solto no tornozelo (golpe, dor e queda)"""
    o=f.copy();m=cheio(f);cima,baixo=np.zeros_like(m),np.zeros_like(m);cima[1:]=m[:-1];baixo[:-1]=m[1:];n=0
    if andando:
        for y in range(64,74):
            for x in range(46,66):
                if not m[y,x] and cima[y,x] and baixo[y,x]:o[y,x]=f[y-1,x];n+=1
        return o,n
    for y in(77,78):
        so=m[y]&~cima[y]&~baixo[y]
        for x in np.where(so)[0]:
            a=b=x
            while so[a-1]:a-=1
            while so[b+1]:b+=1
            if b>a and not(m[y,a-1] and m[y,b+1]):o[y,x]=0;n+=1
    return o,n
def clarao(f,k=.6):o=f.copy();m=cheio(f);o[m,:3]=(f[m,:3]*(1-k)+np.array([255,250,244])*k).astype(np.uint8);return o
def sobe(f):o=np.zeros_like(f);o[:-1]=f[1:];return o
def tira(fs):return Image.fromarray(np.concatenate(fs,1))
def pal(S,n=255,it=12):
    """a folha inteira com n cores escolhidas dela mesma (k-médias em RGBA pré-multiplicado). Sete vieram com umas 40 mil cores e pesavam 4 vezes mais;
    com 255 o olho não vê a troca (diferença média de 3 a 7 em 255) e a paleta é uma só para todos os quadros, para não piscar"""
    a=S.reshape(-1,4).astype(np.float32);vis=a[:,3]>0;b=a[vis].copy();b[:,:3]*=b[:,3:]/255
    u,inv,cont=np.unique(np.round(b/2).astype(np.int16),axis=0,return_inverse=True,return_counts=True);u=u.astype(np.float32)*2
    q=[np.arange(len(u))]
    while len(q)<n:
        k=max(range(len(q)),key=lambda i:0 if len(q[i])<2 else float((np.ptp(u[q[i]],0)).max())*np.sqrt(cont[q[i]].sum()));g=q.pop(k);e=int(np.ptp(u[g],0).argmax());o=g[np.argsort(u[g,e],kind='stable')];c=np.cumsum(cont[o]);m=int(np.searchsorted(c,c[-1]/2));m=min(max(m,1),len(o)-1);q+=[o[:m],o[m:]]
    C=np.stack([np.average(u[g],0,cont[g]) for g in q])
    for _ in range(it):
        d=(u*u).sum(1)[:,None]-2*u@C.T+(C*C).sum(1);L=d.argmin(1)
        for i in range(n):
            g=L==i
            if g.any():C[i]=np.average(u[g],0,cont[g])
    d=(u*u).sum(1)[:,None]-2*u@C.T+(C*C).sum(1);L=d.argmin(1);P=C.copy();P[:,3]=np.clip(np.round(P[:,3]),1,255);P[P[:,3]>=250,3]=255;P[:,:3]=np.clip(P[:,:3]*255/np.maximum(P[:,3:],1),0,255)
    r=np.zeros_like(a);r[vis]=np.round(P)[L[inv.ravel()]];return r.reshape(S.shape).astype(np.uint8)
def ordem(ms,passo,ate=None):
    """a pose de cada instante: uma entrada a cada `passo` segundos, com os tempos que o dono deu; a última pose segura até o fim"""
    fim=np.cumsum(ms)/1000;n=round((ate or fim[-1])/passo);return [int(min(np.searchsorted(fim,(i+.5)*passo,'right'),len(ms)-1)) for i in range(n)]
def um(num):
    """um monstro: a folha dele vira o registro do kit e a prova"""
    id=IDS[num];m=J[num];S=np.asarray(Image.open(P+m['sprite']).convert('RGBA'));emenda=0;a={};seq={}
    if len(np.unique(S.reshape(-1,4),axis=0))>256:S=pal(S)
    for n,c in m['clipes'].items():
        a[n]=[]
        for i,q in enumerate(c['quadros']):
            f=S[c['linha']*C:c['linha']*C+C,q*C:q*C+C].copy()
            if num==26:f,k=emenda_do_rei(f,n=='walk');emenda+=k
            if num in UM_ABAIXO:f=sobe(f)
            f=np.roll(np.pad(f,((0,0),(F,F),(0,0))),(c.get('ajustes') or [[0,0]]*99)[i],(1,0));a[n].append(f[:,::-1])
    a['hurt']=[clarao(a['hurt'][1])]+a['hurt'][1:3];eixo=C-1-AX+F;g=m['clipes']['attack'];bate=g['contato'];dura=g['duracaoMs']/1000;parado=m['clipes']['idle']['fps']
    if g.get('temposMs'):
        seq={'attack':ordem(g['temposMs'],TIQUE),'death':ordem(m['clipes']['death']['temposMs'],TIQUE,QUEDA)};bate=seq['attack'].index(bate)
        if len(a['idle'])>1:a['idle']=[a['idle'][i] for i in ordem(m['clipes']['idle']['temposMs'],1/8)];parado=8
    t=np.max(np.stack([f[...,3] for fs in a.values() for f in fs]),0)>0;Y=np.where(t.any(1))[0];X=np.where(t.any(0))[0];y0,y1,x0,x1=Y.min(),Y.max()+1,X.min(),X.max()+1
    assert Y.max()<PE and x0>0 and x1<C+2*F,(id,'fora do chão ou da folga',Y.max(),x0,x1)
    f0=a['idle'][0][...,3]>127;u=np.where(f0);alto=int(PE-u[0].min());larg=int(np.percentile(u[1],97)-np.percentile(u[1],3)+1)
    a={n:[f[y0:y1,x0:x1] for f in fs] for n,fs in a.items()};anda=VEL[id]/m['passoPx']
    K={'w':int(x1-x0),'foot':int(PE-1-y0),'ax':int(eixo-x0),'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'fps':{'walk':VOA.get(id) or round(anda),'idle':parado},'ritmo':[[round(dura,2),bate]],'anims':{}}
    for n in('idle','walk','attack','hurt','death'):
        b=io.BytesIO();tira(a[n]).save(b,'WEBP',lossless=True,quality=100,method=5,exact=False)
        K['anims'][n]={'n':len(a[n]),'w':int(x1-x0),'h':int(y1-y0),**({'seq':seq[n]} if n in seq else {}),'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
    L=[tira(fs) for fs in a.values()];o=Image.new('RGB',(max(i.width for i in L),sum(i.height+2 for i in L)),(92,84,96));y=0
    for i in L:o.paste(i,(0,y),i);y+=i.height+2
    o.save(os.path.join(os.environ.get('PROVA','/tmp'),id+'.png'))
    return id,K,f"{num} {id} { {k:v for k,v in K.items() if k in('w','foot','ax','height','width','fps','ritmo')} } emenda {emenda} {sum(len(v['src']) for v in K['anims'].values())//1024} KB"
VEL={k:v['vel'] for k,v in json.load(open(os.path.join(WEB,'hunts.json'),encoding='utf8'))['monstros'].items()}
J={m['id']+1:m for m in json.load(open(P+'monstros.json',encoding='utf8'))['monstros']}
if __name__=='__main__':
    atual=open(KIT,encoding='utf8').read();K=json.loads(atual[atual.index('={')+1:atual.rindex('};')+1])
    with ProcessPoolExecutor() as p:
        for id,k,l in p.map(um,[n for n in IDS if n in J]):K[id]=k;print(l,flush=True)
    if '--grava' in sys.argv:
        open(KIT,'w',encoding='utf8').write('// Os 51 monstros das hunts do 60 ao 100 e os três do Pomar, com a arte do dono. Gerado por arte/bichos/hunts60.py. Não editar à mão.\n const hunts60Kit='+json.dumps(K,separators=(',',':'))+';\n');print('gravado',os.path.getsize(KIT)//1024,'KB')
