"""Ícones das 93 peças que completam os conjuntos de classe (nível 56, 64 e 75): luvas, mão secundária, anel e colar. Pedido do dono, 26/12/2026: "de longe
é necessário ter o set do próprio personagem". Aqui também: a roupa da Nevasca (magos, nível 35) e as peças antigas que pareciam de outra classe (TROCA).
As luvas saem do mesmo molde e das mesmas cores do conjunto (conjuntos.py). O resto leva o emblema da classe:
  Knight escudo com viga · Viking lâmina de machado · Anão martelo · Monge disco de jade · Arqueiro folha · Arcanista estrela · Pyromancer chama · Clériga cruz
O emblema cresce com a faixa: solto no Épico, com disco no Lendário, com raios atrás no Mítico. Dados em classes-itens.json (servidor/gerar-classes.cjs).
  python3 arte/itens/completa.py [prova.png]   grava completa.png e completa-arte.json; a prova mostra cada classe numa linha
  python3 arte/itens/completa.py --cola        cola na folha de armory.js e armory.css, a partir da linha LINHA"""
import json,os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from premios import *
from premios import caminho
import entalhe
from refeitos import aljava,livro,orbe,relicario,contas,paleta,estrela,GRAO
from remodela import remodela,original,RAMPAS
import conjuntos
LINHA=37
for k in ('outono','prata_lua','aco_azul','obsidiana','acafrao','raio','azul_real','branco'):
    r=RAMPAS[k];entalhe.R.setdefault(k,np.array((r if len(r)==6 else [r[round(q*(len(r)-1)/5)] for q in range(6)]),np.uint8))
entalhe.R['obsidiana']=entalhe.hx('0e0c1a 201e34 383656 58567e 8280a8 c0bedc')
# classe → conjuntos (id da faixa, metal, cor, gema)
C={'glad':[('sentinela-de-eldravya','prata_lua','azul_real','ouro'),('guarda-real-de-eldravya','ouro','aco_azul','luz'),('campeao-de-eldravya','ouro','obsidiana','rubi')],
 'viking':[('lobo-de-skaldheim','ferro','couro','osso'),('jarl-de-skaldheim','aco','noite','gelo'),('trovao-de-skaldheim','raio','obsidiana','raio')],
 'dwarf':[('guarda-de-thrundar','bronze','floresta','verde'),('mestre-ferreiro-de-thrundar','ferro','bronze','brasa'),('forja-viva-de-thrundar','bronze','brasa','sol')],
 'monk':[('discipulo-de-ryukuzan','couro','acafrao','sol'),('mestre-de-ryukuzan','ouro','jade','jade'),('dragao-de-ryukuzan','ouro','carmim','luz')],
 'arch':[('outono-de-sylvaren','bronze','outono','verde'),('luar-de-sylvaren','prata_lua','noite','gelo'),('crepusculo-de-sylvaren','aco','roxo','magenta')],
 'mage':[('adepto-de-arka','ouro','roxo','magenta'),('magistrado-de-arka','prata_lua','azul_real','gelo'),('arquimago-de-arka','magenta','noite','magenta')],
 'pyro':[('acolito-das-cinzas','ouro','carmim','sol'),('incendiario-de-arka','ouro','brasa','sol'),('senhor-das-cinzas','brasa','obsidiana','sol')],
 'clerig':[('novica-de-kadesh-ael','ouro','branco','luz'),('sacerdotisa-de-kadesh-ael','ouro','prata_lua','celeste'),('anjo-hazael','ouro','celeste','luz')]}
