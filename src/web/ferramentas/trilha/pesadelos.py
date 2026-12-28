from arr import *
# Os três mundos de pesadelo das rupturas: suspense antes de batalha. Espaço vazio, passos, relógio e máquina no lugar de marcha; só o fim enche.
def lago():
    # Lago do Silêncio: água parada, passos que não têm pressa, gotas de harpa e um sino longe. Ré menor com o meio tom de cima, 72 bpm
    A='Dm Dm Bb A Dm Gm Eb A';B='Gm Dm Eb Bb Gm Dm Eb A'
    P=Peca('lago',72,4,[('i','Dm Dm Eb Dm'),('a1',A),('b1',B),('q','Dm Eb Dm A'),('a2',A),('c1',B),('f','Dm Bb Eb A')],dict(i=.62,a1=.72,b1=.86,q=.6,a2=.9,c1=1.1,f=.74),seed=301,plano=False)
    P.esc=escala('D Eb F G A Bb C')
    P.ost('harpa','i a1 q f','. . . 4 . . . .|. 5 . . . . 3 .|. . . . . 6 . .|. . 2 . . . . 5',.5,62,.42,3.);P.ost('harpa_f','b1 a2','0! . 2 . 4 . 3 .|0! . 3 . 5 . 2 .',.5,50,.44,2.)
    P.ost('cello_s','a2 c1','0! . . 0~ . . 0~ .|0! . . 0~ . 0^~ 0 .',.5,38,.55);P.ost('viola_s','c1','3! . 4~ 3~ . 3~ 5 .|3! . 4~ 5~ . 4~ 3 .',.5,57,.45)
    P.baixo('didge','i q a1','0:0:4:.9',38,.5);P.baixo('baixo','a1 b1 a2 c1 f','0:0:4',26,.5);P.baixo('baixo_t','i q','0:0:4:.8',26,.42);P.baixo('tuba','c1','0:0:1.8:1 2:0:1.8:.7',38,.5);P.baixo('orgao_p','b1 c1','0:0:4:.8',38,.45)
    P.pad('viola_t','i b1 q a2',55,68,2,.34,'cr');P.pad('violino_t','b1 c1',69,82,2,.34,'s');P.pad('coro_g','q a2 c1 f',46,59,2,.42);P.pad('coro_a','c1',60,73,3,.46);P.pad('trombone','c1',45,58,2,.46,'ac');P.pad('cello_t','a1 f',45,58,2,.36)
    # os passos: dois por compasso, pesados, com um compasso em que ele para
    P.bate('bumbo_n','i a1 b1 q a2 c1 f','0:1 2:.7|0:.95 2:.75|0:1 2:.7|0:.9',vel=.62);P.bate('tambor_m','b1 a2 c1','0:.8 2:.6 3.5:.4|0:.8 2:.6 3:.35 3.5:.45',vel=.52);P.bate('tambor','c1','0:1 1.5:.45 2:.75 3:.4 3.5:.55',exato='_mf_|_f_1',vel=.58);P.bate('timpano','a2 c1','0:.8|0:.8 3:.4 3.5:.5',vel=.5,midi=38)
    TA="D4:1 E4:1 F4:2 | A4:3 F4:1 | D4:2 F4:2 | E4:4 | D4:1 E4:1 F4:2 | G4:2 Bb4:2 | G4:3 Eb4:1 | C#4:3 -:1";TB="Bb4:3 A4:1 | F4:4 | G4:2 Eb4:2 | D4:4 | Bb4:2 D5:2 | A4:3 F4:1 | G4:2 Bb4:2 | A4:3 -:1"
    P.mel('clarinete','a1',TA,.55);P.mel('cello','a1',TA,.4,oit=-1,nome='L_ce');P.mel('trompa','b1',TB,.6);P.mel('fagote','q',"-:4 | Bb3:2 G3:2 | A3:4 | C#4:3 -:1",.55)
    P.mel('cello','a2',TA,.62,nome='L_ce');P.mel('solo','a2',TA,.5,oit=1);P.mel('trompa','c1',TB,.82);P.mel('trombone','c1',sobe(TB,-1),.75,nome='L_tb');P.mel('violino','c1',sobe(TB,1),.7,nome='L_v');P.mel('clarinete','f',"D4:1 E4:1 F4:2 | D4:4 | Bb3:2 G3:2 | A3:3 -:1",.5)
    for b in range(0,len(P.H),4):P.toca('tubular',b*4+3,12,62 if b%8==0 else 57,.42,ganho=.8)
    P.entra('c1',v=.72);P.entra('a2',v=.45,prato=False);P.toca('gongo',0,20,None,.38,exato='gong_hit_mp.wav|gong_hit_mf',ganho=.8);P.toca('gongo',P.t('q'),20,None,.4,exato='gong_hit_mf',ganho=.8);return P,dict(seg=3.9,alvo=-18.5,brilho=.92,molhado=1.15)
