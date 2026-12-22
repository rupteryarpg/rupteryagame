# Nerethis: a margem do Estige. Caverna quase sem cor, rio ciano que ilumina de trás, rocha malva do piso original.
import sys
from cena import *
BREU='080b14'
P_LAJE=pal('10131d 1a1e29 232834 2d3440 38414d 46515c 58656e 74838a')
P_MUSGO=pal('0e141d 141d27 1b2932 23373e 2e484c 3f5f5d 5a7f76 86a796')
P_TERRA=pal('140f18 1f1822 2b212b 382b34 48373f 5d474d 7a5f62')
P_ROCHA=pal('0f0c14 1d1620 2f222d 46323d 63464f 855f64 ab7f7e d0a59b')
P_AGUA=pal('0b2230 12384a 1d5468 2f7a8c 54a6b2 93d2d2 d3f2e6')
P_OSSO=pal('1a1a26 34343e 5a5a5e 8a8780 bcb6a4 ece4cc')
AZUL=pal('0f1420 1a2232 283448 3b4b60 54687c 768c9b a2b5bb d4dfdc')
P_FRENTE=pal('0a0810 150f18 221821 33242d 49333c 634850 85666a');P_DENTRO=pal('05070d 0b0d16 14121c 1e1822 2b212b')
def ar(p,cor,f): return (p*(1-f)+pal(cor)[0]*f).round().astype(np.uint8)
def tetos(w,h,seed,p,cor,f,n=26,comp=(20,90),corpo=60):
    """teto de caverna com estalactites. Repete na largura"""
    r=random.Random(seed);b=corpo+(linha(w,120,seed,4,True)-.5)*corpo*.9;b0=b.mean()
    for _ in range(n):
        x=r.randrange(w);c=r.randrange(*comp);l=r.randrange(6,20);d=np.abs((np.arange(w)-x+w//2)%w-w//2);b=np.maximum(b,np.where(d<l,b0*.7+c*np.clip(1-d/l,0,1)**1.3,0))
    yy=np.arange(h)[:,None];m=yy<b;o=escarpa(m[::-1],seed,p,3,7,.2,False)[::-1];return nevoa(o,cor,f)
def colunas(w,h,seed,p,cor,f,n=7,grossa=(14,34)):
    """colunas de rocha que ligam o chão ao teto"""
    r=random.Random(seed);m=np.zeros((h,w),bool);yy=np.arange(h)[:,None]
    for i in range(n):
        x=(i+r.random()*.7)*w/n;g=r.randrange(*grossa);a=g*(.55+1.3*(np.abs(yy/h-.45)*1.7)**2.2)+(ruido(9,h,9,14,seed+i)[:,:1]-.5)*g*.6
        d=np.abs((np.arange(w)-x+w//2)%w-w//2);m|=d<a
    return nevoa(escarpa(m,seed,p,0,6,.0,False),cor,f)
def estalagmite(w,h,seed,p):
    u=np.arange(w)/(w-1);r=random.Random(seed);a=np.zeros(w)
    for k in range(5): c=.12+.76*r.random();l=.10+.13*r.random();a=np.maximum(a,h*(.35+.62*r.random())*np.clip(1-np.abs(u-c)/l,0,1)**1.4)
    a=np.maximum(a,h*.16*np.sin(np.pi*u)**.5);a[0]=a[-1]=0;return escarpa(np.arange(h)[:,None]>=h-a,seed,p,3,6,.5)
def barco():
    """a barca parada, com a lanterna na proa"""
    o=vazio(96,60);p=pal('0f0d18 1c1622 33252b 4d3835 6b5043 8d7058');xx=np.arange(96);prof=40+np.round(9*np.sin(np.pi*np.clip((xx-6)/84,0,1))**.6);borda=36-np.round(16*np.abs((xx-48)/44)**3.2);yy=np.arange(60)[:,None]
    m=(yy>=borda)&(yy<prof+4)&(xx>4)&(xx<92);t=.75-(yy-borda)/22+(ruido(96,60,24,2.4,3)-.5)*.5;o[m]=tinta(t,p,.2)[m];b=m&(yy<borda+2);o[b,:3]=p[5]
    for y in range(6,24):o[y,86,:3]=p[2];o[y,86,3]=255
    for x in range(80,87):o[6,x,:3]=p[3];o[6,x,3]=255
    o=contorna(o,'0f0d18');cola(o,peca('votive')[:14],74,8);return o
def comum(c,seed=0):
    s=ceu(1024,300,'05070d 080b14 0b111c 0f1926 142533 1b3645 26505f 3a7280',seed+3,.10,.7,1.25);c.camada('ceu',s,.03,-292)
    c.camada('teto1',tetos(1200,250,seed+11,P_ROCHA,'10202e',.72,30,(150,235),150),.08,-300)
    c.camada('colunas1',colunas(1200,260,seed+21,AZUL,'1f4453',.62,7,(8,20)),.12,-250)
def nerethis1():
    c=Cena('nerethis1',BREU,'06080f',1);comum(c,100)
    r=lago(1400,44,7,P_AGUA);r[...,3]=255;c.camada('rio',r,.20,-40) # o rio largo ao fundo, a luz do mapa
    m1=np.arange(110)[:,None]>=84+(linha(1500,90,5,4,True)-.5)*62;m=nevoa(escarpa(m1,8,P_ROCHA,4,8,.6),'1c3c4c',.42)
    for x,sd in ((180,1),(760,2),(1210,3)): base(m,nevoa(estalagmite(90,70,sd,P_ROCHA),'1c3c4c',.45),x,100,True)
    c.camada('margem',m,.32,-88)
    c.camada('bruma1',bruma(1200,26,3,'5a9aa6',.6),.40,-26,3,.36)
    m1=np.arange(150)[:,None]>=132+(linha(1900,120,15,4,True)-.5)*74;m=nevoa(escarpa(m1,18,P_ROCHA,4,9,.6),'142a38',.25)
    for x,k in ((420,'fly_Ruins_grass_shadow3'),(1330,'fly_Ruins_grass_shadow1')): base(m,nevoa(troca(peca(k),AZUL,0,.8),'142a38',.4),x,132,True)
    c.camada('perto',m,.55,-140)
    c.chao,_=chao(LARG,CHAO,241,P_LAJE,P_MUSGO,tam=15,centro=82,meia=52,solta=15,mistura=P_TERRA,poucas=.30,var=.75,gasto=.4)
    corte(c.chao,170,P_ROCHA[:6],'06080f',26)
    cola(c.plano,lago(420,26,25,P_AGUA),500+MARGEM,HOR-20);base(c.plano,barco(),640+MARGEM,HOR-2)
    p=c.poe
    p(estalagmite(150,170,11,P_ROCHA),-80,6);p(estalagmite(90,80,12,P_ROCHA),30,8);p(peca('dead_Dead_tree_shadow1_1'),130,6)
    p(peca('lamp'),238,6);p(peca('dead_Grave_shadow1_9'),282,6);p(peca('dead_Grave_shadow1_1'),322,8);p(peca('dead_Grave_shadow1_17'),362,5)
    p(troca(peca('fly_Rock_grass_shadow1'),AZUL,.0,.8),440,8);p(peca('curse_Tentacle_plant_shadow1_2'),486,7)
    p(peca('pier'),530,6);p(peca('pier'),790,6);p(peca('light'),566,9);p(peca('curse_Bones_shadow1_2'),740,9);p(peca('curse_Tentacle_plant_shadow1_3'),842,8)
    # o templo afundado, guardado pelos anjos
    anjo=troca(peca('olWing'),AZUL,.12,.93);p(anjo,960,6);p(troca(peca('ctShrine2'),AZUL,.0,.86),1090,9);p(anjo,1222,6);p(peca('brazier'),1020,11);p(peca('brazier'),1164,11)
    p(estalagmite(120,130,13,P_ROCHA),1340,6);p(peca('lamp'),1420,6);p(peca('curse_Tentacle_plant_shadow1_1'),1486,8)
    p(troca(peca('fly_Ruins_grass_shadow1'),AZUL,.0,.9),1580,7);p(peca('dead_Grave_shadow1_4'),1640,8);p(peca('dead_Grave_shadow1_10'),1680,6);p(peca('curse_Bones_shadow1_4'),1712,9)
    p(peca('dead_Dead_tree_shadow1_2'),1770,6)
    c.fecha(capim(LARG,16,212,P_MUSGO,.7,(3,9)))
    c.rodape=rodape(1700,271,pal('06080f 0c121a 131e27 1d2f36 2c4649'),dens=.9)
    c.alto=tetos(1500,60,281,pal('06070d 0c0b13 15111b 211925'),'06070d',.0,24,(14,56),10)
    entrada(c,1,251,P_ROCHA,p_frente=P_FRENTE,p_dentro=P_DENTRO,escuro_='05070d',tam=30,agua=P_AGUA,chao_=((160,16),(190,90),(226,206)),jamba=((354,-24),(322,-8),(304,30),(284,78),(266,130),(248,190),(240,224)))
    c.vida=dict(luzes=[[247,-42,40,'#ffd84a'],[1429,-42,40,'#ffd84a'],[566,-28,26,'#ffd84a'],[676,-46,26,'#ffd84a'],[1020,-48,40,'#3fe0d0'],[1164,-48,40,'#3fe0d0'],[1990,60,90,'#2f7a8c']],solta=dict(tipo='brasa',n=14,cores=['#54a6b2','#93d2d2','#2f7a8c']))
    return c
def quedas(w,h,seed,lugares,cor):
    """rio que despenca do teto: fios verticais e espuma no pé"""
    m=vazio(w,h);A=ar(P_AGUA,'1d5468',.25)
    for x,l in lugares:
        a=h-20;yy=np.arange(a)[:,None];t=.50+(ruido(l,a,3.2,46,x)-.5)*1.1+.30*np.clip((yy-a+40)/40,0,1);q=tinta(t,A,.3);q[(np.abs(np.arange(l)-l/2)>l/2-1.5-2*ruido(l,a,3,20,x+1)),3]=0;cola(m,q,x,0,True)
        cola(m,cumulo(l+50,26,x,ar(P_AGUA[2:],cor,.3),n=14),x-25,h-28,True)
    return m
def nerethis2():
    c=Cena('nerethis2',BREU,'06080f',2);comum(c,300)
    r=lago(1400,40,17,P_AGUA);r[...,3]=255;c.camada('rio',r,.20,-36)
    c.camada('quedas',quedas(1500,270,4,((150,34),(470,64),(860,26),(1190,46)),'3a7280'),.22,-272)
    m1=np.arange(120)[:,None]>=92+(linha(1500,80,45,4,True)-.5)*74;c.camada('margem',nevoa(escarpa(m1,48,P_ROCHA,4,8,.6),'1c3c4c',.42),.34,-92)
    c.camada('bruma1',bruma(1200,30,13,'5a9aa6',.7),.42,-30,3,.4)
    m1=np.arange(150)[:,None]>=130+(linha(1900,130,55,4,True)-.5)*90;m=nevoa(escarpa(m1,58,P_ROCHA,4,9,.6),'142a38',.22)
    for x in (300,1010,1500): base(m,nevoa(estalagmite(130,120,x,P_ROCHA),'142a38',.35),x,142,True)
    c.camada('perto',m,.55,-138)
    c.chao,_=chao(LARG,CHAO,341,P_LAJE,P_TERRA,tam=16,centro=80,meia=46,solta=20,mistura=P_MUSGO,poucas=.34,var=.75,gasto=.5)
    corte(c.chao,170,P_ROCHA[:6],'06080f',36)
    # marco: a cripta que afundou no rio
    cr=encurta(peca('crypt'),108,160)[:112];cr=troca(cr,AZUL,0,.86);base(c.plano,cr,1345+MARGEM,HOR-8);cola(c.plano,lago(420,22,45,P_AGUA),1140+MARGEM,HOR-16)
    p=c.poe
    p(peca('curse_Tentacle_plant_shadow1_1'),270,7);p(peca('lamp'),350,6);p(estalagmite(130,150,21,P_ROCHA),440,6);p(peca('curse_Bones_shadow1_2'),516,9)
    # a serpente do rio, só ossos; o dragão de pedra; o rei soterrado
    p(troca(peca('oceano12'),P_OSSO),600,8);p(troca(peca('fly_Rock_grass_shadow2'),AZUL,0,.8),682,8);p(peca('dead_Dead_tree_shadow1_1'),750,6)
    p(peca('brazier'),826,11);p(troca(peca('ctDragon'),AZUL,.02,.9),900,8);p(peca('brazier'),974,11)
    p(troca(peca('fly_Ruins_grass_shadow1'),AZUL,0,.9),1070,6);p(peca('curse_Tentacle_plant_shadow1_3'),1130,8)
    for x in (1190,1500): p(peca('pier'),x,6)
    p(peca('light'),1260,9);p(peca('curse_Tentacle_plant_shadow1_3'),1452,8)
    p(rocha(silhueta(196,82,lambda u:math.sin(math.pi*u)**.6*(.78+.2*math.sin(u*9)),5,6,20),65,P_ROCHA,22,desce=.5),1640,8);p(peca('dusk_dead_Lich_shadow1'),1640,12);p(peca('candles'),1556,11);p(peca('candles'),1722,11)
    p(estalagmite(110,120,23,P_ROCHA),1790,6);p(peca('lamp'),1862,6)
    c.fecha(capim(LARG,14,312,P_MUSGO,.5,(3,8)))
    c.rodape=rodape(1700,371,pal('06080f 0c121a 131e27 1d2f36 2c4649'),dens=.7)
    c.alto=tetos(1500,60,381,pal('06070d 0c0b13 15111b 211925'),'06070d',.0,24,(14,56),10)
    entrada(c,-1,353,P_ROCHA,p_frente=P_FRENTE,p_dentro=P_DENTRO,escuro_='05070d',tam=30,agua=P_AGUA,chao_=((160,16),(190,90),(226,206)),jamba=((354,-24),(322,-8),(304,30),(284,78),(266,130),(248,190),(240,224)))
    entrada(c,1,357,P_ROCHA,fechada=((0,10),(30,-24),(70,-58),(110,-92),(150,-104),(200,-150),(262,-190),(354,-250)),tam=30)
    c.vida=dict(luzes=[[359,-42,40,'#ffd84a'],[1871,-42,40,'#ffd84a'],[1260,-28,26,'#ffd84a'],[826,-48,40,'#3fe0d0'],[974,-48,40,'#3fe0d0'],[1556,-8,24,'#ffc060'],[1722,-8,24,'#ffc060'],[58,60,90,'#2f7a8c']],solta=dict(tipo='brasa',n=14,cores=['#54a6b2','#93d2d2','#2f7a8c']))
    return c
if __name__=='__main__': roda('nerethis',[nerethis1,nerethis2],'Arte dos dois trechos de Nerethis (margem do Estige), feita com os objetos do atlas do jogo.')