LUVAS={'VIGIA':'manoplas-do-vigia','BOSQUE':'luvas-do-bosque','MARES':'luvas-das-mares','JURA':'manoplas-do-juramento','GEADA':'luvas-da-geada','CALD':'manoplas-da-caldeira','ONI':'luvas-do-oni','LUA':'luvas-da-lua-velada'}
def luva(c,f):
    """A luva do mesmo molde do conjunto, com as mesmas trocas de cor."""
    bases,mapa,_,_,extra=conjuntos.CLASSES[c][f];molde=next((LUVAS[k] for k in LUVAS if getattr(conjuntos,k)[2]==bases[2]),None)
    if c=='viking' and f==0:molde='garras-de-latao';mapa={'laranja':('couro',.8,0),'vermelho':('couro',.8,0),'amarelo':'ferro','cinza':'ferro'}
    if c=='monk' and f==0:molde='luva-de-couro';mapa={'laranja':('acafrao',.95,0),'vermelho':('acafrao',.95,0),'cinza':'couro'}
    if c=='clerig' and f==2:molde='manoplas-da-guarda-do-grifo';mapa={'azul':'ouro','ciano':'ouro','cinza':'ouro',**{k:('branco',1.12,14) for k in('laranja','amarelo','vermelho')}}
    if c=='arch' and f==2:mapa={**{k:('roxo',1.12,6) for k in FAIXAS},'cinza':('magenta',1.15,10)}
    if c=='pyro' and f==0:mapa=conjuntos.CLASSES[c][f][1]
    a=remodela(original(molde),mapa)
    if c=='viking' and f==0:
        def pelo(i):   # punho de pelo e garras de osso: a luva do Lobo
            for k in range(9):
                u=k/8;x,y=17.6+u*10.6,3.8+u*8.2
                for l in (-1,1):mm,zz=bola(x-l*1.0,y+l*1.5+((k*7)%3-1)*.5,2.3);i.poe(mm,zz+4+.1*((k*5)%3),'osso',-.10*((k+(l>0))%2)+.05*GRAO,brilho=.2)
            for x,y,dx,dy in ((4.6,22.4,-2.4,2.6),(8.2,26.0,-1.8,3.0),(12.4,27.8,-1.0,3.2),(16.4,26.6,-.4,3.2)):m,d=poli([(x-1.2,y-.8),(x+1.2,y+.4),(x+dx,y+dy)]);i.poe(m,9+chanfro(d,.8,1),'osso',.10,brilho=.7)
        return I(poe(A(a),peca(pelo)))
    return a
# --- emblemas -----------------------------------------------------------------------------------------------------------------------------
def emblema(i,c,cx,cy,s,metal,cor,gem,z=8):
    """s é a metade da altura, em px do ícone."""
    P=lambda pts:poli([(cx+x*s,cy+y*s) for x,y in pts]);ch=max(.8,s*.22)
    if c=='glad':
        m,d=P([(-.82,-.9),(0,-1.04),(.82,-.9),(.78,.12),(0,1.1),(-.78,.12)]);i.poe(m,z+chanfro(d,ch,1.4),metal,brilho=.7);k=d>s*.2;i.poe(k,z+1.8,cor,.06,brilho=.4)
        v=(Y-cy)-np.abs(X-cx)*.8;k=(d>s*.16)&(((v>-s*.42)&(v<-s*.08))|((v>s*.24)&(v<s*.52)));i.poe(k,z+2.8,gem,.12,brilho=.6)   # duas vigas em V: cruz aqui se lia como Clériga
    elif c=='viking':
        mm,zz,_,_=cano((cx+s*.62,cy-s*1.0),(cx+s*.2,cy+s*1.1),s*.17);i.poe(mm,zz+z,cor,.05)
        m,d=P([(.62,-.62),(-.2,-.92),(-1.02,-.98),(-.72,-.2),(-.95,.62),(-.1,.28),(.42,.12)]);i.poe(m,z+1.4+chanfro(d,ch*1.6,1.6),metal,.04,brilho=.8)
        mm,zz=bola(cx+s*.02,cy-s*.3,s*.24);i.poe(mm,zz+z+3,gem,.16,brilho=.9)
    elif c=='dwarf':
        mm,zz,u,_=cano((cx,cy-s*.2),(cx,cy+s*1.12),s*.2);i.poe(mm,zz+z,cor,.04-.16*((u%1.5)<.5))
        m,d=P([(-1,-1.0),(1,-1.0),(1,-.1),(-1,-.1)]);i.poe(m,z+1.6+chanfro(d,ch,1.5),metal,.04,brilho=.6);k=m&(np.abs(X-cx)<s*.26);i.poe(k,z+3.4,gem,.08,brilho=.6)
    elif c=='monk':
        r=np.hypot(X-cx,Y-cy)/s;k=(r<1.02)&(r>.34);i.poe(k,z+1.6*np.sqrt(np.maximum(0,1-((r-.68)/.36)**2)),cor,.08*np.sin(np.arctan2(Y-cy,X-cx)*6),brilho=.9)
        k=(r<1.1)&(r>.95);i.poe(k,z+1.8,metal,.05,brilho=.6);mm,zz=bola(cx,cy,s*.26);i.poe(mm,zz+z+1,gem,.18,brilho=.9)
    elif c=='arch':
        # folha inclinada, com a nervura e o talo
        k=.62;u=((X-cx)*k+(Y-cy)*-.785)/s;w=((X-cx)*.785+(Y-cy)*k)/s;t=np.clip((u+1.0)/2.15,0,1);b=.66*np.sin(np.pi*t**.8)**.85;m=(u>-1)&(u<1.15)&(np.abs(w)<=b)
        i.poe(m,z+1.6*(1-np.abs(w)/np.maximum(b,.01))**.6,gem,.16*(w<0)-.02,brilho=.5);i.poe(m&(np.abs(w)*s<.40)&(u<.8),z+2,gem,-.34)
        k2=(u<=-.72)&(u>-1.34)&(np.abs(w)*s<.55);i.poe(k2,z+1,metal if s>6 else gem,-.05)
    elif c=='mage':
        m,d=estrela(cx,cy,s*1.12,s*.56,6,-np.pi/2);i.poe(m,z+chanfro(d,ch*1.5,2),metal,.05,brilho=.8);m,d=estrela(cx,cy,s*.70,s*.42,6,0);i.poe(m,z+1+chanfro(d,ch,1),cor,.12,brilho=.7)
        mm,zz=bola(cx,cy,s*.34);i.poe(mm,zz+z+2,gem,.22,brilho=1.)
    elif c=='pyro':
        m,d=P([(.08,-1.16),(.34,-.5),(.62,-.62),(.84,.2),(.5,.92),(0,1.08),(-.5,.92),(-.84,.24),(-.62,-.3),(-.36,-.08),(-.26,-.62)]);i.poe(m,z+chanfro(d,ch*1.6,1.8),cor,.05,brilho=.5)
        m,d=P([(.06,-.42),(.36,.16),(.3,.7),(0,.86),(-.32,.66),(-.36,.24),(-.1,.12)]);i.poe(m,z+2.4,gem,.10,brilho=.6)
    else:
        for a,b in (((cx,cy-s*1.08),(cx,cy+s*1.1)),((cx-s*.76,cy-s*.3),(cx+s*.76,cy-s*.3))):mm,zz,_,_=cano(a,b,s*.25);i.poe(mm,zz+z,metal,.05,brilho=.8,parte=60)
        mm,zz=bola(cx,cy-s*.3,s*.36);i.poe(mm,zz+z+1.4,gem,.2,brilho=1.)
