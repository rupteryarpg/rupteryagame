from arr import *
def atrio():
    # arcos de treino de frente para o mar: marcha contida, tambor de corda, trompas e trompete. Sol menor, 92 bpm
    A='Gm Gm F F Eb Bb/D Cm D';B='Bb F Cm Gm Eb Bb F D';C='Gm Eb Bb F Gm Eb Cm D'
    P=Peca('atrio',92,4,[('i','Gm Gm F D'),('a1',A),('b1',B),('q',C),('a2',A),('b2',B),('q2',C),('a3',A),('b3',B),('f','Gm F Eb D')],dict(i=.6,a1=.75,b1=.92,q=.6,a2=.85,b2=1.02,q2=.65,a3=.95,b3=1.08,f=.62),seed=110)
    P.ost('cello_s','a1 b1 a2 b2 a3 b3','0! . 0~ 0 2! . 2~ .|0! . 0~ 0 3! . 2~ .',.5,43,.5);P.ost('viola_s','b1 b2 a3 b3','. . 3 . . . 3~ 4|. . 4 . . 3~ 4 .',.5,55,.42);P.ost('harpa_f','i q q2 f','0! 2 3 4 5 4 3 2',.5,43,.45,2.);P.ost('violino_s','b3','3! 3~ 4 3~ 5 4~ 3 4~',.5,55,.4)
    P.baixo('baixo','a1 b1 q a2 b2 q2 a3 b3 f','0:0:4',36,.47);P.baixo('baixo_s','a1 b1 a2 b2 a3 b3','0:0:.9 2:5:.9:.8|0:0:.9 2:0:.9:.7 3:5:.9:.7',36,.5);P.baixo('tuba','b1 b2 a3 b3','0:0:1.8:.85 2:5:1.6:.65',36,.5)
    P.pad('cello','q q2 f',43,58,2,.4);P.pad('viola','b1 q a2 b2 q2 b3',55,70,2,.34);P.pad('violino','b2 b3',65,80,2,.33);P.pad('trombone','b1 b2 a3 b3',45,58,2,.42,'s');P.pad('coro_g','q q2 f i',50,62,2,.4);P.pad('coro_a','b3 q2',60,74,2,.4)
    P.bate('caixa','a1 a2','0:.8 1.5:.4 2:.6 3:.5 3.5:.35|0:.8 1.5:.4 2:.6 3:.5 3.25:.3 3.5:.4 3.75:.3',exato='_ns_Main_vl1|_ns_Main_vl2',vel=.45);P.bate('caixa','b1 b2 a3 b3','0:.9 .75:.35 1:.6 2:.75 3:.6 3.5:.4|0:.9 .75:.35 1:.6 2:.7 2.75:.35 3:.65 3.25:.35 3.5:.5 3.75:.35',exato='_ns_Main_vl2|_ns_Main_vl1',vel=.5)
    P.bate('bumbo','a1 b1 a2 b2 a3 b3','0:1 2:.6',exato='bdrum_mf_|bdrum_mp_',vel=.58);P.bate('tambor','q q2 i','0:.7|0:.5 3:.4',exato='_pp_|_mf_',vel=.45);P.bate('timpano','b2 b3 a3','0:1 2:.5 3:.55|0:.9 2:.5 3.5:.5',vel=.5,midi=41)
    T="G3:1.5 A3:.5 Bb3:2 | D4:3 Bb3:1 | C4:1.5 D4:.5 C4:1 A3:1 | F3:3 -:1 | G3:1 Bb3:1 Eb4:2 | D4:2 Bb3:2 | C4:1 Eb4:1 G4:1 Eb4:1 | D4:3 -:1";TB="F4:2 D4:1 F4:1 | A4:3 F4:1 | G4:2 Eb4:1 C4:1 | D4:3 -:1 | G4:2 Bb4:2 | F4:2 D4:2 | C5:2 A4:1 F4:1 | F#4:3 -:1";TC="Bb4:3 D5:1 | G5:2 Eb5:2 | D5:3 F5:1 | C5:4 | Bb4:2 D5:2 | Eb5:2 G5:2 | Eb5:2 C5:2 | D5:3 -:1"
    P.mel('trompa','a1',T,.58);P.mel('trompete','b1',TB,.5);P.mel('solo','q',TC,.46);P.mel('trompa','a2',T,.62);P.mel('oboe','a2',"D4:4 | Bb4:4 | A4:4 | C5:4 | Bb4:4 | F4:4 | G4:4 | F#4:3 -:1",.4,nome='ob2',lider=False);P.mel('trompete','b2',TB,.6);P.mel('violino','b2',TB,.55,nome='L_v');P.mel('clarinete','q2',sobe(TC,-1),.48)
    P.mel('trompa','a3',T,.7);P.mel('trombone','a3',T,.6,nome='tb2',lider=False);P.mel('trompete','b3',TB,.68);P.mel('violino','b3',sobe(TB,1),.6,nome='L_v');P.mel('trompa','b3',"D4:4 | C4:4 | Eb4:4 | Bb3:4 | Bb3:2 Eb4:2 | D4:4 | C4:4 | D4:3 -:1",.6,nome='tr2',lider=False);P.mel('trompa','f',"D4:3 Bb3:1 | C4:3 A3:1 | G3:2 Bb3:2 | A3:3 -:1",.5)
    P.entra('b1 b2',v=.45);P.entra('b3',v=.6);return P,dict(seg=2.9,molhado=1.)
