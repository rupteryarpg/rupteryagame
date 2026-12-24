from arr import *
def entrada():
    # tela de entrada: o tema do jogo por inteiro, do escuro até a orquestra cheia. Ré menor, 58 bpm
    P=Peca('entrada',58,4,[('i','Dm Dm Bb Dm'),('a','Dm C Bb F Gm Dm/F Eb A'),('b','F C Dm Bb F/A Gm Asus A'),('c','Dm C Bb F Gm Dm/F Eb A'),('d','Bb C Dm Dm/C Bb C Asus A'),('f','Dm Bb Gm A')],dict(i=.6,a=.72,b=.8,c=1.,d=1.08,f=.6),seed=101,plano=False)
    P.baixo('baixo','i a b c d f','0:0:4',38,.5);P.baixo('orgao_p','i f c d','0:0:4',38,.45);P.baixo('tuba','c d','0:0:4:.8',38,.55)
    P.pad('cello','a b c d f',43,57,2,.4,liga=True);P.pad('viola','a b c d',55,69,2,.36);P.pad('violino','b c',62,78,2,.34);P.pad('coro_g','i a c d f',50,62,2,.4);P.pad('coro_a','c d',60,74,3,.42)
    P.ost('harpa_f','i a f','0! 2 3 4 5 4 3 2',.5,50,.42,1.6);P.ost('harpa_f','b','0! 2 3 4 5 6 5 3',.5,50,.45,1.6)
    P.ost('viola_s','c d','0! 0~ 2 0~ 3 0~ 2 0~',.5,57,.4);P.ost('cello_s','c d','0! . 0~ 0 0! . 0~ 0',.5,45,.5)
    P.bate('tambor','i a f','0:.7 3:.4|0:.55',exato='_pp_|_mf_',vel=.45);P.bate('tambor','b','0:.8 2.5:.4 3:.5',exato='_mf_',vel=.5);P.bate('bumbo','c d','0:1 2:.6 3.5:.45',exato='bdrum_mf_|bdrum_mp_|bdrum_f_1',vel=.6);P.bate('timpano','c d','0:1 2.5:.45 3:.6|0:1 3:.6 3.5:.6',vel=.55,midi=40)
    P.pad('trombone','c d',45,58,2,.5,'c');P.pad('orgao','d',60,76,3,.4,'r')
    T="D4:2 E4:1 F4:1 | G4:2 E4:1 C4:1 | D4:3 F4:1 | C4:3 -:1 | Bb3:1 D4:1 G4:2 | F4:2 D4:2 | G4:2 Eb4:1 Bb3:1 | C#4:3 -:1"
    P.mel('trompa','a',T,.55);P.mel('solo','b',"A4:2 C5:2 | G4:3 E4:1 | F4:1 E4:1 D4:2 | D5:2 Bb4:2 | C5:2 A4:1 F4:1 | Bb4:2 G4:1 Bb4:1 | A4:2 D5:2 | C#5:3 -:1",.52)
    P.mel('oboe','b',"-:4 | -:4 | A4:4 | F4:4 | A4:4 | G4:4 | D5:4 | E5:3 -:1",.4,lider=False)
    P.mel('trompa','c',T,.7);P.mel('violino','c',T,.68,oit=1,nome='L_v')
    P.mel('violino','d',"F5:2 D5:1 F5:1 | E5:2 G5:2 | A5:3 F5:1 | D5:4 | F5:2 Bb5:2 | G5:2 E5:1 C5:1 | D5:4 | C#5:3 -:1",.72,nome='L_v');P.mel('trompa','d',"D4:2 F4:2 | G4:2 E4:2 | F4:2 A4:2 | F4:4 | Bb4:2 F4:2 | E4:2 G4:2 | A4:4 | E4:3 -:1",.68);P.mel('trompete','d',"-:4 | -:4 | D5:3 C5:1 | A4:4 | D5:2 F5:2 | E5:4 | D5:4 | E5:3 -:1",.6,nome='tp',lider=False)
    P.mel('oboe','f',"A4:3 F4:1 | D4:4 | Bb4:2 G4:2 | E4:3 -:1",.42,nome='L_ob')
    for b in(0,4,8,12,20,28,36):P.toca('tubular',b*4,7,perto(acorde(P.H[b])[1],62),.4,ganho=.7 if b<20 else 1.)
    for i,m in((1,81),(3,74),(37,77),(39,76)):P.toca('taca',i*4,7,m,.4)
    P.entra('c',v=.7,gongo=True);P.entra('d',v=.6);P.toca('gongo',0,16,None,.35,exato='gong_hit_mp.wav',ganho=.8);return P,dict(seg=3.8,brilho=.95,molhado=1.1)
