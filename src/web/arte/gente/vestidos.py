"""Moradores vestidos no corpo dos heróis (heroi.py), pedido do dono em 24/12/2026: "deixar mais parecido com os nossos". Cada um guarda a marca dele
(docs/marcas-dos-moradores.json, conferida por ferramentas/corpo.py): a perna de pau, o papagaio, o chapéu de palha, o poste, a cesta, a caneca."""
from heroi import *
from vulto import mapa,solto,mao
ERGUE=[3,2,2,3,3,2,2,3]
def pe_de_pau(r,lado='longe'):
    """a bota vira um toco: cinta de couro no joelho e a madeira reta até o chão, na mesma linha da canela do herói"""
    B=r.crua['bota_'+lado];ys=sorted({y for x,y in B});meio=lambda y:sum(x for x,yy in B if yy==y)/sum(1 for x,yy in B if yy==y);y0,y1=ys[0],ys[-1];x0,x1=meio(y0),meio(y1)-.6
    d={}
    for y in range(y0,y1+1):
        f=(y-y0)/max(1,y1-y0);x=round(x0+(x1-x0)*f-.5)
        for i,c in enumerate('BMmB' if y==y0 else 'MMB' if y==y0+2 else 'gcb' if y==y1 else 'aam'):d[x+i-(y==y0),y]=c
    r.px['bota_'+lado]=d
def marujo(P):
    """Marujo de três pontas: casaco aberto, camisa listrada, papagaio no ombro, luneta na mão e a perna de pau."""
    r=Arqueiro(P);an=P.modo=='anda';r.tira('corda','arco','aljava','capa','orelha','lenco','cabelo','quadril')
    C=dict(G='U',g='u',D='u',q='X',S='U',s='u',t='X',L='X',l='n',m='N')
    r.tom('braco_perto antebraco_perto',C);r.tom('braco_longe antebraco_longe',dict(C,G='u',g='u',D='X',S='u',s='X',t='X',L='n',l='n',m='N'))
    for n in('antebraco_perto','antebraco_longe'):      # punho virado, com o fio dourado
        ys=sorted({y for x,y in r.px[n]});r.px[n]={k:('Y' if r.crua[n][k] in'Llm' and (k[0],k[1]-1) in r.crua[n] and r.crua[n][k[0],k[1]-1] in'Sst' else c) for k,c in r.px[n].items()}
    r.tom('mao_perto mao_longe',dict(S='t',s='T',t='m'))
    r.tom('coxa_perto',dict(A='l',B='g',C='c'));r.tom('coxa_longe',dict(A='g',B='c',C='b'));r.tom('bota_perto',dict(L='M',l='B',m='K',M='K'));pe_de_pau(r)
    r.poe('torso',['XuUUWWWWuuX','XuUURRRRuXX','XuUUWWWWuXX','XXuURRRRuXX','XXuUWWWWuX.','.XuURRRRuX.','.XuUWWWluX.','.XuURRRvuX.','.XuUlWWlX..'],42,48)
    r.poe('cinto',['BMMMYYMMB','BMMMYYMB.'],43,57,'cinto')
    # abas do casaco: a da frente fecha a coxa, a de trás corre atrás das pernas
    r.poe('quadril',['XuUUugllgXX.','XuUUX.gg.uX.','XuUX.....uX.','oYoY.....oY.'],42,58,'quadril')
    dx,dy=r.d('quadril');T=Tela(W,H);solto(T,['..uXXN.','..uXXN.','.uuXXN.','.uuXN..','uuXXN..','uuXNN..','oYoYo..'],38+dx+r.DX,57+dy+r.DY,P,2.2);r.livre('capa',0,T)
    r.poe('gola',['.XU.....Xu','.XUu...uX.','..XUW.WX..'],43,46,'torso',15);r.poe('dragona',['.oYYYo','oYoYoY'],37,47,'torso',22.5)
    # cabeça: pele de sol, barba curta escura, rabo de cavalo preso
    r.poe('cabeca',['.......ttttt.','.......ttttt.','......TTTttL.','.....MttttTt.','....BMMttTBB.','....BMMMMMMB.','.....BMMMMB..','......BMMB...'],41,40,'cabeca');r.tom('pescoco',dict(d='B',t='m',s='T'))
    r.poe('cabelo_tras',['.BB','BMB','BMB','.vR','.BB','.B.'],43,42,'cabeca',16);r.poe('orelha',['mT','.m'],46,42,'cabeca')
    r.tom('olho_perto',dict(K='K',w='g',W='W',D='B',G='m',s='T'));r.tom('olho_longe',dict(K='K',D='B',G='m',s='T'))
    r.poe('chapeu',['......nnnn......','.....NnccnN.....','N...NnnWlnnN...N','YN.NnnnlWnnnN.NY','.YNNNnnnnnnNNNY.','..YYNNNNNNNNYY..','....oYYYYYYo....'],40,34,'cabeca',23)
    # papagaio de pé no ombro: o rabo comprido desce pelas costas
    r.poe('papagaio',['..eR..','.eRWe.','.eRkYY','veRReo','vYeRR.','UyARR.','uUYv..','.uUR..','..Rv..','..R...'],33,38,'torso',21)
    x,y=r.mao();T=Tela(W,H);p=((x-1,y),(x+8,y-4)) if not an else ((x-2,y+1),(x+7,y+3));T.traco(p,[2.4,3.4],lambda f,k:'Y' if .36<f<.48 or f>.9 else 'N' if k<-.25 else 'n' if k<.35 else 'c');r.livre('luneta',4.9,T)
    return r.tela()
