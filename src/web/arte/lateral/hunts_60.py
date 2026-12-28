"""Os cenários das 17 hunts do 60 ao 100, do pacote do dono (Rupterya_17_Hunts_Fontes, 28/12/2026). O pacote fica fora do Git.
A arte e a montagem são as dele: `node gerar.cjs <0 a 16>` e `node compilar.cjs <0 a 16>`, na pasta do pacote, dão os modulos/lateral-arte-<mapa>.js.
Aqui só entra o que faltava para o jogo: os sons presos ao lugar (fogo, queda, barco, rio, lava, vento) e o WebP sem perda mais apertado, conferido
pixel a pixel. Uso: python3 -I hunts_60.py <pasta do pacote montado> [<mapa> ...]     grava lateral-arte-<mapa>.js em src/web"""
import sys,os,io,re,json,base64,subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
P=sys.argv[1].rstrip('/')+'/';WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
CAT=json.load(open(P+'catalogo.json',encoding='utf8'))
CENAS=json.loads(subprocess.check_output(['node','-e','process.stdout.write(JSON.stringify(require(process.argv[1])))',os.path.abspath(P+'cenas.cjs')]))
FOGO={'brasa':.35,'forno':.4,'chama':.3,'vela':.12,'caldeira':.25};QUEDA={'bica':.3,'cano2':.3,'cano':.3,'sluice':.35,'ariete':.25,'nascente':.25,'fonte':.25}
VENTO=dict(salinas=(.35,.15),mosteiro=(.35,.15),caravana=(.4,.4),geleira=(.55,.55),piche=(.25,0),teatro=(0,.2),jardimossos=(.35,.35),estacao=(.3,.45),barragem=(.3,0),
           enxame=(.35,0),mangueolhos=(.25,.25),arquivo=(0,.15),recife=(.5,.5),invertida=(.4,.25),poco=(.4,.45),ossario=(.4,.15),bazar=(.3,.45))
RIO=dict(salinas=.4,geleira=.3,barragem=.4,mangueolhos=.35);LAVA=dict(piche=.35)
def sons(i,k,z):
    L=[]
    for q in CENAS[i][1+z].split():
        x,_,_,op=(q.split(':')+['',''])[:4];x=int(x);op=op.replace('~','')
        if op in FOGO:L.append(['fogo',x,190,FOGO[op]])
        if op in QUEDA:L.append(['lavaqueda' if k=='piche' else 'fonte' if op in('fonte','nascente') else 'queda',x,360,QUEDA[op]])
        if op=='barco':L.append(['barco',x,420,.3])
    for n,D in(('rio',RIO),('lava',LAVA)):
        if k in D:L.append([n,1024,1500,D[k]])
    if VENTO[k][z]:L.append(['vento',1024,1500,VENTO[k][z]])
    return L
def aperta(s):
    b=base64.b64decode(s);im=Image.open(io.BytesIO(b));o=io.BytesIO();im.save(o,'WEBP',lossless=True,quality=100,method=6);c=o.getvalue()
    if len(c)>=len(b):return s
    x,y=np.array(im.convert('RGBA')),np.array(Image.open(io.BytesIO(c)).convert('RGBA'));m=x[...,3]>0
    assert (x[...,3]==y[...,3]).all() and (x[m]==y[m]).all();return base64.b64encode(c).decode()
if __name__=='__main__':
    quer=sys.argv[2:]
    with ProcessPoolExecutor() as p:
        for i,m in enumerate(CAT):
            k=m['cenas'][0][:-1]
            if quer and k not in quer:continue
            t=open(P+'modulos/'+m['arquivo'],encoding='utf8').read();a=t.index('=')+1;o=json.loads(t[a:].rstrip().rstrip(';'));antes=len(t)
            L=[(c,n) for c in o['cenas'] for n in o['cenas'][c]['arte'] if n!='dados'];cab='data:image/webp;base64,'
            for (c,n),s in zip(L,p.map(aperta,[o['cenas'][c]['arte'][n].removeprefix(cab) for c,n in L])):o['cenas'][c]['arte'][n]=cab+s
            for z,c in enumerate(m['cenas']):o['cenas'][c]['vida']['sons']=sons(i,k,z)
            t='// '+m['nome']+': cenário do dono. Gerado por arte/lateral/hunts_60.py. Não editar à mão.\nconst '+m['constante']+'='+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\n'
            open(os.path.join(WEB,m['arquivo']),'w',encoding='utf8').write(t);print(k,antes//1024,'>',len(t)//1024,'KB',json.dumps(o['cenas'][m['cenas'][0]]['vida']['sons'])[:110],flush=True)
