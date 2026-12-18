# Monge: converte as folhas do pacote "Monk 2D Pixel Art" (licença em fonte/License.txt: uso livre em jogos, sem revenda como asset)
# no formato dos heróis do jogo e grava sprites-monk.js. Uso: python3 arte/monge/exporta.py
import base64, io, json, os
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__)); W,H=142,80
ANIMS={'idle':'IDLE','walk':'RUN','attack':'ATTACK 1','attack2':'ATTACK 2','queda':'ATTACK 3','sopro':'SPECIAL ATTACK','dash':'DASH','guarda':'BLOCK','hurt':'HURT','death':'DEATH'}
def uri(im,fmt='WEBP'):
    b=io.BytesIO(); im.save(b,fmt,lossless=True,quality=100,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
anims={}
for k,f in ANIMS.items():
    im=Image.open(os.path.join(AQUI,'fonte',f+'.png')).convert('RGBA'); assert im.width%W==0 and im.height==H,f
    anims[k]={'n':im.width//W,'w':W,'h':H,'src':uri(im)}
idle=Image.open(os.path.join(AQUI,'fonte','IDLE.png')).convert('RGBA').crop((0,0,W,H))
# eixo do corpo: média das colunas com a cor do manto (laranja), para o cajado não puxar o centro
px=idle.load(); xs=[x for x in range(W) for y in range(H) if px[x,y][3]>200 and px[x,y][0]>170 and px[x,y][1]<140 and px[x,y][2]<90]
ax=round(sum(xs)/len(xs)); bb=idle.getbbox(); foot=bb[3]
kit={'monk':{'w':W,'foot':foot,'ax':ax,'height':foot-bb[1],'width':24,'scale':1.3,'mirror':False,'lift':0,'four':False,'portrait':[ax-11,bb[1]-6,22],'anims':anims}}
po=Image.open(os.path.join(AQUI,'fonte','Dust_effect.png')).convert('RGBA')
open(os.path.join(AQUI,'..','..','sprites-monk.js'),'w').write(' const monkKit='+json.dumps(kit,separators=(',',':'))+';\n const monkPoeira='+json.dumps({'n':po.width//16,'w':16,'h':16,'src':uri(po)},separators=(',',':'))+';\n')
print('eixo',ax,'pé',foot,'altura',foot-bb[1],'retrato',kit['monk']['portrait'],{k:v['n'] for k,v in anims.items()})
