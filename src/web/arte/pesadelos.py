"""Os três chefes das rupturas de pesadelo, com a arte que o dono desenhou e mandou em 26/12/2026 (Rupterya-Assassinos.zip).
Uso: python3 -I pesadelos.py <pasta do pacote aberto>. O pacote fica fora do Git (guardado em rupterya/rupturas-pesadelos/original-chefes/ na pasta do projeto).
Nada é redesenhado: os quadros entram no pixel nativo, só virados para a direita (como toda folha do jogo), sem a sobra em volta e em webp sem perda.
O pacote tem 24 quadros por segundo; aqui entra um sim, outro não, e todos em volta de cada contato. `q` guarda o número do quadro no pacote, e é com
ele que os golpes contam o tempo (chefes-golpes.js, quadros). A derrota do Tecelão vira cinzas dos pés à cabeça, como o pacote pede (`cinzas`)."""
import sys,os,io,json,base64
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));P=sys.argv[1].rstrip('/')+'/'
G=json.load(open(P+'rigs.json',encoding='utf8'))['chefes']
def uri(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=80,method=4);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def lista(n,contatos,de=0,passo=2,perto=4):
    return sorted({*range(de,n,passo),*(k for c in contatos for k in range(max(de,c-perto),min(n,c+perto+1)))})
def cinza(im,c,topo,r):
    """o corpo se desfaz dos pés à cabeça: some abaixo da linha, com a beira em brasa e uns pontos de cinza subindo dela"""
    if c<=0:return im
    a=np.asarray(im).copy();H,W=a.shape[:2];y=np.arange(H)[:,None];linha=H-c*(topo+14)+r.integers(-3,4,(1,W)).repeat(2,1)[:,:W]
    vivo=a[...,3]>0;a[(y>linha)]=0;beira=vivo&(y<=linha)&(y>linha-3);a[beira,:3]=np.where(((y+np.arange(W))%2==0)[...,None],[214,120,64],[92,78,84])[beira]
    n=int(26*min(1,c*4)*(1-c)+4*(c<1));xs=np.where(vivo.any(0))[0]
    for x in r.choice(xs,n) if len(xs) else []:
        yy=int(linha[0,x]-r.integers(2,34))
        if 0<=yy<H-1:a[yy:yy+1+int(r.integers(0,2)),x]=[[150,140,146,255],[96,84,92,255],[226,150,90,255]][int(r.integers(0,3))]
    return Image.fromarray(a)
def folha(b,clipe,I,S,R,cols=8):
    """todos os quadros na mesma caixa, para o pé e o eixo não andarem"""
    F=[]
    for i in I:
        x,y,w,h,dx,dy=R[clipe][i];F.append((S.crop((x,y,x+w,y+h)).transpose(Image.FLIP_LEFT_RIGHT),-(dx+w),dy))
    x0=min(f[1] for f in F);y0=min(f[2] for f in F);w=max(f[1]+f[0].width for f in F)-x0;h=max(f[2]+f[0].height for f in F)-y0
    T=Image.new('RGBA',(w*min(cols,len(F)),h*-(-len(F)//cols)));r=np.random.default_rng(7)
    for j,(im,dx,dy) in enumerate(F):
        q=Image.new('RGBA',(w,h));q.paste(im,(dx-x0,dy-y0));c=G[b]['acoes'][clipe]['quadros'][I[j]]['cinzas'];T.paste(cinza(q,c,im.height,r) if c else q,(j%cols*w,j//cols*h))
    d={'n':len(F),'w':w,'h':h,'ax':-x0,'foot':-y0,'src':T,'q':I}
    if cols<len(F):d['cols']=cols
    return d
# chave no jogo: chefe do pacote, contato do golpe comum, largura do corpo, px que um ciclo do andar cobre, pontos (nome aqui: nome no pacote), clipes
CH={'q_carrasco':(0,19,60,46,{'ponta':'ponta_facao','mao':'mao_perto'},{'attack2':(4,lista(74,[40])),'attack3':(5,[0,4,8,12,*lista(90,[60],44)])}),
 'q_tecelao':(1,14,62,38,{'garra':'garra2_perto','outra':'garra2_longe'},{'attack2':(4,lista(86,[44])),'attack3':(3,lista(75,[19,32,47])),'attack4':(5,lista(98,[],0,3))}),
 'q_acougueiro':(2,19,64,42,{'lamina':'lamina','escape':'escape'},{'attack2':(3,lista(80,[],0,2)),'attack3':(4,lista(90,[41,46,51])),'attack4':(5,lista(80,[])),'tonto':(5,lista(100,[],80))})}
kit={}
for id_,(b,bate,larg,ciclo,pts,clipes) in CH.items():
    S=Image.open(P+f'sprites/{b}.png').convert('RGBA');R=json.load(open(P+f'sprites/{b}.json'));AN={};PT={}
    golpe=[i for i in range(bate%2,min(40,bate+18),2) if i<len(R[2])]
    for k,(c,I) in {'idle':(1,[*range(0,60,3)]),'walk':(0,[*range(0,len(R[0]),2)]),'attack':(2,golpe),'hurt':(6,[1,4,8,13,18]),'death':(7,[*range(0,90,2)]),**clipes}.items():
        AN[k]=folha(b,c,I,S,R,99 if k in('idle','hurt') else 8)
        if k.startswith('attack'):PT[k]={n:[v for i in I for x,y,z in [G[b]['acoes'][c]['quadros'][i]['pontos'][o]] for v in (round(-x),round(y-.32*z))] for n,o in pts.items()}
    alto=-R[1][0][5]
    kit[id_]={'w':AN['idle']['w'],'foot':AN['idle']['foot'],'ax':AN['idle']['ax'],'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'ciclo':ciclo,'fps':{'walk':16,'idle':8},'morre':2.8,'sozinho':1,'anims':AN,'pontos':PT,'ritmo':[[.82,golpe.index(bate)]]}
    print(id_,alto,{k:(v['n'],v['w'],v['h']) for k,v in AN.items()},{k:v[:2] for k,v in PT['attack2'].items()})
L=[(v,uri_) for k in kit.values() for v,uri_ in ((v,None) for v in k['anims'].values())]
with ProcessPoolExecutor(3) as ex:
    for (v,_),s in zip(L,ex.map(uri,[v['src'] for v,_ in L])):v['src']=s
print({n:sum(len(v['src']) for v in k['anims'].values())//1365 for n,k in kit.items()},'KB')
open(os.path.join(AQUI,'..','sprites-pesadelos.js'),'w',encoding='utf8').write('// Os três chefes das rupturas de pesadelo, arte do dono trazida por arte/pesadelos.py. Não editar à mão.\n// q: quadro do pacote (24 por segundo) de cada quadro da folha · ciclo: px que um ciclo do andar cobre · o resto como em sprites-quests.js.\nconst pesadelosKit='+json.dumps(kit,separators=(',',':'))+';\n')
