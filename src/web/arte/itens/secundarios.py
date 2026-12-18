# Ícones 32x32 dos itens secundários novos (aljavas, grimórios e orbes), desenhados por código no padrão da folha de itens:
# contorno escuro, luz vinda de cima à esquerda, 4 a 5 tons por material. Uso: python3 secundarios.py [prévia.png]
import sys,math
import numpy as np
from PIL import Image
def hx(h):return tuple(int(h[i:i+2],16) for i in (0,2,4))
RAMPAS={  # do mais escuro ao mais claro
 'couro':['3a1f1c','5d2c28','8a4836','bf6f4a','e69c69'],'couro_verde':['12332d','1e6f50','33984b','5ac54f','99e65f'],'couro_noite':['1a1932','2a2f4e','424c6e','657392','92a1b9'],'couro_brasa':['3b1725','73172d','b4202a','df3e23','fa6a0a'],
 'ouro':['7a3a10','b86b1e','e8a52c','ffd541','fff3a8'],'aco':['2a2f4e','424c6e','657392','92a1b9','c7cfdd'],'papel':['8a6a4a','c9a877','e8d3a8','f9e6cf','ffffff'],
 'madeira':['3a1f1c','5d2c28','8a4836','bf6f4a','e69c69'],
 'azul':['102a5c','1b4f9c','2f7fd6','5fb4f0','b9e6ff'],'rubro':['4a0d1a','8e1b2b','c8322f','ef6a3a','ffc27a'],'roxo':['2a1548','4f2a86','7b46c4','ad7bea','e3c8ff'],'verde':['0f3a2c','1e6f50','33a85a','6fdc74','d0ffc0'],
 'gelo':['1d4a78','3a86c0','6fc3ea','b4ecff','ffffff'],'sol':['8a4a10','c9811c','f2b83a','ffe27a','fffbe0'],'sombra':['160f2a','2d1d52','4a2f80','7a55b8','c0a0f0']}
ESCURO=hx('16121c')
class Icone:
    def __init__(s):s.mat=np.full((32,32),'',dtype=object);s.val=np.zeros((32,32))
    def poe(s,x,y,m,v):
        if 0<=x<32 and 0<=y<32:s.mat[y,x]=m;s.val[y,x]=min(1,max(0,v))
    def forma(s,dentro,m,tom):
        for y in range(32):
            for x in range(32):
                if dentro(x+.5,y+.5):s.poe(x,y,m,tom(x+.5,y+.5))
    def imagem(s):
        o=np.zeros((32,32,4),np.uint8);cheio=s.mat!=''
        for y in range(32):
            for x in range(32):
                if cheio[y,x]:
                    r=RAMPAS[s.mat[y,x]];o[y,x]=(*hx(r[min(len(r)-1,int(s.val[y,x]*len(r)))]),255)
                elif any(0<=x+dx<32 and 0<=y+dy<32 and cheio[y+dy,x+dx] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):o[y,x]=(*ESCURO,255)
        return Image.fromarray(o)
def orbe(cor,base='ouro'):
    i=Icone();cx,cy,r=16,14,8.6
    # pé: anel e três garras
    i.forma(lambda x,y:((x-16)/7.5)**2+((y-25.5)/2.6)**2<=1,base,lambda x,y:.25+.5*(1-(x-9)/14)*(1 if y<25.5 else .5))
    for gx in (9.5,16,22.5):i.forma(lambda x,y,gx=gx:abs(x-gx)<1.1 and 19<y<25,base,lambda x,y:.55 if x<16 else .3)
    def tom(x,y):
        nx,ny=(x-cx)/r,(y-cy)/r;nz=math.sqrt(max(0,1-nx*nx-ny*ny));l=max(0,-.5*nx-.6*ny+.62*nz);v=.08+.8*l
        if (x-13)**2+(y-10.5)**2<2.4:v=.99           # brilho
        if (x-19.5)**2+(y-18.5)**2<5 and nz<.75:v=max(v,.45)  # luz que atravessa o vidro
        return v
    i.forma(lambda x,y:(x-cx)**2+(y-cy)**2<=r*r,cor,tom);return i
def grimorio(capa,metal='ouro',gema='azul'):
    i=Icone()
    # livro de pé, levemente girado: miolo (papel) aparece à direita e embaixo
    def capa_in(x,y):return 7+ (y-5)*.08<=x<=23+(y-5)*.08 and 4.5+(x-7)*-.06<=y<=27+(x-7)*-.06
    i.forma(lambda x,y:capa_in(x-2,y-1.5),'papel',lambda x,y:.75 if int(y)%2 else .5)
    i.forma(capa_in,capa,lambda x,y:.62-.02*(x-7)-.018*(y-5)+(.12 if x<9.5 else 0)-(.2 if 9.5<=x<11 else 0))
    for (px,py) in ((8.2,5.6),(22.2,4.9),(9.6,25.6),(23.8,24.8)):i.forma(lambda x,y,px=px,py=py:abs(x-px)+abs(y-py)<2.6 and capa_in(x,y),metal,lambda x,y:.7-.05*(x-px)-.05*(y-py))
    i.forma(lambda x,y:(x-16.3)**2+(y-15.3)**2<=4.2**2 and (x-16.3)**2+(y-15.3)**2>=2.9**2,metal,lambda x,y:.75-.05*(x-13)-.04*(y-12))
    i.forma(lambda x,y:(x-16.3)**2+(y-15.3)**2<2.9**2,gema,lambda x,y:.95 if (x-15.2)**2+(y-14.2)**2<1 else .6-.07*(x-14)-.07*(y-13))
    i.forma(lambda x,y:abs(x-16.4)<3.6 and abs(y-8.7)<.6,metal,lambda x,y:.6);i.forma(lambda x,y:abs(x-17)<3.6 and abs(y-22.2)<.6,metal,lambda x,y:.5)
    return i
