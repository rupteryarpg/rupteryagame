#!/usr/bin/env python3
"""Régua de arte do Rupterya: mede uma peça e compara com as referências (docs/regua.json guarda só os números delas).
  python3 regua.py cena  <img> [...]                 cenário, tileset ou captura do jogo
  python3 regua.py item  <img ou folha> [--casa 32]  ícone solto ou folha de ícones (mede casa por casa)
  python3 regua.py boneco <tira.png> --n 8                                                personagem ou monstro (primeiro quadro)
  python3 regua.py laco  <tira.png> --n 8 [--fps 10] | <quadro0.png> <quadro1.png> ...   ciclo animado
  python3 regua.py leitura <chão.png> <monstro.png> [...]                                o monstro aparece sobre esse chão?
  python3 regua.py lado  <saida.png> <minha.png> <ref1.png> [...] [--fundo 2e2118]       lado a lado, no mesmo tamanho de pixel
  python3 regua.py guarda <cena|item|laco|leitura> <nome da fonte> <img> [...]           mede referências e grava a faixa
      (nome começado por "recusado", do dono, ou "defeito", achado nosso: aparece ao lado, como o que não repetir)
Captura ampliada é reduzida antes ao pixel da arte. Cada número sai com a faixa das referências: OK, abaixo ou acima.
Número fora da faixa não reprova sozinho: aponta onde olhar. Quem decide é a comparação lado a lado."""
import sys,os,json,argparse
import numpy as np
from PIL import Image
DOC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','docs','regua.json')
lum=lambda a:a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
# --- tamanho do pixel -------------------------------------------------------------------------------------------------
def pixel(im):
    """Lado, em pixels da imagem, de 1 pixel da arte, e a certeza (0 a 1). Mede a coerência das bordas com uma grade."""
    L=lum(np.asarray(im.convert('RGB')).astype(float));S=np.arange(1.5,9.01,.02);c=0
    for eixo in (1,0):
        e=np.abs(np.diff(L,axis=eixo));e[e<14]=0;w=e.sum(1-eixo);x=np.arange(len(w))+1
        c=c+np.array([abs((w*np.exp(2j*np.pi*x/s)).sum())/(w.sum()+1e-9) for s in S])/2
    i=int(c.argmax());return (float(S[i]),float(c[i])) if c[i]>.16 else (1.,float(c[i]))
def nativo(im,s=None):
    s=s or pixel(im)[0]
    if s<1.45:return im
    return im.resize((max(1,round(im.width/s)),max(1,round(im.height/s))),Image.NEAREST if abs(s-round(s))<.03 else Image.BOX)