def cidade():
    # praça com o portal e o mercado: alaúde, tambor de quadro e flauta grave, com um fundo que lembra que o mundo rachou. Sol dórico, 80 bpm
    A='Gm F C Gm Bb F Dm Gm';A2='Gm F C Dm Bb F Gm Gm';B='Bb F Gm Dm C Bb F D'
    P=Peca('cidade',80,4,[('i','Gm F C Gm'),('a1',A),('a2',A2),('b1',B),('a3',A),('q','Gm Dm Eb Bb Cm Gm Eb D'),('b2',B),('a4',A2),('f','Gm F Gm Gm')],dict(i=.6,a1=.75,a2=.85,b1=.9,a3=.85,q=.6,b2=1.05,a4=1.,f=.6),seed=102)
    P.ost('strum','i a1 a2 b1 a3 b2 a4 f','0! 2 3 4 3 2 4 3',.5,50,.5,1.6);P.ost('harpa_f','a2 a3 q b2 a4','0! . 2 . 3 . 2 .|0! . 3 . 4 . 3 .',.5,50,.4,2.)
    P.baixo('cello_p','a1 a2 b1 a3 b2 a4','0:0:1.6 2:5:1:.7|0:0:1.6 1.5:0:.8:.6 2.5:5:1:.75',43,.5);P.baixo('baixo_p','a1 a2 b1 a3 b2 a4 q f','0:0:2.5',36,.48);P.baixo('baixo','b1 b2 a4 q','0:0:4:.7',36,.45)
    P.pad('cello','a2 b1 a3 q b2 a4',43,58,2,.36);P.pad('viola','b1 a3 b2 a4 q',55,70,2,.34);P.pad('violino','b2 a4',64,79,2,.32);P.pad('coro_g','i q b2 f',50,63,2,.36)
    P.bate('quadro','a1 a2 a3','0:.9 1.5:.45 2:.6 3:.5|0:.9 1.5:.45 2.5:.6 3:.45 3.5:.4',exato='HDrumL_Hit_v2|HDrumL_HitMuted_v2',vel=.5);P.bate('quadro','b1 b2 a4','0:1 1.5:.55 2:.75 3:.6 3.5:.5',exato='HDrumL_Hit_v2|HDrumL_HitMuted_v2',vel=.55);P.bate('tambor','b1 b2 a4','0:.9|0:.7 3:.5',exato='_mf_|_pp_',vel=.5);P.bate('pandeiro','a2 b1 b2 a4','2:.6|2:.5 3.5:.35',exato='Hit_v1|Shake',vel=.4)
    T="G4:1.5 A4:.5 Bb4:2 | A4:1 F4:1 C5:2 | Bb4:1 A4:1 G4:1 E4:1 | G4:3 D4:1 | F4:1 G4:1 Bb4:1 D5:1 | C5:2 A4:1 F4:1 | A4:1.5 G4:.5 F4:1 D4:1 | G4:3 -:1"
    T2="G4:1.5 A4:.5 Bb4:1 D5:1 | C5:2 A4:2 | E5:2 D5:1 C5:1 | D5:3 A4:1 | Bb4:1 C5:1 D5:1 F5:1 | C5:2 A4:1 C5:1 | Bb4:1.5 A4:.5 G4:1 A4:1 | G4:3 -:1"
    TB="D5:2 F5:2 | C5:3 A4:1 | Bb4:1 C5:1 D5:2 | A4:3 F4:1 | G4:1 C5:1 E5:2 | D5:2 Bb4:1 F4:1 | A4:1 C5:1 F5:1 C5:1 | D5:3 -:1"
    P.mel('doce_b','a1',T,.55);P.mel('doce','a2',T2,.55);P.mel('solo','b1',TB,.5);P.mel('clarinete','a3',T,.5);P.mel('doce_b','a3',"D4:4 | C4:4 | E4:4 | D4:4 | D4:4 | C4:4 | D4:4 | D4:3 -:1",.4,nome='db2',lider=False)
    P.mel('fagote','q',"Bb3:3 A3:1 | F3:4 | G3:3 Bb3:1 | D4:4 | Eb4:3 D4:1 | Bb3:4 | G3:2 Bb3:2 | A3:3 -:1",.5)
    P.mel('trompa','b2',sobe(TB,-1),.55);P.mel('solo','b2',TB,.52);P.mel('doce','a4',T2,.55);P.mel('solo','a4',T,.45);P.mel('trompa','a4',"Bb3:4 | A3:4 | G3:4 | A3:4 | Bb3:4 | C4:4 | Bb3:4 | G3:3 -:1",.4,nome='tr2',lider=False)
    P.mel('doce_b','f',"D5:2 Bb4:2 | C5:2 A4:2 | G4:4 | -:4",.42);P.mel('doce_b','i',"-:4 | -:4 | G4:2 E4:2 | D4:3 -:1",.4)
    for b in(0,4,20,36,52):P.toca('tubular',b*4,7,67 if b%8==4 else 62,.35,ganho=.7)
    P.entra('b2',v=.45);return P,dict(seg=2.6,molhado=.9)
