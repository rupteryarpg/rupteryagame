"""Ícones do aplicativo e do site, com o R do logotipo da entrada (o mesmo do launcher do PC).   python3 -I icone.py
Grava res/mipmap-* e res/drawable-nodpi/logo.webp, e ../web/arte/app/{toque,aba}.png (ícone do iPhone e da aba do navegador)."""
import os
from PIL import Image,ImageDraw,ImageFilter
A=os.path.dirname(os.path.abspath(__file__));W=os.path.join(A,'..','web','arte');L=Image.open(os.path.join(W,'entrada','rupterya.webp')).convert('RGBA')
S=4;m=Image.new('L',(L.width*S,L.height*S));ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in ((0,30),(258,30),(258,104),(247,118),(238,160),(222,190),(236,226),(262,262),(292,284),(322,296),(300,312),(180,300),(170,407),(0,407))],fill=255);m=m.resize(L.size,3)
R=Image.composite(L,Image.new('RGBA',L.size),m);R=R.crop(R.getbbox())
def fundo(n):
    g=Image.new('RGB',(n,n));d=ImageDraw.Draw(g)
    for y in range(n):t=y/n;d.line((0,y,n,y),fill=(round(38-20*t),round(50-28*t),round(98-52*t)))
    return g
def letra(n,parte):
    i=Image.new('RGBA',(n,n));z=min(n*parte/R.width,n*parte/R.height);r=R.resize((round(R.width*z),round(R.height*z)),3);p=((n-r.width)//2,(n-r.height)//2)
    s=Image.new('RGBA',(n,n));s.paste((0,0,0,170),(p[0]+n//85,p[1]+n//52),r.getchannel('A'));i.alpha_composite(s.filter(ImageFilter.GaussianBlur(n/72)));i.alpha_composite(r,p);return i
P=Image.open(os.path.join(A,'..','launcher','icone.png'))
for d,n in (('xhdpi',2),('xxhdpi',3),('xxxhdpi',4)):
    D=os.path.join(A,'res','mipmap-'+d);P.resize((48*n,48*n),3).save(os.path.join(D,'icone.png'))
    # Ícone que o celular recorta (círculo, gota): 108 dp, com o desenho dentro dos 66 dp do meio.
    letra(108*n,.5).save(os.path.join(D,'icone_frente.png'));fundo(108*n).save(os.path.join(D,'icone_fundo.png'))
L.resize((900,300),3).save(os.path.join(A,'res','drawable-nodpi','logo.webp'),quality=90)
os.makedirs(os.path.join(W,'app'),exist_ok=True);t=fundo(180).convert('RGBA');t.alpha_composite(letra(180,.74));t.convert('RGB').save(os.path.join(W,'app','toque.png'));P.resize((48,48),3).save(os.path.join(W,'app','aba.png'))