def colar(c,f):
    """Corrente da cor do conjunto e o emblema pendurado. Do Lendário em diante ele fica num disco; no Mítico, com raios atrás."""
    _,metal,cor,gem=C[c][f];i=Peca();cy=20.6;fio='couro' if c in('viking','monk') and f==0 else metal
    for l in (-1,1):
        q=[(16+l*(1.4+k*1.02),12.2-k*1.24) for k in range(9)]
        for k,(x,y) in enumerate(q):
            mm,zz=bola(x,y,1.25 if fio!='couro' else 1.05);i.poe(mm,zz+(1.2 if k%2 else .6),(cor if f and k in(3,6) else fio),.02-.1*(k%2),brilho=.6)
    if f==2:
        m,d=estrela(16,cy,10.2,6.6,10,-np.pi/2);i.poe(m,1.4+chanfro(d,1.2,1.2),metal,.02,brilho=.7)
    if f:
        r=7.6 if f==1 else 7.2;mm,zz=bola(16,cy,r);i.poe(mm,3+zz*.12,cor if c not in('monk','arch','pyro') else 'obsidiana' if f==2 or c=='pyro' else 'sombra',-.12,brilho=.3);mm,zz=anel(16,cy,r,.95);i.poe(mm,zz+4.6,metal,.02,brilho=.8)
    emblema(i,c,16,cy+(.2 if f else .6),(7.0,5.3,5.0)[f],metal if c!='clerig' or f!=2 else 'luz',cor,gem,9 if f else 4)
    mm,zz=bola(16,12.4,1.9);i.poe(mm,zz+7,gem if f==2 else metal,.08,brilho=.8);return i.imagem()
ANEL=('anel-do-meio-dia','selo-da-aurora','olho-da-penumbra')
# A cor do aro é a do conjunto, para os anéis da mesma faixa não parecerem o mesmo.
ARO={'glad':('prata_lua','ouro','obsidiana'),'viking':('ferro','noite','aco'),'dwarf':('bronze','ferro','brasa'),'monk':('acafrao','jade','carmim'),'arch':('floresta','noite','roxo'),
 'mage':('roxo','azul_real','magenta'),'pyro':('carmim','brasa','obsidiana'),'clerig':('branco','prata_lua','celeste')}
