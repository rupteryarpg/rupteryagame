"""Os 51 monstros das hunts do 60 ao 100, com a arte que o dono desenhou (pacote Rupterya-60-Monstros, 28/12/2026). O pacote fica fora do Git.
Uso: python3 -I hunts60.py <pasta do pacote: monstros.json e sprites/> [--grava]     sem --grava só faz a prova em $PROVA (padrão /tmp)
O desenho é o dele, no pixel nativo. Aqui só: vira tudo para a direita, como o resto do jogo; põe todo pé na mesma linha do chão; tira pixel solto
que sobrou da célula; e a dor começa com um clarão. Os nove primeiros do pacote (55 ao 67) são os mesmos desenhos de sprites-hunts.js e ficam lá.
Os três do Teatro (25, 26 e 27) têm desenho novo do dono, do pacote Teatro-dos-Substitutos (28/12/2026): rode com a pasta Monstros dele. Pacote com
só alguns monstros troca só esses no kit; o pacote dos 60 nunca volta o Teatro ao desenho antigo.
A tabela daqui casa o número do pacote com o id do jogo; velocidade, golpe e efeito ficam em hunts.json."""
import sys,os,io,json,base64
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..','..');KIT=os.path.join(WEB,'sprites-hunts-60.js');P=sys.argv[1].rstrip('/')+'/'
C,AX,PE=96,48,83      # célula de 96, pivô [48,83]: o pé pisa na linha 82
IDS=dict(zip(range(10,61),'''sl_tesoura sl_ermitao sl_camarao mo_traca mo_broca mo_abade cv_faqueira cv_porteiro cv_atirador ge_bode ge_urso ge_foca
 pi_brasinha pi_carvoeiro pi_chamine te_bailarina te_rei te_ponto jo_cervo jo_coveiro jo_coruja es_maquinista es_picotador es_passageira
 ba_ariete ba_carcereiro ba_garca en_vespa en_escaravelho en_louva mg_sapo mg_salamandra mg_ra ar_cao ar_atlas ar_escriba re_moreia re_raia re_peixe
 in_querubim in_penitente in_serafim po_chacal po_brutamontes po_olho os_raptor os_tatu os_mamute bz_bolsa bz_balanca bz_tapete'''.split()))
VOA={'mo_traca':14,'jo_coruja':17,'es_picotador':16,'es_maquinista':16,'es_passageira':16,'en_vespa':28,'re_moreia':18,'re_raia':17,'re_peixe':16,'in_querubim':20,'in_serafim':17,'po_olho':15,'bz_tapete':17}   # quem não pisa: quadros por segundo do andar
SOBRA={22,24,25,26,27}       # têm pixel solto; nos outros, o solto é gota, faísca ou enfeite dele
UM_ABAIXO={*range(10,16),*range(19,28)}   # pisam uma linha mais baixo que os demais
NOVOS={25,26,27}             # desenho novo: a linha mais baixa é o contorno do próprio pé, não sombra
yy,xx=np.mgrid[:C,:C]
cheio=lambda f:f[...,3]>0
def solto(f,ate=16):
    """apaga ilhas de até `ate` pixels (vizinhança de 8)"""
    m=cheio(f);visto=np.zeros_like(m);o=f.copy();n=0
    for y,x in zip(*np.where(m)):
        if visto[y,x]:continue
        ilha=[(y,x)];visto[y,x]=1
        for a,b in ilha:
            for i in(-1,0,1):
                for j in(-1,0,1):
                    u,v=a+i,b+j
                    if 0<=u<C and 0<=v<C and m[u,v] and not visto[u,v]:visto[u,v]=1;ilha.append((u,v))
        if len(ilha)<=ate:
            for a,b in ilha:o[a,b]=0
            n+=len(ilha)
    return o,n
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
def um(num):
    """um monstro: a folha dele vira o registro do kit e a prova"""
    id=IDS[num];m=J[num];S=np.asarray(Image.open(P+m['sprite']).convert('RGBA')).copy();S[S[...,3]<128]=0;S[S[...,3]>0,3]=255;limpo=emenda=0;a={}
    for n,c in m['clipes'].items():
        a[n]=[]
        for q in c['quadros']:
            f=S[c['linha']*C:c['linha']*C+C,q*C:q*C+C].copy()
            if num==26:f,k=emenda_do_rei(f,n=='walk');emenda+=k
            if num in UM_ABAIXO:
                if num not in NOVOS:f[PE][~cheio(f)[PE-1]]=0   # traço fino de sombra sem nada em cima
                f=sobe(f)
            if num in SOBRA and num not in NOVOS:f,k=solto(f);limpo+=k
            a[n].append(f[:,::-1])
    a['hurt']=[clarao(a['hurt'][1])]+a['hurt'][1:3];eixo=C-1-AX
    t=np.max(np.stack([f[...,3] for fs in a.values() for f in fs]),0)>0;Y=np.where(t.any(1))[0];X=np.where(t.any(0))[0];y0,y1,x0,x1=Y.min(),Y.max()+1,X.min(),X.max()+1
    assert Y.max()<=PE,(id,'fora do chão',Y.max())
    f0=cheio(a['idle'][0]);u=np.where(f0);alto=int(PE-u[0].min());larg=int(np.percentile(u[1],97)-np.percentile(u[1],3)+1)
    a={n:[f[y0:y1,x0:x1] for f in fs] for n,fs in a.items()};g=m['clipes']['attack']
    K={'w':int(x1-x0),'foot':int(PE-1-y0),'ax':int(eixo-x0),'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'fps':{'walk':VOA.get(id) or round(VEL[id]/m['passoPx']),'idle':m['clipes']['idle']['fps']},'ritmo':[[round(len(g['quadros'])/g['fps'],2),g['contato']]],'anims':{}}
    for n in('idle','walk','attack','hurt','death'):
        b=io.BytesIO();tira(a[n]).save(b,'WEBP',lossless=True,quality=100,method=5,exact=False)
        K['anims'][n]={'n':len(a[n]),'w':int(x1-x0),'h':int(y1-y0),'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
    L=[tira(fs) for fs in a.values()];o=Image.new('RGB',(max(i.width for i in L),sum(i.height+2 for i in L)),(92,84,96));y=0
    for i in L:o.paste(i,(0,y),i);y+=i.height+2
    o.save(os.path.join(os.environ.get('PROVA','/tmp'),id+'.png'))
    return id,K,f"{num} {id} { {k:v for k,v in K.items() if k in('w','foot','ax','height','width','fps','ritmo')} } solto {limpo} emenda {emenda} {sum(len(v['src']) for v in K['anims'].values())//1024} KB"
VEL={k:v['vel'] for k,v in json.load(open(os.path.join(WEB,'hunts.json'),encoding='utf8'))['monstros'].items()}
J={m['id']+1:m for m in json.load(open(P+'monstros.json',encoding='utf8'))['monstros']}
if __name__=='__main__':
    atual=open(KIT,encoding='utf8').read();K=json.loads(atual[atual.index('={')+1:atual.rindex('};')+1])
    with ProcessPoolExecutor() as p:
        for id,k,l in p.map(um,[n for n in IDS if n in J and not(len(J)>3 and n in NOVOS)]):K[id]=k;print(l,flush=True)
    if '--grava' in sys.argv:
        open(KIT,'w',encoding='utf8').write('// Os 51 monstros das hunts do 60 ao 100, com a arte do dono. Gerado por arte/bichos/hunts60.py. Não editar à mão.\n const hunts60Kit='+json.dumps(K,separators=(',',':'))+';\n');print('gravado',os.path.getsize(KIT)//1024,'KB')
