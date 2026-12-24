"""Os moradores da cidade, um por função: cada um com a sua silhueta. Quem chama é exporta.py. Os refeitos em 24/12/2026 estão em povo.py."""
from corpo import *
from povo import POVO,mapa; from vulto import sobre
CINZA='nbcg'; ACO='bcgl'
def base(P,alt=10,abre=0):
    """quadril e ombro na pose"""
    b=P.b; return (BX,CH-alt+(b+1)//2),(BX,CH-alt-10+b),b
def lagarto(P):
    """Carregador do povo lagarto: rabo comprido, tanga de couro e um caixote no ombro."""
    T=Tela(W,H); q,o,b=base(P); o=(o[0]+1,o[1]); s=1.6*onda(P.onda,.2)
    T.traco([(q[0]-2,q[1]),(BX-9,q[1]+4),(BX-15,q[1]+4-s),(BX-19,q[1]-1-2*s)],[6,4.4,3,1.2],lambda f,k:'a' if k<-.35 else 'o' if k<.4 else 's')
    braco(T,(o[0]+4,o[1]+2),(BX+8-1.6*P.balanco,q[1]-1),'soa','oa',larg=(4,3.6,3))
    an=P.modo=='anda'
    for n,x in ((1,2),(0,-2)):      # as mesmas pernas parado e andando: coxa presa ao quadril, unha clara na ponta
        p=(BX+(0 if an else x*.7)+P.pes[n][0],CH+P.pes[n][1]); r='srr' if n else 'roa'; k0=(q[0]+x*(.6 if an else 1),q[1]); j=junta(k0,(p[0]-1,p[1]-3),5+.5*an,5+.5*an,1); S=Tela(W,H)
        S.traco([k0,j,(p[0]-1,p[1]-2)],[5,4.4,2.8],lambda f,k:r[0] if k>.3 else r[2] if k<-.5 else r[1]); S.carimbo(['.%s%s..'%(r[1],r[1]),r[0]+r[1]*3+'W'],round(p[0])-3,round(p[1])-2); sobre(T,S,'v')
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
    mapa(T,['..BTttttttTTB.','.BTtLLLtttTTmB','BTTTTTTTTTmMmB','BtTTTTTTTTBmMB','BtBBBBBBBBBmMB','BTtTTtTTTmBMmB','BTTtTTTtTmBmMB','BmmmmmmmmmBmMB','BTtTTTtTTmBMmB','BTTTtTTTTmBmMB','BtBBBBBBBBBMB.','BTTTTTTTTmBB..','.BBBBBBBBBB...'],cx-6,cy-6)
    for a,d in ((0,0),(3,-1),(6,0)): T.bola((cx-1+a,cy-7+d),2.2,lambda u,v:'J' if v<-.2 else 'h' if u>-.3 else 'H')
    braco(T,(o[0]-4,o[1]+2),(BX-5,cy+6),'roa','oa',larg=(4.2,3.8,3.2),lado=1,l=(4,4))
    from vulto import assenta
    return assenta(T,o[1]+3)
def rocha(T,cx,cy,rx,ry,claro=0,racha=0,semente=0):
    """pedra com volume: cinco tons em planos, luz de cima e da esquerda, vão escuro onde encosta nas outras e rachadura com fio claro"""
    PD='Nnbcgl'; S={}
    for y in range(math.floor(cy-ry-1),math.ceil(cy+ry)+2):
        for x in range(math.floor(cx-rx-1),math.ceil(cx+rx)+2):
            u,w=(x+.5-cx)/rx,(y+.5-cy)/ry; r=abs(u)**2.5+abs(w)**2.5
            if r>1: continue
            d=-.50*u-.80*w+.55*math.sqrt(max(0,1-min(1,r))); k=5 if d>1.02 else 4 if d>.62 else 3 if d>.18 else 2
            S[x,y]=PD[max(0,min(5,k+claro))] if r<.80 or (u<.1 and w<.1) else PD[1] if r<.93 else PD[0]
    for q in range(racha):
        x,y=round(cx+rx*(-.35+.55*q)),round(cy-ry*.55); g=1 if (semente+q)%2 else -1
        for i in range(max(3,round(ry*.9))):
            if (x,y) in S:
                S[x,y]='n'
                if i%2 and (x+1,y) in S: S[x+1,y]='g'
            y+=1; x+=g if (i+semente)%2 else 0
    T.d.update(S)
def golem(P):
    """Florista de pedra: ombros largos, braços pesados com vão até o tronco, testa torta e um jardim florido nas costas."""
    T=Tela(W,H); b=P.b; k=P.k; s=[0,0,1,1,1,2,2,2,2,1,1,1,0,0][k]*.5; g=[0,0,0,0,1,1,1,1,1,1,0,0,0,0][k]; bb=b+P.h
    # braço de longe, com a flor
    mx=BX+20
    rocha(T,BX+11,CH-27+bb,5.6,5.4,-1,1,3); rocha(T,BX+15,CH-20.5+bb,4,4.6,-1); rocha(T,BX+17,CH-14+bb,4.6,4.6,0,1,2)
    for y in range(-24,-8): T.p(mx+(g if y<-20 else 0),CH+y+bb,'H' if y%5 else 'h')
    mapa(T,['..hh','.hH.','iH..'],mx+1,CH-19+bb); mapa(T,['hh..','.Hh.'],mx-3,CH-16+bb)
    mapa(T,['..eee..','.eRReee','eRvvRRe','eRvYvRe','.RRvRR.','..RRR..'],mx-3+g,CH-29+bb)
    # pernas: vão entre elas
    rocha(T,BX+7,CH-10+b*.5,4.8,5,-1); rocha(T,BX+8,CH-4,5.6,4,0,1,1); rocha(T,BX-7,CH-10.5+b*.5,5.2,5.2,0,1); rocha(T,BX-7.6,CH-4,6.2,4.2,0,1,2)
    for x in (BX+5,BX+8,BX+11,BX-12,BX-9,BX-6): T.p(x,CH-2,'n'); T.p(x,CH-1,'n')
    # tronco
    rocha(T,BX,CH-15+b,8,5,-1); rocha(T,BX+1,CH-19+b,8.4,5.2,0,1,5); rocha(T,BX+6,CH-26+bb,7,6.4,0,1,1); rocha(T,BX-4,CH-26+bb,8.2,7,0,2,2)
    mapa(T,['h.....h.....h','HhH.hHHhH.hHh','iHiHiHiHiHiHi','.i.i..i..i.i.'],BX-6,CH-16+b)     # cinto de cipó
    # jardim: folhas em ponta, em três camadas, e flores de tamanhos diferentes
    for x,y_,r in ((-17,-33,3.6),(-11,-37,4.8),(-3,-39,5),(3,-36,3.6)):
        T.bola((BX+x-g,CH+y_+bb),r,lambda u,v:'h' if v<-.3 and u>-.4 else 'H' if v<.35 else 'i')
        for q in range(9):
            an=-2.9+q*.36; L=r+2.2+(q*7%3)*.7; ex,ey=BX+x-g+math.cos(an)*L,CH+y_+bb+math.sin(an)*L
            T.traco([(BX+x-g+math.cos(an)*r*.5,CH+y_+bb+math.sin(an)*r*.5),(ex,ey)],[2,1],lambda f,v:'J' if f>.55 and q%3 else 'h' if q%2 else 'H')
    for x,y_,f in ((-18,-35,['.F.','FYF','.F.']),(-10,-41,['.ee.','eRRe','eYRe','.ee.']),(-4,-44,['.A.','AmA','.A.']),(-13,-34,['WlW','lYl','WlW']),(-6,-37,['.f.','fpf','.f.'])): mapa(T,f,BX+x-1-g,CH+y_+bb)
    # cabeça afundada entre os ombros: nuca, testa torta que faz sombra, queixo largo
    hy=CH-33+b+P.h; rocha(T,BX+6,hy,6.4,5.4,0); rocha(T,BX+8,hy+4.4,5,3,0)
    mapa(T,['.gll.....','cggglll..','nccggggll','Nnnnccggl','.NNNnnnnn'],BX+2,hy-4)
    for i,c in ((4,'o'),(5,'Y'),(9,'o'),(10,'Y')): T.p(BX+i,hy+1,c if not P.pisca else 'n')
    for i in range(5,12): T.p(BX+i,hy+4,'n')
    mapa(T,['hH.','Hh.','.i.'],BX+1,hy-5)
    # braço de perto: ombro, braço, antebraço e punho
    rocha(T,BX-14,CH-29+bb,7,6.2,0,2,1); rocha(T,BX-17-s*.4,CH-21+bb,4.8,5,-1); rocha(T,BX-18-s*.8,CH-14.4+b*.7,5.4,5.2,0,1,3); rocha(T,BX-17.6-s,CH-7.4+b*.4,5.8,4.8,0)
    for i in (0,3,6):
        for j in (0,1): T.p(round(BX-21-s)+i,round(CH-6+b*.4)+j,'n')
    mapa(T,['.hJ.hh','hHhhHh','.iHiH.','..i.i.'],BX-20,CH-36+bb)
    rocha(T,BX+18.6,CH-9+bb,3.8,3.4,0)
    for j in (0,2): mapa(T,['Ncgg'],BX+18,CH-11+bb+j)
    for q in [q for q in T.d if q[1]>=CH]: del T.d[q]
    return T
GENTE=dict(golem=golem,lagarto=lagarto,**POVO)
