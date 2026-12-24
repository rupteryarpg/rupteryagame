# 2 · ABAIXO DE MORVANE — caçada. Dó menor, 76 bpm. Baixo beliscado que anda, violoncelos graves, cravo, trompa e violino
from orq import *
F_=[('i',8),('mot',8),('tr1',8),('tr2',8),('vazio',8),('vl1',8),('vl2',8),('alto',8),('sai',8)]
pos={};c=0
for k,q in F_:pos[k]=c;c+=q
O=Obra(76,4*c,seed=23);r=O.r
P=['Cm','Cm','Ab','Ab','Fm','Fm','Db','G'];Q=['Cm','Eb','Ab','Fm','Cm/G','Db','Gsus','G'];V=['Cm','Cm','Fm/C','Fm/C','Db/C','Db/C','Cm','G/B']
H=P+P+P+Q+V+P+Q+P+['Cm','Cm','Ab','Ab','Fm','Db','G','Cm'];sec=[k for k,q in F_ for _ in range(q)];assert len(H)==c==72
def comp(k):return pos[k]*4
# passo do baixo: coração lento, nunca reto
for i,h in enumerate(H):
    pcs,bx,rz=acorde(h);s=sec[i];t=i*4;b=perto(bx,37);q5=perto((rz+7)%12,b+5)
    if s in('i','vazio') and i%2:pass
    elif s=='sai' and i>pos['sai']+5:pass
    else:
        O.toca('baixo_p',t,1.4,b,.5)
        if s not in('i','vazio'):
            O.toca('baixo_p',t+1.5,.9,b,.34,ganho=.8);O.toca('baixo_p',t+2.5,1.2,q5 if i%2==0 else perto(pcs[1],b+3),.4,ganho=.85)
            if s in('tr2','vl2','alto') and i%2:O.toca('baixo_p',t+3.5,.5,b+12 if b<40 else b,.28,ganho=.7)
# cama: violoncelos e baixo arcado, órgão ao fundo, violas tremendo
va=None;vb=None
for i,h in enumerate(H):
    pcs,bx,rz=acorde(h);s=sec[i];t=i*4;ond=[(0,.6),(.5,1.),(1,.62)]
    O.toca('cello',t,4,perto(bx,43),.36,curva=ond if s!='alto' else [(0,.85),(.5,1),(1,.85)],liga=i>0)
    if s in('tr2','vl1','vl2','alto'):O.toca('cello',t,4,perto((rz+7)%12,50),.3,ganho=.7,curva=ond,liga=True,nome='cello2')
    if s in('i','vazio','sai','alto') and i%2==0:O.toca('orgao_p',t,8,perto(bx,37),.4,curva=[(0,.5),(.4,1),(1,.55)])
    if s in('vazio','alto'):
        vb=vozes(pcs,60,76,vb,3);[O.toca('orgao',t,4,m,.35,liga=True) for m in vb]
    if s not in('i','mot'):
        va=vozes(pcs,55,70,va,2)
        for m in va:O.toca('viola_t' if s in('vazio','tr1') else 'viola',t,4,m,.32,ganho=.8,curva=ond,liga=True)
    if s in('vl2','alto'):
        for m in vozes(pcs,67,82,None,2):O.toca('violino',t,4,m,.32,ganho=.8,curva=ond,liga=True)
# cravo: um desenho de quatro notas que gira, com respiro
for i,h in enumerate(H):
    s=sec[i];pcs,bx,rz=acorde(h);t=i*4
    if s in('i','vazio','sai') or s=='tr1' and i%2 or s=='vl1' and i%2==0:continue
    x=perto(rz,60);t3=min(z for z in range(x+3,x+6) if z%12 in pcs);q=x+7;d=[x,q,x+12,t3+12,x+14 if (x+14)%12!=1 or 1 else x+12,t3+12,x+12,q]
    if h in('G','Gsus','G/B'):d=[x,q,x+12,x+16 if 'sus' not in h else x+17,x+19,x+16 if 'sus' not in h else x+17,x+12,q]
    if h.startswith('Db'):d[4]=x+12
    for k,m in enumerate(d):O.toca('cravo',t+k*.5,.62,m,.42*(1.1 if k%4==0 else .9)*r.uniform(.93,1.06),solto=.006)