def anel_classe(c,f):
    """O aro da folha original na cor do conjunto. A mesa tem a forma da classe: escudo, folha, estrela e chama inteiras; pedra de runa quadrada (Viking),
    bigorna de seis lados (Anão), disco furado (Monge) e quatro lóbulos com a cruz (Clériga)."""
    _,metal,cor,gem=C[c][f];rm=ARO[c][f]
    a=A(remodela(original(ANEL[f]),{k:rm for k in FAIXAS}));cx,cy,r=13.4,8.6,(5.6,6.0,6.4)[f];m2={'glad':('ouro','luz','ouro')[f],'pyro':('ouro','raio','brasa')[f]}.get(c,metal)
    def mesa(i):
        if f==2:m,d=estrela(cx,cy,7.8,5.4,8,-np.pi/2);i.poe(m,1+chanfro(d,1,1),metal,.0,brilho=.6)
        if c in('glad','arch','mage','pyro'):
            mm,zz=bola(cx,cy+.6,r*.80);i.poe(mm,1.6+zz*.1,'sombra' if c!='glad' else cor,-.1,brilho=.2);emblema(i,c,cx,cy,r*1.12,metal if c!='arch' else gem,cor,gem,5);return
        if c=='viking':m,d=poli([(cx-r*.86,cy-r*.86),(cx+r*.86,cy-r*.86),(cx+r*.86,cy+r*.86),(cx-r*.86,cy+r*.86)])
        elif c=='dwarf':m,d=poli([(cx+r*1.02*np.cos(k*np.pi/3),cy+r*1.02*np.sin(k*np.pi/3)) for k in range(6)])
        elif c=='monk':m,d=estrela(cx,cy,r,r*.94,14,0)
        else:
            m=np.zeros_like(X,bool);d=np.zeros_like(X)
            for u,v in ((0,-.44),(0,.44),(-.44,0),(.44,0)):q=r*.62-np.hypot(X-cx-u*r,Y-cy-v*r);m|=q>0;d=np.maximum(d,q)
        i.poe(m,2+chanfro(np.maximum(d,0),1.1,1.6),metal,.02,brilho=.7);k=d>1.15;i.poe(k,3.2,cor if c!='monk' else 'sombra',-.12,brilho=.3)
        emblema(i,c,cx,cy+(0 if c!='clerig' else .2),r*.74,metal if c!='clerig' or f!=2 else 'luz',cor if c!='dwarf' else 'couro',gem,6)
    return I(poe(a,peca(mesa)))
# --- escudos do Knight e do Viking ----------------------------------------------------------------------------------------------------------
def escudo_knight(f):
    _,metal,cor,gem=C['glad'][f];i=Peca()
    F=([(5.4,5.2),(16,3),(26.6,5.2),(26,16.6),(16,29.6),(6,16.6)],[(4.8,4.6),(11,5.6),(16,2.6),(21,5.6),(27.2,4.6),(26.8,16),(22.6,24),(16,30),(9.4,24),(5.2,16)],[(3.6,6.4),(8.4,2.6),(12.6,5),(16,1.8),(19.4,5),(23.6,2.6),(28.4,6.4),(27.2,18),(21.4,25.6),(16,30.4),(10.6,25.6),(4.8,18)])[f]
    m,d=poli(F);i.poe(m,1+chanfro(d,1.5,1.7),metal,.02,brilho=.7);k=d>2.4;i.poe(k,2+.5*np.sqrt(np.maximum(0,d)),cor,.10*(X<16)-.02+.02*GRAO,brilho=.35)
    if f==0:i.poe(k&((np.abs(X-16)<1.7)|(np.abs(Y-13)<1.7)),5,metal,.08,brilho=.6);mm,zz=bola(16,13,3);i.poe(mm,zz*.8+5.4,gem,.08,brilho=.9)
    if f==1:
        m,d=estrela(16,14.4,8.2,3.6,8,-np.pi/2);i.poe(m&k,4.4+chanfro(d,1.4,1.4),metal,.04,brilho=.8);mm,zz=bola(16,14.4,2.9);i.poe(mm,zz+5.4,gem,.10,brilho=1.)
    if f==2:
        for l in (-1,1):
            for q in range(3):mm,zz,_,_=cano((16+l*2.4,18-q*2.4),(16+l*(9.6-q*.6),12.4-q*2.7),1.35,.5);i.poe(mm&k,zz+4+q*.3,metal,.03*q,brilho=.6)
        m,d=poli([(16,7),(18.2,18),(16,26.4),(13.8,18)]);i.poe(m,6+chanfro(d,1.1,1.6),'aco',.08,brilho=.9);mm,zz=bola(16,17.4,2.9);i.poe(mm,zz+7,gem,.12,brilho=1.)
    return i.imagem()
