# Arqueiro elfo no padrão Mattz Art: cada peça do corpo desenhada pixel a pixel numa matriz de letras.
# Tela 96x80, chão na linha 70, olhando para a direita. (x, y) = canto da peça na tela, no quadro 0.
PAL={ # só cores da paleta que o criador usa (Endesga 64)
 'K':'131313',
 'H':'f9e6cf','S':'f6ca9f','s':'e69c69','t':'bf6f4a',          # pele
 'a':'f48640','b':'c84b29','c':'932833','d':'571c27',              # cabelo ruivo
 
 'G':'70cf59','g':'36a35c','D':'177353','q':'164754','k':'0c2e44', # tecido verde e capa
 'L':'bf6f4a','l':'8a4836','m':'5d2c28','M':'391f21',           # couro e madeira
 'A':'424c6e','B':'2a2f4e','C':'1a1932',                        # calça
 'W':'ffffff','w':'c7cfdd','v':'92a1b9'}
P={}
def p(nome,x,y,z,pivo,pai,rows,mov,onda=None,desc=''):
    P[nome]=dict(x=x,y=y,z=z,pivo=pivo,pai=pai,rows=rows,mov=mov,onda=onda,desc=desc)

p('capa',31,48,0,(41,48),'torso',[
"........DDgq",
".......DDgDq",
"......DDgDqq",
"......DDDqqk",
".....DDDqqkk",
".....DDqDqkk",
"....DDDqqqkk",
"....DDDDqqkk",
"...gDDqDqkkk",
"...gDDqqqkkk",
"..gDDqqDqkk.",
"..gDqqqDqkk.",
".gDDqqqqkkk.",
".DDqqqqkkk..",
"DDqqqqqkkk..",
"DD.qqq.kkk.."],'torso',('capa',),'Capa, presa no ombro')

p('aljava',33,40,1,(41,51),'torso',[
"....wWW..",
"....WWw..",
".wWW.m...",
"wWWw.m...",
".ww..mm..",
"..mmmLlm.",
"..mlLLlm.",
"...lLllm.",
"...lLLlm.",
"...llLlm.",
"....lLlm.",
"....llllm",
".....llm."],'torso',None,'Aljava com flechas de pena branca')

p('braco_longe',52,49,4.7,(53,50),'torso',[
"gDq..",
"gDDq.",
"qDDDq",
".qDDq",
"..qq."],'torso',None,'Braço de trás (ombro e manga)')

p('corda',59,43,6.5,(63,55),'mao_longe',[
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
"...lL..",
"...lLL.",
"....lL.",
"....lLL",
".....lL",
".....lL",
".....lL",
"....llL",
"....ll.",
"....Mm.",
"....Mm.",
"....Mm.",
"....mll",
".....ml",
".....ml",
".....ml",
"....mml",
"....ml.",
"...mml.",
"...ml..",
"..ml...",
"mml....",
".mm...."],'arco',None,'Arco recurvo de madeira')
p('antebraco_longe',55,52,4.5,(56,53),'braco_longe',[
".s....",
".SSs..",
"tsSLLl",
"..tlll",
"....mm"],'arco',None,'Antebraço de trás com bracelete')
p('mao_longe',61,53,5,(61,55),'antebraco_longe',[
".Ss...",
"SSsssS",
"SSssss",
"tsstst"],'arco',None,'Mão de trás, segurando: a madeira passa por cima da palma')

p('coxa_longe',47,59,7,(50,60),'quadril',[
"BBBBCC..",
"BBBBBCC.",
"BBBBBCC.",
"BBBBBBCC",
".BBBBBCC",
"..BBBCC."],'quadril',None,'Coxa de trás')
p('bota_longe',50,65,8,(53,65),'coxa_longe',[
"lllmM..",
".llmM..",
".lmM...",
".llmM..",
".lllllm"],'pe',None,'Canela e bota de trás')
p('coxa_perto',40,58,9,(45,60),'quadril',[
"...BAAB.",
"..BAAAB.",
"..BAAABC",
".BAAAABC",
"BAAAABC.",
"BAAABC..",
"BAABBC.."],'quadril',None,'Coxa da frente')
p('bota_perto',38,65,10,(41,65),'coxa_perto',[
"..LLLlm",
"..LLlm.",
"..LLm..",
".LLlm..",
"LLLlm.."],'pe',None,'Canela e bota da frente')

