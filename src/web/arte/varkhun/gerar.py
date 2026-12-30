# Empacota a arte do Varkhun que o dono mandou (Rupterya-Varkhun-e-Quebra-Cais.zip, pasta 01-Varkhun/recursos) em varkhun-arte.js. Não redesenha nada:
# a arena e os efeitos vão sem perda, e o modelo de pontos do chefe (field.json, 3,6 MB) vira uma imagem sem perda com os mesmos números (0,6 MB).
# Uso: python3 arte/varkhun/gerar.py <pasta 01-Varkhun/recursos>
import sys,json,base64,io,os
import numpy as np
from PIL import Image
Z=sys.argv[1].rstrip('/')+'/';AQUI=os.path.dirname(os.path.abspath(__file__))
FX=['seal','nova','shadow-burst','shadow-spikes','rock-shatter','clash-sparks','rings','shatter','void-implosion','gloom','cyan','stars','forge-sparks','divine-beam']
def web(im):
    o=io.BytesIO();im.save(o,'WEBP',lossless=True,quality=100,method=6,exact=True);return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
f=json.load(open(Z+'varkhun/field.json'));partes=[];cols=[]
for k,v in f['packed'].items():
    a=np.frombuffer(base64.b64decode(v),dtype='<i2').reshape(-1,5);partes.append([k,len(a)]);cols.append(a)
A=np.concatenate(cols);d=[np.diff(A[:,c].astype(int),prepend=0)&0xffff for c in range(3)];u=A.astype('<u2')
planos=[(x&255) for x in d]+[(x>>8) for x in d]+[u[:,3]&255,u[:,3]>>8,u[:,4]&255,u[:,4]>>8]
b=b''.join(p.astype('u1').tobytes() for p in planos);W=1024;H=-(-len(b)//(W*3));modelo=Image.frombytes('RGB',(W,H),b.ljust(W*H*3,b'\0'))
defs=json.load(open(Z+'vfx/efeitos.json'));fx={}
for k in FX:
    q=defs[k];im=Image.open(Z+'vfx/'+k+'.png').convert('RGBA');fx[k]={**{x:q[x] for x in('w','h','px','py','n','cols')},'src':web(im)}
arena=Image.open(Z+'arena.png').convert('RGB')
saida={'arena':web(arena),'modelo':web(modelo),'partes':partes,'pal':f['pal'],'fx':fx}
txt='// Arte do Varkhun, do pacote do dono (30/12/2026). Efeitos: PVFX Foundry, licença em arte/varkhun/. Gerado por arte/varkhun/gerar.py: não editar à mão.\nconst VARKHUN_ARTE='+json.dumps(saida,separators=(',',':'))+';\n'
open(os.path.join(AQUI,'..','..','varkhun-arte.js'),'w').write(txt);print(len(txt),len(A),{k:len(v['src']) for k,v in fx.items()},len(saida['arena']),len(saida['modelo']))