def escudo_viking(f):
    """Escudo redondo de tábuas, com umbo de ferro; no Mítico, o raio corta a madeira."""
    _,metal,cor,gem=C['viking'][f];i=Peca();mat=('madeira','noite','obsidiana')[f];mm,zz=bola(16,16,13.4);R0=np.hypot(X-16,Y-16)
    i.poe(mm,zz*.22,mat,.03*GRAO-.24*((np.abs(((X-16+30)%4.4)-2.2)<.28))+.06*((np.floor((X+1.8)/4.4)%2)),brilho=.15)
    a=np.arctan2(Y-16,X-16)
    if f==1:i.poe((R0<11.6)&(R0>4.6)&(np.cos(a*2+R0*.42)>.45),3.4,'celeste',-.06,brilho=.2)
    mm,zz=anel(16,16,12.9,1.6);aro='ferro' if f!=2 else 'ferro';i.poe(mm,zz+2.6,aro,.02,brilho=.6)
    for k in range(8):an=np.pi/8+k*np.pi/4;mm,zz=bola(16+np.cos(an)*12.9,16+np.sin(an)*12.9,1.2);i.poe(mm,zz+4.2,'raio' if f==2 else 'aco',.05,brilho=.8)
    if f==0:
        for l in (-1,1):mm,zz,_,_=cano((16-l*8.2,7.8),(16+l*8.2,24.2),1.1);i.poe(mm&(R0<11.4),zz+2.8,'ferro',-.02,brilho=.4)
    if f==2:
        for pts in ([(9.4,5.4),(12.4,10.4),(10,11.4),(13.4,16)],[(22.6,26.6),(19.6,21.6),(22,20.6),(18.6,16)]):caminho(i,pts,1.1,.8,'raio',4,.12)
    mm,zz=bola(16,16,4.6);i.poe(mm,zz*.9+4,'ferro' if f!=2 else 'aco',.02,brilho=.9);mm,zz=bola(16,16,1.9);i.poe(mm,zz+7.6,gem,.12,brilho=1.)
    return i.imagem()
def orbe_classe(f):
    """Orbe do Arcanista: sozinho no Épico, com um aro que gira em volta no Lendário e com lascas soltas no Mítico."""
    a=A((orbe('roxo','ouro','magenta'),orbe('azul_real','prata_lua','gelo'),orbe('magenta','obsidiana','roxo'))[f])
    def brilha(i):
        m,d=estrela(16,12.8,6.4,2.9,6,-np.pi/2);i.poe(m,24+chanfro(d,1.4,1),'luz',.10+.05*d,luz=True);m,d=estrela(16,12.8,3.0,1.6,6,0);i.poe(m,25,'magenta',.55,luz=True)
    if f==0:return I(poe(a,peca(brilha)))   # a estrela do Arcanista acesa por dentro
    def volta(i):
        for frente in (0,1):
            u=(X-16)*.94-(Y-12.6)*.34;w=(X-16)*.34+(Y-12.6)*.94;e=np.abs(np.hypot(u/14.2,w/4.6)-1);k=(e<.15)&((w>0) if frente else (np.hypot(X-16,Y-12.6)>10))
            i.poe(k,(22 if frente else 1)-e*8,('ouro','raio')[f-1] if f==1 else 'ouro',.04,brilho=.9)
        if f==2:
            for x,y,t in ((4.2,4.4,2.6),(27.6,5.2,2.2),(28,20.4,2.4)):m,d=poli([(x,y-t),(x+t*.62,y),(x,y+t),(x-t*.62,y)]);i.poe(m,23+chanfro(d,1,1.4),'magenta',.12,brilho=1.)
        for x,y in ((27.6,8.2),) if f==1 else ():mm,zz=bola(x,y,1.7);i.poe(mm,zz+24,'gelo',.2,brilho=1.)
    return I(poe(a,peca(volta)))
