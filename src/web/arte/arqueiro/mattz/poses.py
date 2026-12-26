# Poses do Arqueiro para andar, tiro, dano e morte. Cada pose troca o desenho de algumas peças do rig (pecas.py).
# Pernas: linhas (y, x, letras). 1,2,3 = calça clara, média, escura; L,l,m = bota. A perna de trás usa os mesmos desenhos em tons escuros.
PERNA={
'frente':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"1111223"),(63,49,"111223"),(64,50,"211223"),(65,51,"LLLlm"),(66,51,"LLlm"),(67,51,"LLm"),(68,51,"LLlm"),(69,51,"LLLLlm")],
'recebe':[(59,44,"111123"),(60,45,"1111223"),(61,46,"1111223"),(62,46,"1111223"),(63,46,"111223"),(64,46,"211223"),(65,47,"LLLlm"),(66,47,"LLlm"),(67,47,"LLm"),(68,47,"LLlm"),(69,47,"LLLLlm")],
'apoio':[(59,43,"111123"),(60,43,"111123"),(61,43,"1111223"),(62,43,"1111223"),(63,42,"1111223"),(64,42,"211223"),(65,42,"LLLlm"),(66,42,"LLlm"),(67,42,"LLm"),(68,42,"LLlm"),(69,42,"LLLLlm")],
'atras':[(59,43,"111123"),(60,42,"1111223"),(61,42,"1111223"),(62,41,"1111223"),(63,40,"1111223"),(64,39,"211223"),(65,38,"LLLlm"),(66,37,"LLlm"),(67,37,"LLm"),(68,37,"LLlm"),(69,37,"LLLLlm")],
'ponta':[(59,43,"111123"),(60,42,"1111223"),(61,41,"11112223"),(62,40,"11112223"),(63,39,"1111223"),(64,38,"211223"),(65,37,"LLLlm"),(66,36,"LLlm"),(67,34,"LLLlm"),(68,34,"LLLlm"),(69,36,"LLlm")],
'recolhe':[(59,44,"1111223"),(60,45,"11112223"),(61,46,"11112223"),(62,46,"2111223"),(63,45,"221223"),(64,43,"LLlm"),(65,39,"LLLLlm"),(66,39,"LLLm"),(67,40,"LLm"),(68,40,"LLm")],
'passa':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"1111223"),(63,48,"211223"),(64,48,"LLLlm"),(65,47,"LLlm"),(66,46,"LLlm"),(67,46,"LLLLlm")],
'alcanca':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"11112223"),(63,50,"211223"),(64,51,"LLLlm"),(65,51,"LLlm"),(66,52,"LLm"),(67,52,"LLLLll"),(68,52,"LLlm")],
'erguida':[(59,44,"222222223"),(60,45,"2222222233"),(61,46,"222222233"),(62,48,"22222233"),(63,50,"222233"),(64,51,"LLLlm"),(65,52,"LLlm"),(66,52,"LLlm"),(67,52,"LLLLlm")],
'agacha_perto':[(61,42,"1111223"),(62,41,"11112223"),(63,41,"1111223"),(64,40,"2112223"),(65,40,"LLLlm"),(66,40,"LLlm"),(67,40,"LLm"),(68,39,"LLlm"),(69,38,"LLLlm")],
'agacha_longe':[(61,48,"2222233"),(62,49,"22222233"),(63,50,"2222233"),(64,50,"2222233"),(65,51,"LLLlm"),(66,52,"LLlm"),(67,52,"LLm"),(68,52,"LLlm"),(69,52,"LLLLlm")],
'joelho_perto':[(64,43,"111223"),(65,42,"1111223"),(66,41,"11112223"),(67,41,"11112223"),(67,37,"LLlm"),(68,33,"LLLLLl"),(68,39,"211122233"),(69,32,"LLLLlm"),(69,38,"2221122233")],
'joelho_longe':[(61,51,"22223"),(62,49,"22222233"),(63,47,"2222222233"),(64,47,"2222222233"),(65,51,"LLLlm"),(66,52,"LLlm"),(67,52,"LLm"),(68,52,"LLlm"),(69,52,"LLLLlm")]}
TOM_LONGE={'1':'B','2':'B','3':'C','L':'l','l':'m','m':'M'}
TOM_PERTO={'1':'A','2':'B','3':'C','L':'L','l':'l','m':'m'}
# Braços: peça -> (x, y, linhas)
# Ombreira, cotovelo e mão em coordenadas absolutas, sem correção lateral.
BRACO={
'p_m':dict(braco_perto=(37,47,["...wwv.","..wWWwv",".wvvvAA","vvAAAB.",".gDDqk.",".gDDq..",".SSst.."]),
    antebraco_perto=(37,53,[".SSst",".SSst",".sSst",".oolm",".llmM",".lmmM","..mMM"]),
    mao_perto=(39,59,["SSs.","SSst",".St.",".t.."])),
'p_t1':dict(braco_perto=(36,47,["....wwv.","...wWWwv","..wvvvAA",".vvAAAB.",".gDDqk..",".gDDq...","SSst...."]),
    antebraco_perto=(35,53,[".SSst","SSst.","sSst.","oolm.","llmM.","lmmM.",".mMM."]),
    mao_perto=(36,58,["SSs.","SSst","Sst.","st.."])),
'p_t2':dict(braco_perto=(34,47,["......wwv.",".....wWWwv","....wvvvAA","...vvAAAB.","..gDDqk...",".gDDq.....",".SSst....."]),
    antebraco_perto=(32,53,["...SSst","..SSst.",".sSst..",".oolm..","llmM...","lmmM...",".mMM..."]),
    mao_perto=(32,59,[".SSs","SSst","Sst."])),
'p_f1':dict(braco_perto=(38,47,["..wwv.",".wWWwv","wvvvAA",".vAAAB",".gDDqk","..gDDq","..SSst"]),
    antebraco_perto=(40,53,["SSst..","SSst..",".SSst.",".oolm.","..llmM","..lmmM","...mMM"]),
    mao_perto=(43,58,[".SSs","SSst",".Sst","..t."])),
'p_f2':dict(braco_perto=(38,47,["..wwv..",".wWWwv.","wvvvAA.",".vAAAB.","..gDDqk","...gDDq","...SSst"]),
    antebraco_perto=(41,53,[".SSst..","SSst...","sSSom..",".sSolmM","..tlmmM","....mM."]),
    mao_perto=(47,56,[".SSs","SSst","SSst",".st."])),
'encaixa':dict(braco_perto=(37,47,["...wwv.","..wWWwv",".wvvvAA","vvAAAB.",".gDDqk.",".gDDq..",".SSst.."]),
    antebraco_perto=(37,53,[".SSst..","SSst...","sSSoolm",".tSlmmM","..tmmM."]),
    mao_perto=(44,54,[".SSs","SSst","sStt"])),
'puxa':dict(braco_perto=(33,47,["......wwv.",".....wWWwv","..ggwvvvAA",".gDDvAAAB.","gDDqk.....",".qqk......"]),
    antebraco_perto=(33,50,[".SSs.....","SSssollmM","sSSsollmM",".tttmmmmM"]),
    mao_perto=(42,50,[".SSs.","SSsst","sStt."])),
'abre':dict(braco_perto=(32,47,[".......wwv.","......wWWwv","...ggwvvvAA",".gDDqvAAAB.","gDDqk......",".qqk......."]),
    antebraco_perto=(32,50,[".....oom.",".SSsollmM","SSssllmM.","sSstmmM..",".tt......"]),
    mao_perto=(40,49,[".SSs.","SSsst","sStt."])),
'volta':dict(braco_perto=(34,47,[".....wwv..","....wWWwv.","..ggwvvvAA",".gDDvAAAB.","gDDqk.....",".qqk......"]),
    antebraco_perto=(34,51,["......lm",".SSsollm","SSssllmM","sSstmmM.",".tt....."]),
    mao_perto=(41,50,[".SSs.","SSsst","sStt."])),
'puxa_cima':dict(braco_perto=(35,47,["....wwv.","...wWWwv","..wvvvAA",".gvAAAB.",".gDDqk..","gDDqk...",".qqq...."]),
    antebraco_perto=(35,51,[".....olM","....ollm",".SSsolmM","SSsllmM.","sSstmm..",".tt....."]),
    mao_perto=(42,50,[".SSs","SSst","Sstt","st.."])),
'solta_cima':dict(braco_perto=(35,47,["....wwv.","...wWWwv","..wvvvAA",".gvAAAB.",".gDDqk..","gDDqk...",".qqq...."]),
    antebraco_perto=(35,52,["....olM","...ollm",".SsolmM","SSslmM.","sSstm..",".tt...."]),
    mao_perto=(41,51,[".SSs","SSst","Sstt","st.."])),
'mira':dict(braco_longe=(52,49,["gDDq.","gDDDq","DDDqq",".qqqk"]),
    antebraco_longe=(55,49,[".ssollm","sSsllmM","sSstlmM",".tttmmM"]),
    mao_longe=(62,49,[".SSs.","SSsst","sSstm",".tsm."])),
'mira_cima':dict(braco_longe=(52,44,["...gDq","..gDDq",".gDDq.","DDqq..","Dqq...","qq...."]),
    antebraco_longe=(55,38,[".....lmM","....ollM","...soll.","..SSsl..",".SSst...","sSst....",".tt....."]),
    mao_longe=(60,34,["...s..","..SSs.",".SSsst","SSstt.",".tst.."])),
'l_m':dict(braco_longe=(52,49,["gDq.","gDDq","DDqq","DDqq",".qqk",".sst"]),
    antebraco_longe=(52,53,[".SSst","SSst.",".Ssol",".tllm","..lmM","...mM"]),
    mao_longe=(56,57,[".SSs.","SSsst","sSstm",".sttm","..ss."])),
'l_t1':dict(braco_longe=(51,49,["gDDq.","DDDq.","DDqq.","DDqq.",".qqk.",".sst."]),
    antebraco_longe=(51,53,[".SSst","SSst.",".Ssol",".tllm","..lmM","...mM"]),
    mao_longe=(55,57,[".SSs.","SSsst","sSstm",".sttm","..ss."])),
'l_t2':dict(braco_longe=(51,49,["gDDq","DDDq","DDqk","DDqk","qqk.","sst."]),
    antebraco_longe=(50,53,[".SSst","SSst.",".Ssol",".tllm","..lmM","...mM"]),
    mao_longe=(54,57,[".SSs.","SSsst","sSstm",".sttm","..ss."])),
'l_f1':dict(braco_longe=(52,49,["gDDq.","gDDDq","DDqqq",".DDqq","..qqk","..sst"]),
    antebraco_longe=(53,53,[".SSst","SSst.",".Ssol",".tllm","..lmM","...mM"]),
    mao_longe=(57,57,[".SSs.","SSsst","sSstm",".sttm","..ss."])),
'l_f2':dict(braco_longe=(52,49,["gDDq..","gDDqq.",".DDDqq",".DDqqq","..qqqk","...sst"]),
    antebraco_longe=(54,53,[".SSst","SSst.",".Ssol",".tllm","..lmM"]),
    mao_longe=(58,56,[".SSs.","SSsst","sSstm",".sttm","..ss."])),
'caido':dict(braco_longe=(52,49,["gDDq","DDDq","qDDq",".Dqq"]),antebraco_longe=(52,52,["SSst","LLlm","LLlm"]),mao_longe=(52,55,["SSst","SSSt",".sst"]))}
def arco_mira(mx,my,mira,corda_em=None):
    """arco apontado para `mira` graus acima do horizonte, com o punho em (mx,my). corda_em = (x,y) da mão que puxa"""
    B=7 if corda_em is None else 8.2
    arco,corda=arco_baixo(mx,my,90+mira,B)
    if corda_em:
        import math
        a=math.radians(90+mira);ca,sa=math.cos(a),math.sin(a);pt=lambda t:(math.floor(mx-B*sa+t*ca),math.floor(my-B*ca-t*sa));corda={}
        for t in(12.2,-12.2):
            for c in reta(*pt(t),*corda_em):
                if c not in arco:corda[c]='W'
    return arco,corda
