# Arqueiro elfo no padrão Mattz Art: cada peça do corpo desenhada pixel a pixel numa matriz de letras.
# Tela 96x80, chão na linha 70, olhando para a direita. (x, y) = canto da peça na tela, no quadro 0.
PAL={ # só cores da paleta que o criador usa (Endesga 64)
 'K':'131313','O':'ffcc46','o':'dc832b','h':'ffbd68',
 'H':'f9e6cf','S':'f6ca9f','s':'e69c69','t':'bf6f4a',          # pele
 'a':'f48640','b':'c44928','c':'932833','d':'571c27',              # cabelo ruivo
 
 'G':'70cf59','g':'36a35c','D':'177353','q':'164754','k':'0c2e44', # tecido verde e capa
 'L':'bf6f4a','l':'8a4836','m':'5d2c28','M':'391f21',           # couro e madeira
 'A':'424c6e','B':'2a2f4e','C':'1a1932',                        # calça
 'W':'ffffff','w':'c7cfdd','v':'92a1b9'}
P={}
def p(nome,x,y,z,pivo,pai,rows,mov,onda=None,desc=''):
    P[nome]=dict(x=x,y=y,z=z,pivo=pivo,pai=pai,rows=rows,mov=mov,onda=onda,desc=desc)

p('capa',29,47,0,(41,48),'torso',[
".........DDgqqk",
"........DDggqqk",
".......DDgDDqqk",
".......DggDDqqk",
"......DggDDqqkk",
"......DgDDDqqkk",
".....DgDDDqqqkk",
"....DggDDqqqqkk",
"....DgDDDqqqqkk",
"...DggDDqqqkkk.",
"...DgDDqqqqkkk.",
"..DggDDqqqkkk..",
".DggDDqqqqkkk..",
".DgDDqqqqkkk...",
"DgDDDqqqkkkk...",
"gDDqqqqkkk.....",
"DDqqqqkkk......",
"qqqqkkk........"],'torso',('capa',),'Capa, presa no ombro')

p('aljava',34,39,1,(41,51),'torso',[
"...wWW...",
"...WWw...",
"wWW.m....",
"WWw.m....",
".w..mm...",
".mmmLlm..",
".loOolm..",
"..lLllm..",
"..lLllm..",
"...lLlm..",
"...lLlm..",
"...llllm.",
"....llm.."],'torso',None,'Aljava com flechas de pena branca')

p('braco_longe',52,49,4.7,(53,50),'torso',[
"gDq..",
"ggDq.",
"DDDqq",
".qDDq",
"..qqk",
"..sst"],'torso',None,'Braço de trás (ombro e manga)')

# Em repouso, a corda fica atrás do antebraço. Durante a puxada, acompanha a mão.
p('corda',59,43,4.25,(63,55),'mao_longe',[
"w",
"w",
"w",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"W",
"w",
"w",
"w"],'arco',None,'Corda do arco')
p('arco',59,42,6,(63,55),'mao_longe',[
".lL....",
"llL....",
"..lL...",
"...oO..",
"...lLL.",
"....lL.",
"....lLL",
".....lL",
".....lL",
".....lL",
"....llL",
"....oo.",
"....Mm.",
"....Mm.",
"....Mm.",
"....oml",
".....ml",
".....ml",
".....ml",
"....mml",
"....ml.",
"...mml.",
"...oo..",
"..ml...",
"mml....",
".mm...."],'arco',None,'Arco recurvo de madeira')
p('antebraco_longe',54,53,4.5,(56,53),'braco_longe',[
".SSs...",
"SSsollm",
"tSsllmM",
".ttmmM."],'arco',None,'Antebraço de trás com bracelete')
p('mao_longe',61,53,6.2,(61,55),'antebraco_longe',[
".SSs.",
"SSsst",
"sSstm",
".tsm."],'arco',None,'Mão de trás, segurando: dedos envolvem a madeira')

