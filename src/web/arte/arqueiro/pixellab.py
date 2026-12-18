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
 'hurt':[tela(S[0],dx) for dx in (-2,-3,-1,0)],
 'death':[gira(S[0],g) for g in (0,8,20,38,58,76,88,90,90,90)]}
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
