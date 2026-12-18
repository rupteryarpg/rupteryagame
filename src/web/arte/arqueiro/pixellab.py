# Arqueiro elfo a partir dos dois GIFs que o dono do jogo fez no PixelLab (arte/arqueiro/fonte):
#   elfo_parado_disparo.gif  9 quadros: arco baixo, levanta, puxa, solta
#   elfo_corrida.gif         8 quadros: corrida
# Gera ../../sprites-arch.js (archKit + archArco). Uso: python3 pixellab.py [prévia.png]
# O que não veio nos GIFs é derivado dos quadros que vieram: respiração (parado), dano, queda, salto de recuo e a pose do F.
import sys,os,io,json,base64,re
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
def quadros(nome):
    im=Image.open(os.path.join(AQUI,'fonte',nome));o=[]
    for i in range(im.n_frames):
        im.seek(i);a=np.asarray(im.convert('RGBA')).copy();a[a[...,3]<128]=0;a[...,3][a[...,3]>0]=255;o.append(a)
    return o
A=quadros('elfo_parado_disparo.gif');B=quadros('elfo_corrida.gif')
# Folha do jogo: 100x76, com o pé do elfo em (AX, FOOT). Nos GIFs (68x68) o meio das botas fica em x=34 e a sola em y=56.
W,H,OX,OY=100,76,16,6;AX,FOOT=34+OX,57+OY
def tela(a,dx=0,dy=0):
    o=np.zeros((H,W,4),np.uint8);o[OY+dy:OY+dy+68,OX+dx:OX+dx+68]=a;return o
def cor(h):return [int(h[i:i+2],16) for i in (0,2,4)]+[255]
# A flecha que já saiu do arco é do jogo (projétil de verdade): sai dos dois últimos quadros do disparo.
def sem_flecha(a,i):
    a=a.copy()
    if i==7:
        a[30,47:50]=0;a[30:32,54:61]=0
        for x,h in zip(range(50,54),('596770','8c9195','596770','000000')):a[30,x]=cor(h)   # a empunhadura do arco, que a haste cobria
    if i==8:a[30:32,53:58]=0
    return a
S=[sem_flecha(a,i) for i,a in enumerate(A)]
def respira(a):   # tronco e cabeça descem 1 px; pernas paradas
    o=a.copy();o[12:41]=a[11:40];return o
def clarao(a):   # silhueta branca do golpe
    o=a.copy();o[o[...,3]>0]=[255,255,255,255];return tela(o)
def curva(a,inclina,pernas=0,cintura=0,curvatura=1.0):
    # inclina: quantos pixels a cabeça sai do lugar (negativo = para trás, positivo = para a frente, o lado do arco);
    # pernas / cintura: linhas retiradas das coxas (43–48) e da cintura (34–42) para o corpo ceder; as botas (49–56) não saem do chão.
    tira_y=set()
    for zona,n in (((43,48),pernas),((34,42),cintura)):
        y0,y1=zona;m=y1-y0+1;n=min(n,m-1)
        for i in range(n):tira_y.add(y1-int(i*m/max(1,n)))
    linhas=[y for y in range(68) if y not in tira_y];o=np.zeros_like(a);falta=len(tira_y)
    for k,y in enumerate(linhas):
        yo=k+falta;alt=max(0,48-yo);dx=int(round(inclina*(alt/38)**curvatura)) if alt>0 else 0
        o[yo]=np.roll(a[y],dx,axis=0)
    return tela(o)
def senta(a,desce,inclina,cabeca=(0,0),olhos=False):
    # Morte como a dos outros heróis: as pernas não mudam e ficam no chão; o tronco desce por cima delas (desce = pixels),
    # inclina para a frente (inclina = pixels no topo da cabeça), a cabeça pende (cabeca = dx,dy) e os olhos fecham.
    a=a.copy()
    if olhos:
        for x in (34,35,38):a[19,x]=cor('3a181f')   # pálpebras: a linha dos cílios no lugar do branco e da íris
    # no chão ficam só as pernas e as botas (colunas 25 em diante); a barra da capa desce junto com o tronco e some no chão
    o=np.zeros_like(a);o[43:,25:]=a[43:,25:]
    rosto=np.zeros((68,68),bool);rosto[11:27,26:43]=a[11:27,26:43,3]>0
    def poe(parte,dx0,dy0):
        for y in range(56,-1,-1):
            dx=(int(round(inclina*(42-y)/31)) if y<43 else 0)+dx0;yo=y+desce+dy0
            if not 0<=yo<=56:continue
            l=np.roll(parte[y],dx,axis=0);m=l[...,3]>0;o[yo][m]=l[m]
    corpo=a.copy();corpo[rosto]=0;corpo[43:,25:]=0;poe(corpo,0,0)
    cab=np.zeros_like(a);cab[rosto]=a[rosto];poe(cab,cabeca[0],cabeca[1])
    return tela(o)
