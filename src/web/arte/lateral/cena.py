# Monta e exporta um trecho da visão lateral. Um trecho é feito de camadas (cada uma anda numa fração da câmera),
# do chão, do plano (o que está em pé atrás de quem anda) e do que passa na frente. O mesmo registro serve para a
# prévia em Python (vista) e para o jogo (lateral-cenas.js lê os números; a arte vai em webp sem perdas).
import base64,io
from pincel import *
from PIL import features
class Cena:
    def __init__(s,chave,fundo,baixo,seed=1):
        s.chave=chave;s.fundo=fundo;s.baixo=baixo;s.seed=seed;s.camadas=[];s.plano=vazio(LARG,HOR+28);s.chao=None
        s.frente=[];s.alto=None;s.rodape=None;s.vida={};s.fila=[];s.fogos_=[]
    def camada(s,nome,img,f,y=None,deriva=0,alfa=1): s.camadas.append(dict(nome=nome,img=img,f=f,y=-img.shape[0] if y is None else y,deriva=deriva,alfa=alfa))
    # x em px do mapa (0 a 2048; as margens vão de -144 a 2192); dy = quanto o pé entra no chão
    def poe(s,img,x,dy=3,sombra=True,k=.6): s.fila.append((dy,len(s.fila),img,x+MARGEM,sombra,k))
    def fecha(s,mato=None):
        for dy,_,img,x,so,k in sorted(s.fila,key=lambda q:q[:2]):
            base(s.plano,img,x,HOR+dy)
            if so and s.chao is not None:
                l=(img[-4:,:,3]>0).any(0).nonzero()[0];c=x-img.shape[1]//2+(l.min()+l.max())/2;larg=min(74,max(8,(l.max()-l.min())*.58+4));sombra(s.chao,c+3,dy+1,larg,min(8,max(3,larg*.16)),k)
        s.fila=[]
        if mato is not None: cola(s.plano,mato,0,HOR+8-mato.shape[0])
    def vista(s,cx,vw=558,vh=290,gente=(),t=0,dy=0):
        """o que a tela mostra com a câmera em cx (px do mapa)"""
        yh=int(round(vh*.4))-dy;o=vazio(vw,vh);o[...,:3]=pal(s.fundo)[0];o[...,3]=255;o[min(vh,max(0,yh+CHAO-1)):,:,:3]=pal(s.baixo)[0]
        for c in s.camadas:
            i=c['img'];w=i.shape[1];x=int(round(-(cx+130)*c['f']+t*c['deriva']))%w-w
            while x<vw:
                if c['alfa']<1:
                    tmp=o.copy();cola(tmp,i,x,yh+c['y']);o[...,:3]=(o[...,:3]*(1-c['alfa'])+tmp[...,:3]*c['alfa']).astype(np.uint8)
                else: cola(o,i,x,yh+c['y'])
                x+=w
        cola(o,s.chao,-cx-MARGEM,yh);cola(o,s.plano,-cx-MARGEM,yh-HOR)
        for n,a,q,x,y,r in s.fogos_: base(o,a[:,:a.shape[1]//q],x-cx,yh+y)
        for g,x,y in gente: base(o,g,x-cx,yh+y)
        for i,x,y in s.frente: cola(o,i,x-cx,yh+y)
        if s.rodape is not None:
            i=s.rodape;x=int(round(-(cx+130)*1.2))%i.shape[1]-i.shape[1]
            while x<vw: cola(o,i,x,yh+142);x+=i.shape[1]
        if s.alto is not None:
            i=s.alto;x=int(round(-(cx+130)*1.15))%i.shape[1]-i.shape[1]
            while x<vw: cola(o,i,x,0);x+=i.shape[1]
        return o
    def tira(s,gente=()):
        """o trecho inteiro, com as margens, numa imagem só"""
        return s.vista(-130,2308,290,gente)
def gente():
    r=np.array(Image.open('/home/claude/work/mapas/regua.png').convert('RGBA'));r[...,3]=np.where(r[...,3]>200,255,0)
    return [recorta(r[:,a:b]) for a,b in ((0,60),(62,118),(125,175),(190,230),(235,300),(300,370))]
def uri(a):
    b=io.BytesIO();pil(a).save(b,'WEBP',lossless=True,quality=100,method=6,exact=False)
    # WebP com menos de 30 bytes (imagem toda vazia) não abre no Safari/WebKit, e a cena inteira ficava sem arte: nesse caso, PNG.
    if len(b.getvalue())<30:b=io.BytesIO();pil(a).save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
    return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def exporta(mapa,cenas,extra={},nota=''):
    arte={k:uri(v) for k,v in extra.items()};dados={}
    for c in cenas:
        d=dict(fundo='#'+c.fundo,baixo='#'+c.baixo,camadas=[],frente=[],vida=c.vida)
        for l in c.camadas:
            n=c.chave+'_'+l['nome'] if not l['nome'].startswith('*') else mapa+'_'+l['nome'][1:]
            arte.setdefault(n,None);arte[n]=arte[n] or uri(l['img']);d['camadas'].append([n,l['f'],l['y'],l['deriva'],l['alfa']])
        for n,i in (('chao',c.chao),('plano',c.plano),('rodape',c.rodape),('alto',c.alto)):
            if i is not None:arte[c.chave+'_'+n]=uri(i);d[n]=c.chave+'_'+n
        for j,(i,x,y) in enumerate(c.frente):arte[c.chave+'_f%d'%j]=uri(i);d['frente'].append([c.chave+'_f%d'%j,x,y])
        for n,a,q,x,y,r in c.fogos_: arte[mapa+'_'+n]=uri(a);d['vida'].setdefault('fogos',[]).append([mapa+'_'+n,q,x,y,r])
        dados[c.chave]=d
    N='LATERAL_'+mapa.upper();arq=WEB+'/lateral-arte-'+mapa+'.js'
    open(arq,'w',encoding='utf8').write('// '+nota+'\n// Gerado por arte/lateral/'+mapa+'.py. Não editar à mão.\nconst '+N+'='+json.dumps(dict(arte=arte,cenas=dados),separators=(',',':'))+';\n')
    print(arq,sum(len(v) for v in arte.values())//1024,'KB',{k:len(v)//1024 for k,v in arte.items()})

def bruma(w,h,seed,cor,cheia=.5):
    """névoa rasteira: faixas compridas em pontilhado, para usar com transparência"""
    n=fbm(w,h,130,9,seed,3,True);y=np.arange(h)[:,None]/h;t=n+np.sin(np.pi*y)*.42-.62+cheia*.3;o=vazio(w,h);m=t+(bay(h,w)-.5)*.10>.12;o[m,:3]=pal(cor)[0];o[m,3]=255;return o
def rodape(w,seed,p,h=48,dens=1.5,extra=None):
    """primeiro plano escuro na beira de baixo: capim alto em silhueta, com respiros"""
    o=vazio(w,h);cola(o,capim(w,h-10,seed+1,p,dens,(7,h-18),.7,70),0,0)
    r=random.Random(seed)
    for e in (extra or []): base(o,e[0],e[1],h+e[2],True)
    return o
# ---------- fundo ----------
def nuvens(w,h,seed,p,n=9):
    """nuvens gordas de noite, de tamanhos bem diferentes, com a borda de cima acesa pela lua. Repete na largura.
       Bolinha solta sai: em fila ela vira colar de contas ou um risco escuro no céu"""
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        W=r.randrange(96,250);H=r.randrange(24,44) if k%2 else r.randrange(16,26);c=cumulo(W,int(H*1.3),seed*7+k,p,luz=(.2,-.95),n=int(W/6),chato=.4,teto=.8)
        l,q=nd.label(c[...,3]>0);a=nd.sum(c[...,3]>0,l,range(1,q+1)) if q else [];c[np.isin(l,[i+1 for i in range(q) if a[i]<max(170,max(a)*.3)])]=0;c=recorta(c)[:h]
        cola(o,c,int((k+r.random()*.6)*w/n),int(r.random()*(h-c.shape[0])),True)
    return o
def mata(w,h,seed,cor,f,lista,n,grupos=5,abre=.55,desce=8):
    """árvores do atlas em grupos, com clareiras entre eles, puxadas para a cor do ar. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h);L=[];g=w/grupos
    for k in range(n): q=r.randrange(grupos);L.append((r.random(),(q+.5+(r.random()+r.random()-1)*abre)*g))
    for z,x in sorted(L):
        a=r.choice(lista);a=peca(a) if isinstance(a,str) else a;a=vira(a) if r.random()<.5 else a;base(o,nevoa(a,cor,f),x,h-int((1-z)*desce)+desce,True)
    return o
def colina(w,h,seed,p,alt=.6,d=170):
    a=h*(1-alt)+(linha(w,d,seed,3,True,.45)-.5)*h*alt*1.2;yy=np.arange(h)[:,None];m=yy>=a;t=.75-(yy-a)/h*.75+(fbm(w,h,30,7,seed+1,3,True)-.5)*.7;return tinta(t,p,.5,m)


def escarpa(mask,seed,p,beira=5,larg=8,desce=.55,contorno=True,some=None):
    """paredão natural em colunas, como a beira das ilhas e do Estige: topo aceso, estrias e pé escuro.
       some=(cor, começo 0..1): o pé se desmancha na cor do ar"""
    H,W=mask.shape;yy=np.arange(H)[:,None];topo=np.where(mask.any(0),mask.argmax(0),H);prof=yy-topo
    e=ruido(W,H,larg,larg*6,seed)*.6+ruido(W,H,larg*.45,larg*2.6,seed+1)*.4;v=1-np.abs(2*e-1)
    alt=np.maximum(20,nd.uniform_filter1d((mask.sum(0)).astype(float),25))
    t=.30+.62*(e-.5)*1.5+.34*v-.2-desce*np.clip(prof/alt,0,1)*.62+.32*np.exp(-np.maximum(0,prof-beira)/9.)+(ruido(W,H,60,40,seed+2)-.5)*.35
    t=np.where(prof<beira+3*ruido(W,2,7,2,seed+3)[0],.80+.35*(ruido(W,H,6,4,seed+4)-.5)-.05*prof,t)
    n=len(p);k=limpa(np.clip(t*n,0,n-1).astype(int),2);o=vazio(W,H);o[mask,:3]=p[k[mask]];o[mask,3]=255
    if contorno:
        b=mask&~nd.binary_erosion(np.pad(mask,1,mode='edge'))[1:-1,1:-1];o[b,:3]=p[0]
    if some:
        f=np.clip((yy/H-some[1])/(1-some[1]),0,1)+(bay(H,W)-.5)*.2;q=(np.floor(np.clip(f,0,.999)*5)/4)[...,None];o[...,:3]=np.where(mask[...,None],o[...,:3]*(1-q)+pal(some[0])[0]*q,0).astype(np.uint8)
    return o
def ilha(w,h,seed,p_rocha,p_mato,grama=7):
    """ilha no céu: tampo de mato e rocha que afina para baixo em pontas"""
    u=np.arange(w)/(w-1);topo=(linha(w,30,seed,3)-.5)*8+6;fundo=np.sin(np.pi*np.clip(u,.0,1))**1.25*(h-14)*(.45+.95*linha(w,20,seed+1,3,g=.7))+9
    yy=np.arange(h)[:,None];m=(yy>=topo)&(yy<np.minimum(h,topo+fundo))&(np.sin(np.pi*u)>.04);o=escarpa(m,seed,p_rocha,4,6,.75)
    g=m&(yy<topo+grama*(.5+ruido(w,2,5,2,seed+5)[0]));t=.75-(yy-topo)/grama*.6+(ruido(w,h,5,3,seed+6)-.5)*.5;o[g]=tinta(t,p_mato,.3)[g];b=m&(yy<topo+1);o[b,:3]=p_mato[0];return o
def massa(w,h,partes,seed,p,tam=(16,30),dens=1.0,escurece=.0):
    """copa grande: tufos de folhagem de cima para baixo dentro de elipses partes=[(cx,cy,rx,ry)]; os de baixo ficam na sombra"""
    r=random.Random(seed);o=vazio(w,h);L=[]
    for cx,cy,rx,ry in partes:
        for _ in range(int(rx*ry/(tam[0]*tam[1])*5.5)):
            a=r.random()*6.283;q=r.random()**.5;L.append((cy+math.sin(a)*q*ry,cx+math.cos(a)*q*rx,(math.cos(a)*q*-.35+math.sin(a)*q*-.75)))
    L.sort()
    for i,(y,x,l) in enumerate(L):
        R=tam[0]+(tam[1]-tam[0])*r.random();folhagem(o,x,y,R,R*.62,p,seed+i,dens=dens,base_t=l*.24-escurece)
    return o
def raios(w,h,seed,cor,n=7,incl=.55):
    """feixes de luz entre as copas, em faixas cheias; usar com transparência baixa"""
    r=random.Random(seed);o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w]
    for i in range(n):
        x=(i+r.random()*.6)*w/n;l=r.randrange(9,34);d=(xx+yy*incl-x-l*.5)%w;m=(d<l*(.7+.6*yy/h))&(yy+(bay(h,w)-.5)*70<h*(.55+.4*r.random()));o[m,:3]=pal(cor)[0];o[m,3]=255
    return o
# ---------- entrada de dungeon ----------
def poligono(w,h,pts):
    from PIL import ImageDraw
    i=Image.new('L',(w,h),0);ImageDraw.Draw(i).polygon([tuple(p) for p in pts],fill=255);return np.array(i)>0
def quebra(m,seed,a=7,d=16):
    """entorta a borda de uma máscara com ruído, para não ficar reta"""
    H,W=m.shape;wx=((fbm(W,H,d,d,seed,3,g=.6)-.5)*2*a).astype(int);wy=((fbm(W,H,d,d,seed+1,3,g=.6)-.5)*2*a).astype(int);yy,xx=np.mgrid[0:H,0:W]
    return m[np.clip(yy+wy,0,H-1),np.clip(xx+wx,0,W-1)]
BOCA_L=354
def lago(w,h,seed,p,brilho=None):
    """lâmina de água vista de lado: faixas deitadas, mais claras ao longe, com beira irregular. brilho=(x, cor) põe o reflexo"""
    yy=np.arange(h)[:,None]/h;t=.72-.62*yy+(fbm(w,h,60,2.2,seed,3)-.5)*.8;o=tinta(t,p,.45);xx=np.arange(w)
    if brilho:
        x0,cor=brilho;l=(6+16*yy)*(.6+.9*ruido(w,h,30,1.4,seed+4));k=np.abs(xx-x0)<l;k&=ruido(w,h,16,1.3,seed+5)>.42;o[k,:3]=pal(cor)[0]
    fim=np.minimum(xx,w-1-xx);cort=fim<(1-yy)*0+18*(1-yy*0)*ruido(w,h,20,3,seed+6)+(.5+yy*.0)*4;o[cort,3]=0;return o
def boca(seed,p,escuro_='0a0a16',musgo=None,tam=26,topo=((0,8),(26,-30),(60,-74),(96,-128),(150,-176),(220,-214),(354,-250)),vao=((116,18),(120,-26),(136,-62),(166,-84),(214,-90),(354,-78)),chao_=((116,18),(150,90),(196,206)),jamba=((354,-24),(318,-8),(292,30),(262,78),(240,130),(214,190),(206,224)),p_dentro=None,p_frente=None,agua=None,fechada=False,dentes=9,volume=.5):
    """boca de caverna no fim direito do trecho (espelhar para a esquerda). A rocha sobe para fora da tela, o vão engole o
    chão e a rocha da frente passa por cima de quem entra. Devolve (atrás, frente), ambos BOCA_L x (HOR+CHAO)."""
    W=BOCA_L;H=HOR+CHAO;t=lambda L:[(x,y+HOR) for x,y in L]
    m=quebra(poligono(W,H,t(topo)+[(W,HOR+14),(0,HOR+14)]),seed,8,18);m[:, -10:]|=False
    v=quebra(poligono(W,H,t(vao)+[(W,H)]+[(chao_[-1][0],H)]+t(reversed(chao_))),seed+3,6,20)
    a=rocha(m,seed,p,tam,musgo=musgo,volume=volume);esc=pal(escuro_)[0]
    # beira do vão: pedras mais escuras para dentro, depois o breu
    if fechada: # encosta sem vão: a pedra desce até a frente do chão
        T=((0,10),(20,-14),(48,-30),(84,-44),(120,-70),(170,-78),(214,-66),(262,-92),(354,-104)) if fechada is True else fechada
        m=quebra(poligono(W,H,t(T)+[(W,H),(262,H)]+t([(246,190),(236,150),(224,100),(212,60),(196,24),(150,12),(40,12)])),seed,13,24)
        r=random.Random(seed)
        for k in range(26): # pedras soltas no pé da encosta
            u=k/25;x=(40+u*2*160 if u<.5 else 200+(u-.5)*2*52)+r.randrange(-12,8);y=HOR+(12 if u<.5 else 14+(u-.5)*2*186)+r.randrange(-3,7);R=r.randrange(4,8 if u<.5 else 15);yy,xx=np.mgrid[0:H,0:W];m|=((xx-x)/R)**2+((yy-y)/(R*.7))**2<1
        a=rocha(m,seed,p,tam,musgo=musgo,volume=volume*1.2,desce=.5);return a,None,m
    dist=nd.distance_transform_edt(~v);viz=m&(dist<16);k=np.clip((dist/16+(bay(H,W)-.5)*.3)*4,0,3).astype(int)/4*.62+.38;a[viz,:3]=(a[viz,:3]*k[viz][:,None]).astype(np.uint8)
    dv=nd.distance_transform_edt(v);a[v,:3]=esc;a[v,3]=255
    if p_dentro is not None: # parede de dentro, quase apagada, só em cima
        r=rocha(np.ones((H,W),bool),seed+9,p_dentro,tam*.8,contorno=False,volume=0);yy=np.arange(H)[:,None];z=v&(dv+(bay(H,W)-.5)*10<34)&(yy<HOR-8);a[z]=r[z]
    if agua is not None:
        yy,xx=np.mgrid[0:H,0:W];z=v&(yy>HOR-14);fu=np.clip(1-(xx-170)/120.,0,1);tt=.04+fu*.40+(fbm(W,H,34,2.4,seed+21,3)-.5)*(.25+.45*fu);w=tinta(tt,agua,.35);a[z]=w[z]
        b=z&(dv<1.6)&(yy>HOR);a[b,:3]=agua[-3];b=z&(dv>=4)&(dv<5.2)&(ruido(W,H,14,3,seed+22)>.5);a[b,:3]=agua[-3]
    r=random.Random(seed)
    for _ in range(dentes): # estalactites na beira de cima
        x=r.randrange(130,W-30);ys=np.where(v[:,x])[0]
        if len(ys)==0:continue
        y=ys[0]-3;c=r.randrange(8,24);b=r.randrange(3,7)
        for j in range(c):
            q=max(0,round(b*(1-j/c)));a[y+j,x-q:x+q+1,:3]=p[2];a[y+j,x-q:x-q+max(1,q//2),:3]=p[4 if j<c*.6 else 3];a[y+j,x-q:x+q+1,3]=255
    # o chão escurece em pontilhado antes do vão
    f=vazio(W,H);j=quebra(poligono(W,H,t(jamba)+[(W,H)]),seed+5,8,18);fr=rocha(j,seed+6,p_frente if p_frente is not None else p,tam*1.15,musgo=musgo,volume=volume);f[j]=fr[j]
    return a,f,v
def entrada(c,lado,seed,p,**kw):
    """põe a boca na ponta direita (1) ou esquerda (-1) do trecho"""
    a,f,v=boca(seed,p,**kw);W=BOCA_L
    if lado<0:a,f,v=vira(a),None if f is None else vira(f),v[:,::-1]
    x=LARG-W if lado>0 else 0
    # penumbra no chão perto do vão
    d=nd.distance_transform_edt(~v)[HOR:];H=CHAO;r=c.chao[:,x:x+W];q=np.clip(1-d/60,0,1)+(bay(H,W)-.5)*.22;ini=np.arange(W)/40.;q=q*np.clip(ini if lado>0 else ini[::-1],0,1)*(1 if f is not None else .55);k=1-np.floor(np.clip(q,0,.999)*5)/5*.8;r[...,:3]=(r[...,:3]*k[...,None]).astype(np.uint8)
    r=c.plano[HOR:,x:x+W];r[a[HOR:HOR+28,:,3]>0]=0;cola(c.plano,a[:HOR],x,0);cola(c.chao,a[HOR:],x,0)
    if f is None:return
    ys,xs=np.where(f[...,3]>0);y0,x0=ys.min(),xs.min();c.frente.append((recorta(f),int(x+x0-MARGEM),int(y0-HOR)))

def ver(cenas,quais=()):
    """prévia rápida fora do jogo: 4 vistas de 558 x 290 por trecho, com heróis e monstros"""
    P='/home/claude/work/mapas/'
    if not os.path.exists(P+'regua.png'):return
    G=gente()
    for c in cenas:
        if quais and c.chave not in quais:continue
        L=[(G[i%6],150+i*173,(40,75,105,135,152)[i*3%5]) for i in range(11)]+[(G[2],2030,100)]
        v=[c.vista(x,558,290,L) for x in (-130,452,1036,1620)];s=np.zeros((6,558,4),np.uint8)+255
        v2=[c.vista(x,558,290,L) for x in (170,730,890,1330)];grava(np.concatenate([np.concatenate([v2[0],s,v2[1]],0),np.zeros((586,6,4),np.uint8)+255,np.concatenate([v2[2],s,v2[3]],0)],1),P+'q-'+c.chave+'.png')
        a=np.concatenate([v[0],s,v[1]],0);b=np.concatenate([v[2],s,v[3]],0);grava(np.concatenate([a,np.zeros((586,6,4),np.uint8)+255,b],1),P+'p-'+c.chave+'.png')

def roda(mapa,cenas,nota):
    """python3 <mapa>.py [cena...]: com nomes, só desenha a prévia dessas; sem nomes, desenha tudo e grava o arquivo do jogo"""
    import sys
    q=sys.argv[1:];C=[f() for f in cenas if not q or f.__name__ in q];ver(C)
    if not q:
        exporta(mapa,C,{},nota);P='/home/claude/work/mapas/'
        if os.path.exists(P+'regua.png'): # folha de contato: os dois trechos inteiros, com herói e monstros
            G=gente();L=[(G[(i*2)%3 if i%2==0 else 3+i%3],60+i*180,(75,40,120,100,152)[i%5]) for i in range(12)];T=[c.tira(L) for c in C];grava(np.concatenate([T[0],np.zeros((8,2308,4),np.uint8)+255,T[1]],0),P+'contato-'+mapa+'.png')