def arco_baixo(mx,my,ang,B=7):
    """arco de 26 px levado baixo, com a mão em (mx,my), a ponta de cima para a frente e a corda por cima"""
    import math
    a=math.radians(ang);ca,sa=math.cos(a),math.sin(a);S=6
    pt=lambda t,v:(mx-B*sa+t*ca+v*sa,my-B*ca-t*sa+v*ca)
    curva=lambda t:B*(1-abs(t/12.5)**2.3)
    ceu={}
    for k in range(-1250,1251):
        t=k/100
        for w in range(-9,10):
            x,y=pt(t,curva(t)+w/9*1.05);d=(int(x*S),int(y*S));ceu[d]=(t,w)
    cont={}
    for (x,y),(t,w) in ceu.items():cont.setdefault((x//S,y//S),[]).append((t,w))
    arco={}
    for c,L in cont.items():
        if len(L)>=S*S*(.5 if sum(q[0] for q in L)/len(L)>-1.9 else .58):
            t=sum(q[0] for q in L)/len(L);w=sum(q[1] for q in L)/len(L)
            arco[c]=('M' if w<=0 else 'm') if abs(t+.3)<=1.6 else ('l' if w>0 else 'L') if t>0 else ('m' if w>0 else 'l')   # metade de baixo na sombra: não confunde com a coxa
            if 8.4<=abs(t)<9.8:arco[c]='O' if w<0 else 'o'
    x0,y0=pt(12,0);x1,y1=pt(-12,0);corda={};L=reta(round(x0-.5),round(y0-.5),round(x1-.5),round(y1-.5))
    for i,c in enumerate(L):
        if c not in arco:corda[c]='w' if i<4 or i>=len(L)-4 else 'W'
    return arco,corda
BRACO['apoiada']=dict(mao_perto=(39,59,["SSs...","SSSs..","SSSSs.","tstsst"]))   # mão aberta no chão, na morte
# arco no chão: o mesmo arco deitado, com a barriga para cima
_A=["...........mmmm...........", ".......lLLLmmmmllll.......", ".....lLL..........lll.....", "....LL..............ml....", "...LL................mm...", "..LL..................mm..", "LLlwwwWWWWWWWWWWWWWWwwwmmm"]
ARCO_DEITADO=(59,63,_A)
ARCO_PUXADO=(57,40,["lL.......",".lL......","..lLL....","...oOO...",".....lLL.","......lL.","......lLL",".......lL",".......lL",".......lL",".......ll",".......Mm",".......Mm",".......Ml",".......ml",".......ml",".......ml","......mml","......ml.",".....mml.","...mml...","..Ooo....",".ml......","ml......."])
FLECHA=["WW......................WW..",".wmmmmmmmmmmmmmmmmmmmmmmmWWw","WW......................ww.."]
def reta(x0,y0,x1,y1):
    n=max(abs(x1-x0),abs(y1-y0));return [(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n)) for i in range(n+1)]
def Q(cabeca=(0,0),torso=(0,0),quadril=(0,0),mao=None,arco=None,perto=None,longe=None,bp=None,bl=None,puxado=None,flecha=None,solto=None,olho=False,branco=False,capa=None,cabelo=0,baixo=None,cima=None):
    return dict(cabeca=cabeca,torso=torso,quadril=quadril,mao=mao or torso,arco=arco or torso,perto=perto,longe=longe,bp=bp,bl=bl,puxado=puxado,flecha=flecha,solto=solto,olho=olho,branco=branco,capa=capa,cabelo=cabelo,baixo=baixo,cima=cima)
# ANDAR: 8 quadros. Cada pé faz a volta inteira (apoia na frente, recua no chão, levanta atrás, passa pelo outro no ar), meio ciclo depois do outro.
# Meio da sola: 53.5 48.5... recua uns 5 px por quadro no chão e volta uns 6 px por quadro no ar. O corpo desce 1 px no passo aberto, como no Knight.
C=['apoio','atras','ponta','recolhe','passa','alcanca','frente','recebe'];B8=[0,1,2,1,0,1,2,1]
BP=['p_m','p_f1','p_f2','p_f1','p_m','p_t1','p_t2','p_t1'];BL=['l_m','l_t1','l_t2','l_t1','l_m','l_f1','l_f2','l_f1'];AN=[22,19,17,16,17,19,22,24]
ANDAR=[Q(cabeca=(2,B8[i]),torso=(1,B8[i]),arco=(2,B8[i]),quadril=(0,B8[i]),bp=BP[i],bl=BL[i],baixo=AN[i],
         perto=C[i],longe=C[(i+4)%8],capa=('anda',[.64,.38,.45,.78][i%4]),cabelo=[-1,0,-1,-2,-1,0,-1,-2][i]) for i in range(8)]
# TIRO: 12 quadros, na ordem do Sátiro arqueiro: ergue, puxa, segura, solta, volta
TIRO=[Q(),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='encaixa',bl='mira',arco=(0,1),flecha='mao'),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='puxa',bl='mira',mao=(3,1),puxado=3,flecha='corda',capa=('sopra',.2)),
 Q(torso=(-1,1),cabeca=(-1,1),quadril=(0,1),bp='puxa',bl='mira',arco=(0,1),puxado=0,flecha='corda',capa=('sopra',.4)),
 Q(torso=(-1,1),cabeca=(-1,2),quadril=(0,1),bp='puxa',bl='mira',arco=(0,1),puxado=0,flecha='corda',capa=('sopra',.5)),
 Q(torso=(-1,1),cabeca=(-1,2),quadril=(0,1),bp='puxa',bl='mira',arco=(0,1),puxado=0,flecha='corda',capa=('sopra',.6)),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='abre',bl='mira',arco=(1,1),capa=('sopra',1.0),cabelo=-1),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='abre',bl='mira',arco=(0,1),capa=('sopra',.9),cabelo=-1),
 Q(torso=(0,1),cabeca=(0,2),quadril=(0,1),bp='volta',bl='mira',mao=(0,2),arco=(0,1),capa=('sopra',.6)),
 Q(torso=(0,1),cabeca=(0,2),quadril=(0,1),bp='volta',bl='mira',mao=(0,2),arco=(0,2),capa=('sopra',.4)),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='encaixa',bl='mira',arco=(0,2),capa=('sopra',.2)),
 Q(torso=(0,0),cabeca=(0,1),mao=(0,1),arco=(0,1))]
