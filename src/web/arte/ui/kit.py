# Kit visual de RPG em pixel art: molduras, tábuas, botões, nichos, moeda e ícones da loja.
# As cores vêm da madeira do próprio jogo (bancos e vigas das casas de Elarion). Tudo é desenhado em 1x e mostrado em 2x.
# Uso: python3 arte/ui/kit.py  → grava rpg-kit.css (variáveis CSS com as imagens) e arte/ui/previa.png
import base64, io, os, random
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__)); WEB=os.path.join(AQUI,'..','..')
def cor(h,a=255): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),a)
# madeira do jogo
CONT=cor('2a1513'); ESC=cor('41211d'); SOM=cor('5c3434'); MED2=cor('6d423a'); MED=cor('884f3b'); CLA=cor('97593e'); LUZ=cor('a97647'); BRI=cor('b2854c')
FER1=cor('c9cdd6'); FER2=cor('8a8e9c'); FER3=cor('4a4d5c')
OUR=[cor('fff2a8'),cor('f6cf5a'),cor('d99a2b'),cor('9a6220'),cor('5a3513')]
def novo(w,h,c=(0,0,0,0)): return Image.new('RGBA',(w,h),c)
def tabua(im,x0,y0,w,h,sem,pal=(SOM,MED2,MED,CLA,LUZ,BRI),borda=True,dens=1.0):
    """Tábua com veios horizontais, luz em cima e sombra embaixo, como os bancos da praça."""
    r=random.Random(sem); p=im.load(); so,m2,m,c,l,b=pal
    for y in range(h):
        base=c if y<h*0.45 else m
        for x in range(w): p[x0+x,y0+y]=base
    for _ in range(int(w*h/14*dens)):
        y=r.randrange(h); x=r.randrange(w); n=r.randint(3,9); t=r.random()
        k=l if (t<.35 and y<h*.6) else m2 if t<.75 else (b if y<h*.4 else so)
        for i in range(n): p[x0+(x+i)%w,y0+y]=k
    if borda and h>=3:
        for x in range(w): p[x0+x,y0]=l if (x*7+sem)%11 else b; p[x0+x,y0+h-1]=so
def parafuso(im,x,y):
    p=im.load(); p[x,y]=FER1; p[x+1,y]=FER2; p[x,y+1]=FER2; p[x+1,y+1]=FER3
def moldura():
    """Quadro de janela em 9 fatias: fatia de 9 px (6 de tábua + contorno + rebaixo)."""
    S=9; E=16; W=S*2+E; im=novo(W,W); p=im.load(); dentro=cor('1d0f0d')
    for y in range(W):
        for x in range(W): p[x,y]=dentro
    # quatro tábuas (cima, baixo, esquerda, direita)
    tabua(im,1,1,W-2,5,3); tabua(im,1,W-6,W-2,5,8)
    lado=novo(W-2,5); tabua(lado,0,0,W-2,5,5); im.paste(lado.rotate(90,expand=True),(1,1)); 
    lado2=novo(W-2,5); tabua(lado2,0,0,W-2,5,11); im.paste(lado2.rotate(270,expand=True),(W-6,1))
    tabua(im,6,1,W-12,5,3); tabua(im,6,W-6,W-12,5,8)
    # contornos de fora e de dentro
    for i in range(W):
        for (x,y) in ((i,0),(i,W-1),(0,i),(W-1,i)): p[x,y]=CONT
    for i in range(6,W-6):
        for (x,y) in ((i,6),(i,W-7),(6,i),(W-7,i)): p[x,y]=CONT
    for i in range(7,W-7): p[i,7]=cor('120807'); p[7,i]=cor('120807')   # sombra que a moldura joga para dentro
    for c in ((0,0),(W-1,0),(0,W-1),(W-1,W-1)): p[c]=(0,0,0,0)
    # cantoneiras de latão 8x8 com rebite
    def canto(cx,cy,fx,fy):
        for dy in range(8):
            for dx in range(8):
                if dx+dy>9: continue
                x=cx+(dx if fx>0 else -dx); y=cy+(dy if fy>0 else -dy)
                if (dx==0 and dy==0): continue
                borda= dx+dy==9 or dx==0 or dy==0
                k=OUR[4] if borda else OUR[1] if dx+dy<4 else OUR[2] if dx+dy<7 else OUR[3]
                p[x,y]=k
        bx=cx+(2 if fx>0 else -3); by=cy+(2 if fy>0 else -3)
        p[bx,by]=OUR[0]; p[bx+1,by]=OUR[1]; p[bx,by+1]=OUR[1]; p[bx+1,by+1]=OUR[4]
    canto(0,0,1,1); canto(W-1,0,-1,1); canto(0,W-1,1,-1); canto(W-1,W-1,-1,-1)
    return im
