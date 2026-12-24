"""Moradores refeitos depois que o dono reprovou o traço dos primeiros (24/12/2026)."""
from vulto import *
def quadril(P,alt=15): b=P.b; return (BX,CH-alt+b),b
# --- alien ------------------------------------------------------------------------------------------------------------
def alien(P):
    """Mercador de outro mundo: crânio comprido com sulcos, tentáculos na nuca, ombreira de metal, capa e um cubo que flutua sobre a mão."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; fl=round(1.5*onda(P.t*2+.1)); y=CH-24+b; pe=passo2(P,(5,9))
    mapa(T,[['...dDDf....','..dDDff....','..dDDff....','..dDDff....','.ddDDff....','.dDDDff....','.dDDff.....','ddDDff.....','dDDfff.....','dDDff......','dDDff......','dDDf.......','ddDff......','.dDD.......','.d.dD......'],
            ['...dDDf....','..dDDff....','..dDDff....','..dDDff....','.ddDDff....','.dDDDff....','ddDDff.....','ddDDff.....','dDDff......','dDDff......','DDDf.......','dDDf.......','.dDff......','.d.dD......','...d.......'],
            ['...dDDf....','..dDDff....','..dDDff....','.ddDDff....','.dDDDff....','ddDDDff....','ddDDff.....','dDDDff.....','dDDff......','dDDff......','DDff.......','dDDf.......','dDff.......','.dD........','.d.........']][a],BX-12,y+3)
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
# --- bardo ------------------------------------------------------------------------------------------------------------
def bardo(P):
    """Toca alaúde na beira da fonte: boina com pena, capa curta e o corpo virado para o instrumento."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; y=CH-24+b; pe=passo2(P,(3,8)); k=round(1.6*onda(P.t*4)); bate=onda(P.t*4+.1)>.25
    mapa(T,[['...dDDf...','..dDDff...','..dDDff...','.dDDDff...','.dDDff....','dDDDff....','dDDff.....','dDDff.....','oYoYo.....'],['...dDDf...','..dDDff...','.ddDDff...','.dDDDff...','dDDDff....','dDDff.....','dDDff.....','DDff......','YoYo......'],['...dDDf...','..dDDff...','.dDDDff...','dDDDff....','dDDDff....','DDDff.....','DDff......','DDff......','oYoY......']][a],BX-12,y+3)
    lx,ly=BX+4+v,y+10
    perna2(T,P,(qx+3,qy+1),pe[1],'xXuu','BMmm',0,mapa_bota=BOTA_P if bate else None); S=Tela(W,H); perna2(S,P,(qx-3,qy+1),pe[0],'XuuU','BMmT',1); sobre(T,S,'x')
    mapa(T,['..iHhhhHHi...','.iHhJJhhHHi..','iHhhJhhHhHHi.','iHhhhhHHhhHi.','iIHhhhHhhHHi.','.IiHhHhhHHi..','.IiHHhhHHiI..','.MmmTYYTmMM..'],BX-6,y+3,P,v)
    mapa(T,['.IiHhhHHhHi..','IiHhhHhhHhHi.','iAYYAAYYAAYAi'],BX-6,y+11)
    # alaúde: caixa com beirada escura, boca, cordas e a pá do braço dobrada para trás
    mb=(lx+9,ly-6); braco2(T,(BX+5+v,y+5),mb,'IiHh',larg=(4.4,4,3))
    T.traco([(lx+2,ly-1),(lx+13,ly-9)],[3.4,3],lambda f,d:'B' if d<-.3 else 'm' if d<.35 else 'T'); T.traco([(lx+12,ly-8),(lx+10,ly-13)],[3.2,3],lambda f,d:'B' if d<0 else 'm')
    for i,(q,w) in enumerate(((13,-10),(12,-13),(8,-12))): T.p(lx+q,ly+w,'Y')
    T.bola((lx-1,ly+1.4),6.2,lambda u,w:'B' if u*u+w*w>.76 else 'T' if u<-.5 or w>.5 else 'Y' if w<-.2 and u>-.35 else 'a',ry=5.6)
    T.bola((lx+2.5,ly+.4),1.9,'B'); mapa(T,['M','M','M'],lx-5,ly)
    for i in range(-4,11): T.p(lx+i,round(ly+1-(i+4)*.62),'C' if i%2 else 'L')
    mao(T,mb,'mTtL')
    S=Tela(W,H); braco2(S,(BX-5+v,y+6),(lx-4,ly-1+k*.8),'iHhJ',larg=(5,4.4,3.6),l=(5.4,5)); mapa(S,['.LL.','LLLL','tLLt','.tt.'],lx-3,ly-2+k); sobre(T,S,'B')
    mapa(T,['.iHhhH.','iHhJhhH','iHhhhHi','.iHHHi.'],BX-9+v,y+3)
    hx,hy=BX-5+v,y-7+P.h; nuca(T,hx+4,hy+9,'mTt',4)
    mapa(T,['..srGGtLLLLL.','.srGGGtLLLLLL','.srGrGtLLLLLL','.srrGrTtLLLLL','.ssrGTtLLLLLt','..srrTTtLLLL.','...srrTttLLt.','....ssTTttt..'],hx,hy+2)
    olhos(T,hx+6,hy+4,P,'I','h','t','s'); 
    if P.i%12<6: T.p(hx+9,hy+8,'M'); T.p(hx+10,hy+8,'M')
    else: T.p(hx+9,hy+8,'T')
    mapa(T,['....ffFFFf....','..DffFFpFFFf..','.DDffFFFFFFFf.','.dDDffffffffff','..YoYYYoYYYoY.'],hx-1,hy-3)
    s=a; T.traco([(hx+2,hy-2),(hx-2,hy-6),(hx-8-s,hy-6+(s>1)),(hx-11-s,hy-3)],[1.2,2.4,2.2,1],lambda f,d:'g' if d>.2 else 'W')
    return assenta(T,hy+11,'kWYLC')