def relicario_classe(f):
    """Relicário da Clériga: prata no Épico, cúpula com quatro cruzes no Lendário, asas e auréola no Mítico."""
    a=A((relicario('prata','luz','ouro'),relicario('prata_lua','celeste','ouro'),relicario('ouro','luz','celeste'))[f])
    def cruz(i):
        for (x0,y0),(x1,y1) in (((16,.8),(16,9.4)),((12.6,3.6),(19.4,3.6))):mm,zz,_,_=cano((x0,y0),(x1,y1),1.15);i.poe(mm,zz+11,'ouro',.08,brilho=.8,parte=70)
        for pts in (((6.4,12.6),(12.8,8.2)),((25.6,12.6),(19.2,8.2)),((12.8,8.2),(19.2,8.2))):mm,zz,_,_=cano(*pts,.95);i.poe(mm,zz+9,'ouro',.02,brilho=.8)
        for x in (5.4,26.6):
            mm,zz,_,_=cano((x,24.6),(x,18.6),1.3);i.poe(mm,zz+6,'branco',.02,brilho=.4);m,d=poli([(x,13.6),(x+1.3,16.4),(x,18.2),(x-1.3,16.4)]);i.poe(m,9,'sol',.5,luz=True)
    if f==0:   # cruz no lugar da argola e uma vela de cada lado
        a[:8,12:20]=0;return I(poe(a,peca(cruz)))
    def extra(i):
        if f==1:
            m,d=poli([(7,13),(9.4,8.2),(16,4.4),(22.6,8.2),(25,13)]);i.poe(m,6+chanfro(d,2.2,3),'azul_real',.03*np.cos((X-16)*1.7),brilho=.6);k=m&(np.abs(d)<1.0);i.poe(k,9.4,'ouro',.05,brilho=.7)
            for (x0,y0),(x1,y1) in (((16,.8),(16,6.6)),((13.8,2.8),(18.2,2.8))):mm,zz,_,_=cano((x0,y0),(x1,y1),.95);i.poe(mm,zz+11,'ouro',.08,brilho=.8,parte=70)
        else:
            for l in (-1,1):
                for q in range(4):
                    p0=(16+l*7.4,18.4-q*1.6);p1=(16+l*(14.6-q*.5),14.6-q*3.4);mm,zz,_,_=cano(p0,p1,1.55,.6);i.poe(mm,zz+3+q*.4,'branco',.05-.03*q,brilho=.7)
            e=np.abs(np.hypot((X-16)/6.4,(Y-2.6)/1.9)-1);i.poe(e<.36,12-e*4,'sol',.16,brilho=.9)
    return I(poe(a,peca(extra)))
def contas_lua(f):
    """Monge: no Épico, contas de madeira com um disco furado; no Lendário, contas de jade e ouro com uma lua de ouro."""
    i=Peca();cx,cy,rx,ry=16,11.8,9.6,(8.8,9.0)[f];m,z=anel(cx,cy,rx,.6,ry);i.poe(m,z-3,'couro',-.1);n=(13,14)[f]
    for k in range(n):
        an=np.pi/2+2*np.pi*(k+.5)/n;px,py=cx+np.cos(an)*rx,cy+np.sin(an)*ry;me=f==1 and k%2==0;q=2.75 if f==0 else (2.05 if me else 2.7);mm,zz=bola(px,py,q)
        i.poe(mm,zz+(1.4 if me else 1)+.02*k,('madeira' if k%3 else 'acafrao') if f==0 else 'ouro' if me else 'jade',.02*GRAO-(.22*(np.abs((X-px)*-np.sin(an)+(Y-py)*np.cos(an))<.3) if f==0 else 0),brilho=.7)
    if f==0:
        rr=np.hypot(X-16,Y-24.2);k=(rr<4.6)&(rr>1.4);i.poe(k,8+chanfro(np.minimum(4.6-rr,rr-1.4),.9,1.2),'bronze',.04,brilho=.8)
        for q in range(4):an=np.pi/4+q*np.pi/2;i.poe(np.hypot(X-16-np.cos(an)*3,Y-24.2-np.sin(an)*3)<.7,10,'couro',-.1)
        for o in (-1.2,1.2):mm,zz,uu,_=cano((16+o*.6,28.6),(16+o,31.4),1.0);i.poe(mm,zz+5,'carmim',.04)
    else:
        r1=np.hypot(X-16,Y-25);r2=np.hypot(X-16,Y-22.4);k=(r1<5.6)&(r2>4.1);i.poe(k,8+chanfro(np.minimum(5.6-r1,r2-4.1),1.1,1.6),'ouro',.06,brilho=.9);mm,zz=bola(16,23.6,1.9);i.poe(mm,zz+9,'verde',.22,brilho=1.)
    return i.imagem()
