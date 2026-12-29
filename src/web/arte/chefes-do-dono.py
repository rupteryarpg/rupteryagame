"""Os sete chefes das quests do 10 ao 45, com a arte que o dono desenhou e mandou em 25/12/2026 (Rupterya-Chefes-35-Acoes.zip).
Uso: python3 -I chefes-do-dono.py <pasta do pacote aberto>. O pacote fica fora do Git (guardado em rupterya/quests/chefes-do-dono/ na pasta do projeto).
Rei Gosma, Campeão Esquecido e Leviatã Pálido ganharam arte nova do dono em 29/12/2026: rode arte/tres-chefes.py depois deste, senão os três voltam atrás.
Nada é redesenhado: os quadros entram no pixel nativo, um para um, só com a sobra em volta cortada e em webp sem perda.
 sprites-quests.js  parado (guarda), andar, mordida, ataque, especial, dano e derrota de cada um. O Olho (quest do 5) fica como está.
 efeitos-quests.js  as folhas de efeito que os golpes usam (PVFX Foundry, CC0), com a duração que o pacote dá a cada uma."""
import sys,os,io,json,base64,fcntl
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageChops
AQUI=os.path.dirname(os.path.abspath(__file__));SAI=os.path.join(AQUI,'..');P=sys.argv[1].rstrip('/')+'/'
J=json.load(open(P+'chefes.json',encoding='utf8'))
def uri(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=80,method=4);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def quadros(s,I):
    S=Image.open(P+s['file']).convert('RGBA');w,h,c=s['w'],s['h'],s['cols'];return [S.crop((i%c*w,i//c*h,i%c*w+w,i//c*h+h)) for i in I]
def folha(Q,ax,pe,cols):
    """corta a sobra igual em todos os quadros, para o pé e o eixo não andarem"""
    b=None
    for q in Q:
        k=q.getchannel('A').getbbox()
        if k:b=k if b is None else (min(b[0],k[0]),min(b[1],k[1]),max(b[2],k[2]),max(b[3],k[3]))
    w,h=b[2]-b[0],b[3]-b[1];cols=min(cols,len(Q));S=Image.new('RGBA',(w*cols,h*-(-len(Q)//cols)))
    for i,q in enumerate(Q):S.paste(q.crop(b),(i%cols*w,i//cols*h))
    d={'n':len(Q),'w':w,'h':h,'ax':ax-b[0],'foot':pe-b[1],'src':S}
    if cols<len(Q):d['cols']=cols
    return d
# chave no jogo: chefe do pacote, quadro em que o ataque bate, largura do corpo, quadros por segundo do andar (acompanha a velocidade dele), nomes dos pontos
CH={'q_gosma':('04-rei-gosma',11,74,26),'q_tirano':('05-tirano-do-vale',14,86,26),'q_colosso':('06-colosso-partido',14,74,24),'q_maestro':('07-maestro-sem-rosto',14,60,14),
 'q_campeao':('08-campeao-esquecido',14,72,25),'q_leviata':('09-leviata-palido',15,104,22),'q_fera':('10-fera-das-duas-luas',13,110,26)}
# De onde sai a magia de cada um (efeitos-chefes.js, naMao)
USA={'q_gosma':['olhos'],'q_tirano':['punho'],'q_colosso':['punho','nucleo'],'q_maestro':['batuta'],'q_campeao':['ponta'],'q_leviata':['boca','isca'],'q_fera':['ouro','prata']}
kit={}
for id_,(nome,bate,larg,ritmo) in CH.items():
    c=next(x for x in J['chefes'] if x['id']==nome);A={a['id']:a['ator'] for a in c['acoes']};AN={};PT={}
    def poe(k,a,I,cols=8,**x):
        s=A[a];AN[k]=folha(quadros(s,I),s['px'],s['py'],cols);AN[k].update(x)
        y=[round((236-f['y'])/2) for f in (s['frames'][i] for i in I)]
        if a!='andar' and any(y):AN[k]['sobe']=y
        if a in('ataque','especial'):
            PT[k]={}
            for n in USA[id_]:PT[k][n]=[v for j,i in enumerate(I) for v in (round(s['frames'][i]['p'][n][0]/2),round(-s['frames'][i]['p'][n][1]/2)+y[j])]
    # Parado: a guarda que abre a ação de dano, indo e voltando. Fica numa tira só, porque a wiki e os painéis leem o primeiro quadro dela.
    poe('idle','dano',range(9),99);AN['idle']['seq']=[*range(9),*range(7,0,-1)]
    poe('walk','andar',range(16));poe('attack2','ataque',range(34));poe('attack3','especial',range(54));poe('hurt','dano',[9,10,12,14,17],99);poe('death','derrota',range(9,48))
    AN['attack']={**{k:v for k,v in AN['attack2'].items() if k!='src'},'de':'attack2','seq':[*range(max(0,bate-9),min(34,bate+8))]}
    i=AN['idle'];q=quadros(A['dano'],[0])[0];topo=q.getchannel('A').getbbox()[1];alto=A['dano']['py']-topo
    kit[id_]={'w':i['w'],'foot':i['foot'],'ax':i['ax'],'height':alto,'width':larg,'scale':1,'mirror':False,'four':False,'lift':0,'alto':alto,'fps':{'walk':ritmo,'idle':9},'morre':1.95,'sozinho':1,'anims':AN,'pontos':PT,'ritmo':[[.82,min(9,bate)]]}
    print(id_,alto,{k:(v['n'],v['w'],v['h']) for k,v in AN.items()},{k:list(v) for k,v in PT.items()})
def escreve(grupos):
    L=[v for g in grupos.values() for v in g if 'src' in v]
    with ProcessPoolExecutor(3) as ex:
        for v,s in zip(L,ex.map(uri,[v['src'] for v in L])):v['src']=s
    print({n:sum(len(v.get('src','')) for v in g)//1365 for n,g in grupos.items()},'KB')
escreve({n:list(k['anims'].values()) for n,k in kit.items()})
trava=open('/tmp/sprites-quests.trava','w');fcntl.flock(trava,fcntl.LOCK_EX)
D=os.path.join(SAI,'sprites-quests.js');t=open(D,encoding='utf8').read();K=json.JSONDecoder().raw_decode(t[t.index('{'):])[0]
K={'q_olho':K['q_olho'],**kit}
open(D,'w',encoding='utf8').write('// Chefes das quests. O Olho é gerado por arte/olho.py; os outros sete são a arte do dono, trazida por arte/chefes-do-dono.py. Não editar à mão.\n// seq: ordem dos quadros · de: usa a folha de outra animação · cols: quadros por linha · sobe: px acima do chão em cada quadro · pontos: da mão, boca ou arma, dois números por quadro: px à frente e px acima do pé.\nconst questsKit='+json.dumps(K,separators=(',',':'))+';\n')
# Efeitos: nome no pacote: (duração em quadros de 50 ms, a do pacote; laço?; segundo em que ele bate)
FX={'acid-glob-flight':(8,1),'acid-glob-impact':(15,0),'acid-pool-bubble':(12,1),'gush':(19,0),'puddle':(18,0),'slime-splat':(12,0),
 'thud':(11,0),'forge-sparks':(14,0),'skid-dust':(14,0),'dash-dust':(14,0),'rush':(9,0),'boss-roar-wave':(14,0),'fissure':(27,0),'earth-spike':(21,0,.1),'ground-slam':(18,0),'landing-dust':(15,0),'rock-shatter':(18,0),'hit-spark':(10,0),
 'ground-uppercut-wave':(14,0),'lava-burst':(16,0,.1),'fogo':(8,1),'overcharge-aura':(16,1),'light':(8,1),'shine':(8,0),'cyan':(17,0),'soul':(20,0),'shatter':(19,0),'armor-break-shards':(12,0),
 'music-notes':(16,0),'music':(16,0),'bang':(10,0),'rings':(9,0),'pull':(21,0),'spectral-chains':(22,0),'shadow-spikes':(23,0,.2),'shadow-burst':(19,0),'gloom':(15,0),'void-implosion':(24,0),
 'blades':(15,0),'metal-clang':(12,0),'seal':(19,0),'divine-beam':(15,0,.1),'holy-sword-fall':(17,0,.2),
 'water-cast':(14,0),'water-whip':(13,0),'tidal-wave':(20,0),'water-dive-splash':(17,0),'water-splash':(18,0),'whirlpool':(16,1),'water-geyser':(22,0,.15),'ripple':(20,0),'water-bolt-impact':(12,0),
 'sun':(11,0),'moon':(12,0),'fera-gold':(5,0),'fera-silver':(5,0),'clash-sparks':(10,0),'stars':(24,0),'twirl':(16,1)}
fx={}
for n,(dur,laco,*pico) in FX.items():
    f=J['fx'][n];d=folha(quadros(f,range(f['n'])),f['px'],f['py'],8);fx[n]={**d,'d':dur,**({'l':1} if laco else {}),**({'p':pico[0]} if pico else {})}
escreve({'efeitos':list(fx.values())})
open(os.path.join(SAI,'efeitos-quests.js'),'w',encoding='utf8').write('// Folhas dos golpes dos chefes das quests, do pacote do dono. PVFX Foundry, CC0 1.0. Gerado por arte/chefes-do-dono.py. Não editar à mão.\n// d: duração em quadros de 50 ms · n: quantos quadros · l: laço · p: segundo do impacto · ax, foot: ponto de apoio.\nconst QUESTFX='+json.dumps(fx,separators=(',',':'))+';\n')