# --- samurai ----------------------------------------------------------------------------------------------------------
def samurai(P):
    """Andarilho de chapéu de palha: base aberta, calça larga, quimono, a mão na bainha e a outra no cabo da espada."""
    T=Tela(W,H); (qx,qy),b=quadril(P,14); v=verga(P); a=P.ar; y=CH-23+b; pe=passo2(P,(8,8)); an=P.modo=='anda'; s=P.balanco if an else 0
    T.traco([(BX+7,qy-4),(BX-5,qy),(BX-16,qy+4+(a>1)-s)],[2.8,2.8,2.4],lambda f,k:'P' if k<-.1 else 'n' if f<.92 else 'Y')
    for n in (1,0):
        x=BX+pe[n][0]*(1.65 if an else 1); yy=CH+pe[n][1]
        if an:
            r='KBMm' if n else 'BMmT'; q=(qx+(2 if n else -2),qy+1); j=junta(q,(x,yy-4),6,5.8,1)
            S=Tela(W,H); S.traco([q,j,(x-.6,yy-4)],[6.4,7,6],lambda f,k:r[0] if k<-.55 else r[1] if k<-.1 else r[3] if .3<k<.7 and f<.7 else r[2])
            mapa(S,['.tLt.','TtLtt','BMMMB'],x-3,yy-3); sobre(T,S,'K')
    if not an:
        mapa(T,['......MmmTmMBmmMB......','.....MmmTTmMBMmmMB.....','....MmmTTmmMBMmTmMB....','...MmmTTmmMBBBMmTmMB...','...MmTTmmMB..BMmmTmMB..','..MmmTmmMMB..BBMmTmmB..','..MmTTmmMB....BMmmTmMB.','.MmmTmmMMB....BBMmTmmB.','.MmTmmmMMB.....BMmmmmMB','.MMmmmMMBB.....BBMMmmMB','..BBMMBBB.......BBBMMB.'],BX-11,qy-1)
        for q in [q for q in T.d if q[1]>=CH-3]: del T.d[q]        # a barra para antes do chão; o pé fica fixo, por cima da calça
        for n in (1,0): mapa(T,['..tLt.','.TtLt.','TtLtT.','BMMMB.'] if not n else ['.TtT..','.TtTT.','.TTttT','.BMMMB'],BX+pe[n][0]-3,CH-4)
    braco2(T,(BX+5+v,y+5),(BX+9,qy-5),'NnbX',larg=(5,5.4,5),l=(4.6,4.4))
    mapa(T,['..ncccbTLLnb..','.nbccbNtLCtnb.','.nbcbbNTLLtnb.','.nbccbNtLTnbbn','.nnbbcbNttnbbn','..nbbbbNTnbbn.','..NnbbbbNnbn..','..VvRRRRRvV...','..vRReeRRRv...'],BX-7,y+2,P,v)
    mapa(T,['..nbbcbNbbbn..','.nbbcbN.Nbbbn.','.nnbbN...Nbbn.'],BX-7,y+11); mapa(T,['Rv','vR','.v','.R'][:3+(a>0)],BX+2+(a>1),y+11)
    T.traco([(BX+8,qy-4),(BX+16,qy-8)],[2.6,2.6],lambda f,k:'l' if int(f*8)%2 else 'n'); mapa(T,['.oY','YYo','Yo.','o..'],BX+7,qy-7); mao(T,(BX+12,qy-6),'mTtL')
    braco2(T,(BX-6+v,y+5),(BX-5+2.4*s,y+11),'NnbC',larg=(5.4,6,6.6),l=(3.6,3.4)) if 0 else T.traco([(BX-6+v,y+4),(BX-8+v+s,y+8),(BX-6+2.4*s,y+11)],[5.4,6.4,7],lambda f,k:'N' if k<-.6 or f>.93 else 'n' if k<-.1 else 'c' if .1<k<.6 and f<.7 else 'b')
    mao(T,(BX-3+3*s,y+13),'mTtL')
    hx,hy=BX-4+v,y-6+P.h; nuca(T,hx+3,hy+7,'mTt',3)
    mapa(T,['kkMmmmmmm..','kkMMMMmMMM.','.kMTtLLLLt.','.kmTttLLLT.','..mTttLtT..','..kMMkkMM..','...kMMMk...'],hx,hy+2); T.p(hx+7,hy+6,'V'); T.p(hx+8,hy+6,'V'); mapa(T,['kk.','.kk','.k.'],hx-2,hy+3)
    for i,c in ((4,'W'),(5,'k'),(8,'k')): T.p(hx+i,hy+4,c if not P.pisca else 'M')
    # chapéu: cone de palha com as costelas, aba larga e a sombra embaixo
    for q in range(8):
        r=1.6+q*1.5; r0,r1=-r-.4,r+.2
        for i in range(math.floor(r0),math.ceil(r1)+1):
            u=(i-r0)/max(1,r1-r0); T.p(hx+4+i,hy-6+q,'m' if u<.1 else 'T' if u<.26 or (q>1 and int(u*13)%4==0) else 'Y' if .3<u<.5 and q<6 else 'a' if u<.8 else 'o')
    for i in range(-13,14): T.p(hx+4+i,hy+2,'T' if i<-6 else 'a' if i<8 else 'o')
    for i in range(-12,13): T.p(hx+4+i,hy+3 if abs(i)>5 else hy+3,'M' if abs(i)>5 else T.d.get((hx+4+i,hy+3),'M'))
    return assenta(T,hy+8,'kWYl')
