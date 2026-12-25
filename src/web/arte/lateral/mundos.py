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
# ---------- a segunda mão (25/12/2026) ----------
# O dono achou os mapas das quests fora do padrão, e estavam: chão de uma textura só, corte reto no horizonte, fundo de poucas camadas e a mesma luz
# nos três trechos. Daqui para baixo mora o jeito de Cnossos, do Cursed e das Harpias, para os mundos usarem igual: piso de dois ou três materiais com
# coisa caída em cima, margem que sobe em lombadas, sombra comprida, mato que o vento mexe, moldura escura em cima e na frente.
import pecas as PC,cnossos as CN
from cnossos import Sitio,Noite,soltas,bancos,arbusto,capim_da_frente,galhos_do_alto,rodape_ruina
from pecas import pavimento,sombra_longa,deita_sombras,listras,rochedos,pisado,hera,gasta,cresce,luz_,recorte_de_sol,pocas_rasas,sebe
def piso_de(c,seed,p,terra_,meia=52,centro=92,solta=26,abre=(),falta=.06,mato=None,mistura=.0,**k):
    """as lajes de Cnossos numa pedra nova: acabam uma a uma na terra. mato: paleta do capim que tomou parte da terra. Devolve a máscara das lajes"""
    c.terra,T=pavimento(LARG,CHAO+BARRA,seed,p,terra_,centro=centro+BARRA,meia=meia,solta=solta,abre=abre,falta=falta,**k)
    if mato is not None:
        m=~T&(fbm(LARG,CHAO+BARRA,64,20,seed+61,3)>1-mistura);m=nd.median_filter(m,5);q=relva(LARG,CHAO+BARRA,mato,seed+63,.4);c.terra[m,:3]=mato[np.clip(q,0,len(mato)-1)][m];franja(c.terra,~m&~T,mato,seed+65,(2,6),.6)
    return T
def margem_de(c,seed,p,elev,mato,fundo_,corte_=None,luz=None,limiar=-6,alto=9):
    """a beira de baixo e a de trás: o chão sobe em lombadas com a pedra aparecendo na crista. Devolve (linha do chão, onde é crista)"""
    corte(c.terra,170+BARRA,corte_ if corte_ is not None else p[:7],fundo_,seed+62);yb,cr=nossa_margem(c,[],seed+64,None,elevacoes=elev,limiar=limiar,lasca=(p[1:],alto,mato[2:]))
    if luz:luz_na_crista(c,yb,luz,.45)
    c.yb=yb;c.cr=cr;return yb,cr
def assenta_tudo(c,seed,mato,noite=None,depois=()):
    """fecha o que está em pé: sombras compridas, capim na crista e a ordem dos planos"""
    c.fecha();deita_sombras(c)
    if noite:c.anoitece(*noite)
    sombra_da_frente(c.terra,-BARRA,.30);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,c.yb,c.cr,[junco(8+i*2,seed+i,mato,None,6,14) for i in range(3)],seed+1,(7,17));c.im['plano']=c.plano
    for f in depois:f()
    ordena(c,c.ga,c.gb,c.gc)
def moldura(c,seed,mato,rod,sombra_=('241c24',.28),sol=None,capim_=(8,.8),n=90,po=None,folhas=None,frente_=True,rodape_=None,noite=None):
    """capim vivo, nuvem passando, primeiro plano escuro e o que voa solto"""
    miudos(c,seed,mato,c.yb,lambda x:not any(abs(x-a)<l for a,l,_ in c.ocup),n=n,alto=16,alt=(2,capim_[0]),dens=capim_[1]);f=c.f;cp=f.pop(next(i for i,o in enumerate(f) if o[0]=='f' and o[1]=='capim'));f.insert(next(i for i,o in enumerate(f) if o[0]=='i' and o[1]=='plano'),cp);f.append(f.pop(next(i for i,o in enumerate(f) if o is c.gc.o)))
    if c.FG:c.op('h',c.FG)
    if c.LZ:c.op('l',c.LZ)
    if sombra_:c.manchas(4,164,sombra_[0],sombra_[1],15,seed+3,64,.50,0)
    if sol:c.manchas(4,164,sol[0],sol[1],2.5,seed+7,64,.54)
    rd=rodape_ if rodape_ is not None else rodape_ruina(1700,seed+5,rod);c.camada('rodape',rd if noite is None else luz_(rd,noite),1.2,130,frente=True)
    if frente_:capim_da_frente(c,seed+15,rod)
    if folhas:c.solta('folha',14,[list(q) for q in folhas],-60,152)
    if po:c.solta('poeira',44,list(po),-100,140)
def cacos(seed,p,n=6,tam=(10,22),contorno=None):
    """lascas e pedaços que caíram: blocos pequenos, cada um virado para um lado"""
    r=random.Random(seed);return [recorta(PC.bloco(r.randrange(*tam),r.randrange(7,12),seed+k*3,p[:7],r.choice((-18,-9,6,14,24)))) for k in range(n)]
