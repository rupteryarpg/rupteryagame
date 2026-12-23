# Nerethis. Margens do Estige: a boca da gruta ao longe põe tudo em contraluz; caveira que verte o rio, a barca de Caronte, o templo afogado
# entre anjos e o cais, sobre areia negra molhada com estrado de tábuas. Cripta Submersa: mais fundo, a luz vem da cascata e do veio ciano que
# corre nas fendas do basalto; serpente de osso que atravessa a tela, dragão de pedra na porta da cripta e a caixa torácica do leviatã.
# `tetos`, `colunas`, `estalagmite` e `barca` também servem à dungeon (dungeon_nerethis.py): não mude o que elas devolvem.
import sys
from ceus import *
import pecas as PC
from cnossos import Noite, capim_da_frente
BREU='080b14'
P_LAJE=pal('10131d 1a1e29 232834 2d3440 38414d 46515c 58656e 74838a')
P_MUSGO=pal('0e141d 141d27 1b2932 23373e 2e484c 3f5f5d 5a7f76 86a796')
P_TERRA=pal('140f18 1f1822 2b212b 382b34 48373f 5d474d 7a5f62')
P_ROCHA=pal('0f0c14 1d1620 2f222d 46323d 63464f 855f64 ab7f7e d0a59b')
P_AGUA=pal('0b2230 12384a 1d5468 2f7a8c 54a6b2 93d2d2 d3f2e6')
P_OSSO=pal('1a1a26 34343e 5a5a5e 8a8780 bcb6a4 ece4cc')
AZUL=pal('0f1420 1a2232 283448 3b4b60 54687c 768c9b a2b5bb d4dfdc')
P_FRENTE=pal('0a0810 150f18 221821 33242d 49333c 634850 85666a');P_DENTRO=pal('05070d 0b0d16 14121c 1e1822 2b212b')
def ar(p,cor,f): return (p*(1-f)+pal(cor)[0]*f).round().astype(np.uint8)
def tetos(w,h,seed,p,cor,f,n=26,comp=(20,90),corpo=60):
    """teto de caverna com estalactites. Repete na largura"""
    r=random.Random(seed);b=corpo+(linha(w,120,seed,4,True)-.5)*corpo*.9;b0=b.mean()
    for _ in range(n):
        x=r.randrange(w);c=r.randrange(*comp);l=r.randrange(6,20);d=np.abs((np.arange(w)-x+w//2)%w-w//2);b=np.maximum(b,np.where(d<l,b0*.7+c*np.clip(1-d/l,0,1)**1.3,0))
    yy=np.arange(h)[:,None];m=yy<b;o=escarpa(m[::-1],seed,p,3,7,.2,False)[::-1];return nevoa(o,cor,f)
def colunas(w,h,seed,p,cor,f,n=7,grossa=(14,34)):
    """colunas de rocha que ligam o chão ao teto"""
    r=random.Random(seed);m=np.zeros((h,w),bool);yy=np.arange(h)[:,None]
    for i in range(n):
        x=(i+r.random()*.7)*w/n;g=r.randrange(*grossa);a=g*(.55+1.3*(np.abs(yy/h-.45)*1.7)**2.2)+(ruido(9,h,9,14,seed+i)[:,:1]-.5)*g*.6
        d=np.abs((np.arange(w)-x+w//2)%w-w//2);m|=d<a
    return nevoa(escarpa(m,seed,p,0,6,.0,False),cor,f)
def estalagmite(w,h,seed,p):
    u=np.arange(w)/(w-1);r=random.Random(seed);a=np.zeros(w)
    for k in range(5): c=.12+.76*r.random();l=.10+.13*r.random();a=np.maximum(a,h*(.35+.62*r.random())*np.clip(1-np.abs(u-c)/l,0,1)**1.4)
    a=np.maximum(a,h*.16*np.sin(np.pi*u)**.5);a[0]=a[-1]=0;return escarpa(np.arange(h)[:,None]>=h-a,seed,p,3,6,.5)
EST=dict(p='040b14 071826 0a2636 0e3c4e 15586a 23808e 4aa8b0 86d6d2 c2f2e6 f2fffa'.split(),e=['eafff8','86d6d2'],v=[9,17],b='dffff4',q=1,r=30,k=.9)
P_CAMPO=pal('0c1018 141a24 1c2732 263742 335058 4a7276 74a09c');PF=pal('0d0a12 19131d 281d28 3b2a37 54404a 74585e 9a7876')
def paredao(w,h,seed,p,cor,f,base_,var,lista=()):
    """rocha do meio da gruta, por trás do rio, puxada para a cor do ar"""
    m=np.arange(h)[:,None]>=base_+(linha(w,90,seed,4,True)-.5)*var;o=nevoa(escarpa(m,seed+3,p,4,8,.6),cor,f)
    for x,sd,W,H in lista: base(o,nevoa(estalagmite(W,H,sd,p),cor,f+.03),x,base_+18,True)
    return o
def clarao(c,xs,y=-26,r=120,cor='#1c5a6c'): c.op('l',[[x,y,r,cor] for x in xs])
def barca():
    """a barca do Estige em peças: fundo do casco com o ferro da lanterna, e costado. 24 linhas livres em cima para o ferro"""
    W,H,T=112,76,24;p=pal('0c0a14 1c1420 33232a 4e3636 6e5244 947256 bc9670');xx=np.arange(W);u=(xx-56)/54.;cima=T+np.where(np.abs(u)<=1,27-22*np.abs(u)**2.7,H+0.);tras=cima-6*np.sqrt(np.clip(1-(u*1.12)**2,0,1));fundo=T+27+17*np.sqrt(np.clip(1-u**2,0,1))
    yy=np.arange(H)[:,None];dentro=vazio(W,H);m=(yy>=tras)&(yy<cima+3)&(np.abs(u)<.9);dentro[m]=tinta(.25+.3*ruido(W,H,14,3,5),p[:4],.2)[m];b=m&(yy<tras+2);dentro[b,:3]=p[4];b=m&(yy<tras+1);dentro[b,:3]=p[5]
    for x in (34,56,78): # travessas
        z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<cima+1);dentro[z,:3]=p[3];z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<tras+4);dentro[z,:3]=p[5];dentro[z,3]=255
    cost=vazio(W,H);m=(yy>=cima)&(yy<fundo)&(np.abs(u)<=1);faixa_=np.floor((yy-cima)/5.);t=.66-.10*faixa_+(ruido(W,H,18,2.2,7)-.5)*.34-.10*np.abs(u);cost[m]=tinta(t,p,.18)[m];z=m&(np.abs((yy-cima)%5)<1)&(yy>cima+2);cost[z,:3]=(cost[z,:3]*.62).astype(np.uint8);z=m&(yy<cima+2);cost[z,:3]=p[5];z=m&(yy<cima+1);cost[z,:3]=p[6]
    for x in (18,37,56,75,94):z=m&(np.abs(xx-x)<1)&(yy>cima+2);cost[z,:3]=p[1]
    tubo(cost,[(107,T+8,1.7),(110,T-4,1.5),(108,T-15,1.4),(101,T-21,1.3),(94,T-19,1.2),(92,T-15,1.0)],pal('140f1c 2a2032 463a4c 6e6070 a898a0'),3,contorno=True,fios=2) # ferro curvo que sai da proa
    return contorna(dentro,'0c0a14'),contorna(cost,'0c0a14')
def margem_do_estige(c,rio,atras,seed,alt=(9,17)):
    """rocha malva do outro lado, com o clarão do rio no pé"""
    lon,y0=beira_longe(rio.W,rio.yt,seed,P_ROCHA,P_CAMPO,pal('1d1620 3a2a34 5a434c 7a5c62 9c7c7c c0a09a'),alt=alt,campo=12,fios=.35,pontas=30)
    l=lon.copy()
    for X in range(rio.W): # clarão coluna a coluna, porque a linha d'água é curva
        b=int(rio.yt[X]-y0)
        for j in range(12):
            y=b-j
            if 0<=y<l.shape[0] and l[y,X,3] and (j/12.+BAYER[y%4,X%4]*.35)<.62:l[y,X,:3]=(l[y,X,:3]*.62+pal('4aa8b0')[0]*.38).astype(np.uint8)
    cola(atras,l,rio.xa+MARGEM,HOR+y0);c.fixo('margem',l,rio.xa,y0);return l
P_TABUA=pal('100b12 201620 33242a 4a3634 644a40 80624e a08466')
def cinzento(a):return troca(a,AZUL,.0,.9)
def tentaculo(k):a=peca('curse_Tentacle_plant_shadow1_%d'%k);return a,raiz(a,4.2,5,11,.80,.02)
P_CASC=pal('0a2432 0f3a4c 17586c 23808e 4aa8b0 8ad6d2 d0f6ec f4fffc');SN=pal('1d1620 3a2a34 5a434c 7a5c62 9c7c7c c0a09a')
def peda(n,s=()):
    """as pedras do rio que são só pedra: as de outra peça (serpente, cripta) deixam apenas a espuma"""
    class R:pedras=[q for q in n.pedras if q[0] not in s]
    return R
# ---------- peças grandes ----------
OS=pal('10141f 243040 3e5060 667c88 98aeae c8d8cc f0f8e8');P_ARE=pal('181722 262436 38354a 4b4862 605d7a 76738e 8e8da4 aaadbe ccd6da');P_BAS=pal('11121e 1c1e2e 2a2d40 3a3e54 4c5168 60667c 7a8294 9ca6b0');P_ROB=pal('070a12 101826 1c2838 2c3d50 41586a 5e7c88 88a8a8');VEI=pal('0f3c4c 1c7080 3cb4bc 8aece0 e4fff6')
def pinta(o,m,p,t,pont=.16):h,w=m.shape;o[m]=cheia(w,h,p,t,None,pont)[m]
def boca_da_gruta(seed,x,y,R,cores,fundo='0a1420'):
    """o fim da gruta ao longe: um rasgo de luz pálida que clareia a névoa em volta, em degraus. Repete na largura"""
    w,h=1024,300;yy,xx=grade(w,h);p=pal(cores);X=(xx-x+w/2)%w-w/2;an=np.arctan2(yy-y,X);n=fbm(w,h,70,34,seed,3,True)-.5;d=np.hypot(X/(R*1.25),(yy-y)/R)+n*.55;t=np.clip(1.02-.42*d**.72,0,.999);vao_=np.hypot(X/(R*.62),(yy-y)/(R*.52))+(fbm(w,h,20,16,seed+1,3)-.5)*.9<1;t=np.where(vao_,.999,np.minimum(t,.86));return tinta(t,p,.5)
def caveira_do_rio(f=2.4,seed=7):
    """a caveira de onde o Estige nasce: a água sai pela boca"""
    a=amplia(peca('dusk_dead_Scull_door_shadow1'),f,OS,seed,detalhe=.12,suave=.5);trinca(a,seed+1,OS,7,comp=(10,28));musgo_em(a,seed+3,P_MUSGO[2:],.46,(2,7));return a
def caronte(h=98,seed=5):
    """o barqueiro: manto comprido de dobras fundas, capuz vazio com dois olhos acesos e as mãos de osso no remo"""
    W,H=92,h;o=vazio(W,H);yy,xx=grade(W,H);v=yy/(H-1);c=40+7*np.clip(.5-v,0,1)*2+2*np.sin(v*5);hw=np.interp(v,[0,.20,.27,.36,.56,.80,1],[0,8,17,22,18,23,29])+(ruido(2,H,2,9,seed)[:,:1]-.5)*3;u=(xx-c)/np.maximum(1,hw);m=(np.abs(u)<1)&(v>.2);m&=~((v>.94)&(ruido(W,H,5,4,seed+1)>.58));do=1-np.abs(2*((u*2.3+.35*np.sin(v*7)+ruido(W,H,14,40,seed+2)*.9+9)%1)-1);t=.36+.30*u*.5+.34*(do-.45)*np.clip((v-.24)*4,0,1)-.10*v+(fbm(W,H,6,18,seed+3,2)-.5)*.22;pinta(o,m,P_ROB,np.clip(t,.03,.98))
    cx,cy=46,h*.165;d=np.hypot((xx-cx)/17.,(yy-cy)/18.5);cap=(d<1)|poligono(W,H,[(cx-10,cy-17),(cx-27,cy+5),(cx-20,cy+19),(cx+4,cy+18)]);pinta(o,cap,P_ROB,np.clip(.50+.24*(xx-cx)/17-.28*(yy-cy)/18+.18*np.sin(d*9)*(d>.55)+(ruido(W,H,7,7,seed+4)-.5)*.2,.05,.98));e=np.hypot((xx-cx-6)/9.2,(yy-cy-2)/12.)<1;o[e,:3]=pal('04060c')[0];b=nd.binary_dilation(e)&~e&cap;o[b,:3]=P_ROB[5];ca=recorta(peca('dead_Bones_shadow1_2'));ca=troca(ca,pal('0c141c 1a2a34 34505a 587c80'),0,.95);k=vazio(W,H);base(k,ca,int(cx+8),int(cy+11));z=(k[...,3]>0)&e;o[z]=k[z]
    for x in (4,10):o[int(cy)+1:int(cy)+3,int(cx)+x:int(cx)+x+2]=[*pal('c8fff0')[0],255]
    for (x0,y0,x1,y1) in ((53,h*.34,72,h*.46),(50,h*.40,68,h*.63)):
        tubo(o,curva([(x0,y0,7),((x0+x1)/2-1,(y0+y1)/2+4,8.4),(x1,y1,9.4)]),P_ROB[1:],seed+int(y0),casca=.5,luz=.3,fios=3);d=np.hypot((xx-x1-1)/7.4,(yy-y1)/8.6)<1;o[d]=[*pal('05070e')[0],255]
        for q in range(4):o[int(y1)-4+q*2,int(x1)+1:int(x1)+10]=[*OS[5 if q%2==0 else 3],255]
    return PC.recorte_de_sol(contorna(o,'05070c')[1:-1,1:-1],'a8e8dc',(-1,-1),.66,2)
def barca_dos_mortos(seed=5):
    """a barca grande em duas peças (fundo com bancos e costado), proa em caracol e caveiras na borda. Linha d'água na linha 128. Devolve (dentro, costado)"""
    W,H=262,142;yy,xx=grade(W,H);u=(xx-128)/116.;p=pal('0c0a14 1c1420 33232a 4e3636 6e5244 947256 bc9670');cima=84-34*np.abs(u)**2.5;tras=cima-9*np.sqrt(np.clip(1-(u*1.1)**2,0,1));fundo=88+44*np.sqrt(np.clip(1-u**2,0,1))**.9;de=vazio(W,H);m=(yy>=tras)&(yy<cima+4)&(np.abs(u)<.93);pinta(de,m,p[:4],.35+.4*ruido(W,H,20,3,seed));b=m&(yy<tras+2);de[b,:3]=p[5]
    for x in (58,96,134,172):z=(np.abs(xx-x)<5)&(yy>=tras+2)&(yy<cima+1);de[z,:3]=p[4];z&=yy<tras+4;de[z,:3]=p[6]
    co=vazio(W,H);m=(yy>=cima)&(yy<fundo)&(np.abs(u)<=1);fx=(yy-cima)/7.2;t=.66-.085*np.floor(fx)+(ruido(W,H,26,2.4,seed+1)-.5)*.36-.08*np.abs(u)+(fbm(W,H,30,20,seed+2,2)-.5)*.2;pinta(co,m,p,np.clip(t,.05,.98));z=m&((fx%1)<.16)&(fx>.5);co[z,:3]=(co[z,:3]*.55).astype(np.uint8);z=m&((fx%1)>=.16)&((fx%1)<.32)&(fx>.5);co[z,:3]=np.clip(co[z,:3]*1.16,0,255);z=m&(yy<cima+4);pinta(co,z,p,.92-.1*(yy-cima));z=m&(yy>=cima+4)&(yy<cima+6);co[z,:3]=p[1]
    for x in range(28,236,26):z=m&(np.abs(xx-x)<1.6)&(yy>cima+5);co[z,:3]=(co[z,:3]*.6).astype(np.uint8)
    z=m&(yy>112)&(ruido(W,H,6,5,seed+4)>.42);pinta(co,z,P_MUSGO[1:6],.2+.6*ruido(W,H,3,3,seed+5))
    I=pal('140f1c 2a2032 463a4c 6e6070 a898a0');tubo(co,curva([(238,56,5.5),(247,36,4.6),(244,17,3.8),(231,8,3.2),(220,14,2.6),(221,25,2.2),(229,26,1.8)]),p[1:],seed+7,casca=.4,fios=3);tubo(co,curva([(18,56,5.),(10,38,4.),(14,24,2.8),(22,22,1.8)]),p[1:],seed+9,casca=.4,fios=3)
    ca=amplia(peca('dead_Bones_shadow1_2'),1.05,OS,3,detalhe=.05,suave=.3)
    for i,x in enumerate((44,78,112,148,184,212)):y=int(84-34*abs((x-128)/116.)**2.5);base(co,ca if i%2 else vira(ca),x,y+15)
    return contorna(de,'0a0812')[1:-1,1:-1],contorna(co,'0a0812')[1:-1,1:-1]
def poe_caronte(c,x,y,deriva=20,per=41.):
    """a barca boia e deriva; as almas viajam sentadas; o reflexo treme embaixo"""
    de,co=barca_dos_mortos();h,w=co.shape[:2];L=128;cr=caronte();remo=vazio(58,176)
    for i in range(176):a=i/175.;X=int(10+36*a);remo[i,X:X+4]=[*P_TABUA[2],255];remo[i,X:X+2,:3]=P_TABUA[5];remo[i,X+1,:3]=P_TABUA[6]
    for i in range(140,176):X=int(10+36*i/175.);l=min(6,(i-138)//2);remo[i,max(0,X-l):X+4+l]=[*P_TABUA[3],255];remo[i,max(0,X-l):X,:3]=P_TABUA[5]
    lan=vazio(16,24);v=peca('votive')[:16]
    for i in range(7):lan[i,8,:3]=pal('a898a0' if i%2 else '2a2032')[0];lan[i,8,3]=255
    cola(lan,v,0,7);T=80;tudo=vazio(w+10,h+T);cola(tudo,de,0,T);CX,CY=50,T+112-cr.shape[0];cola(tudo,cr,CX,CY);cola(tudo,co,0,T);R=reflexo(tudo[:T+L],fim=54);s=c.peca;cc=co.copy();cc[L:]=0;X=x-w//2;Y=y-L;f0=fantasma('0')
    x0=int(np.where(cc[...,3].any(0))[0][0]);y0=int(np.where(cc[...,3].any(1))[0][0]);d0=recorta(de);a0=int(np.where(de[...,3].any(0))[0][0]);b0=int(np.where(de[...,3].any(1))[0][0]);fa=c.peca_q(f0,2);fw=f0.shape[1]//2;fh=f0.shape[0]
    ops=[['p',1,0,[[s(R,[0,46,3,4,5]),X,y]]],['p',1,0,[[s(d0),X+a0,Y+b0],[s(cr),X+CX,Y+CY-T]]],['q',1,0,[[fa,2,X+128,Y+84-fh+3,2.2],[fa,2,X+160,Y+82-fh+3,2.0,1],[fa,2,X+190,Y+76-fh+3,1.8]]],['p',1,0,[[s(remo),X+CX+44,Y+CY-T-22],[s(recorta(cc)),X+x0,Y+y0],[s(lan,[0,8,2.8,4,0],[8,14,54,'#ffd84a']),X+212,Y+24]]],['q',1,0,[[c.peca_q(linha_dagua(w-20,5),2),2,X+10,y-2,2.2]]]]
    c.op('b',1.2,5.0,.2,ops,deriva,per)
def templo_afogado(seed=5):
    """o templo que o rio engoliu: colunata, friso e frontão com a moeda do barqueiro, um canto partido e o chão cedendo para a direita"""
    W,H=292,170;B=H-1;o=vazio(W,H);yy,xx=grade(W,H);y=B-yy;p=AZUL;m=(xx>26)&(xx<266)&(y<50);pinta(o,m,p,.16+.10*np.clip(y/62,0,1)+(fbm(W,H,20,12,seed,3)-.5)*.2);v=(np.abs(xx-146)<16)&(y<42);pinta(o,v,pal('0a2430 144450 2c8088 6cc8c4 c8fff0'),.15+.75*np.clip(1-y/38,0,1)+(ruido(W,H,6,5,seed+1)-.5)*.2);e=nd.binary_dilation(v,iterations=3)&~v;pinta(o,e,p,.5)
    for i,x in enumerate((30,76,122,170,216,262)):base(o,pilar(52,9,p,seed+i*3,canal=4,quebrado=0),x,B+1)
    z=(xx>=10)&(xx<282)&(y>=50)&(y<68);a=cheia(W,H,p,.66-.18*((y>=50)&(y<55))-.24*((xx%23<8)&(y>=55)&(y<64))+(fbm(W,H,16,6,seed+21,2)-.5)*.35);o[z]=a[z]
    for y0,k in ((67,.95),(54,.88)):z=(xx>=6)&(xx<286)&(y>=y0)&(y<y0+3);pinta(o,z,p,k-(ruido(W,H,18,3,seed+y0)-.5)*.3)
    ap=lambda e:poligono(W,H,[(4+e*2.4,B-69-e*.7),(288-e*2.4,B-69-e*.7),(146,B-124+e)]);t=ap(0);pinta(o,t,p,.84-(ruido(W,H,20,4,seed+31)-.5)*.3-.10*(xx>146));t2=ap(7);pinta(o,t2,p,.30+(fbm(W,H,14,9,seed+33,2)-.5)*.2)
    d=np.hypot(xx-146,yy-(B-87));q=(d<14)&t2;pinta(o,q,p,.72-.02*(xx-146)-.03*(yy-B+87));o[(np.abs(d-14)<.9)&t,:3]=p[0];o[(np.abs(d-10.5)<.7),:3]=p[2];ca=amplia(peca('dead_Bones_shadow1_2'),.95,p,seed,detalhe=.05,suave=.3);cola(o,ca,146-ca.shape[1]//2,B-87-ca.shape[0]//2)
    f=(xx-236)-(y-84)*-.9+(ruido(W,H,11,9,seed+41)-.5)*20>0;f&=y>48;o[f]=0;b=(o[...,3]>0)&nd.binary_dilation(f,iterations=3);pinta(o,b,p,.76+(ruido(W,H,4,3,seed+43)-.5)*.4);trinca(o,seed+45,p,16,comp=(12,46));musgo_em(o,seed+47,P_MUSGO[2:],.48,(3,12));o=PC.gasta(contorna(maior(o,1),'080c14'),seed+49,(9,20));o,_=segue(o,.075*np.arange(o.shape[1]));return o
def anjo_de_pedra(f=1.18,seed=9):a=amplia(peca('olWing')[:96],f,AZUL,seed,detalhe=.10,suave=.5,ini=.02,fim=.84);trinca(a,seed+1,AZUL,6,comp=(10,28));return a
def guindaste(h=150,seed=3):
    """o guindaste do cais: mastro torto, braço e escora"""
    W=132;o=vazio(W,h);G=lambda P,r,s:tubo(o,curva([(x,y,r) for x,y in P]),P_TABUA,seed+s,casca=.7,fios=4);G([(28,h+4),(27,h*.5),(31,8)],6.4,0);G([(24,24),(70,15),(124,12)],4.6,1);G([(31,68),(56,40),(78,17)],3.4,2);yy,xx=grade(W,h)
    for y in (22,66):z=(np.abs(xx-29)<8)&(np.abs(yy-y)<4);pinta(o,z,pal('1c1614 4a3a2a 7c6440 b09462'),.5+.3*((xx+yy*2)%4<2))
    return contorna(o,'0c080e')
def estrado_na_areia(c,L,seed,p=pal('140e16 2a1c20 45302e 634640 82604e a37d62 c4a07c')):
    """estrado de tábuas deitadas ao longo do caminho, que a areia engole aqui e ali: cada tábua acaba num ponto, afunda e entorta do seu jeito;
       na frente aparece a viga e as travessas. L=[(x0,x1,y de trás,quantas fileiras)]"""
    T=c.terra
    for q,(x0,x1,y0,n) in enumerate(L):
        r=random.Random(seed+q*17);cv=(linha(LARG,190,seed+q,2)-.5)*20;y=y0;R_=[]
        for i in range(n):h=int(8+3.2*i/max(1,n-1)+r.random()*2);R_.append((y,h));y+=h+1
        for i,(y,h) in enumerate(R_):
            x=x0+int(46*r.random()**1.5);fim=x1-int(46*r.random()**1.5)
            while x<fim:
                w=min(r.randrange(40,104),max(14,fim-x));some=r.random()<.10
                if not some:
                    H=h+(4 if i==n-1 else 2);a=vazio(w,H);yy,xx=grade(w,H);inc=r.choice((-1,1))*r.uniform(1.6,3.4);m=(yy<h)&(xx<w-1-(ruido(2,H,2,4,seed+x)[:,:1]>.6)*2);t=.56+(r.random()-.5)*.24+(ruido(w,H,26,2.1,seed+x+i*7)-.5)*.46+.03*(i-n/2);t=np.where(yy<1,t+.18,t);t=np.where(yy>=h-1.2,t-.22,t);a[m]=cheia(w,H,p,np.clip(t,.12,.98))[m];f=(yy>=h);a[f]=cheia(w,H,p,.14+.1*(ruido(w,H,9,3,x)-.5))[f];a[:,-2:,:3]=p[1]
                    for k in (3,w-6):a[h//2-1:h//2+1,k:k+1,:3]=p[0]
                    if r.random()<.22:u=r.choice((0,1));z=(xx if u else w-xx)<r.randrange(5,16)+(ruido(w,H,3,3,x)-.5)*8;a[z]=0
                    ar_=(fbm(w,H,18,8,seed+x*3+i,2)>.67)&(yy<h);a[ar_]=0;d=np.round(inc*(np.arange(w)/w-.5)).astype(int)
                    for u in range(w):
                        X=x+u+MARGEM
                        if not 0<=X<LARG:continue
                        Y=int(y+cv[X])+int(d[u])+BARRA;s=a[:,u];v=s[:,3]>0
                        if v.any():b=slice(Y+H-1,Y+H+2);T[b,X,:3]=(T[b,X,:3]*(.55 if i==n-1 else .8)).astype(np.uint8)
                        T[Y:Y+H,X][v]=s[v]
                x+=w+r.randrange(0,3)
def areia_do_estige(c,seed,p=P_ARE):
    """areia negra molhada: manchas largas, ondinhas que a maré deixou e, perto da água, o espelho que pega o ciano do rio"""
    H=CHAO+BARRA;yy,xx=grade(LARG,H);y=yy-BARRA;man=fbm(LARG,H,190,46,seed,3)-.5;t=.52+man*.80+(ruido(LARG,H,5,3,seed+1)-.5)*.05;fa=y*.62/(.75+.5*np.clip(y/170,0,1))+7*(fbm(LARG,H,120,40,seed+2,3)-.5)*2;on=np.sin(fa*1.25+xx*.012);q=np.clip((fbm(LARG,H,110,34,seed+3,3)-.46)*7,0,1);t=t+.125*q*np.where(on>.45,1,np.where(on<-.55,-.8,0));k=limpa(np.clip(t*len(p),1,len(p)-1).astype(int),3);o=vazio(LARG,H);o[...,3]=255;o[...,:3]=p[k];r=random.Random(seed)
    for _ in range(900): # grão grosso
        x_,y_=r.randrange(LARG-3),r.randrange(BARRA,H-60);o[y_,x_:x_+r.randrange(1,3),:3]=p[min(8,k[y_,x_]+2)];o[y_+1,x_:x_+2,:3]=p[max(0,k[y_,x_]-2)]
    c.terra=o
def molhado(c,yb,seed,cor_='5cc4c8',alcance=40.):
    """o espelho da beira: areia escura e lisa, riscos de luz que descem da água e as linhas de espuma que a última onda deixou"""
    T=c.terra;H=T.shape[0];yy,xx=grade(LARG,H);d=yy-BARRA-yb;f=np.clip(1-d/(alcance*(.6+.9*linha(LARG,120,seed,3))),0,1)*(d>=0);b=bay(H,LARG);q=np.floor((f+(b-.5)*.12)*7)/7;q=np.clip(q,0,1);T[...,:3]=np.clip(T[...,:3]*(1-.42*q[...,None])+pal('123846')[0]*q[...,None]*.30,0,255).astype(np.uint8);co=linha(LARG,16,seed+1,3)
    z=(f>.10)&(ruido(LARG,H,9,2.0,seed+2)>.62)&(co[None]>.42);T[z,:3]=np.clip(T[z,:3]*.55+pal(cor_)[0]*.42*(.4+.6*f[z])[:,None],0,255).astype(np.uint8)
    for k,(e,g) in enumerate(((6,.75),(15,.55),(27,.38))):l=yb+e*(.6+.9*linha(LARG,70,seed+5+k,3));z=(np.abs(yy-BARRA-l)<.8)&(ruido(LARG,H,24,9,seed+9+k)>.40);T[z,:3]=np.clip(T[z,:3]*(1-g)+pal('c8f0ea')[0]*g,0,255).astype(np.uint8)
def concha(seed):
    """conchinha ou caco de ânfora, 6 px"""
    r=random.Random(seed);o=vazio(7,6);p=pal('2c3448 7c8698 b8c0c8 e8ece4') if r.random()<.6 else pal('2a1a1e 6a4238 a06a50 cc9878')
    for y,(a,b) in enumerate(((2,4),(1,6),(0,7),(1,6))):o[y,a:b]=[*p[3 if y<1 else 2 if y<3 else 1],255];o[y,b-1,:3]=p[1]
    o[1:3,3,:3]=p[1];return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def mare(c,seed,n=70):
    """o que a maré largou na areia: pedra rolada, concha, caco e osso, juntos em poucos lugares"""
    r=random.Random(seed);T=c.terra;G=[(r.randrange(-120,2170),r.choice((r.randrange(20,46),r.randrange(60,120),r.randrange(140,166)))) for _ in range(20)];OSSO_=[tom(peca('dead_Bones_shadow1_%d'%k),(.78,.88,.98),'101828',.3) for k in (1,2,5,13)]
    for k in range(n):
        x,y=G[r.randrange(len(G))];x+=int(r.gauss(0,34));y=max(16,min(168,y+int(r.gauss(0,8))));q=r.random();a=concha(k) if q<.40 else OSSO_[r.randrange(4)] if q>.93 else pedra_solta(r.randrange(9,24),r.randrange(6,12),k,ar(P_ROCHA[1:],'3a4860',.45) if q>.66 else P_ARE[1:],8);X,Y=x+MARGEM,y+BARRA
        if 20<X<LARG-30:sombra(T,X+1,Y,a.shape[1]*.5,2.2,.6);base(T,a,X,Y)
def moedas(c,L,seed):
    """óbolos perdidos na areia: três ou quatro pontos de ouro em cada lugar"""
    r=random.Random(seed);p=pal('5a3a1c b08434 f0cc64 fff4b8')
    for x,y in L:
        for _ in range(r.randrange(3,6)):X=x+r.randrange(-12,13)+MARGEM;Y=y+r.randrange(-4,5)+BARRA;c.terra[Y,X:X+3,:3]=p[2];c.terra[Y,X+1,:3]=p[3];c.terra[Y+1,X:X+3,:3]=p[1];c.terra[Y+2,X:X+3,:3]=(c.terra[Y+2,X:X+3,:3]*.5).astype(np.uint8)
def rio_de_nerethis(c,rio,seed,longe_,alt=(9,17)):
    """a margem de lá, o que está em pé nela e a água. longe_=[(peça, x, quanto enterra, perfil)]"""
    atras=vazio(LARG,HOR+28);g=c.grupo()
    for a,x,d,pf in longe_:y=int(rio.yt[int(x)-rio.xa]-12-d);g.poe(a,x,y,pf);base(atras,a,x+MARGEM,HOR+y)
    margem_do_estige(c,rio,atras,seed,alt);return atras
def comum(c,s,luz,cores,ar_):
    """a gruta ao longe: o clarão, o teto e as colunas em contraluz, cada um mais perto da cor da névoa"""
    c.camada('ceu',indexa(boca_da_gruta(s,*luz,cores),24),.03,-292);c.camada('teto1',indexa(tetos(1024,250,s+11,P_ROCHA,ar_[0],.70,24,(120,215),124),20),.08,-300);c.camada('colunas1',indexa(colunas(1024,260,s+21,AZUL,ar_[1],.62,5,(8,18)),20),.12,-250);c.op('n',.12,-190,150,ar_[2],.16,2,51+s,64,.50,1)
def pedra_(w,h,s,p=P_ROCHA,t_=15):return monte(w,h,s,p,P_MUSGO[3:],t_)
def alma_(c,L):
    fa=fantasma('0');ff=fogo_fatuo();r=random.Random(len(L)*7);c.alma([((ff,2,x,-20-r.randrange(12),40+r.randrange(24),6,13+r.random()*4,'#4aa8e8',38) if k else (fa,2,x,2+r.randrange(4),44+r.randrange(22),5,15+r.random()*4,'#3fe0d0',34)) for x,k in L])
def fim(c,rio,s,v,rp,te,ex=(),neb=('7fc4cc','5a9aa6')):
    """o que passa por cima de todos: névoa, beira escura, estalactites do primeiro plano, gotas e pontos acesos"""
    c.nevoa(.94,-36,44,neb[0],.22,v,s+1,frente=True);c.camada('rodape',rodape(1700,s,rp,dens=.7,extra=ex),1.2,142,frente=True);c.camada('alto',tetos(1408,66,s+10,te,'06070d',.0,12,(8,26),8),1.15,topo=True,frente=True);c.nevoa(1.04,20,140,neb[1],.14,v*4.6,s+2,frente=True);r=random.Random(s)
    c.op('g',[[x,-112,int(rio.yt[x-rio.xa])+r.randrange(12,34)] for x in range(-100,2180,97) if rio.yb[x-rio.xa]>rio.yt[x-rio.xa]+36]+[[x,-112,r.randrange(20,150)] for x in range(-60,2180,143)],'#9adce0',frente=True);c.solta('brasa',14,['bcf2e8','54a6b2','2f7a8c'],-90,120);c.solta('poeira',16,['b4e8e4','5a9aa6'],-100,130)
def braseiro_(c,x,dy,f=.8):braseiro(c,x,dy);c.acende(x,dy-46,124,'3fe0d0',f,.9,None,.7)
def lampiao_(c,x,dy,f=.9,lado=1):lampiao(c,c.gb,x,dy,lado=lado);c.acende(x+12*lado,dy-54,128,'ffc868',f,.9,None,.7)
MARCA=lambda c,x,k:c.poe(k,x,-4,False)
def nerethis1():
    c=Noite('nerethis1',BREU,'06080f',sx=.40,sy=.30,k=(.60,.64,.74),amb=(.86,.93,1.0));c.vaos=[336,976,1680];c.im['quadros']=quadros_do_rio(0,RIO0);LX=236
    comum(c,100,(LX,206,74),'0a1420 0f2030 163244 20485a 306474 4c8890 74acac a4d0c4 d4f0dc f8fff0',('2c5c6c','3c7684','#a8e8dc'))
    c.camada('margem1',indexa(paredao(1024,130,5,P_ROCHA,'2c5868',.52,88,54,((180,1,90,66),(620,2,90,78),(910,3,80,60))),24),.30,-160);c.nevoa(.36,-92,50,'8cc8c8',.34,4,3)
    m=paredao(1408,150,15,P_ROCHA,'1c4050',.34,116,54,((300,7,110,92),(980,9,120,104)))
    for x,k in ((520,'fly_Ruins_grass_shadow3'),(1180,'fly_Ruins_grass_shadow1')):base(m,nevoa(troca(peca(k),AZUL,0,.8),'1c4050',.42),x,116,True)
    c.camada('perto',indexa(m,32),.52,-170);areia_do_estige(c,241);corte(c.terra,172+BARRA,P_ROCHA[:6],'06080f',26)
    rio=Rio([(-144,-42),(60,-46),(240,-40),(480,-48),(700,-52),(880,-44),(1080,-42),(1330,-50),(1540,-46),(1780,-44),(1960,-46),(2192,-44)],[(-144,-4),(60,6),(220,-4),(450,0),(560,10),(760,12),(880,2),(1090,0),(1200,9),(1460,9),(1570,-2),(1800,2),(1960,8),(2192,4)],3101,(3.4,2.6),morros=[(345,84,-55),(985,84,-55),(1690,84,-57)])
    L=[(estalagmite(W,H,s,P_ROCHA),x,4,None) for x,s,W,H in ((-70,31,90,60),(196,32,80,56),(480,33,110,72),(858,34,80,54),(1106,35,90,60),(1552,36,100,66),(1870,37,120,78),(2120,38,90,60))]
    for x,k in ((228,3),(1500,3),(2010,3)):a,pf=tentaculo(k);L.append((a,x,2,pf))
    for x in (560,1800):a=peca('dead_Dead_tree_shadow1_2');L.append((a,x,3,raiz(a,1.4,3,16,.7,0)))
    L+=[(cinzento(peca('dead_Grave_shadow1_%d'%k)),x,1,None) for x,k in ((820,1),(860,4),(1540,10))];atras=rio_de_nerethis(c,rio,3111,L)
    # a caveira que verte o rio, o templo e os anjos: dentro da água, com a espuma no pé
    vb=recorta(vira(PC.deita(np.pad(barca_dos_mortos()[1],((60,60),(20,20),(0,0))),52)));vb=vb[:int(vb.shape[0]*.66)];vb=tom(vb,(.70,.86,.92),'0c1c26',.35);musgo_em(vb,3151,P_MUSGO[2:],.5,(3,12));vb=tingida(PC.recorte_de_sol(vb,'b4ecdc',(-1,-1),.5,1),'3c9ca8',.45,vb.shape[0]-40,vb.shape[0])
    cv=caveira_do_rio();tp=templo_afogado();aj=anjo_de_pedra();P=[(cv,96,-1,30),(tp,1330,14,128),(aj,1140,4,24),(vira(aj),1516,4,24),(vb,2086,2,46)]
    for a,x,y,rx in P:base(atras,a,x+MARGEM,HOR+y-14);rio.pedra(x,y-3,rx,3.6,.8)
    for x,y,rx in ((40,-14,8),(170,-14,9),(214,-24,6),(476,-14,8),(836,-14,9),(872,-24,6),(1090,-14,8),(1590,-26,7),(1838,-14,8),(1880,-26,7),(2060,-18,8)):rio.pedra(x,y,rx)
    rio.queda(96,20,-6,.7);rio.calmo+=[(660,170,.3)];rio.mapa(atras,0,dict(EST,l=[.03,LX+26,1024,20,'e4fff0']),ceu_=pal('8cc0b8 4c8890 28586a 143c4e 0a2434'),mistura='0e3040',m_f=.36,fundo=1.2,raso=3.6,rasura=6.5,longe=2.6);c.mapas.append(rio.p);c.op('a',0)
    pedras_do_rio(c,peda(rio,[q[1] for q in P]),PF,P_CAMPO[2:]);pl=vazio(LARG,HOR)
    for a,x,y,_ in P:
        q=PC.recorte_de_sol(a,'c4f4e0',(-1,-1) if x>LX else (1,-1),.62,2);q=tingida(q,'3c9ca8',.5,q.shape[0]-34,q.shape[0]);base(pl,q,x+MARGEM,HOR+y)
    xs=np.where(pl[...,3].any(0))[0];c.fixo('marcos',indexa(pl[:,xs[0]:xs[-1]+1],110),int(xs[0])-MARGEM,-HOR);qd=queda(24,40,3331,P_CASC,8,topo=2,fios=(2.2,20),espuma=.8);c.quadros([(qd,8,96,1,11)]);clarao(c,[x for x in range(-60,2200,200) if not any(abs(x-v)<110 for v in c.vaos)]);c.LZ+=[[1330,-34,40,'#5fe0d8']]
    poe_caronte(c,652,5);yb,cr=nossa_margem(c,[rio],3121,SN,falha=.1,lasca=(P_ROCHA,12,P_MUSGO[3:]));molhado(c,yb,3123);luz_na_crista(c,yb,'b4e8dc',.45)
    estrado_na_areia(c,[(420,880,74,4),(1110,1560,96,3),(1752,2230,56,7)],3131);mare(c,3135);moedas(c,[(560,44),(742,38),(700,146),(1210,60),(1452,66),(120,60),(1880,40)],3133);p=c.poe;E=c.em
    for k,x,y in (('curse_Bones_shadow1_10',300,120),('dead_Bones_shadow1_2',1010,60),('dead_Bones_shadow1_5',1640,132)):a=tom(peca(k),(.86,.94,1.0),'101828',.3);sombra(c.terra,x+MARGEM,y+BARRA,8,3,.6);base(c.terra,a,x+MARGEM,y+BARRA)
    tt=lambda k,x,dy:(lambda a,pf:c.vivo(a,x,dy,pf,c.gb,.4))(*tentaculo(k));sg=lambda W,H,s:estalagmite(W,H,s,P_ROCHA)
    E(sg(150,150,11),-86,9,.3);E(sg(70,60,12),16,10,.4);tt(2,214,11);lampiao_(c,440,10);p(pedra_(70,20,71),478,14);p(peca('pier'),884,9);lanterna(c,858,13)
    p(pedra_(80,24,73),1096,14);braseiro_(c,1224,16);braseiro_(c,1440,16);p(pedra_(80,22,75),1560,15);tt(1,1550,13)
    # fim: a barca velha afundou de proa para cima, junto do cais do guindaste
    import dungeon_nerethis as DN
    gd=guindaste();E(PC.recorte_de_sol(gd,'b4ecdc',(-1,-1),.5,1),1846,14,.4);jl=DN.cadeia(26,DN.gaiola());c.pendura(jl,1846+56,-122,[0,jl.shape[0],3.2,4,0])
    for i,(x,h_) in enumerate(((1778,34),(1950,42),(2010,36),(2070,44),(2132,38))):E(DN.estaca(h_,71+i),x,12,.4)
    for (a,b),(d,e) in zip(((1953,-22),(2013,-16),(2073,-24)),((2007,-16),(2067,-24),(2129,-18))):o_,X,Y=DN.corda_caida(a,b,d,e,7);c.pendura(o_,X+o_.shape[1]//2,Y,[0,max(3,o_.shape[0]),2.0,3,0])
    MO=lambda a:tom(a,(.74,.84,.92),'0c1c26',.32,sat=.8);E(MO(peca('ctBarrel')),1800,15,.5);E(MO(peca('ctCrate')),1980,14,.5);lampiao_(c,2052,14);E(sg(110,84,13),2168,8,.3)
    for i,x in enumerate((1900,2036,2130)):E(DN.estaca(24,91+i,corda=1),x,154,.3)
    AP=dict(p='0a1c2a 12303e 1f5060 34808a 5cb0b0 98d8d0 d4f4e8 f6fffa'.split(),e=['f6fffa','98d8d0'],v=[2,4],b='f0fff8',r=60,k=.42,l=[.03,LX+26,1024,16,'f0fff4']);n0=len(c.f);poca(c,[(112,132,60,11),(208,96,32,7),(846,132,44,10),(1112,76,40,8)],3137,AP,pal('a4d0c4 6cb0ac 34707c 1a4454 0e2a3a'),'0e3040');PO_=c.f[n0:];del c.f[n0:]
    c.fecha();PC.deita_sombras(c);c.fecha();c.anoitece(170,110);sombra_da_frente(c.terra,-BARRA,.36);c.fixo('chao',c.terra,-MARGEM,-BARRA);c.f+=PO_;crista(c,c.ga,yb,cr,[junco(8+i*2,3127+i,P_MUSGO[2:],None,6,13) for i in range(3)],3127,(9,20))
    c.manchas(-58,176,'5cc4c0',.09,5,61,32,.53);c.manchas(4,164,'060c18',.32,-20,63,64,.46,0);c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc);r=random.Random(37);tu=[junco(8+i*2,3121+i,P_MUSGO[2:],None,6,13) for i in range(4)];g=c.grupo()
    for k in range(34):x=r.randrange(-120,2180);y=r.choice((r.randrange(12,30),r.randrange(146,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('h',c.FG);c.op('l',c.LZ);alma_(c,[(240,0),(330,1),(450,0),(930,1),(1010,0),(1060,1),(1290,0),(1620,1),(1700,0),(1760,1),(1930,0)]);fim(c,rio,271,6,pal('06080f 0c121a 14202a 20343e 30505a'),pal('06070d 0c0b13 15111b 211925'),((troca(sg(120,34,81),pal('06080f 0c121a 14202a 20343e'),0,.9),500,2),(troca(sg(150,40,83),pal('06080f 0c121a 14202a 20343e'),0,.9),1300,2)))
    c.op('e','bando',21,-84,'#05080e',11);c.op('e','peixe',8,14,['#1a3c4a','#9adcd8','#dffff4'],0)
    c.sons=[['rio',90,330,.5],['queda',96,190,.4],['rio',660,330,.55],['rio',1300,330,.5],['rio',1540,200,.4],['rio',1980,330,.5],['barco',652,220,.6],['fogo',1224,130,.4],['fogo',1440,130,.4],['vento',1024,1400,.2]];return enxuga(c)
# ---------- trecho 2 ----------
def serpente(seed=7):
    """a serpente de osso em duas peças: a cabeça com o primeiro arco e a corcova que volta a subir mais adiante"""
    a=peca('oceano12');A=amplia(maior(recorta(a[:68,:131])),1.86,OS,seed,detalhe=.10,suave=.4);B=amplia(maior(recorta(a[92:,28:176][::-1])),1.66,OS,seed+2,detalhe=.10,suave=.4);w=B.shape[1];B,_=segue(B,64*np.clip((np.arange(w)-w*.52)/(w*.48),0,1)**1.8);return A,maior(B)[:92]
def santa_afogada(f=1.8,seed=9):
    """a imagem de pedra que ficou com a água pela cintura, mãos postas"""
    a=amplia(peca('ctStatue')[:59],f,AZUL,seed,detalhe=.10,suave=.5,ini=.04,fim=.94);trinca(a,seed+1,AZUL,3,comp=(12,36));musgo_em(a,seed+3,P_MUSGO[2:],.5,(2,9));return a
def costelas(L,seed):
    """a caixa torácica do leviatã: arcos de osso que saem do chão, aos pares, cada vez mais longe. L=[(x, fator, lado, y)]"""
    P=[]
    for i,(x,f,l,y) in enumerate(L):a=amplia(peca('dead_Bones_shadow1_9')[:56],f,OS,seed+i*3,detalhe=.10,suave=.45);P.append((a if l>0 else vira(a),x,y))
    return P
def veio(D,x0,x1,ini,alvo,seed):
    """caminho que segue as fendas do basalto de x0 a x1: em cada coluna anda pouco para cima ou para baixo e prefere onde já há fenda. alvo(x): y para onde puxa"""
    H,W=D.shape;xs=np.arange(x0,x1,1 if x1>x0 else -1);C=np.full(H,1e9);C[ini]=0;V=[];y=np.arange(H)
    for x in xs:
        b=np.stack([np.r_[np.full(k,1e9),C[:H-k]] if k>=0 else np.r_[C[-k:],np.full(-k,1e9)] for k in (-2,-1,0,1,2)]);b+=np.array([1.2,.4,0,.4,1.2])[:,None];k=b.argmin(0);V.append(y-np.array([-2,-1,0,1,2])[k]);C=b.min(0)+np.minimum(D[:,x],7)+.004*(y-alvo(x))**2*.4
    j=int(C.argmin());P=[]
    for i in range(len(xs)-1,-1,-1):P.append((int(xs[i]),j));j=int(np.clip(V[i][j],0,H-1))
    return P[::-1]
def basalto_fossil(c,seed,p=P_BAS,q=VEI):
    """crosta de basalto em placas largas de beira curva, com fendas finas por dentro; pelas fendas maiores corre um veio ciano. Devolve os pontos do veio e a imagem do brilho"""
    H=CHAO+BARRA;r=np.random.RandomState(seed);pts=[];y=-30.
    while y<H+40:
        s=54+58*min(1,max(0,(y-BARRA)/165.));x=-s*r.rand()*2
        while x<LARG+60:pts.append((x+(r.rand()-.5)*s*.7,y+(r.rand()-.5)*s*.34));x+=s*r.uniform(.72,1.5)
        y+=s*.42
    P=np.array(pts);n=len(P);yy,xx=grade(LARG,H);X=xx+(fbm(LARG,H,46,24,seed+1,3)-.5)*46;Y=yy+(fbm(LARG,H,46,24,seed+2,3)-.5)*24;d,i=cKDTree(P/[1,.46]).query(np.stack([X.ravel(),(Y/.46).ravel()],1),k=2);d=d.reshape(H,LARG,2);i=i.reshape(H,LARG,2)[...,0];f=d[...,1]-d[...,0];dx=(xx-P[i,0])/80.;dy=(yy-P[i,1])/36.
    t=.50+(r.rand(n)[i]-.5)*.20+(fbm(LARG,H,170,56,seed+3,3)-.5)*.50+(ruido(LARG,H,5,3,seed+4)-.5)*.10-.07*(dx+dy);t=np.where((f<5)&(dy<-.05),t+.13,t);t=np.where((f<5)&(dy>.12),t-.12,t);lam=np.abs(fbm(LARG,H,64,30,seed+5,3)-.5);t=np.where((lam<.010)&(f>4),t-.24,t);t=np.where(np.roll(lam<.010,1,0)&(lam>=.010)&(f>4),t+.10,t);N=len(p);k=limpa(np.clip(t*N,1,N-1).astype(int),3);k=np.where(f<1.9,np.where(ruido(LARG,H,20,9,seed+6)<.5,0,1),k);o=vazio(LARG,H);o[...,3]=255;o[...,:3]=p[k]
    A=[];c1=lambda x:BARRA+62+30*math.sin(x/170.+1);c2=lambda x:BARRA+124+20*math.sin(x/210.+2.4)
    A.append((veio(f,4,LARG-150,BARRA+70,c1,1),2.2));A.append((veio(f,360,1650,BARRA+118,c2,2),1.6))
    R=random.Random(seed)
    for _ in range(16): # ramos que morrem no caminho
        P_,_w=A[R.randrange(2)];x,y=P_[R.randrange(60,len(P_)-60)];s=R.choice((-1,1));L=R.randrange(50,150);x1=int(np.clip(x+s*L,4,LARG-4));yv=y+R.choice((-1,1))*R.randrange(20,54);A.append((veio(f,x,x1,int(y),lambda u:yv,3),1.1))
    M=np.zeros((H,LARG));G=np.zeros((H,LARG))
    for P_,w in A:
        for j,(x,y) in enumerate(P_):
            y0=P_[max(0,j-1)][1];a,b=sorted((y,y0));e=w*(1-.75*(j/len(P_)) if w<1.3 else .75+.25*math.sin(j*.11));a=int(a-e*.5);b=int(b+e*.5)+1;M[max(0,a):b,x]=np.maximum(M[max(0,a):b,x],w)
    m=M>0;dv=nd.distance_transform_edt(~m);z=(dv<9)&(dv>0);l=np.clip(1-dv/9,0,1);l=np.floor((l+(bay(H,LARG)-.5)*.3)*4)/4;l=np.clip(l,0,1);o[z,:3]=np.clip(o[z,:3]*(1-.34*l[z][:,None])+pal('2a9ca4')[0]*.40*l[z][:,None],0,255).astype(np.uint8);e=nd.binary_dilation(m)&~m;o[e,:3]=np.clip(o[e,:3]*.55+q[0]*.5,0,255);v=ruido(LARG,H,12,7,seed+7);k=np.clip((1.2+2.6*v+(M>1.8)*.8).astype(int),1,len(q)-1);o[m,:3]=q[k][m]
    br=vazio(LARG,H);br[m,:3]=q[np.clip(k+1,0,len(q)-1)][m];br[m,3]=255;z2=(dv>0)&(dv<4);br[z2,:3]=q[2];br[z2,3]=np.where(dv[z2]<2,110,50);c.terra=o;return [P_ for P_,w in A[:2]],br,f
def fosseis(c,L,seed):
    """bichos presos na pedra: amonite em espiral, espinha com costelas e peixe, quase da cor do basalto. L=[(tipo, x, y, tamanho)]"""
    T=c.terra;P=pal('2a3040 55606e 7e8a92 a8b2ae ccd2c2')
    for i,(k,x,y,g) in enumerate(L):
        W,H=int(g*2.6),int(g*1.5);t=vazio(W,H);yy,xx=grade(W,H);cx,cy=W/2,H/2;X=(xx-cx)/g;Y=(yy-cy)/(g*.52);q=np.zeros((H,W),bool);r=np.hypot(X,Y);an=np.arctan2(Y,X)
        if k=='a':v=(np.log(np.maximum(r,.02))/.24+an/6.2832)%1;q=(r<1)&(v<.62);tt=.75-.5*np.abs(v-.31)/.31-.18*((an*11+r*3)%1<.32)-.12*Y
        elif k=='e':q=(np.abs(Y)<.13)&(np.abs(X)<1.2)&((xx%7)<5.4);l=.95*np.sin(np.clip((X+1.15)/2.3,0,1)*3.14)**.7;q|=(np.abs(Y)<l)&(((xx+np.abs(yy-cy)*.8)%7)<1.7)&(np.abs(X)<1.15);tt=.72-.25*Y-.1*np.abs(Y)
        else:q=(np.abs(Y)<.10)&(X>-.7)&(X<1.0);l=.62*np.sin(np.clip((X+.7)/1.6,0,1)*3.14)**.8;q|=(np.abs(Y)<l)&(((xx-np.abs(yy-cy)*.7)%5)<1.5)&(X>-.6)&(X<.7);q|=(np.hypot((X+.86)/.30,Y/.42)<1)&~(np.hypot((X+.92)/.08,(Y+.1)/.12)<1);q|=(X>.82)&(X<1.2)&(np.abs(Y)<(X-.80)*1.5)&((yy%3)<2);tt=.70-.2*Y
        q&=fbm(W,H,14,8,seed+i,2)<.70;b=nd.binary_dilation(q,iterations=2)&~q;Y0=y-H//2+BARRA;X0=x-W//2+MARGEM;s=T[Y0:Y0+H,X0:X0+W];s[b,:3]=(s[b,:3]*.74).astype(np.uint8);t[q]=cheia(W,H,P,tt)[q];s[q,:3]=(s[q,:3]*.30+t[q,:3]*.70).astype(np.uint8);z=np.roll(q,1,0)&~q;s[z,:3]=(s[z,:3]*.6).astype(np.uint8)
def nerethis2():
    c=Noite('nerethis2',BREU,'06080f',sx=-.36,sy=.28,k=(.58,.62,.74),amb=(.84,.90,1.0));c.vaos=[368,1008,1616];c.im['quadros']=quadros_do_rio(0,RIO0)
    c.camada('ceu',ceu(1024,300,'06070e 0a0c1a 111529 1a2140 263254 34486a 48667e 6890a0',303,.10,.35,1.25),.03,-292);c.camada('teto1',indexa(tetos(1024,250,311,P_ROCHA,'223250',.68,24,(120,225),130),20),.08,-300);c.camada('colunas1',indexa(colunas(1024,260,321,AZUL,'30486a',.60,6,(8,20)),20),.12,-250);c.op('n',.12,-190,150,'#6aa0c0',.14,2,351,64,.50,1)
    ql=queda(26,130,31,ar(P_CASC,'24405a',.40),8,topo=0);c.quadros([(ql,8,150,-40,9),(ql,8,520,-40,9,3),(ql,8,900,-40,9,5)],f=.22,rep=1024);c.camada('margem1',indexa(paredao(1024,130,45,P_ROCHA,'243e58',.50,90,56,((330,21,100,72),(700,22,80,60))),24),.30,-160);c.nevoa(.36,-92,50,'7cb0c4',.32,4,13)
    m=paredao(1408,150,55,P_ROCHA,'18304a',.32,118,60,((260,27,130,106),(820,29,120,98),(1190,30,100,84)));c.camada('perto',indexa(m,32),.52,-170)
    PV,br,D=basalto_fossil(c,341);fosseis(c,[('a',150,120,26),('e',330,64,30),('p',560,128,24),('a',700,62,20),('e',930,120,34),('p',1090,66,20),('a',1260,130,28),('e',1430,58,26),('a',1640,112,22),('p',1800,60,24),('e',1960,126,28)],343);corte(c.terra,172+BARRA,P_ROCHA[:6],'06080f',36)
    rio=Rio([(-144,-44),(40,-42),(240,-42),(480,-48),(700,-54),(880,-48),(1000,-42),(1180,-46),(1400,-50),(1600,-44),(1800,-44),(1960,-46),(2192,-44)],[(-144,-4),(60,6),(230,-2),(470,2),(600,10),(800,11),(900,3),(1120,-2),(1280,7),(1440,9),(1540,0),(1740,-2),(1900,4),(2192,0)],3301,(3.4,2.6),morros=[(368,84,-55),(1008,84,-56),(1616,84,-57)],fim=(2074,150))
    L=[(estalagmite(W,H,s,P_ROCHA),x,4,None) for x,s,W,H in ((-60,41,100,66),(206,42,80,56),(500,43,90,60),(880,44,90,70),(1130,45,90,62),(1500,46,80,62),(1760,47,110,72),(2080,48,120,80))]
    for x,k in ((90,3),(1270,3),(1880,3)):a,pf=tentaculo(k);L.append((a,x,2,pf))
    atras=rio_de_nerethis(c,rio,3311,L,(8,16));q1=queda(84,236,3321,P_CASC,8,topo=0,fios=(2.8,36));q2=queda(38,236,3323,P_CASC,8,topo=0,fios=(2.4,30));QX=690
    base(atras,q1[:,:q1.shape[1]//8],QX+MARGEM,HOR-38);base(atras,q2[:,:q2.shape[1]//8],2036+MARGEM,HOR-32);rio.queda(QX,96,-42).queda(2036,44,-38)
    SA,SB=serpente();st=santa_afogada();cr_=troca(amplia(peca('crypt'),1.18,AZUL,15,detalhe=.10,suave=.4),AZUL,.20,1)[:134];dg=amplia(peca('ctDragon'),1.46,AZUL,17,detalhe=.10,suave=.5,ini=.04,fim=.95);trinca(dg,19,AZUL,9,comp=(12,34));P=[(st,170,8,34),(cr_,1398,10,96)]
    for a,x,y,rx in P:base(atras,a,x+MARGEM,HOR+y-14);rio.pedra(x,y-3,rx,3.6,.8)
    rio.pedra(668,-1,24,2.6,.8).pedra(810,-6,20,2.4,.7).pedra(912,-6,18,2.4,.7)
    for x,y,rx in ((-20,-20,8),(100,-14,8),(250,-24,6),(476,-14,8),(900,-26,6),(1100,-14,8),(1290,-14,8),(1540,-22,7),(1740,-14,8),(1850,-22,8),(1990,-14,8)):rio.pedra(x,y,rx)
    rio.sombras+=[(1398,90,.6)];rio.mapa(atras,0,dict(EST),ceu_=pal('5c8ca0 34607c 1c3e5c 10243e 081428'),mistura='0a2036',m_f=.40,fundo=1.1,raso=3.6,rasura=6.5,longe=2.6);c.mapas.append(rio.p);c.op('a',0);c.quadros([(q1,8,QX,-32,11),(q2,8,2036,-28,11,4)]);c.op('v',[[QX-34,-44,40,7,'#bfeee6',6,8,3],[QX,-46,46,8,'#bfeee6',6,9,3],[QX+34,-44,40,7,'#bfeee6',6,8,3],[2036,-38,30,5,'#bfeee6',5,8,3]])
    pedras_do_rio(c,peda(rio,(170,1398,668,810,912)),PF,P_CAMPO[2:]);pl=vazio(LARG,HOR)
    for a,x,y,_ in P:q=PC.recorte_de_sol(a,'b0ecf0',(1,-1),.60,2);q=tingida(q,'3c9ca8',.5,q.shape[0]-34,q.shape[0]);base(pl,q,x+MARGEM,HOR+y)
    xs=np.where(pl[...,3].any(0))[0];c.fixo('marcos',indexa(pl[:,xs[0]:xs[-1]+1],90),int(xs[0])-MARGEM,-HOR);clarao(c,[x for x in range(-60,2200,200) if not any(abs(x-v)<110 for v in c.vaos)]);s=c.peca
    for a,x,y,f_,am in ((SA,566,-4,.0,1.2),(SB,866,-8,.35,1.0)):
        a=PC.recorte_de_sol(a,'e8fff8',(1,-1),.5,1);h,w=a.shape[:2];X=x-w//2;c.op('b',am,5.4,f_,[['p',1,0,[[s(reflexo(a,fim=34),[0,28,3,4,5]),X,y]]],['p',1,0,[[s(a),X,y-h]]]])
    c.LZ+=[[566-SA.shape[1]//2+44,-4-SA.shape[0]+70,16,'#5ff0e8'],[1398,-22,60,'#5fd8f0'],[1398,-24,24,'#c8fff8'],[1398,-78,16,'#5fd8f0']];yb,cr=nossa_margem(c,[rio],3331,SN,falha=.1,lasca=(P_ROCHA,12,P_MUSGO[3:]));luz_na_crista(c,yb,'9ce0e0',.45);p=c.poe;E=c.em;tt=lambda k,x,dy:(lambda a,pf:c.vivo(a,x,dy,pf,c.gb,.4))(*tentaculo(k));sg=lambda W,H,s_:estalagmite(W,H,s_,P_ROCHA)
    # chegada: o fim do cais
    import dungeon_nerethis as DN
    estrado_na_areia(c,[(-200,176,62,6)],3131)
    for i,(x,h_) in enumerate(((-100,38),(-40,44),(18,36),(74,42))):E(DN.estaca(h_,71+i),x,12,.4)
    for (a,b),(d,e) in zip(((-97,-18),(-37,-24),(21,-16)),((-43,-24),(15,-16),(71,-22))):o_,X,Y=DN.corda_caida(a,b,d,e,7);c.pendura(o_,X+o_.shape[1]//2,Y,[0,max(3,o_.shape[0]),2.0,3,0])
    lampiao_(c,-6,14);tt(2,240,11);p(pedra_(80,20,71),216,14);E(sg(90,80,19),-124,10,.3)
    # marco: a serpente e a cascata
    lampiao_(c,472,11,.8);p(pedra_(90,22,73),520,15);p(peca('curse_Bones_shadow1_2'),760,15);p(pedra_(70,18,75),884,14)
    # marco: o dragão de pedra na porta da cripta
    assenta_largo(c,1206,12,96,9);p(pedra_(170,24,77,P_ROCHA,15),1206,16);E(PC.recorte_de_sol(dg,'b0ecf0',(1,-1),.55,2),1206,6,0);braseiro_(c,1112,16);braseiro_(c,1318,16);p(pedra_(70,18,79),1500,14);p(peca('pier'),1506,12);lanterna(c,1330,14)
    # fim: a caixa torácica do leviatã
    for a,x,y in costelas([(1986,1.5,-1,4),(1772,1.7,1,6),(1940,1.8,-1,9),(1818,2.0,1,11),(1890,2.1,-1,15)],81):a=PC.recorte_de_sol(a,'d0fff4',(1,-1),.45,1);E(a,x,y,.35)
    for w,h_,x,s_ in ((90,18,1792,83),(110,20,1880,85),(80,16,1960,87)):p(pedra_(w,h_,s_),x,17)
    velas(c,1850,17,'c',30);velas(c,1916,18,'c',30);c.acende(1880,4,120,'3fe0d0',.5,.6,None,.7);p(peca('pier'),2052,12);lanterna(c,2030,15);E(sg(60,50,23),1728,10,.3)
    for P_ in PV:
        for x,y in P_[30::64]:c.fontes.append((x-MARGEM,y-BARRA,54,'4fd8d8',.34,.5))
    c.fecha();PC.deita_sombras(c);c.fecha();c.anoitece(170,92);sombra_da_frente(c.terra,-BARRA,.36);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,yb,cr,[junco(8+i*2,3337+i,P_MUSGO[2:],None,6,13) for i in range(3)],3337,(9,20))
    br[c.terra[...,3]==0]=0;c.im['veio']=br[BARRA:BARRA+172,14:];c.op('c','veio',1,0,0,.75,.85,0);c.manchas(4,164,'060a1c',.34,20,63,64,.46,0);c.manchas(4,164,'3c9cc0',.12,-9,65,64,.50);c.im['plano']=c.plano;bar=c.grupo();barreira(c,bar,[(pedra_(w,h_,s_,P_ROCHA,13),x,y,None) for w,h_,s_,x,y in ((54,24,91,2070,34),(40,18,92,2082,58),(62,30,93,2076,96),(44,20,94,2088,122),(66,32,95,2080,158))]);ordena(c,c.ga,c.gb,c.gc,bar);r=random.Random(39);tu=[junco(8+i*2,3331+i,P_MUSGO[2:],None,6,13) for i in range(4)];g=c.grupo()
    for k in range(26):x=r.randrange(-120,2050);y=r.choice((r.randrange(12,30),r.randrange(148,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('h',c.FG);c.op('l',c.LZ);alma_(c,[(-60,1),(120,0),(320,1),(430,0),(950,0),(1050,1),(1250,0),(1580,1),(1680,0),(1860,1),(2000,0)]);rp=pal('06070f 0b0f1c 121a2c 1b2a40 2a425a');fim(c,rio,371,-6,rp,pal('06070d 0b0c16 121320 1c1c2c'),((troca(sg(130,36,81),rp,0,.9),420,2),(troca(peca('dead_Bones_shadow1_9'),rp,.1,1),1180,8),(troca(vira(peca('dead_Bones_shadow1_9')),rp,.1,1),1240,8)),('7cb8cc','4c7ca0'))
    c.op('e','bando',23,-84,'#05080e',11);c.op('e','peixe',9,14,['#1a3c4a','#9adcd8','#dffff4'],0)
    c.sons=[['queda',QX,320,.8],['queda',2036,240,.6],['rio',60,330,.5],['rio',700,260,.5],['rio',1300,330,.5],['rio',1830,300,.45],['fogo',1112,130,.4],['fogo',1318,130,.4],['rio',2130,200,.6],['vento',1024,1400,.2]];return enxuga(c)
if __name__=='__main__': roda_vivo('nerethis',[f for k,f in list(globals().items()) if k in ('nerethis1','nerethis2')],'Arte dos dois trechos de Nerethis (margem do Estige), feita com os objetos do atlas do jogo e pincéis próprios.')