# temas (o mesmo desenho do Fogo Baixo, virado sombra)
T1="C4:2 D4:2 | Eb4:3 G4:1 | F4:1 Eb4:1 C4:2 | Ab3:3 -:1 | F4:2 G4:1 Ab4:1 | G4:1 F4:1 C4:2 | F4:2 Db4:2 | D4:3 -:1"
T2="G4:3 F4:.5 Eb4:.5 | Eb4:2 G4:2 | Ab4:2 Eb4:1 C4:1 | F4:3 Ab4:1 | G4:2 Eb4:2 | F4:2 Db4:1 Ab3:1 | C4:2 D4:2 | B3:3 -:1"
up=lambda t,o:re.sub(r'([A-G][#b]?)(\d)',lambda m:m[1]+str(int(m[2])+o),t)
O.melodia('trompa',comp('tr1'),T1,.46);O.melodia('trompa',comp('tr2'),T2,.52)
O.melodia('solo',comp('vl1'),up(T1,1),.44);O.melodia('solo',comp('vl2'),up(T2,1),.54)
O.melodia('violino',comp('alto'),up(T1,1),.5,nome='tema_v');O.melodia('trompa',comp('alto'),T1,.5);O.melodia('fagote',comp('vl2'),"C3:4 | Bb2:4 | C3:4 | Ab2:4 | G2:4 | Ab2:4 | G2:2 F2:2 | G2:3 -:1",.36)
O.melodia('fagote',comp('vazio'),"C4:3 D4:1 | Eb4:4 | C4:3 Ab3:1 | F3:4 | Ab3:3 F3:1 | Db4:4 | C4:3 Eb4:1 | D4:3 -:1",.38,nome='fag_solo')
O.melodia('clarinete',comp('i')+16,"G3:3 Ab3:1 | Ab3:4 | F3:3 Eb3:1 | D3:3 -:1",.36)
O.melodia('clarinete',comp('sai')+8,"C4:3 Bb3:1 | Ab3:4 | F3:4 | F3:3 -:1",.36)
# distância: taças, sinos e gongo
for i,m in((2,79),(6,75),(pos['vazio']+1,84),(pos['vazio']+5,80),(pos['sai']+2,79),(pos['sai']+6,75)):O.toca('taca',i*4,7,m,.4)
for i,m in((1,72),(1.5,75),(3,79),(5,72),(5.5,77),(7,74),(pos['vazio']+2,84),(pos['vazio']+2.5,79),(pos['vazio']+6,80),(pos['sai']+1,72),(pos['sai']+1.5,75),(pos['sai']+5,77)):O.toca('sino',i*4,4,m,.3)
for k,g in(('mot',.5),('vazio',.8),('vl1',.55),('alto',.9)):O.toca('gongo',comp(k),14,None,.3,ganho=g,exato='gong_hit_mp.wav|gong_hit_p.wav')
# tambor grave, como coração, só quando a luta engrossa
for i in range(c):
    s=sec[i]
    if s in('tr2','vl2','alto') or s=='vl1' and i%2==0:
        O.toca('bumbo',i*4,2,None,.4,exato='bdrum_mp_|bdrum_p_1',ganho=1.);
        if s!='vl1':O.toca('bumbo',i*4+1.5,1.5,None,.3,exato='bdrum_pp_|bdrum_p_1',ganho=.55)
for k in('tr2','vl2','alto'):O.toca('timpano_r',comp(k)-4,3.9,43,.3,curva=[(0,.05),(.7,.5),(1,1.)])
if __name__=='__main__':
    O.mistura(dict(trompa=-24.5,solo=-24.5,tema_v=-26,fag_solo=-27,fagote=-32,clarinete=-28,cravo=-29,baixo_p=-25.5,cello=-28.5,cello2=-32,viola=-32,viola_t=-34,violino=-33,orgao=-34,orgao_p=-32,taca=-34,sino=-34,gongo=-34,bumbo=-29,timpano_r=-32),seg=3.6,brilho=.85,molhado=1.05,saida='2-abaixo-de-morvane')