def cai(a,graus,pernas,afunda=0):
    # De joelhos (coxas encolhidas, botas no chão) e o tronco tomba para a frente em torno do quadril, até ficar caído sobre os joelhos.
    # Pernas = só as colunas das botas; capa e ponta do arco que passam da cintura giram junto com o tronco.
    perna=np.zeros((68,68),bool);perna[43:,25:44]=a[43:,25:44,3]>0
    tira_y={48-int(i*6/max(1,pernas)) for i in range(min(pernas,5))};linhas=[y for y in range(43,68) if y not in tira_y]
    base=np.zeros((H,W,4),np.uint8);falta=len(tira_y)
    for n,y in enumerate(linhas):
        l=a[y].copy();l[~perna[y]]=0;base[OY+43+falta+n,OX:OX+68]=l
    quadril=OY+43+falta+afunda;c=a.copy();c[perna]=0;cima=np.zeros((H,W,4),np.uint8);cima[quadril-43:quadril-43+68,OX:OX+68]=c[:H-(quadril-43)] if quadril-43+68>H else c
    g=np.asarray(Image.fromarray(cima).rotate(-graus,resample=Image.NEAREST,center=(AX,quadril))).copy()
    ys=np.nonzero(g[...,3].any(1))[0];sobra=int(ys.max())-(FOOT-1)
    if sobra>0:g=np.roll(g,-sobra,axis=0);g[-sobra:]=0
    m=g[...,3]>0;base[m]=g[m];return base
def gira(a,graus):   # queda para trás: gira em torno do pé e apoia no chão
    im=Image.fromarray(tela(a)).rotate(graus,resample=Image.NEAREST,center=(AX,FOOT-1));o=np.asarray(im).copy()
    ys=np.nonzero(o[...,3].any(1))[0];desce=FOOT-1-int(ys.max());o=np.roll(o,desce,axis=0)
    if desce>0:o[:desce]=0
    return o
ANIMS={
 'idle':[tela(S[0])]*6+[tela(respira(S[0]))]*6,
 'walk':[tela(b) for b in B],
 # levanta o arco, puxa, solta (a flecha do jogo nasce no sexto quadro) e volta a baixar
 'attack':[tela(S[i]) for i in (2,3,4,5,6,7,8,1)],
 'alto':[tela(S[i]) for i in (2,3,4,5,6,7,8,1)],
 'salto':[tela(S[i]) for i in (6,7,8,8,7,2)],
 # Dano e morte no molde dos outros heróis do jogo: clarão branco, recuo, e na morte o corpo cede até ficar de joelhos e tombado.
 'hurt':[clarao(S[0]),curva(S[0],-2,1),curva(S[0],-4,2),curva(S[0],-3,2),curva(S[0],-1,1),tela(S[0])],
 'death':[tela(S[0]),clarao(S[0]),senta(S[0],0,-3),senta(S[0],1,-2),senta(S[0],3,0,olhos=True),senta(S[0],5,2,olhos=True),senta(S[0],8,4,olhos=True),senta(S[0],10,5,(1,1),True),senta(S[0],11,6,(2,2),True),senta(S[0],12,7,(2,3),True),senta(S[0],12,7,(2,3),True),senta(S[0],12,7,(2,3),True)]}
SOLTA=5/8          # fração da pose em que a corda solta (quadro 7 do GIF)
BOCA=(52.5+OX-AX,30.5+OY-FOOT)   # onde a flecha nasce: à frente da empunhadura, em pixels da folha com o pé em (0,0)
def tira(fr):
    o=Image.new('RGBA',(W*len(fr),H))
    for i,f in enumerate(fr):o.paste(Image.fromarray(f),(i*W,0))
    return o
if __name__=='__main__':
    an={}
    for k,fr in ANIMS.items():
        s=tira(fr);b=io.BytesIO();s.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
        back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(s);m=src[...,3]>0
        assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all(),k
        borda=sum(int(f[0,:,3].any()+f[-1,:,3].any()+f[:,0,3].any()+f[:,-1,3].any()) for f in fr);assert not borda,(k,'encosta na borda')
        an[k]={'n':len(fr),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
        print(k,len(fr),len(b.getvalue()),'bytes')
    i0=ANIMS['idle'][0][...,3];ys=np.nonzero(i0.any(1))[0];alt=FOOT-int(ys.min());corpo=np.nonzero(i0[FOOT-6:FOOT].any(0))[0];larg=int(corpo.max()-corpo.min()+1)+6
    kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':alt,'width':larg,'scale':round(40/alt,4),'mirror':False,'lift':0,'four':False,'portrait':[24+OX,8+OY,22],'anims':an}}
    destino=os.path.join(RAIZ,'sprites-arch.js');antigo=json.loads(re.search(r'const archArco=(\{.*\});',open(destino).read()).group(1))
    arco={'attack':{'x':BOCA[0],'y':BOCA[1],'ang':0,'solta':SOLTA},'alto':{'x':BOCA[0]-2,'y':BOCA[1]-4,'ang':-52,'solta':SOLTA},'flecha':antigo['flecha']}
    open(destino,'w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
    print('altura',alt,'largura',larg,'escala',kit['arch']['scale'],'boca',BOCA)
    if len(sys.argv)>1:
        Z=4;N=max(len(v) for v in ANIMS.values());o=Image.new('RGBA',(N*W*Z,len(ANIMS)*H*Z),(98,112,102,255))
        for r,(k,fr) in enumerate(ANIMS.items()):
            t=tira(fr);o.alpha_composite(t.resize((t.width*Z,t.height*Z),Image.NEAREST),(0,r*H*Z))
        o.save(sys.argv[1]);print(o.size)
