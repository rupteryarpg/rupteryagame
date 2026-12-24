# 3 · O MACHADO DE BRONZE — chefe (Minotauro). Ré menor, 138 bpm. Cordas em ataque curto, cravo, metais, órgão e tímpano
from orq import *
A=['Dm','Dm','Bb','C','Dm','Dm','Gm','A'];B=['Bb','C','Am','Dm','Bb','C','A','A'];C_=['Gm','Gm','Dm','Dm','Eb','Eb','A','A']
S=[('intro',['Dm']*4+['Bb','C','A','A']),('a1',A),('a2',A),('b1',B),('c1',C_),('orgao',['Dm','C','Bb','A','Gm','Dm/F','Eb','A']),('a3',A),('b2',B),('c2',C_),('a4',A),('fim',['Dm','C','Bb','A','Dm','Bb','A','A'])]
pos={};H=[];sec=[]
for k,h in S:pos[k]=len(H);H+=h;sec+=[k]*len(h)
O=Obra(138,4*len(H),seed=37);r=O.r;cp=lambda k:pos[k]*4
forte={'intro':.45,'a1':.6,'a2':.68,'b1':.72,'c1':.75,'orgao':.4,'a3':.7,'b2':.76,'c2':.78,'a4':.82,'fim':.6}
va=None
for i,h in enumerate(H):
    pcs,bx,rz=acorde(h);s=sec[i];t=i*4;f=forte[s];x=perto(rz,50);b=perto(bx,38);q=x+7;t3=min(z for z in range(x+3,x+6) if z%12 in pcs)
    # motor: violoncelo e viola em colcheias, 3+3+2
    if s!='orgao':
        for k in range(8):
            ac=k in(0,3,6);O.toca('cello_s',t+k*.5,.45,x if ac else (x+12 if k%2 and k!=5 else q) if s not in('intro',) else x,f*(1. if ac else .68),solto=.006)
            if s not in('intro',):O.toca('viola_s',t+k*.5,.45,[x+12,t3+12,q+12][k%3] if (q+12)<=86 else x+12,f*(.9 if ac else .6),solto=.006)
        if s in('b1','c1','b2','c2','a4','a3'):
            for k in range(8):O.toca('violino_s',t+k*.5,.42,[x+24,q+12,t3+24,q+12][k%4],f*(.8 if k in(0,3,6) else .55),solto=.006)
        for k in(0,1.5,3):O.toca('baixo_s',t+k,.8,b,f*.9,solto=.005)
        O.toca('baixo',t,4,b,.5,ganho=.8,liga=i>0)
    else:
        O.toca('orgao_p',t,4,b,.6,liga=i>pos['orgao']);va=vozes(pcs,60,79,va,3);[O.toca('orgao',t,4,m,.55,liga=True) for m in va]
        for k in range(8):O.toca('cravo',t+k*.5,.5,[x+12,q+12,x+24,t3+24,q+24 if q+24<=84 else x+24,t3+24,x+24,q+12][k],.5,solto=.005)
    # cravo corre por cima no b e no c
    if s in('b1','c1','b2','c2'):
        for k in range(16):O.toca('cravo',t+k*.25,.3,[x+12,q+12,x+24,q+12,t3+24,x+24,q+12,x+24][k%8],.42*(1.15 if k%4==0 else .9),solto=.004)
    # metais de apoio
    if s in('a2','c1','a4','c2','fim','a3') :
        for m,z in((perto(rz,50),.5),(perto((rz+7)%12,57),.45)):
            O.toca('trombone',t,1.2 if s!='fim' else 3.6,m,f*.8 if s!='fim' else .5)
            if s in('c1','c2','a4'):O.toca('trombone',t+1.5,.9,m,f*.7);O.toca('trombone',t+3,.8,m,f*.75)
    if s in('c1','c2','b2','a4'):
        ant=vozes(pcs,62,76,va,2);[O.toca('violino_t' if s!='a4' else 'violino',t,4,m,.55,ganho=.8,liga=True) for m in ant]
    # tímpano, bumbo e pratos
    if s!='orgao':
        O.toca('timpano',t,1.5,38 if rz==2 else perto(rz,42),f*.9)
        if s!='intro' and i%2:O.toca('timpano',t+3,.8,45,f*.6);O.toca('timpano',t+3.5,.8,38 if rz==2 else perto(rz,42),f*.65)
        if s not in('intro',):O.toca('bumbo',t,2,None,.6,exato='bdrum_f_|bdrum_mp_',ganho=1.);O.toca('bumbo',t+1.5,1,None,.5,exato='bdrum_mp_',ganho=.6)
        if s in('a2','b1','b2','a4','c2','a3'):O.toca('tambor',t+3,1,None,.6,exato='_mf_|_f_1',ganho=.8);O.toca('tambor',t+1,1,None,.5,exato='_mf_',ganho=.5)
