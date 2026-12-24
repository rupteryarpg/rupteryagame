from arr import *
MF='_mf_';
def vorgath():
    # portões, campos de lava e o trono: passo de procissão, tuba, tambor gigante, bigorna longe. Fá com o meio tom de cima, 84 bpm
    A='Fm Fm Gb Fm Fm Db Gb C';B='Bbm Fm Db Ab Bbm Gb C C';C='Fm Fm Gb Gb Fm Fm Gb C'
    P=Peca('vorgath',84,4,[('i','Fm Fm Gb Fm'),('a1',A),('b1',B),('q',C),('a2',A),('b2',B),('q2','Fm Gb Fm Gb Bbm Fm Gb C'),('a3',A),('f','Fm Gb Fm Fm')],dict(i=.6,a1=.78,b1=.92,q=.62,a2=.92,b2=1.08,q2=.66,a3=1.05,f=.62),seed=106)
    P.esc=escala('F Gb Ab Bb C Db Eb')
    for b in range(0,len(P.H),4):P.toca('didge',b*4,15.5,29,.5,liga=b>0,curva=[(0,.7),(.5,1),(1,.7)])
    P.baixo('baixo','a1 b1 a2 b2 a3','0:0:4',33,.5);P.baixo('baixo_t','i q q2 f','0:0:4',34,.45);P.baixo('tuba','b1 a2 b2 a3','0:0:1.6:.9 2:0:1.2:.7 3.5:^:.5:.5|0:0:3.6:.8',34,.55)
    P.ost('cello_s','a1 a2 a3','0! . 0~ 0 . 0^~ 0 .|0! . 0~ 0 . 2~ 2 .',.5,41,.5);P.ost('cello_s','b1 b2','0! . 0 2 . 0~ 3! .',.5,41,.52);P.ost('viola_s','b2 a3','0! . 0~ 0 . 2~ 3 .',.5,53,.45)
    P.pad('trombone','b1 a2 b2 a3',41,56,2,.42,'s');P.pad('cello','b1 b2 a3 q2',44,58,2,.4);P.pad('viola_t','a1 q a2 q2 a3',55,68,2,.36);P.pad('coro_g','i q b1 b2 q2 a3 f',46,60,2,.45);P.pad('coro_a','b2 a3',60,72,2,.42);P.pad('violino_t','q q2',70,82,2,.3)
    P.bate('tambor','a1 a2 a3','0:1 1.5:.5 2.5:.65|0:.9 2:.5 2.5:.7 3.5:.55',exato='_mf_|_f_1',vel=.6);P.bate('tambor','b1 b2','0:1 1.5:.55 2:.7 3:.6 3.5:.5',exato='_mf_|_f_1',vel=.62);P.bate('bumbo','i a1 b1 q a2 b2 q2 a3 f','0:.9|0:.7 3:.5',exato='bdrum_mf_|bdrum_mp_',vel=.6);P.bate('bigorna','b1 b2 a3','2:.5|-0:0',exato='Hit1_v1|Hit2_v1',vel=.4);P.bate('tambor_v','b2 a3','1:.4 3:.6|1:.4 2:.5 3:.6 3.5:.5',exato='_mf|_f_',vel=.5)
    T="F3:3 G3:1 | Ab3:2 C4:2 | Bb3:2 Gb3:2 | F3:3 -:1 | C4:3 Ab3:1 | F4:2 Db4:2 | Gb4:1 F4:1 Db4:2 | C4:3 -:1";TB="Db4:2 F4:2 | C4:3 Ab3:1 | Ab3:1 Db4:1 F4:2 | Eb4:3 C4:1 | Db4:2 Bb3:1 F3:1 | Gb3:2 Bb3:2 | C4:2 E4:2 | G4:3 -:1"
    P.mel('trompa','a1',T,.6);P.mel('trombone','b1',TB,.6,nome='L_tb');P.mel('fagote','q',"C4:3 Ab3:1 | F3:4 | Gb3:2 Bb3:2 | Db4:4 | C4:3 Ab3:1 | F3:4 | Db4:2 Bb3:2 | G3:3 -:1",.5)
    P.mel('trompa','a2',T,.7);P.mel('trombone','a2',T,.55,nome='tb2',lider=False);P.mel('trompa','b2',TB,.75);P.mel('violino','b2',sobe(TB,1),.6,nome='L_v');P.mel('clarinete','q2',"F3:3 Ab3:1 | Bb3:2 Gb3:2 | C4:3 Ab3:1 | Db4:4 | Bb3:2 Db4:2 | C4:3 Ab3:1 | Gb3:2 Bb3:2 | C4:3 -:1",.5)
    P.mel('trompa','a3',T,.75);P.mel('violino','a3',sobe(T,1),.6,nome='L_v');P.mel('fagote','f',"C4:3 Ab3:1 | Gb3:4 | F3:4 | -:4",.45)
    P.entra('b1 a2',prato=False,v=.45);P.entra('b2',v=.6,gongo=True);P.entra('a3',v=.55);P.toca('gongo',0,16,None,.35,exato='gong_hit_mp.wav',ganho=.7);return P,dict(seg=3.4,brilho=.85,molhado=1.1)
