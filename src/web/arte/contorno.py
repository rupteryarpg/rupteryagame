"""Contorno de 1 px em volta da silhueta, quadro a quadro, como o dos outros heróis.
O Monge, o Viking e o Arqueiro vêm de pacotes sem contorno (lineless). A cor de cada pixel do contorno é a média dos
vizinhos opacos (cima, baixo, esquerda e direita) escurecida a 22%: quase preto, puxando para a cor da roupa.
Os pacotes do Monge (arte/monge/exporta.py) e do Arqueiro (arte/arqueiro/acoes.py) usam `contorno()` ao exportar.
Para folhas já prontas num sprites-*.js (o Viking):
    python3 -I arte/contorno.py <arquivo.js> <variável> <herói>     ex.: sprites-kits.js kits viking
Só os quadros do corpo (largura igual à do kit) ganham contorno; efeitos (machado, poeira) ficam como estão.
O kit fica marcado com "contorno": rodar de novo não engrossa a linha."""
import io,re,sys,json,base64
import numpy as np
from PIL import Image
ESCURO=0.22
def contorno(q):
    px=np.asarray(q.convert('RGBA')).astype(np.int32);a=px[...,3]>=128
    soma=np.zeros(px.shape[:2]+(3,),np.int32);n=np.zeros(px.shape[:2],np.int32)
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
        viz=np.zeros_like(a);cor=np.zeros_like(soma)
        ys=slice(max(dy,0),px.shape[0]+min(dy,0));yo=slice(max(-dy,0),px.shape[0]+min(-dy,0))
        xs=slice(max(dx,0),px.shape[1]+min(dx,0));xo=slice(max(-dx,0),px.shape[1]+min(-dx,0))
        viz[ys,xs]=a[yo,xo];cor[ys,xs]=px[yo,xo,:3]
        soma+=cor*viz[...,None];n+=viz
    borda=(~a)&(n>0)
    o=px.copy();o[borda,:3]=(soma[borda]/n[borda,None]*ESCURO).astype(np.int32);o[borda,3]=255
    return Image.fromarray(o.astype(np.uint8))
def folha(im,w,h):
    o=Image.new('RGBA',im.size)
    for y in range(0,im.height,h):
        for x in range(0,im.width,w):o.paste(contorno(im.crop((x,y,x+w,y+h))),(x,y))
    return o
def webp(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(im);m=src[...,3]>0
    assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
    return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
if __name__=='__main__':
    arq,var,heroi=sys.argv[1:4];s=open(arq).read()
    m=re.search(r'const '+re.escape(var)+r'=(\{.*?\});\n',s,re.S);kits=json.loads(m.group(1));u=kits[heroi]
    if u.get('contorno'):print(heroi,'já tem contorno');sys.exit(0)
    for k,an in u['anims'].items():
        if an['w']!=u['w']:print('efeito, sem contorno:',k);continue
        im=Image.open(io.BytesIO(base64.b64decode(an['src'].split(',',1)[1]))).convert('RGBA')
        assert im.width==an['w']*an['n'],k;an['src']=webp(folha(im,an['w'],an['h']))
    u['contorno']=True
    s=s[:m.start(1)]+json.dumps(kits,separators=(',',':'))+s[m.end(1):]
    open(arq,'w').write(s);print(heroi,'com contorno')
