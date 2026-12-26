#!/usr/bin/env python3
"""Aumenta os chefes sem esticar pixel: cada quadro do pacote é redesenhado no tamanho novo, com contorno de 1 px, tons intermediários e luz na borda.

Uso: python3 -I arte/chefes.py <pasta com os quadros do pacote (id-animação.png e id.json)> sprites-chefes.js [id ...]   (PNG=<pasta> guarda também as folhas em png; JUNTA=1 mantém os outros chefes que já estão no arquivo)
  1. contorna em 4× com Scale2x duas vezes (a curva fica curva, não degrau) e desce para a escala pedida pela média
  2. volta para uma paleta: as cores do pacote mais os meios-tons entre vizinhas da mesma rampa, sem borrão nem cor nova
  3. contorno de 1 px por fora; o que sobrou de contorno por dentro vira a sombra do próprio corpo
  4. fio de luz em cima, do lado de onde vem a luz, e base mais escura, para o corpo grande ter volume
  5. o golpe que o pacote pinta chapado de branco dentro do quadro (a foice, o machado, o olhar) vira lâmina de luz: fio branco por fora e a rampa do chefe por dentro
As regras olham só os vizinhos de cada pixel: o desenho anda junto com o corpo e não treme entre os quadros.
"""
import sys,json,os,base64,io
import numpy as np
from PIL import Image

# escala de cada chefe: o alvo é 3 a 4 vezes a altura do herói (40 px), com o Dragão o mais comprido e o Senhor do Abismo o mais alto
ESCALA={'w_gryphon':2.0,'w_rider':1.4,'w_minotaur':1.75,'w_medusa':2.25,'w_dragon':2.1,'w_demon':1.75,'w_rainha':1.6}

hexa=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5))
# Golpes chapados do pacote: rampa do escuro ao claro e jeito de pintar (lamina: arco em volta do corpo; olhar: cone que sai do rosto).
GOLPE={'w_rider':('lamina',['#3a1a66','#6a34b0','#9a5ce0','#cfa0ff','#f2e2ff','#ffffff'],{'attack'}),
 'w_minotaur':('lamina',['#7a2a10','#c8561a','#f29a2e','#ffd46a','#fff2bc','#ffffff'],{'attack','attack2'}),
 'w_gryphon':('vento',['#1c5a70','#2f93b0','#6accdc','#b4f0f6','#f0ffff','#ffffff'],{'attack','attack2'}),
 'w_medusa':('olhar',['#265e18','#4f9a1e','#8ed03a','#ccf872','#f2ffc4','#ffffff'],{'attack'})}
# O Senhor do Abismo pousa no chão (o pacote mede o pé pela ponta da espada), e o rastro da espada troca o vermelho puro pela rampa de fogo dos efeitos.
PE={'w_demon':-10}
TROCA={'w_demon':{'#ff0000':'#c9281f','#b10001':'#7a1712','#fc2d01':'#f2561d','#f1af15':'#ffc23d'}}
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16

# A Medusa do pacote luta sem nada no peito; no tamanho novo ela ganha um peitoral de bronze. Os retângulos seguem o topo do cabelo de cada quadro.
VERDE=[hexa(h) for h in ('#134c4c','#33984b','#1e6f50','#5ac54f')]
BRONZE={hexa(a):hexa(b) for a,b in (('#f9e6cf','#ffe9a0'),('#f6ca9f','#e8b23e'),('#e69c69','#b0741f'),('#bf6f4a','#6e4416'),('#dc9879','#b0741f'),('#de9a7a','#b0741f'),('#f9c088','#e8b23e'),('#fad095','#e8b23e'))}
def topo(a):
    v=np.zeros(a.shape[:2],bool)
    for c in VERDE:v|=(a[...,:3]==c).all(-1)&(a[...,3]>127)
    v[90:]=False;ys,xs=np.where(v)
    return (float(np.median(xs[ys<=ys.min()+3])),int(ys.min())) if len(ys) else None
def peitoral(im,ref):
    a=np.array(im);t=topo(a)
    if t is None:return im
    dx,dy=round(t[0]-ref[0]),t[1]-ref[1];x0,x1,y0,y1=63+dx,77+dx,69+dy,78+dy
    if y1>95 or x0<0:return im
    r=a[y0:y1,x0:x1].copy()
    for c,n in BRONZE.items():a[y0:y1,x0:x1,:3][(r[...,:3]==c).all(-1)&(r[...,3]>127)]=n
    return Image.fromarray(a)

