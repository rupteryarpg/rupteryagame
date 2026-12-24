"""Os moradores da cidade, um por função: cada um com a sua silhueta. Quem chama é exporta.py."""
from corpo import *
CINZA='nbcg'; ACO='bcgl'
def base(P,alt=10,abre=0):
    """quadril e ombro na pose"""
    b=P.b; return (BX,CH-alt+.5*b),(BX,CH-alt-10+b),b
def guarda(P):
    """Guarda do portão: elmo fechado com crista azul, tabardo com a fenda e alabarda em pé."""
    T=Tela(W,H); q,o,b=base(P); ex=0
    lx=BX+9; topo=CH-46+b
    braco(T,(o[0]+3,o[1]+2),(lx,o[1]+6),'bcg','cg')
    perna(T,(q[0]+1.6,q[1]),(BX+1.4+P.pes[1][0],CH+P.pes[1][1]),'nbc','bc'); perna(T,(q[0]-1.6,q[1]),(BX-1+P.pes[0][0],CH+P.pes[0][1]),'bcg','cg')
    pano(T,[(o[1],BX-5,BX+5),(o[1]+6,BX-5,BX+5),(q[1]+1,BX-4,BX+5)],ACO)
    pano(T,[(o[1]+1,BX-2,BX+4),(q[1],BX-2,BX+4),(q[1]+6,BX-3,BX+5)],'XuUU',(.5,),barra='oY')
    for d in ((0,3),(1,4),(0,5),(1,6)): T.p(BX+1+d[0],o[1]+d[1]+1,'z')
    for x in range(-4,5): T.p(BX+x,q[1]-1,'m' if x%3 else 'Y')
    # alabarda
    for y in range(topo+6,CH): T.p(lx,y,'M' if y%5 else 'm'); T.p(lx+1,y,'m')
    T.carimbo(['....l...','....l...','...ll...','.g.lg.g.','gll%s%slW.'%('c','c'),'glllccll','gll.ccl.','.g..cc..'],lx-4,topo-1)
    T.bola((o[0]-4.2,o[1]+2),2.7,lambda u,v:'l' if v<-.2 and u>-.4 else 'g' if v<.4 else 'c')
    braco(T,(o[0]-4,o[1]+3),(BX-4+2.4*P.balanco,q[1]+1),'bcg','bc')
    T.bola((o[0]+4.4,o[1]+2),2.4,lambda u,v:'l' if v<-.1 else 'g' if v<.5 else 'c')
    pescoco(T,P,o,'b'); hx,hy=BX-5,o[1]-11+P.h
    T.carimbo(['...ggll....','..ggllWl...','.cgglllWl..','.cgglllll..','bcggllllll.','bcgkkkkkkk.','bcgglkglkg.','bccgglglgg.','.bccggllg..','..bccggg...'],hx,hy)
    if P.pisca: pass
    else: T.p(hx+6,hy+5,'z'); T.p(hx+8,hy+5,'z')
    sw=-P.ar
    T.traco([(hx+7,hy-.6),(hx+3,hy-2.8),(hx-1,hy+.5),(hx-3+sw,hy+5)],[1.6,3.4,3.6,1.6],lambda f,k:'U' if k>.1 else 'u' if k>-.5 else 'X')
    return T
def samurai(P):
    """Andarilho de chapéu de palha: haori aberto, calça larga e a espada na cintura."""
    T=Tela(W,H); q,o,b=base(P)
    T.traco([(BX+6,q[1]-3),(BX-3,q[1]),(BX-14,q[1]+3+.6*P.balanco)],[1.8,1.8,1.6],lambda f,k:'k' if f>.3 else 'Y' if f>.24 else 'v')
    braco(T,(o[0]+3,o[1]+2),(BX+5-1.6*P.balanco,q[1]-1),'NnXb'[:3],'tL')
    for n,x in ((1,1.8),(0,-1.8)):
        p=(BX+x*.7+P.pes[n][0],CH+P.pes[n][1]); r='BMm' if n else 'Mmm'
        T.traco([(q[0]+x,q[1]),(q[0]+x+(p[0]-q[0]-x)*.5,q[1]+4),(p[0]-.4,p[1]-2.4)],[5.2,6,5.4],lambda f,k:r[0] if k>.3 or (.0<k<.25 and f>.5) else r[1] if k>-.5 else ('T' if not n and f<.6 else r[2]))
        for i in range(4): T.p(round(p[0]-1.6)+i,round(p[1])-1,'t' if i else 'T')
        T.p(round(p[0]-1.6)+2,round(p[1])-1,'v')
    pano(T,[(o[1],BX-5,BX+5),(q[1],BX-5,BX+5)],'mTLC')
    pano(T,[(o[1],BX-6,BX),(q[1]+3,BX-7-P.ar,BX-1)],'NnbX',(.6,)); pano(T,[(o[1]+1,BX+3,BX+6),(q[1]+3,BX+4,BX+7)],'Nnbb')
    for x in range(-4,5): T.p(BX+x,q[1]-1,'v'); T.p(BX+x,q[1]-2,'R')
    braco(T,(o[0]-4,o[1]+2),(BX-1+1.4*P.balanco,q[1]-1),'Nnb','tL',larg=(4.2,4.6,4.2))
    pescoco(T,P,o,'T'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'clara',P,'M'); T.carimbo(['kk','kkk','kk.','.k.'],hx-1,hy+4)
    T.p(hx+5,hy+7,'k'); T.p(hx+6,hy+7,'k'); T.p(hx+7,hy+7,'k')
    # kasa: aba larga cobre a testa
    for y in range(9):
        r=1.2+y*1.35
        for x in range(math.floor(-r),math.ceil(r)+1):
            u=x/max(1,r); T.p(BX+1+x,hy-6+y,'Y' if .05<u<.5 and y<7 else 'a' if u>-.35 and (x+y)%4 else 'o' if u>-.75 else 'T')
    for x in range(-10,11): T.p(BX+1+x,hy+3,'m' if abs(x)>1 or 1 else 'a')
    for x in range(-11,12): T.p(BX+1+x,hy+2,'a' if x>-4 else 'T')
    return T
