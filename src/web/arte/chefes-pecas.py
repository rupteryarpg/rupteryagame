#!/usr/bin/env python3
# Peças das mecânicas dos chefes de sala (chefes-mecanicas.js), feitas com a arte das próprias arenas: a coluna do Átrio de Bronze, a pedra da
# Fenda, o mármore do Jardim de Pedra. Lê as folhas embutidas em ../lateral-arte-*.js e escreve ../chefes-arte.js.
# Uso, em src/web: python3 arte/chefes-pecas.py [prova.png]       (precisa de Pillow com webp e numpy)
import base64,io,json,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
RAIZ=Path(__file__).resolve().parent.parent
def folha(arquivo,cena,camada):
    s=(RAIZ/arquivo).read_text();i=s.index(cena);m=re.compile(r'"?'+camada+r'"?\s*:\s*"?(?:data:image/webp;base64,)?([A-Za-z0-9+/=]{200,})').search(s,i)
    if not m:
        m=re.compile(camada+r'[^{}]{0,120}?data:image/webp;base64,([A-Za-z0-9+/=]+)').search(s,i)
    return np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'))
hexa=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
rng=np.random.default_rng(7)
def contorno(a,cor=(20,16,22)):
    # Um pixel escuro em volta do que ficou recortado, como nos sprites do jogo.
    h,w=a.shape[:2];o=np.zeros((h+2,w+2,4),np.uint8);o[1:-1,1:-1]=a;c=o[...,3]>0;v=np.zeros_like(c)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):v|=np.roll(c,(dy,dx),(0,1))
    o[v&~c]=[*cor,255];return o
def cola(d,s,x,y):
    h,w=s.shape[:2];r=d[y:y+h,x:x+w];m=s[...,3]>0;r[m]=s[m]
P={}

# ── Coluna minoica do Átrio de Bronze, sem a parede atrás. A do cenário tem 171 px; aqui o fuste perde as fiadas do meio.
b=folha('lateral-arte-bronze.js','bronze1','plano')
# (linha de cima, linha de baixo, coluna da esquerda, da direita), medido na folha.
perfil=[(98,107,661,701),(107,111,664,700),(111,117,664,698),(117,121,667,694),(121,124,670,692),(124,190,669,691),(190,196,668,692),(196,251,670,691),(251,256,668,692),(256,260,670,690),(260,268,667,695)]
def recorta(linhas):
    o=np.zeros((len(linhas),44,4),np.uint8)
    for j,y in enumerate(linhas):
        for a,z,e,d in perfil:
            if a<=y<z:o[j,e-659:d-659]=b[y,e:d]
    o[...,3]=np.where(o[...,3]>0,255,0);return o
inteira=recorta([*range(98,138),*range(182,200),*range(214,226),*range(238,268)])
# No cenário o alto da coluna está na sombra do teto; solta no meio da sala, ela recebe a mesma luz do resto.
inteira[:42,:,:3]=np.clip(inteira[:42,:,:3]*np.linspace(1.75,1.12,42)[:,None,None]+6,0,255)
P['coluna']=contorno(inteira)
toco=recorta([*range(222,268)]);quebra=np.clip(np.cumsum(rng.integers(-3,4,44))+9,2,19)
for x in range(44):
    c=np.flatnonzero(toco[:,x,3]);
    if len(c) and c[0]<24:
        toco[:quebra[x],x]=0
        for k,cor in enumerate(['#e8c49a','#b98a62']):
            if toco[quebra[x]+k,x,3]:toco[quebra[x]+k,x,:3]=hexa(cor)
cacos=np.zeros((46,84,4),np.uint8);cola(cacos,toco,20,0)
for x,y,w,h,fx,fy in((2,36,13,8,672,140),(9,40,8,5,676,190),(61,34,15,9,671,205),(74,39,8,6,678,150),(56,41,7,4,674,230)):
    c=b[fy:fy+h,fx:fx+w].copy();c[...,3]=255;c[0,:,:3]=np.clip(c[0,:,:3].astype(int)+46,0,255);c[-1,:,:3]=c[-1,:,:3]//2;c[0,0]=c[0,-1]=c[-1,0]=c[-1,-1]=0
    cola(cacos,contorno(c),x,y-1 if y+h+1>46 else y) if y+h+2<=46 else cola(cacos,contorno(c)[:46-y],x,y)
