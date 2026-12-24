# Os mundos das quests (24/12/2026): o que se vê do outro lado de cada ruptura. Aqui mora o que serve a todos; cada mundo tem o seu script
# (gosma.py, vale.py, pedra.py, teatro.py, arena.py, mar.py, luas.py), com três trechos. O primeiro trecho de toda quest é um lugar que o jogo já tem,
# perto de onde a ruptura abriu; os três seguintes são do mundo novo, e o último é a casa do chefe.
# Regra de cada trecho: marcos só dele, um miolo de chão calmo para ler o golpe, e um cristal da emenda numa das pontas (é por ali que se volta).
from ruptura import *
def paletas(**k):return {a:pal(b) for a,b in k.items()}
def abre(chave,fundo_,baixo,ceu_,camadas,piso,pedra,seed,elev,crista_=None,mato=None,nev=None):
    """começa um trecho: céu, planos de trás, chão e a margem. camadas=[(nome, imagem, fração, y, deriva)]; nome com * serve aos três trechos do mundo"""
    c=Passagem(chave,fundo_,baixo);c.camada('*ceu',ceu_,.16,-ceu_.shape[0])
    for q in camadas:
        if q[0]=='n':c.nevoa(*q[1:]);continue
        nome,a,f,y,*r=q;c.camada(nome,a,f,y,*r)
    c.terra=piso;corte(c.terra,170+BARRA,pedra[:6],baixo,seed+62)
    yb,_=nossa_margem(c,[],seed+64,None,elevacoes=elev,limiar=-5,lasca=(pedra,12,mato if mato is not None else pedra[4:]))
    if crista_:luz_na_crista(c,yb,crista_,.4)
    sombra_da_frente(c.terra,-BARRA,.32,128,44);c.yb=yb;c.solo();return c
def fecha(c,sons,frente=None,nev=None,brilho=None,rasteiro=None,solta_=(),manchas=None):
    """as últimas camadas: sombra e luz passando no chão, primeiro plano escuro, névoa da frente e o que voa solto"""
    a,b=manchas or ('0a0a16','ffffff');c.manchas(-2,176,a,.20,-52,161,64,.48,0)
    if b:c.manchas(-110,280,b,.05,40,162,32,.56)
    if rasteiro:c.camada('po_rasteiro',rajadas(1024,176,164,rasteiro,.26),1.,0,74,.16)
    if frente:c.camada('rodape',rodape_de(1700,48,171,frente[0],frente[1]),1.12,142,0,1,frente=True)
    if nev:c.nevoa(1.05,14,160,nev,.10,-16,185,frente=True);c.nevoa(1.0,-96,110,brilho or nev,.10,12,187,frente=True)
    for q in solta_:c.solta(*q)
    c.sons=sons;return enxuga(c)
def arruma(c):
    """depois da última peça: grava o plano parado com a sombra do pé de cada uma"""
    c.fecha();sombra_do_pe(c);c.pecas_fixas()
def beira(c,seed,p,n=46,baixa=lambda x:False,tam=(14,30),extra=None):
    """a linha do horizonte de ponta a ponta: pedra solta em cima dela, para o chão nunca encostar no céu"""
    r=random.Random(seed)
    for k in range(n):
        X=int(-120+(k+r.uniform(.15,.85))*2290/n);w=int(tam[0]+tam[1]*r.random()**1.7);b=baixa(X);w=min(w,22) if b else w
        a=extra(r,k,w) if extra and k%3==1 and not b else pedregulho(w,min(11,int(w*.42)+4) if b else int(w*r.uniform(.32,.50))+4,seed+k*3,p,None,max(7,w*.4),3.4);c.poe(a,X,r.randrange(3,7) if b else r.randrange(1,6) if k%2 else r.randrange(5,12),False)
