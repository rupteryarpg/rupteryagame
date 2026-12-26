"""Prova de um espaço: python3 prova.py <arquivo> <saída.png> [ids...]  Em cima de cada peça nova, a de antes."""
import importlib,sys,time
from multiprocessing import Pool
from traco import *
def um(a):m,k=a;return k,faz(importlib.import_module(m).F[k])
import base64,io,json,re,subprocess
DE_ANTES='301f7d8'                                                        # último commit com a folha de antes do desenho próprio
def antes(k,cache={}):
    if not cache:
        s=subprocess.run(['git','show',DE_ANTES+':src/web/armory.js'],capture_output=True,text=True,cwd=AQUI).stdout;i=s.index('const sheet={')
        cache['im']=Image.open(io.BytesIO(base64.b64decode(re.search(r"base\.src='data:image/webp;base64,([^']+)'",s).group(1)))).convert('RGBA');cache['pos']=json.loads(s[i+12:s.index('},anims=',i)+1])
    c=cache['pos'].get(k)
    return cache['im'].crop((c[0]*32,c[1]*32,c[0]*32+32,c[1]*32+32)) if c else Image.new('RGBA',(32,32))
if __name__=='__main__':
    m,out=sys.argv[1],sys.argv[2];F=importlib.import_module(m).F;ids=[k for k in (sys.argv[3:] or F)];t=time.time()
    with Pool(4) as p:im=dict(p.map(um,[(m,k) for k in ids],1))
    c=min(8,len(ids));z=5;g=32*z+6;l=-(-len(ids)//c);P=Image.new('RGBA',(c*g,l*(g+70)),(47,43,52,255))
    for n,k in enumerate(ids):
        x,y=(n%c)*g,(n//c)*(g+70);P.alpha_composite(antes(k).resize((64,64),0),(x,y));P.alpha_composite(im[k],(x+100,y+30));P.alpha_composite(im[k].resize((32*z,32*z),0),(x,y+66))
    P.convert('RGB').save(out);print(len(ids),round(time.time()-t,1),'s')