def moldura_fina():
    """Quadro fino (fatia 4) para janelas que se arrastam e para o HUD: contorno, 2 px de tábua, contorno."""
    S=4; E=16; W=S*2+E; im=novo(W,W); p=im.load()
    for y in range(W):
        for x in range(W): p[x,y]=cor('1d0f0d')
    for i in range(W):
        for (x,y) in ((i,0),(i,W-1),(0,i),(W-1,i),(i,3),(i,W-4),(3,i),(W-4,i)): p[x,y]=CONT
    r=random.Random(9)
    for i in range(1,W-1):
        v=BRI if r.random()<.25 else LUZ; e=SOM if r.random()<.3 else MED
        p[i,1]=v; p[i,2]=MED; p[i,W-3]=CLA; p[i,W-2]=e; p[1,i]=v; p[2,i]=MED; p[W-3,i]=CLA; p[W-2,i]=e
    for (x,y) in ((1,1),(W-3,1),(1,W-3),(W-3,W-3)):   # rebites de latão nos cantos
        p[x,y]=OUR[0]; p[x+1,y]=OUR[1]; p[x,y+1]=OUR[2]; p[x+1,y+1]=OUR[4]
    for c in ((0,0),(W-1,0),(0,W-1),(W-1,W-1)): p[c]=(0,0,0,0)
    return im
def fundo():
    """Lambril escuro do miolo das janelas (repete)."""
    w,h=48,32; im=novo(w,h); pal=(cor('1c0e0c'),cor('24130f'),cor('2b1815'),cor('301b17'),cor('382019'),cor('3d241c'))
    for i in range(4):
        tabua(im,0,i*8,w,8,20+i,pal,borda=False,dens=.8)
        p=im.load()
        for x in range(w): p[x,i*8+7]=cor('160a09'); p[x,i*8]=cor('3a221b') if (x+i*5)%9 else cor('43281f')
        sx=(i*19+7)%w
        for y in range(1,7): p[sx,i*8+y]=cor('160a09')
    return im
def faixa():
    """Tábua clara para cabeçalhos (repete na horizontal)."""
    w,h=48,16; im=novo(w,h); tabua(im,0,0,w,h-2,31,dens=.45); p=im.load()
    for x in range(w): p[x,h-2]=ESC; p[x,h-1]=CONT
    return im
def nicho(clara=False):
    """Rebaixo (9 fatias, fatia 4): lista, linha de item, campo de texto."""
    w=12; im=novo(w,w); p=im.load()
    corpo=cor('3a221c') if clara else cor('170c0a'); alto=cor('120807'); lab=cor('55322a'); 
    for y in range(w):
        for x in range(w): p[x,y]=corpo
    if clara:
        tabua(im,1,1,w-2,w-2,44,(cor('2a1612'),cor('32201a'),cor('3a221c'),cor('40261f'),cor('4a2c23'),cor('523228')),borda=False,dens=.7)
        for i in range(w): p[i,0]=cor('5a372c'); p[i,w-1]=cor('1a0c0a'); p[0,i]=cor('4a2c23'); p[w-1,i]=cor('24120f')
    else:
        for i in range(w): p[i,0]=alto; p[0,i]=alto; p[i,1]=cor('100706'); p[i,w-1]=lab; p[w-1,i]=cor('3a211c')
    for c in ((0,0),(w-1,0),(0,w-1),(w-1,w-1)): p[c]=(0,0,0,0)
    return im
