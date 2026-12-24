#!/usr/bin/env python3
"""Régua do que o jogo tem hoje: mede cada pixel da arte que está no ar e compara a peça nova com ela.
  python3 -I ferramentas/parecido.py mapa  <pasta com cena-0.png ...> [saida.json]      mede a peça nova contra docs/regua-parecido.json
  python3 -I ferramentas/parecido.py gente <pasta com nome.png ...> [saida.json]        idem; marcas da cabeça em arte/gente/marcas.json
  python3 -I ferramentas/parecido.py tiras <pasta com nome-modo.png de 78 px por quadro>  procura pedaço solto que aparece no meio do laço, pé que some parado e enfeite que pisca
  python3 -I ferramentas/parecido.py refaz mapa <pasta com as telas do que está no ar>  refaz a faixa dos mapas quando o jogo muda
  python3 -I ferramentas/parecido.py prova                                              confere a própria régua: os exemplos recusados pelo dono têm de reprovar
Mapa: desenhado no pixel da arte (516 x 290, horizonte na linha 116). `fundo` é acima do horizonte e `chao` abaixo.
Gente: um quadro parado de cada um, sem ampliar. Marcas: topo (linha do alto da cabeça, sem chapéu), queixo e rosto (largura), em px do recorte; sem marca, a cabeça não é medida.
A faixa é do 5º ao 95º percentil do que está no jogo, com 10% de folga. Fora dela aponta onde olhar; quem dá o veredito é o revisor, olhando."""
import sys,os,json,glob
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from regua import cena,lum,laco
def hsv(a):
    a=a.astype(float)/255;mx=a.max(-1);mn=a.min(-1);d=mx-mn;s=np.where(mx>0,d/np.maximum(mx,1e-6),0);r,g,b=a[...,0],a[...,1],a[...,2];e=np.maximum(d,1e-6)
    h=np.where(mx==r,((g-b)/e)%6,np.where(mx==g,(b-r)/e+2,(r-g)/e+4))*60;return np.where(d>0,h,0),s,mx
def bloco(im):
    a=np.asarray(im.convert('RGB')).astype(np.int32);L=lum(a.astype(float));c=a[...,0]*65536+a[...,1]*256+a[...,2];h,s,v=hsv(a);H,W=L.shape
    # ponto solto: nenhum dos 8 vizinhos tem cor parecida
    P=np.pad(a,((1,1),(1,1),(0,0)),mode='edge');ig=np.zeros((H,W),int)
    for dy in(-1,0,1):
        for dx in(-1,0,1):
            if dx or dy:ig+=np.abs(P[1+dy:1+dy+H,1+dx:1+dx+W]-a).max(-1)<=24
    # pixel que tem um vizinho idêntico: arte de pixel tem muitos; pintura borrada, poucos
    igual=((np.pad(c,((0,0),(1,0)),mode='edge')[:,:-1]==c)|(np.pad(c,((1,0),(0,0)),mode='edge')[:-1]==c))
    q=(a>>4);cod=q[...,0]*256+q[...,1]*16+q[...,2];gx=np.abs(np.diff(L,axis=1));gy=np.abs(np.diff(L,axis=0))
    return dict(tons=int(len(np.unique(cod))),solto=round(100*float((ig==0).mean()),1),lisura=round(100*float(igual.mean()),1),luz=round(float(np.median(L))),cor=round(100*float(np.median(s))),
      escuro=round(100*float((L<50).mean()),1),claro=round(100*float((L>200).mean()),1),traco=round(float(gx.mean()+gy.mean()),1),borda=round(100*float(((gx[:-1]>40)|(gy[:,:-1]>40)).mean()),1))
def mapa(im):
    m={k:v for k,v in cena(im).items()}
    for n,b in(('fundo',im.crop((0,0,im.width,116))),('chao',im.crop((0,124,im.width,im.height-6)))):m.update({n+'_'+k:v for k,v in bloco(b).items()})
    return m
def abre_mapa(f):return mapa(Image.open(f))
def faixa(v):
    v=np.array(v,float);a,b=np.percentile(v,[5,95]);g=.1*(b-a);return round(max(0,a-g) if v.min()>=0 else a-g,2),round(b+g,2)
# --- gente --------------------------------------------------------------------------------------------------------------
VIZ=((1,0),(-1,0),(0,1),(0,-1))
def sem_contorno(a):
    """tira o contorno de 1 px que o jogo põe em volta de alguns personagens, para medir só o desenho"""
    al=a[...,3]>127;P=np.pad(al,1);b=al&~(P[:-2,1:-1]&P[2:,1:-1]&P[1:-1,:-2]&P[1:-1,2:]);L=lum(a[...,:3].astype(float));e=b&(L<62)
    if b.sum() and e.sum()/b.sum()>.6:a=a.copy();a[e,3]=0
    return a
