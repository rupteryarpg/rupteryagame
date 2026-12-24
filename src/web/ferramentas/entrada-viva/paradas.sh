# fotos do próprio desenho no instante zero: as pinturas paradas da entrada
export NODE_PATH=$(npm root -g)
node quadro.cjs 1920 1080 "0" /tmp/dt >/dev/null 2>&1; node quadro.cjs 1000 2600 "0" /tmp/alto 390 >/dev/null 2>&1
sed "s/if(op.vista)vista=op.vista;/if(op.vista){vista=[0,9000,1,1];baixo=op.vista;perto=370;}/" entrada-viva.js > ev-baixo.js; sed 's/entrada-viva.js/ev-baixo.js/' teste.html > teste-baixo.html; sed 's#/teste.html#/teste-baixo.html#' quadro.cjs > quadro-b.cjs
node quadro-b.cjs 1240 900 "0" /tmp/baixo 390 "390,185,1240,900" >/dev/null 2>&1
python3 - <<'E'
import numpy as np,os
from PIL import Image
R='/home/claude/rupteryarpg/rupteryagame/src/web/arte/entrada/';B=np.array([4,10,21.]);T=18
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Image.open('/tmp/dt_0.jpg').resize((1672,940),Image.LANCZOS).save(R+'caverna.webp',quality=80,method=6)
def sem(a,al):return np.where(al>.12,(a-B*(1-al))/np.maximum(al,.12),a)
a=np.asarray(Image.open('/tmp/alto_0.jpg').convert('RGB')).astype(np.float32);h=int(1000*(1015-T)/1240);a=a[:h];y=T+np.arange(h)*1.24;al=ss(1010,800,y)[:,None,None]
Image.fromarray(np.dstack([sem(a,al).clip(0,255),np.repeat(al[...,0]*255,1000,1)]).astype(np.uint8)).resize((810,int(h*.81)),Image.LANCZOS).save(R+'retrato.webp',quality=82,method=6)
b=np.asarray(Image.open('/tmp/baixo_0.jpg').convert('RGB')).astype(np.float32);y=185+np.arange(900);al=ss(330,800,y)[:,None,None];k=170
Image.fromarray(np.dstack([sem(b,al).clip(0,255),np.repeat(al[...,0]*255,1240,1)])[k:].astype(np.uint8)).resize((1100,int((900-k)*1100/1240)),Image.LANCZOS).save(R+'fogueira.webp',quality=78,method=6)
for n in('caverna','retrato','fogueira'):print(n,os.path.getsize(R+n+'.webp')//1024,'KB',Image.open(R+n+'.webp').size)
E