def golpe(im,jeito,rampa,z,centro):
    from scipy import ndimage as nd
    a=np.array(im);c=a[...,:3].astype(int);R=np.array([hexa(h) for h in rampa]);H,W=a.shape[:2]
    claro=(c.min(-1)>120)&(c.max(-1)-c.min(-1)<62) if jeito in ('lamina','vento') else (c.min(-1)>200)|((c[...,1]>200)&(c[...,1]>c[...,2]+60)&(c[...,0]<235))
    claro&=a[...,3]>127;piso=90 if jeito=='vento' else 420
    if jeito=='vento':
        # o peito e a cabeça do grifo também são brancos: o golpe é a mancha de uma cor só, sem os riscos das penas
        v=c.sum(-1)/3;lisa=lambda n:nd.maximum_filter(v,n)-nd.minimum_filter(v,n)<9;risco=(~lisa(3)).astype(float)
        liso=claro&lisa(7);l,n=nd.label(nd.binary_dilation(liso,np.ones((3,3)),iterations=2))
        q=nd.sum(liso,l,range(1,n+1)) if n else [];liso&=np.isin(l,[k+1 for k,t in enumerate(q) if t>70])
        inteiro=claro;liso=nd.binary_dilation(liso,np.ones((3,3)),iterations=12,mask=claro&(nd.uniform_filter(risco,7)<.5));claro=nd.binary_dilation(liso,np.ones((3,3)),iterations=4,mask=inteiro)
        jeito='lamina'
    l,n=nd.label(claro,np.ones((3,3)));out=a.copy()
    for i in range(1,n+1):
        m=l==i
        if m.sum()<(piso if jeito=='lamina' else 60)*z*z:continue
        # o contorno preto do arco sai junto: lâmina de luz não tem contorno
        junto=nd.binary_dilation(m,iterations=2)&~m&(c.sum(-1)<150)&(a[...,3]>127)&~nd.binary_dilation((c.sum(-1)>=150)&~claro&(a[...,3]>127),iterations=2);out[junto]=0
        ys,xs=np.where(m);b=BAYER[ys%4,xs%4]
        if jeito=='lamina':
            ang=np.degrees(np.arctan2(ys-centro[1],xs-centro[0])).astype(int)//3;r=np.hypot(xs-centro[0],ys-centro[1]);r0=np.full(121,1e9);r1=np.zeros(121);np.minimum.at(r0,ang+60,r);np.maximum.at(r1,ang+60,r)
            r0=nd.minimum_filter1d(r0,3);r1=nd.maximum_filter1d(r1,3);u=(r-r0[ang+60])/np.maximum(4,r1[ang+60]-r0[ang+60]);alfa=np.where(u<.16,0,np.clip((u-.08)/.4,0,1)**.9)
            k=np.where(u>.86,5,np.where(u>.7,4,np.where(u>.5,3,np.where(u>.3,2,np.where(u>.14,1,0)))))
        else:
            j=xs.argmax();ax,ay=xs[j],ys[j];d=nd.distance_transform_edt(m)[ys,xs];ang=np.arctan2(ys-ay,ax-xs+1e-6);r=np.hypot(xs-ax,ys-ay);far=r/max(1,r.max())
            raio=np.sin(ang*41+1.3)*.5+np.sin(ang*97)*.5;k=np.where(d<1.5,2,np.where(d<3.2,3,np.where(raio>.35,5,np.where(raio>-.35,4,3))));alfa=np.clip(1.25-far*.85+raio*.12,0,1)
        out[ys,xs,:3]=R[k];out[ys,xs,3]=np.where(alfa>b,255,0)
    out[out[...,3]==0]=0;return Image.fromarray(out)

def scale2x(a):
    p=np.pad(a,1,mode='edge');E=p[1:-1,1:-1];B=p[:-2,1:-1];D=p[1:-1,:-2];F=p[1:-1,2:];H=p[2:,1:-1]
    o=np.empty((a.shape[0]*2,a.shape[1]*2),a.dtype);c=(B!=H)&(D!=F)
    o[0::2,0::2]=np.where(c&(D==B),D,E);o[0::2,1::2]=np.where(c&(B==F),F,E)
    o[1::2,0::2]=np.where(c&(D==H),D,E);o[1::2,1::2]=np.where(c&(H==F),F,E);return o

def lab(c):
    c=np.asarray(c,float)/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)
    m=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]);x=c@m.T/np.array([.9505,1,1.089])
    f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)