P['coluna-quebrada']=contorno(cacos)

# ── Pilar do Abismo: o batente de tijolo da porta da Fenda. Aceso é o mesmo pilar com a luz do vazio nas juntas.
f=folha('lateral-arte-fenda.js','fenda1','folha')
p=f[570:632,402:430].copy();lum=p[...,:3].astype(float)@[.3,.59,.11]
p[:,-1,:3]=[20,14,30];som=np.ones(28);som[:2]=1.18;som[-7:]=[.92,.86,.78,.7,.62,.55,1]
p[...,:3]=np.clip(p[...,:3]*som[None,:,None],0,255);m=p[...,3]>0
base=np.zeros((70,34,4),np.uint8);cola(base,p,3,0)
for j,(e,d,k) in enumerate([(1,33,1.25),(1,33,1.0),(0,34,.9),(0,34,.8),(0,34,.66),(0,34,.5),(1,33,.36),(2,32,.22)]):
    linha=np.resize(f[600+j,402:428,:3],(d-e,3));base[62+j,e:d,:3]=np.clip(linha*k*.8+np.array([46,34,66])*k*.35,0,255);base[62+j,e:d,3]=255
P['pilar']=contorno(base,(18,12,28))
g=P['pilar'].copy();L=g[...,:3].astype(float)@[.3,.59,.11];c=g[...,3]>0;junta=c&(L<34);dentro=c.copy()
for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):dentro&=np.roll(c,(dy,dx),(0,1))
junta&=dentro;perto=np.zeros_like(junta)
for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):perto|=np.roll(junta,(dy,dx),(0,1))
g[...,:3]=np.where(c[...,None],np.clip(g[...,:3]*1.05+[44,14,2],0,255),0);g[perto&c&~junta,:3]=np.clip(g[perto&c&~junta,:3].astype(int)+[92,38,6],0,255)
miolo=junta&np.roll(junta,1,1)|junta&np.roll(junta,1,0);g[junta,:3]=hexa('#ff7a1c');g[miolo,:3]=hexa('#ffe6a0')
P['pilar-aceso']=g

# ── Escudo de espelho no pedestal de mármore do Jardim de Pedra, com o bronze do Átrio.
j=folha('lateral-arte-jardim.js','jardim1','plano');q=j[232:272,810:853].copy();q[...,3]=255
ped=q[[*range(0,12),*range(16,24),*range(31,38)]][:,[*range(0,16),*range(27,43)]].copy()
for y in range(ped.shape[0]):
    e,d=(0,32) if y<9 or y>=ped.shape[0]-6 else (4,29);ped[y,:e]=0;ped[y,d:]=0
bz=[hexa(x) for x in ('#2c140c','#6a3216','#a85a1c','#d98a30','#f6c062','#ffeab0')];es=[hexa(x) for x in ('#26324a','#46608a','#7ca2c6','#b4d8ea','#e8faff')]
R=13;esc=np.zeros((R*2+1,R*2+1,4),np.uint8);B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
for y in range(R*2+1):
    for x in range(R*2+1):
        dx,dy=x-R,y-R;r=(dx*dx+dy*dy)**.5
        if r>R+.3:continue
        luz=(-dx*.6-dy*.8)/R;t=B[y%4,x%4]
        if r>R-3.4:k=np.clip((luz+1)/2*4.6+t-.3+(1 if abs(r-(R-1.7))<.7 else 0),0,5);c=bz[int(k)]
        elif r>R-4.5:c=bz[0]
        else:
            faixa=(dx+dy*1.0);k=(1.2+luz*1.5+t*.9)+(2.2 if -4<faixa<0 else 1.2 if 3<faixa<5 else 0);c=es[int(np.clip(k,0,4))]
        esc[y,x]=[*c,255]
e=np.zeros((51,34,4),np.uint8);cola(e,contorno(ped,(38,30,28)),0,51-ped.shape[0]-2);cola(e,contorno(esc),3,0)
P['espelho']=e

# ── Elo da corrente do Minotauro: ferro frio com fio de bronze, no mesmo desenho das correntes da Fenda.
fe=[hexa(x) for x in ('#15131c','#3a3846','#66667a','#9a9cb0','#d6d8e4')]
elo=['..11111111....','.1344443331...','1431111113211.','1321....12233.','1321....12222.','1331111113211.','.1322222231...','..11111111....']
a=np.zeros((8,14,4),np.uint8)
for y,l in enumerate(elo):
    for x,c in enumerate(l):
        if c!='.':a[y,x]=[*fe[int(c)-0 if c!='1' else 0],255]
