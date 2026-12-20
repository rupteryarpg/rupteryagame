"""Slimes do pacote Craftpix "Free Slime Sprite Sheets" (licença Craftpix, uso em jogo): verde = w_slime, azul = w_slime_azul.
Uso: python3 -I arte/bichos/slimes.py <pasta do pacote descompactado>
Recorta cada quadro de 128 px para o formato dos bichos (112 × 96, pé em 84, eixo em 56), grava slimes.json e troca os dois
slimes em ../../sprites-bichos.js. O exporta.py junta slimes.json ao kit, então rodar o exportador de novo mantém estes slimes.
O pacote original fica fora do Git."""
import io,os,sys,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
PACOTE=sys.argv[1]
W,H,FOOT,AX=112,96,84,56;SRC_FOOT,SRC_AX=128,61
ANIMS={'idle':'Idle','walk':'Walk','attack':'Attack_1','hurt':'Hurt','death':'Dead'}
SLIMES={'w_slime':('Green_Slime',.75),'w_slime_azul':('Blue_Slime',.82)}
RITMO=[.6,3]   # duração do Attack_1 e o quadro em que o tentáculo encosta
def arquivo(pasta,nome):
    for f in os.listdir(os.path.join(PACOTE,pasta)):
        if f.lower()==nome.lower()+'.png':return os.path.join(PACOTE,pasta,f)
    raise SystemExit('falta '+pasta+'/'+nome)
def quadros(caminho):
    im=Image.open(caminho).convert('RGBA');n=im.width//128;out=[]
    for i in range(n):
        q=Image.new('RGBA',(W,H));q.alpha_composite(im.crop((i*128,0,i*128+128,128)),(AX-SRC_AX,FOOT-SRC_FOOT))
        a=np.asarray(q);assert not(a[0,:,3].any() or a[-1,:,3].any() or a[:,0,3].any() or a[:,-1,3].any()),(caminho,i,'encosta na borda')
        out.append(q)
    return out
kit={}
for k,(pasta,esc) in SLIMES.items():
    an={}
    for nome,arq in ANIMS.items():
        fr=quadros(arquivo(pasta,arq));s=Image.new('RGBA',(W*len(fr),H))
        for i,q in enumerate(fr):s.paste(q,(i*W,0))
        b=io.BytesIO();s.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
        back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(s);m=src[...,3]>0
        assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
        an[nome]={'n':len(fr),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
    a0=np.asarray(quadros(arquivo(pasta,'Idle'))[0]);ys,xs=np.nonzero(a0[...,3])
    kit[k]={'w':W,'foot':FOOT,'ax':AX,'height':int(FOOT-ys.min()),'width':int(xs.max()-xs.min()+1),'scale':esc,'mirror':False,'four':False,'lift':0,'ritmo':RITMO,'anims':an}
    print(k,'altura',kit[k]['height'],'largura',kit[k]['width'],'bytes',sum(len(a['src']) for a in an.values()))
json.dump(kit,open(os.path.join(AQUI,'slimes.json'),'w'),separators=(',',':'))
# troca os dois slimes no kit já gerado
js=os.path.join(RAIZ,'sprites-bichos.js');t=open(js).read();ini=t.index('{');todo=json.loads(t[ini:t.rindex('}')+1])
todo.update(kit);open(js,'w').write(' const bichosKit='+json.dumps(todo,separators=(',',':'))+';\n')