# --- ferramentas dos corpos de folha ------------------------------------------------------------------------------------
def troca(D,m,cond=lambda x,y:True):
    for k,c in list(D.items()):
        if c in m and cond(*k):D[k]=m[c]
def apaga(D,cond):
    for k in [k for k,c in D.items() if cond(k[0],k[1],c)]:del D[k]
def ilhas(D,n=7):
    """tira os pedacinhos soltos que sobram da arma que saiu"""
    v=set()
    for k in list(D):
        if k in v:continue
        p=[k];g=[];v.add(k)
        while p:
            x,y=p.pop();g.append((x,y))
            for i in(-1,0,1):
                for j in(-1,0,1):
                    q=(x+i,y+j)
                    if q in D and q not in v:v.add(q);p.append(q)
        if len(g)<n:
            for q in g:del D[q]
def liga(D,cor):
    """pedaço grande que ficou solto do corpo (o pé que levanta) ganha a canela até ele"""
    v=set();G=[]
    for k in list(D):
        if k in v:continue
        p=[k];g=[];v.add(k)
        while p:
            x,y=p.pop();g.append((x,y))
            for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1),(x+1,y+1),(x-1,y-1),(x+1,y-1),(x-1,y+1)):
                if q in D and q not in v:v.add(q);p.append(q)
        G.append(g)
    G.sort(key=len);corpo=G[-1]
    for g in G[:-1]:
        if len(g)<5:continue
        a,b=min(((a,b) for a in g for b in corpo),key=lambda q:(q[0][0]-q[1][0])**2+(q[0][1]-q[1][1])**2);n=max(abs(a[0]-b[0]),abs(a[1]-b[1]))
        for i in range(1,n):
            x,y=round(a[0]+(b[0]-a[0])*i/n),round(a[1]+(b[1]-a[1])*i/n)
            for q in((x,y),(x,y+1),(x,y-1)):D.setdefault(q,cor)
def veste(D):
    T=Tela(W,H);T.d.update({k:c for k,c in D.items() if k[1]<CH});return T
def pisca(T,P,claro,escuro,x,y,n):
    """fecha o olho: pálpebra na cor da pele e um risco embaixo"""
    if P.pisca:
        for i in n:T.p(x+i,y,claro);T.p(x+i,y+1,escuro)
