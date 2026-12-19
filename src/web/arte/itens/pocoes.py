# Poções média e grande: remodeladas das próprias poções do jogo (folha de itens, linha 13: vida na coluna 0, mana na 1).
# Média: o mesmo frasco com anel de ouro no gargalo e rótulo creme. Grande: o corpo alargado, anel e tampa de ouro e brilho.
# Uso: python3 arte/itens/pocoes.py folha.png saida.png  → 4 ícones 32x32 lado a lado: vida média, vida grande, mana média, mana grande
import sys
from PIL import Image
CONTORNO=(14,9,28,255)
OURO=[(92,52,14),(160,98,24),(222,160,48),(255,214,96),(255,244,190)]
CREME=[(122,92,64),(186,152,108),(226,204,160),(250,238,206)]
def mascara(im):return {(x,y) for y in range(32) for x in range(32) if im.getpixel((x,y))[3]}
def recontorna(im):
    m=mascara(im);out=im.copy()
    for (x,y) in m:
        borda=any((x+dx,y+dy) not in m for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))
        if borda:out.putpixel((x,y),CONTORNO)
        elif im.getpixel((x,y))==CONTORNO:
            # contorno que ficou dentro do corpo depois de esticar: pega a cor do vizinho de dentro
            for dx in (1,-1,2,-2,3,-3):
                q=(x+dx,y)
                if q in m and im.getpixel(q)!=CONTORNO:out.putpixel((x,y),im.getpixel(q));break
    return out
def pinta(im,linhas,rampa,cond=lambda x,y:True):
    m=mascara(im);xs=[x for (x,y) in m if y in linhas]
    if not xs:return im
    x0,x1=min(xs),max(xs)
    for (x,y) in m:
        if y in linhas and im.getpixel((x,y))!=CONTORNO and cond(x,y):
            t=1-(x-x0)/max(1,x1-x0)            # luz da esquerda
            if y==min(linhas):t+=.25
            if y==max(linhas):t-=.3
            k=max(0,min(len(rampa)-1,round(t*(len(rampa)-1))))
            im.putpixel((x,y),rampa[k]+(255,))
    return im
def media(src):
    im=src.copy()
    pinta(im,range(9,11),OURO)                      # anel no gargalo
    pinta(im,range(18,22),CREME)                    # rótulo
    cor=src.getpixel((15,24))                       # gota da cor da poção no rótulo
    for x,y in ((15,19),(16,19),(15,20),(16,20),(16,18)):im.putpixel((x,y),cor)
    return recontorna(im)
def grande(src):
    im=Image.new('RGBA',(32,32))
    for y in range(32):
        for x in range(32):
            if y<12:sx=x
            else:sx=round(16+(x-16)/1.3)
            if 0<=sx<32:im.putpixel((x,y),src.getpixel((sx,y)))
    im=recontorna(im)
    pinta(im,range(1,4),OURO)                       # tampa de ouro
    pinta(im,range(9,11),OURO)
    pinta(im,range(13,15),OURO)                     # ombro do frasco
    for x,y,c in ((9,17,(255,255,255)),(10,17,(255,255,255)),(9,18,(255,255,255)),(10,16,(255,244,220)),(8,17,(255,244,220))):
        if im.getpixel((x,y))[3]:im.putpixel((x,y),c+(255,))
    return recontorna(im)
if __name__=='__main__':
    folha=Image.open(sys.argv[1]).convert('RGBA')
    vida=folha.crop((0,13*32,32,14*32));mana=folha.crop((32,13*32,64,14*32))
    o=Image.new('RGBA',(128,32))
    for k,im in enumerate((media(vida),grande(vida),media(mana),grande(mana))):o.alpha_composite(im,(32*k,0))
    o.save(sys.argv[2])
