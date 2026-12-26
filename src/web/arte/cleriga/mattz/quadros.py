# Monta cada quadro com as peças do desenho do Guthierre
import sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from desenho import *
PI2=2*math.pi
cor=lambda c:tuple(int(PAL[c][i:i+2],16) for i in(0,2,4))+(255,)
# ---------- vestido: o desenho original esticado sobre o passo, linha a linha, sem perder dobra nem barra ----------
_L={y:min(x for x,k in SAIA if k==y) for y in range(57,68)};_R={y:max(x for x,k in SAIA if k==y) for y in range(57,68)};_M=46.5
def vestido(xl,xr,yl,yr,meio=0.,top=57,dx=0):
    """xl,xr = pontas da barra; yl,yr = última linha da barra em cada ponta; meio = quanto a fenda anda; top = linha da cintura; dx = desvio da cintura"""
    r={}
    for x in range(int(min(xl,_L[57]+dx))-2,int(max(xr,_R[57]+dx))+3):
        u=min(1,max(0,(x-xl)/max(1,xr-xl)));fim=round(yl+(yr-yl)*u)
        for y in range(top,fim+1):
            de=fim-y                                        # a barra (3 linhas) não encolhe; o resto do pano estica ou encolhe
            o=67-de if de<3 else 57+(y-top)*7/max(1,fim-3-top)
            o=min(67,max(57,round(o)));t=(o-57)/9 if o<67 else 1
            a0,b0=_L[o],_R[o];f0=(_L[o]-_L[57])/(_L[66]-_L[57]);f1=(_R[o]-_R[57])/(_R[66]-_R[57])
            a=_L[57]+dx+(xl-_L[57]-dx)*f0;b=_R[57]+dx+(xr-_R[57]-dx)*f1;m=_M+dx*(1-t)+meio*t;a,b=round(a),round(b)
            if not a<=x<=b:continue
            s=a0+(x-a)*(_M-a0)/max(.5,m-a) if x<=m else b0-(b-x)*(b0-_M)/max(.5,b-m)
            c=SAIA.get((min(b0,max(a0,round(s))),o))
            if c:r[(x,y)]=c
    return r
def pano(top,yl,yr,cx=45.,qx=0,meio=0.,alvo=1.,mais=0):
    """saia que não encolhe: quando a cintura desce ou a barra sobe, o pano abre para os lados até ter a mesma quantidade de pixels do desenho (alvo = fração)"""
    n=len(SAIA)*alvo;melhor=None
    for w in range(18,34):
        xl=round(cx-w/2+.01);xr=xl+w;d=abs(len(vestido(xl,xr,yl,yr,meio,top,qx))-n)
        if melhor is None or d<melhor[0]:melhor=(d,xl,xr)
    return (melhor[1]-mais,melhor[2]+mais,yl,yr)
# ---------- cabelo: a mecha comprida ondula em colunas inteiras, então nunca abre buraco ----------
def cabelo(amp,fase,sobe=0.,cab=(0,0),tor=(0,0),estica=0.,rabo=None):
    """rabo = descida da ponta (meio, ponta), para a mecha chegar um pouco depois da cabeça em vez de ondular sozinha"""
    r={}
    for (x,y),c in CABELO.items():
        if rabo:
            r[(x+cab[0],y+(cab[1] if x>=38 else rabo[0] if x>=32 else rabo[1]))]=c;continue
        k=max(0,(42-x)/14);dy=-sobe*k**1.3+amp*k*(math.sin(fase+2.2*k)-(math.sin(2.2*k) if amp and sobe==0 else 0));r[(x+cab[0]-round(estica*k),y+round(dy)+cab[1])]=c
    if estica:
        for (x,y) in list(r):
            if (x+2,y) in r and (x+1,y) not in r:r[(x+1,y)]=r[(x+2,y)]
    if amp:
        for (x,y) in [k for k in r if k[0]<45]:                        # tira ponta de 1 pixel que a onda deixaria espetada
            if not any((x+a,y+b) in r for a,b in((1,0),(-1,0),(0,-1))):del r[(x,y)]
    return r
# ---------- braço do cetro ----------
def manga_passo(hx,hy,tx,ty):
    """Na caminhada, só o tecido entre o cotovelo e o punho se estende."""
    x,y=51+tx,52+ty
    largura=hx-2-x
    tecido=L((y,  x,"62662"[:largura]),
             (y+1,x,"B2222"[:largura]),
             (y+2,x,"72777"[:largura]),
             (y+3,x,"B7BBB"[:largura]))
    # A barra dourada segue a mão, inclusive no atraso de um quadro ao respirar.
    punho=L((hy-1,hx-2,"84"),(hy,hx-2,"48"),(hy+1,hx-2,"81"),(hy+2,hx-2,"3."))
    return {**tecido,**punho}