def bosque():
    # floresta antiga com a cabeça de pedra: madeira batida, ocarina e flauta grave. Mi menor, 6/8
    A='Em Em D D C C Bm Em';A2='Em G D A C Am Bm Em';B='G D Am Em C G A B';C='Em Em F F Em Em F Em'
    P=Peca('bosque',184,6,[('i','Em Em Em Em Em Em D Em'),('a1',A),('a2',A2),('b1',B),('c1',C),('a3',A),('b2',B),('c2',C),('a4',A2),('b3',B),('f','Em Em D Em C D Em Em')],dict(i=.6,a1=.72,a2=.82,b1=.9,c1=.62,a3=.85,b2=.98,c2=.66,a4=.95,b3=1.05,f=.6),seed=103)
    P.ost('marimba','i a1 a2 b1 a3 b2 a4 b3 f','0! 2 3 4 3 2|0! 3 2 3 4 2',1,45,.5,1.4);P.ost('balafon','a2 b1 b2 a4 b3','. . 3 . 4 .|. 4 . . 3 .',1,64,.42,.9,lim=(61,84));P.ost('harpa_f','b1 c1 b2 c2 b3','0! 2 3 5 4 3',1,52,.42,2.2)
    P.baixo('baixo_p','a1 a2 b1 a3 b2 a4 b3','0:0:2.6 3:5:2:.6|0:0:2.6 5:5:1:.5',36,.5);P.baixo('baixo','b1 c1 b2 c2 b3 a4','0:0:6:.8',36,.46);P.baixo('orgao_p','i c1 c2 f','0:0:6:.8',40,.4)
    P.pad('cello','a2 b1 c1 a3 b2 c2 a4 b3',43,58,2,.36);P.pad('viola','b1 b2 a4 b3',55,70,2,.33);P.pad('viola_t','c1 c2 i',55,69,2,.34);P.pad('violino','b3',64,79,2,.33);P.pad('coro_g','c1 c2 b2 b3',50,63,2,.4)
    P.bate('tambor_m','a1 a2 a3','0:.9 3:.45|0:.8 4:.4',exato='_mp_|_p_1',vel=.45);P.bate('tambor','b1 b2 a4 b3','0:1 3:.5|0:.9 3:.5 5:.4',exato='_mf_|_pp_',vel=.55);P.bate('quadro','b2 a4 b3','2:.5 5:.5',exato='HDrumS_Hit_v2|HDrumS_HitMuted_v2',vel=.42)
    P.mel('ocarina','a1',"E5:2 F#5:1 G5:3 | B5:3 G5:2 F#5:1 | A5:3 F#5:2 D5:1 | F#5:5 -:1 | G5:2 E5:1 C5:3 | E5:3 G5:3 | F#5:2 D5:1 B4:3 | E5:5 -:1",.5)
    T2="E4:2 F#4:1 G4:3 | D5:3 B4:3 | A4:2 F#4:1 D4:3 | E4:3 C#5:3 | C5:3 G4:3 | A4:2 G4:1 E4:3 | F#4:3 D4:3 | E4:5 -:1"
    TB="G4:3 B4:3 | A4:3 F#4:3 | C5:3 A4:2 E4:1 | G4:4 B4:2 | E5:3 C5:3 | D5:2 B4:1 G4:3 | C#5:3 E5:3 | D#5:5 -:1"
    P.mel('doce_b','a2',T2,.55);P.mel('clarinete','b1',TB,.5);P.mel('clarinete','c1',"B3:3 E4:3 | G4:6 | A4:3 C5:3 | A4:3 F4:3 | G4:3 E4:3 | B3:6 | C4:3 A3:3 | B3:5 -:1",.45,nome='L_cl2')
    P.mel('ocarina','a3',"E5:2 F#5:1 G5:3 | B5:3 G5:2 F#5:1 | A5:3 F#5:2 D5:1 | F#5:5 -:1 | G5:2 E5:1 C5:3 | E5:3 G5:3 | F#5:2 D5:1 B4:3 | E5:5 -:1",.5);P.mel('fagote','a3',"B3:6 | G3:6 | A3:6 | F#3:6 | E3:6 | G3:6 | F#3:6 | G3:5 -:1",.4,lider=False)
    P.mel('trompa','b2',sobe(TB,-1),.55);P.mel('solo','b2',TB,.45);P.mel('doce_b','c2',"E4:3 G4:3 | B4:6 | C5:3 A4:3 | F4:6 | E4:3 G4:3 | B4:3 G4:3 | A4:3 F4:3 | E4:5 -:1",.45)
    P.mel('doce_b','a4',T2,.5);P.mel('solo','a4',T2,.5,oit=1);P.mel('trompa','b3',sobe(TB,-1),.62);P.mel('violino','b3',TB,.55,nome='L_v');P.mel('ocarina','f',"-:6 | B5:3 G5:3 | F#5:3 A5:3 | E5:6 | G5:3 E5:3 | F#5:3 D5:3 | E5:5 -:1 | -:6",.42)
    P.entra('b2 b3',v=.42);return P,dict(seg=2.9,molhado=1.)