# --- marujo -----------------------------------------------------------------------------------------------------------
def marujo(P):
    """Marujo de três pontas: casaco aberto ao vento, uma mão no cinto, a outra com a luneta, e o papagaio no ombro."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; y=CH-24+b; pe=passo2(P,(7,7),1.6); an=P.modo=='anda'; s=P.balanco
    mapa(T,[['..PNnn...','..PNnX...','.PNnnX...','.PNnXX...','PNnnX....','PNnXX....','oYoYo....'],['..PNnn...','.PNnnX...','.PNnnX...','PNnnXX...','PNnnX....','PNnX.....','YoYo.....'],['..PNnn...','.PNnnX...','PNnnXX...','PNnnX....','NnnXX....','NnnX.....','oYoY.....']][a],BX-12,y+11)
    m=(BX+12-(2*s if an else 0),y+10-(a>1)); braco2(T,(BX+5+v,y+5),m,'PNnX',larg=(5,4.6,4)); mapa(T,['oYo'],m[0]-1,m[1]-1)
    T.traco([(m[0],m[1]+1),(m[0]+9,m[1]-4)],[2.6,3.4],lambda f,k:'B' if k<-.2 else 'Y' if .3<f<.42 or f>.9 else 'm' if k<.4 else 'T'); mao(T,(m[0]+1,m[1]),'MmTt')
    perna2(T,P,(qx+3,qy+1),pe[1],'Bbcg','BMmT',0,larg=(5.4,4.8,3.8),mapa_bota=['.13332.','..232..','..232..','..232..','..121..']); S=Tela(W,H); perna2(S,P,(qx-3,qy+1),pe[0],'bcgl','KBMm',1,cano=2); sobre(T,S,'K')
    mapa(T,['.XuTTllTX....','XuUUllllgu...','XuUuRRRRvXu..','XuUullllgXuu.','XXuuRRRRvXuu.','.XuullllgXuu.','.XuuRRRRvXuX.','.NXuBMYYMXXN.'],BX-6,y+3,P,v)
    mapa(T,['.XuUcgcbbXuu..','XuUUbgcb.XXuu.','XuUu.....NXuu.','XuUu......XuU.','XXuu......NXuu','oYoYo.....oYoY'],BX-6,y+11)
    if an: mm=(BX-6+3.4*s,y+14)
    else: mm=(BX-4,y+12)
    braco2(T,(BX-6+v,y+6),mm,'XuUU',larg=(5.4,4.8,4),l=(5.4,5)); mapa(T,['YoY'],mm[0]-2,mm[1]-1); mao(T,(mm[0],mm[1]+1),'MmTt')
    mapa(T,['.YoYoY.','XuUUUuX','.XuuuX.'],BX-9+v,y+3)
    hx,hy=BX-4+v,y-7+P.h; nuca(T,hx+2,hy+9,'BMm',3)
    mapa(T,['.BMTtttLLt.','.BMTtttLLt.','BBMTttttLL.','BBMTttttTt.','.BMMTttttT.','..BMMMmMM..','...BMMMM...'],hx,hy+3)
    olhos(T,hx+5,hy+5,P,'B','m','T','K'); T.p(hx+8,hy+8,'V')
    mapa(T,['......5111........','....55NnnnN55.....','k..5NNnllnNNN5..k.','Yk5NNNnggnNNNN5kY.','.YkkNNNNNNNNNkkY..','..oYYkkkkkkkYYo...','....oYYYYYYYo.....'],hx-4,hy-4)
    px,py=BX-15+v,y-5+(a//2); mapa(T,['...veR...','..veRWe..','..veRkYY.','.VveRR.o.','.vYeRR...','VyAvRR...','UuYvR....','UuuVR....','.UuR.....','..uX.....','..Rv.....','..R......'] if a!=1 else ['...veR...','..veRWe..','..veRkYY.','.VveRR.o.','.vveRR...','VvYvRR...','vyAvR....','UuYVR....','UuuR.....','.UuX.....','..Rv.....','...R.....'],px,py)
    if P.pisca: T.p(px+5,py+2,'v')
    return assenta(T,hy+10,'kWYRl')
# --- guarda -----------------------------------------------------------------------------------------------------------
def guarda(P):
    """Guarda do portão: elmo de viseira riscada, placas com fio claro, tabardo, punho no quadril e a alabarda fincada no chão, que não se mexe."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; y=CH-24+b; pe=(-9,0),(6,0); ax=BX+15
    for r in range(CH-36,CH): T.p(ax,r,'M' if r%6 else 'B'); T.p(ax+1,r,'T' if r%6 else 'm')
    mapa(T,['......l.......','......W.......','.....lWg......','.....lWg......','.....lWg...g..','gg...lWg.cglW.','.lg..cYmcbgllW','.clgccmTcbggllW','..cggcmTcbggllW','...ccbYmcbggllW','.....cmTc.bglW.','......mT...cl..'],ax-6,CH-47)
    mapa(T,['vR','VR','VR','.V'],ax-1,CH-35)
    mapa(T,[['...PXu....','..PXuu....','..PXuu....','.PXXuU....','.PXuuU....','.PXuU.....','PXXuU.....','PXuuU.....','PXuU......','PXuU......','XXuU......','XuU.......','XuU.......','.u........'],['...PXu....','..PXuu....','..PXuu....','.PXXuU....','.PXuuU....','PXXuU.....','PXuuU.....','PXuU......','XXuU......','XuuU......','XuU.......','XuU.......','.u........'],['...PXu....','..PXuu....','.PXXuu....','.PXuuU....','PXXuU.....','PXuuU.....','PXuU......','XXuU......','XuuU......','XuU.......','XuU.......','uU........','u.........']][a],BX-12,y+4)
    # braço de longe: ombro, cotoveleira e manopla em volta do cabo
    braco2(T,(BX+5+v,y+5),(ax-1,y+8),'nnbc',larg=(4.4,3.8,3.4),l=(5,5)); mapa(T,['.lg.','clgb','nbbn'],BX+8,y+8)
    S=Tela(W,H); mapa(S,['.gll.','cgggl','nbccb','.nbn.'],ax-2,y+6); sobre(T,S,'N')
    # pernas de placa: coxote, joelheira com fio claro, greva e sapato de ferro; cada peça separada por linha escura
    def perna_(q,x,c,pt):
        S=Tela(W,H); j=junta(q,(x,CH-4),5.6,5.4,pt); S.traco([q,j],[5.4,4.6],lambda f,k:'n' if f>.86 or k<-.6 else c[1] if k<0 else c[2] if k<.55 else c[3]); S.traco([j,(x,CH-3)],[3.8,3.4],lambda f,k:c[0] if k<-.5 else c[1] if k<0 else c[2] if k<.5 else c[3])
        jx,jy=round(j[0]),round(j[1]); mapa(S,['.%s%s.'%(c[3],c[4]),c[2]+c[3]+c[4]+c[3],c[1]+c[2]+c[2]+c[1],'.NN.'],jx-2,jy-1)
        mapa(S,['.NNNN..','.%s%s%s%s.'%(c[1],c[2],c[3],c[2]),c[0]+c[1]+c[2]+c[3]+c[3]+c[2],'PPPPPPP'] if pt>0 else ['.NNNN..','.%s%s%s%s..'%(c[2],c[3],c[2],c[1]),c[1]+c[3]+c[3]+c[2]+c[1]+c[0],'PPPPPP.'],x-3,CH-4); return S
    sobre(T,perna_((qx+3,qy+1),BX+pe[1][0],'nnbcg',1),'N'); sobre(T,perna_((qx-3,qy+1),BX+pe[0][0],'nbcgl',-1),'N')
    mapa(T,['..NcggllWlg...','.NbcgllWWlgg..','.nXuuUUUUulgN.','.nXuUUzUuugbN.','.nXuUUUzuugbN.','.nXuUUzUUugbN.','.NXuuUUzUubN..','..BMmmYYTmM...'],BX-6,y+3,P,v)
    mapa(T,['.lgXuUUUuugl..','cggXuUuUUuXgg.','NNNXuUuUUuXNN.','cglXuUUuUuXlg.','NNN.uUUuUU.NN.','...oYYoYYo....'],BX-6,y+11)
    # braço de perto: punho no quadril, cotovelo aberto
    m=(BX-5,y+12); S=Tela(W,H); j=junta((BX-7+v,y+6),m,5.6,5.8,1); S.traco([(BX-7+v,y+6),j,m],[4.2,3.8,3.4],lambda f,k:'n' if k<-.55 or .44<f<.5 else 'b' if k<0 else 'c' if k<.5 else 'g')
    mapa(S,['.lW.','clWl','bcgc','.NN.'],round(j[0])-2,round(j[1])-2); mapa(S,['.gll','cggl','nbcb'],m[0]-2,m[1]-1); sobre(T,S,'N')
    S=Tela(W,H); mapa(S,['...gll..','..glWWl.','.cgllllg','NNNNNNNN','bcggggcb','NNNNNNN.','.nbccb..'],BX-12+v,y+1); sobre(T,S,'N')
    hx,hy=BX-5+v,y-9+P.h; mapa(T,['.NNNNNN.','cgglllgcb','nbbcccbbn'],hx+1,hy+10)
    mapa(T,['...cgllg...','..cglWWllg.','.bcglWlllg.','.bcgllllllg','nbcgllllllW','nbkkkkkkkkk','nbcgkgkgkgl','nbcgkgkgkgl','nbcgkgkgkg.','.nbcggggggg','..nbbcccc..'],hx,hy)
    for i in (5,8): T.p(hx+i,hy+5,'q' if not P.pisca else 'k')
    T.traco([(hx+7,hy-.5),(hx+3,hy-3),(hx-2,hy-.5+(a>1)),(hx-5-(a>0),hy+4+(a>1)),(hx-5-(a>1),hy+8)],[2,4,4.6,3.6,1.4],lambda f,k:'X' if k<-.45 else 'u' if k<.1 or int(f*11)%4==0 else 'U' if k<.6 else 'q')
    return assenta(T,hy+13,'zWNl')
