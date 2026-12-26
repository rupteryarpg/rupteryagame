"""Ícone do launcher: o R do logotipo da entrada numa placa azul-noite com filete de ouro.   python3 -I icone.py   grava icone.png e icone.ico"""
import os
from PIL import Image,ImageDraw,ImageFilter
A=os.path.dirname(os.path.abspath(__file__));L=Image.open(os.path.join(A,'..','web','arte','entrada','rupterya.webp')).convert('RGBA')
S=4;m=Image.new('L',(L.width*S,L.height*S));ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in ((0,30),(258,30),(258,104),(247,118),(238,160),(222,190),(236,226),(262,262),(292,284),(322,296),(300,312),(180,300),(170,407),(0,407))],fill=255);m=m.resize(L.size,3)
R=Image.composite(L,Image.new('RGBA',L.size),m);R=R.crop(R.getbbox())
N=512;I=Image.new('RGBA',(N,N));d=ImageDraw.Draw(I)
d.rounded_rectangle((6,6,N-7,N-7),92,fill=(58,34,12,255));d.rounded_rectangle((14,14,N-15,N-15),86,fill=(222,168,66,255));d.rounded_rectangle((30,30,N-31,N-31),72,fill=(58,34,12,255))
G=Image.new('RGBA',(N,N));g=ImageDraw.Draw(G)
for y in range(N):
    t=y/N;g.line((0,y,N,y),fill=(round(38-20*t),round(50-28*t),round(98-52*t),255))
k=Image.new('L',(N,N));ImageDraw.Draw(k).rounded_rectangle((38,38,N-39,N-39),66,fill=255);I.paste(G,(0,0),k)
z=min(404/R.width,388/R.height);R=R.resize((round(R.width*z),round(R.height*z)),3);p=((N-R.width)//2+2,(N-R.height)//2)
s=Image.new('RGBA',(N,N));s.paste((0,0,0,170),(p[0]+6,p[1]+10),R.getchannel('A'));I.alpha_composite(s.filter(ImageFilter.GaussianBlur(7)));I.alpha_composite(R,p)
I=I.resize((256,256),3);I.save(os.path.join(A,'icone.png'));I.save(os.path.join(A,'icone.ico'),sizes=[(t,t) for t in (16,20,24,32,40,48,64,128,256)])