def eter():
    # cristais sobre as nuvens, de noite: sinos de mão, taças, harpa e um baixo enorme embaixo. Dó sustenido menor, 50 bpm
    A='C#m A E B F#m C#m D G#';B='A B C#m E A F#m D G#'
    P=Peca('eter',50,4,[('i','C#m A C#m G#'),('a1',A),('b1',B),('q','C#m D C#m D'),('a2',A),('b2',B)],dict(i=.65,a1=.78,b1=.9,q=.65,a2=.92,b2=1.06),seed=111)
    P.tr=1 # escrita em dó sustenido, soa em ré menor: o som ambiente do lugar tem sinos em Ré, Sol e Lá
    P.ost('sino','i a1 a2 q','3! . 5 . 4 . 6 .|4! . 6 . 5 . 7 .',.5,49,.4,3.,lim=(66,94));P.ost('harpa_f','a1 a2 b1 b2','0! 2 3 4 5 4 3 4',.5,45,.44,2.4);P.ost('glock','b1 b2','. . . 5 . . 6 .|. 6 . . . 5 . .',.5,57,.32,2.,lim=(79,96));P.ost('piano','b1 b2 a2','0! . . . 2 . . .',.5,37,.42,3.)
    P.baixo('baixo','i a1 b1 q a2 b2','0:0:4',33,.5);P.baixo('orgao_p','a1 b1 a2 b2 q','0:0:4:.9',37,.45);P.baixo('tuba','b2','0:0:4:.75',33,.5)
    P.pad('cello','a1 b1 a2 b2 i',44,58,2,.38);P.pad('viola','b1 a2 b2',55,69,2,.34);P.pad('violino_t','i q a1',68,82,2,.32);P.pad('violino','b1 b2',64,80,2,.32);P.pad('coro_a','a1 b1 a2 b2 q',59,73,3,.42);P.pad('coro_g','b2 q',49,61,2,.42)
    P.bate('tambor','b1 a2','0:.7|-0:0',exato='_pp_|_mf_',vel=.45);P.bate('timpano','b2','0:1 3:.45|0:.9 2.5:.4 3:.5',vel=.5,midi=41);P.bate('bumbo','b2 b1','0:.8',exato='bdrum_mp_|bdrum_p_',vel=.5)
    TA="C#5:2 D#5:1 E5:1 | C#5:3 A4:1 | B4:2 G#4:2 | F#4:4 | A4:2 C#5:1 F#5:1 | E5:3 C#5:1 | D5:2 A4:2 | C5:3 -:1";TB="E5:2 C#5:2 | F#5:3 D#5:1 | E5:2 G#5:2 | B5:4 | A5:2 E5:2 | F#5:2 C#5:1 A4:1 | D5:2 F#5:2 | D#5:3 -:1"
    P.mel('doce_b','a1',TA,.5);P.mel('solo','b1',TB,.48);P.mel('trompa','q',"G#4:4 | F#4:3 D4:1 | E4:4 | F#4:2 A4:2",.42);P.mel('flauta','a2',TA,.5);P.mel('trompa','a2',"G#3:4 | A3:4 | B3:4 | F#3:4 | A3:4 | G#3:4 | A3:4 | G#3:3 -:1",.42,nome='tr2',lider=False);P.mel('violino','b2',TB,.6,nome='L_v');P.mel('trompa','b2',sobe(TB,-1),.6)
    for i in range(0,len(P.H),2):
        pcs=acorde(P.H[i])[0];c=[m for m in(75,78,82,86,80,76,73,85) if m%12 in pcs];P.toca('taca',i*4,8,c[(i//2)%len(c)],.42)
    P.entra('b2',v=.5,gongo=True);return P,dict(seg=4.6,brilho=1.05,molhado=1.25)
def harpias():
    # charneca debaixo de temporal, com os ninhos: vento nas violas, trompa de caça e tambor de trovão. Si menor, 6/8 andando
    A='Bm Bm G A Bm D Em F#';B='G A Bm F#m G D Em F#';C='Em Bm Em Bm C C F# F#'
    P=Peca('harpias',264,12,[('i','Bm Bm G F#'),('a1',A),('b1',B),('q',C),('a2',A),('b2',B),('q2',C),('b3',B),('f','Bm G Em F#')],dict(i=.6,a1=.76,b1=.92,q=.64,a2=.9,b2=1.03,q2=.68,b3=1.08,f=.62),seed=112)
    P.ost('viola_s','a1 b1 a2 b2 b3','0! 2~ 3~ 2 3~ 4~ 3! 2~ 3~ 2 3~ 2~',1,54,.45);P.ost('cello_s','a1 b1 a2 b2 b3','0! . 0~ 0 . . 2! . 0~ 0 . .',1,43,.5);P.ost('harpa_f','i q q2 f','0! 2 3 4 5 4 3 4 5 6 5 3',1,47,.42,2.6);P.ost('violino_s','b2 b3','3! . 4~ 3 . 4~ 5! . 4~ 3 . 4~',1,54,.38)
    P.baixo('baixo','a1 b1 q a2 b2 q2 b3 f','0:0:12',35,.47);P.baixo('baixo_s','a1 b1 a2 b2 b3','0:0:2 6:5:2:.8 9:0:2:.6',35,.5);P.baixo('tuba','b2 b3','0:0:5.5:.85 6:5:5:.6',35,.5)
    P.pad('viola_t','i q q2 a1 f',57,71,2,.38);P.pad('violino_t','q q2 b1 a2',69,83,2,.33);P.pad('cello','b1 q a2 b2 q2 b3',42,57,2,.38);P.pad('coro_g','i q q2 b3 f',47,61,2,.42);P.pad('coro_a','b2 b3',60,74,2,.4);P.pad('violino','b3',64,80,2,.33);P.pad('trombone','b2 b3',45,59,2,.4)
    P.bate('tambor','a1 a2','0:1 9:.5|0:.8 6:.5 10:.4',exato='_mf_|_pp_',vel=.52);P.bate('tambor','b1 b2 b3','0:1 4:.4 6:.75 9:.55|0:1 6:.7 9:.55 10:.45 11:.5',exato='_mf_|_f_1',vel=.58);P.bate('bumbo','q q2 i','0:.8|0:.6 9:.4',exato='bdrum_mp_|bdrum_p_',vel=.5);P.bate('timpano','b2 b3','0:1 6:.5 10:.45|0:.9 6:.5 9:.5',vel=.5,midi=41)
    T="B3:4 C#4:2 D4:6 | F#4:9 D4:3 | B3:6 D4:6 | E4:6 C#4:6 | D4:6 F#4:6 | A4:9 F#4:3 | G4:6 E4:6 | C#4:9 -:3";TB="D5:6 B4:3 D5:3 | E5:9 C#5:3 | F#5:6 D5:6 | C#5:9 -:3 | B4:3 D5:3 G5:6 | F#5:6 A5:6 | G5:6 E5:3 B4:3 | A#4:9 -:3";TC="G4:9 E4:3 | D4:12 | G4:6 B4:6 | F#4:9 -:3 | E4:6 G4:6 | C5:9 G4:3 | F#4:6 A#4:6 | C#5:9 -:3"
    P.mel('trompa','a1',T,.58);P.mel('solo','b1',TB,.5);P.mel('clarinete','q',TC,.48);P.mel('trompa','a2',T,.65);P.mel('flauta','a2',"-:12 | F#5:2 G5:1 F#5:1 E5:1 D5:1 F#5:6 | -:12 | E5:2 F#5:1 E5:1 D5:1 C#5:1 E5:6 | -:12 | A5:2 B5:1 A5:1 G5:1 F#5:1 A5:6 | -:12 | C#5:2 D5:1 C#5:1 B4:1 A#4:1 C#5:6",.45,nome='fl2',lider=False)
    P.mel('violino','b2',TB,.6,nome='L_v');P.mel('trompa','b2',sobe(TB,-1),.65);P.mel('oboe','q2',TC,.46);P.mel('violino','b3',TB,.66,nome='L_v');P.mel('trompete','b3',TB,.55);P.mel('trompa','b3',"D4:12 | C#4:12 | B3:6 D4:6 | A3:12 | B3:6 D4:6 | A3:6 D4:6 | B3:6 E4:6 | C#4:9 -:3",.6,nome='tr2',lider=False);P.mel('trompa','f',"D4:9 B3:3 | B3:12 | G3:6 B3:6 | A#3:9 -:3",.48)
    P.entra('b1 b2',v=.5);P.entra('b3',v=.62,gongo=True);return P,dict(seg=3.3,molhado=1.08)
def muralhas():
    # paredes que respiram e olhos no escuro: coração torto, metais que incham e somem, violoncelos em tremor. Dó menor com trítono, 58 bpm
    A='Cm Cm F#dim7 F#dim7 Cm Ab G G';B='Cm Db Cm F#dim7 Fm Cm Db G'
    P=Peca('muralhas',58,4,[('i','Cm Cm F#dim7 G'),('a1',A),('b1',B),('q','Cm Cm Db Db Cm Cm F#dim7 G'),('a2',A),('b2',B),('f','Cm Db Cm G')],dict(i=.66,a1=.78,b1=.9,q=.66,a2=.92,b2=1.06,f=.64),seed=113)
    P.esc=escala('C Db Eb F G Ab Bb')
    # respiração: um compasso enche, o outro solta
    for i,h in enumerate(P.H):
        f=P.forca[P.sec[i]];pcs,bx,rz=acorde(h);o=[(0,.12),(.85,1.),(1,.8)] if i%2==0 else [(0,.8),(.8,.12),(1,.08)]
        for m in(perto(rz,38),perto(pcs[2],45)):P.toca('trombone',i*4,4,m,.46*f,curva=o,liga=i%2==1)
        P.toca('tuba',i*4,4,perto(bx,33),.42*f,curva=o,liga=i%2==1)
        if P.sec[i] in('b1','a2','b2','q'):
            for m in vozes(pcs,50,62,None,2):P.toca('coro_g',i*4,4,m,.5*f,curva=o,liga=True)
    P.baixo('baixo_t','i a1 q f','0:0:4',36,.45);P.baixo('baixo','b1 a2 b2','0:0:4',36,.47);P.baixo('piano','a1 b1 a2 b2','0:0:3.5:1 2.5:^:1.4:.4|0:0:3.5:.8',36,.48)
    P.pad('cello_t','i a1 q a2 f',42,56,2,.4);P.pad('cello','b1 b2',43,57,2,.38);P.pad('viola_t','a1 b1 a2 b2',55,68,2,.35);P.pad('violino_t','q b2',68,81,2,.32);P.pad('coro_a','b2',60,74,3,.44)
    P.ost('piano','b1 a2 b2 q','. . 4 . . 3 . 5|. 5 . . 4 . . 3',.5,48,.3,2.6,nome='pno_a');P.ost('harpa_f','b2 a2','0! . 2 . 3 . 2 .',.5,48,.42,2.)
    P.bate('bumbo','i a1 b1 q a2 b2 f','0:1 .5:.6 2.75:.4|0:.95 .5:.55',exato='bdrum_mp_|bdrum_mf_',vel=.58);P.bate('tambor','b2 a2','0:.9 2:.5|0:.8 2.5:.5 3:.6',exato='_mf_|_pp_',vel=.52)
    T="C4:2 D4:1 Eb4:1 | G4:4 | F#4:3 Eb4:1 | C4:4 | Eb4:3 C4:1 | Ab3:2 Eb4:2 | D4:2 B3:2 | G3:3 -:1";TB="G4:2 Eb4:2 | F4:3 Db4:1 | Eb4:2 C4:2 | A4:2 F#4:2 | Ab4:2 F4:2 | Eb4:3 G4:1 | F4:2 Ab4:2 | B4:3 -:1"
    P.mel('fagote','a1',T,.55);P.mel('clarinete','b1',TB,.5);P.mel('solo','q',"Eb5:4 | C5:4 | Db5:3 F5:1 | Ab4:4 | G4:4 | Eb5:3 C5:1 | C5:2 F#5:2 | D5:3 -:1",.42);P.mel('trompa','a2',T,.6);P.mel('clarinete','a2',sobe(T,1),.42,nome='cl2',lider=False);P.mel('violino','b2',sobe(TB,1),.58,nome='L_v');P.mel('trompa','b2',TB,.62);P.mel('fagote','f',"Eb4:3 C4:1 | Db4:4 | C4:3 G3:1 | B3:3 -:1",.48)
    for i,m in((2,78),(6,82),(10,75),(16,79),(22,80),(26,78),(33,79),(42,80)):P.toca('taca',i*4,8,m,.36)
    for b in(0,20,28):P.toca('gongo',b*4,16,None,.34,exato='gong_hit_mp.wav|gong_hit_p.wav',ganho=.9)
    P.entra('b2',prato=False,v=.55);return P,dict(seg=3.6,brilho=.8,molhado=1.15)
def coroa():
    # trono do sol: coral de metais com sinos e órgão, largo e grave. Mi bemol maior que cai em dó menor, 63 bpm
    A='Eb Bb/D Cm Gm Ab Eb/G Fm Bb';B='Cm Ab Eb Bb Cm Ab Fm G';C='Ab Bb Cm Cm Ab Fm G G'
    P=Peca('coroa',63,4,[('i','Cm Ab Fm Bb'),('a1',A),('b1',B),('q',C),('a2',A),('b2',B),('f','Cm Ab Fm Bb')],dict(i=.65,a1=.78,b1=.92,q=.68,a2=.95,b2=1.08,f=.64),seed=114)
    P.ost('harpa_f','i a1 q f b1','0! 2 3 4 5 4 3 2|0! 3 4 5 6 5 4 3',.5,39,.45,2.2);P.ost('viola_s','a2 b2','0! . 2~ 3 . 2~ 3 .',.5,55,.4);P.ost('cello_s','b2 a2','0! . 0~ 0 . 0~ 2 .',.5,43,.48)
    P.baixo('baixo','a1 b1 q a2 b2 f','0:0:4',34,.48);P.baixo('orgao_fp','a1 b1 a2 b2','0:0:4:.8',36,.42);P.baixo('tuba','b1 a2 b2','0:0:4:.85',34,.5)
    P.pad('cello','a1 b1 q a2 b2 i',43,57,2,.38);P.pad('trombone','a1 b1 a2 b2',46,60,2,.42,'s');P.pad('viola','q b1 a2 b2',55,69,2,.34);P.pad('violino','b1 a2 b2',65,80,2,.33);P.pad('orgao','b1 b2',60,76,3,.35,'r');P.pad('coro_a','q b2 a2 f',60,74,3,.42);P.pad('coro_g','i q b2',50,62,2,.42)
    P.bate('timpano','b1 a2 b2','0:1 3:.45|0:.9 2.5:.4 3:.5 3.5:.45',vel=.5,midi=41);P.bate('bumbo','b1 a2 b2','0:.9 2:.45',exato='bdrum_mp_|bdrum_mf_',vel=.52);P.bate('tambor','a1 q','0:.6|-0:0',exato='_pp_|_mf_',vel=.45)
    T="Eb4:2 F4:1 G4:1 | Bb4:2 F4:2 | G4:2 Eb4:1 C4:1 | D4:3 Bb3:1 | C4:2 Eb4:2 | G4:2 Bb4:2 | Ab4:2 F4:1 C4:1 | D4:3 -:1";TB="C5:2 G4:2 | Ab4:2 C5:1 Eb5:1 | Bb4:3 G4:1 | F4:4 | Eb4:1 F4:1 G4:2 | C5:2 Ab4:2 | F4:2 Ab4:2 | G4:3 -:1";TC="C5:2 Eb5:2 | D5:2 F5:2 | Eb5:3 C5:1 | G4:4 | Ab4:2 C5:2 | F5:2 C5:2 | B4:2 D5:2 | G5:3 -:1"
    P.mel('trompa','a1',T,.6);P.mel('trompete','b1',TB,.52);P.mel('solo','q',TC,.48);P.mel('trompa','a2',T,.7);P.mel('violino','a2',sobe(T,1),.55,nome='L_v');P.mel('trompete','b2',TB,.68);P.mel('violino','b2',TB,.6,oit=1 if 0 else 0,nome='L_v');P.mel('trompa','b2',"Eb4:4 | Eb4:4 | G4:2 Eb4:2 | D4:4 | C4:4 | Eb4:4 | C4:2 F4:2 | D4:3 -:1",.62,nome='tr2',lider=False);P.mel('trompa','f',"G4:2 Eb4:2 | C4:4 | Ab3:2 C4:2 | D4:3 -:1",.48)
    for b in(0,4,8,12,16,20,24,28,32,36,40):P.toca('tubular',b*4,8,perto(acorde(P.H[b])[1],67),.38,ganho=.75 if b<28 else 1.)
    P.entra('b1',v=.5);P.entra('a2',v=.5);P.entra('b2',v=.62,gongo=True);return P,dict(seg=4.2,molhado=1.15)
def gvg():
    # coliseu, uma guilda contra a outra: tambores de guerra e metais. Mi menor, 126 bpm
    A='Em Em C D Em G Am B';B='G D Am Em C G F#dim B';C='Am Am Em Em F F B B'
    P=Peca('gvg',126,4,[('i','Em Em Em B'),('a1',A),('a2',A),('b1',B),('c1',C),('a3',A),('b2',B),('c2',C),('a4',A),('b3',B),('f','Em C Am B')],dict(i=.7,a1=.78,a2=.86,b1=.94,c1=.8,a3=.9,b2=1.,c2=.86,a4=1.02,b3=1.1,f=.8),seed=115)
    P.ost('cello_s','a1 a2 b1 c1 a3 b2 c2 a4 b3 f','0! 0~ 0~ 0! 0~ 0~ 2! 0~',.5,40,.55);P.ost('viola_s','a2 b1 a3 b2 a4 b3','3! 2~ 3~ 4! 3~ 2~ 3! 4~',.5,52,.45);P.ost('violino_s','b2 b3 a4','3! 4~ 5~ 4! 3~ 4~ 5! 4~',.5,52,.42)
    P.baixo('baixo_s','a1 a2 b1 c1 a3 b2 c2 a4 b3 f','0:0:.8 1.5:0:.8:.7 3:5:.8:.8',35,.55);P.baixo('baixo','b1 c1 b2 c2 a4 b3','0:0:4:.8',35,.46);P.baixo('tuba_s','a1 a2 a3 a4 b2 b3','0:0:.8:1 1.5:0:.6:.7 3:5:.6:.8',35,.55)
    P.pad('trombone','b1 c1 b2 c2 b3 a4',45,59,2,.46,'ac');P.pad('viola','c1 c2 b3',55,69,2,.36);P.pad('violino','c2 b3',64,80,2,.35);P.pad('coro_g','c1 c2 i',48,62,2,.45);P.pad('coro_a','b3 c2',60,74,2,.44)
    P.bate('tambor','i a1 a2 b1 c1 a3 b2 c2 a4 b3 f','0:1 1.5:.55 2.5:.5 3:.7|0:1 1.5:.55 2:.5 3:.7 3.5:.6',exato='_mf_|_f_1',vel=.62);P.bate('tambor_v','a2 b1 a3 b2 a4 b3','1:.45 2:.6 3.5:.45|1:.45 2:.6 2.75:.4 3.5:.5',exato='_mf|_f_',vel=.55);P.bate('bumbo','a1 a2 b1 c1 a3 b2 c2 a4 b3','0:1 2:.6',exato='bdrum_f_|bdrum_mf_',vel=.62);P.bate('caixa','b1 a3 b2 a4 b3','0:.7 .5:.35 1:.7 1.75:.35 2:.7 2.5:.4 3:.75 3.5:.45 3.75:.35',exato='_ns_Main_vl2|_ns_Main_vl1',vel=.5);P.bate('timpano','b1 b2 b3 a4','0:1 1.5:.5 3:.65|0:1 3:.6 3.5:.6',vel=.55,midi=41)
    T="E4:1.5 F#4:.5 G4:2 | B4:3 G4:1 | E4:1 G4:1 C5:2 | A4:3 F#4:1 | G4:1.5 F#4:.5 E4:2 | D4:2 B3:1 D4:1 | E4:1 A4:1 C5:1 A4:1 | B4:3 -:1";TB="D5:2 B4:1 G4:1 | A4:3 F#4:1 | C5:2 A4:1 C5:1 | B4:3 -:1 | E5:2 C5:1 G4:1 | D5:2 B4:2 | A4:1 C5:1 F#5:1 C5:1 | D#5:3 -:1";TC="A3:2 C4:2 | E4:4 | B3:2 E4:2 | G4:4 | F4:2 A4:2 | C5:3 A4:1 | B4:2 F#4:2 | D#4:3 -:1"
    P.mel('trompa','a1',T,.65);P.mel('trompa','a2',T,.72);P.mel('oboe','a2',T,.55,nome='ob2',lider=False);P.mel('trompete','b1',TB,.62);P.mel('trombone','c1',TC,.65,nome='L_tb');P.mel('trompa','a3',T,.75);P.mel('violino','a3',sobe(T,1),.6,nome='L_v');P.mel('trompete','b2',TB,.72);P.mel('violino','b2',TB,.62,nome='L_v');P.mel('trompa','c2',TC,.75);P.mel('trombone','c2',TC,.65,nome='L_tb')
    P.mel('trompete','a4',T,.75);P.mel('trompa','a4',T,.75);P.mel('trompete','b3',TB,.8);P.mel('violino','b3',sobe(TB,0),.7,nome='L_v');P.mel('trompa','b3',"B3:4 | D4:4 | C4:2 E4:2 | E4:4 | G4:4 | D4:2 G4:2 | A4:4 | F#4:3 -:1",.7,nome='tr2',lider=False)
    P.entra('a1 b1 a3',v=.5);P.entra('b2 a4 b3',v=.62);P.entra('c1 c2',v=.5,rolo=False,prato=False,gongo=True);return P,dict(seg=2.8,alvo=-18.8)