def altheon():
    # jardim suspenso com o dragão de mármore, no fim da tarde: harpa, flauta e cordas largas. Lá menor, 60 bpm
    A='Am G F C Dm Am/C Bb E';B='F G Am Em F C/E Dm E'
    P=Peca('altheon',60,4,[('i','Am Am F Am'),('a1',A),('b1',B),('q','Am F Am F Dm Bb E E'),('a2',A),('b2',B),('f','Am F Dm E')],dict(i=.6,a1=.72,b1=.88,q=.6,a2=.9,b2=1.08,f=.6),seed=104)
    P.ost('harpa_f','i a1 a2 f','0! 2 3 4 5 4 3 2|0! 2 3 5 4 3 5 4',.5,45,.46,2.2);P.ost('harpa_f','b1 b2','0! 3 4 5 6 5 4 3',.5,45,.46,2.2);P.ost('sino','q','5 . . 4 . . 6 .|. 4 . . 5 . . .',.5,57,.36,3.,lim=(72,92))
    P.baixo('baixo','a1 b1 q a2 b2 f','0:0:4',36,.48);P.baixo('orgao_p','i q f','0:0:4',40,.4);P.baixo('tuba','b2','0:0:4:.8',38,.5)
    P.pad('cello','a1 b1 q a2 b2 f',45,59,2,.38);P.pad('viola','b1 a2 b2',55,70,2,.34);P.pad('violino_t','i q',69,82,2,.32);P.pad('violino','a2 b2',64,80,2,.32);P.pad('coro_a','b1 q b2',60,74,3,.4);P.pad('coro_g','i b2',50,62,2,.4)
    P.bate('tambor','b1 a2','0:.8|0:.6 3:.45',exato='_pp_|_mf_',vel=.45);P.bate('timpano','b2','0:1 3:.5|0:.9 2.5:.45 3:.6',vel=.5,midi=41);P.bate('bumbo','b2','0:1 2:.5',exato='bdrum_mp_|bdrum_mf_',vel=.5)
    T="A4:2 B4:1 C5:1 | D5:2 B4:1 G4:1 | A4:3 C5:1 | G4:3 E4:1 | F4:1 A4:1 D5:2 | C5:2 A4:2 | F5:2 D5:1 Bb4:1 | B4:3 -:1"
    TB="C5:2 F5:2 | D5:2 B4:1 D5:1 | E5:3 C5:1 | B4:3 G4:1 | A4:1 C5:1 F5:2 | E5:2 C5:1 G4:1 | F5:1 E5:1 D5:1 A4:1 | G#4:3 -:1"
    P.mel('flauta','a1',T,.5);P.mel('solo','b1',TB,.52);P.mel('trompa','q',"E4:4 | C4:3 A3:1 | E4:3 C4:1 | A3:4 | D4:3 F4:1 | D4:4 | B3:4 | E4:3 -:1",.42)
    P.mel('oboe','a2',T,.48);P.mel('trompa','a2',"E4:4 | D4:4 | C4:4 | E4:4 | A4:4 | E4:4 | D4:4 | E4:3 -:1",.42,nome='tr2',lider=False);P.mel('violino','b2',TB,.62,nome='L_v');P.mel('trompa','b2',sobe(TB,-1),.62);P.mel('flauta','f',"E5:3 C5:1 | A4:4 | F5:2 D5:2 | B4:3 -:1",.42)
    for i,m in((1,81),(3,76),(12+8,81),(22,77),(24,81),(26,75)):P.toca('taca',i*4,7,m if m!=77 else 76,.38)
    P.entra('b2',v=.55,gongo=True);return P,dict(seg=3.6,molhado=1.1)
