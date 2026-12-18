# Ícones 32x32 dos itens do Monge (bastões e contas de oração) e da Clériga (cetros, báculos e relicários),
# no mesmo padrão dos secundários: contorno escuro, luz de cima à esquerda, 4 a 5 tons por material.
# Uso: python3 arte/itens/herois.py [prévia.png]  → grava arte/itens/herois.png
import sys,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from secundarios import Icone,RAMPAS
from PIL import Image
RAMPAS.update({'bambu':['2c3a12','4f6a1c','7d9a2c','b3c84a','e4f08a'],'ferro':['1c2030','3a4258','5c6a84','8a9ab4','c4d0e0'],'prata':['3a4658','6a7a90','9eb0c4','d4e0ec','ffffff'],
 'jade':['0c3a2e','14705a','2aa884','6adcb0','c8ffe6'],'brasa':['4a0d0a','9a1e10','e04a16','ffa030','fff0a0']})
def haste(i,a,b,w,mat,t0=0,t1=1):
    ax,ay=a;bx,by=b;L=math.hypot(bx-ax,by-ay);ux,uy=(bx-ax)/L,(by-ay)/L
    def uv(x,y):dx,dy=x-ax,y-ay;return (dx*ux+dy*uy)/L,(-dx*uy+dy*ux)
    i.forma(lambda x,y:t0<=uv(x,y)[0]<=t1 and abs(uv(x,y)[1])<=w/2,mat,lambda x,y:.62-.28*uv(x,y)[1]/w+(.1 if int(uv(x,y)[0]*L*.7)%4==0 else 0))
    return uv
def bastao(madeira,ponta='ouro',faixa=None,joia=None,nos=False):
    i=Icone();a,b=(5.5,27.5),(26.5,4.5);uv=haste(i,a,b,2.6,madeira)
    for t0,t1 in ((0,.1),(.9,1)):haste(i,a,b,3.8,ponta,t0,t1)
    if faixa:
        for t0 in (.3,.62):haste(i,a,b,3.4,faixa,t0,t0+.07)
    if nos:
        for t0 in (.2,.42,.58,.8):haste(i,a,b,3.2,madeira,t0,t0+.035)
    if joia:
        for (cx,cy) in (b,a):i.forma(lambda x,y,cx=cx,cy=cy:(x-cx)**2+(y-cy)**2<=2.6**2,joia,lambda x,y,cx=cx,cy=cy:.95 if (x-cx+.8)**2+(y-cy+.8)**2<1 else .55-.08*(x-cx)-.08*(y-cy))
    return i
def contas(cor,fecho='ouro',borla='rubro'):
    i=Icone();cx,cy,r=16,13.5,9
    for k in range(14):
        ang=math.pi*2*k/14;px,py=cx+math.cos(ang)*r,cy+math.sin(ang)*r*.92;rr=2.3 if k%7 else 2.9
        i.forma(lambda x,y,px=px,py=py,rr=rr:(x-px)**2+(y-py)**2<=rr*rr,cor if k%7 else fecho,lambda x,y,px=px,py=py:.95 if (x-px+.7)**2+(y-py+.8)**2<.7 else .55-.12*(x-px)-.12*(y-py))
    i.forma(lambda x,y:abs(x-16)<1 and 22<y<26,fecho,lambda x,y:.6)
    i.forma(lambda x,y:abs(x-16)<2.6-(y-26)*.1 and 26<=y<30.5,borla,lambda x,y:.7-.1*(x-14))
    return i
