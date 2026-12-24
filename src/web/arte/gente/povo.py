"""Moradores refeitos depois que o dono reprovou o traço dos primeiros (24/12/2026)."""
from vulto import *
ERGUE=[3,2,2,3,3,2,2,3]      # andando, cajado, galho e poste vão 2 a 3 px acima do chão, no passo do corpo, como o cajado da Clériga; parado, apoiam
def quadril(P,alt=15): b=P.b; return (BX,CH-alt+b),b
# --- alien ------------------------------------------------------------------------------------------------------------
def alien(P):
    """Mercador de outro mundo: crânio comprido com sulcos, tentáculos na nuca, ombreira de metal, capa e um cubo que flutua sobre a mão."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; fl=round(1.5*onda(P.t*2+.1)); y=CH-24+b; pe=passo2(P,(5,9))
    solto(T,['...dDDf....','..dDDff....','..dDDff....','..dDDff....','.ddDDff....','.dDDDff....','.dDDff.....','ddDDff.....','dDDfff.....','dDDff......','dDDff......','dDDf.......','ddDff......','.dDD.......','.d.dD......'],BX-12,y+3,P,3.2)
    m=(BX+13,y+9+(fl<0)); braco2(T,(BX+5+v,y+5),(m[0]-1,m[1]),'dDff',larg=(4.4,3.8,3)); mapa(T,['.lgc','bcgl'],m[0]-3,m[1]-2); mapa(T,['q...qz','hqhhqz','.iHHh.'],m[0],m[1]-1)
    perna2(T,P,(qx+3,qy+1),(8,0),'Nnbc','nbcg',0); perna2(T,P,(qx-3,qy+1),(-5,0),'nbbc','nbcg',1)
    mapa(T,['..clllWWlg..','.bcglWWWlgc.','.bcgllQzlgcb','.bcglluqlgcb','.nbcgglggcbn','..nbcccccbn.','..DffFFffDd.','..dDffFfDDd.','.mTTYYYYTTm.'],BX-6,y+3,P,v)
    mapa(T,['...bcAYYAocb....','..dDDfFFffDDd...','..dDDfFFfDDfFd..','.dDDffFFfDDfFfd.','.dDDfFFfDDdDfFd.','.dDDfFFfDDd.fFfd','dDDfFFfDDd..dfFd','YoYYoYYoYo..oYYo'],BX-7+(a>1),y+11)
    s=P.balanco; mapa(T,['.DfFf..','.DffF..','.nnbb..','ncgl...','bcgWl..','bcggl..','nbcgl..','.nbbc..','iHhhJ..','iHHhh..','.iHH...'],BX-11+(1 if s>.2 and P.modo!='anda' else 0),y+7)
    mapa(T,['..glllg.','.cgllllg','bcgggggg','nnnnnnnn','bccgggcb','.nbbccb.'],BX-10+v,y+2)
    hx,hy=BX-7+v,y-11+P.h
    mapa(T,['..fFFFFFFf..','.DfFFpFFFFf.','dDffFFFFffD.','.dDDffffDDd.'],BX-5+v,y); nuca(T,hx+5,hy+11,'IiH',2,5)
    # antenas curtas, para trás, como chifre
    for (ax,ay),c1,c2,e in (((hx+11,hy+1),'i','I',0),((hx+4,hy+2),'h','H',1)):
        w=(a>1)*(1 if e else .6); T.traco([(ax,ay),(ax-2,ay-3),(ax-6,ay-5+w)],[2.4,1.8,1.2],lambda f,k:c1 if k>-.2 else c2); T.p(round(ax-7),round(ay-6+w),'Q'); T.p(round(ax-6),round(ay-6+w),'z')
    mapa(T,['....hhhhJJJ...',
            '..Hhhhhhhhhhh.',
            '.HHhhhhhhhhhhh',
            '.HHHhhhHHhhhhh',
            'iHHHhhhhhhhhhh',
            'iHHHHhhhhhhhhh',
            'iiHHHHHiiihhii',
            '.iiHHHHhhhhhhh',
            '..iiHHHHhhhhhh',
            '...iiHHHhhhhh.',
            '....iiHHHiih..',
            '.....iiHHHh...'],hx,hy)
    olho_so(T,hx+8,hy+7,P)
    c=(BX+17,y+fl); mapa(T,['....z....','..zzqzz..','zzqzzzqzz','UqzzWzzqu','UUuqzqXuu','UQUuUuXqu','UUUuUuXuu','.uUUUuuX.','...uUX...'],c[0]-4,c[1]-5)
    for i in (-2,0,2): T.p(c[0]+i,c[1]+6+(P.i//3+i//2)%2,'q')
    return assenta(T,hy+12,'kWYQqz')
def olho_so(T,x,y,P):
    """olho do alien: fenda acesa, sem branco"""
    if P.pisca:
        for i in (0,1,2,5): T.p(x+i,y,'i')
        return
    for i in (0,1,2,3,5): T.p(x+i,y-1,'I' if i!=3 else 'i')      # órbita funda: separa o ciano do verde
    for i,c in ((-1,'i'),(0,'P'),(1,'q'),(2,'z'),(3,'P'),(5,'q')): T.p(x+i,y,c)
    for i in (1,2): T.p(x+i,y+2,'i')
    for i,c in ((1,'u'),(2,'Q'),(5,'Q')): T.p(x+i,y+1,c)
# --- cogumelo ---------------------------------------------------------------------------------------------------------
def cogumelo(P):
    """Povo cogumelo: chapéu torto com lamelas e verrugas, corpo de talo com véu rasgado, braços e pernas de raiz e um galho de apoio."""
    T=Tela(W,H); v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; b=P.b; y=CH-21+b; pe=[(p[0]*1.0,p[1]) for p in P.pes] if an else [(-5,0),(5,0)]
    gx=BX+13; lev=ERGUE[P.k] if an else 0; T.traco([(gx-1,CH-27-lev),(gx+1,CH-14-lev),(gx,CH-.5-lev)],[2,2.4,2],lambda f,k:'B' if k<-.2 else 'T' if int(f*9)%4==1 else 'm'); mapa(T,['..jJ.','.JhH.','.hHi.','..i..'],gx-1,CH-31-lev); mapa(T,['hJ.','iHh'],gx-4,CH-25-lev)
    for n in (1,0):
        x,yy=BX+pe[n][0],CH+pe[n][1]; r='MMmT' if n else 'MmTt'; q=(BX+(2 if n else -2),y+14); j=junta(q,(x,yy-1),4.4,4.2,1 if an or n else -1); S=Tela(W,H); S.traco([q,j,(x,yy-1.6)],[4.4,3.2,2.8],tom4(r)); mapa(S,['.%s%s%s.'%(r[1],r[2],r[3]),r[1]+r[2]+r[2]+r[1]+r[2],r[0]+'.'+r[1]+'.'+r[0]],x-3+(1 if n or an else 0),yy-3); sobre(T,S,'B')
    braco2(T,(BX+4,y+8),(gx-1,y+8),'BmTt',larg=(3,2.4,2.4),l=(4.8,4.8)); mapa(T,['mTt','MmT','.Mm'],gx-1,y+7)
    mapa(T,['.mTtLLLt.','.mTtLCLt.','mTttLCLLt','mTttLLLLt','mTTttLLtT','mTTtttttT','MmTTtttT.','MmTmTtTmT','MmTTTttTm','.MmTTTmT.','.MMmTTmM.','..MMmmM..'],BX-4,y+3)
    mapa(T,['..tLLLLLLt...','.TtLCLLCLLt..','TtLt.TtLt.tLt','.t...t..T..t.'],BX-6,y+7)      # véu rasgado
    mm=(BX-9+2.4*s*an,y+14); braco2(T,(BX-4,y+9),mm,'MmTt',larg=(3.2,2.6,2.4),l=(4,4)); mapa(T,['mTt','.mT','m.T'],mm[0]-1,mm[1])
    T.p(BX+2,y+7,'m'); T.p(BX+3,y+7,'m')
    # chapéu: 25 de largura, mais alto atrás, lamelas por baixo
    hx,hy=BX-13+v,y-9+P.h
    mapa(T,['.......vRRRRv............',
            '.....vRReeeeRRRv.........',
            '....vRRe77eeeRRRRv.......',
            '...VvRReeWWWeeRRRRRv.....',
            '..VvRCWReelWWeeRRRRRRv...',
            '.VvvRlCRRReleeeRRCWRRRv..',
            'VVvRRRRRRRRRRRRRRWWCRRRv.',
            'VvRRCRRRRvRRRRCWRRlCRRRRv',
            'VvvRRRRRRRRRvRlCRRRRRRvvv',
            'VVvvvRRRvvRRRRRRRvvvRvvVV',
            '.VBMVvvVVvvvvVVvvvVVMMBV.',
            '..BmTMmTMtTMtLMtTMmTMmB..',
            '....BMmBMTMmTMmTMBMB.....'],hx,hy)
    for i in range(-3,6): T.p(BX+i,y+4,'T' if i<4 else 'm'); T.p(BX+i,y+3,'m' if i<4 else 'M')
    olhos(T,BX,y+5,P,'V','A','T','B')
    return assenta(T,hy+13,'kWA')
# --- sapo -------------------------------------------------------------------------------------------------------------
def sapo(P):
    """Peixeiro do povo sapo: de lado, agachado nas coxas, papo claro, pele com verrugas e a vara de peixes apoiada no ombro."""
    T=Tela(W,H); b=P.b; v=verga(P); a=P.ar; y=CH-17+b; bal=round(2*onda(P.onda,.05))
    vy=y-1
    # peixes de trás
    def peixe(x,yy,c,d=0): T.p(x,yy,'l'); T.p(x,yy+1,'g'); mapa(T,['.%s.'%c[1],c[0]+c[1]+c[2],c[0]+c[2]+'W',c[0]+c[1]+c[2],c[0]+c[1]+c[2],'.%s.'%c[1],c[0]+'.'+c[1]],x-1+d,yy+2)
    peixe(BX-19+bal//2,vy-2,'cgl'); peixe(BX-15,vy-2,'XUq',bal//2)
    mapa(T,['.iHHhhHi.....','iHHhhhJhHi...','iHHhhhhhhHi..','iHHHhhhhhHi..','.iiHHhhhHi...','...IiHhHi....','...IiHHi.....','..IiHhHi.....','..iHhhhHhHhH.','..iHiJHiJhiJj'],BX,CH-10)
    mapa(T,['....iHHhhHi....','..iHHhhhjjjh...','.iHHhhhjjLLjh..','.iHhhHhjLLLjj..','iHHhhhHhjLLLj..','iHhHhhhhjjLjj..','iHHhhhHhhjjjh..','iIHhhhhhhjjhi..','.iHHhhhhhhhi...','.IiHHhhHHHi....'],BX-9,y+3)
    mapa(T,['....oYYooYo...','...XUUuUuXu...','XuUUuUUXuuX...','.XuuXuUUuXX...'],BX-8,y+10)
    # coxa dobrada e pé comprido de perto
    mapa(T,['...iHHhhi.....','..iHhhJhhi....','.iHhJJhhhhi...','.iHhhJhhhHi...','iHHhhhhhHi....','iHhhHhhHi.....','.iHHHHHi......','..iiHHhi......','...iHHhhhi....','IiHhHhhJhHhi..','I.iI.iH.iHh...'],BX-11,CH-11)
    # vara no ombro, com os peixes da frente
    for i in range(-21,17): T.p(BX+i,vy-(i+21)//9,'T'); T.p(BX+i,vy+1-(i+21)//9,'M')
    m=(BX+12,vy-2); braco2(T,(BX+4,y+6),m,'IiHh',larg=(3.8,3.2,2.8),l=(5.6,5.6)); mapa(T,['h.h.','HhhH','.HH.'],m[0]-2,m[1]-2); peixe(BX+15,vy-3,'oAY',-(bal//2))
    mm=(BX-3,y+12); braco2(T,(BX-6,y+6),mm,'iHhJ',larg=(4.4,3.8,3),l=(4.4,4.4)); mapa(T,['HhhH.','.hJhh','h.h..'],mm[0]-1,mm[1]-1)
    hx,hy=BX-10+v,y-10+P.h
    mapa(T,['..........iHHhi......',
            '....iHHi.iHhhJhi.....',
            '...iHhhHiHhJJJhH.....',
            '..iHHhhhHhhyYYyhHi...',
            '.iHHhhhhhhhYkkYhhhHi.',
            '.iHhhHhhhhhhyyhhhhhhi',
            'iHHhhhhHhhhhhhhhJhhih',
            'iHhhhhhhhhhhhhhhhhhhh',
            'iHhHhhhIIIIhhhhhhhhII',
            'iHHhhhjjjjjIIIIIIIIj.',
            '.iHHhhjLLLLLLLLLLLj..',
            '..iiHHhjjLLLLLLLjj...',
            '....iiiHhhjjjjhh.....'],hx,hy)
    if P.pisca: mapa(T,['HHHH','iiii','hhhh'],hx+11,hy+3)
    for d in ((4,6),(8,2),(3,9),(16,6)): T.p(hx+d[0],hy+d[1],'i')
    return assenta(T,hy+13,'WAYlh')
POVO=dict(alien=alien,cogumelo=cogumelo,sapo=sapo)