def nerethis():
    # o rio dos mortos: compasso de barco, piano grave, clarinete e o canto da estátua. Si menor, 6/8 lento
    A='Bm Bm G G Em Em F# F#';A2='Bm D G Em Bm/F# C F# Bm';B='G D/F# Em Bm G Em C F#'
    P=Peca('nerethis',150,6,[('i','Bm Bm Bm Bm G G F# F#'),('a1',A),('a2',A2),('b1',B),('q','Bm Bm C C Bm Bm C F#'),('a3',A),('b2',B),('a4',A2),('f','Bm G Em F# Bm G Bm Bm')],dict(i=.6,a1=.72,a2=.85,b1=.92,q=.6,a3=.85,b2=1.08,a4=.95,f=.58),seed=105)
    P.ost('piano','i a1 a2 q a3 a4 f','0! 2 3 2 3 2|0! 3 4 3 2 3',1,47,.42,2.4);P.ost('harpa_f','b1 b2 a4','0! 2 3 4 3 2',1,47,.46,2.);P.baixo('piano','b1 b2 a1 a3','0:0:5.5:1',35,.5,nome='pno_b')
    P.baixo('baixo','a1 a2 b1 q a3 b2 a4 f','0:0:6',35,.48);P.baixo('orgao_p','i q f','0:0:6',38,.42);P.baixo('tuba','b2','0:0:6:.75',35,.5)
    P.pad('cello','a2 b1 a3 b2 a4 q',42,57,2,.38);P.pad('viola','b1 b2 a4',54,69,2,.34);P.pad('viola_t','q i',54,67,2,.34);P.pad('coro_a','a2 b1 b2 q',59,73,3,.42);P.pad('coro_g','i a3 b2 f',47,60,2,.4);P.pad('violino','b2',64,79,2,.33)
    P.bate('bumbo','b1 b2 a4','0:.9 3:.45',exato='bdrum_p_|bdrum_mp_',vel=.5);P.bate('tambor','a1 a3 q','0:.6|-0:0',exato='_pp_',vel=.4);P.bate('timpano','b2','0:.9 3:.5 5:.4',vel=.5,midi=41)
    P.mel('clarinete','a1',"B3:3 C#4:3 | D4:4 F#4:2 | E4:3 D4:3 | B3:5 -:1 | G4:3 E4:3 | B3:3 E4:3 | C#4:6 | A#3:5 -:1",.5)
    T2="B4:3 C#5:3 | D5:4 A5:2 | G5:3 D5:3 | E5:5 -:1 | F#5:3 D5:3 | E5:3 C5:3 | A#4:3 C#5:3 | B4:5 -:1";TB="D5:3 G5:3 | F#5:4 D5:2 | E5:3 B4:3 | D5:5 -:1 | B4:3 D5:3 | G5:4 E5:2 | E5:3 G5:3 | F#5:5 -:1"
    P.mel('solo','a2',T2,.5);P.mel('doce_b','b1',sobe(TB,-1),.5);P.mel('solo','b1',"B4:6 | A4:6 | G4:6 | F#4:6 | G4:6 | B4:6 | G4:6 | A#4:5 -:1",.36,nome='sv2',lider=False)
    P.mel('trompa','q',"F#4:6 | D4:6 | E4:3 G4:3 | C4:6 | D4:3 F#4:3 | B3:6 | C4:3 E4:3 | C#4:5 -:1",.42);P.mel('fagote','a3',"B3:3 C#4:3 | D4:4 F#4:2 | E4:3 D4:3 | B3:5 -:1 | G4:3 E4:3 | B3:3 E4:3 | C#4:6 | A#3:5 -:1",.5)
    P.mel('violino','b2',TB,.6,nome='L_v');P.mel('trompa','b2',sobe(TB,-1),.6);P.mel('solo','a4',T2,.52);P.mel('clarinete','f',"F#4:3 D4:3 | B3:6 | G4:3 E4:3 | C#4:6 | D4:3 B3:3 | D4:6 | B3:5 -:1 | -:6",.42)
    for i,m in((1,78),(5,74),(3,71),(33,79),(35,76),(37,78),(39,73),(65,78),(68,74)):P.toca('taca',i*6,8,m,.4)
    for b in(0,16,32,48,64):P.toca('tubular',b*6,9,66 if b%32 else 71,.35,ganho=.7)
    P.entra('b2',v=.5,gongo=True);return P,dict(seg=4.2,brilho=.9,molhado=1.2)