def botao(pal,estado,sem):
    """Botão em 9 fatias (20x16, fatia 6). pal=(contorno,sombra,corpo2,corpo,luz,brilho)."""
    w,h=20,16; im=novo(w,h); p=im.load(); ct,so,c2,c1,lu,br=pal
    ap=estado=='apertado'; top=2 if ap else 0; alt=h-2
    for y in range(top,top+alt):
        for x in range(w): p[x,y]=ct
    for y in range(top+1,top+alt-1):
        for x in range(1,w-1): p[x,y]=c1 if y<top+alt*0.5 else c2
    for x in range(1,w-1): p[x,top+1]=br if not ap else c2; p[x,top+alt-2]=so
    for y in range(top+1,top+alt-1): p[1,y]=lu if not ap else c2; p[w-2,y]=so
    for c in ((0,top),(w-1,top),(0,top+alt-1),(w-1,top+alt-1)): p[c]=(0,0,0,0)
    if not ap:    # degrau embaixo: o botão tem altura
        for x in range(1,w-1): p[x,h-2]=ct; p[x,h-1]=cor('000000',70)
        for x in range(1,w-1): p[x,h-3]=so
        p[0,h-2]=(0,0,0,0); p[w-1,h-2]=(0,0,0,0)
    return im
def clarear(pal,k): 
    f=lambda c: tuple(min(255,int(v+(255-v)*k)) if k>0 else int(v*(1+k)) for v in c[:3])+(255,)
    return (pal[0],)+tuple(f(c) for c in pal[1:])
MADEIRA=(CONT,SOM,MED,CLA,LUZ,BRI)
OURO=(cor('3a2410'),OUR[3],OUR[2],OUR[1],cor('fbe08a'),OUR[0])
VERDE=(cor('14251a'),cor('2c5a35'),cor('3f7d44'),cor('57a052'),cor('86c56a'),cor('b6e58c'))
RUBRO=(cor('2a0f10'),cor('6e1f23'),cor('9a2c2c'),cor('c0443a'),cor('e2705a'),cor('f6a488'))
CINZA=(cor('231a18'),cor('3a302d'),cor('4a403c'),cor('574c47'),cor('64584f'),cor('6e6258'))
def moeda():
    m=["..oooo...",".oAAABo..","oABBBBCo.","oABAACCo.","oABABCCo.","oABBCCDo.","oBCCCDDo.",".oCDDDo..","..oooo..."]
    k={'o':OUR[4],'A':OUR[0],'B':OUR[1],'C':OUR[2],'D':OUR[3]}; im=novo(9,9); p=im.load()
    for y,l in enumerate(m):
        for x,ch in enumerate(l):
            if ch in k: p[x,y]=k[ch]
    return im
def de_mapa(linhas,pal):
    im=novo(len(linhas[0]),len(linhas)); p=im.load()
    for y,l in enumerate(linhas):
        for x,ch in enumerate(l):
            if ch in pal: p[x,y]=pal[ch]
    return im
def frasco(liq):
    """Frasco de poção 16x16. liq=(escuro,médio,claro,brilho)."""
    m=["................",
       "......oooo......",
       "......oRRo......",
       ".....oooooo.....",
       "......oggo......",
       "......oggo......",
       ".....ogggwo.....",
       "....ogggggwo....",
       "...obbbbbbbbo...",
       "..obcccccccwbo..",
       "..obccccccccbo..",
       "..obcdcccccabo..",
       "..obccccccaabo..",
       "...obbbbaaabo...",
       "....oooooooo....",
       "................"]
    pal={'o':cor('1a1214'),'R':cor('b98052'),'g':cor('b7d6dc',235),'w':cor('ffffff'),'b':liq[1],'c':liq[2],'d':liq[3],'a':liq[0]}
    return de_mapa(m,pal)