def dungeon():
    # corredor de pedra e velas: dois passos no contrabaixo, sino longe, piano grave e muito espaço. Sol menor, 56 bpm
    A='Gm Gm Eb Eb Cm Cm D D';B='Gm C#dim7 Cm Gm Eb Ab D D'
    P=Peca('dungeon',56,4,[('i','Gm Gm Eb D'),('a1',A),('b1',B),('q','Gm Gm Ab Ab Gm Gm Ab D'),('a2',A),('b2',B),('f','Gm Eb Cm D')],dict(i=.65,a1=.75,b1=.85,q=.62,a2=.9,b2=1.06,f=.62),seed=107)
    P.baixo('baixo_p','i a1 b1 q a2 b2 f','0:0:1.2 .75:0:2:.6|0:0:1.2 .75:0:1.5:.6 3:5:1:.45',31,.55);P.baixo('piano','i a1 b1 a2 b2 f','0:0:3.8:1|0:0:3.8:.6',31,.5);P.baixo('baixo_t','q b1 b2','0:0:4',31,.45);P.baixo('orgao_p','a1 a2 b2 f','0:0:4:.8',38,.42);P.baixo('baixo','a2 b2','0:0:4',31,.45)
    P.ost('piano','a1 b1 a2 b2','. . 3 . 4 . 3 5|. . 3 . 4 . . 2',.5,55,.32,3.,nome='pno_a');P.ost('sino','q','4 . . . 5 . . .|. . 6 . . . 4 .',.5,60,.34,3.,lim=(72,92));P.ost('harpa_f','b2 a2','0! . 2 . 3 . 4 .|0! . 3 . 2 . 4 .',.5,43,.44,2.)
    P.pad('cello','a1 b1 a2 b2',43,56,2,.38);P.pad('cello_t','i q f',43,56,2,.36);P.pad('viola','a2 b2',55,68,2,.34);P.pad('viola_t','b1 q',56,68,2,.34);P.pad('coro_g','i b1 q b2 f',46,60,2,.44);P.pad('coro_a','a2 b2',60,72,2,.4);P.pad('violino_t','b2',68,80,2,.32)
    P.bate('bumbo','a1 b1 a2 b2','0:.8 .75:.5|0:.7 .75:.45',exato='bdrum_p_|bdrum_mp_',vel=.5);P.bate('tambor','b2 a2','0:.8|2:.5 3:.6',exato='_pp_|_mf_',vel=.5)
    T="G3:2 A3:1 Bb3:1 | D4:4 | Bb3:3 G3:1 | Eb3:4 | C4:3 Bb3:1 | G3:4 | A3:3 C4:1 | F#3:3 -:1";TB="Bb4:2 G4:2 | E4:3 G4:1 | Eb4:2 C5:2 | D5:4 | Eb5:3 Bb4:1 | C5:2 Ab4:2 | A4:3 C5:1 | F#4:3 -:1"
    P.mel('fagote','a1',T,.5);P.mel('solo','b1',TB,.46);P.mel('clarinete','q',"D4:4 | Bb3:3 G3:1 | Ab3:4 | C4:3 Eb4:1 | D4:4 | G3:4 | C4:2 Ab3:2 | A3:3 -:1",.45);P.mel('trompa','a2',T,.55);P.mel('solo','a2',"D5:4 | Bb4:4 | Bb4:4 | G4:4 | G4:4 | Eb5:4 | D5:4 | A4:3 -:1",.36,nome='sv2',lider=False)
    P.mel('violino','b2',TB,.58,nome='L_v');P.mel('trompa','b2',sobe(TB,-1),.55);P.mel('fagote','f',"D4:3 Bb3:1 | G3:4 | Eb4:2 C4:2 | A3:3 -:1",.42)
    for b,m in((0,67),(4,62),(8,67),(12,67),(20,67),(24,68),(28,67),(36,67),(44,62)):P.toca('tubular',b*4,10,m,.32,ganho=.8)
    for i,m in((2,82),(6,79),(10,82),(18,79),(22,84),(26,82),(34,79),(46,82)):P.toca('taca',i*4,8,m if m in(75,78,82,86) or 1 else m,.36)
    for b in(0,20,28):P.toca('gongo',b*4,16,None,.3,exato='gong_hit_p.wav|gong_hit_mp.wav',ganho=.8)
    P.entra('b2',prato=False,v=.5);return P,dict(seg=4.6,brilho=.8,molhado=1.25)