p('quadril',42,58,11,(47,58),None,[
"qDgGGggDDDq.",
"qDgGGgqDDDq.",
"qDggGgqDDDqq",
".qDgDqqDqDq."],'quadril',None,'Saia da túnica')
p('torso',42,48,12,(47,57),'quadril',[
"qDgGGggDDq.",
"qqgGGggDDDq",
"qqgGGggLlDq",
"qqgGGgLlmDq",
"qqgGgLlmDDq",
".qggLlmDDDq",
".qLlmggDDq.",
".LlmgGggDq.",
".qmgGGgDq.."],'torso',None,'Tronco com a alça da aljava')
p('cinto',43,57,13,(47,57),'quadril',[
"llLLLlWwm",
"mlllllvvm"],'cinto',None,'Cinto com fivela')
p('pescoco',43,45,14,(48,48),'torso',[
"dddd..",
"dddtts",
"dddtss"],'torso',None,'Pescoço')
p('lenco',42,46,15,(48,49),'torso',[
"...kq...qq..",
"..kqDgDqDqq.",
".kgDDDDqqqk.",
".qDDqDDqqkk.",
"..kqqqqqkk.."],'torso',None,'Gola do manto')
p('cabelo_tras',38,43,16,(42,44),'cabeca',[
"...bc.",
"..bbbc",
"..babc",
"..babd",
".bbbcd",
".babcd",
".bbcd.",
"cbbcd.",
".bcd..",
"..d..."],'cabeca',('cabelo',),'Cabelo comprido, atrás')
p('cabeca',41,40,17,(48,46),'pescoco',[
".......SSSSS.",
".......SSsSS.",
"......tsSSSS.",
"......SSSSsS.",
"......sSSSsS.",
".....tsSSSSS.",
"......tsSst.."],'cabeca',None,'Rosto: testa, nariz e queixo')
p('olho_perto',48,41,18,(49,42),'cabeca',[".K","wD","WG"],'cabeca',None,'Olho da frente: barra branca e barra verde')
p('olho_longe',52,41,19,(52,42),'cabeca',["K","D","G"],'cabeca',None,'Olho de trás: barra verde')
p('cabelo',41,36,20,(47,41),'cabeca',[
"....bbbbb....",
"..baaaaabbb..",
".cbaaHbcaaab.",
".cbaabcaabbbc",
"ccbbbcabb..bc",
"cbbbcbbb....c",
"ccbbcbd.....c",
".cbbcd.......",
".cbbcd......."],'cabeca',None,'Cabelo: topo e franja')
p('orelha',41,41,21,(45,43),'cabeca',[
"s....",
"tsSs.",
".tSSs",
"..tst"],'cabeca',None,'Orelha pontuda')
p('braco_perto',38,48,22,(41,49),'torso',[
"..gGg.",
".gGGgD",
".GGGgD",
"ggGgDq",
"DggDDq",
".DqDDk",
".SSst."],'torso',None,'Braço da frente (ombro e manga)')
p('antebraco_perto',38,53,21.5,(40,55),'braco_perto',[
"..sst.",
".SSst.",
".SSst.",
".LLlm.",
".LLlm.",
".LLm.."],'mao',None,'Antebraço da frente com bracelete')
p('mao_perto',39,59,24,(40,59),'antebraco_perto',[
"SSs.",
"SSSs",
"SSts",
"SSt.",
".ss."],'mao',None,'Mão da frente, solta: dedos para baixo e polegar à frente')