SOLTA=6
# DANO: 6 quadros, como o Monge: clarão, joga o corpo para trás com o pé da frente no ar, volta
REC1=Q(cabeca=(-3,0),torso=(-2,0),quadril=(-1,0),mao=(-2,-1),arco=(-2,-1),bp='abre',bl='mira',longe='erguida',olho=True,capa=('sopra',.2),cabelo=1)
REC2=Q(cabeca=(-4,0),torso=(-3,0),quadril=(-1,0),mao=(-3,-1),arco=(-3,-2),bp='abre',bl='mira',longe='erguida',olho=True,capa=('sopra',0),cabelo=1)
REC3=Q(cabeca=(-3,1),torso=(-2,1),quadril=(-1,0),mao=(-2,1),arco=(-2,1),bp='encaixa',bl='mira',olho=True,capa=('sopra',.3))
DANO=[Q(branco=True),REC1,REC2,REC3,Q(cabeca=(0,2),torso=(0,2),quadril=(0,1),mao=(0,2),arco=(0,1),capa=('sopra',.6)),Q(cabeca=(0,1),torso=(0,1),quadril=(0,1),mao=(0,1),arco=(0,1))]
# MORTE: 11 quadros, como o Monge: clarão, recuo, dobra os joelhos e fica ajoelhado, apoiado no arco
K=dict(quadril=(0,7),bp='apoiada',perto='joelho_perto',longe='joelho_longe',olho=True)
MORTE=[Q(branco=True),REC1,REC2,REC3,
 Q(cabeca=(0,2),torso=(0,2),quadril=(0,1),mao=(0,3),arco=(0,1),olho=True,capa=('sopra',.6)),
 Q(cabeca=(1,5),torso=(0,4),quadril=(0,4),mao=(0,4),arco=(0,5),perto='agacha_perto',longe='agacha_longe',bl='mira',olho=True,capa=('sopra',.8)),
 Q(cabeca=(1,8),torso=(0,7),mao=(0,6),arco=(0,6),bl='mira',capa=('sopra',1.0),**K),
 Q(cabeca=(2,9),torso=(1,7),mao=(0,7),arco=(1,7),bl='caido',solto='caindo',capa=('sopra',.8),cabelo=1,**K),
 Q(cabeca=(2,10),torso=(1,7),mao=(0,7),arco=(1,7),bl='caido',solto='chao',capa=('sopra',.6),cabelo=1,**K),
 Q(cabeca=(3,10),torso=(1,7),mao=(0,7),arco=(1,7),bl='caido',solto='chao',capa=('sopra',.5),cabelo=1,**K),
 Q(cabeca=(3,10),torso=(1,7),mao=(0,7),arco=(1,7),bl='caido',solto='chao',capa=('sopra',.5),cabelo=1,**K)]