# --- feirante ---------------------------------------------------------------------------------------------------------
def feirante(P):
    """Feirante de lenço vermelho: cintura marcada, saia com dobras, avental e a cesta de pães no quadril."""
    T=Tela(W,H); (qx,qy),b=quadril(P,17); v=verga(P); a=P.ar; y=CH-26+b; of=P.modo=='faz'; g=max(0,min(1,1.5*math.sin(math.pi*max(0,min(1,(P.t-.12)/.62))))) if of else 0
    mapa(T,['.BMm..','BMmm..','BBBBB.'],BX-6,CH-3); mapa(T,['..BMm','..BMmm','..BBBB'],BX+2,CH-3)
    mapa(T,['...XuuUUuuX....','..XuuUUllWlX...','..XuUUuglWWlX..','.XXuUuXglWWlgX.','.XuuUuXgllWWlX.','.XuUUuXcglWWluX','XXuUuuXcgllWluX','XuuUuXXcgllWlUuX','XuUUuXuggllWluUX','XuUuuXuXcglllguUX','XXuuXuuUuXXXuuUuX','.XXXXXuuuXXXuXXX.'],BX-8,qy+1); mapa(T,['X.X..X'],BX-5+(a>1),CH-2)
    cx,cy=BX+9+v,y+14; m=(cx+7,cy-1); T.traco([(BX+4+v,y+5),(BX+10+v,y+8),m],[4.4,4,3.2],tom4('PXXu'))
    mapa(T,['...tLtTu...','..uUtTtuU...','.XuUUTuuUX..','.XuUglWuUX..','.XuuglWWuX..','..XuglWWu...','..XuglWu....','..cggllgc...','..XuuUuuX...'],BX-6,y+2,P,v)
    # cesta no quadril da frente, com os pães deitados
    S=Tela(W,H); mapa(S,['.........aCo','........aCoB','.......aCom.','..aaa.aCoYY.','.aCCaaBoYCaa','aaYaoBBBaYoa','BooooBBBBooB'],cx-6,cy-6)
    mapa(S,['TtTtTtTtTtTtT','BMMMMMMMMMMMB','.TmBTmBTmBTm.','.mTBmTBmTBmT.','.BTmBTmBTmBT.','..MmTMmTMmM..'],cx-6,cy+1); sobre(T,S,'K'); T.traco([(cx-5,cy+1),(cx-4,cy-5),(cx+1,cy-9),(cx+6,cy-5),(cx+7,cy+1)],[1.4]*5,lambda f,d:'B' if int(f*14)%3==0 else 'm'); mao(T,m,'MmTt')
    # a mão de perto escolhe um pão e levanta
    mm=(cx-5+g*11,cy+1-g*8.5); S=Tela(W,H); braco2(S,(BX-5+v,y+5),mm,'XuUU',larg=(5.6,5,4),l=(6.4,6.2),lado=-1 if g<.35 else 1)
    if g>.05: mapa(S,['.aaCCa..','aYCCYaao','oaYaaoom','.oommo..'],mm[0]-2,mm[1]-4)
    mao(S,mm,'MmTt'); sobre(T,S,'K')
    mapa(T,['.XuU.','XuUUu','XXuuX'],BX-8+v,y+3)
    hx,hy=BX-4+v,y-6+P.h; nuca(T,hx+3,hy+8,'MmT',3,4)
    mapa(T,['.vRMTttttT.','.vRMTttttt.','vRRmTttttt.','vRRmTtttTT.','.vRRmTtttT.','..vRvmTTm..'],hx,hy+3)
    olhos(T,hx+4,hy+5,P,'i','H','m','B'); T.p(hx+7,hy+8,'M')
    mapa(T,['...vRReR...','..vRReeeR..','.vRReeyeeR.','.vRyReeeRRR','vRRRRRRRRvv'],hx-1,hy-1); mapa(T,['.vR','vRe','.vR','.v.'],hx-3-(a>1),hy+5+(a>0)); T.p(hx+6,hy+1,'y')
    return assenta(T,hy+9,'YWam')