def manga(hx,hy,tx=0,ty=0):
    """manga do ombro de trás até a mão em (hx,hy); com a mão perto do corpo o cotovelo desce, esticada o braço fica reto"""
    ox,oy=49+tx,53+ty;px,py=hx-1,hy;r={};d=math.hypot(px-ox,py-oy);sobra=max(0,9-d)*.55;n=max(abs(px-ox),abs(py-oy),1);deitada=abs(px-ox)>=abs(py-oy)
    for i in range(n+1):
        t=i/n;x,y=ox+(px-ox)*t,oy+(py-oy)*t+(sobra*math.sin(math.pi*t) if deitada else 0);pun=i>=n-1
        faixa=("8","1","3") if pun and i==n-1 else ("4","8","1") if pun else ("2","7","B") if t>.3 else ("7","9","E")
        for k,c in enumerate(faixa):
            if deitada:r[(round(x),round(y)-1+k)]=c
            else:r[(round(x)-1+k,round(y))]=c
    return r
PERTO={ # antebraço e mão da frente
'solto':(ANTE_P,MAO_P),
't2':(L((54,38,"2667"),(55,37,"2667"),(56,36,"2667"),(57,35,"4441")),L((58,34,"ACH"),(59,34,"ACI"),(60,34,"AH"))),
't1':(L((54,38,"6667"),(55,38,"667"),(56,37,"667"),(57,36,"4441")),L((58,36,"ACH"),(59,36,"ACI"),(60,37,"AH"))),
'f1':(L((54,39,"6667"),(55,39,"66627"),(56,40,"666241"),(57,42,"77241"),(58,44,"BB")),L((56,46,"AC"),(57,47,"ACH"),(58,47,"ACI"),(59,48,"AH"))),
'f2':(L((54,40,"66662"),(55,40,"6666244"),(56,41,"2666241"),(57,43,"B7741")),L((54,47,"AC"),(55,47,"ACH"),(56,48,"ACI"),(57,48,"AH"))),
'peito':(L((54,38,"26667"),(55,38,"6666624"),(56,38,"26666241"),(57,39,"BB7741"),(58,41,"EE")),L((53,46,"AC"),(54,45,"AAAC"),(55,45,"ACCH"),(56,46,"EEE"))),
'chao':(L((54,38,"2667"),(55,38,"667"),(56,38,"667"),(57,37,"4441")),L((58,37,"ACH"),(59,37,"ACCH")))}
def Q(cab=(0,0),tor=(0,0),aur=None,bp='solto',mp=None,mao=(55,53),cet=((55,47),(55,66)),luz=False,saia=None,top=57,qx=0,meio=0.,perto=None,longe=None,cabelo_=(0,0.,0.,0.),olho=False,branco=False,aurluz=False,semcetro=False,atras=False,pes=(0,0),rig=False,incl=0,rabo=None,gcab=0):
    """rig = corpo de cima inteiro desce junto (cetro, mão e braço do desenho, sem redesenhar); incl = quanto o ombro passa da cintura; gcab = graus que a cabeça pende"""
    if rig:mao=(55+tor[0],53+tor[1]);cet=((55+tor[0],47+tor[1]),(55+tor[0],66+tor[1]))
    d=dict(locals());d['aur']=cab if aur is None else aur;d['mp']=mp or (tor[0]+incl,tor[1]);return d
Z=dict(aureola=0,cabelo=1,ombro_longe=3,antebraco_longe=3.5,coxa_longe=4,bota_longe=5,coxa_perto=6,bota_perto=7,saia=8,torso=9,cabeca=10,olho_perto=11,olho_longe=12,cetro=13,mao_longe=14,antebraco_perto=15,mao_perto=16,ombro_perto=17)
def tomba(p,t,k):
    return {(x+t[0]+round(k*(56-y)/7),y+t[1]):c for (x,y),c in p.items()}
_perna=perna
def perna(pose,lado):
    """ela é mais baixa que o Arqueiro: o pé que passa fica 1 px mais atrás, para não dar pulo"""
    c,b=_perna(pose,lado);return (anda(c,-1),anda(b,-1)) if pose=='passa' else (c,b)
