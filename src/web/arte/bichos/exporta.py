"""Gera ../../sprites-bichos.js (bichosKit: um kit por bicho, no formato dos pacotes) e confere paleta e bordas."""
import io,json,base64,os,sys
import numpy as np
from PIL import Image
from anima import BICHOS
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
kit={};FR={}
for k,(faz,esc,ritmo) in BICHOS.items():
    A=faz();FR[k]=A;an={};t0=A['idle'][0];W,H=t0.W,t0.H
    for nome,fr in A.items():
        s=Image.new('RGBA',(W*len(fr),H))
        for i,t in enumerate(fr):
            assert not (t.a[0].any() or t.a[-1].any() or t.a[:,0].any() or t.a[:,-1].any()),(k,nome,i,'encosta na borda')
            s.paste(Image.fromarray(t.rgba()),(i*W,0))
        b=io.BytesIO();s.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
        back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(s);m=src[...,3]>0
        assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
        an[nome]={'n':len(fr),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
    ys,xs=np.nonzero(t0.a);alt=int(t0.FOOT-ys.min());larg=int(xs.max()-xs.min()+1)
    kit[k]={'w':W,'foot':t0.FOOT,'ax':t0.AX,'height':alt,'width':larg,'scale':esc,'mirror':False,'four':False,'ritmo':ritmo,'anims':an}
    print(k,'altura',alt,'largura',larg,'bytes',sum(len(a['src']) for a in an.values()))
if '--so-previa' not in sys.argv:
    open(D+'sprites-bichos.js','w').write(' const bichosKit='+json.dumps(kit,separators=(',',':'))+';\n')
# prévia animada
from PIL import ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
NOME={'idle':'Parado','walk':'Andando','attack':'Ataque','hurt':'Dano','death':'Morte'};ordem=[('idle',7,2),('walk',10,3),('attack',11,3),('hurt',9,2),('death',8,1)]
Z=4;cw,ch=100,62;ks=list(BICHOS);fs=[];du=[]
for est,fps,rep in ordem:
    n=len(FR[ks[0]][est])
    for r in range(rep):
        for i in range(n):
            o=Image.new('RGBA',(cw*len(ks)*Z,ch*Z+34),(92,124,84,255))
            for c,k in enumerate(ks):
                t=FR[k][est][i];im=Image.fromarray(t.rgba()).crop((6,30,106,92)).resize((cw*Z,ch*Z),Image.NEAREST);o.alpha_composite(im,(c*cw*Z,34))
            ImageDraw.Draw(o).text((12,6),NOME[est],font=f,fill=(255,240,190),stroke_width=2,stroke_fill=(20,30,20))
            fs.append(o.convert('P',palette=Image.ADAPTIVE,colors=64));du.append(round(1000/fps/10)*10)
    if est=='death':du[-1]=1100
fs[0].save('/home/claude/work/entrega/Bichos_iniciais_animacoes.gif',save_all=True,append_images=fs[1:],duration=du,loop=0)
print(len(fs),'quadros')