def gente(quadro,escala,marcas=None):
    a=sem_contorno(np.asarray(quadro.convert('RGBA')).astype(np.int32));al=a[...,3]>127;ys,xs=np.where(al);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    a=a[y0:y1,x0:x1];al=al[y0:y1,x0:x1];H,W=al.shape;n=int(al.sum());L=lum(a[...,:3].astype(float));c=np.where(al,a[...,0]*65536+a[...,1]*256+a[...,2],-1);h,s,v=hsv(a[...,:3])
    topo=max(0,(marcas or{}).get('topo',y0)-y0);alt=H-topo
    vis=~al;maior=0
    for y,x in zip(*np.where(al)):
        if vis[y,x]:continue
        pil=[(y,x)];vis[y,x]=True;k=0
        while pil:
            i,j=pil.pop();k+=1
            for u,w in VIZ:
                p,q=i+u,j+w
                if 0<=p<H and 0<=q<W and not vis[p,q] and c[p,q]==c[y,x]:vis[p,q]=True;pil.append((p,q))
        maior=max(maior,k)
    gx=np.abs(np.diff(L,axis=1))[al[:,1:]&al[:,:-1]];gy=np.abs(np.diff(L,axis=0))[al[1:]&al[:-1]]
    P=np.pad(c,1,constant_values=-2);so=np.ones((H,W),bool)
    for dy in(-1,0,1):
        for dx in(-1,0,1):
            if dx or dy:so&=P[1+dy:1+dy+H,1+dx:1+dx+W]!=c
    pe=np.where(al[-3:].any(0))[0];ombro=al[topo:].sum(1)
    # rigidez: quanto a silhueta é igual a ela mesma no espelho (boneco duro de frente = alto)
    m=al[topo:];melhor=0
    for d in range(-6,7):
        e=np.roll(np.pad(m,((0,0),(8,8))),d,1);f=e[:,::-1];melhor=max(melhor,float((e&f).sum()/(e|f).sum()))
    # degraus: lados da silhueta que correm retos na vertical por 5 px ou mais
    reto=tot=0
    for lado in(lambda r:np.argmax(r),lambda r:W-1-np.argmax(r[::-1])):
        p=[lado(r) for r in m if r.any()];r=1
        for i in range(1,len(p)+1):
            if i<len(p) and p[i]==p[i-1]:r+=1
            else:
                tot+=r;reto+=r if r>=5 else 0;r=1
    fam=np.floor(((h+15)%360)/30).astype(int);fam=np.where(s<.18,12,fam);F=np.bincount(fam[al],minlength=13)/n
    tons=[int((np.unique(c[al&(fam==k)&(L>=45)],return_counts=True)[1]>=3).sum()) for k in range(13) if F[k]>.08]
    r=dict(alto_tela=round(alt*escala,1),pixel=round(escala,2),cores=int((np.unique(c[al&(L>=45)],return_counts=True)[1]>=3).sum()),tons_por_material=round(float(np.mean(tons)),1),mancha=round(100*maior/n,1),solto=round(100*float((so&al).sum())/n,1),
      traco=round(float(gx.mean()+gy.mean()),1),valores=round(float(np.percentile(L[al],96)-np.percentile(L[al],4))),pes_abertos=round(100*(pe.max()-pe.min()+1)/alt),largo=round(100*float(np.percentile(ombro,75))/alt),cheio=round(100*float(m.sum())/(alt*alt)),rigidez=round(100*melhor),reto=round(100*reto/max(1,tot)))
    if marcas and 'queixo' in marcas:r['cabeca']=round(100*(marcas['queixo']-marcas.get('topo',y0)+1)/alt)
    if marcas and 'rosto' in marcas:r['cabeca_larga']=round(100*marcas['rosto']/alt)
    return {k:(v if isinstance(v,(int,float)) else float(v)) for k,v in r.items()}
def familia(q):
    """família da cor de cada pixel: 0 laranja e amarelo vivos, 1 vermelho vivo, 2 azul vivo, 3 claro; -1 o resto. É o que o olho segue num enfeite."""
    h,s,v=hsv(q[...,:3]);f=np.full(h.shape,-1);viva=(s>.75)&(v>.75);f[viva&(h>=15)&(h<55)]=0;f[viva&((h<15)|(h>=340))]=1;f[(s>.6)&(v>.6)&(h>=170)&(h<250)]=2;f[(s<.35)&(v>.6)]=3
    return np.where(q[...,3]>127,f,-1)
PISCA=4     # o pior do que está no jogo (o robô parado) tem 4 por laço
def pisca(Q):
    """manchas de cor viva (4 px ou mais) que somem ou aparecem inteiras de um quadro para o outro"""
    from scipy import ndimage as nd
    F=[familia(q) for q in Q];ev=[]
    for i in range(len(F)):
        j=(i+1)%len(F)
        for A,B in((F[i],F[j]),(F[j],F[i])):
            for c in range(4):
                R,k=nd.label(A==c,np.ones((3,3)))
                for z in range(1,k+1):
                    m=R==z
                    if m.sum()>=4 and not((B==c)&nd.binary_dilation(m,np.ones((3,3)),iterations=3)).any():ys,xs=np.where(m);ev.append((i,'laranja vermelho azul claro'.split()[c],int(xs.mean()),int(ys.mean())))
    return ev