def esgoto():
    # galeria inundada: cordas beliscadas que andam de lado, marimba grave, clarinete desconfiado. Mi menor com o baixo descendo, 96 bpm
    A='Em Em/D# Em/D Em/C# C Am F B';B='Am Em F C Am Em F#dim B'
    P=Peca('esgoto',96,4,[('i','Em Em/D# Em/D Em/C# C Am B B'),('a1',A),('a2',A),('b1',B),('q','Em Em F F Em Em F B'),('a3',A),('b2',B),('a4',A),('f','Em Em/D# Em/D Em/C# C B Em Em')],dict(i=.65,a1=.76,a2=.86,b1=.92,q=.62,a3=.88,b2=1.05,a4=1.,f=.62),seed=108)
    P.ost('cello_p','i a1 a2 a3 a4 f','0! . 2 . 3 2v 2 .|0! . 3 . 2 . 1 .',.5,52,.5,.9);P.ost('viola_p','a2 b1 a3 b2 a4','. 3 . 4 . 3 . 5|. 4 . 3 . 5 . 4',.5,52,.42,.7,lim=(55,84));P.ost('marimba','a1 a3 b1 b2 a4','0! . . 0~ 2 . 0~ .',.5,40,.5,1.);P.ost('violino_p','a4 b2','3! . 4 5 . 4 3 .',.5,52,.38,.6)
    P.baixo('baixo_p','i a1 a2 b1 q a3 b2 a4 f','0:0:1.4 2:0:.9:.6|0:0:1.4 1.5:0:.6:.45 3:5:.9:.6',36,.52);P.baixo('baixo','b1 b2 a4 q','0:0:4:.8',36,.44);P.baixo('tuba','b2 a4','0:0:1.4:.8 2.5:0:1:.55',36,.5)
    P.pad('viola_t','a2 q a4',55,68,2,.34);P.pad('cello','b1 b2 a3 a4',45,57,2,.36);P.pad('viola','b1 b2 a4',55,68,2,.33);P.pad('coro_g','q b2 i',47,60,2,.42);P.pad('orgao','q',60,74,2,.32,'r')
    P.ost('cravo','a3 b2 a4','0! 2 3 4 3 2 4 3',.5,52,.4,.6);P.bate('quadro','a2 b1 a3 b2 a4','0:.8 1.5:.4 2.5:.55 3.5:.4|0:.8 2:.45 3:.5',exato='HDrumL_HitMuted_v2|HDrumL_Hit_v2',vel=.45);P.bate('tambor','b1 b2 a4','0:1|0:.8 2.5:.5',exato='_mf_|_pp_',vel=.5);P.bate('bumbo','q a1','0:.7|-0:0',exato='bdrum_p_',vel=.45)
    T="E4:1.5 F#4:.5 G4:2 | B4:2 G4:1 F#4:1 | G4:1 E4:1 D4:2 | E4:2 G4:2 | C5:2 G4:1 E4:1 | A4:2 E4:1 C4:1 | F4:2 A4:1 C5:1 | B4:3 -:1";TB="A4:2 C5:2 | B4:3 G4:1 | A4:1 C5:1 F5:2 | E5:3 C5:1 | A4:1 B4:1 C5:1 E5:1 | B4:2 G4:2 | C5:2 A4:2 | F#4:2 D#4:1 -:1"
    P.mel('clarinete','a1',T,.5);P.mel('fagote','a2',sobe(T,-1),.55);P.mel('oboe','b1',TB,.48);P.mel('trompa','q',"B3:4 | G3:3 E3:1 | A3:4 | C4:3 A3:1 | B3:4 | E4:3 G3:1 | A3:2 F3:2 | F#3:3 -:1",.42);P.mel('clarinete','a3',T,.5);P.mel('fagote','a3',"E3:4 | G3:4 | B3:4 | G3:4 | E3:4 | E3:4 | C4:4 | B3:3 -:1",.4,nome='fg2',lider=False)
    P.mel('trompa','b2',sobe(TB,-1),.6);P.mel('solo','b2',TB,.52);P.mel('trompa','a4',sobe(T,-1) if 0 else T,.55);P.mel('solo','a4',sobe(T,1),.46);P.mel('fagote','f',"B3:3 G3:1 | B3:4 | G3:3 E3:1 | E3:4 | G3:2 E3:2 | D#4:2 B3:2 | E3:4 | -:4",.45)
    for i,m in((1,79),(5,76),(33,79),(37,81),(66,79)):P.toca('taca',i*4,7,m,.35)
    P.entra('b2',prato=False,v=.45);return P,dict(seg=3.6,brilho=.85,molhado=1.1)
