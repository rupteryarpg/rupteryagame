"""Lado a lado: monstros do jogo e os novos, no tamanho real em tela (2 px por px do mundo) e ampliados."""
import json,base64,io,sys
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import goblin2,rato2,slime2
R=json.load(open('/tmp/arq2/ref.json'))
def quadro(u,k='idle',i=0):
    src=u[k];w=u['w'] if k=='idle' else u['aw'];h=u['h'] if k=='idle' else u['ah']
    im=Image.open(io.BytesIO(base64.b64decode(src.split(',')[1]))).convert('RGBA').crop((i*w,0,(i+1)*w,h))
    if u.get('mirror'):im=im.transpose(Image.FLIP_LEFT_RIGHT)
    return im,(w-u['ax'] if u.get('mirror') else u['ax']),u['foot'],u['scale']
lista=[('Kobold',*quadro(R['kob'])),('Lagarto',*quadro(R['liz'])),('Orc Xamã',*quadro(R['w_orc'])),('Diabrete',*quadro(R['w_imp'])),('Esqueleto',*quadro(R['w_skeleton'])),
 ('Ratazana',Image.fromarray(rato2.frame().rgba()),56,84,.72),('Slime',Image.fromarray(slime2.frame().rgba()),56,84,.85),('Goblin',Image.fromarray(goblin2.frame().rgba()),56,84,.72)]
Z=2*2  # tamanho de tela x2 para enxergar
cel=[]
for nome,im,ax,ft,esc in lista:
    bb=im.getbbox();z=Z*esc;w,h=im.size;big=im.resize((round(w*z),round(h*z)),Image.NEAREST)
    cel.append((nome,big,ax*z,ft*z,bb))
Y=330;x=30;o=Image.new('RGBA',(sum(80+c[1].getbbox()[2]-c[1].getbbox()[0] for c in cel)+60,Y+50),(98,112,102,255));d=ImageDraw.Draw(o)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
for nome,big,ax,ft,bb in cel:
    b=big.getbbox();o.alpha_composite(big,(round(x-b[0]),round(Y-ft)));d.text((x,Y+12),nome,font=f,fill=(255,240,190));x+=b[2]-b[0]+80
d.line((0,Y,o.width,Y),fill=(60,70,60,255),width=2)
o.save('/home/claude/work/entrega/Comparacao_bichos.png');print(o.size)