p('coxa_longe',47,58,7,(50,60),'quadril',[
"BBBBCC....",
"BBBBBCC...",
".BBBBBCC..",
"..BBBBBCC.",
"...BBBBCC.",
"....BBBBCC",
"....BBCCC."],'quadril',None,'Coxa de trás')
p('bota_longe',52,65,8,(53,65),'coxa_longe',[
"vwvv..",
".mlm..",
".mlm..",
".lll..",
".llllm"],'pe',None,'Canela e bota de trás')
p('coxa_perto',39,58,9,(45,60),'quadril',[
"...AAABB.",
"..AAAABB.",
".AAABBBB.",
"AAABBBB..",
"AAABBB...",
"AAABB....",
".ABB....."],'quadril',None,'Coxa da frente')
p('bota_perto',36,65,10,(41,65),'coxa_perto',[
"...vwwv",
"..Lllm.",
".LLlm..",
".Llm...",
"LLLlm.."],'pe',None,'Canela e bota da frente')

p('quadril',42,57,11,(47,58),None,[
"kDggggDDDDq.",
"qDgggDqDDDq.",
"qgggDqqDDDq.",
"gggDq.qDDqq.",
"gDDq..qDqq..",
"DDq...qDq...",
"q.....qq...."],'quadril',None,'Saia da túnica')
p('torso',42,48,12,(47,57),'quadril',[
"qDDggDgDDq.",
"qqDgggDDDLq",
"qqLllLLLlmq",
"qLLLllLlmMq",
"qlLLlLlmmlq",
".mlLLlmmllq",
".mLolmllmq.",
".mmlLLllmq.",
".mllllmmq.."],'torso',None,'Tronco com a alça da aljava')
p('cinto',43,56,13,(47,57),'quadril',[
"LLLlllOOom",
"mlllllommm"],'cinto',None,'Cinto com fivela')
p('pescoco',43,45,14,(48,48),'torso',[
"dddd..",
"dddtts",
"dddtss"],'torso',None,'Pescoço')
p('lenco',42,46,15,(48,49),'torso',[
"...qg...gDq..",
"..ggGggggDqq.",
".DgggggDDDqqk",
".qDDgDDqqqkk.",
"..qkOOqqkk..."],'torso',None,'Gola do manto')
p('cabelo_tras',39,43,16,(42,44),'cabeca',[
"...bcc",
"....bc",
"...bcd",
"..bbcd",
".abccd",
".bccd.",
"bccd..",
"cd...."],'cabeca',('cabelo',),'Mecha da nuca')
p('cabeca',41,40,17,(48,46),'pescoco',[
".......sSSSSS..",
"......tsSSsSS..",
"......tsSSSSS..",
"......tsSSSsS..",
"......tsSSSSS..",
"......tsSSSSS..",
".......tsss...."],'cabeca',None,'Rosto: testa, nariz e queixo')
p('olho_perto',49,41,18,(49,42),'cabeca',[".K","wD","WG"],'cabeca',None,'Olho da frente: barra branca e barra verde')
p('olho_longe',53,41,19,(52,42),'cabeca',["K","D","G"],'cabeca',None,'Olho de trás: barra verde')
p('cabelo',41,35,20,(47,41),'cabeca',[
".....ggggg.....",
"...DggGGGGgD...",
"..DDgggGggggD..",
".DDggDgggGGggD.",
".DgDDqDbaaaabD.",
"DDDqqbbaabbccqD",
"Dqkkcbbcb....qD",
"Dqqkbbcc.....qD",
".qkcbbcd......q",
"..qccbd........",
"...kcd.........",
"...kdd........."],'cabeca',None,'Capuz e franja ruiva')
p('orelha',41,41,21,(45,43),'cabeca',[
"Ss....",
"tsSs..",
".tSSs.",
"..tst."],'cabeca',None,'Orelha pontuda')
p('braco_perto',37,47,22,(41,49),'torso',[
"...wwv.",
"..wWWwv",
".wvvvAA",
"vvAAAB.",
".gDDqk.",
".gDDq..",
".SSst.."],'torso',None,'Braço da frente (ombro e manga)')
p('antebraco_perto',37,53,21.5,(39,54),'braco_perto',[
".SSst",
"SSst.",
"sSst.",
"oolm.",
".llmM",
".lmmM"],'mao',None,'Antebraço da frente com bracelete')
p('mao_perto',38,59,24,(40,59),'antebraco_perto',[
".SSs",
"SSst",
".Sst",
"..t."],'mao',None,'Mão da frente, solta: dedos para baixo e polegar à frente')