def saidas(c,seed,lados=(-1,1),forte=1):
    """a emenda nas pontas do trecho: por onde se entrou e para onde se segue"""
    for s_ in lados:
        x=(lambda q:q) if s_<0 else (lambda q:2048-q);v=lambda a:recorta(a if s_<0 else vira(a))
        c.poe(v(cacho(78,104,seed+3+(s_>0)*40,5)),x(-38),9);c.poe(v(cristal_so(52,seed+7+(s_>0)*4,parte=.24)),x(24),13);c.poe(v(cristal_caido(28,seed+11)),x(54),17)
        c.LZ+=[[x(-10),0,100,'#6a34b4'],[x(0),70,130,'#5a30a0',.28]]
def lajes_do_mundo(seed,p,tam=(52,96),alto=(44,62),amb=.50,dif=.44,mancha=.11,fraco=.34,junta=1.5,tons=.11,torto=20,achata=(.34,.54)):
    """chão de lajes tortas de uma pedra só, calmo no meio e marcado nas beiras"""
    W,H=LARG,CHAO+BARRA;Y=funduras(H,*achata);r=np.random.RandomState(seed);S=[];y=-60.
    while y<float(Y[-1])+90:
        x=-60.+r.rand()*60
        while x<W+90:S.append((x+(r.rand()-.5)*34,y+(r.rand()-.5)*30));x+=r.uniform(*tam)
        y+=r.uniform(*alto)
    P=np.array(S);yy,xx=grade(W,H);V=np.broadcast_to(Y[:,None],(H,W));wx=(fbm(W,H,34,16,seed+1,3)-.5)*torto;wy=(fbm(W,H,34,16,seed+2,3)-.5)*torto*.9
    d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),(V+wy).ravel()],1),k=2);d=d.reshape(H,W,2);i=i.reshape(H,W,2)[...,0];f=d[...,1]-d[...,0];n=len(P);dx=xx-P[i,0];dy=V-P[i,1];a=r.rand(n)*6.28
    Z=(dx*np.cos(a)[i]+dy*np.sin(a)[i])/100*5+(r.rand(n)[i]-.5)*5+(fbm(W,H,20,8,seed+5,3)-.5)*3.6-3.4*np.exp(-f/2.);J=(f<junta)&(ruido(W,H,40,20,seed+7)>.16)
    return pinta_piso(Z,p,seed,amb=amb,dif=dif,forca=calmaria(seed=seed+6,fraco=fraco),mancha=mancha,tom=(r.rand(n)[i]-.5)*tons,junta=J),f,i
def terra_solta(seed,p,amb=.52,dif=.40,mancha=.16,onda_=0.,fraco=.40,passo=26,grao=.05):
    """chão de areia, limo ou terra: ondas largas e grão, sem junta. onda_: força das rugas do vento ou da maré"""
    W,H=LARG,CHAO+BARRA;yy,xx=grade(W,H);Y=np.broadcast_to(funduras(H,.34,.54)[:,None],(H,W));Z=(fbm(W,H,90,26,seed,4)-.5)*16+(fbm(W,H,18,7,seed+1,3)-.5)*4.4
    if onda_:g=(fbm(W,H,120,44,seed+2,3)-.5)*70;Z=Z+onda_*np.abs(np.sin((Y+g+xx*.10)*math.pi/passo))**.6*(.45+.9*fbm(W,H,90,40,seed+3,2))
    return pinta_piso(Z,p,seed,amb=amb,dif=dif,forca=calmaria(seed=seed+6,fraco=fraco),mancha=mancha,grao=grao)
def manchas_no_chao(o,seed,L,dens=.5):
    """máscara de poças de beira solta no chão. L=[(x do mapa, y, meia largura, meia altura)]"""
    H,W=o.shape[:2];yy,xx=grade(W,H);n=(fbm(W,H,26,12,seed,3)-.5);m=np.zeros((H,W),bool)
    for x,y,a,b in L:m|=((xx-MARGEM-x)/a)**2+((yy-BARRA-y)/b)**2+n*2*dens<1
    return m&(o[...,3]>0)
def de_modo(a,f):
    """aplica f em cada quadro de uma folha e devolve a folha"""
    return np.concatenate([f(q) for q in a],1)