# TIRO PARA CIMA: os mesmos tempos do tiro, com o arco apontado 45 graus para o céu
_up=dict(bp='puxa_cima',bl='mira_cima',cima=45,quadril=(0,1))
ALTO=[Q(),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='encaixa',bl='mira',arco=(0,1),flecha='mao'),
 Q(torso=(0,1),cabeca=(-1,1),mao=(0,1),arco=(0,1),puxado=2,flecha='corda',capa=('sopra',.2),**_up),
 Q(torso=(-1,1),cabeca=(-2,1),arco=(-1,1),puxado=0,flecha='corda',capa=('sopra',.3),**_up),
 Q(torso=(-1,1),cabeca=(-2,1),arco=(-1,1),puxado=0,flecha='corda',capa=('sopra',.4),**_up),
 Q(torso=(-1,1),cabeca=(-2,1),arco=(-1,1),puxado=0,flecha='corda',capa=('sopra',.5),**_up),
 Q(torso=(0,1),cabeca=(-1,1),arco=(0,1),capa=('sopra',1.0),cabelo=-1,**{**_up,'bp':'solta_cima'}),
 Q(torso=(0,1),cabeca=(-1,1),arco=(0,1),capa=('sopra',.9),cabelo=-1,**{**_up,'bp':'solta_cima'}),
 Q(torso=(0,1),cabeca=(-1,1),mao=(0,2),arco=(0,1),capa=('sopra',.6),**{**_up,'bp':'solta_cima'}),
 Q(torso=(0,1),cabeca=(0,2),quadril=(0,1),bp='volta',bl='mira',mao=(0,2),arco=(0,1),capa=('sopra',.4)),
 Q(torso=(0,1),cabeca=(0,1),quadril=(0,1),bp='encaixa',bl='mira',arco=(0,2),capa=('sopra',.2)),
 Q(torso=(0,0),cabeca=(0,1),mao=(0,1),arco=(0,1))]