def paleta(quadros):
    """Cores do pacote e, entre duas que aparecem encostadas e são da mesma família, o meio-tom."""
    from collections import Counter
    n=Counter();viz=Counter()
    for q in quadros:
        a=np.array(q);v=(a[...,0].astype(int)<<16)|(a[...,1].astype(int)<<8)|a[...,2];v=np.where(a[...,3]>127,v,-1)
        n.update(v[v>=0].tolist())
        for x,y in ((v[:,1:],v[:,:-1]),(v[1:],v[:-1])):
            m=(x>=0)&(y>=0)&(x!=y);lo=np.minimum(x[m],y[m]);hi=np.maximum(x[m],y[m]);viz.update(zip(lo.tolist(),hi.tolist()))
    cor=[c for c,k in n.items() if k>=12];rgb=lambda c:(c>>16&255,c>>8&255,c&255);L={c:lab(rgb(c)) for c in cor};P=[rgb(c) for c in cor]
    for (a,b),k in viz.items():
        if k<40 or a not in L or b not in L:continue
        d=np.linalg.norm(L[a]-L[b]);dh=np.linalg.norm(L[a][1:]-L[b][1:])
        if 9<d<46 and dh<26:
            A,B=np.array(rgb(a)),np.array(rgb(b));P.append(tuple(np.round((A+B)/2).astype(int)))
            if d>26:P+= [tuple(np.round(A*.75+B*.25).astype(int)),tuple(np.round(A*.25+B*.75).astype(int))]
    P=np.array(sorted(set(map(tuple,P))));return P,lab(P)

def dilata(m,n=1):
    for _ in range(n):
        p=np.pad(m,1);m=p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]
    return m

def aumenta(q,z,P,PL):
    a=np.array(q);h,w=a.shape[:2];a[a[...,3]<128]=0
    v=(a[...,0].astype(np.int64)<<16)|(a[...,1].astype(np.int64)<<8)|a[...,2]|(np.where(a[...,3]>0,1,0).astype(np.int64)<<24)
    g=scale2x(scale2x(v));A=(g>>24&1).astype(float);C=np.stack([g>>16&255,g>>8&255,g&255],-1).astype(float)*A[...,None]
    W,H=round(w*z),round(h*z)
    # média por área: cada pixel novo olha o pedaço de 4×/z do desenho em 4×
    def area(x):
        im=[Image.fromarray(x[...,k].astype(np.float32)) for k in range(x.shape[-1])];return np.stack([np.array(i.resize((W,H),Image.BOX)) for i in im],-1)
    al=area(A[...,None])[...,0];c=area(C)/np.maximum(al,1e-6)[...,None];dentro=al>=.5
    # nitidez antes de voltar para a paleta: sem ela a média deixa o desenho mole
    m=dentro[...,None];p=np.pad(np.where(m,c,0),((1,1),(1,1),(0,0)));pm=np.pad(dentro.astype(float),1);s=0;k=0
    for dy,dx,f in ((0,1,1),(0,-1,1),(1,0,1),(-1,0,1),(1,1,.5),(1,-1,.5),(-1,1,.5),(-1,-1,.5)):
        s=s+f*p[1+dy:H+1+dy,1+dx:W+1+dx];k=k+f*pm[1+dy:H+1+dy,1+dx:W+1+dx]
    c=np.where(m,np.clip(c+(c-s/np.maximum(k,1e-6)[...,None])*.55,0,255),0)
    L=lab(c.reshape(-1,3));idx=np.empty(len(L),int)
    for i in range(0,len(L),20000):idx[i:i+20000]=((L[i:i+20000,None]-PL[None])**2).sum(-1).argmin(1)
    out=P[idx].reshape(H,W,3).astype(float);Lum=PL[idx][:,0].reshape(H,W)
    # contorno: 1 px por fora na cor mais escura de perto; o segundo pixel escuro vira sombra do corpo
    fora=~dentro;borda=dentro&dilata(fora);miolo=dentro&~borda;segunda=miolo&dilata(borda)&(Lum<17)
    escuro=P[PL[:,0].argmin()].astype(float);out[borda&(Lum>16)]=out[borda&(Lum>16)]*.28+escuro*.72
    if segunda.any():
        claro=miolo&~segunda&(Lum>=17);s=np.zeros_like(out);k=np.zeros((H,W));p=np.pad(out*claro[...,None],((2,2),(2,2),(0,0)));pk=np.pad(claro.astype(float),2)
        for dy in range(-2,3):
            for dx in range(-2,3):
                if dx or dy:s+=p[2+dy:H+2+dy,2+dx:W+2+dx];k+=pk[2+dy:H+2+dy,2+dx:W+2+dx]
        t=segunda&(k>2);out[t]=(s[t]/k[t][:,None])*.52+escuro*.1
    # fio de luz: logo abaixo do contorno de cima, só onde o corpo não é preto
    cima=np.zeros_like(borda);cima[1:]=borda[:-1];fio=cima&miolo&(Lum>=17);out[fio]=np.clip(out[fio]*1.16+16,0,255)
    ys=np.where(dentro.any(1))[0]
    if len(ys):
        pe=ys[-1];alt=max(1,pe-ys[0]);y=np.arange(H)[:,None];f=np.clip((y-(pe-alt*.3))/(alt*.3),0,1)*.16;out=out*(1-f[...,None]*miolo[...,None])
    r=np.zeros((H,W,4),np.uint8);r[...,:3]=np.clip(out,0,255);r[...,3]=np.where(dentro,255,0);r[~dentro]=0;return Image.fromarray(r)