def aljava(couro,pena='rubro',faixa='ouro'):
    i=Icone();a=math.radians(-63);ux,uy=math.cos(a),math.sin(a);ox,oy=9.5,28.5   # eixo do fundo (embaixo à esquerda) até a boca (em cima à direita)
    def uv(x,y):dx,dy=x-ox,y-oy;return dx*ux+dy*uy,-dx*uy+dy*ux   # ao longo, através
    # flechas: hastes e penas saindo da boca
    for k,(desl,comp) in enumerate(((-2.6,29.5),(0,31.5),(2.6,28))):
        i.forma(lambda x,y,d=desl,c=comp:17<uv(x,y)[0]<c-4 and abs(uv(x,y)[1]-d)<.7,'madeira',lambda x,y:.7)
        i.forma(lambda x,y,d=desl,c=comp:c-7.5<uv(x,y)[0]<c and abs(uv(x,y)[1]-d)<2.1-.2*(uv(x,y)[0]-(c-7.5)),pena,lambda x,y,d=desl:.75 if uv(x,y)[1]<d else .4)
    larg=lambda t:4.3+1.1*t/20
    i.forma(lambda x,y:0<=uv(x,y)[0]<=20 and abs(uv(x,y)[1])<=larg(uv(x,y)[0]),couro,lambda x,y:.62-.11*uv(x,y)[1]-.008*uv(x,y)[0]+(.08 if int(uv(x,y)[0]*1.3)%5==0 else 0))
    i.forma(lambda x,y:-1.6<=uv(x,y)[0]<0 and abs(uv(x,y)[1])<=larg(0)-.6-(-uv(x,y)[0])*.9,couro,lambda x,y:.3-.08*uv(x,y)[1])
    for t0 in (2.5,17.2):i.forma(lambda x,y,t0=t0:t0<=uv(x,y)[0]<=t0+1.9 and abs(uv(x,y)[1])<=larg(t0)+.4,faixa,lambda x,y:.62-.12*uv(x,y)[1])
    i.forma(lambda x,y:19.3<=uv(x,y)[0]<=20.6 and abs(uv(x,y)[1])<=larg(20)-.7,couro,lambda x,y:.12)
    # alça
    i.forma(lambda x,y:abs(math.hypot(x-6.5,y-13.5)-9.6)<.75 and x>9 and 6<y<24 and uv(x,y)[1]<-larg(max(0,min(20,uv(x,y)[0]))),couro,lambda x,y:.35)
    return i
# id do item no jogo e o desenho: a cor e o material seguem o nome (lugar ou chefe de origem) e o elemento do item.
ITENS=[('aljava-de-vigilmar',lambda:aljava('couro','rubro','aco')),('aljava-de-sylvaren',lambda:aljava('couro_verde','papel','ouro')),('aljava-de-azgarath',lambda:aljava('couro_brasa','sol','ouro')),('aljava-das-rupturas',lambda:aljava('couro_noite','roxo','aco')),
 ('grimorio-de-elarion',lambda:grimorio('couro','aco','azul')),('tomo-de-ossyr',lambda:grimorio('azul','aco','gelo')),('tomo-de-azgarath',lambda:grimorio('rubro','ouro','sol')),('codice-de-morvane',lambda:grimorio('roxo','aco','verde')),
 ('orbe-de-elarion',lambda:orbe('azul','aco')),('orbe-de-caelgard',lambda:orbe('gelo','aco')),('orbe-do-ladrao-de-almas',lambda:orbe('sombra','aco')),('orbe-de-solmere',lambda:orbe('sol','ouro'))]
if __name__=='__main__':
    ims=[f().imagem() for _,f in ITENS];o=Image.new('RGBA',(32*len(ims),32))
    for k,im in enumerate(ims):o.alpha_composite(im,(32*k,0))
    o.save('secundarios.png')
    if len(sys.argv)>1:
        ref=Image.open('/tmp/mig/itens.webp').convert('RGBA');p=Image.new('RGBA',(384,64),(60,54,50,255));p.alpha_composite(ref.crop((0,64,384,96)),(0,0));p.alpha_composite(o,(0,32));p.resize((384*3,64*3),Image.NEAREST).save(sys.argv[1])
