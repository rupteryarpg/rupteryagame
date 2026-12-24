# Rupturas das quests (24/12/2026): o lado de dentro de um rasgo entre mundos. A história do dono: o multiverso partiu e os pedaços foram juntados
# num reino só. Aqui a emenda aparece: o céu é uma vidraça de céus de mundos diferentes e o chão é uma colcha de placas de cada lugar, com a
# costura acesa. ruptura1 é a passagem (cripta, selva, templo e máquina, lado a lado); ruptura2 é o coração, com o rasgo aberto no fundo.
from colosso import *
import fenda as F,bosque as B,cursed as K,altheon as A,nerethis as N,cidade as C
from ceus import flutua
from pecas import luma
COST=pal('1a0a36 50208c 8a4ad0 c08af4 e4ccfc f6ecff')
# mundo: céu, silhueta ao longe, chão
MUNDOS=dict(cripta=('1a0d1c 33162c 5c2438 96404a c8745c eab088','2a1628','241c2e 352a40 473a52 5c4c66 75637e 8f7c96 ab98b0 c8b6ca'),
 selva=('0c2a2a 164a42 2c7458 5aa060 a4c86c ecf0a0','0e3230','16241c 223828 345036 4a6a44 658654 85a268 a8bf80 cfdc9e'),
 templo=('16305a 285088 4a7cb4 82aed4 bcdaea f4f0e0','33507c','3a3846 55525e 716e78 8f8c94 aeaaae c8c4c2 dcd8d0 f0ece0'),
 alem=('120a34 2a1458 542484 8c3ca4 cc68b8 f6b0d0','1c1048','1e1c34 2c2a4a 3e3c62 52527c 6a6c98 8688b2 a6a8cc cacce6'),
 gelo=('08183a 103262 24608e 4a96b0 8cd0cc dcf8ec','12305a','22303e 344858 4a6476 64839a 84a4ba a6c4d6 c8e0ec ecf8fc'),
 brasa=('200c10 481614 862a1a c8542a f0943e fcd486','3a1414','241a1a 382624 503630 6c4a3e 8a6250 a87e64 c69e80 e2c2a2'))
def colcha(w,h,seed,n,torto=26,estica=1.):
    """pedaços de vidro: para cada ponto, o pedaço dele e a distância da costura"""
    r=np.random.RandomState(seed);yy,xx=grade(w,h);P=np.stack([(np.arange(n)+.5+(r.rand(n)-.5)*.7)*w/n,h*(.12+.80*r.rand(n))*estica],1)
    wx=(fbm(w,h,46,46,seed+1,3)-.5)*torto;wy=(fbm(w,h,46,46,seed+2,3)-.5)*torto;Q=np.concatenate([P,P+[w,0],P-[w,0]])
    d,i=cKDTree(Q*[1,.62]).query(np.stack([(xx+wx).ravel(),((yy+wy)*.62).ravel()],1),k=2);d=d.reshape(h,w,2);return i.reshape(h,w,2)[...,0]%n,d[...,1]-d[...,0],P