def bardo(P):
    """Toca alaúde na beira da fonte: boina com pena comprida e capa curta."""
    T=Tela(W,H); q,o,b=base(P); toca=P.modo!='anda'; k=round(1.2*onda(P.t*4)) if toca else 0
    pano(T,[(o[1]+1,BX-6,BX-2),(q[1]+3,BX-9-P.ar,BX-2)],'dDff',(.5,),barra='oY')
    perna(T,(q[0]+1.6,q[1]),(BX+1+P.pes[1][0],CH+P.pes[1][1]),'NnX','MM'); perna(T,(q[0]-1.4,q[1]),(BX-1+P.pes[0][0],CH+P.pes[0][1]),'uUU','Mm',cano=3)
    pano(T,[(o[1],BX-5,BX+5),(q[1]-1,BX-4,BX+4),(q[1]+3,BX-5,BX+6)],'IiHh',(.35,.7),barra='oY')
    for y in (2,4,6): T.p(BX+3,o[1]+y,'Y')
    # alaúde na frente do corpo
    lx,ly=BX+2,q[1]-3
    braco(T,(o[0]+3,o[1]+2),(lx+8,ly-4),'iHh','tL')
    T.traco([(lx+2,ly-2),(lx+13,ly-10)],[2,2],lambda f,d:'m' if d>0 else 'T'); T.traco([(lx+12,ly-10),(lx+12,ly-14)],[2.6,2.4],lambda f,d:'M' if d>0 else 'm'); T.p(lx+14,ly-12,'Y'); T.p(lx+14,ly-14,'Y')
    for i in range(3): T.p(lx+7+i,ly-6-i//2,'t' if i else 'L')
    T.bola((lx,ly),4.8,lambda u,v:'T' if v>.55 or u<-.7 else 't' if v>-.1 else 'a' if u<.3 else 'Y',ry=4)
    T.bola((lx+1,ly-.5),1.3,'B'); T.p(lx-3,ly+1,'M'); T.p(lx-3,ly,'M')
    braco(T,(o[0]-4,o[1]+2),(lx+1,ly+k),'IiH','tL',l=(4.4,4.6))
    pescoco(T,P,o,'T'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'clara',P,'i'); T.carimbo(['oA.','roA','roo','.ro','.ro','..r'],hx-2,hy+2); T.p(hx+3,hy+1,'o'); T.p(hx+6,hy+1,'A')
    if toca: T.p(hx+7,hy+7,'V')
    T.carimbo(['...ffFF....','.ffffFFFFf.','DffffffFFff','DDfffffffff','.YYoYYYYoY.'],hx-2,hy-3)
    T.traco([(hx+1,hy-2),(hx-3,hy-7),(hx-9-P.ar,hy-5)],[1.4,2.8,1],lambda f,d:'W' if d>.1 else 'z' if f<.6 else 'l')
    return T
def feirante(P):
    """Feirante de lenço vermelho e avental, com a cesta de pães no braço: corpo largo."""
    T=Tela(W,H); q,o,b=base(P,8); o=(o[0],o[1]+1); of=P.modo=='faz'
    perna(T,(q[0]+2.2,q[1]+1),(BX+2.6+P.pes[1][0]*.7,CH+P.pes[1][1]*.6),'VvR','BM',l=(3.6,3.8)); perna(T,(q[0]-2,q[1]+1),(BX-2+P.pes[0][0]*.7,CH+P.pes[0][1]*.6),'VvR','Mm',l=(3.6,3.8))
    pano(T,[(o[1],BX-5,BX+5),(o[1]+4,BX-7,BX+7),(q[1]+1,BX-8,BX+8),(CH-2,BX-9,BX+9)],'IiuU'.replace('Ii','XX'),(.3,.72))
    pano(T,[(o[1]+3,BX-1,BX+6),(q[1],BX-2,BX+8),(CH-4,BX-2,BX+9)],'gllW',(.45,),barra='cg')
    for x in range(-7,8): T.p(BX+x,q[1]-2,'g' if x<-1 else 'c')
    pescoco(T,P,o,'m'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'media',P,'M'); T.p(hx+6,hy+7,'V')
    T.carimbo(['..RRee....','.RRReeeR..','RRRReeeeR.','vRRRReeRRR','vRR.......','vRR.......','vRR.......','.vR.......','.vRR......','..vRR.....'],hx-1,hy-2); T.carimbo(['.v','vR','R.'],hx-3-(P.ar>1),hy+4+(P.ar>0))
    for x,y in ((1,0),(4,-1),(6,1),(2,2)): T.p(hx+x,hy+y,'y')
    m=(BX+8,q[1]-3-(3 if of and .2<P.t<.7 else 0))
    # cesta
    cx,cy=BX+11,q[1]+1
    T.traco([(cx-5,cy),(cx-5,cy-5),(cx+4,cy-5),(cx+5,cy)],[1.2,1.2,1.2,1.2],lambda f,d:'M')
    pao=lambda a,c: (T.traco([a,c],[2.6,3,2.2],lambda f,k:'o' if k>.35 else 'Y' if k<-.4 else 'a'),[T.p(a[0]+(c[0]-a[0])*g,a[1]+(c[1]-a[1])*g,'L') for g in (.35,.6,.85)])
    pao((cx-2,cy+1),(cx-4,cy-8)); pao((cx+1,cy+1),(cx+1,cy-9)); pao((cx+3,cy+1),(cx+6,cy-7))
    pano(T,[(cy,cx-6,cx+6),(cy+5,cx-4,cx+4)],'MmTt'); 
    for x in range(-6,6): T.p(cx+x,cy,'t' if x%2 else 'T')
    if of and .2<P.t<.7: pao((m[0]-1,m[1]+1),(m[0]+6,m[1]-6))
    braco(T,(o[0]+4,o[1]+3),(m[0]+1,m[1]-1),'XuU','mT'); braco(T,(o[0]-5,o[1]+3),(BX+3,cy-3),'XXu','mT',larg=(4.4,4,3))
    return T
def mercador(P):
    """Mercador do deserto: turbante, manto comprido e uma mochila maior que ele, com tapetes e lamparina."""
    T=Tela(W,H); q,o,b=base(P); 
    # mochila
    mx,my=BX-9,o[1]+3+P.h
    T.bola((mx,my+2),7.4,lambda u,v:'T' if v<-.35 and u>-.4 else 'm' if v<.45 and u>-.6 else 'M',ry=8.6)
    for y in range(-4,10): T.p(mx-2,my+y,'M'); T.p(mx+3,my+y,'B')
    for x in range(-6,6): T.p(mx+x,my+3,'B')
    for j,(r,c) in enumerate((('vRe','Y'),('XuU','z'),('DfF','y'))):
        y=my-7-j*4; L=9-j
        T.traco([(mx-L,y),(mx+L-3,y)],[4.4,4.4],lambda f,k:r[0] if k>.4 else r[2] if k<-.35 else r[1])
        T.bola((mx+L-3,y),2.1,lambda u,v:r[1]); T.p(mx+L-3,y,c); T.p(mx+L-4,y-1,c)
        for i in (-L+2,-L+5): 
            for h in (-2,-1,0,1): T.p(mx+i,y+h,c)
    lb=my+11+(P.ar if P.modo!='anda' else 0); T.p(mx-7,lb-3,'k'); T.p(mx-7,lb-2,'k'); T.carimbo(['.oo.','oYyo','oyWo','.oo.'],mx-9,lb-1)
    perna(T,(q[0]+1.4,q[1]+2),(BX+1.4+P.pes[1][0],CH+P.pes[1][1]),'TTa','BM',l=(4,4)); perna(T,(q[0]-1.2,q[1]+2),(BX-1+P.pes[0][0],CH+P.pes[0][1]),'TTa','Mm',l=(4,4))
    pano(T,[(o[1],BX-5,BX+5),(q[1],BX-5,BX+6),(CH-3,BX-6,BX+7)],'maLC',(.4,.75),barra='xI')
    pano(T,[(o[1]+1,BX+1,BX+4),(CH-4,BX+1,BX+5)],'xIii')
    for x in range(-5,6): T.p(BX+x,q[1]-1,'R'); T.p(BX+x,q[1]-2,'e' if x>-2 else 'v')
    mao=(BX+8,q[1]-4) if P.modo=='anda' else (BX+9,q[1]-5+(-1 if .3<P.t<.8 else 0))
    braco(T,(o[0]+2,o[1]+2),mao,'TaL','MT',larg=(4.2,4.6,4.4)); 
    braco(T,(o[0]-4,o[1]+2),(BX+1+1.4*P.balanco,q[1]-3),'maL','MT',larg=(4.2,4.6,4.4))
    pescoco(T,P,o,'B'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'escura',P,'Y',barba=1)
    T.carimbo(['.kkkkkk','..kkkkkk','...kkkk.','....kk..'],hx+2,hy+6); T.p(hx+7,hy+7,'V')
    T.carimbo(['....WWWl...','..lWWWWWWl.','.glllWWWWWl','ggWWlllWWWl','.cggllllll.'],hx-2,hy-4); T.p(hx+5,hy-2,'e'); T.p(hx+6,hy-2,'R'); T.p(hx+5,hy-1,'Y')
    T.carimbo(['gl','gl','cg'],hx-2,hy+1)
    return T
def taverneiro(P):
    """Taverneiro: barriga grande, barba ruiva trançada e uma caneca que sobe e desce."""
    T=Tela(W,H); q,o,b=base(P,8); o=(o[0],o[1]-1); s=P.modo=='faz' and .3<P.t<.72; g=P.modo=='faz' and .4<P.t<.62
    braco(T,(o[0]-5,o[1]+4),(BX-9,q[1]-1),'lWW','tL',larg=(5,4.6,4))
    perna(T,(q[0]+3,q[1]),(BX+3.4+P.pes[1][0]*.8,CH+P.pes[1][1]),'BMM','kK',larg=(5,4.4,4),l=(4,4)); perna(T,(q[0]-2.6,q[1]),(BX-3+P.pes[0][0]*.8,CH+P.pes[0][1]),'Mmm','kK',larg=(5,4.4,4),l=(4,4))
    T.bola((BX,o[1]+7),9,lambda u,v:'W' if v<-.1 and u>-.3 else 'l' if u>-.6 else 'g',ry=8)
    T.poli([(BX-3,o[1]+5),(BX+8,o[1]+5),(BX+9,q[1]),(BX+7,q[1]+5),(BX-5,q[1]+5),(BX-6,q[1])],lambda x,y:'M' if x<BX-3 else 'T' if x>BX+2 and y<q[1]-1 else 'm')
    for x in range(-8,9): T.p(BX+x,q[1]-1,'B' if x%6 else 'Y')
    for i in range(5): T.p(BX-2-i//2,o[1]+1+i,'M'); T.p(BX+5+i//3,o[1]+1+i,'M')
    pescoco(T,P,o,'r'); hx,hy=BX-4,o[1]-8+P.h
    rosto(T,hx,hy,'clara',P,'u',barba=1)
    T.carimbo(['r.........','ro........','roo....oo.','roooooAAAo','.roooAAAoo','.rrooAAAo.','..roooAo..','...rooo...','...rYYo...','....ro....'],hx-1,hy+3)
    if s: T.p(hx+7,hy+6,'V'); T.p(hx+8,hy+6,'V')
    T.carimbo(['..oooo..','.oooAAo.','rooo..o.','roo.....'],hx-1,hy-2); T.p(hx+3,hy+2,'r'); T.p(hx+7,hy+2,'r')
    m=(BX+10,o[1]+(-3 if g else 0)) if s else (BX+12,q[1]-3)
    braco(T,(o[0]+6,o[1]+4),m,'glW','tL',larg=(5,4.4,3.8),l=(5,5))
    if P.ar%2: T.p(hx-2,hy+7,'r'); T.p(hx-2,hy+8,'r')
    c=['.WWWW.','WWWWWl','oAAYYcg','oAAYY.g','oAAYYcg','rooooo'] ; T.carimbo(c,round(m[0])-1,round(m[1])-5)
    return T
def crianca(P):
    """Criança com cata-vento: cabeça grande, macacão e corre-corre."""
    T=Tela(W,H); q=(BX,CH-6+.5*P.b); o=(BX,CH-13+P.b)
    m=(BX+7,o[1]+2)
    for y in range(-10,3): T.p(m[0],m[1]+y,'M')
    g=P.i%4 if P.modo=='anda' else (P.i//2)%4
    cat=[['.R..Y','.RRY.','..WUU','.HU..','H...U'],['..RY.','RRRYY','..W..','HHUUU','.HU..'],['.R.Y.','RR.YY','..W..','HH.UU','.H.U.'],['R...Y','.R.YY','.RWY.','HH.U.','H...U']][g]
    T.carimbo(cat,m[0]-2,m[1]-13)
    perna(T,(q[0]+1.4,q[1]),(BX+1.4+P.pes[1][0]*.7,CH+P.pes[1][1]),'XXu','vR',larg=(3.4,3,2.8),l=(2.6,2.6),cano=0,sola=3); perna(T,(q[0]-1.2,q[1]),(BX-1+P.pes[0][0]*.7,CH+P.pes[0][1]),'XuU','vR',larg=(3.4,3,2.8),l=(2.6,2.6),cano=0,sola=3)
    pano(T,[(o[1],BX-4,BX+4),(q[1]+1,BX-4,BX+4)],'oAYy'); pano(T,[(o[1]+3,BX-3,BX+4),(q[1]+2,BX-4,BX+4)],'XuUU'); T.p(BX,o[1]+1,'u');T.p(BX,o[1]+2,'u');T.p(BX+3,o[1]+1,'u');T.p(BX+3,o[1]+2,'u')
    braco(T,(o[0]+2,o[1]+2),m,'oAY','mT',larg=(2.8,2.6,2.4),l=(3,3.4)); braco(T,(o[0]-3,o[1]+2),(BX-4+1.6*P.balanco,q[1]),'oAY','mT',larg=(2.8,2.6,2.4),l=(3,3))
    pescoco(T,P,o,'m'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'media',P,'M'); T.p(hx+5,hy+6,'e'); T.p(hx+7,hy+7,'V')
    T.carimbo(['....BB.....','..BBMMBB...','.BBMMMMMBB.','.BBMMMMMMB.','BBBMB.BB.B.','BBB........','BBB........','.BB........'],hx-2,hy-3); T.carimbo(['BB.','MBB','BB.'],hx-4,hy+(P.ar>1)-(P.ar<1))
    return T
def varredor(P):
    """Velho curvado de barba branca varrendo a praça."""
    T=Tela(W,H); q=(BX-1,CH-9+.5*P.b); o=(BX+3,CH-17+P.b); v=onda(P.t*2) if P.modo=='faz' else .3*P.balanco
    p=(BX+13+4*v,CH-1); c=(BX+5+1.5*v,o[1]-4)
    T.traco([c,(p[0],p[1]-4)],[1.6,1.6],lambda f,k:'m' if k>0 else 'T')
    T.poli([(p[0]-1.5,p[1]-6),(p[0]+1.5,p[1]-6),(p[0]+4-1.6*v,p[1]+1),(p[0]-4-1.6*v,p[1]+1)],lambda x,y:'M' if y<p[1]-4 else 'Y' if (x+y)%3==0 else 'a' if (x)%2 else 'o')
    perna(T,(q[0]+1.6,q[1]),(BX+1.6+P.pes[1][0]*.8,CH+P.pes[1][1]*.6),'BMM','kK',l=(4.2,4.2)); perna(T,(q[0]-1.2,q[1]),(BX-2+P.pes[0][0]*.8,CH+P.pes[0][1]*.6),'Mmm','kK',l=(4.2,4.2))
    T.traco([(q[0]-.5,q[1]+1),(BX-1,CH-14+P.b),(o[0],o[1]+1)],[8.4,9,7.4],lambda f,k:'I' if k<-.55 else 'H' if k>.35 and f>.3 else 'i')
    T.traco([(q[0]-.5,q[1]+2),(q[0]+1,q[1]-2)],[9,8],lambda f,k:'n' if k<-.3 else 'b')
    braco(T,(o[0]+1,o[1]+2),(c[0]+2.4+v,c[1]+7),'IiH','tL'); braco(T,(o[0]-2,o[1]+2),(c[0]+4.4+v,c[1]+12),'iHh','tL')
    pescoco(T,P,o,'g',3); hx,hy=BX+1,o[1]-7+P.h
    rosto(T,hx,hy,'clara',P,'b',barba=1)
    T.carimbo(['....ll....','...lWWWWl.','..glWWWWl.','...glWWW..','....glW...','.....l....'],hx,hy+5); T.carimbo(['gl','gll','gl','g.'],hx-1,hy+3); T.p(hx+4,hy+2,'W');T.p(hx+7,hy+2,'W')
    T.carimbo(['..mmTT...','.mmmTTTm.','MmmmmTTmm','MMMMMMMMMMM'],hx-1,hy-2)
    return T
def marujo(P):
    """Marujo de chapéu de três pontas, casaco comprido e um papagaio no ombro."""
    T=Tela(W,H); q,o,b=base(P)
    braco(T,(o[0]+3,o[1]+2),(BX+6-1.6*P.balanco,q[1]),'NnX','tL')
    pano(T,[(o[1]+3,BX-6,BX),(CH-4,BX-8-P.ar,BX)],'NnbX',(.5,),barra='oY')
    perna(T,(q[0]+1.6,q[1]),(BX+1.4+P.pes[1][0],CH+P.pes[1][1]),'cgl','kK',cano=4); perna(T,(q[0]-1.4,q[1]),(BX-1+P.pes[0][0],CH+P.pes[0][1]),'glW','kB',cano=4)
    pano(T,[(o[1],BX-5,BX+5),(q[1]+1,BX-4,BX+5)],'vlWW'); 
    for y in range(2,8,2):
        for x in range(-1,5): T.p(BX+x,o[1]+y,'R')
    pano(T,[(o[1],BX-6,BX-1),(q[1]+5,BX-6,BX-1)],'XuuU',(),barra='oY'); pano(T,[(o[1],BX+4,BX+6),(q[1]+4,BX+5,BX+8)],'XuUU',(),barra='oY')
    for x in range(-1,5): T.p(BX+x,q[1]-1,'M')
    T.p(BX+2,q[1]-1,'Y'); T.p(BX+3,q[1]-1,'Y')
    for y in (2,5,8): T.p(BX-2,o[1]+y,'Y')
    braco(T,(o[0]-4,o[1]+2),(BX-3+1.6*P.balanco,q[1]+1),'XuU','tL',larg=(4.4,4,3.6))
    pescoco(T,P,o,'m'); hx,hy=BX-3,o[1]-9+P.h
    rosto(T,hx,hy,'media',P,'M',barba=1); T.carimbo(['.MMMMMM','..MMMM.','...M...'],hx+2,hy+7); T.p(hx+6,hy+7,'V'); T.carimbo(['MM','MMM','MM','M.'],hx-2,hy+4)
    T.carimbo(['.......WW........','.....kkWlkk......','K...kkkkkkkk...K.','YKKkkkkkkkkkkKKY.','.YYKKkkkkkKKKYY..','...YYYYYYYYYY....'],hx-5,hy-4)
    # papagaio
    px,py=BX-12,o[1]-8+P.ar//2
    T.carimbo(['....ee...','...eeWe..','...eekYY.','..eRee.Y.','yeRRRe...','AyYRRe...','.UuYRe...','UUu.Re...','Uu...M...','u....h...','.....hU..'] if P.ar!=1 else ['....ee...','...eeWe..','...eekYY.','..eRee.Y.','.eRRRe...','.RyYRe...','.UuYRe...','.UuRRe...','..UuRM...','...uhh...','.....hU..'],px,py)
    if P.pisca: T.p(px+5,py+2,'v')
    return T
def alien(P):
    """Mercador de outro mundo: cabeça enorme, corpo fino num traje prateado e dois braços compridos com uma caixa que flutua."""
    T=Tela(W,H); q=(BX,CH-10+.5*P.b); o=(BX,CH-19+P.b); fl=round(1.4*onda(P.t+.1))
    braco(T,(o[0]+2,o[1]+2),(BX+9,o[1]+5+fl*.5),'Iih','hJ',larg=(2.4,2.2,2),l=(5,5))
    perna(T,(q[0]+1.2,q[1]),(BX+1.2+P.pes[1][0],CH+P.pes[1][1]),'nbc','Df',larg=(3.2,2.8,2.6),cano=3); perna(T,(q[0]-1.2,q[1]),(BX-1.2+P.pes[0][0],CH+P.pes[0][1]),'bcg','fF',larg=(3.2,2.8,2.6),cano=3)
    pano(T,[(o[1],BX-4,BX+4),(q[1]-1,BX-3,BX+3),(q[1]+2,BX-4,BX+4)],'cglW'); T.p(BX+1,o[1]+4,'F'); T.p(BX+2,o[1]+4,'p'); T.p(BX+1,o[1]+5,'f')
    pano(T,[(o[1]-2,BX-6,BX+6),(o[1]+2,BX-5,BX+5)],'dDfF')
    for x in range(-3,4): T.p(BX+x,q[1]-1,'f')
    # caixa que flutua
    cx,cy=BX+12,o[1]+2+fl; T.poli([(cx-4,cy-4),(cx+4,cy-4),(cx+4,cy+3),(cx-4,cy+3)],lambda x,y:'x' if y>cy+1 or x<cx-3 else 'q' if abs(x-cx+.5)<2 and abs(y-cy+.5)<2 else 'u' if y>cy-3 else 'U'); T.p(cx,cy-1,'W'); T.p(cx-1,cy-1,'z')
    for i in range(-2,3): T.p(cx+i,cy+5+(i%2),'q' if (P.i//3+i)%2 else 'Q')
    braco(T,(o[0]-3,o[1]+2),(BX-6+1.4*P.balanco,q[1]+2),'iHh','hJ',larg=(2.4,2.2,2),l=(5.4,5.4))
    pescoco(T,P,o,'i'); hx,hy=BX,o[1]-9+P.h
    T.bola((hx+1,hy-1),9.4,lambda u,v:'J' if v<-.35 and -.2<u<.6 else 'h' if u>-.45 and v<.35 else 'H' if u>-.8 else 'i',ry=7.6)
    T.poli([(hx-6,hy+2),(hx+9,hy+2),(hx+5,hy+8),(hx,hy+8)],lambda x,y:'H' if x<hx-1 or y>hy+6 else 'h')
    for ox,w in ((0,4),(6,3)):
        if P.pisca:
            for i in range(w): T.p(hx+ox+i,hy+3,'i')
        else:
            for i in range(w):
                for y in range(-1,4):
                    if (y in(-1,3)) and i in(0,w-1): continue
                    T.p(hx+ox+i,hy+y,'P')
            T.p(hx+ox+w-2,hy,'W')
    T.p(hx+4,hy+6,'i'); T.p(hx+5,hy+6,'i')
    for s,x in ((-1,-4),(1,5)):
        e=(hx+x+s*3-P.ar,hy-14); T.traco([(hx+x,hy-6),(hx+x+s,hy-10),e],[1.2,1.2,1.2],lambda f,k:'H'); T.bola(e,1.6,lambda u,v:'y' if v<0 else 'A')
    return T
def robo(P):
    """Robô acendedor: barril de latão com pernas curtas, cabeça de lampião e uma vara com luz."""
    T=Tela(W,H); q=(BX,CH-6+.5*P.b); o=(BX,CH-20+P.b)
    vx=BX+12
    for y in range(CH-43+P.b,CH-4+P.b): T.p(vx,y,'M'); T.p(vx+1,y,'m' if y%7 else 'T')
    T.traco([(vx+1,CH-42+P.b),(vx+4,CH-43+P.b),(vx+5,CH-40+P.b)],[1.4,1.4,1.4],lambda f,k:'n')
    lx,ly=vx+3,CH-39+P.b+(P.ar and 1); T.carimbo(['.nn..','nnnn.','oYyYn','oyWyn','oYyYn','.nnn.'],lx,ly)
    for n,x in ((1,3),(0,-3)):
        p=(BX+x+P.pes[n][0]*.55,CH+P.pes[n][1]*.7); T.traco([(q[0]+x,q[1]-1),(p[0],p[1]-3)],[3,3],lambda f,k:'n' if k>0 else 'b'); T.carimbo(['.ccc.','bcggc','nbbbb'] if not n else ['.bbb.','nbccb','nnnnn'],round(p[0])-2,round(p[1])-3)
    # corpo: barril com cintas e um mostrador
    pano(T,[(o[1]+1,BX-6,BX+6),(o[1]+4,BX-8,BX+8),(o[1]+11,BX-8,BX+8),(q[1]+1,BX-6,BX+6)],'maYy'.replace('ma','mo'))
    for y in (3,12):
        for x in range(-8,8): 
            if (BX+x,o[1]+y) in T.d: T.p(BX+x,o[1]+y,'M' if x<-3 else 'T')
    T.bola((BX+3,o[1]+7.5),3.2,'M'); T.bola((BX+3,o[1]+7.5),2.3,lambda u,v:'z' if v<0 else 'q'); g=2*math.pi*(P.t); T.p(BX+3+1.3*math.cos(g),o[1]+7.5+1.3*math.sin(g),'R'); T.p(BX+3,o[1]+7,'k')
    for y in (5,7,9): T.p(BX-4,o[1]+y,'M'); T.p(BX-3,o[1]+y,'Y')
    J=lambda a,m,r:(T.traco([a,junta(a,m,5,5,-1),m],[2.2,2,2],lambda f,k:r[0] if k>0 else r[1]),T.carimbo(['g.g','ggg','.c.'],round(m[0])-1,round(m[1])-2))
    J((BX+8,o[1]+4),(vx,o[1]+8),'bc'); J((BX-8,o[1]+4),(BX-10+1.4*P.balanco,o[1]+13),'bc'); T.bola((BX-8,o[1]+4),2,lambda u,v:'l' if v<0 else 'c')
    # cabeça de lampião
    pescoco(T,P,o,'n'); hx,hy=BX-6,o[1]-12+P.h
    T.carimbo(['.....MM.....','....MoYM....','..MMooYYMM..','.MmmooYYYmM.','.cgggllllgc.','.cxxxxxxxxg.','.cxxxxxxxxg.','.cxxxxxxxxg.','.cxxxxxxxxg.','.cXxxxxxxXg.','.bcccggggcb.','...mmooom...'],hx,hy)
    for ox in (4,7):
        for y in (0,1,2):
            if P.pisca and y!=1: continue
            for i in (0,1): T.p(hx+ox+i,hy+6+y,'Q' if not (i==1 and y==0) or P.pisca else 'W')
    return T
def tratadora(P):
    """Tratadora de dinossauros: trança comprida, colete de couro, chapéu de aba e a corda da filhote na mão."""
    T=Tela(W,H); q,o,b=base(P); c=.8*onda(P.t,.2)
    perna(T,(q[0]+1.6,q[1]),(BX+1.4+P.pes[1][0],CH+P.pes[1][1]),'xII','BM',cano=3); perna(T,(q[0]-1.4,q[1]),(BX-1+P.pes[0][0],CH+P.pes[0][1]),'Iii','Mm',cano=3)
    pano(T,[(o[1],BX-5,BX+5),(q[1]-1,BX-4,BX+4),(q[1]+1,BX-4,BX+5)],'aLCC'); pano(T,[(o[1],BX-5,BX),(q[1]+1,BX-5,BX)],'MmTT',(.5,)); pano(T,[(o[1],BX+3,BX+5),(q[1]+1,BX+3,BX+5)],'MmTT')
    for x in range(-5,5): T.p(BX+x,q[1]-1,'B' if x!=1 else 'Y')
    T.carimbo(['MmT','MmT','.M.'],BX-6,q[1])
    braco(T,(o[0]-4,o[1]+2),(BX-6+1.2*P.balanco,q[1]-1),'aLC','mT')
    m=(BX+10,q[1]-5-P.ar//2)
    braco(T,(o[0]+3,o[1]+2),m,'aLC','mT')
    for i in range(22):   # laço de corda enrolado na mão da frente
        g=2*math.pi*i/22; T.p(m[0]+1+3.6*math.cos(g),m[1]+3.5+4.4*math.sin(g),'a' if i%3 else 'T')
    for i in range(16):
        g=2*math.pi*i/16; T.p(m[0]+1.6+2.4*math.cos(g),m[1]+3+3*math.sin(g),'L' if i%4 else 'a')
    pescoco(T,P,o,'m'); hx,hy=BX-4,o[1]-9+P.h
    T.traco([(hx,hy+3),(hx-4,hy+8),(hx-6-c,hy+13),(hx-7-2*c,hy+18)],[3.2,3,2.8,1.8],lambda f,k:'V' if int(f*12)%3==0 else 'r' if k<-.2 else 's')
    T.p(hx-7-round(1.8*c),hy+17,'Y'); T.p(hx-8-round(1.8*c),hy+17,'Y')
    rosto(T,hx,hy,'media',P,'i'); T.p(hx+6,hy+7,'V'); T.carimbo(['rrs.r.sr','srr....s','sr......','sr......','s.......'],hx-1,hy+1)
    T.carimbo(['.....TTtt......','....mTTttt.....','....mmTTTT.....','m...RRRReR....t','mmmmTTTtttttttt','..MMmmmmmmmMM..'],hx-3,hy-5); T.carimbo(['..y','.yY','.Y.','Yo.'],hx-2,hy-8)
    return T
def lagarto(P):
    """Carregador do povo lagarto: rabo comprido, tanga de couro e um caixote no ombro."""
    T=Tela(W,H); q,o,b=base(P); o=(o[0]+1,o[1]); s=1.6*onda(P.t,.2)
    T.traco([(q[0]-2,q[1]),(BX-9,q[1]+4),(BX-15,q[1]+4-s),(BX-19,q[1]-1-2*s)],[6,4.4,3,1.2],lambda f,k:'a' if k<-.35 else 'o' if k<.4 else 's')
    braco(T,(o[0]+4,o[1]+2),(BX+8-1.6*P.balanco,q[1]-1),'soa','oa',larg=(4,3.6,3))
    for n,x in ((1,2),(0,-2)):
        p=(BX+x*.7+P.pes[n][0],CH+P.pes[n][1]); r='srr' if n else 'roa'
        T.traco([(q[0]+x,q[1]),junta((q[0]+x,q[1]),(p[0]-1,p[1]-3),5,5,1),(p[0]-1,p[1]-2)],[5,4.4,2.8],lambda f,k:r[0] if k>.3 else r[2] if k<-.5 else r[1]); T.carimbo(['.%s%s..'%(r[1],r[1]),r[0]+r[1]*3+'W'],round(p[0])-3,round(p[1])-2)
    pano(T,[(o[1],BX-5,BX+6),(o[1]+5,BX-5,BX+6),(q[1]+1,BX-4,BX+4)],'rooa'); pano(T,[(o[1]+1,BX+1,BX+5),(q[1],BX,BX+4)],'aLCC')
    for y in (3,5,7): 
        for x in range(1,5): T.p(BX+x,o[1]+y,'L')
    pano(T,[(q[1]-2,BX-5,BX+5),(q[1]+4,BX-4,BX+5)],'BMmm',(.5,),barra='oY')
    # pescoço e cabeça
    pescoco(T,P,o,'o',1); hx,hy=BX+1,o[1]-10+P.h
    T.traco([(o[0]+1,o[1]+2),(hx+3,hy+5)],[6,5],lambda f,k:'L' if k<-.45 else 'o' if k<.4 else 'r')
    T.carimbo(['..aaaa.....','.aooaaaa...','roooaaaaaa.','roooooaaaaa','rooooooaaak','rroLLLLLLL.','.rrLLLL....'],hx-1,hy)
    if P.pisca: T.p(hx+3,hy+2,'r'); T.p(hx+4,hy+2,'r')
    else: T.p(hx+3,hy+1,'W'); T.p(hx+4,hy+1,'k'); T.p(hx+3,hy+2,'y'); T.p(hx+4,hy+2,'k')
    for i,(x,y) in enumerate(((0,0),(-1,2),(-2,5),(-3,8))): T.p(hx+x-1,hy+y-1,'R'); T.p(hx+x-2,hy+y-1,'v')
    # caixote no ombro de trás
    cx,cy=BX-10,o[1]-8+P.h
    T.poli([(cx-5,cy-5),(cx+7,cy-5),(cx+7,cy+6),(cx-5,cy+6)],lambda x,y:'M' if x in(cx-5,cx+6) or y in(cy-5,cy+5) else 'T' if y<cy-2 else 'm' if (y-cy)%3 else 'M')
    for i in range(9): T.p(cx-4+i,cy+4-i,'t')
    for a,d in ((0,0),(3,-1),(6,0)): T.bola((cx-2+a,cy-6+d),1.9,lambda u,v:'J' if v<-.2 else 'h' if u>-.3 else 'H')
    braco(T,(o[0]-4,o[1]+2),(BX-5,cy+6),'roa','oa',larg=(4.2,3.8,3.2),lado=1,l=(4,4))
    return T
def cogumelo(P):
    """Povo cogumelo: chapéu vermelho enorme, corpo de talo e pés de botão."""
    T=Tela(W,H); an=P.modo=='anda'; h=P.b; y=CH-13+h
    for n,x in ((1,3),(0,-3)): p=(BX+x+P.pes[n][0]*.5,CH+P.pes[n][1]*.8); T.bola((p[0],p[1]-1.6),2.6,lambda u,v:'M' if v>.3 or n else 'm',ry=1.9)
    pano(T,[(y,BX-5,BX+5),(y+5,BX-6,BX+6),(CH-2,BX-5,BX+6)],'TaLC'); 
    for x in range(-6,6): T.p(BX+x,CH-5,'i' if x<0 else 'H'); T.p(BX+x,CH-4,'I' if x<-1 else 'i')
    T.p(BX+1,CH-5,'Y')
    for ox in (0,4):
        if P.pisca: T.p(BX+ox,y+4,'m')
        else: T.p(BX+ox,y+3,'k'); T.p(BX+ox,y+4,'k')
    T.p(BX-1,y+5,'p'); T.p(BX+5,y+5,'p'); T.p(BX+2,y+5,'m')
    braco(T,(BX-5,y+5),(BX-8+1.2*P.balanco,y+8),'TaL','aL',larg=(2.2,2.2,2),l=(2.4,2.4)); braco(T,(BX+5,y+5),(BX+9,y+5-(2 if P.ar else 0)),'aLC','LC',larg=(2.2,2.2,2),l=(2.4,2.4))
    T.p(BX+10,y+2-(2 if P.ar else 0),'H'); T.p(BX+10,y+3-(2 if P.ar else 0),'H'); T.carimbo(['.y.','yAy','.y.'],BX+9,y-1-(2 if P.ar else 0))
    a=.5*P.ar; y+=P.h; T.bola((BX,y),13,lambda u,v:None if v>.12 else 'v' if u<-.72 or v>-.1 else 'e' if v<-.5 and -.2<u<.55 else 'R',ry=13-a)
    for x in range(-11,12): T.p(BX+x,y+1,'T' if abs(x)>7 else 'a')
    for x in range(-12,13): T.p(BX+x,y+2,'V') if abs(x)>10 else None
    for bx,by,r in ((-6,-6,2.3),(1,-10,2.6),(7,-5,2.4),(-1,-3,1.4),(-10,-2,1.4)): T.bola((BX+bx,y+by),r,lambda u,v:'W' if v<.2 else 'l',ry=r*.85)
    return T
def sapo(P):
    """Peixeiro do povo sapo: boca de orelha a orelha, olhos no alto da cabeça e uma vara com três peixes pendurados."""
    T=Tela(W,H); q=(BX,CH-7+.5*P.b); y=CH-23+P.b; hy=y+P.h; w=P.ar-1
    vy=CH-17+P.b; ox=[0,1,1,2,2,1,1,0,-1,-1,-1,0][P.i%12]
    for i,(x,c) in enumerate(((-16,'cgU'),(-12,'cgq'),(17,'oAY'))):
        yy=vy+2; x+=round((ox if i!=1 else -ox)*.6); T.p(BX+x,yy,'l'); T.carimbo(['.%s.'%c[0],c[1]+c[0]+c[1],c[1]+'W'+c[0],c[1]+c[1]+c[0],'.%s.'%c[1],c[2]+'.'+c[2]],BX+x-1+(1 if ox*(1 if i else -1)>1 else 0),yy+1)
    for n,x in ((1,3.4),(0,-3.4)): T.traco([(BX+x*.7,q[1]-1),(BX+x*1.7,q[1]+1),(BX+x,CH-2)],[5,5,3],lambda f,k:'I' if n else 'H' if k<0 else 'i'); T.carimbo(['hhhh.','JhJhJ'] if not n else ['iiii.','HiHiH'],round(BX+x)-2,CH-2)
    T.bola((BX,CH-13+P.b),8.6,lambda u,v:'H' if u>-.6 else 'i',ry=8); T.bola((BX+2,CH-12+P.b),6,lambda u,v:'j' if u>-.5 else 'L',ry=6.6)
    pano(T,[(CH-13+P.b,BX-8,BX+9),(CH-6+.5*P.b,BX-8,BX+9)],'XuUU',(.3,.7),barra='lW')
    for x in range(-8,9): T.p(BX+x,CH-13+P.b,'n')
    for i in range(-18,21): T.p(BX+i,vy,'m'); T.p(BX+i,vy+1,'M')      # vara nos ombros, por cima do peito
    T.bola((BX+1,hy),10,lambda u,v:'J' if v<-.45 and u>-.3 else 'h' if u>-.55 and v<.4 else 'H' if u>-.8 else 'i',ry=6)
    T.poli([(BX-6,hy+2),(BX+11,hy+2),(BX+8,hy+6),(BX-3,hy+6)],'j')
    for x in range(-7,12): T.p(BX+x,hy+2-(1 if x in(-7,-6,10,11) else 0),'I')
    for ox in (-4,6):
        T.bola((BX+ox,hy-5.4),3.2,lambda u,v:'J' if v<-.3 else 'h')
        if P.pisca: 
            for i in (-1,0,1): T.p(BX+ox+i,hy-5,'i')
        else: T.bola((BX+ox+.4,hy-5),2,lambda u,v:'y'); T.p(BX+ox,hy-6,'k'); T.p(BX+ox,hy-5,'k'); T.p(BX+ox+1,hy-6,'k'); T.p(BX+ox+1,hy-5,'k')
    braco(T,(BX-8,CH-17+P.b),(BX-11,vy+(P.i%12 in(3,4,5))),'iHh','hJ',larg=(3,2.8,2.4),l=(3.6,3.6),lado=1); braco(T,(BX+8,CH-17+P.b),(BX+13,vy+(P.i%12 in(0,1,2))),'iHh','hJ',larg=(3,2.8,2.4),l=(3.6,3.6),lado=1)
    return T
def golem(P):
    """Florista de pedra: blocos musgosos, braços até o chão e um jardim florido nas costas."""
    T=Tela(W,H); b=P.b; k=P.i%12; s=[0,1,1,1,2,2,2,1,1,1,0,0][k]*.6; g=[0,0,1,1,2,2,1,1,0,0,-1,-1][k]; bb=b+P.h; PD='nbcg'
    def pedra(cx,cy,rx,ry,k,seed=0):
        T.bola((cx,cy),rx,lambda u,v:PD[max(0,min(3,k+(1 if v<-.35 and u>-.6 else 0)-(1 if u<-.55 or v>.6 else 0)))],ry=ry)
    pedra(BX+9,CH-7+bb,3.6,6.2,1); pedra(BX+10,CH-2.4,3.8,2.6,1)
    pedra(BX+4,CH-4,3.8,4.2,1); pedra(BX-4,CH-4,4,4.2,2)
    # jardim: folhagem atrás dos ombros
    fl=[(-9,-26,'R','y'),(-4,-30,'F','y'),(2,-31,'A','m'),(-12,-21,'p','Y'),(7,-29,'q','W'),(-7,-22,'W','A')]
    for x,y_,r in ((-10,-22,4.4),(-5,-26,5),(2,-27,5),(7,-25,3.6)): T.bola((BX+x-g,CH+y_+bb),r,lambda u,v:'J' if v<-.4 and u>-.2 else 'h' if u>-.3 and v<.3 else 'H' if u>-.7 else 'i')
    for x,y_,c,m in fl:
        fx,fy=BX+x-g+(1 if (k+x)%4<2 else 0),CH+y_+bb+(1 if (k+x)%6<3 else 0)
        for i,j in ((0,-1),(-1,0),(1,0),(0,1)): T.p(fx+i,fy+j,c)
        T.p(fx,fy,m)
    pedra(BX,CH-14+b,9.6,8,2); pedra(BX-3,CH-17+bb,5,4,2); pedra(BX+5,CH-11+b*.5,4.4,4,2)
    for x,y_ in ((-6,-10),(-5,-10),(-4,-9),(3,-7),(4,-7),(6,-16),(-8,-15),(-7,-16),(1,-19)): T.p(BX+x,CH+y_+b,'H'); T.p(BX+x,CH+y_+1+b,'i')
    for d in ((-1,-15),(0,-14),(0,-13),(1,-12)): T.p(BX+d[0],CH+d[1]+b,'n')
    hy=CH-21+b+P.h; pedra(BX+4,hy,5.6,4.8,2)
    for i in range(0,9): T.p(BX+i,hy-2,'n')
    for ox in (2,6):
        if not P.pisca: T.p(BX+ox,hy,'Y'); T.p(BX+ox+1,hy,'y')
        else: T.p(BX+ox,hy,'n'); T.p(BX+ox+1,hy,'n')
    for i in (3,4,5): T.p(BX+i,hy+3,'n')
    T.p(BX+1,hy-4,'H'); T.p(BX+2,hy-5,'h'); T.p(BX+5,hy-5,'H'); T.p(BX,hy-4,'i')
    pedra(BX-10-s*.5,CH-14+bb,4.4,4.2,2); pedra(BX-11-s,CH-8+b*.6,3.6,4.6,2); pedra(BX-11.4-s*1.6,CH-3,4.2,3.2,2)
    # flor oferecida
    mx=BX+13; 
    for y in range(-14,-5): T.p(mx+(g if y<-10 else g//2 if y<-8 else 0),CH+y+bb,'H')
    T.p(mx+1,CH-9+bb,'h'); 
    for i,j in ((0,-1),(-1,0),(1,0),(0,1),(-1,-1),(1,-1),(-1,1),(1,1)): T.p(mx+g+i,CH-15+j+bb,'e' if i*j==0 else 'R')
    T.p(mx+g,CH-15+bb,'y'); pedra(BX+11,CH-6+bb,2.8,2.6,2)
    return T
GENTE=dict(sapo=sapo,golem=golem,guarda=guarda,samurai=samurai,bardo=bardo,feirante=feirante,mercador=mercador,taverneiro=taverneiro,crianca=crianca,varredor=varredor,marujo=marujo,alien=alien,robo=robo,tratadora=tratadora,lagarto=lagarto,cogumelo=cogumelo)
