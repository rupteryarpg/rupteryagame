"""Arqueiro aprovado (pacote "Rupterya · Arqueiro", lineless): Idle, Run e Shoot em quadros de 112 × 96, pé em (56, 84).
Uso: python3 -I arte/arqueiro/acoes.py <pasta do pacote descompactado>
Gera ../../sprites-arch.js (archKit e archArco). O pacote original fica fora do Git.
  idle ← Idle (42 quadros, 12,5 por segundo; a única animação dos olhos é a piscada do quadro 17)
  walk ← Run (12 quadros, 60 ms) · salto ← Run
  attack e alto ← extras/Shoot_Cast (23 quadros com as durações do Shoot.json; a flecha some do arco no quadro 16,
                  aos 960 ms, e o jogo lança a flecha de verdade nesse instante)
  hurt ← quadro parado recuando · death ← quadro parado tombando para trás, girando no pé (o pacote não tem as duas)
Escala 1: cada pixel da arte é um pixel do jogo (44 px de altura, o tamanho da grade do jogo do pacote). `fps` e `marcos` dizem ao jogo o ritmo de cada animação (game.js → sprite).
A flecha solta é extras/Arrow.png; o pivô (13, 1) vai em (28, −34) do pé, então a ponta fica em (41,5; −33,5)."""
import io,os,sys,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
sys.path.insert(0,os.path.join(AQUI,'..'));from contorno import contorno   # contorno de 1 px, como os outros heróis
PACOTE=sys.argv[1]
W,H,FOOT,AX=112,96,84,56
def quadros(rel):
    im=Image.open(os.path.join(PACOTE,rel)).convert('RGBA');assert im.height==H and im.width%W==0,rel
    return [im.crop((i*W,0,i*W+W,H)) for i in range(im.width//W)]
def livre(q):
    a=np.asarray(q)[...,3];assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda';return q
def webp(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(im);m=src[...,3]>0
    assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
    return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def tira(qs,marcos=None):
    s=Image.new('RGBA',(W*len(qs),H))
    for i,q in enumerate(qs):s.paste(livre(contorno(q)),(i*W,0))
    d={'n':len(qs),'w':W,'h':H,'src':webp(s)}
    if marcos:d['marcos']=marcos
    return d
dados={k:json.load(open(os.path.join(PACOTE,k+'.json'))) for k in ('Idle','Run','Shoot')}
for k,d in dados.items():assert d['cell']==[W,H] and d['anchor']==[AX,FOOT],k
idle=quadros('sprites/Idle.png');run=quadros('sprites/Run.png');tiro=quadros('extras/Shoot_Cast.png')
assert len(idle)==42 and len(run)==12 and len(tiro)==23
# Peso no disparo: o pacote deixa as pernas paradas. Aqui as pernas (o que liga ao chão abaixo da virilha) ficam
# separadas do resto: o pé da frente avança 1 px, o corpo agacha até 2 px enquanto puxa a corda e recua ao soltar.
VIRILHA=73
#        0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22
DESCE= [ 0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 0, 0, 0, 0, 0, 0]
RECUA= [ 0, 0, 0, 0, 0, 0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-2,-2,-1,-1, 0, 0, 0]
FRENTE=[ 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
def pernas(a):
    """Máscaras das duas pernas: pixels abaixo da virilha ligados ao chão (4 vizinhos)."""
    m=np.zeros(a.shape,bool);pilha=[(FOOT-1,x) for x in np.nonzero(a[FOOT-1])[0]]
    while pilha:
        y,x=pilha.pop()
        if y<VIRILHA or y>=H or x<0 or x>=W or m[y,x] or not a[y,x]:continue
        m[y,x]=True;pilha+=[(y+1,x),(y-1,x),(y,x+1),(y,x-1)]
    xs=np.nonzero(m.any(0))[0];meio=(xs.min()+xs.max())/2
    frente=m.copy();frente[:,:int(meio)+1]=False;return m&~frente,frente
def peso(q,i):
    """Recompõe o quadro i do disparo: atrás o que fica abaixo da virilha (capa, ponta do arco), depois as pernas, por cima o tronco."""
    px=np.asarray(q);a=px[...,3]>0;tras,frente=pernas(a);resto=a&~tras&~frente
    o=np.zeros_like(px)
    def poe(mask,dx,dy):
        ys,xs=np.nonzero(mask);o[ys+dy,xs+dx]=px[ys,xs]
    baixo=resto.copy();baixo[:VIRILHA]=False;cima=resto&~baixo
    poe(baixo,RECUA[i],DESCE[i]);poe(tras,0,0);poe(frente,FRENTE[i],0);poe(cima,RECUA[i],DESCE[i])
    return Image.fromarray(o)
tiro=[peso(q,i) for i,q in enumerate(tiro)]
# Fim de cada quadro do disparo, em fração da animação (o jogo estica a pose no tempo do ataque).
fim=np.cumsum([f['durationMs'] for f in dados['Shoot']['frames']]);marcos=[round(float(v)/float(fim[-1]),4) for v in fim]
sol=dados['Shoot']['projectile'];assert sol['frameIndex']==16 and sol['pivot']==[13,1] and sol['offsetFromFeetRight']==[28,-34]
solta=round(sol['timeMs']/float(fim[-1]),4);assert abs(solta-float(fim[15])/float(fim[-1]))<1e-3
base=idle[0]
an={'idle':idle,'walk':run,'attack':tiro,'alto':tiro,'salto':run,
    'hurt':[base.transform(base.size,Image.AFFINE,(1,0,-dx,0,1,0),resample=Image.NEAREST) for dx in (-1,-3,-2,-1)],
    'death':[]}
# Morte: gira no pé num quadro maior; o arco, que fica à frente, vai para baixo do pé, então o corpo sobe até o
# ponto mais baixo encostar no chão.
for g in (0,6,14,26,40,56,72,84,90,90,90,90):
    tela=Image.new('RGBA',(W,H+48));tela.alpha_composite(base,(0,0));r=tela.rotate(g,resample=Image.NEAREST,center=(AX,FOOT-1))
    fundo=int(np.nonzero(np.asarray(r)[...,3].any(1))[0].max());sobe=max(0,fundo-(FOOT-1))
    an['death'].append(r.crop((0,sobe,W,sobe+H)))
a=np.asarray(base)[...,3];ys,xs=np.nonzero(a);alt=int(FOOT-ys.min());larg=int(xs.max()-xs.min()+1);esc=1.0
topo=int(ys.min());cab=np.nonzero(a[topo:topo+16].any(0))[0];cx=int((cab.min()+cab.max())//2)
kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':alt,'width':larg,'scale':esc,'mirror':False,'lift':0,'four':False,'portrait':[cx-10,topo-1,20],'contorno':True,
             'fps':{'idle':round(1000/dados['Idle']['frameMs'],2),'walk':round(1000/dados['Run']['frames'][0]['durationMs'],2)},
             'anims':{k:tira(v,marcos if k in('attack','alto') else None) for k,v in an.items()}}}
flecha=Image.open(os.path.join(PACOTE,sol['arrow'])).convert('RGBA');assert list(flecha.size)==sol['size']
fa=np.asarray(flecha)[...,3];px=int(np.nonzero(fa[sol['pivot'][1]])[0].max())   # ponta: último pixel da linha do pivô
pt={'x':sol['offsetFromFeetRight'][0]+px-sol['pivot'][0]+.5+RECUA[16],'y':sol['offsetFromFeetRight'][1]+.5+DESCE[16]}   # o tronco carrega o arco
# Confere na arte: no quadro da soltura (Shoot, sem Cast) a ponta da flecha está nesse pixel.
vis=np.asarray(peso(quadros('sprites/Shoot.png')[16],16))[...,3];assert vis[int(FOOT+pt['y']),int(AX+pt['x'])] and not vis[int(FOOT+pt['y']),int(AX+pt['x'])+1:].any()
f={'w':flecha.width,'h':flecha.height,'x':px+.5,'y':sol['pivot'][1]+.5,'src':webp(flecha)}
arco={'attack':{**pt,'ang':0,'solta':solta},'alto':{**pt,'ang':0,'solta':solta},'flecha':f,'solar':f}
print('altura',alt,'largura',larg,'escala',esc,'retrato',kit['arch']['portrait'],'fps',kit['arch']['fps'],'ponta',pt,'solta',solta)
open(os.path.join(RAIZ,'sprites-arch.js'),'w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