def tiras(d,L=78):
    """defeito de laço que a média esconde: peça solta que só existe em alguns quadros, cor do pé que some quando o corpo baixa e enfeite que pisca"""
    from scipy import ndimage as nd
    ruim=0
    for f in sorted(glob.glob(d+'/*-*.png')):
        a=np.asarray(Image.open(f).convert('RGBA')).astype(int);n=a.shape[1]//L;Q=[a[:,i*L:(i+1)*L] for i in range(n)];av=[]
        k=[int((np.bincount(nd.label(q[...,3]>127,np.ones((3,3)))[0].ravel())[1:]>=3).sum()) for q in Q]
        if len(set(k))>1:av.append('peças soltas por quadro '+str(k))
        if not f.endswith('-anda.png'):
            base=max(np.where((q[...,3]>127).any(1))[0].max() for q in Q);C=[{} for _ in Q]
            for i,q in enumerate(Q):
                p=q[base-3:base];m=p[...,3]>127;c,v=np.unique((p[...,0]*65536+p[...,1]*256+p[...,2])[m],return_counts=True);C[i]=dict(zip(c.tolist(),v.tolist()))
            for c in {c for q in C for c in q}:
                v=[q.get(c,0) for q in C]
                if max(v)>=8 and min(v)==0:av.append('cor #%06x do pé some: %s'%(c,v))
        ev=pisca(Q)
        if len(ev)>PISCA:av.append('enfeite pisca %d vezes por laço (até %d): %s'%(len(ev),PISCA,', '.join('%s no quadro %d em %d,%d'%(c,i,x,y) for i,c,x,y in ev[:4])))
        if av:ruim+=1;print(os.path.basename(f),'·',' | '.join(av))
    print('tiras com defeito:',ruim);return ruim
def tabela(ref,novo):
    K=sorted({k for v in ref.values() for k in v},key=list(next(iter(ref.values()))).index if all(k in next(iter(ref.values())) for v in ref.values() for k in v) else str)
    F={k:faixa([v[k] for v in ref.values() if k in v]) for k in K};R={}
    for n,m in novo.items():R[n]={k:('abaixo' if m[k]<F[k][0] else 'acima' if m[k]>F[k][1] else 'ok') for k in K if k in m}
    return F,R
def escreve(saida,ref,novo):
    F,R=tabela(ref,novo);json.dump(dict(faixas=F,jogo=ref,novo=novo,julga=R),open(saida,'w',encoding='utf8'),ensure_ascii=False,indent=1,default=float)
    for n in novo:
        f=['%s %s (%g; jogo %g a %g)'%(k,v,novo[n][k],*F[k]) for k,v in R[n].items() if v!='ok'];print('%-14s %2d de %2d dentro%s'%(n,sum(v=='ok' for v in R[n].values()),len(R[n]),': '+' · '.join(f) if f else ''))
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');REGUA=os.path.join(RAIZ,'..','..','docs','regua-parecido.json')
def telas(d):
    from multiprocessing import Pool
    fs=sorted(glob.glob(d+'/*.png'))
    with Pool() as p:return dict(zip([os.path.basename(f)[:-4] for f in fs],p.map(abre_mapa,fs)))
def bonecos(d,lista='marcas'):
    M=json.load(open(os.path.join(RAIZ,'arte','gente','marcas.json'),encoding='utf8'));R={}
    for f in sorted(glob.glob(d+'/*.png')):
        n=os.path.basename(f)[:-4]
        if '-' in n:continue
        q=Image.open(f).convert('RGBA');R[n]=gente(q.crop(q.getbbox()),M.get('escala',1.3),M[lista].get(n))
    return R
if __name__=='__main__':
    modo,resto=sys.argv[1],sys.argv[2:];G=json.load(open(REGUA,encoding='utf8'))
    if modo=='prova':
        N=bonecos(os.path.join(RAIZ,'..','..','docs','referencias','reprovados'),'reprovados');F,R=tabela(G['gente'],N);escreve(os.devnull,G['gente'],N)
        passou=[n for n in N if not {R[n].get('cabeca'),R[n].get('cabeca_larga')}&{'acima'}];print('a régua reprova os exemplos recusados' if not passou else 'A RÉGUA DEIXOU PASSAR: '+', '.join(passou));sys.exit(bool(passou))
    if modo=='tiras':sys.exit(bool(tiras(resto[0])))
    if modo=='refaz':G['mapa']=telas(resto[1]);json.dump(G,open(REGUA,'w',encoding='utf8'),ensure_ascii=False,indent=0)
    else:escreve(resto[1] if len(resto)>1 else os.devnull,G[modo],(telas if modo=='mapa' else bonecos)(resto[0]))