def cnossos():
    # pátio de estátuas e labirinto ao luar: lira, oboé e tambor em compasso grego de sete. Ré menor com final em ré maior
    A='Dm Dm Gm Gm Eb Cm D D';B='Gm F Eb D Gm Cm Eb D';C='Dm Dm Eb Eb Dm Dm Cm D'
    P=Peca('cnossos',208,7,[('i','Dm Dm Dm Dm Eb Eb D D'),('a1',A),('a2',A),('b1',B),('q',C),('a3',A),('b2',B),('q2',C),('a4',A),('b3',B),('f','Dm Dm Eb Eb Dm Cm D D')],dict(i=.65,a1=.76,a2=.85,b1=.94,q=.62,a3=.88,b2=1.02,q2=.68,a4=1.,b3=1.08,f=.65),seed=109)
    P.ost('strum','i a1 a2 b1 a3 b2 a4 b3 f','0! 2 3 0~ 2 4 3|0! 3 4 0~ 3 2 3',1,50,.5,1.5);P.ost('tranh','a2 q b1 b2 q2 b3','. . 4 . 5 . 4|. . 5 . 4 . 3',1,50,.44,1.6);P.ost('harpa_f','q q2 a4','0! . 2 3 . 4 .',1,43,.45,2.4)
    P.baixo('baixo_p','a1 a2 b1 a3 b2 a4 b3 f','0:0:2.6 3:5:1.6:.6 5:0:1.6:.6',36,.52);P.baixo('baixo','b1 q b2 q2 a4 b3','0:0:7:.8',36,.45);P.baixo('tuba','b3 b2','0:0:6.5:.75',36,.5)
    P.pad('cello','a2 b1 a3 b2 a4 b3 q',43,57,2,.38);P.pad('viola','b1 b2 a4 b3',55,69,2,.34);P.pad('viola_t','q q2',55,69,2,.34);P.pad('coro_g','i q q2 b3 f',48,62,2,.42);P.pad('violino','b3',64,79,2,.33)
    P.bate('quadro','a1 a2 b1 a3 b2 a4 b3','0:1 3:.6 5:.6|0:1 2:.35 3:.6 5:.6 6:.4',exato='HDrumL_Hit_v2|HDrumL_Hit_v3',vel=.52);P.bate('darbuka','a2 b1 a3 b2 a4 b3','2:.4 3:.6 4:.35 5:.6 6:.45|1:.3 3:.6 5:.6 6:.4',exato='_vl1_',vel=.5);P.bate('tambor','b1 b2 b3 a4','0:1|0:.8 5:.45',exato='_mf_|_f_1',vel=.55);P.bate('tambor','i q q2','0:.6|-0:0',exato='_pp_',vel=.45)
    T="D4:3 E4:2 F4:2 | A4:5 F4:2 | Bb4:3 A4:2 G4:2 | D4:5 -:2 | G4:3 Eb4:2 G4:2 | C5:3 Bb4:2 G4:2 | A4:3 F#4:4 | D4:5 -:2";T2="D5:3 E5:2 F5:2 | A5:5 F5:2 | G5:3 D5:4 | Bb4:5 -:2 | Eb5:3 G5:4 | Eb5:3 D5:2 C5:2 | F#5:3 A5:4 | D5:5 -:2";TB="Bb3:3 D4:4 | C4:3 A3:4 | G3:3 Bb3:2 Eb4:2 | D4:5 -:2 | G4:3 D4:4 | Eb4:3 G4:2 Eb4:2 | Bb3:3 G3:4 | A3:5 -:2"
    P.mel('oboe','a1',T,.5);P.mel('solo','a2',T2,.48);P.mel('trompa','b1',TB,.6);P.mel('clarinete','q',"A3:5 F3:2 | D4:7 | G3:3 Bb3:4 | Eb4:7 | D4:5 A3:2 | F3:7 | G3:3 Eb4:4 | D4:5 -:2",.45);P.mel('oboe','a3',T,.5);P.mel('trompa','b2',TB,.65);P.mel('solo','b2',sobe(TB,1),.48)
    P.mel('doce_b','q2',"F4:5 A4:2 | D5:7 | Bb4:3 G4:4 | Eb4:7 | F4:3 A4:4 | D5:5 A4:2 | G4:3 C5:4 | A4:5 -:2",.45);P.mel('violino','a4',T2,.6,nome='L_v');P.mel('oboe','a4',T,.45,nome='ob2',lider=False);P.mel('trompa','b3',TB,.72);P.mel('violino','b3',sobe(TB,1),.62,nome='L_v');P.mel('oboe','f',"-:7 | A4:5 F4:2 | Bb4:3 G4:4 | Eb4:7 | F4:3 A4:4 | G4:3 Eb4:4 | D4:5 -:2 | -:7",.42)
    P.entra('b2 b3',v=.5);P.toca('gongo',P.t('q'),20,None,.3,exato='gong_hit_mp.wav',ganho=.7);P.toca('gongo',P.t('q2'),20,None,.3,exato='gong_hit_mp.wav',ganho=.7);return P,dict(seg=3.2,brilho=.95,molhado=1.05)
