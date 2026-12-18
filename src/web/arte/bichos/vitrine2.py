"""Vitrine para aprovação: no chão do jogo e no tamanho real (2 px de tela por px do mundo)."""
import sys
sys.path.insert(0,'/home/claude/rupteryagame/src/web/arte/arqueiro')
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import goblin2,rato2,slime2
fundo=Image.open('/tmp/arq2/padir-0.png').convert('RGBA').crop((190,450,1010,650))
def cola(o,rgba,ax,foot,esc,x,y,sombra):
    d=ImageDraw.Draw(o,'RGBA');d.ellipse((x-sombra[0]*2,y-sombra[1]*2,x+sombra[0]*2,y+sombra[1]*2),fill=(0x24,0x2b,0x22,0x66))
    im=Image.fromarray(rgba);Z=2*esc;w,h=im.size;im=im.resize((round(w*Z),round(h*Z)),0);o.alpha_composite(im,(round(x-ax*Z),round(y-foot*Z)))
o=fundo.copy();Y=152
import anima
el=anima.idle()[0].a
cola(o,anima.rig.RGB[el],anima.AX,anima.FOOT,.8333,48,Y,(13,5))
cola(o,rato2.frame().rgba(),56,84,.72,150,Y,(16,4))
cola(o,slime2.frame().rgba(),56,84,.85,262,Y,(15,4))
cola(o,slime2.frame(cor='azul',fase=2).rgba(),56,84,.85,358,Y,(15,4))
cola(o,goblin2.frame().rgba(),56,84,.72,450,Y,(10,4))
o=o.resize((o.width*2,o.height*2),0)
d=ImageDraw.Draw(o);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
for x,t in ((48,'Arqueiro'),(150,'Ratazana'),(262,'Slime'),(358,'Slime azul'),(450,'Goblin')):
    w=d.textlength(t,font=f);d.text((x*2-w/2,Y*2+20),t,font=f,fill=(255,240,190),stroke_width=3,stroke_fill=(20,24,20))
o.save('/home/claude/work/entrega/Bichos_iniciais_visual_v2.png');print(o.size)