def main():
    pasta,saida,*ids=sys.argv[1:];ids=ids or list(ESCALA);pacote={}
    for i in ids:
        m=json.load(open(f'{pasta}/{i}.json'));z=ESCALA[i];folhas={k:Image.open(f'{pasta}/{i}-{k}.png').convert('RGBA') for k in m['anims']}
        q={k:[f.crop((j*f.width//m['anims'][k]['n'],0,(j+1)*f.width//m['anims'][k]['n'],f.height)) for j in range(m['anims'][k]['n'])] for k,f in folhas.items()}
        m['foot']+=PE.get(i,0)
        if i in TROCA:
            for k,l in q.items():
                for n,x in enumerate(l):
                    b=np.array(x);o=b.copy()
                    for c,d in TROCA[i].items():o[(b[...,:3]==hexa(c)).all(-1)&(b[...,3]>127),:3]=hexa(d)
                    l[n]=Image.fromarray(o)
        if i=='w_medusa':ref=topo(np.array(q['idle'][0]));q={k:[peitoral(x,ref) for x in l] for k,l in q.items()}
        P,PL=paleta([x for l in q.values() for x in l]);novo={k:[aumenta(x,z,P,PL) for x in l] for k,l in q.items()};W,H=next(iter(novo.values()))[0].size
        if i in GOLPE:jeito,rampa,ks=GOLPE[i];cx,cy=m['ax']*z,(m['foot']-m['height']*.55)*z;novo={k:[golpe(x,jeito,rampa,z,(cx,cy)) if k in ks else x for x in l] for k,l in novo.items()}
        print(i,'escala',z,'altura',round(m['height']*z),'quadro',W,'x',H,'paleta',len(P));os.makedirs(os.path.dirname(saida) or '.',exist_ok=True)
        an={}
        for k,l in novo.items():
            f=Image.new('RGBA',(W*len(l),H));[f.paste(x,(j*W,0)) for j,x in enumerate(l)];os.environ.get('PNG') and f.save(f"{os.environ['PNG']}/{i}-{k}.png")
            b=io.BytesIO();f.save(b,'WEBP',lossless=True,quality=100,method=6);an[k]={'n':len(l),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
        pacote[i]={**{k:v for k,v in m.items() if k!='anims'},'w':W,'foot':round(m['foot']*z),'ax':round(m['ax']*z),'height':round(m['height']*z),'width':round(m['width']*z),'scale':1,'lift':round(m.get('lift',0)*z),'alto':max(round(m['foot']*z)-x.getbbox()[1] for k,l in novo.items() if k in ('idle','walk','run','move') for x in l),'anims':an}
    if os.environ.get('JUNTA') and os.path.exists(saida): # refaz só os ids pedidos e guarda os outros do arquivo
        t=open(saida,encoding='utf8').read();pacote={**json.loads(t[t.index('{'):t.rindex('}')+1]),**pacote}
    open(saida,'w').write('// Gerado por arte/chefes.py: os chefes de sala no tamanho novo, redesenhados a partir dos quadros do pacote. Não editar à mão.\n// alto: do pé ao ponto mais alto parado e andando, para a barra de vida e o nome.\nconst chefesKit='+json.dumps(pacote,separators=(',',':'))+';\n')
    print('KB',os.path.getsize(saida)//1024)
if __name__=='__main__':main()