def tomo(f):
    """Tomo do Pyromancer: a chama da classe na capa, no lugar da pedra redonda."""
    a=A((livro('carmim','ouro','sol'),livro('brasa','ferro','raio'),livro('obsidiana','brasa','sol'))[f])
    return I(poe(a,peca(lambda i:(i.poe(np.hypot(X-16.8,Y-15.6)<5.6,18,('carmim','brasa','obsidiana')[f],-.22,brilho=.2),emblema(i,'pyro',16.8,15.4,(6.4,6.8,7.2)[f],'ouro',('brasa','carmim','brasa')[f],'sol',24)))))
def contas_dragao():
    """Contas do Mítico do Monge: contas grandes de laca e ouro alternadas e um disco de jade no lugar do pingente."""
    i=Peca();cx,cy,rx,ry=16,12.6,9.9,9.4;m,z=anel(cx,cy,rx,.6,ry);i.poe(m,z-3,'couro',-.1);n=12
    for k in range(n):
        an=np.pi/2+2*np.pi*(k+.5)/n;px,py=cx+np.cos(an)*rx,cy+np.sin(an)*ry;ou=k%3==1;q=3.0 if ou else 2.7;mm,zz=bola(px,py,q);i.poe(mm,zz+(1.8 if ou else 1)+.02*k,'ouro' if ou else 'carmim',.02*GRAO-(.30*(np.abs(Y-py)<.35) if ou else 0),brilho=.8)
    rr=np.hypot(X-16,Y-23.4);k=(rr<4.9)&(rr>1.5);i.poe(k,8+1.6*np.sqrt(np.maximum(0,1-((rr-3.2)/1.8)**2)),'jade',.10*np.sin(np.arctan2(Y-23.4,X-16)*5+rr),brilho=1.);k=(rr<5.3)&(rr>4.5);i.poe(k,9.4,'ouro',.06,brilho=.7);k=(rr<1.9)&(rr>1.2);i.poe(k,9.6,'ouro',.0,brilho=.6)
    for o in (-1.6,0,1.6):mm,zz,uu,_=cano((16+o*.5,28),(16+o*1.3,31.6),.95);i.poe(mm,zz+5,'carmim',.04-.2*(uu>2.6))
    return i.imagem()
MAO={'glad':escudo_knight,'viking':escudo_viking,
 'arch':lambda f:(aljava('outono','floresta','bronze','verde'),aljava('noite','prata_lua','prata','gelo','osso'),aljava('obsidiana','magenta','roxo','magenta'))[f],
 'mage':lambda f:orbe_classe(f),
 'pyro':lambda f:tomo(f),
 'clerig':lambda f:relicario_classe(f),
 'monk':lambda f:contas_dragao() if f==2 else contas_lua(f)}
SLOTS=('hands','offhand','ring','neck');PRE={'hands':'luvas','offhand':'mao','ring':'anel','neck':'colar'}
ITENS={}
for c in C:
    for f in range(3):
        for s in SLOTS:
            if s=='offhand' and c not in MAO:continue
            ITENS[PRE[s]+'-'+C[c][f][0]]={'hands':lambda c=c,f=f:luva(c,f),'offhand':lambda c=c,f=f:MAO[c](f),'ring':lambda c=c,f=f:anel_classe(c,f),'neck':lambda c=c,f=f:colar(c,f)}[s]
