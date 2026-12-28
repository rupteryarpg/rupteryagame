"""Os 51 monstros novos do pacote Rupterya-60-Monstros, desenhados pelo dono (27/12/2026). O pacote fica fora do Git.
Uso: python3 -I monstros60.py <pasta Monstros aberta> [--grava]     sem --grava só faz a prova em $PROVA (padrão /tmp)
Os nove primeiros do pacote (Cais, Fundição e Pomar) já estão em sprites-hunts.js com o mesmo desenho e ficam como estão.
O desenho e o ritmo são os dele, no pixel nativo: quadros, quadros por segundo e o quadro do contato saem de monstros.json.
Aqui só, como em hunts.py: vira para a direita, tira a sobra da célula e a dor começa com um clarão."""
import sys,os,io,json,base64,re,unicodedata
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));KIT=os.path.join(AQUI,'..','..','sprites-monstros60.js');P=sys.argv[1].rstrip('/')+'/'
D=json.load(open(P+'monstros.json',encoding='utf8'));C=D['celula'][0];AX,PE=D['pivo']
# Uma sigla por família: três monstros cada, na ordem do pacote.
SIGLA={'Crustáceos':'cr','Insetos':'in','Humanos':'hu','Feras glaciais':'fg','Elementais':'el','Marionetes':'ma','Mortos-vivos':'mv','Ferroviários espectrais':'fe',
 'Construtos hidráulicos':'ch','Insetos lunares':'il','Anfíbios':'an','Aberrações':'ab','Feras abissais':'fa','Celestiais caídos':'cc','Demônios solares':'ds','Fósseis vivos':'fv','Mímicos':'mi'}
def ident(m):
    n=unicodedata.normalize('NFD',m['nome']).encode('ascii','ignore').decode().lower();return SIGLA[m['familia']]+'_'+re.split(r'[^a-z]+',n)[0]
def quadros(S,c):
    L=[]
    for q in c['quadros']:
        f=np.asarray(S.crop((q*C,c['linha']*C,q*C+C,c['linha']*C+C))).copy();f[f[...,3]<128]=0;f[f[...,3]>0,3]=255;L.append(f)
    return L
def clarao(f,k=.6):o=f.copy();m=f[...,3]>0;o[m,:3]=(f[m,:3]*(1-k)+np.array([255,250,244])*k).astype(np.uint8);return o
def tira(fs):return Image.fromarray(np.concatenate(fs,1))
if __name__=='__main__':
    K={};prova=[];avisos=[]
    for m in D['monstros']:
        if m['familia'] not in SIGLA:continue
        id=ident(m);assert id not in K,('id repetido',id);S=Image.open(P+m['sprite']).convert('RGBA');c=m['clipes']
        a={n:quadros(S,c[n]) for n in('idle','walk','attack','hurt','death')}
        a['hurt']=[clarao(a['hurt'][1])]+a['hurt'][1:3]
        a={n:[f[:,::-1] for f in fs] for n,fs in a.items()};eixo=C-1-AX
        t=np.max(np.stack([f[...,3] for fs in a.values() for f in fs]),0)>0;Y=np.where(t.any(1))[0];X=np.where(t.any(0))[0];y0,y1,x0,x1=Y.min(),Y.max()+1,X.min(),X.max()+1
        if Y.min()==0 or X.min()==0 or X.max()==C-1:avisos.append((id,'encosta na borda da célula'))
        f0=a['idle'][0][...,3]>0;u=np.where(f0);chao=PE-1-u[0].max()
        if Y.max()>PE:avisos.append((id,'passa do chão',int(Y.max()-PE)))
        alto=int(PE-1-u[0].min()+1);larg=int(np.percentile(u[1],97)-np.percentile(u[1],3)+1)
        a={n:[f[y0:y1,x0:x1] for f in fs] for n,fs in a.items()};at=c['attack']
        K[id]={'w':int(x1-x0),'foot':int(PE-1-y0),'ax':int(eixo-x0),'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'fps':{'walk':c['walk']['fps'],'idle':c['idle']['fps']},'ritmo':[[round(len(at['quadros'])/at['fps'],2),at['contato']]],'anims':{}}
        for n in('idle','walk','attack','hurt','death'):
            b=io.BytesIO();tira(a[n]).save(b,'WEBP',lossless=True,quality=100,method=6,exact=False)
            K[id]['anims'][n]={'n':len(a[n]),'w':int(x1-x0),'h':int(y1-y0),'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
        kb=sum(len(v['src']) for v in K[id]['anims'].values())//1024
        print(f"{m['id']+1:2} {id:15} {m['nome']:26} alto {alto:2} largo {larg:2} no ar {chao:2} passo {m['passoPx']}×{c['walk']['fps']} golpe {K[id]['ritmo'][0]} {kb} KB");prova.append((id,m,a))
    print(len(K),'monstros');print('\n'.join(map(str,avisos)) or 'sem avisos')
    import pickle;pickle.dump([(i,m['nome'],{n:[f for f in fs] for n,fs in a.items()},K[i]['ax'],K[i]['foot']) for i,m,a in prova],open(os.environ.get('PROVA','/tmp')+'/m60.pkl','wb')) if os.environ.get('PROVA') else None
    if '--grava' in sys.argv:
        open(KIT,'w',encoding='utf8').write('// Os 51 monstros novos do pacote de 60 do dono. Gerado por arte/bichos/monstros60.py. Não editar à mão.\n const monstros60Kit='+json.dumps(K,separators=(',',':'))+';\n');print('gravado',os.path.getsize(KIT)//1024,'KB')