def tear():
    # Tear do Avesso: relógio torto de cinco tempos, vidro, vozes sem palavra e um violino que nunca pousa. Si menor, 100 bpm
    A='BmM7 Bm G F#7 Bm Em C F#';B='Em Bm C#dim7 F# Em G C F#';C='Bm C G F# Em Bm C F#'
    P=Peca('tear',100,5,[('i','Bm BmM7 C Bm'),('a1',A),('b1',B),('q','Bm C Bm C F#'),('a2',A),('c1',C),('f','Bm G C F#')],dict(i=.6,a1=.72,b1=.86,q=.58,a2=.9,c1=1.1,f=.72),seed=302,plano=False)
    P.esc=escala('B C# D E F# G A#')
    # o relógio: anda, tropeça e volta
    P.ost('violino_p','i a1 b1 a2 f','0! . 2~ . 1 . 2~ . 3~ .|0! . 2~ . . 1 . 2~ . .',.5,71,.42,.4);P.ost('viola_p','a1 b1 a2 c1','. 3~ . 4~ . 3~ . 4~ . 2~|. 3~ . 4~ . . 3~ . 4~ .',.5,59,.42,.4);P.ost('cello_p','b1 a2 c1','0! . . 2~ . 0 . . 3~ .',.5,45,.5,.6)
    P.ost('cello_s','c1 a2','0! 0~ . 0~ 0 . 0! 0~ 0^~ .',.5,38,.55);P.ost('violino_s','c1','3! 4~ 5~ 4~ 3 4~ 5! 4~ 6~ 5~',.5,66,.42,lim=(60,86));P.ost('glock','i q f','. . . . . . 6 . . .|. . . 7 . . . . . .|. . . . . . . . 5 .',.5,79,.32,4.)
    P.baixo('baixo','a1 b1 a2 c1 f','0:0:5',28,.48);P.baixo('baixo_t','i q','0:0:5:.9',28,.45);P.baixo('tuba','c1','0:0:2.8:1 3:0:1.8:.75',36,.52);P.baixo('orgao_fp','q c1','0:0:5:.7',36,.4)
    P.pad('coro_a','i a1 q a2 c1',59,72,3,.42);P.pad('coro_g','b1 q c1 f',47,60,2,.42);P.pad('salterio','q i b1',71,86,2,.32);P.pad('violino_t','b1 a2 c1',74,86,2,.32,'cr');P.pad('viola_t','a1 f',57,69,2,.32,'cr');P.pad('trombone','c1',45,58,2,.48,'ac');P.pad('taca','a1 q f',72,86,2,.35)
    P.bate('quadro','a1 b1 a2 f','0:.8 3:.5',exato='HDrumL_Hit_v2|HDrumL_Hit_v3',vel=.5);P.bate('bumbo_n','i b1 q a2 c1','0:.9|0:.9 3:.6',vel=.58);P.bate('tambor','c1','0:1 1.5:.45 3:.8 4:.5|0:1 2:.5 3:.8 4:.45 4.5:.55',exato='_mf_|_f_1',vel=.6);P.bate('timpano','c1 a2','0:.9 3:.55',vel=.52,midi=42)
    TA="B4:1 C#5:1 D5:3 | F#5:3 D5:2 | B4:2 G4:3 | A#4:5 | B4:1 C#5:1 D5:3 | G5:3 E5:2 | C5:3 G4:2 | A#4:4 -:1";TB="G5:3 F#5:2 | D5:5 | E5:2 C#5:1 G4:2 | F#4:5 | E5:2 G5:3 | D5:2 B4:3 | E5:3 C5:2 | C#5:4 -:1";TC="B4:1 C#5:1 D5:3 | E5:3 G5:2 | D5:3 B4:2 | C#5:5 | E5:3 G5:2 | F#5:3 D5:2 | C5:2 E5:3 | F#5:4 -:1"
    P.mel('solo','a1',TA,.5);P.mel('oboe','b1',TB,.55);P.mel('flauta','q',"-:5 | E5:3 C5:2 | D5:5 | C5:3 G4:2 | A#4:4 -:1",.42);P.mel('solo','a2',TA,.62);P.mel('clarinete','a2',sobe(TA,-1),.55);P.mel('violino','c1',TC,.8,nome='L_v');P.mel('trompa','c1',sobe(TC,-1),.8);P.mel('trombone','c1',sobe(TC,-1),.6,nome='L_tb');P.mel('solo','f',"B4:1 C#5:1 D5:3 | B4:5 | G4:3 E4:2 | F#4:4 -:1",.5)
    P.entra('c1',v=.72);P.entra('b1',v=.42,rolo=False);P.toca('gongo',P.t('q'),20,None,.4,exato='gong_hit_mf',ganho=.8);P.toca('gongo',P.t('c1'),20,None,.45,exato='gong_hit_mf',ganho=.8);return P,dict(seg=3.8,alvo=-18.5,brilho=1.05,molhado=1.1)
