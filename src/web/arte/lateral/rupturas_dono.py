"""Mapas das quests do 10 ao 45: os sete mundos que o dono mandou em 25/12/2026 (Rupterya-Codigo-Leve.zip, pasta cenas/), quatro trechos cada um.
A arte é dele e fica como veio; aqui só entram os retoques que a revisão pediu, um por função, para ficar no padrão dos nossos mapas.
Uso: python3 -I arte/lateral/rupturas_dono.py <pasta cenas do pacote> [mundos]      gera ../../lateral-arte-rx-<mundo>.js"""
import sys,os,re,json,base64,io
import numpy as np
from PIL import Image,ImageFilter
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
MUNDOS='gosma ambar pedra opera sol mar luas'.split()
class Cena:
    def __init__(s,d): s.d=d;s.arte=d['arte'];s.mudou={}
    def img(s,n):
        if n not in s.mudou: s.mudou[n]=np.asarray(Image.open(io.BytesIO(base64.b64decode(s.arte[n].split(',')[1]))).convert('RGBA')).astype(float)
        return s.mudou[n]
    def dados(s):
        a=np.asarray(Image.open(io.BytesIO(base64.b64decode(s.arte['dados'].split(',')[1]))).convert('RGBA')).reshape(-1,4)[:,:3].reshape(-1);return json.loads(bytes(a[a>0].tolist()).decode('latin1'))
    def grava_dados(s,D):
        b=json.dumps(D,separators=(',',':'),ensure_ascii=True).encode();w=128;h=-(-len(b)//(3*w));a=np.zeros((h*w*3,),np.uint8);a[:len(b)]=list(b);o=np.full((h*w,4),255,np.uint8);o[:,:3]=a.reshape(-1,3)
        f=io.BytesIO();Image.fromarray(o.reshape(h,w,4),'RGBA').save(f,'PNG',optimize=True);s.arte['dados']='data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
    def fecha(s):
        for n,a in s.mudou.items():
            f=io.BytesIO();Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8),'RGBA').save(f,'WEBP',lossless=True,quality=100,method=6);s.arte[n]='data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
def ruido(h,w,passo,semente):
    r=np.random.default_rng(semente).random((h//passo+3,w//passo+3));return np.asarray(Image.fromarray((r*255).astype(np.uint8)).resize((w+2*passo,h+2*passo),Image.BICUBIC)).astype(float)[passo:passo+h,passo:passo+w]/255
def cobre(c,x0,x1,de,y0=92,borda=26,semente=1):
    """Troca um pedaço do chão (px da imagem) por outro do mesmo chão, a partir da coluna `de`, com a emenda serrilhada em pedaços de 2 px."""
    a=c.img('chao');h=a.shape[0];w=x1-x0;X=np.arange(w)[None,:];d=np.minimum(X,w-1-X)/borda+(ruido(h,w,14,semente)-.5)*1.3;m=(d>.5)&(np.arange(h)[:,None]>=y0)
    o=a[:,x0:x1].copy();n=a[:,de:de+w];o[m]=n[m];a[:,x0:x1]=o
def sem_neve(c,luz=1.05):
    """Manchas brancas e lisas (vieram do chão do Cume): no lugar entra o próprio chão, um pouco mais claro."""
    a=c.img('chao');v=a[...,:3];m=(v.min(2)>np.interp(np.arange(a.shape[0]),[205,222,268],[192,158,112])[:,None])&(v.max(2)-v.min(2)<26)&(a[...,3]>0);m[:95]=False
    g=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)))>0;falta=g.copy();W=a.shape[1];o=a.copy()
    for sobe in (0,46,74,-38):
        L=np.clip(np.arange(a.shape[0])-sobe,0,a.shape[0]-1)
        for d in (331,-331,517,-517,743,-743,911,-911,170,-170):
            X=np.arange(W)+d;ok=(X>130)&(X<W-130);X=np.clip(X,0,W-1);b=a[L][:,X];pode=falta&ok[None,:]&~g[L][:,X]&(b[...,3]>0)&(b[...,:3].min(2)>np.interp(np.arange(a.shape[0]),[205,240],[104,50])[:,None]);o[pode]=b[pode]*np.array([luz,luz,luz,1]);falta&=~pode
    a[:]=o;return falta.sum()
def sem_morros(c):
    """Os morros cinzentos meio transparentes acabavam em corte reto na frente do fundo (Mar, trechos 1 a 3)."""
    D=c.dados();D['f']=[o for o in D['f'] if o[:2]!=['c','margem']];c.grava_dados(D);c.arte.pop('margem')
def tampa(c): cobre(c,1136,1412,560,semente=3)      # a comporta de madeira lia como um retângulo no chão
RETOQUES=dict(rx_gosma3=tampa,rx_pedra2=sem_neve,rx_mar1=sem_morros,rx_mar2=sem_morros,rx_mar3=sem_morros)
def salva(origem,m):
    s=open(os.path.join(origem,'lateral-arte-rx-%s.js'%m),encoding='utf8').read();i=s.index('{',s.index('const LATERAL_RX_'));d,_=json.JSONDecoder().raw_decode(s[i:])
    for k,c in d['cenas'].items():
        if k in RETOQUES: C=Cena(c);RETOQUES[k](C);C.fecha()
    open(os.path.join(WEB,'lateral-arte-rx-%s.js'%m),'w',encoding='utf8').write('// Mapa do dono (25/12/2026), com os retoques de arte/lateral/rupturas_dono.py. Não editar à mão.\nconst LATERAL_RX_%s=%s;\n'%(m.upper(),json.dumps(d,ensure_ascii=False,separators=(',',':'))))
if __name__=='__main__':
    for m in sys.argv[2:] or MUNDOS: salva(sys.argv[1],m);print(m,os.path.getsize(os.path.join(WEB,'lateral-arte-rx-%s.js'%m))//1024,'KB')