def vidraca(w,h,seed,ordem,luzes=1.):
    """o céu remendado: cada pedaço é o céu de um mundo, com o que se vê de lá, e a costura entre eles brilha"""
    n=len(ordem);i,f,P=colcha(w,h,seed,n);o=vazio(w,h);r=random.Random(seed+5);yy,xx=grade(w,h);S={}
    for k in set(ordem):p=pal(MUNDOS[k][0]);S[k]=ceu(w,h,' '.join('%02x%02x%02x'%tuple(q) for a,b in zip(p,p[1:]) for q in (a,(a.astype(int)+b)//2))+' '+'%02x%02x%02x'%tuple(p[-1]),seed+len(S)*7,.06,.26)      # pontilhado curto: a emenda é que chama o olho
    for q,k in enumerate(ordem):
        m=i==q;ys,xs=np.where(m)
        if not len(ys):continue
        c=S[k].copy();cx,cy,y1=int(xs.mean()),int(ys.mean()),int(np.percentile(ys,92));t=pal(MUNDOS[k][1])[0]
        if k=='alem':
            for dx,dy,R,c_ in ((-22,-26,15,'f8d0e8'),(16,-44,6,'a8f0ff')):z=np.hypot(xx-cx-dx,yy-cy-dy)<R;c[z]=tinta(np.clip(.9-((xx-cx-dx)+(yy-cy-dy))/R*.3,.1,.99),rampa('8a4a9a',c_,6),.2)[z]
            for x in range(cx-70,cx+70,13):l=r.uniform(3,6);a=r.uniform(26,74);z=(np.abs(xx-x)<l*np.clip((yy-(y1-a))/14,.12,1))&(yy>y1-a);c[z,:3]=t
        elif k=='selva':
            z=(yy>y1-58+np.abs(xx-cx+20)*.9)&(yy>y1-50);c[z,:3]=t;z=yy>y1-20+8*np.sin(xx/9.)+6*np.sin(xx/4.3);c[z,:3]=np.array(t)*.7
        elif k=='templo':
            for x in range(cx-60,cx+70,17):z=(np.abs(xx-x)<3.2)&(yy>y1-42)&(yy<y1);c[z,:3]=t
            z=(yy>y1-52)&(yy<y1-42)&(np.abs(xx-cx-4)<74);c[z,:3]=t;z=(yy>y1-74+np.abs(xx-cx-4)*.30)&(yy<y1-50);c[z,:3]=t;z=yy>y1-3;c[z,:3]=t
        elif k=='gelo':
            for j,c_ in enumerate(('7cf0c0','58d8d0','a0b8ff')):y=cy-52+j*17+11*np.sin(xx/19+j*2);z=(yy>y)&(yy<y+13)&(bay(h,w)<.6-(yy-y)/26);c[z,:3]=pal(c_)[0]
            for x,a in ((cx-48,38),(cx-6,64),(cx+42,46)):z=(yy>y1-a+np.abs(xx-x)*1.4)&(yy<=y1+9);c[z,:3]=t
        elif k=='brasa':
            z=np.hypot(xx-cx+24,yy-cy+20)<17;c[z,:3]=pal('ffe8a8')[0]
            for x,a in ((cx+30,52),(cx-26,34)):z=(yy>y1-a+np.abs(xx-x)*.8);c[z,:3]=t
        else:
            z=np.hypot(xx-cx-20,yy-cy+34)<13;c[z,:3]=pal('f0d8c0')[0]
            for x,l,a in ((cx-44,9,46),(cx-24,14,28),(cx+16,8,58),(cx+40,12,36)):z=(np.abs(xx-x)<l)&(yy>y1-a);c[z,:3]=t;z=(np.abs(xx-x)<l*np.clip((yy-(y1-a-l*1.6))/(l*1.6),0,1))&(yy>y1-a-l*1.6)&(yy<=y1-a);c[z,:3]=t
        z=yy>y1;c[z&(k!='gelo'),:3]=t;o[m]=c[m]
    o[...,3]=255;b=bay(h,w)                                                # a costura: fio branco, brasa lilás e o clarão em pontilhado
    for lim,c_,p_ in ((15,1,.22),(9,2,.40),(4.6,3,.8)):z=(f<lim)&(b<p_*(1-f/lim)+.08);o[z,:3]=COST[c_]
    z=(f<2.2)&(ruido(w,h,26,20,seed+9)>.10);o[z,:3]=COST[4];z=(f<1.1)&(ruido(w,h,18,18,seed+10)>.34);o[z,:3]=COST[5];return o
def piso_de_mundos(c,seed,donos,brilho=.5):
    """chão de placas, cada uma do mundo do lugar dela; onde dois mundos se encontram a junta acende. donos=[(até que x, mundo)]"""
    W,H=LARG,CHAO+BARRA;Y=funduras(H,.34,.54);r=np.random.RandomState(seed);S=[];y=-60.
    while y<float(Y[-1])+90:
        x=-60.+r.rand()*60
        while x<W+90:S.append((x+(r.rand()-.5)*34,y+(r.rand()-.5)*30));x+=r.uniform(52,96)
        y+=r.uniform(44,62)
    P=np.array(S);yy,xx=grade(W,H);V=np.broadcast_to(Y[:,None],(H,W));wx=(fbm(W,H,34,16,seed+1,3)-.5)*20;wy=(fbm(W,H,34,16,seed+2,3)-.5)*18
    d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),(V+wy).ravel()],1),k=2);d=d.reshape(H,W,2);i=i.reshape(H,W,2);f=d[...,1]-d[...,0];n=len(P)
    lim=[x+MARGEM for x,_ in donos];nomes=[k for _,k in donos];dono=np.searchsorted(lim,P[:,0]+(r.rand(n)-.5)*150).clip(0,len(donos)-1);dx=xx-P[i[...,0],0];dy=V-P[i[...,0],1];a=r.rand(n)*6.28
    Z=(dx*np.cos(a)[i[...,0]]+dy*np.sin(a)[i[...,0]])/100*5+(r.rand(n)[i[...,0]]-.5)*5+(fbm(W,H,20,8,seed+5,3)-.5)*3.6-3.4*np.exp(-f/2.);q=calmaria(seed=seed+6,fraco=.34);o=vazio(W,H);J=(f<1.5)&(ruido(W,H,40,20,seed+7)>.16)
    for k,nome in enumerate(nomes):m=dono[i[...,0]]==k;o[m]=pinta_piso(Z,pal(MUNDOS[nome][2]),seed+k,amb=.50,dif=.44,forca=q,mancha=.11,tom=(r.rand(n)[i[...,0]]-.5)*.11,junta=J)[m]
    g=dono[i[...,0]]!=dono[i[...,1]];sel=[nomes[j]=='selva' for j in range(len(nomes))];mato=np.array(sel)[dono[i[...,0]]]                # a selva traz relva por cima da pedra
    if mato.any():G=pal('1c3a24 2c5230 42703a 5e8e46 86ac5a b4cc7c');t=np.asarray(relva(W,H,G,seed+13,.6)).clip(0,5);so=sum((np.roll(t,q,e)==t).astype(int) for q in (1,-1) for e in (0,1))==0;t=np.where(so,limpa(t),t);z=mato&(fbm(W,H,34,14,seed+14,3)>.47)&(f>2.4);o[z,:3]=G[t[z]]
    z=g&(f<2.4);o[z,:3]=COST[4];z=g&(f<1.2);o[z,:3]=COST[5];z=g&(f>=2.4)&(f<6.5)&(bay(H,W)<brilho);o[z,:3]=(o[z,:3]*.45+COST[3]*.55).astype(np.uint8);z=g&(f>=6.5)&(f<13)&(bay(H,W)<brilho*.5);o[z,:3]=(o[z,:3]*.7+COST[2]*.3).astype(np.uint8)
    c.terra=o;c.brasa=z;return f