def serra():
    # Matadouro de Ferro: ferro batendo ferro fora do tempo, motor de cordas graves, piano no fundo do poço. Fá menor com o meio tom de cima, 126 bpm
    A='Fm Fm Gb Fm Fm Db Gb C';B='Bbm Fm Gb Db Bbm Gb C C';C='Fm Gb Ebm Db Bbm Fm Gb C'
    P=Peca('serra',126,4,[('i','Fm Fm Gb Fm Fm Fm Gb C'),('a1',A),('b1',B),('a2',A),('q','Fm Fm Gb Gb Bbm Bbm C C'),('b2',B),('a3',A),('c1',C),('c2',C),('f','Fm Gb Db C')],dict(i=.6,a1=.74,b1=.84,a2=.9,q=.6,b2=.92,a3=.98,c1=1.06,c2=1.14,f=.8),seed=303,plano=False)
    P.esc=escala('F Gb Ab Bb C Db Eb')
    P.ost('piano','i a1 a2 q a3 f','0! . . . . . 0^ .|0! . . . . 0 . .',.5,29,.55,3.);P.ost('cello_s','a1 b1 a2 b2 a3 c1 c2','0! 0~ . 0~ 0 0~ . 0^~|0! 0~ . 0~ 0 . 2~ 0~',.25,36,.52,solto=.004) if 0 else P.ost('cello_s','a1 b1 a2 b2 a3 c1 c2 f','0! 0~ 0~ . 0! 0~ 0~ . 0! 0~ 0^~ . 0! . 2~ .',.25,36,.54,solto=.004)
    P.ost('viola_s','a2 b2 a3 c1 c2','. . 3~ 3~ . . 4~ 3~ . . 3~ 3~ 5! . 4~ .',.25,48,.44,solto=.004);P.ost('violino_s','c1 c2','3! 4~ 3~ 5~ 3! 4~ 3~ 6~',.5,60,.42,lim=(58,84))
    P.baixo('baixo_s','a1 b1 a2 b2 a3 c1 c2','0:0:.9 1:0:.6:.6 2:0:.9:.85 3:0:.6:.6',29,.56);P.baixo('baixo','i b1 q c1 c2 f','0:0:4',29,.48);P.baixo('tuba_s','a2 b2 a3 c1 c2','0:0:.9:1 1.5:0:.6:.65 3:^:.8:.75',36,.55);P.baixo('didge','i q','0:0:4:.9',36,.5);P.baixo('orgao_fp','c2 c1','0:0:4:.8',36,.42)
    P.pad('viola_t','i q b1',55,68,2,.34,'cr');P.pad('violino_t','b2 a3 q',69,81,2,.32,'cr');P.pad('trombone','b2 c1 c2 f',43,57,2,.5,'ac');P.pad('coro_g','q c1 c2',46,59,2,.45);P.pad('coro_a','c2',60,73,3,.46);P.pad('cello_t','i a1',43,56,2,.34)
    P.bate('bigorna','i a1 q f','2.5:.55|1.5:.35 3.25:.6|:0|0.75:.4 2.5:.6'.replace('|:0','|2.75:.3'),exato='Hit1_v2|Hit2_v2',vel=.45);P.bate('bigorna','a2 b2 a3 c1 c2','1:.45 3:.7|1:.45 2.75:.4 3:.7',exato='Hit1_v2|Hit2_v2',vel=.5)
    P.bate('tambor_m','a1 b1 a2 b2 a3 c1 c2','0:1 .75:.4 1.5:.6 2:.85 3.5:.55|0:1 1.5:.6 2:.85 2.75:.4 3.25:.45 3.5:.6',vel=.58);P.bate('bumbo','i a1 b1 a2 q b2 a3 c1 c2 f','0:1|0:1 2:.6',exato='bdrum_f_|bdrum_mf_',vel=.6);P.bate('tambor','b2 a3 c1 c2','0:1 1:.45 2:.8 2.5:.4 3:.6 3.5:.65',exato='_mf_|_f_1|_ff_1',vel=.6);P.bate('timpano','a2 c1 c2','0:.9 2:.5|0:.9 2:.5 3:.5 3.5:.55',vel=.52,midi=41);P.bate('tambor_v','c2','1:.55 2:.7 3.25:.45 3.5:.6 3.75:.5',exato='_f_|_mf',vel=.55)
    TA="F4:1 G4:1 Ab4:2 | C5:3 Ab4:1 | Bb4:2 Gb4:2 | F4:4 | Ab4:1 G4:1 F4:2 | F4:2 Ab4:2 | Gb4:2 Db4:2 | E4:3 -:1";TB="Db5:3 Bb4:1 | C5:2 Ab4:2 | Bb4:3 Gb4:1 | Ab4:4 | Bb4:2 Db5:2 | Bb4:2 Gb4:2 | G4:2 Bb4:1 G4:1 | C5:3 -:1";TC="C5:3 Ab4:1 | Bb4:2 Db5:2 | Eb5:2 Gb4:2 | Ab4:4 | Db5:2 F5:2 | Eb5:1 C5:3 | Db5:2 Bb4:2 | C5:3 -:1"
    P.mel('fagote','a1',sobe(TA,-1),.62);P.mel('clarinete','b1',TB,.55);P.mel('trombone','a2',sobe(TA,-1),.75,nome='L_tb');P.mel('trompa','a2',sobe(TA,0),.6);P.mel('cello','q',"F3:4 | Ab3:4 | Gb3:4 | Db4:4 | F4:3 Db4:1 | Bb3:4 | G3:2 Bb3:2 | E3:3 -:1",.6,nome='L_ce')
    P.mel('trompa','b2',TB,.78);P.mel('trombone','a3',sobe(TA,-1),.85,nome='L_tb');P.mel('trompa','a3',TA,.82);P.mel('trompete','c1',TC,.72);P.mel('trompa','c1',TC,.82);P.mel('trompete','c2',TC,.85);P.mel('trompa','c2',TC,.88);P.mel('trombone','c2',sobe(TC,-1),.85,nome='L_tb');P.mel('violino','c2',TC,.75,nome='L_v',oit=1);P.mel('trombone','f',"Ab3:4 | Gb3:4 | F3:3 Ab3:1 | G3:3 -:1",.7,nome='L_tb')
    P.entra('a2',v=.5,prato=False);P.entra('b2 c1',v=.6);P.entra('c2',v=.75);P.toca('gongo',0,20,None,.4,exato='gong_hit_mf',ganho=.9);P.toca('gongo',P.t('q'),20,None,.42,exato='gong_hit_mf',ganho=.9);P.toca('gongo',P.t('c2'),20,None,.5,exato='gong_hit_f',ganho=.8);return P,dict(seg=2.9,alvo=-18.3,brilho=1.,molhado=.95)