# --- cenário ----------------------------------------------------------------------------------------------------------
def cena(im):
    a=np.asarray(im.convert('RGB')).astype(np.int32);L=lum(a.astype(float));H,W=L.shape;q=a>>3;cod=q[...,0]*1024+q[...,1]*32+q[...,2]
    gx=np.abs(np.diff(L,axis=1));gy=np.abs(np.diff(L,axis=0))
    b8=[len(np.unique(cod[y:y+8,x:x+8])) for y in range(0,H-7,8) for x in range(0,W-7,8)]
    # borda forte que segue reta por 24 px ou mais na mesma linha ou coluna
    def reta(g):
        f=g>22;n=0;tot=f.sum()
        for l in f:
            r=0
            for v in np.append(l,False):
                if v:r+=1
                else:
                    if r>=24:n+=r
                    r=0
        return n,tot
    n1,t1=reta(gy);n2,t2=reta(gx.T)
    # repetição: parte dos pixels com detalhe que é igual à cena deslocada
    det=np.zeros((H,W),bool);det[:,1:]|=gx>10;det[1:]|=gy>10
    rep=0
    for d in range(16,min(420,W//2)):
        m=det[:,d:]&det[:,:-d]
        if m.sum()>400:rep=max(rep,float((np.abs(a[:,d:]-a[:,:-d]).max(-1)[m]<=6).mean()))
    p=np.percentile(L,[3,97])
    return dict(detalhe=round(float(gx.mean()+gy.mean()),1),chapado=round(100*float(np.mean(np.array(b8)<=2)),1),
      reta=round(float(100*(n1+n2)/max(1,t1+t2)),1),repete=round(100*rep,1),valores=round(float(p[1]-p[0])))
# --- ícone de item ----------------------------------------------------------------------------------------------------
def item(im):
    a=np.asarray(im.convert('RGBA')).astype(np.int32);al=a[...,3]>127;n=int(al.sum())
    if n<12:return None
    L=lum(a.astype(float));H,W=al.shape;ys,xs=np.where(al);P=np.pad(al,1)
    borda=al&~(P[:-2,1:-1]&P[2:,1:-1]&P[1:-1,:-2]&P[1:-1,2:]);dentro=al&~borda
    q=a[...,:3]>>3;cod=q[...,0]*1024+q[...,1]*32+q[...,2];cod=np.where(al,cod,-1)
    # maior mancha de uma cor só (4 vizinhos)
    vis=~al;maior=0
    for y,x in zip(ys,xs):
        if vis[y,x]:continue
        c=cod[y,x];pil=[(y,x)];vis[y,x]=True;k=0
        while pil:
            i,j=pil.pop();k+=1
            for u,v in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
                if 0<=u<H and 0<=v<W and not vis[u,v] and cod[u,v]==c:vis[u,v]=True;pil.append((u,v))
        maior=max(maior,k)
    gx=np.abs(np.diff(L,axis=1))[al[:,1:]&al[:,:-1]];gy=np.abs(np.diff(L,axis=0))[al[1:]&al[:-1]]
    solto=0;yd,xd=np.where(dentro)
    for y,x in zip(yd,xd):
        v=a[max(0,y-1):y+2,max(0,x-1):x+2,:3];d=np.abs(v-a[y,x,:3]).max(-1);solto+=int((d<=40).sum()<=1)
    d=L[dentro] if dentro.sum()>8 else L[al];t=np.percentile(d,[20,80]);yy,xx=np.where(dentro) if dentro.sum()>8 else (ys,xs)
    cl,es=d>=t[1],d<=t[0];dx=float(xx[cl].mean()-xx[es].mean());dy=float(yy[cl].mean()-yy[es].mean());lado=max(np.ptp(xs),np.ptp(ys))+1
    return dict(lado=int(lado),area=round(100*n/(H*W)),cores=int(len(np.unique(cod[al]))),contorno=round(100*float((L[borda]<52).mean())),
      valores=round(float(np.percentile(L[al],97)-np.percentile(L[al],3))),detalhe=round(float((gx.mean()+gy.mean())),1),mancha=round(100*maior/n,1),
      solto=round(100*solto/max(1,len(yd)),1),luz=round(-(dx+dy)/lado,2))
def boneco(im):
    """As medidas do ícone no recorte do personagem, com a altura em px (o herói tem uns 40) no lugar da casa ocupada."""
    b=im.convert('RGBA').point(lambda v:v).getchannel('A').point(lambda v:255 if v>127 else 0).getbbox()
    if not b:return None
    m=item(im.crop(b));m.pop('area',None);m['lado']=b[3]-b[1];return m
# --- ciclo animado ----------------------------------------------------------------------------------------------------
def laco(fs,fps=10):
    A=[np.asarray(f.convert('RGBA')).astype(np.int32) for f in fs];n=len(A);al=[f[...,3]>40 for f in A]
    A=[np.where(m[...,None],f[...,:3],0) for f,m in zip(A,al)];uniao=np.any(al,axis=0).sum()
    dif=lambda i,j:float((np.abs(A[i]-A[j]).max(-1)>14).sum())/max(1,uniao)*100
    d=[dif(i,i+1) for i in range(n-1)];med=float(np.median(d)) if d else 0
    pe=[np.where(m.any(1))[0].max() if m.any() else 0 for m in al];cx=[np.where(m.any(0))[0].mean() if m.any() else 0 for m in al]
    return dict(quadros=n,fps=fps,segundos=round(n/fps,2),mexe=round(med,1),emenda=round(float(dif(n-1,0)/max(.1,med)),2),
      tranco=round(float(max(d)/max(.1,med)),2) if d else 0,parados=int(sum(v<.2 for v in d)),pe=int(max(pe)-min(pe)),vazios=int(sum(not m.any() for m in al)))
# --- o monstro aparece sobre o chão? ------------------------------------------------------------------------------------
def lab(a):
    c=np.asarray(a,float)[...,:3]/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/np.array([.9505,1,1.089])
    f=np.where(c>.008856,np.cbrt(c),7.787*c+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def leitura(chao,im):
    """Diferença de cor (Lab) entre o corpo do monstro e o chão, e parte da silhueta que se destaca dele."""
    g=lab(np.asarray(chao.convert('RGB'))).reshape(-1,3);c=np.median(g,0);a=np.asarray(im.convert('RGBA'));al=a[...,3]>127;L=lab(a)
    P=np.pad(al,2);d=al&~(P[4:,2:-2]&P[:-4,2:-2]&P[2:-2,4:]&P[2:-2,:-4]);E=np.sqrt(((L-c)**2).sum(-1));miolo=al&(L[...,0]>14)
    return dict(corpo=round(float(np.median(E[miolo] if miolo.any() else E[al])),1),claro=round(abs(float(np.percentile(L[...,0][al],85)-c[0])),1),silhueta=round(100*float((E[d]>16).mean())))
# --- faixa das referências ---------------------------------------------------------------------------------------------
NOTA={'cena':{'detalhe':'traço por pixel (baixo = papel, alto = ruído)','chapado':'% de blocos de 8 px com 1 ou 2 cores','reta':'% das bordas que correm retas por 24 px ou mais','repete':'% do desenho igual a outro ponto da mesma cena','valores':'distância do escuro ao claro'},
 'item':{'lado':'maior lado em px','area':'% da casa ocupada','cores':'cores','contorno':'% da silhueta com contorno escuro','valores':'distância do escuro ao claro','detalhe':'traço por pixel','mancha':'% da peça numa cor só (alto = papel)','solto':'% de pontos soltos (ruído)','luz':'luz de cima e da esquerda (positivo)'},
 'boneco':{'lado':'altura em px','cores':'cores','contorno':'% da silhueta com contorno escuro','valores':'distância do escuro ao claro','detalhe':'traço por pixel','mancha':'% do corpo numa cor só (alto = papel)','solto':'% de pontos soltos (ruído)'},
 'leitura':{'corpo':'diferença de cor entre o corpo e o chão','claro':'luz do monstro menos a do chão','silhueta':'% da silhueta que se destaca'},
 'laco':{'mexe':'% da peça que muda por quadro','emenda':'volta do último ao primeiro ÷ passo normal (1 = invisível)','tranco':'maior salto ÷ passo normal','parados':'quadros repetidos','pe':'px que o pé sobe e desce'}}
PIOR={'chapado':1,'reta':1,'repete':1,'mancha':1,'solto':1,'emenda':1,'tranco':1,'parados':1,'pe':1} # só o alto é defeito
def le():
    try:return json.load(open(DOC,encoding='utf8'))
    except FileNotFoundError:return {}
def valores(tipo,k,D,ruim=False):return sorted(m[k] for n,f in D.get(tipo,{}).items() if n.startswith(('recusado','defeito'))==ruim for m in f if k in m)
def faixa(tipo,k,D):
    v=valores(tipo,k,D)
    if len(v)<3:return None
    if len(v)>=20:a,b=np.percentile(v,[5,95]);g=.15
    else:a,b=v[0],v[-1];g=.6 if k in PIOR else .2
    return float(a-abs(a)*g),float(b+abs(b)*g)
def fora(m,k,f):
    """Quanto o número passa da faixa, em larguras de faixa."""
    l=max(1e-6,f[1]-max(0,f[0]) if k in PIOR else f[1]-f[0]);return max(0,(f[0]-m[k])/l if k not in PIOR else 0,(m[k]-f[1])/l)
def julga(tipo,m,D):
    r={}
    for k in NOTA[tipo]:
        f=faixa(tipo,k,D)
        if f and k in m:r[k]='abaixo' if m[k]<f[0]-1e-9 and k not in PIOR else 'acima' if m[k]>f[1]+1e-9 else ''
    if tipo=='leitura':                                                   # contraste a mais nunca é defeito; claridade igual à do chão passa quando a cor separa
        r={k:'' if v=='acima' or (k=='claro' and m['corpo']>=27) else v for k,v in r.items()}
    return r
def mostra(tipo,nome,m,D):
    j=julga(tipo,m,D);print('\n'+nome)
    for k in m:
        f=faixa(tipo,k,D) if k in NOTA[tipo] else None;r=valores(tipo,k,D,True)
        print('  %-9s %7s  %-24s %-7s %s'%(k,m[k],('referência até %g'%round(f[1],1) if k in PIOR else 'referência %g a %g'%(round(f[0],1),round(f[1],1))) if f else '',(j.get(k) or 'ok') if f else '',NOTA[tipo].get(k,'')+(' · recusado: %g a %g'%(r[0],r[-1]) if r and (k in PIOR or tipo=='leitura') else '')))
    ruim=[k for k,v in j.items() if v];print('  →',('olhar: '+', '.join(ruim)) if ruim else 'dentro da faixa das referências');return ruim
def casas(im,c):
    if im.width<=c*1.5 and im.height<=c*1.5:return [('',im)]
    return [('%d,%d'%(x//c,y//c),im.crop((x,y,x+c,y+c))) for y in range(0,im.height-c+1,c) for x in range(0,im.width-c+1,c)]
def main():
    p=argparse.ArgumentParser(usage=__doc__);p.add_argument('modo');p.add_argument('arq',nargs='+');p.add_argument('--casa',type=int,default=32);p.add_argument('--n',type=int);p.add_argument('--fps',type=float,default=10)
    p.add_argument('--px',type=float);p.add_argument('--fundo',default='2e2118');p.add_argument('--zoom',type=int,default=4);p.add_argument('--linhas');p.add_argument('--piores',type=int,default=30);q=p.parse_args();D=le()
    tira=lambda f:(lambda im:[im.crop((i*im.width//q.n,0,(i+1)*im.width//q.n,im.height)) for i in range(q.n)])(Image.open(f).convert('RGBA'))
    if q.modo=='cena':
        for f in q.arq:
            im=Image.open(f);s,c=(q.px,1) if q.px else pixel(im);m=cena(nativo(im,s));mostra('cena','%s  (1 pixel da arte = %.2f da imagem)'%(os.path.basename(f),s),m,D)
    elif q.modo=='item':
        L=[];tot=0
        for f in q.arq:
            im=Image.open(f).convert('RGBA');cs=casas(im,q.casa)
            if q.linhas:a,b=map(int,q.linhas.split('-'));cs=[c for c in cs if a<=int(c[0].split(',')[1])<=b]
            for n,c in cs:
                m=item(c)
                if not m:continue
                tot+=1
                if len(cs)<=6:mostra('item',os.path.basename(f)+' '+n,m,D);continue
                j=[(k,v) for k,v in julga('item',m,D).items() if v];nota=sum(fora(m,k,faixa('item',k,D)) for k,_ in j)
                if len(j)>=2:L.append((nota,n,', '.join('%s %s (%g)'%(k,v,m[k]) for k,v in j)))
        L.sort(reverse=True)
        for v,n,x in L[:q.piores]:print('  casa %-6s nota %.2f: %s'%(n,v,x))
        if tot>6:print('%d ícones; %d com dois números ou mais fora da faixa (coluna,linha; os piores primeiro)'%(tot,len(L)))
    elif q.modo=='leitura':
        c=Image.open(q.arq[0]);[mostra('leitura',os.path.basename(f),leitura(c,Image.open(f)),D) for f in q.arq[1:]]
    elif q.modo=='boneco':
        for f in q.arq:mostra('boneco',os.path.basename(f),boneco(tira(f)[0] if q.n else Image.open(f)),D)
    elif q.modo=='laco':
        fs=tira(q.arq[0]) if q.n else [Image.open(f) for f in q.arq];mostra('laco',os.path.basename(q.arq[0]),laco(fs,q.fps),D)
    elif q.modo=='lado':
        out,*fs=q.arq;ims=[nativo(Image.open(f).convert('RGBA'),None if Image.open(f).width>200 else 1) for f in fs];z=q.zoom;alt=max(i.height for i in ims)*z
        S=Image.new('RGB',(sum(i.width*z+12 for i in ims)-12,alt),'#'+q.fundo);x=0
        for i in ims:i=i.resize((i.width*z,i.height*z),Image.NEAREST);S.paste(i,(x,(alt-i.height)//2),i);x+=i.width+12
        S.save(out);print(out,S.size)
    elif q.modo=='guarda':
        tipo,nome,*fs=q.arq;L=[]
        for f in fs:
            if tipo=='laco' and q.n:L.append(laco(tira(f),q.fps));continue
            im=Image.open(f)
            if tipo=='cena':L.append(cena(nativo(im,q.px)))
            elif tipo=='item':
                cs=casas(im.convert('RGBA'),q.casa)
                if q.linhas:a,b=map(int,q.linhas.split('-'));cs=[c for c in cs if a<=int(c[0].split(',')[1])<=b]
                L+=[m for m in (item(c) for _,c in cs) if m]
        if tipo=='laco' and not q.n:L=[laco([Image.open(f) for f in fs],q.fps)]
        D.setdefault(tipo,{})[nome]=L;json.dump(D,open(DOC,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print(tipo,nome,len(L),'medidas')
if __name__=='__main__':main()