# --- mercador ---------------------------------------------------------------------------------------------------------
def mercador(P):
    """Mercador do deserto: corpo inclinado com o peso da mochila de tapetes, túnica com dobras, calça larga e cajado."""
    T=Tela(W,H); (qx,qy),b=quadril(P,14); v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; y=CH-23+b; pe=passo2(P,(7,7),1.5); X=BX+2+v
    k=(P.i-1)%8; m2=([1,1,0,0,1,1,0,0][k] if an else b); mx,my=BX-10,CH-19+m2      # a mochila chega um quadro depois
    T.bola((mx,my+3),7.6,lambda u,w:'B' if u<-.7 or w>.72 else 'T' if w<-.3 and -.4<u<.5 else 'm' if w<.4 and u>-.45 else 'M',ry=8.8)
    mapa(T,['.BMMMMB.','BMmTTmMB','BMmmmmMB','BBMMMMBB'],mx-5,my+4); mapa(T,['Yo','oY'],mx-2,my+6)
    for r in range(-5,11): T.p(mx+4,my+r,'B'); T.p(mx-6,my+r,'B') if 0<r<9 else None
    for j,(r,c,d) in enumerate((('VvRe','Y',0),('XuUq','z',1),('dDfF','y',-1))):
        yy=my-7-j*4; L=9-j; T.traco([(mx-L+d,yy+.4),(mx-1+d,yy-.6),(mx+L-3+d,yy)],[4.4,5,4.6],lambda f,w:r[0] if w<-.55 else r[1] if w<-.05 else r[3] if w>.45 else r[2])
        T.bola((mx+L-3+d,yy),2.4,lambda u,w:r[0] if u*u+w*w>.45 else c); T.p(mx+L-3+d,yy,r[2]); T.p(mx+L-4+d,yy-1,r[3]); T.p(mx+L-5+d,yy,r[1])
        for i in (-L+2,-L+4):
            for h in (-2,-1,0,1): T.p(mx+i+d,yy+h,c if h<1 else 'o')
    lb=my+10+(P.ar if not an else -m2+1); T.p(mx-7,lb-4,'k'); T.p(mx-7,lb-3,'k'); mapa(T,['.oYo.','oYWyo','oyWYo','.ooo.'],mx-9,lb-2)
    # cajado e braço de longe
    cx=BX+14+(1.6*s if an else 0); 
    T.traco([(cx-1,y-6),(cx-1+(1.0*s if an else 0),CH-.6)],[2.2,2],lambda f,k:'M' if k<0 else 'T' if int(f*14)%5 else 'm'); mapa(T,['.mT.','mTTT','.M.T','.MT.'],cx-3,y-9)
    braco2(T,(X+4,y+6),(cx-1,y+7),'mTaL',larg=(5,5,4.6),l=(4.8,4.8)); mao(T,(cx,y+7),'KBMm')
    perna2(T,P,(qx+3,qy+1),pe[1],'VvsR','KBMm',0,cano=1); perna2(T,P,(qx-3,qy+1),pe[0],'vsRr','BMmT',1,cano=1)
    mapa(T,['..TaLLxIiaL..','.mTaLCxIiHaT.','.mTaaLxIiaLT.','mTTaLaxIiaaT.','mTaaLTxIiaTm.','.mTaaTxIiTm..','.vVRRReRRvV..','.vRReeYeRRv..'],X-7,y+3)
    w=a if not an else P.i//2%2
    mapa(T,['..mTaLaxIiaLTm','.mTTaLTxIiaaTm','.mTaaTmxIiTaLm','mTTaLTmxIimTaLm','mTaaTmmxIi.mTaTm','xIiiIx.oYo..xIiIx'] if w!=1 else ['..mTaLaxIiaLTm','.mTaLaTxIiaaTm','.mTaaTmxIiTaTm','mTaLaTmxIimTaTm','mTaaTm.xIi.mTaTm','.xIiIx.oYo.xIiIx'],X-8,y+11)
    braco2(T,(X-6,y+6),(X-1+1.2*s*an,y+8),'mTaL',larg=(5.6,5.4,4.6),l=(5,4.8)); mao(T,(X+1+1.2*s*an,y+8),'KBMm'); T.traco([(X-3,y+2),(X-1,y+7)],[2,2],lambda f,k:'B' if k<0 else 'M')
    hx,hy=X-3,y-7+P.h; nuca(T,hx+2,hy+9,'KBM',3)
    mapa(T,['KBMmmmmmm.','KBMmmmmmm.','KBMmmmmmm.','KKBMmmmmm.','.KBcgmmmc.','..bgllggl.','..bcglllc.','...bcglc..','....bcg...'],hx,hy+3)
    olhos(T,hx+4,hy+4,P,'k','B','B','K'); T.p(hx+7,hy+7,'M')
    mapa(T,['....glWWg....','..cglWWWWlg..','.cglWlglWWWl.','cgllgcRvglWWg','cggcglRelggll','.bccggggggcc.'],hx-3,hy-3); T.p(hx+4,hy,'Y')
    mapa(T,['cg.','cgl','.cg','.c.'],hx-3-(a>1),hy+3)
    troca=dict(C='L',H='i',x='I',e='R',z='q',F='f',k='K',S='L',s='V',o='a',N='K',y='Y',W='l' if 0 else 'W')
    for q,c in list(T.d.items()): T.d[q]=troca.get(c,c)
    return assenta(T,hy+12,'Y')