def cacho(w,h,seed,p='241046 4a1e8e 7a3cd8 a874ff d0a8ff f4e4ff'):
    """cristais da costura, em leque: é o que cresce onde a emenda cedeu"""
    return recorta(contorna(C.cristais2(w,h,seed,pal(p),5),'0c0618'))
def ilhota(w,h,seed,mundo,peca_=None,x=None):
    """pedaço de mundo que paira: rocha embaixo, o chão do lugar em cima e o que ficou de pé"""
    p=pal(MUNDOS[mundo][2]);R=rocha_modelada(w,h,[(w*.5,4,w*.46),(w*.5,h*.34,w*.34),(w*.54,h*.66,w*.18),(w*.5,h-4,3)],seed,pal('120d1c 241c32 3a304c 554868 726386 968aa8'),14,5,.6);a=int(peca_.shape[0]) if peca_ is not None else 6;o=vazio(w,h+a);cola(o,R,0,a)
    # a beira de cima nunca é reta: ondula e cai nas pontas, como terra arrancada
    d=(linha(w,13,seed+9,2)*7+7*np.abs((np.arange(w)-w/2)/(w*.46))**3).astype(int);t=np.argmax(o[...,3]>0,0)
    for X in range(w):o[t[X]:t[X]+d[X],X]=0
    al=o[...,3]>0;t=np.argmax(al,0)
    for X in range(w):
        if al[:,X].any():
            for k in range(5+(X*7+seed)%4):
                if t[X]+k<h+a and al[t[X]+k,X]:o[t[X]+k,X,:3]=p[6-min(4,k) if (X+k)%5 else 4-min(3,k//2)]
    if peca_ is not None:X=int(x if x is not None else w*.5);u=vazio(w,h+a);base(u,peca_,X,int(t[max(0,min(w-1,X))])+3);u2=o.copy();cola(u,u2,0,0);o=u
    return contorna(o,'0a0612')
def fundo(c,ordem,seed):
    """céu remendado e, ao longe, pedaços de mundo que pairam na névoa"""
    c.camada('ceu',vidraca(1024,292,seed,ordem),.02,-292)
    LG=vazio(1024,200);E=random.Random(seed+3)
    for k,(x,y,w,h,m) in enumerate(((96,150,130,62,'cripta'),(300,96,92,46,'selva'),(470,166,150,58,'templo'),(690,84,84,44,'gelo'),(850,150,140,60,'brasa'))):cola(LG,nevoa(ilhota(w,h,seed+31+k,m),MUNDOS[m][1],.46),x-w//2,y-h//2-10,True)
    c.camada('longe',indexa(LG,26),.12,-206,-3);c.nevoa(.2,-76,70,'5a4a90',.30,-9,39)
def longe_perto(c,seed):
    m=vazio(1200,230);MR=ar(F.PED,'3a2c60',.26)
    for k,(x,w,h,t) in enumerate(((40,150,120,30),(210,120,92,-20),(420,100,70,26),(640,140,104,-34),(850,120,90,30),(1050,160,128,-40))):base(m,rocha_modelada(w+60,h,[(30+w*.5,h,w*.42),(30+w*.5+t*.2,h*.55,w*.28),(30+w*.5+t*.6,h*.22,w*.15),(30+w*.5+t,3,w*.03)],seed+41+k*3,MR,24,7,.6),x+60,230)
    r=random.Random(seed+9)
    for x in (120,330,560,760,980,1130):base(m,cacho(44,r.randrange(40,70),seed+x),x,228)
    c.camada('meio',indexa(F.sol_(m),34),.34,-206);c.camada('farrapos',cirros(1200,120,seed+48,pal('4a3a78 6e5aa8 a08cd8'),.40,(150,10)),.40,-116,56,.5);c.nevoa(.44,-54,58,'7a5cc0',.24,30,47)
def pe(c,a,x,dy=3,sombra_=True):c.poe(a,x,dy,sombra_)
def fim(c,seed,corte_=True):
    RP=pal('07050d 130e1e 211934 382b54 6a4c9c');c.camada('rodape',rodape_de(1700,48,seed+171,RP,[(pedregulho(110,38,seed+173,F.PED,None,18),140,10),(cacho(60,40,seed+3),300,10),(pedregulho(84,28,seed+177,F.PED),690,8),(cacho(80,46,seed+4),860,12),(pedregulho(130,42,seed+181,F.PED,None,18),1190,12),(cacho(56,36,seed+5),1420,10),(pedregulho(96,34,seed+183,F.PED),1600,10)]),1.12,142,0,1,frente=True)
    c.nevoa(1.05,14,160,'8a5cc8',.10,-16,185,frente=True);c.nevoa(1.0,-96,110,'b088ec',.10,12,187,frente=True);c.solta('brasa',54,['f6e6ff','c08af4','7ce8ff'],-112,150);c.solta('poeira',40,['d6c2f0','a890d0','ffffff'],-112,150)
class Passagem(Sala):
    """a cena vai de ponta a ponta do andar: o herói entra por um lado e sai pelo outro"""
    def solo(s):s.im['chao']=s.terra;s.op('i','chao',-MARGEM,-BARRA)
    def pecas_fixas(s):a=s.plano;y=int((a[...,3]>0).any(1).argmax());s.im['plano']=a[y:];s.op('i','plano',-MARGEM,y-HOR)
def pontas(c,seed,lados=(-1,1)):
    """as duas saídas: cristais dos dois lados do caminho, com a costura acesa no chão entre eles"""
    for s_ in lados:
        x=(lambda q:q) if s_<0 else (lambda q:2048-q)
        for q,w,h,dy,k in ((-34,92,128,8,1),(26,60,70,12,2),(66,40,34,17,3)):
            a=cacho(w,h,seed+k*3+(s_>0)*40);a=recorta(a if s_<0 else vira(a));c.poe(a,x(q),dy)
        c.LZ+=[[x(-10),0,120,'#6a34b4'],[x(0),70,150,'#5a30a0',.3],[x(-6),140,120,'#5a30a0',.3]]
def comeca(chave,ordem,seed,donos,elev,brilho=.5):
    c=Passagem(chave,'160a2a','0a0714');fundo(c,ordem,seed);longe_perto(c,seed);piso_de_mundos(c,seed+60,donos,brilho);corte(c.terra,170+BARRA,F.PED[:6],'0a0714',seed+62)
    yb,cr=nossa_margem(c,[],seed+64,None,elevacoes=elev,limiar=-5,lasca=(F.PED,12,F.PED[4:]));luz_na_crista(c,yb,'c8a0f4',.4);sombra_da_frente(c.terra,-BARRA,.32,128,44);return c
def acaba(c,seed,sons):
    c.manchas(-2,176,'100a26',.20,-52,161,64,.48,0);c.manchas(-110,280,'8a58d8',.07,40,162,32,.56);c.camada('po_rasteiro',rajadas(1024,176,164,'cbb8f0',.26),1.,0,74,.16);fim(c,seed);c.sons=sons;return enxuga(c)
def nave():
    """a nave que caiu de outro mundo: casco enterrado, sem ninguém; a porta está apagada e a luz de dentro virou a da ruptura"""
    a=C.disco().copy();q=a[...,:3].astype(int);h=np.arange(a.shape[0])[:,None];x=np.arange(a.shape[1])[None];m=(q[...,0]>q[...,2]+62)&(np.abs(x-(lambda z:np.median(np.where(z)[1]))((q[...,0]>225)&(q[...,1]>170)&(q[...,2]<150)))<20);g=luma(a);k=np.clip((g/43).astype(int),0,5);P_=pal('0c0a24 1c1a4a 2c3a7a 3c70a8 60b4d0 b8f4f0');z=np.broadcast_to(m,g.shape);a[z,:3]=P_[k[z]];return a
def ruptura1():
    c=comeca('ruptura1',['cripta','selva','gelo','templo','alem','brasa','selva'],21,[(560,'cripta'),(1050,'selva'),(1560,'templo'),(9999,'alem')],[(-80,90,-8),(70,60,-11),(330,70,-9),(760,90,-7),(1200,80,-7),(1640,80,-9),(1930,100,-8),(2110,70,-10)])
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);c.solo()
    # marcos: a parede da cripta, os cogumelos da selva, as colunas do templo e a nave enterrada. Entre eles, os cristais da costura
    p(K.ruina_gotica(),300,6);p(entulho(74,20,23,K.P_NOI[:6],(8,15)),254,13);p(entulho(56,17,29,K.P_NOI[:6],(8,15)),340,14);p(cacho(74,64,5),452,8);p(cacho(52,40,6),188,12)
    AZC,VIC='1a2a5a 2c4a8c 4a7ac0 7ab4e0 b8e4f4 f0fcff','3a1a5a 6a2e8c a050b8 d084d4 f0bce8 fff0fa'
    for x,dy,h,w,k,q,inc in ((790,10,128,108,3,AZC,9),(716,15,78,60,5,VIC,-6),(858,19,52,40,7,AZC,6),(664,21,40,30,9,VIC,5)):a,l=B.cogumelao(h,w,k,q,inc);p(a,x,dy)
    MAR=pal(MUNDOS['templo'][2]);p(cacho(66,58,11),978,10)
    for x,dy,h,r_,sd,q in ((1190,8,150,13,3,1),(1286,11,96,13,5,-1),(1382,8,176,13,7,0),(1236,20,40,11,9,1)):p(A.coluna(h,r_,MAR,sd,q),x,dy)
    p(entulho(96,24,17,MAR[:7],(9,20)),1336,18);p(cacho(80,70,13),1500,9);p(nave(),1786,12);p(cacho(50,46,27),1838,17);p(cacho(58,46,15),1650,16);p(cacho(64,54,19),1926,13)
    pontas(c,140);beirada_de_pedras(c,116,F.PED,22);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    # o que paira por cima: as colunas que caíram para o céu e pedaços de cada lugar
    for x,y,a,am,per,f_ in ((1140,-190,A.coluna(92,12,MAR,21,-1)[::-1],3.4,7.4,0),(1300,-214,A.coluna(70,11,MAR,23,1)[::-1],3.,6.2,1.3),(520,-150,ilhota(84,54,25,'cripta'),3.6,8.,.6),(930,-166,ilhota(96,58,27,'selva'),3.4,7.2,2.1),(1590,-172,ilhota(80,50,29,'gelo'),3.8,6.8,3.),(1960,-150,ilhota(70,46,31,'brasa'),3.2,7.8,1.7),(250,-196,ilhota(58,40,33,'templo'),3.,6.6,4.)):flutua(c,a,x,y,am,per,f_)
    c.LZ+=[[452,-30,80,'#7a3cd8'],[978,-28,80,'#7a3cd8'],[1500,-32,90,'#7a3cd8'],[790,-90,90,'#4a7ac0'],[716,-52,60,'#a050b8'],[1786,-40,110,'#50d0b0']]
    return acaba(c,1,[['vento',1024,1500,.6],['vento',980,420,.5]])
def ruptura2():
    c=comeca('ruptura2',['alem','selva','brasa','gelo','cripta','templo'],43,[(420,'templo'),(820,'selva'),(1130,'cripta'),(1400,'alem'),(1720,'brasa'),(9999,'gelo')],[(-80,90,-9),(100,80,-10),(330,70,-12),(560,90,-9),(820,80,-6),(1700,80,-11),(1930,100,-9),(2110,80,-11)],.46)
    # o coração: o rasgo aberto até o alto e o que ele arrancou de cada mundo girando na frente
    X=1250;QE,QD,BR=F.rasgo(9);QE,QD=[np.dstack([(q[...,:3]*.95).astype(np.uint8),q[...,3]]) for q in (QE,QD)];c.quadros([(QE,6,X-140,4,9),(QD,6,X+140,4,9)]);c.fixo('beira_rasgo',BR,X-BR.shape[1]//2,4-BR.shape[0])
    MAR=pal(MUNDOS['templo'][2]);PC=[A.coluna(60,9,MAR,21,-1)[::-1],F.caco('muro',63,17,.5),ilhota(48,34,25,'selva'),F.caco('torre',69,158,.46),ilhota(40,30,27,'gelo'),cacho(30,34,9)]
    c.op('d',[[c.peca(a),X+x-a.shape[1]//2,-300,4,P,q,z] for a,x,P,q,z in ((PC[0],-96,38,.52,4),(PC[1],104,43,.70,5),(PC[2],36,29,.35,3),(PC[3],150,49,.10,4),(PC[4],-146,32,.88,3),(PC[5],-44,24,.62,5),(PC[4],72,40,.18,4),(PC[5],-116,31,.15,3))])
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);c.solo();E=cacho(120,150,51);p(E,X-206,9);p(vira(cacho(112,138,53)),X+204,9)
    for x,w,h,dy,k in ((X-118,64,62,13,55),(X+122,70,66,13,57),(X-292,70,74,11,59),(X+296,64,60,12,61),(X-52,40,24,14,63),(X+48,44,26,14,65)):p(cacho(w,h,k),x,dy)
    p(K.ruina_gotica(83),470,7);p(entulho(66,19,41,K.P_NOI[:6],(8,15)),426,14);p(entulho(52,16,43,K.P_NOI[:6],(8,15)),512,14);p(cacho(60,50,67),620,12);p(A.coluna(140,13,MAR,33,1),770,9);p(A.coluna(70,12,MAR,35,-1),838,14);p(entulho(90,22,37,MAR[:7],(9,20)),806,20)
    a,l=B.cogumelao(112,94,15,'5a1a2a 8c2e3a c0504a e88a5c f8c890 fff0d8',8);p(a,1690,11);a,l=B.cogumelao(64,50,17,'1a2a5a 2c4a8c 4a7ac0 7ab4e0 b8e4f4 f0fcff',-6);p(a,1758,17)
    pontas(c,240);beirada_de_pedras(c,216,F.PED,24,livre=lambda x:not 1060<x<1440);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    for x,y,a,am,per,f_ in ((880,-176,ilhota(92,56,71,'selva'),3.4,7.2,0),(640,-204,ilhota(70,46,73,'templo'),3.,6.4,1.1),(1570,-184,ilhota(88,54,75,'brasa'),3.6,7.8,2.),(1820,-160,ilhota(76,48,77,'gelo'),3.2,6.8,3.2),(330,-168,ilhota(80,50,79,'alem'),3.4,7.6,.7),(1040,-226,ilhota(46,32,81,'cripta'),2.6,5.6,2.6)):flutua(c,a,x,y,am,per,f_)
    c.LZ+=[[X,-34,130,'#6a30b4'],[X-40,-90,90,'#6a34b4'],[X+50,-90,90,'#6a34b4'],[X,26,170,'#6a3ab0',.32],[X-170,14,80,'#5a30a0',.35],[X+170,14,80,'#5a30a0',.35],[620,-26,70,'#7a3cd8'],[1690,-80,80,'#e88a5c']]
    return acaba(c,2,[['vento',1024,1500,.7],['vento',1250,420,.7]])
CENAS=['ruptura1','ruptura2']
if __name__=='__main__':roda_vivo('ruptura',[globals()[k] for k in CENAS],'Rupturas das quests: o céu e o chão remendados com pedaços de cada mundo. Tudo desenhado aqui.')