def desgasta(a,seed,forca=.42,trincas=5,limo=None,q=.62,cores=40):
    """tira a cara de peça nova: manchas largas de luz, poeira miúda, lascas com o fio aceso embaixo e rachaduras. limo: paleta do musgo que nasce nas quinas"""
    o=np.pad(a,((3,0),(2,2),(0,0)));h,w=o.shape[:2];m=o[...,3]>127;d=nd.distance_transform_edt(m);n=(fbm(w,h,24,18,seed,3)-.5)*1.1+(fbm(w,h,5,4,seed+1,2)-.5)*.9;k=np.round(np.clip(1+n*forca,.60,1.30)*9)/9;z=m&(d>1.4);o[z,:3]=np.clip(o[z,:3]*k[z][:,None],0,255)
    f=z&(fbm(w,h,8,6,seed+3,3)>.69)&(d>2.4);f=nd.binary_opening(f);o[f,:3]=(o[f,:3]*.64).astype(np.uint8);b=np.roll(f,1,0)&~f&z;o[b,:3]=np.clip(o[b,:3]*1.22+10,0,255).astype(np.uint8)
    y=o[z][:,:3].astype(float);l=y@np.array([.3,.59,.11]);qs=[np.median(y[(l>=np.percentile(l,i*20))&(l<=np.percentile(l,i*20+20))],0) for i in range(5)] if len(l)>40 else [np.array([30,30,30])]*5;P=np.array([qs[0]*.45,*qs]).clip(0,255).astype(np.uint8);trinca(o,seed+5,P,trincas,comp=(8,26))
    if limo is not None:hera(o,seed+7,limo,q,(3,16))
    return indexa(recorta(o),cores)
def galhos(c,L,p,seed,**k):
    """moldura de folhas no alto. L=[(x da faixa, largura, altura, lado)]: o galho anda 1,15 vez a câmera: com um marco no meio da tela, o galho x passa por cima dele quando o marco está em x-352 ou em x+952 da faixa; escolher x que não caia em marco"""
    galhos_do_alto(c,tuple((int(x*1.15),w,h,l) for x,w,h,l in L),p,seed,**k)
def deitada(a,seed,f=.55,enterra=.22):
    """coisa caída no chão, vista de cima para baixo: achata, vira de lado e perde uma beira para a areia"""
    r=random.Random(seed);a=recorta(PC.deita(a,r.choice((-70,-40,35,60,100))));h,w=a.shape[:2];H=max(4,int(h*f));o=np.array(Image.fromarray(a).resize((w,H),0));yy,xx=grade(w,H);o[(yy>H*(1-enterra)+(ruido(w,H,5,3,seed)-.5)*4)]=0;return recorta(contorna(recorta(o),'2a1c1c'))
def arcos_quebrados(w,h,seed,p,L,verde=None):
    """arcos de alvenaria desabados, para o fundo; cada fiada para numa pedra, então a beira é dentada e nunca uma reta. L=[(x do meio, largura, altura, quanto abre)]"""
    o=vazio(w,h);R_=random.Random(seed)
    for q,(x,l,a_,ab) in enumerate(L):
        W=l+30;yy,xx=grade(W,h);cx=W/2;f_=((h-1-yy[:,0])//12).astype(int);nf_=int(f_.max())+1;g_=np.random.RandomState(seed*7+q);alto_=np.arange(nf_)/max(1,nf_-1);E_=[((g_.rand(nf_)*(4+9*alto_)+(g_.rand(nf_)<.22)*8*alto_))[f_][:,None] for _ in (0,1)];xx=xx+((g_.rand(nf_)-.5)*7)[f_][:,None]*(yy<h-10);d=((xx-cx)/(l*.5*ab))**2+(np.minimum(0,yy-(h-a_*.56))/(a_*.33))**2;m=(xx>cx-l/2-2+E_[0])&(xx<cx+l/2+2-E_[1])&(yy>h-a_+a_*.10*np.abs((xx-cx)/(l/2))**2*3)&~(d<1);m&=~((fbm(W,h,60,50,seed+q,3)>.58)&(yy<h-a_*.42));lb_,_=nd.label(m);pe_=np.unique(lb_[-3:]);m&=np.isin(lb_,pe_[pe_>0])   # pedaço sem pé no chão não fica no ar
        a=alvenaria(m,seed+q,p,(11,17),(20,40),.24,2.6,0,.03)
        if verde is not None:hera(a,seed+q,verde,.5,(6,34))
        base(o,a,x,h+2,True)
    return o
def beirada(a,seed,n=16,fiada=9):
    """a ponta do muro não é um corte: cada fiada para numa pedra, mais recuada em cima, e a que sobrou pega sombra"""
    a=recorta(a).copy();h,w=a.shape[:2];r=random.Random(seed);xx=np.arange(w)
    for lado in (0,1):
        for k in range(h//fiada+1):
            y0=h-(k+1)*fiada;c=int(r.uniform(0,n)*(.35+.65*k*fiada/h));m=(xx<c) if lado==0 else (xx>=w-c);s=a[max(0,y0):y0+fiada];s[:,m]=0
            e=(xx>=c)&(xx<c+2) if lado==0 else (xx<w-c)&(xx>=w-c-2);s[:,e,:3]=(s[:,e,:3]*.55).astype(np.uint8)
    return recorta(a)