def pecas(q):
    o={};A=lambda p,g:anda(p,*(q[g] if isinstance(g,str) else g));luz=q['aurluz']
    if q['aur'] is not False:o['aureola']={k:({'8':'4','4':'5','5':'G'}.get(c,c) if luz else c) for k,c in A(AUREOLA,'aur').items()}
    if q.get('ampla'):
        halo=o['aureola']
        o['aureola']={(x+d,y):c for (x,y),c in halo.items() for d in ((-1,0,1) if x==47 else (-1,) if x<47 else (1,))}
    o['cabelo']={**tomba(FUNDO,q['tor'],q['incl']),**cabelo(q['cabelo_'][0],q['cabelo_'][1],q['cabelo_'][2],q['cab'],q['tor'],q['cabelo_'][3],q['rabo'])}
    if q['perto']:
        o['coxa_perto'],o['bota_perto']=perna(q['perto'],'perto');o['coxa_longe'],o['bota_longe']=perna(q['longe'],'longe')
    else:o['bota_perto'],o['bota_longe']=anda(SAPATO_P,q['pes'][0]),anda(SAPATO_L,q['pes'][1])
    o['saia']=anda(SAIA,q['qx'],q['saia']) if isinstance(q['saia'],int) else vestido(*q['saia'],q['meio'],q['top'],q['qx']) if q['saia'] else anda(SAIA,q['qx'])
    if q['perto']:                                                    # perna que sairia pelo lado do vestido fica por baixo do pano
        barra=max(y for _,y in o['saia'])
        for n in('coxa_perto','coxa_longe','bota_perto','bota_longe'):o[n]={k:c for k,c in o[n].items() if k[1]>=barra-(5 if q['longe']=='erguida' else 1)}
    o['torso'],o['cabeca']=tomba(TORSO,q['tor'],q['incl']),A(CABECA,'cab')
    # Na subida o tecido segue a cintura um quadro depois. Estender a faixa de ouro.
    if q['top']==58+q['tor'][1]:
        o['torso'].update(anda({k:c for k,c in TORSO.items() if k[1]==56},0,q['tor'][1]+1))
    f=q['olho'];o['olho_perto'],o['olho_longe']=A(FECHA_P if f else OLHO_P,'cab'),A(FECHA_L if f else OLHO_L,'cab')
    if q['gcab']:                                                     # cabeça pendida: rosto e olhos giram juntos em torno do pescoço
        t=gira({**CABECA,**(FECHA_P if f else OLHO_P),**(FECHA_L if f else OLHO_L)},q['gcab'],48,49);o['cabeca']=anda(t,*q['cab']);del o['olho_perto'],o['olho_longe']
    h=q['mao'];parada=h==(55,53) or q['rig']
    empunhadura=(h[0]-55,h[1]-53)
    if not q['semcetro']:
        # Sem ângulo de ataque, a cruz e a haste acompanham a mesma mão pixel a pixel.
        if q['cet'] is None:
            o['cetro']=anda(CETRO,*empunhadura)
        else:
            (a,b),(c,d)=q['cet']
            o['cetro']=anda(CETRO,*q['tor']) if q['rig'] and not q['luz'] else dict(CETRO) if ((a,b),(c,d))==((55,47),(55,66)) and not q['luz'] else cetro(a,b,c,d,q['luz'])
    s_=(q['tor'][0]+q['incl'],q['tor'][1]);o['ombro_longe']=anda(OMBRO_L,*s_)
    if q['cet'] is None:
        o['antebraco_longe']=manga_passo(*h,*s_)
    else:
        o['antebraco_longe']=anda(ANTE_L,*(q['tor'] if q['rig'] else (0,0))) if parada else manga(*h,*s_)
    o['mao_longe']=anda(MAO_L,*empunhadura)
    a,m=PERTO[q['bp']];o['antebraco_perto'],o['mao_perto']=A(a,'mp'),A(m,'mp');o['ombro_perto']=anda(OMBRO_P,*s_)
    return sorted([(n,3.2 if n=='cetro' and q['atras'] else Z[n],{k:c for k,c in p.items() if 0<=k[1]<=CHAO and 0<=k[0]<W}) for n,p in o.items() if p],key=lambda t:t[1])
def junta(q):
    r={}
    for n,z,p in pecas(q):r.update(p)
    for y in range(40,68):                                            # furo de 1 pixel no meio do cabelo: fecha com a cor da sombra do cabelo
        for x in range(20,52):
            if (x,y) not in r and all((x+a,y+b) in r for a,b in((1,0),(-1,0),(0,1),(0,-1))):r[(x,y)]='3'
    return r
def pinta(P,branco=False):
    im=Image.new('RGBA',(W,H));[im.putpixel(k,(255,255,255,255) if branco else cor(c)) for k,c in P.items()];return im
def quadro(q):return pinta(q['pronto'] if 'pronto' in q else junta(q),q.get('branco'))
def gira(P,graus,cx,cy):
    """gira o desenho em torno de (cx,cy), ampliando antes pela regra Scale2x (3 vezes) para as linhas não serrilharem"""
    x0,y0=min(x for x,_ in P)-1,min(y for _,y in P)-1;w=max(x for x,_ in P)-x0+2;h=max(y for _,y in P)-y0+2;G=[[P.get((x+x0,y+y0)) for x in range(w)] for y in range(h)]
    for _ in range(3):
        h,w=len(G),len(G[0]);N=[[None]*(w*2) for _ in range(h*2)];g=lambda x,y:G[y][x] if 0<=x<w and 0<=y<h else None
        for y in range(h):
            for x in range(w):
                p,a,b,c,d=G[y][x],g(x,y-1),g(x+1,y),g(x-1,y),g(x,y+1)
                N[2*y][2*x]=a if c==a and c!=d and a!=b else p;N[2*y][2*x+1]=b if a==b and a!=c and b!=d else p;N[2*y+1][2*x]=c if d==c and d!=b and c!=a else p;N[2*y+1][2*x+1]=d if b==d and b!=a and d!=c else p
        G=N
    r=math.radians(graus);co,se=math.cos(r),math.sin(r);R={}
    for y in range(H):
        for x in range(W):
            u,v=x-cx,y-cy;X,Y=cx+u*co+v*se,cy-u*se+v*co;i,j=int((X-x0+.5)*8),int((Y-y0+.5)*8)
            if 0<=j<len(G) and 0<=i<len(G[0]) and G[j][i]:R[(x,y)]=G[j][i]
    return R