# --- samurai: corpo do Monge --------------------------------------------------------------------------------------------
def samurai(P):
    """Andarilho de chapéu de palha: base aberta, hakama, a espada na bainha atravessada nos ombros e a cabaça de saquê na mão."""
    D=quadro('monk',P);an=P.modo=='anda';dx,dy=acha('monk',P,D,30,23,38,30)
    vara=[(x,y) for (x,y),c in D.items() if c in'mM' and (x<27 or x>39) and y<46];a,b=np.polyfit([x for x,y in vara],[y for x,y in vara],1);xm=33 if not an else 30;ym=28+dy if not an else round(a*xm+b);a=-.35;b=0;linha=lambda x:ym+round(a*(x-xm))      # a espada sobe e desce inteira com a mão, sem girar
    mx=25 if not an else 21
    cinto=[y for (x,y),c in D.items() if c in'012' and 29<=x<=38 and 36<=y<=45];yc=sum(cinto)/max(1,len(cinto))
    apaga(D,lambda x,y,c:c in'mM' and y<46)
    troca(D,{'0':'R','1':'R','2':'v'},lambda x,y:29<=x<=38 and abs(y-yc)<3.5)
    troca(D,dict(s='N',r='n',G='b'),lambda x,y:y<yc-.5);troca(D,dict(s='B',r='M',G='m'),lambda x,y:y>=yc-.5)
    if an:
        for (x,y),c in list(D.items()):
            if x>=39 and 33+dy<=y<=44+dy:D[x,y]={'0':'n','1':'n','2':'N','b':'n','n':'N','N':'N','K':'N','P':'N'}.get(c,c) if c not in'tTLm' else c if y>=38+dy else 'b' if c in'tL' else 'n'
        liga(D,'b')
    T=Tela(W,H)      # a espada, atrás do corpo: cabo trançado, guarda dourada, bainha escura com o fio de luz
    for x in range(mx-11,mx+(26 if an else 21)):
        y0=linha(x)-1;t=x-mx
        for j in range(3):T.p(x,y0+j,('l' if (x//2)%2 else 'n') if t<-3 and j<2 else 'N' if t<-3 else 'v' if t<(23 if an else 18) and j==0 else 'V' if t<(23 if an else 18) and j==1 else 'Y' if t>=18 and j<2 else 'P')
    for j in range(-1,5):T.p(mx-3,linha(mx-3)-2+j,'Y' if j<3 else 'o')
    T.d.update(veste(D).d)
    # cabaça: na mão erguida, parado; pendurada na mão da frente, andando
    if an:
        m=[(x,y) for (x,y),c in D.items() if c in'tTL' and x>=38 and 33+dy<y<43+dy] or [(x,y) for (x,y),c in D.items() if c in'tT' and x>=36+0 and 34+dy<y<46];x=round(sum(q[0] for q in m)/len(m));y=max(q[1] for q in m)+1;mapa(T,['.m.','.vR.','.aY.','aYYo','aYao','.oo.'],x-1,y)
    else:
        hx,hy=acha('monk',P,D,45,28,49,33);mapa(T,['.R.','.vR.','.aY.','aYYo','aYao','.oo.'],49+hx,32+hy)
    x,y=34+dx,19+dy      # rosto do Monge, com cabelo preso, bigode e o chapéu
    pisca(T,P,'T','m',31+dx,26+dy,(1,2,5));mapa(T,['KK','Kk','KK','K.'],29+dx,25+dy);T.p(x+1,y+10,'K');T.p(x+2,y+10,'K');T.p(x+1,y+11,'K')
    mapa(T,['.........aYa.........','.......TaYYaao.......','.....TTaaYYaaaoo.....','...TTTaTaYYaaTaaoo...','.TTTaTaaTYaaaaTaaooo.','mTTTTTaaaaaaaaaaooomm','.BMMMMMMMMMMMMMMMMMB.'],x-10,y-1)
    return T
# --- Cavaleiro sem a arma e o escudo -------------------------------------------------------------------------------------
def cavaleiro(P,escudo=False,espada=False,capa=False):
    D=quadro('glad',P);an=P.modo=='anda';dx,dy=acha('glad',P,D,33,33,42,41);sx,sy=acha('glad',P,D,46,33,50,44);wx,wy=acha('glad',P,D,19,48,24,52)
    if not espada:
        apaga(D,lambda x,y,c:c in'YAoy' and x<35 and y>38)
        ax,ay=20.5+wx,51+wy;ux,uy=.752,-.659;apaga(D,lambda x,y,c:c in'WlgcA' and x<29+wx and abs((x-ax)*-uy+(y-ay)*ux)<3.4 and y>42+wy)
    if not escudo:apaga(D,lambda x,y,c:x>=42+sx+max(0,y-sy-43) and 31+sy<=y<=49+sy and c in'cglWuXU')
    if not capa:
        apaga(D,lambda x,y,c:c in'rsV' and y<32+dy and x<35+dx);apaga(D,lambda x,y,c:c in'rsV' and x<=31+dx and y>35+dy)
        troca(D,dict(r='N',s='N',V='N'),lambda x,y:x<=34+dx and y>36+dy)
    ilhas(D)
    return D,(dx,dy),(sx,sy),an
POSTE=lambda T,vx,lev,w:_poste(T,vx,lev,w)
def _poste(T,vx,lev,w):
    for r in range(CH-41-lev,CH-lev):T.p(vx,r,'P' if r%9==0 else 'n');T.p(vx+1,r,'b' if r%9 else 'Y')
    T.traco([(vx+1,CH-41-lev),(vx+4,CH-44-lev),(vx+7,CH-42-lev)],[1.8,1.6,1.4],lambda f,k:'n' if k<0 else 'b');T.p(vx,CH-1-lev,'o');T.p(vx+1,CH-1-lev,'Y')
    mapa(T,['..Y..','.nbn.','nbbbn','oyYyo','oyWyo','oYyYo','.nbn.'],vx+5-w,CH-41-lev)
def robo(P):
    """Robô acendedor: armadura de latão e aço no corpo do Cavaleiro, cabeça de lampião e o poste na mão."""
    D,(dx,dy),_,an=cavaleiro(P);lev=ERGUE[P.k] if an else 0
    apaga(D,lambda x,y,c:y<33+dy)
    ouro=dict(W='y',l='A',g='o',c='m',b='M',n='B',N='B')
    troca(D,ouro,lambda x,y:33+dx<=x<=42+dx and 32+dy<=y<=39+dy);troca(D,ouro,lambda x,y:x<33+dx and y<=37+dy);troca(D,dict(W='y',l='A',g='o',c='o',b='m',n='M',N='M'),lambda x,y:y>=51)
    troca(D,dict(r='c',s='b',V='n'),lambda x,y:y<37+dy);troca(D,dict(r='u',s='X',V='x'));apaga(D,lambda x,y,c:x>=41+dx and 40+dy<=y<=48 and c in'gl')
    T=Tela(W,H);vx=BX+15;_poste(T,vx,lev,(P.ar>0) if not an else P.i//2%2)
    o,m=(41+dx,36+dy),(vx-1,41+dy);j=junta(o,m,4.4,4.6,-1);T.traco([o,j,m],[3.6,3,2.8],lambda f,k:'n' if k<-.4 else 'b' if k<.3 else 'c')
    T.d.update(veste(D).d);mapa(T,['.AYo','oAAYo','moAAo','.mom.'],vx-2,40+dy)
    x,y=38+dx,37+dy;mapa(T,['.uq.','uqzq','XuqU','.Xu.'],x-1,y-1)
    cx,cy=acha('glad',P,quadro('glad',P),29,22,42,31);hx,hy=32+cx,21+cy;mapa(T,['nbbn','nnbb','.nb.'],hx+4,hy+10)
    mapa(T,['....MoAm...','...MmoAYm..','..MmooAYYm.','.MmmmooAAoo','.nbcggglllc','.nbxxxxxxxc','.nbxxxxxxxc','.nbxxxxxxxc','.nbbccggggc','..MmooAAom.','..BMmmoomB.'],hx,hy)
    for i,c in ((4,'uq'),(5,'qz'),(8,'uq')):
        for r in (0,1):T.p(hx+i,hy+6+r,(c[r] if not P.pisca else 'X' if r else 'u'))
    return T
def guarda(P):
    """Guarda do portão: elmo fechado com penacho azul, tabardo da cidade, escudo do raio e a alabarda de pé na mão."""
    D,(dx,dy),(sx,sy),an=cavaleiro(P,escudo=True)
    esc={k:c for k,c in D.items() if k[0]>=42+sx+max(0,k[1]-sy-43) and 32+sy<=k[1]<=48+sy and c in'cgluX'}
    for k in esc:del D[k]
    apaga(D,lambda x,y,c:y<32+dy);troca(D,dict(r='c',s='b',V='n'),lambda x,y:y<36+dy);troca(D,dict(r='U',s='u',V='X'))
    troca(D,dict(W='q',l='U',g='u',c='X',b='X',n='x'),lambda x,y:35+dx<=x<=41+dx and 35+dy<=y<=41+dy)
    troca(D,dict(W='l',l='g',g='c',c='b',b='n',n='N',N='P'),lambda x,y:not(35+dx<=x<=41+dx and 35+dy<=y<=41+dy))
    T=Tela(W,H);ax=27
    for r in range(CH-44,CH):T.p(ax,r,'M' if r%6 else 'B');T.p(ax+1,r,'T' if r%6 else 'm')
    mapa(T,['......l.......','......W.......','.....lWg......','.....lWg......','.....lWg...g..','gg...lWg.cglW.','.lg..cYmcbgllW','.clgccmTcbggllW','..cggcmTcbggllW','...ccbYmcbggllW','.....cmTc.bglW.','......mT...cl..'],ax-6,CH-49)
    T.d.update(veste(D).d)
    for r in range(38+dy,48):T.p(ax,r,'M' if r%6 else 'B');T.p(ax+1,r,'T' if r%6 else 'm')      # a haste passa na frente do braço, dentro da mão
    mapa(T,['cgl.','gllg','cggb','.cb.'],ax-1,42+dy)
    for k,c in esc.items():T.p(*k,{'l':'y','g':'Y','c':'o','u':'u','X':'X'}[c])
    mapa(T,['..YY','.YY.','YYYY','.YY.','YY..','Y...'],46+sx,36+sy)
    cx,cy=acha('glad',P,quadro('glad',P),29,22,42,31);hx,hy=32+cx,21+cy;mapa(T,['.ncccgcn.','nbccggcbn'],hx+1,hy+10)
    mapa(T,['...cgllg...','..cglWWllg.','.bcglWlllg.','.bcgllllllg','nbcgllllllW','nbkkkkkkkkk','nbcgkgkgkgl','nbcgkgkgkgl','.bcgkgkgkg.','..bcggggggg','...bcccgc..'],hx,hy)
    for i in(5,8):T.p(hx+i,hy+5,'q' if not P.pisca else 'k')
    a=P.ar;T.traco([(hx+6,hy-.5),(hx+2,hy-3),(hx-2,hy-.5+(a>1)),(hx-4-(a>0),hy+4+(a>1)),(hx-4-(a>1),hy+8)],[2,3.6,4.2,3.2,1.4],lambda f,k:'X' if k<-.45 else 'u' if k<.1 or int(f*11)%4==0 else 'U' if k<.6 else 'q')
    return T
TOPO=23;CRANIO=['..ttLLL.','.ttLCCLL','.TtLCLLL','LTtLLLLL','LmtLLLLL','TTtLLLLL','.To']
# --- taverneiro: corpo do Viking -----------------------------------------------------------------------------------------
def taverneiro(P):
    """Taverneiro: ombros largos, camisa arregaçada, avental de couro, careca, barba ruiva, pano no ombro e a caneca cheia."""
    D=quadro('viking',P);cx,cy=acha('viking',P,D,39,28,47,33);dx,dy=acha('viking',P,D,36,37,42,43);mx,my=acha('viking',P,D,46,42,51,47)
    apaga(D,lambda x,y,c:y<27+cy or (y<36+cy and x>=39 and c in'cglbW' and not (x==42 and y==28+cy)))      # elmo e chifres
    apaga(D,lambda x,y,c:x<=23 or (x<=27 and c in'WlbcgKn' and 32<y<48))                                          # machado
    apaga(D,lambda x,y,c:c in'MBKmV' and x<=29 and 34<y<49 and (x<=26 or c in'MBK'))
    ox,oy=acha('viking',P,D,53,36,57,46);R=lambda x,y:math.hypot(x-48.5-ox,(y-41-oy)*1.18)                      # escudo: a borda, depois o miolo
    apaga(D,lambda x,y,c:x>=44 and R(x,y)<11.5 and (c in'gcbKn' and R(x,y)>7.4 or c in'BMK' and y<52))
    troca(D,dict(Y='A',A='o',o='r',U='m',q='T'),lambda x,y:x>=40 and 28+cy<=y<=37+cy)                          # barba ruiva
    # camisa, calça e avental
    troca(D,dict(T='l',t='W',L='W',M='g',m='g',c='l',b='g'),lambda x,y:33<=x<=43 and 31+dy<=y<=40+dy)
    troca(D,dict(U='l',q='W',u='g',o='W',O='l'),lambda x,y:x<39+cx and y>26)
    troca(D,dict(T='n',t='b',L='c',W='c',l='b',g='b',c='n'),lambda x,y:(y<51 or D[x,y] in'glWc' and y<53) and ((x<=35 and y>=42+dy and (x>=31 or y>=47+dy)) or (x>35 and y>=46+dy and (x<=46 or y>48+dy))))
    troca(D,dict(W='c',l='b',g='b',c='n'),lambda x,y:x<=35 and 45<y<53);troca(D,dict(T='n',t='b',L='c'),lambda x,y:30<=x<=35 and 43+dy<=y<51)
    apaga(D,lambda x,y,c:c in'MmBK' and y>=47+dy and 33<=x<=39+(y<51))      # a ponta da tanga do Viking
    T=veste(D)
    for y in range(41,48):                       # fresta que sobrou da alça do escudo, dentro do braço
        xs=[x for x,yy in T.d if yy==y+dy and x>=41]
        for x in range(min(xs or [0]),max(xs or [0])):
            if (x,y+dy) not in T.d:T.p(x,y+dy,'m')
    for k,c in list(T.d.items()):                # a coxa da frente é calça inteira, sem pele do Viking
        if 28<=k[0]<=33 and 43<=k[1]<52 and c in'tLT':T.d[k]='c' if c=='L' else 'b'
    mapa(T,['.m....m..','.mT..Tm..','mTTTTTTm.','mTtTTTTmM','mTtTTTTmmM','mTTTTTTmmM','mTTTTTmmmM','BBBYYBBBBB','MTTTTTTmmM','MTtTTTTmmM','MTtTmmTmmM','MTTTmBTmmM','MTTTTTTmmM','MTTTTTmmmM','MmTTTmmmM.','MmmmmmmmM.','BMMMMMMMB.'],34+dx,32+dy)
    mapa(T,['.CuCC.','CuCCuC','lCCuCC','.luCCu','..lCuC','..luC.','...l..'],31+dx,26+dy)
    # cabeça careca: o crânio, a orelha, o brilho e a proporção do Monge, um ponto mais larga; o olho é o do Viking, no lugar dele
    from vulto import olhos
    x,y=38+cx,TOPO+cy
    for q in range(29+cy,37+cy):                 # a boca e as frestas da barba, onde saíram a alça do elmo e as contas
        xs=[a for a,b in T.d if b==q and 41+cx<=a<=47+cx]
        for a in range(40+cx,max(xs or [0])):
            if (a,q) not in T.d or T.d[a,q] in'cgbl':T.p(a,q,'o' if a==40+cx else 'V')
    mapa(T,CRANIO,x,y)
    olhos(T,41+cx,27+cy,P,'u','U','T','s')
    if P.pisca:                                  # olho fechado: risco na sombra da pele, para não virar outra sobrancelha
        for q in(41,42,45):T.p(q+cx,28+cy,'m')
    for q in range(25,30):                       # o fio escuro que separa a orelha do pano do ombro
        if (37+cx,q+cy) in T.d:T.p(37+cx,q+cy,'B')
    # caneca na mão da frente
    mapa(T,['.CWC..','CWWCCl','aYYAYcg','gYAAYb.g','aYYAYb.g','gAYAAcg.','.nnnn..'],46+mx,37+my);mapa(T,['KTtt','KtLt','KTtt','KmTT'],43+mx,40+my)
    return T
# --- feirante: corpo da Clériga -------------------------------------------------------------------------------------------
def feirante(P):
    """Feirante de lenço vermelho: vestido azul, avental branco e a cesta de pães no braço."""
    D=quadro('clerig',P);cx,cy=acha('clerig',P,D,34,29,41,33);dx,dy=acha('clerig',P,D,30,42,40,50);mx,my=acha('clerig',P,D,43,37,47,39)
    apaga(D,lambda x,y,c:y<=33+cy or (x>=42 and c in'YKAuU') or (y<44+dy and c in'YAKBM' and not 33<=x<=39))
    troca(D,dict(b='X',n='X'),lambda x,y:y<42+dy);troca(D,dict(W='U',l='u',g='X',c='x',b='l',n='g',Y='u',A='X',K='X'));troca(D,dict(L='t',T='m',t='T'))
    T=veste(D)
    for y in range(35,55):                       # o cabelo saiu: fecha as frestas entre o braço e o vestido
        xs=sorted(x for x,yy in T.d if yy==y)
        for a,b in zip(xs,xs[1:]):
            if 1<b-a<=4 and y<53:
                for x in range(a+1,b):T.p(x,y,'X')
    mapa(T,['.lWWWl.','lWWWWWg'],33+dx,41+dy)
    hx,hy=32+cx,24+cy;mapa(T,['mTT.','.mTT'],hx+4,hy+9)
    mapa(T,['.vRMTtttt..','.vRMTtttt..','vRRmTtttt..','vRRmTtttT..','.vRRmTtttT.','..vRvmTTm..'],hx,hy+3)
    from vulto import olhos
    olhos(T,hx+4,hy+5,P,'i','H','m','B');T.p(hx+7,hy+8,'M')
    mapa(T,['...vRReR...','..vRReeeR..','.vRReeyeeR.','.vRyReeeRRR','vRRRRRRRRvv'],hx-1,hy-1);mapa(T,['.vR','vRe','.vR','.v.'],hx-3-(P.ar>1),hy+5+(P.ar>0));T.p(hx+6,hy+1,'y')
    x,y=40+mx,41+my      # cesta pendurada na mão, com os pães
    T.traco([(x+1,y+2),(x+2,y-2),(x+5,y-3),(x+8,y-2),(x+10,y+2)],[1.4]*5,lambda f,d:'B' if int(f*12)%3==0 else 'm')
    mapa(T,['..aCa..aCo.','.aCYYaaCYYo','aYaooCYaooo','TtTtTtTtTtT','BMMMMMMMMMB','.TmBTmBTmB.','.mTBmTBmTB.','..TmBTmBT..'],x,y);mapa(T,['uuTt.','XuttT','.TttT','..TT.'],x+2,y-5)
    return T
# --- bardo e tratadora: corpo do Arqueiro ----------------------------------------------------------------------------------
def bardo(P):
    """Bardo: boina com pena, capa curta roxa, cabelo ruivo e o alaúde no colo; a mão dedilha."""
    r=Arqueiro(P);r.tira('corda','arco','aljava','orelha')
    r.tom('capa lenco',dict(D='D',g='f',q='d',k='P'));r.tom('coxa_perto',dict(A='u',B='X',C='x'));r.tom('coxa_longe',dict(A='X',B='X',C='x'))
    r.tom('torso quadril',dict(l='A',L='Y',m='o'));r.tom('cabelo cabelo_tras',dict(a='m',b='M',c='B',d='K'));r.tom('olho_perto olho_longe',dict(K='K',D='B',G='T'));r.tom('bota_perto',dict(L='D',l='d',m='P'));r.tom('bota_longe',dict(l='d',m='P',M='P'));B=_ps.BRACO
    x,y,R=B['mira']['braco_longe'];r.px['braco_longe']={};r.poe('braco_longe',R and [''.join(RIG.get(c,c) for c in l) for l in R],x,y)
    x,y,R=B['mira']['antebraco_longe'];r.poe('antebraco_longe',[''.join(RIG.get(c,c) for c in l) for l in R],x-1,y,'torso',4.8)
    k=(0,1,1,0)[P.i%4]
    for n in('braco_perto','antebraco_perto','mao_perto'):
        x,y,R=B['encaixa'][n];r.poe(n,[''.join(RIG.get(c,c) for c in l) for l in R],x+(2 if n!='braco_perto' else 0),y+1+(k if n=='mao_perto' else 0),'torso',{'braco_perto':22,'antebraco_perto':25,'mao_perto':26}[n])
    dx,dy=r.d('torso');lx,ly=48+dx+r.DX,58+dy+r.DY;T=Tela(W,H)
    T.traco([(lx+3,ly-2),(lx+15,ly-10)],[3,2.6],lambda f,d:'B' if d<-.3 else 'm' if d<.35 else 'T');T.traco([(lx+14,ly-9),(lx+13,ly-13)],[2.8,2.6],lambda f,d:'B' if d<0 else 'm')
    for q,w in ((15,-11),(15,-13),(11,-12)):T.p(lx+q,ly+w,'Y')
    T.bola((lx,ly+.6),5.2,lambda u,w:'K' if u*u+w*w>.76 else 'V' if u<-.5 or w>.5 else 'r' if w<-.2 and u>-.35 else 's',ry=4.7);T.bola((lx+2.4,ly),1.7,'K')
    for i in range(-3,13):T.p(lx+i,round(ly+.6-(i+3)*.66),'C' if i%2 else 'L')
    r.livre('alaude',23,T);x,y,_=B['mira']['mao_longe'];r.poe('mao_longe',['.tL.','tLLt','.LLT'],58,50,'torso',24)
    r.poe('boina',['....ffFFFf....','..DffFFpFFFf..','.DDffFFFFFFFf.','.dDDffffffffff','..YoYYYoYYYoY.'],40,34,'cabeca',23)
    dx,dy=r.d('cabeca');T=Tela(W,H);a=P.ar;hx,hy=41+dx+r.DX,37+dy+r.DY;T.traco([(hx+3,hy-1),(hx,hy-4),(hx-4,hy-4+(a>1))],[1.4,2.6,1.2],lambda f,d:'u' if d>.2 else 'q');r.livre('pena',22.8,T)
    return r.tela()
def tratadora(P):
    """Tratadora de dinossauros: chapéu de aba com pena, trança ruiva comprida, colete de couro e o laço na mão."""
    r=Arqueiro(P);an=P.modo=='anda';r.tira('corda','arco','aljava','capa','orelha','lenco')
    A=dict(G='g',g='c',D='c',q='b',k='n');r.tom('braco_perto',A);r.tom('braco_longe',dict(A,G='c',g='c',D='b',q='n'))
    r.poe('torso',['MmTmgcmTmMB','MmTmcgmTTmB','MmTTmcmTTmB','BmTTmbmTmMB','BmmTmbmTmMB','.BmTmcmmMB.','.BmTmcmmMB.','.BmmmbmmMB.','.BMmmbmMMB.'],42,48);r.tom('cinto',dict(L='M',l='M',m='B',w='Y',v='o'))
    r.poe('quadril',['MmTTmMmTTmMB','MmTmmMMmTmMB','BmTmMBBMmmMB','.BmMB..BMmB.'],42,58,'quadril')
    r.tom('coxa_perto',dict(A='c',B='b',C='n'));r.tom('coxa_longe',dict(A='b',B='n',C='N'))
    r.tom('bota_perto',dict(L='m',l='M',m='B'));r.tom('bota_longe',dict(l='M',m='B',M='K'))
    r.poe('gola',['..bgg.gcb...','..ncgggcn...'],42,46,'torso',15);r.tom('pescoco',dict(d='s'));r.tom('cabeca mao_perto mao_longe antebraco_perto antebraco_longe',dict(S='t',s='T',t='m',H='L'))
    r.tom('antebraco_perto antebraco_longe',dict(S='t',s='T',t='m',L='M',l='M',m='B'))
    dx,dy=r.d('cabeca');T=Tela(W,H);x,y=43+dx+r.DX,43+dy+r.DY;c=(0,0,1,1,1,1,0,0)[int(P.onda*8)%8];b=2 if an else 0
    for j in range(18):                          # trança: nó sim, nó não
        d=round(j/17*(c+b)+j*.16);w=4 if j<12 else 3 if j<16 else 2
        for i in range(w):T.p(x-d+i-1,y+j,'V' if (i+j)%4==0 else 'G' if i==0 else 'r' if i<w-1 else 's')
        if j==14:
            for i in range(w):T.p(x-d+i-1,y+j,'Y')
    r.livre('cabelo_tras',22.6,T);r.tom('olho_perto olho_longe',dict(K='K',D='X',G='U'))
    r.poe('chapeu',['.....mTTTm.....','....mTTtTTm....','....mTTTTTm....','....vRRReRR....','BMmmmTTTTTTTTm.','.BBMMmmmmmmmMMB'],39,32,'cabeca',23);r.poe('pena',['..z.','.qU.','.Uu.','.u..'],41,30,'cabeca',22.9)
    x,y=r.mao();x,y=round(x),round(y);T=Tela(W,H);mapa(T,['..YYYa..','.YaBBaa.','YaBYaBao','YBYaaoBo','aBa..oBo','aBa..oBo','aBoaooBm','oaBooBam','.oaBBao.','..ooom..'],x-3,min(y-1,CH-11))
    r.livre('laco',4.4,T);return r.tela()
from heroi import _ps
VESTIDOS=dict(marujo=marujo,samurai=samurai,robo=robo,guarda=guarda,taverneiro=taverneiro,feirante=feirante,bardo=bardo,tratadora=tratadora)
from vestidos2 import mercador,varredor,crianca
VESTIDOS.update(mercador=mercador,varredor=varredor,crianca=crianca)