for k in('a1','b1','c1','a3','b2','c2','a4'):
    O.toca('prato',cp(k)-4,4,None,.5,exato='softmall_roll2_cresc|woodmall_roll_cresc',ganho=.9,curva=[(0,.1),(.8,.8),(1,1)]);O.toca('prato',cp(k),5,None,.6,exato='softmall_ff',ganho=1.)
O.toca('timpano_r',cp('a3')-8,7.8,45,.6,curva=[(0,.1),(1,1.)]);O.toca('gongo',cp('orgao'),12,None,.5,exato='gong_hit_mf.wav',ganho=1.);O.toca('gongo',0,14,None,.4,exato='gong_hit_mf_2',ganho=.8)
T1="D4:3 E4:1 | F4:2 A4:2 | Bb4:3 A4:.5 G4:.5 | G4:2 E4:2 | D4:3 E4:1 | F4:2 D5:2 | Bb4:2 G4:1 Bb4:1 | A4:3 -:1"
T2="F4:2 D4:1 F4:1 | G4:2 E4:1 G4:1 | A4:3 E4:1 | F4:2 D4:2 | Bb4:2 F4:1 Bb4:1 | C5:2 G4:1 C5:1 | C#5:4 | E5:3 -:1"
T3="G4:3 Bb4:1 | D5:4 | A4:3 F4:1 | D4:4 | Eb4:2 G4:2 | Bb4:3 G4:1 | A4:4 | C#4:3 -:1"
up=lambda t,o:re.sub(r'([A-G][#b]?)(\d)',lambda m:m[1]+str(int(m[2])+o),t)
O.melodia('trompa',cp('a1'),T1,.68);O.melodia('trompa',cp('a2'),T1,.8);O.melodia('violino',cp('a2'),up(T1,1),.7,nome='tema_v')
O.melodia('violino',cp('b1'),up(T2,1),.75,nome='tema_v');O.melodia('oboe',cp('b1'),up(T2,1),.6);O.melodia('trompa',cp('c1'),T3,.85);O.melodia('trombone',cp('c1'),up(T3,-1),.8,nome='tema_tb')
O.melodia('solo',cp('orgao'),"D5:4 | E5:2 G5:2 | F5:3 D5:1 | C#5:4 | Bb4:2 D5:2 | F5:2 A5:2 | G5:2 Eb5:1 Bb4:1 | A4:2 C#5:1 E5:1",.6)
O.melodia('violino',cp('a3'),up(T1,1),.75,nome='tema_v');O.melodia('trompa',cp('a3'),T1,.7)
O.melodia('violino',cp('b2'),up(T2,1),.82,nome='tema_v');O.melodia('trompa',cp('b2'),T2,.8);O.melodia('trompa',cp('c2'),T3,.9);O.melodia('trombone',cp('c2'),up(T3,-1),.85,nome='tema_tb');O.melodia('violino',cp('c2'),up(T3,1),.7,nome='tema_v')
O.melodia('violino',cp('a4'),up(T1,1),.88,nome='tema_v');O.melodia('trompa',cp('a4'),T1,.9)
O.melodia('trompa',cp('fim'),"A4:4 | G4:4 | F4:4 | E4:4 | D4:4 | F4:4 | E4:4 | A3:3 -:1",.6)
if __name__=='__main__':
    O.mistura(dict(trompa=-22.5,tema_v=-23.5,tema_tb=-26.5,oboe=-28,solo=-23.5,cello_s=-24.5,viola_s=-28,violino_s=-29.5,baixo_s=-26.5,baixo=-30,cravo=-29.5,trombone=-28,violino_t=-33,violino=-32,orgao=-28,orgao_p=-28,timpano=-24.5,bumbo=-25.5,tambor=-28,prato=-31,gongo=-31,timpano_r=-30),seg=2.6,brilho=1.05,molhado=.85,alvo=-18.5,saida='3-machado-de-bronze')