def cetro(cabo,cabeca,joia,forma='orbe'):
    i=Icone();a,b=(8,28),(21,9);haste(i,a,b,2.4,cabo);haste(i,a,b,3.6,cabeca,0,.1);haste(i,a,b,3.4,cabeca,.72,.8)
    cx,cy=23,7
    if forma=='orbe':
        i.forma(lambda x,y:abs(math.hypot(x-cx,y-cy)-5.6)<1.1,cabeca,lambda x,y:.7-.05*(x-cx)-.06*(y-cy))
        i.forma(lambda x,y:(x-cx)**2+(y-cy)**2<=4.2**2,joia,lambda x,y:.97 if (x-cx+1.4)**2+(y-cy+1.5)**2<1.6 else .55-.07*(x-cx)-.08*(y-cy))
    elif forma=='sol':
        for k in range(8):
            ang=math.pi*2*k/8;i.forma(lambda x,y,ang=ang:abs(-(x-cx)*math.sin(ang)+(y-cy)*math.cos(ang))<1.1 and 3.5<(x-cx)*math.cos(ang)+(y-cy)*math.sin(ang)<7.6,cabeca,lambda x,y:.75-.04*(x-cx)-.05*(y-cy))
        i.forma(lambda x,y:(x-cx)**2+(y-cy)**2<=4.4**2,joia,lambda x,y:.97 if (x-cx+1.4)**2+(y-cy+1.5)**2<1.8 else .6-.07*(x-cx)-.08*(y-cy))
    else:  # maça de gomos
        for dx,dy in ((-4.4,0),(4.4,0),(0,-4.4),(0,4.4)):i.forma(lambda x,y,dx=dx,dy=dy:(x-cx-dx)**2+(y-cy-dy)**2<=2.5**2,cabeca,lambda x,y:.7-.05*(x-cx)-.06*(y-cy))
        i.forma(lambda x,y:(x-cx)**2+(y-cy)**2<=4.6**2,cabeca,lambda x,y:.75-.06*(x-cx)-.07*(y-cy))
        i.forma(lambda x,y:(x-cx)**2+(y-cy)**2<=2**2,joia,lambda x,y:.9 if x<cx else .6)
    return i
def relicario(metal,luz,alca='ouro'):
    i=Icone()
    i.forma(lambda x,y:abs(math.hypot(x-16,y-8)-4)<.9 and y<9,alca,lambda x,y:.6)
    i.forma(lambda x,y:abs(x-16)<=8-(11-y)*1.3 and 8<=y<11,metal,lambda x,y:.75-.04*(x-12))
    i.forma(lambda x,y:abs(x-16)<=8 and 11<=y<=25,metal,lambda x,y:.6-.035*(x-10)-.01*(y-11))
    i.forma(lambda x,y:abs(x-16)<=5.2 and 13<=y<=23,luz,lambda x,y:.98 if (x-15)**2+(y-17)**2<5 else .75-.05*abs(x-15.5)-.04*abs(y-17.5))
    i.forma(lambda x,y:abs(x-16)<.7 and 13<=y<=23,metal,lambda x,y:.45);i.forma(lambda x,y:abs(y-18)<.7 and abs(x-16)<=5.2,metal,lambda x,y:.45)
    i.forma(lambda x,y:abs(x-16)<=9.5 and 25<y<=27.6,metal,lambda x,y:.4-.02*(x-8));return i
ITENS=[('bastao-de-freixo',lambda:bastao('madeira','aco')),('bastao-de-bambu',lambda:bastao('bambu','ouro',nos=True)),('cajado-dos-peregrinos',lambda:bastao('madeira','ouro','papel','sol')),
 ('bastao-de-kharveth',lambda:bastao('ferro','aco','ouro')),('bastao-de-azgarath',lambda:bastao('couro_brasa','ouro','rubro','brasa')),('bastao-das-rupturas',lambda:bastao('couro_noite','aco','roxo','sombra')),
 ('contas-de-elarion',lambda:contas('madeira','ouro','rubro')),('contas-de-caelgard',lambda:contas('gelo','prata','azul')),
 ('cetro-das-novicas',lambda:cetro('madeira','aco','papel','maca')),('cetro-de-hera',lambda:cetro('bambu','ouro','jade','orbe')),('cetro-das-mares',lambda:cetro('prata','aco','gelo','orbe')),
 ('baculo-dos-vigias',lambda:cetro('ferro','ouro','azul','maca')),('baculo-da-aurora',lambda:cetro('papel','ouro','sol','sol')),('lumenar',lambda:cetro('prata','sol','gelo','sol')),
 ('relicario-de-elarion',lambda:relicario('aco','sol')),('relicario-da-aurora',lambda:relicario('ouro','gelo'))]
if __name__=='__main__':
    ims=[f().imagem() for _,f in ITENS];o=Image.new('RGBA',(32*len(ims),32))
    for k,im in enumerate(ims):o.alpha_composite(im,(32*k,0))
    o.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'herois.png'))
    if len(sys.argv)>1:
        ref=Image.open('/tmp/mig/folha_atual.webp').convert('RGBA');p=Image.new('RGBA',(32*len(ims),64),(47,47,47,255));p.alpha_composite(ref.crop((0,0,384,32)),(0,0));p.alpha_composite(o,(0,32));p.resize((p.width*3,64*3),Image.NEAREST).save(sys.argv[1])
