"""Os monstros das hunts do 55 ao 100, com a arte que o dono desenhou (pacote Rupterya-Hunts, 26/12/2026). O pacote fica fora do Git.
Uso: python3 -I hunts.py <pasta do pacote aberto> [--grava]     sem --grava só faz a prova em $PROVA (padrão /tmp)
O desenho é o dele, no pixel nativo. Aqui só: vira tudo para a direita, como o resto do jogo; tira a sobra da célula; a dor começa com um clarão;
e o parado do Cais, que vinha com dois quadros, ganha oito, com respiração, crina, fumaça e véu ao vento.
Hunt nova: uma linha em MONSTROS para cada bicho. Dois formatos de folha, os dois do pacote dele:
 ('rigs', pasta, índice)  art/all.png, uma linha por ação na ordem walk, idle, attack, hurt, death, e rigs.json com a quantidade de quadros;
 ('folhas', pasta, {ação: (arquivo, colunas, [quadros])})  folhas soltas, com os quadros escolhidos na mão."""
import sys,os,io,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));KIT=os.path.join(AQUI,'..','..','sprites-hunts.js');P=sys.argv[1].rstrip('/')+'/'
C,AX,PE=96,48,83      # célula de 96, pivô [48,83]
ACOES='walk idle attack hurt death'.split()
yy,xx=np.mgrid[:C,:C];pi2=2*np.pi
cheio=lambda f:f[...,3]>0
def recorta(im,c,r):q=np.asarray(im.crop((c*C,r*C,c*C+C,r*C+C))).copy();q[q[...,3]<128]=0;q[q[...,3]>0,3]=255;return q
abre=lambda f:Image.open(P+f).convert('RGBA')
def rigs(pasta,i):
    S=abre(pasta+'/art/all.png');R=json.load(open(P+pasta+'/rigs.json',encoding='utf8'))['rigs'][i]
    return {a:[recorta(S,k,5*i+m) for k in range(len(R['clipes'][a]['quadros']))] for m,a in enumerate(ACOES)}
