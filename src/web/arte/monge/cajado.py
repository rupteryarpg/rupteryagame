# Onde está o cajado em cada quadro do Monge: as folhas azuis de cores-combate.js só mudam o cajado, então a diferença entre elas e sprites-monk.js é ele.
# Uso, em src/web: python3 arte/monge/cajado.py [prévia.png] → regrava a tabela CAJADO de efeitos.js (pontas em pixels da folha, a partir do pé: x1, y1, x2, y2).
import re,json,base64,io,sys,os
import numpy as np
from PIL import Image
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');le=lambda f:open(os.path.join(W,f),encoding='utf8').read()
im=lambda s:np.array(Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA')).astype(int)
kit=json.loads(re.search(r'monkKit=(\{.*\});',le('sprites-monk.js'),re.S).group(1))['monk'];azul=dict(re.findall(r'"m([a-z0-9]+)":\s*"(data:[^"]+)"',le('cores-combate.js')))
T={};prev=[]
for k,a in kit['anims'].items():
 if k not in azul or k=='death':continue
 A=im(a['src']);B=im(azul[k]);w,h=a['w'],a['h'];cols=a.get('cols') or a['n'];L=[]
 for f in range(a['n']):
  x0,y0=f%cols*w,f//cols*h;p,q=A[y0:y0+h,x0:x0+w],B[y0:y0+h,x0:x0+w];m=(np.abs(p-q).sum(2)>24)&(q[...,3]>0)
  ys,xs=np.nonzero(m)
  if len(xs)<12:L.append(0);continue
  c=np.array([xs.mean(),ys.mean()]);d=np.stack([xs,ys],1)-c;_,_,v=np.linalg.svd(d,full_matrices=False);t=d@v[0];r=np.abs(d@v[1])
  # só o miolo da haste: um clarão fora da linha não puxa a ponta
  # e o quadro em que o arco do golpe cobre a haste fica sem ponto: o próprio arco já é azul
  if (r<=3.2).mean()<.84:L.append(0);continue
  t=t[r<=3];lo,hi=np.percentile(t,2),np.percentile(t,98);e=[c+v[0]*lo,c+v[0]*hi];e.sort(key=lambda z:z[0])
  L.append([round(float(n)) for n in (e[0][0]-kit['ax'],e[0][1]-kit['foot'],e[1][0]-kit['ax'],e[1][1]-kit['foot'])])
  if len(sys.argv)>1:
   o=Image.fromarray(q.astype(np.uint8)).resize((w*3,h*3),0);px=o.load()
   for z in e:
    for i in range(-2,3):
     for j in range(-2,3):
      X,Y=int(z[0]*3)+i,int(z[1]*3)+j
      if 0<=X<w*3 and 0<=Y<h*3:px[X,Y]=(255,40,40,255)
   prev.append(o)
 T[k]=L
if len(sys.argv)>1:
 C=8;o=Image.new('RGBA',(C*prev[0].width,-(-len(prev)//C)*prev[0].height),(70,64,58,255))
 for i,q in enumerate(prev):o.paste(q,(i%C*q.width,i//C*q.height),q)
 o.save(sys.argv[1])
s=le('efeitos.js');linha='const CAJADO='+json.dumps(T,separators=(',',':'))+';';n=re.sub(r'const CAJADO=\{.*?\};',lambda m:linha,s) if 'const CAJADO=' in s else s
if n!=s:open(os.path.join(W,'efeitos.js'),'w',encoding='utf8').write(n)
print({k:len([x for x in v if x]) for k,v in T.items()},len(linha),'bytes');print(T['idle'][:3],T['attack'][:4])