P['elo']=a

# ── Mecânica da Rainha: a coroa em brasa e o caldeirão de água onde ela apaga (o caldeirão vazio é o que o Diabo do Caldeirão larga ao morrer).
t=(RAIZ/'sprites-inferno.js').read_text(encoding='utf8');K,_=json.JSONDecoder().raw_decode(t[t.index('{"inf_condenado"'):]);an=K['inf_caldeirao']['anims']['death'];im_=np.array(Image.open(io.BytesIO(base64.b64decode(an['src'].split(',')[1]))).convert('RGBA'));q=im_[:,(an['n']-1)*an['w']:].copy();q[q[...,3]<200]=0
ys,xs=np.where(q[...,3]>0);y1=ys.max();lin=[y for y in range(im_.shape[0]) if (q[y,:,3]>0).sum()>=24];q=q[lin[0]:y1+1];xs=np.where((q[...,3]>0).any(0))[0];q=q[:,xs.min():xs.max()+1];h,w=q.shape[:2]
def agua(p,cheio):
    a=np.zeros((h+6,w,4),np.uint8);a[6:]=p;Y,X=np.mgrid[0:h+6,0:w].astype(float);e=((X-(w-1)/2)/(w/2-3))**2+((Y-9)/3.6)**2;m=e<1;ag=[hexa(x) for x in (('#0e2a44','#1c5a80','#3a9ac4','#8edcf0','#e8fcff') if not cheio else ('#3a2a2a','#7a6a66','#b0a49c','#dcd4c8','#ffffff'))]
    k=np.clip(1.6+1.8*np.sin(X*.55+Y*1.7)+(Y<8)*1.0,0,4).astype(int)
    for y,x in zip(*np.where(m)):a[y,x]=[*ag[k[y,x]],255]
    b=(e>=1)&(e<1.42);
    for y,x in zip(*np.where(b)):a[y,x]=[*(hexa('#8a8c98') if Y[y,x]<9 else hexa('#3a3c48')),255]
    return contorno(a,(14,12,16))
P['caldeirao']=agua(q,0);P['caldeirao-cheio']=agua(q,1)
ouro={'0':'#3a1a08','1':'#8a4a14','2':'#d08a24','3':'#f6c84a','4':'#fff0a8','r':'#c81e1e','R':'#ff7a5a','b':'#ff9a3a'}
co=['...b.....b.....b...','..b4b...b4b...b4b..','..32....343....23..','.332.2..333..2.233.','.3322323333323.233.','.33333333333333332.','.3223r3323r3323222.','.332rRr32rRr32r222.','.3333r3333r33332222','.1222222222222221..','..11111111111111...']
a=np.zeros((len(co),19,4),np.uint8)
for y,l in enumerate(co):
    for x,c in enumerate(l[:19]):
        if c!='.':a[y,x]=[*hexa(ouro[c]),255]
P['coroa']=contorno(a,(30,12,6))

# ── Folha única e índice {nome:[x,y,w,h]}; o pé de cada peça é o meio da borda de baixo.
W=max(256,sum(v.shape[1]+1 for v in P.values()));H=max(v.shape[0] for v in P.values());o=np.zeros((H,W,4),np.uint8);x=0;ind={}
for n,v in P.items():cola(o,v,x,0);ind[n]=[x,0,v.shape[1],v.shape[0]];x+=v.shape[1]+1
im=Image.fromarray(o[:,:x]);buf=io.BytesIO();im.save(buf,'WEBP',lossless=True,quality=100,method=6)
(RAIZ/'chefes-arte.js').write_text('// Peças das mecânicas dos chefes: colunas, pilar, espelho, corrente, coroa e caldeirão. Gerado por arte/chefes-pecas.py. Não editar à mão.\nconst CHEFES_ARTE='+json.dumps({'p':ind,'src':'data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()},separators=(',',':'))+'\n')
print({n:v.shape[1::-1] for n,v in P.items()},len(buf.getvalue()),'bytes')
if len(sys.argv)>1:
    s=4;k=Image.new('RGBA',im.size,(86,84,96,255));k.alpha_composite(im);k.resize((im.width*s,im.height*s),0).convert('RGB').save(sys.argv[1])