def folhas(pasta,D):
    return {a:[recorta(abre(pasta+'/art/'+f),q%col,q//col) for q in Q] for a,(f,col,Q) in D.items()}
def move(f,dx=0,dy=0):
    o=np.zeros_like(f);o[max(0,dy):min(C,C+dy),max(0,dx):min(C,C+dx)]=f[max(0,-dy):min(C,C-dy),max(0,-dx):min(C,C-dx)];return o
def so(f,m):o=f.copy();o[~m]=0;return o
def poe(b,c):o=b.copy();k=cheio(c);o[k]=c[k];return o
def desce(f,y,d,lado=None):
    """tudo acima da linha y desce d px: a linha coberta some"""
    if not d:return f
    m=(yy<y)&(True if lado is None else lado);return poe(so(f,~m),move(so(f,m),0,d))
def onda(f,m,x0,amp,fase,comp):
    """pano ou fogo ao vento: na máscara, cada coluna sobe e desce até amp px; quanto mais longe de x0, mais"""
    o=so(f,~m);c=so(f,m)
    for x in np.unique(xx[m&cheio(f)]):
        t=abs(x-x0)/comp;o=poe(o,move(so(c,xx==x),0,int(round(amp*min(1,t)*np.sin(fase-t*np.pi)))))
    return o
folego=lambda i,at=0:int(round(.5-.5*np.cos(pi2*(i-at)/8)))      # 0 0 1 1 1 1 1 0
def verde(f):r,g,b=[f[...,k].astype(int) for k in range(3)];return cheio(f)&(g>r+24)&(g>=b-6)
def cao(a):
    f=a['idle'][0];m=verde(f)&(yy<66);x0=int(np.percentile(xx[m],12))
    a['idle']=[desce(onda(f,m,x0,2,pi2*i/8,30),66,folego(i)) for i in range(8)]
def guarda(a):
    f=a['idle'][0];m=verde(f)&(xx>50);x0=int(xx[m].min());cinto=yy<int(PE-20)
    a['idle']=[desce(onda(f,m,x0,2,pi2*i/8,10),PE-20,folego(i)) for i in range(8)]
def viuva(a):
    f=a['idle'][0];x0=54;boia=[0,0,-1,-1,-2,-2,-1,-1]
    def q(i):
        o=onda(f,xx>x0,x0,2,pi2*i/8,26);lanterna=(xx<38)&(yy>46);o=poe(so(o,~lanterna),move(so(o,lanterna),0,folego(i,3)));return move(o,0,boia[i])
    a['idle']=[q(i) for i in range(8)]
def clarao(f,k=.6):o=f.copy();m=cheio(f);o[m,:3]=(f[m,:3]*(1-k)+np.array([255,250,244])*k).astype(np.uint8);return o
CAIS='01-Cais'
def do_cais(n,ataque,anda=None):
    f=n+'.png';return ('folhas',CAIS,{'walk':anda or (f,4,[0,1,2,3]),'idle':(f,4,[8,9]),'attack':(f,4,ataque),'hurt':(f,4,[10,11,11]),'death':(f,4,[12,13,13,14,14,15,15])})
# id: folha, retoque, [duração do golpe em s, quadro em que ele acerta], quadros por segundo do andar (dx da arte × fps = velocidade em hunts.json: o pé não escorrega)
MONSTROS=dict(
 cs_cao=(do_cais('cao',[4,4,5,6,7,8]),cao,[.62,3],10),
 cs_guarda=(do_cais('guarda',[4,4,5,5,6,7,7,7,8],('marcha-guarda.png',8,list(range(8)))),guarda,[.95,5],13),
 cs_viuva=(do_cais('viuva',[4,4,5,5,6,7,8]),viuva,[.8,4],7),
 fs_golem=(('rigs','02-Fundicao',0),None,[1.0,6],20),fs_mastim=(('rigs','02-Fundicao',1),None,[.64,4],20),fs_besteiro=(('rigs','02-Fundicao',2),None,[.9,5],20),
 pd_pera=(('rigs','03-Pomar',0),None,[.78,5],28),pd_tronco=(('rigs','03-Pomar',1),None,[1.0,7],20),pd_flor=(('rigs','03-Pomar',2),None,[.94,8],29))
def tira(fs):return Image.fromarray(np.concatenate(fs,1))
if __name__=='__main__':
    K={};prova=[]
    for id,(fonte,retoque,ritmo,fps) in MONSTROS.items():
        a=(rigs if fonte[0]=='rigs' else folhas)(*fonte[1:])
        if retoque:retoque(a)
        a['hurt']=[clarao(a['hurt'][1])]+a['hurt'][1:3] if fonte[0]=='rigs' else [clarao(a['hurt'][0])]+a['hurt'][1:]
        a={n:[f[:,::-1] for f in fs] for n,fs in a.items()};eixo=C-1-AX
        t=np.max(np.stack([f[...,3] for fs in a.values() for f in fs]),0)>0;Y=np.where(t.any(1))[0];X=np.where(t.any(0))[0];y0,y1,x0,x1=Y.min(),Y.max()+1,X.min(),X.max()+1
        assert Y.min()>0 and Y.max()<=PE,(id,'fora do chão',Y.max())
        f0=cheio(a['idle'][0]);u=np.where(f0);alto=int(PE-1-u[0].min()+1);larg=int(np.percentile(u[1],97)-np.percentile(u[1],3)+1)
        a={n:[f[y0:y1,x0:x1] for f in fs] for n,fs in a.items()}
        K[id]={'w':int(x1-x0),'foot':int(PE-1-y0),'ax':int(eixo-x0),'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'fps':{'walk':fps,'idle':7},'ritmo':[ritmo],'anims':{}}
        for n in('idle','walk','attack','hurt','death'):
            b=io.BytesIO();tira(a[n]).save(b,'WEBP',lossless=True,quality=100,method=6,exact=False)
            K[id]['anims'][n]={'n':len(a[n]),'w':int(x1-x0),'h':int(y1-y0),'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
        print(id,{k:v for k,v in K[id].items() if k!='anims'},{n:len(a[n]) for n in a},sum(len(v['src']) for v in K[id]['anims'].values())//1024,'KB');prova.append((id,a))
    pasta=os.environ.get('PROVA','/tmp')
    for id,a in prova:
        L=[tira(fs) for fs in a.values()];o=Image.new('RGB',(max(i.width for i in L),sum(i.height+2 for i in L)),(92,84,96));y=0
        for i in L:o.paste(i,(0,y),i);y+=i.height+2
        o.save(f'{pasta}/{id}.png')
    if '--grava' in sys.argv:
        open(KIT,'w',encoding='utf8').write('// Os monstros das hunts do 55 ao 100, com a arte do dono. Gerado por arte/bichos/hunts.py. Não editar à mão.\n const huntsKit='+json.dumps(K,separators=(',',':'))+';\n');print('gravado',os.path.getsize(KIT)//1024,'KB')