# --- a roupa da Nevasca: magos, nível 35. A armadura da Geada ficou com os guerreiros e o Arqueiro ------------------------------------------------
FRIO={'roxo':('celeste',1.28,16),'azul':'prata_lua','ciano':'prata_lua','verde':'azul_real','amarelo':'prata_lua','laranja':'prata_lua','cinza':('prata_lua',1.1,10),'vermelho':'azul_real'}
def nevasca(molde):return lambda:remodela(original(molde),FRIO)
# --- peças antigas que pareciam de outra classe --------------------------------------------------------------------------------------------------
def bastao_dragao():
    """Bastão de duas pontas do Monge, com cabeça de dragão numa e garra na outra. Antes era um cetro com cristal, igual ao dos magos."""
    i=Peca();a,b=(5.2,26.8),(25.0,7.0);m,z,u,w=cano(a,b,1.8);i.poe(m,z+1,'carmim',.02*GRAO-.10*((u%4.4)<.5),brilho=.6)
    for v in (3.4,8.6,14,19.4,24.6):k=(np.abs(u-v)<.85)&(np.abs(w)<=2.2);i.poe(k,np.sqrt(np.maximum(0,2.2**2-w*w))+1.8,'ouro',.04,brilho=.8)
    P=lambda pts:poli([(27.0+(x-y)*.707,5.0-(-x-y)*-.707) for x,y in pts])
    m,d=poli([(22.6,9.6),(20.4,5.6),(23.2,6.2),(22.8,2.2),(25.6,4.4),(27.4,.8),(28.2,4.0),(31.2,4.6),(30.4,7.2),(27.2,8.0),(29.4,9.6),(26.2,11.4)]);i.poe(m,4+chanfro(d,1.4,2.2),'ouro',.03,brilho=.8);mm,zz=bola(26.6,5.6,1.05);i.poe(mm,zz+8,'jade',.3,brilho=1.)
    m,d=poli([(7.6,22.0),(10.0,24.4),(7.4,27.6),(4.2,31.0),(4.0,28.2),(1.0,27.8),(4.4,24.6)]);i.poe(m,4+chanfro(d,1.3,2),'ouro',.0,brilho=.8);mm,zz=bola(6.6,25.4,1.0);i.poe(mm,zz+7,'jade',.24,brilho=1.)
    return i.imagem()
TROCA={'arma-dragao-de-ryukuzan':bastao_dragao,'manto-da-pena-do-grifo':lambda:remodela(original('tunica-das-mares'),{'azul':('azul_real',1.12,8),'roxo':('azul_real',1.12,8),'ciano':'ouro','verde':'ouro','amarelo':'ouro','laranja':'ouro','cinza':('branco',1.1,10)}),
 'contas-de-elarion':lambda:contas('madeira','bronze','ouro','carmim','borla'),'contas-de-caelgard':lambda:contas('gelo','prata','celeste','azul_real','borla'),
 'contas-da-aurora':lambda:contas('sol','ouro','luz','carmim','borla'),'contas-dos-esquecidos':lambda:contas('jade','prata','osso','sombra','borla'),
 'capuz-da-nevasca':nevasca('capuz-da-lua-velada'),'manto-da-nevasca':nevasca('manto-da-lua-velada'),'calcas-da-nevasca':nevasca('calcas-da-lua-velada'),'luvas-da-nevasca':nevasca('luvas-da-lua-velada'),'botas-da-nevasca':nevasca('botas-da-lua-velada')}
ITENS.update(TROCA)
if __name__=='__main__':
    im={k:paleta(f(),16) for k,f in ITENS.items()};ids=list(im);T=Image.new('RGBA',(32*len(ids),32))
    for n,k in enumerate(ids):T.paste(im[k],(32*n,0))
    T.save(os.path.join(AQUI,'completa.png'));json.dump(ids,open(os.path.join(AQUI,'completa-arte.json'),'w'));print(len(ids),'ícones')
    if '--cola' in sys.argv:
        import colar as cola;cola.main(os.path.join(AQUI,'completa.png'),LINHA,ids,list(TROCA))
    elif len(sys.argv)>1:
        z=4;g=32*z+4;P=Image.new('RGBA',(15*g+24,8*(32*z+10)+g+8),(47,43,52,255))
        for l,c in enumerate(C):
            for f in range(3):
                x0=f*(5*g+8);y0=l*(32*z+10)+4;P.alpha_composite(conjuntos.desenha(c,'chest',f).resize((32*z,32*z),0),(x0,y0))   # o peito do conjunto, para comparar
                for q,s in enumerate(SLOTS):
                    k=PRE[s]+'-'+C[c][f][0]
                    if k in im:P.alpha_composite(im[k].resize((32*z,32*z),0),(x0+(q+1)*g,y0))
        for n,k in enumerate(TROCA):P.alpha_composite(im[k].resize((32*z,32*z),0),((n%15)*g+4,8*(32*z+10)+4+(n//15)*g))
        P.convert('RGB').save(sys.argv[1])