# --- criança ----------------------------------------------------------------------------------------------------------
def crianca(P):
    """Criança com cata-vento: pequena, joelhos à mostra, macacão com dobra e cabelo ao vento."""
    T=Tela(W,H); b=P.b; v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; y=CH-18+b; pe=[(-4,0),(4,0)] if not an else [(p[0]*1.0,p[1]) for p in P.pes]
    m=(BX+9+v,y+1-(a>1)); g=P.i%4 if an else (P.i//2)%4
    for r in range(-9,4): T.p(m[0],m[1]+r,'m' if r%4 else 'M')
    cat=[['..R..Y.','.vRR.YY','..RWoY.','.HHWuu.','hH..uU.','.H...U.'],['.RR....','..vRYY.','.HHWooY','HhHuuo.','...UUu.','...U...'],['.R...Y.','.RRvYY.','...WYo.','.iHWuuU','.hH..uU','..h....'],['...RR..','YYoRv..','.oYWHH.','..uuHhH','.UUu...','..U....']][g]
    mapa(T,cat,m[0]-3,m[1]-13)
    for n in (1,0):
        x,yy=BX+pe[n][0],CH+pe[n][1]; r='xXXu' if n else 'XuUU'; q=(BX+(2 if n else -2),y+10); j=junta(q,(x,yy-3),3,3,1 if an or n else -1); S=Tela(W,H)
        S.traco([q,j],[4,3.4],tom4(r)); S.traco([j,(x,yy-2)],[2.8,2.4],(lambda f,k:'M' if k<0 else 'm') if n else (lambda f,k:'m' if k<0 else 't')); mapa(S,(['.Vvv.','Vvvvv','BBBBB'] if n else ['.vRR.','vRReR','BBBBB']) if n or an else ['.vRR.','VvRRv','BBBBB'],x-2-(not n and not an),yy-3); sobre(T,S)
    braco2(T,(BX+3+v,y+3),m,'soAY',larg=(3.6,3.2,2.8),l=(3.6,3.8)); mapa(T,['Tt','mT'],m[0]-1,m[1])
    mapa(T,['..oAYYAo..','.oAuYYuAo.','.oAuUUuAo.','.ouuUUUuo.','..XuUUuX..','..XuUYuuX.','..XuuUUuX.','..XXuUuXX.'],BX-5,y+2,P,v)
    mm=(BX-6+3*s*an,y+9-(abs(s)>.5)*an); braco2(T,(BX-4+v,y+4),mm,'soAY',larg=(3.8,3.4,3),l=(3.4,3.4)); mapa(T,['Tt','mT'],mm[0]-1,mm[1])
    hx,hy=BX-5+v,y-8+P.h
    mapa(T,['BBMTtttLt.','BMmTttttt.','BBmTttttt.','.BmTttttT.','..mTTtttT.','...mTTTT..'],hx,hy+4)
    olhos(T,hx+4,hy+5,P,'B','m','m','B'); T.p(hx+7,hy+8,'M')
    mapa(T,['....BMMB....','..BMMmmMMB..','.BMmmMmmmMB.','BMMmmmMMmmMB','BMMMBMMBmMMB','BBM.B.BB.BM.'],hx-1,hy-1); mapa(T,['.BM.','BMmB','BMB.','B...'] if a<2 else ['BM..','BMmB','.BMB','.B..'],hx-4,hy+1)
    return assenta(T,hy+10,'YTtm')
# --- robô -------------------------------------------------------------------------------------------------------------
def robo(P):
    """Robô acendedor: tronco de latão com ombros e cintura, joelhos de pistão, cabeça de lampião virada para o lado e o poste apoiado no chão."""
    T=Tela(W,H); (qx,qy),b=quadril(P,13); v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; y=CH-25+b; pe=[(p[0]*.95,p[1]*.9) for p in P.pes] if an else [(-4,0),(7,0)]
    vx=BX+15; lev=0 if not an else max(0,round(1.2*s))
    for r in range(CH-41-lev,CH-lev): T.p(vx,r,'P' if r%9==0 else 'n'); T.p(vx+1,r,'b' if r%9 else 'Y')
    T.traco([(vx+1,CH-41-lev),(vx+4,CH-44-lev),(vx+7,CH-42-lev)],[1.8,1.6,1.4],lambda f,k:'n' if k<0 else 'b'); T.p(vx,CH-1-lev,'o'); T.p(vx+1,CH-1-lev,'Y'); w=(a>0) if not an else P.i//2%2; mapa(T,['..Y..','.nbn.','nbbbn','oyYyo','oyWyo','oYyYo','.nbn.'],vx+5-w,CH-41-lev)
    for n in (1,0):
        x,yy=BX+pe[n][0],CH+pe[n][1]; q=(qx+(3 if n else -3),qy+1); j=junta(q,(x,yy-4),4.9,4.6,1); r='nnbc' if n else 'nbcg'; o='BMmo' if n else 'MmoA'
        T.traco([q,j],[5,4.4],tom4(o)); T.traco([j,(x,yy-3)],[3,3],tom4(r)); T.bola(j,2.4,lambda u,w:r[3] if w<-.2 and u<.3 else r[2] if u<.4 else r[1]); mapa(T,['..%s%s%s..'%tuple(o[1:]),'.%s%s%s%s.'%(o[1],o[2],o[3],o[2]),o[1]+o[2]+o[3]+o[3]+o[2]+o[1],'PPPPPP'],x-3+(0 if n or an else -1),yy-4)
    m=(vx-1,y+9); braco2(T,(BX+6+v,y+6),m,'nbcg',larg=(3.4,3,3),l=(5.4,5.4)); mapa(T,['cgl.','bcgg','nbc.'],m[0]-1,m[1]-1)
    mapa(T,['..MmoooAAoo...','.MmoAYYYYAoom.','MmoAYyyYYAAoomM','BBBBBBBBcggcBBBB','MmoAYYcxuqzcomM','MmooAAcxuqqcomM','MMmooAccuucmomM','.MmoooAcccoomM.','.MBMMmmmmmmMB..','..BMoAYYAomB...','..nbbccgccbn...'],BX-7,y+3,P,v)
    g=int(P.t*8)%4; T.p(BX+3+v+[0,1,1,0][g],y+7+[0,0,1,1][g],'W')
    for i in (0,3): T.p(BX-4+v,y+7+i,'M'); T.p(BX-3+v,y+7+i,'y')
    mapa(T,['.MmooAom.','BMmmoommB','.nbbcbbn.'],BX-5,y+14)
    mm=(BX-10+3*s*an,y+15); braco2(T,(BX-8+v,y+7),mm,'nbcg',larg=(3.4,3,3),l=(4.8,4.8)); mapa(T,['.oAo.','mcglc','.b.g.','.n.c.'],mm[0]-2,mm[1]-1); mapa(T,['..oAAo.','.moAYAo','MmooAoo','BMmmom.','.BMMB..'],BX-11+v,y+3)
    hx,hy=BX-4+v,y-9+P.h; mapa(T,['nbccbn','.nbbn.'],hx+2,hy+11)
    mapa(T,['....MoAm...','...MmoAYm..','..MmooAYYm.','.MmmmooAAoo','.nbcggglllc','.nbxxxxxxxc','.nbxxxxxxxc','.nbxxxxxxxc','.nbbccggggc','..MmooAAom.','..BMmmoomB.'],hx-1,hy)
    for i,c in ((4,'uq'),(5,'qz'),(8,'uq')):
        for r in (0,1): T.p(hx+i-1,hy+6+r,(c[r] if not P.pisca else 'X' if r else 'u'))
    return assenta(T,hy+11,'Wyzq')
# --- tratadora --------------------------------------------------------------------------------------------------------
def tratadora(P):
    """Tratadora de dinossauros: trança ruiva, camisa azul, colete de couro, chapéu de aba e a corda enrolada na mão."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; y=CH-24+b; pe=passo2(P,(8,3),1.6); c=.9*onda(P.t,.2)
    m=(BX+12-(1.6*s if an else 0),y+9-(a>1)); braco2(T,(BX+5+v,y+5),(m[0]-1,m[1]),'nbcg',larg=(4.4,4,3.2),l=(5,5))
    for q,(rx,ry,cc) in enumerate(((4.4,5.4,'oaY'),(2.8,3.6,'moa'))):
        for i in range(26): g=2*math.pi*i/26; T.p(m[0]+2+rx*math.cos(g),m[1]+5+ry*math.sin(g),cc[2] if math.sin(g)<-.3 else cc[1] if i%5 else cc[0])
    mao(T,(m[0]+1,m[1]),'MmTt')
    perna2(T,P,(qx+3,qy+1),pe[1],'BMmT','KBMm',0,l=(6.4,5.8)) if not an else perna2(T,P,(qx+3,qy+1),pe[1],'KBMm','PKBM',0); S=Tela(W,H); perna2(S,P,(qx-3,qy+1),pe[0],'BmTt','KBMm',1); sobre(T,S,'K')
    mapa(T,['..BMgltTcMB..','.BMmclTcgmMB.','.BMmmbgcgmTM.','.BmTmbcgbmTM.','.BMmmbcgbmmM.','..BMmbcgbmM..','..BMmbcgbMB..','..KBBMYYMBB..'],BX-6,y+3,P,v)
    mapa(T,['..BMmmBMmTM..','.BMmTmBBMmmB.','.BMmMB..BMmB.','..BB......B..'],BX-6,y+11)
    mm=(BX-7+3.2*s*an,y+12+(0 if an else 0)); braco2(T,(BX-5+v,y+6),mm,'nbcg',larg=(5,4.4,3.4),l=(4.8,4.6)); mao(T,(mm[0],mm[1]+1),'MmTt'); mapa(T,['.bcgg.','nbcggc','.nbbc.'],BX-9+v,y+3); mapa(T,['BMmB','BmTM','.BMB'],BX-2,y+11)
    hx,hy=BX-4+v,y-7+P.h
    T.traco([(hx+1,hy+5),(hx-3,hy+9),(hx-5-c,hy+14),(hx-6-2*c,hy+20)],[4,3.8,3.4,2],lambda f,k:'V' if int(f*10+(.5 if k>0 else 0))%2==0 and k<.1 else 'r' if k>.1 else 's'); T.p(round(hx-6-2*c),hy+19,'Y'); T.p(round(hx-5-2*c),hy+19,'Y')
    nuca(T,hx+3,hy+9,'mTT',3)
    mapa(T,['srrsTttttt.','.srrTttttt.','.ssrTttttt.','..srTttttT.','..ssTTtttT.','....TTttT..'],hx,hy+4)
    olhos(T,hx+5,hy+5,P,'i','H','m','V'); T.p(hx+8,hy+8,'M')
    mapa(T,['.....mTTTm.....','....mTTtTTm....','....MmTTTTm....','....vRRReRR....','BMmmmTTTTTTTTm.','.BBMMmmmmmmmMMB','....KBBBBBB....'],hx-3,hy-3); mapa(T,['..z.','.qU.','.Uu.','.u..'],hx-1-(a>1),hy-6)
    return assenta(T,hy+10,'YTtm')
# --- cogumelo ---------------------------------------------------------------------------------------------------------
def cogumelo(P):
    """Povo cogumelo: chapéu torto com lamelas e verrugas, corpo de talo com véu rasgado, braços e pernas de raiz e um galho de apoio."""
    T=Tela(W,H); v=verga(P); a=P.ar; an=P.modo=='anda'; s=P.balanco; b=min(1,P.b); y=CH-21+b; pe=[(p[0]*1.0,p[1]) for p in P.pes] if an else [(-5,0),(5,0)]
    gx=BX+13; T.traco([(gx-1,CH-27),(gx+1,CH-14),(gx,CH-.5)],[2,2.4,2],lambda f,k:'B' if k<-.2 else 'T' if int(f*9)%4==1 else 'm'); mapa(T,['..jJ.','.JhH.','.hHi.','..i..'],gx-1,CH-31+(a>1)); mapa(T,['hJ.','iHh'],gx-4,CH-25)
    for n in (1,0):
        x,yy=BX+pe[n][0],CH+pe[n][1]; r='BMmT' if n else 'MmTt'; q=(BX+(2 if n else -2),y+14); j=junta(q,(x,yy-1),4.4,4.2,1 if an or n else -1); S=Tela(W,H); S.traco([q,j,(x,yy-1.6)],[4.4,3.2,2.8],tom4(r)); mapa(S,['.%s%s%s.'%(r[1],r[2],r[3]),r[1]+r[2]+r[2]+r[1]+r[2],r[0]+'.'+r[1]+'.'+r[0]],x-3+(1 if n or an else 0),yy-3); sobre(T,S)
    braco2(T,(BX+4,y+8),(gx-1,y+8),'BmTt',larg=(3,2.4,2.4),l=(4.8,4.8)); mapa(T,['mTt','MmT','.Mm'],gx-1,y+7)
    mapa(T,['.mTtLLLt.','.mTtLCLt.','mTttLCLLt','mTttLLLLt','mTTttLLtT','mTTtttttT','MmTTtttT.','MmTmTtTmT','MmTTTttTm','.MmTTTmT.','.MMmTTmM.','..MMmmM..'],BX-4,y+3)
    mapa(T,['..tLLLLLLt...','.TtLCLLCLLt..','TtLt.TtLt.tLt','.t...t..T..t.'],BX-6,y+7)      # véu rasgado
    mm=(BX-9+2.4*s*an,y+14); braco2(T,(BX-4,y+9),mm,'MmTt',larg=(3.2,2.6,2.4),l=(4,4)); mapa(T,['mTt','.mT','m.T'],mm[0]-1,mm[1])
    T.p(BX+2,y+7,'m'); T.p(BX+3,y+7,'m')
    # chapéu: 25 de largura, mais alto atrás, lamelas por baixo
    hx,hy=BX-13+v,y-9+P.h*(P.b<2)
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
    T=Tela(W,H); b=P.b; v=verga(P); a=P.ar; y=CH-17+b; bal=[0,1,1,2,1,0,0,-1,-1,-2,-1,0][P.i%12]
    vy=y-1
    # peixes de trás
    def peixe(x,yy,c,d=0): T.p(x,yy,'l'); T.p(x,yy+1,'g'); mapa(T,['.%s.'%c[1],c[0]+c[1]+c[2],c[0]+c[2]+'W',c[0]+c[1]+c[2],c[0]+c[1]+c[2],'.%s.'%c[1],c[0]+'.'+c[1]],x-1+d,yy+2)
    peixe(BX-19+bal//2,vy-2,'cgl'); peixe(BX-15,vy-2,'XUq',bal//2)
    mapa(T,['.iHHhhHi.....','iHHhhhJhHi...','iHHhhhhhhHi..','iHHHhhhhhHi..','.iiHHhhhHi...','...IiHhHi....','...IiHHi.....','..IiHhHi.....','..iHhhhHhHhH.','..iHiJHiJhiJj'],BX,CH-10)
    mapa(T,['....iHHhhHi....','..iHHhhhjjjh...','.iHHhhhjjLLjh..','.iHhhHhjLLLjj..','iHHhhhHhjLLLj..','iHhHhhhhjjLjj..','iHHhhhHhhjjjh..','iIHhhhhhhjjhi..','.iHHhhhhhhhi...','.IiHHhhHHHi....'],BX-9,y+3)
    mapa(T,['oYYooYYooYo...','XuuXUUuUuXu...','XuUUuUUXuuX...','.XuuXuUUuXX...'],BX-8,y+10)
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
# --- taverneiro -------------------------------------------------------------------------------------------------------
def taverneiro(P):
    """Taverneiro: barriga que carrega o corpo, avental de couro, mangas arregaçadas, barba ruiva trançada e a caneca que sobe e desce."""
    T=Tela(W,H); (qx,qy),b=quadril(P,13); v=verga(P); a=P.ar; y=CH-24+b; f=P.modo=='faz'; g=max(0,math.sin(math.pi*min(1,max(0,(P.t-.25)/.5)))) if f else 0
    perna2(T,P,(qx+4,qy+1),(5,0),'Nnbb','PKBM',0,larg=(6,5.4,4.4)); perna2(T,P,(qx-4,qy+1),(-5,0),'nbbc','KBMm',1,larg=(6,5.4,4.4))
    m=(BX+12+v-2.6*g,y+10-9*g); braco2(T,(BX+6+v,y+6),m,'MmTt',larg=(5.4,4.8,3.8),l=(5.4,5.4))
    mapa(T,['....gllWWlllgg....','..cgllWWllllggg...','.cgllMlWllTlllgg..','.cglMmTllgTmllgc..','cgllMmmTTTTTmllgc.','cglMmmTTttTTTmllg.','cglMmmTTttTTTmmlg.','cglMmmmTTTTTmmMlg.','.cgMMmmmTTmmmMMgc.','.cBBBBBYYYBBBBBBc.','..nMmmTTTTTmmmMn..'],BX-8,y+2,P,v)
    mapa(T,['.MmmTTTTTTmmM.','.MmmTTTTTTmmM.','.MMmmTTTTmmMM.','.MMmmTTTTmmMM.','..MMmmTTmmMM..','..BMMmmmmMMB..','...BBMMMMBB...'],BX-6,y+13)
    mapa(T,['.cgg.','cglgc','cggcc'],round(m[0])-(4 if g<.4 else 2),round(m[1])+(-1 if g<.4 else 3)) if 0 else None
    # manga arregaçada e caneca com espuma
    T.traco([(BX+6+v,y+5),(BX+9+v-.8*g,y+7-2*g)],[5.6,5.4],tom4('cgll'))
    mapa(T,['.lCCl.','CWWCCl','gYYAYcg','gYAAYb.g','gYYAYb.g','gAYAAcg.','.ggggg..'],m[0]-1,m[1]-6); mao(T,(m[0]-1,m[1]),'MmTt')
    # pano no ombro e o braço de perto na cintura
    mm=(BX-7,y+12); T.traco([(BX-8+v,y+5),(BX-12+v,y+9),(mm[0]-1,mm[1])],[5.6,5,4],lambda q,k:(tom4('cgll') if q<.42 else tom4('MmTt'))(q,k)); mao(T,mm,'MmTt')
    mapa(T,['.RCCl.','RCRCCl','.lCCRC','.clCCR','..clCl','..cCR.','...l..'],BX-10+v,y+1)
    hx,hy=BX-5+v,y-8+P.h; nuca(T,hx+3,hy+8,'MmT',3,6)
    mapa(T,['....TttLt...','..TttLLLLt..','.rTttLCLLLt.','.rrTtLLLLLL.','rrrTttLLLLL.','rrrTttLLLLt.','.rroTtLLtLL.','.rroooAoooA.','.rrooAAAAAoo','..rooAYAAAo.','..sroAAAAoo.','...sroAAoo..','....soYYo...','....sroAo...','.....sro....'],hx,hy)
    if P.ar==2: T.p(hx+6,hy+15,'r')
    olhos(T,hx+6,hy+4,P,'X','U','T','s'); T.p(hx+8,hy+8,'V' if not .4<P.t<.7 else 'A'); T.p(hx+9,hy+8,'V' if not .4<P.t<.7 else 'A')
    return assenta(T,hy+16,"'WYR'")
# --- varredor ---------------------------------------------------------------------------------------------------------
def varredor(P):
    """Velho curvado de barba branca: costas arqueadas, casacão gasto com barra rasgada e a vassoura nas duas mãos."""
    T=Tela(W,H); an=P.modo=='anda'; b=P.b; a=P.ar; v=onda(P.t*2) if P.modo=='faz' else .35*P.balanco; y=CH-28+b; h=P.h
    pe=[(p[0]*1.05,p[1]*.8) for p in P.pes] if an else [(-6,0),(4,0)]
    px=BX+17+4*v; topo=(BX+15+1.4*v,y+2); cab=lambda f:(topo[0]+(px-topo[0])*f,topo[1]+(CH-6-topo[1])*f)
    perna2(T,P,(BX+1,CH-11+b),pe[1],'Nnbb','PKBM',0,larg=(5,4.4,3.4),l=(4.4,4.4)); perna2(T,P,(BX-4,CH-11+b),pe[0],'nbbc','KBMm',1 if not an else 0,larg=(5,4.4,3.4),l=(4.4,4.4))
    braco2(T,(BX+4,y+11),cab(.22),'PIii',larg=(4.4,4,3.4),l=(4.6,4.6)); mao(T,cab(.22),'mTtL')
    w=a if not an else P.i//2%2
    mapa(T,['.......iiHHi.....','....iiHHhhHHii...','..iiHHhJhhHHHHi..','.iiHhhJhhHhHHHHi.','.iHHhhhhHHHiHHHi.','IiHhhhHhHHiIiHi..','IiHhhHhhHiIi.....','IiHhhhHhHiI......','IiiHhHhHHiI......','.IBmTtYTmTB......','.IiHhhHhHiIi.....','IiHhhHHhHHiIi....','IiHhHHhhHiHiI....'],BX-10,y+5)
    mapa(T,[['IiHHiIHhHiIHiI','I.iI.Ii.iI.iI.'],['IiHiIHHhiIiHiI','.I.iI.iIi..Ii.'],['iHHiIIHhHIiHiI','iI.I..iI.Ii.I.']][w],BX-10,y+18)
    mapa(T,['TmT','tTm','TTM'],BX-7,y+12)    # remendo
    # vassoura: cabo, atilho e palha em feixes
    T.traco([topo,(px,CH-6)],[2,2],lambda f,k:'M' if k<0 else 'T' if int(f*13)%4 else 'm')
    for i in range(7):
        x1=px-6+i*2-1.8*v; T.traco([(px-1.6+i*.6,CH-7),(x1,CH-.6)],[1.8,2.2],lambda f,k:'BMm'[i%3] if f<.12 else ('m' if k<-.2 else 'a' if (i+int(f*6))%3 else 'Y') if i%2 else ('M' if k<-.2 else 'o' if f>.5 else 'a'))
    T.traco([(px-2.4,CH-7),(px+2.6,CH-7)],[1.8,1.8],lambda f,k:'V' if k<0 else 'R')
    m2=cab(.62); braco2(T,(BX-2,y+9),(m2[0]-1,m2[1]),'iHhJ',larg=(5.2,4.6,3.8),l=(6,5.6)); mapa(T,['cg','gl','cg'],m2[0]-4,m2[1]-1); mao(T,m2,'mTtL')
    hx,hy=BX+1,y-1+h
    mapa(T,['...lTttLLt..','..glTtLLLLt.','..glTtLLLLL.','.cglTttLLLT.','.cgllTtLLTt.','.cgllWlWWll.','..gllCWWCll.','..cglClWCll.','...glClCClg.','...cglClCl..','....glCCg...','....cglCg...','.....cll....','......g.....'],hx-2,hy+2)
    olhos(T,hx+4,hy+4,P,'n','c','T','g'); T.p(hx+7,hy+8,'T'); T.p(hx+8,hy+8,'T')
    mapa(T,['...BMmmmB....','..BMmTTTmm...','.BMmmTtTTmm..','BMmMmmmmmmmm.','.BBMMMMMMMMMM'],hx-3,hy-2); mapa(T,['Mm.','.M.'],hx-4-(a>1),hy+2)
    return assenta(T,hy+16,"'YaoR'")
POVO=dict(taverneiro=taverneiro,varredor=varredor,alien=alien,bardo=bardo,samurai=samurai,marujo=marujo,guarda=guarda,feirante=feirante,mercador=mercador,crianca=crianca,robo=robo,tratadora=tratadora,cogumelo=cogumelo,sapo=sapo)
