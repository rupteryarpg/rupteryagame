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
    for i,q in enumerate(qs):s.paste(livre(q),(i*W,0))
    d={'n':len(qs),'w':W,'h':H,'src':webp(s)}
    if marcos:d['marcos']=marcos
    return d
dados={k:json.load(open(os.path.join(PACOTE,k+'.json'))) for k in ('Idle','Run','Shoot')}
for k,d in dados.items():assert d['cell']==[W,H] and d['anchor']==[AX,FOOT],k
idle=quadros('sprites/Idle.png');run=quadros('sprites/Run.png');tiro=quadros('extras/Shoot_Cast.png')
assert len(idle)==42 and len(run)==12 and len(tiro)==23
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
kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':alt,'width':larg,'scale':esc,'mirror':False,'lift':0,'four':False,'portrait':[cx-10,topo-1,20],
             'fps':{'idle':round(1000/dados['Idle']['frameMs'],2),'walk':round(1000/dados['Run']['frames'][0]['durationMs'],2)},
             'anims':{k:tira(v,marcos if k in('attack','alto') else None) for k,v in an.items()}}}
flecha=Image.open(os.path.join(PACOTE,sol['arrow'])).convert('RGBA');assert list(flecha.size)==sol['size']
fa=np.asarray(flecha)[...,3];px=int(np.nonzero(fa[sol['pivot'][1]])[0].max())   # ponta: último pixel da linha do pivô
pt={'x':sol['offsetFromFeetRight'][0]+px-sol['pivot'][0]+.5,'y':sol['offsetFromFeetRight'][1]+.5}
# Confere na arte: no quadro da soltura (Shoot, sem Cast) a ponta da flecha está nesse pixel.
vis=np.asarray(quadros('sprites/Shoot.png')[16])[...,3];assert vis[int(FOOT+pt['y']),int(AX+pt['x'])] and not vis[int(FOOT+pt['y']),int(AX+pt['x'])+1:].any()
f={'w':flecha.width,'h':flecha.height,'x':px+.5,'y':sol['pivot'][1]+.5,'src':webp(flecha)}
arco={'attack':{**pt,'ang':0,'solta':solta},'alto':{**pt,'ang':0,'solta':solta},'flecha':f,'solar':f}
print('altura',alt,'largura',larg,'escala',esc,'retrato',kit['arch']['portrait'],'fps',kit['arch']['fps'],'ponta',pt,'solta',solta)
open(os.path.join(RAIZ,'sprites-arch.js'),'w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