def bigorna():
    m=["................",
       "................",
       "................",
       "..oooooooooooo..",
       ".oLLLLLLLLLLMMo.",
       ".oLMMMMMMMMMMDo.",
       "..ooMMMMMMMDoo..",
       "....oMMMMMDo....",
       ".....oMMMDo.....",
       ".....oMMMDo.....",
       "....oLMMMMDo....",
       "...oLMMMMMMDo...",
       "...oMMMMMMDDo...",
       "...oooooooooo...",
       "................",
       "................"]
    return de_mapa(m,{'o':cor('15161c'),'L':FER1,'M':FER2,'D':FER3})
def placa_titulo():
    """Plaquinha clara para preços e selos (9 fatias, fatia 4)."""
    w=12; im=novo(w,w); tabua(im,0,0,w,w,61); p=im.load()
    for i in range(w): p[i,0]=CONT; p[i,w-1]=CONT; p[0,i]=CONT; p[w-1,i]=CONT
    for i in range(1,w-1): p[i,1]=BRI; p[i,w-2]=SOM
    for c in ((0,0),(w-1,0),(0,w-1),(w-1,w-1)): p[c]=(0,0,0,0)
    return im
def casa_item():
    """Casa de item (9 fatias, fatia 4): aro de latão e fundo escuro."""
    w=14; im=novo(w,w); p=im.load()
    for y in range(w):
        for x in range(w): p[x,y]=cor('140b0a')
    for i in range(w): p[i,0]=OUR[4]; p[i,w-1]=OUR[4]; p[0,i]=OUR[4]; p[w-1,i]=OUR[4]
    for i in range(1,w-1): p[i,1]=OUR[2]; p[1,i]=OUR[2]; p[i,w-2]=OUR[3]; p[w-2,i]=OUR[3]
    for i in range(2,w-2): p[i,2]=cor('0b0605'); p[2,i]=cor('0b0605')
    p[1,1]=OUR[0]
    for c in ((0,0),(w-1,0),(0,w-1),(w-1,w-1)): p[c]=(0,0,0,0)
    return im
def uri(im):
    b=io.BytesIO(); im.save(b,'PNG'); return 'url(data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()+')'
def main():
    pecas={'moldura':moldura(),'moldura-fina':moldura_fina(),'fundo':fundo(),'faixa':faixa(),'nicho':nicho(),'linha':nicho(True),'selo':placa_titulo(),'casa':casa_item(),'moeda':moeda(),
           'pocao-vida':frasco((cor('7a1420'),cor('b3202a'),cor('e2463c'),cor('ff9a84'))),'pocao-mana':frasco((cor('1d2f8a'),cor('2a52c4'),cor('4a8cf0'),cor('a6dcff'))),'bigorna':bigorna()}
    for nome,pal in (('madeira',MADEIRA),('ouro',OURO),('verde',VERDE),('rubro',RUBRO)):
        pecas['bt-'+nome]=botao(pal,'normal',7); pecas['bt-'+nome+'-luz']=botao(clarear(pal,.16),'normal',7); pecas['bt-'+nome+'-ap']=botao(clarear(pal,-.12),'apertado',7)
    pecas['bt-off']=botao(CINZA,'normal',7)
    css='/* Gerado por arte/ui/kit.py — não edite à mão. */\n:root{\n'+''.join(' --rk-%s:%s;\n'%(k,uri(v)) for k,v in pecas.items())+'}\n'
    open(os.path.join(WEB,'rpg-kit.css'),'w').write(css)
    # prévia
    Z=4; W=sum(v.width for v in pecas.values())+4*len(pecas); pv=novo(W*Z//2+8,60*Z,cor('2b1815')); x=4
    alt=0
    for i,(k,v) in enumerate(pecas.items()):
        if x+v.width*Z>pv.width: x=4; alt+=50*Z//2+8
        pv.alpha_composite(v.resize((v.width*Z,v.height*Z),Image.NEAREST),(x,4+alt)); x+=v.width*Z+8
    pv.save(os.path.join(AQUI,'previa.png')); print(len(css),'bytes de CSS;',len(pecas),'peças')
main()