# SALTO: agacha, empurra o chão, sobe com um joelho à frente, recolhe, cai com a capa para o alto e amortece. O jogo cuida da altura do voo.
SALTO=[Q(cabeca=(0,4),torso=(0,4),quadril=(0,3),mao=(0,4),arco=(0,4),perto='agacha_perto',longe='agacha_longe',bp='p_t1',bl='l_m',baixo=14,capa=('anda',.2)),
 Q(cabeca=(0,-1),torso=(0,-1),quadril=(0,-1),perto='ponta',longe='erguida',bp='p_t2',bl='l_f2',baixo=28,capa=('anda',.1),cabelo=0),
 Q(cabeca=(0,-2),torso=(0,-2),quadril=(0,-2),perto='recolhe',longe='erguida',bp='p_t2',bl='l_f2',baixo=27,capa=('anda',.3),cabelo=0),
 Q(cabeca=(0,-2),torso=(0,-2),quadril=(0,-2),perto='recolhe',longe='alcanca',bp='p_t1',bl='l_f1',baixo=24,capa=('anda',.8),cabelo=-1),
 Q(cabeca=(0,-1),torso=(0,-1),quadril=(0,-1),perto='recolhe',longe='alcanca',bp='p_f1',bl='l_m',baixo=20,capa=('cai',0),cabelo=-2),
 Q(cabeca=(0,-1),torso=(0,-1),quadril=(0,-1),perto='recolhe',longe='alcanca',bp='p_f1',bl='l_m',baixo=18,capa=('cai',1),cabelo=-2),
 Q(cabeca=(0,5),torso=(0,4),quadril=(0,3),mao=(0,4),arco=(0,4),perto='agacha_perto',longe='agacha_longe',bp='p_f1',bl='l_t1',baixo=12,capa=('anda',1)),
 Q(cabeca=(0,2),torso=(0,2),quadril=(0,1),mao=(0,2),arco=(0,2),bl='l_m',baixo=18,capa=('sopra',.4))]
CAPA_CAI=(26,41,["..DDDD..........",".DDDDDDD........",".DDDDDDDDD......","DDDqqDDDDDDDD...","DDDDqqDDDDDDDDD.","DDDDDqqqDDDDDDDD","DDDDDDDqqqDDDDDD","qqDDDDDDDqqqDDDD",".qqqqDDDDDDqqqDD","..kqqqqqDDDDDqqq","...kkkqqqqqDDqqq","......kkkkqqqqqq",".........kkkkkkk"])   # capa no alto, na queda
ANIMS={'andar':(ANDAR,100),'tiro':(TIRO,80),'dano':(DANO,80),'morte':(MORTE,110),'alto':(ALTO,80),'salto':(SALTO,80)}
