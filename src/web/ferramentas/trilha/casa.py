# 1 · FOGO BAIXO  — casa e cidade. Ré menor, 66 bpm. Cordas dedilhadas, flauta doce, oboé, violino e quarteto de cordas atrás
from orq import *
O=Obra(66,4*64,seed=11);r=O.r
A=['Dm','Dm','C','G/B','Bb','F/A','Gm','A'];A2=['Dm','F/C','C','G/B','Bb','F/A','Gm','A']
B=['Bb','F','C','Dm','Bb','F/A','Gm','Asus'];B2=['Bb','F','C','Dm','Gm','Dm/F','Em7','A']
# forma: intro 4 | A 8 | A 8 | B 8 | A 8 | respiro 8 | B 8 | A 8 | fim 4
S=[('intro',['Dm','C','Bb','Asus']),('a1',A),('a2',A2),('b1',B),('a3',A),('resp',['Dm','Bb','Gm','A','Dm','Bb','C','Asus']),('b2',B2),('a4',A2),('fim',['Bb','C','Dm','Dm'])]
pos={};c=0
for k,h in S:pos[k]=c;c+=len(h)
assert c==64,c
H=[x for _,h in S for x in h];sec=[k for k,h in S for _ in h]
# dedilhado: como violão de 12 cordas, cada corda soa com a sua oitava, um fio atrasada
def corda(t,m,v,oit=True):
    O.toca('strum',t,1.9,m,v,solto=.007)
    if oit and m+12<=81:O.toca('strum',t+.018,1.7,m+12,v*.62,ganho=.42,solto=.004,desaf=.05)
    if m<=62:O.toca('harpa_f',t,1.8,m,v*.8,ganho=.5,solto=.006)
PAD=[[0,1,2,3,4,3,2,1],[0,2,1,3,4,2,3,1],[0,1,3,2,4,3,1,2]]
for i,h in enumerate(H):
    pcs,bx,rz=acorde(h);b=perto(bx,51);q=[b];x=b
    for pc in [ (rz+7)%12, rz, pcs[1], (rz+7)%12 ]:
        x=min(z for z in range(x+3,x+16) if z%12==pc);q.append(x)
    q=[z if z<=79 else z-12 for z in q];p=PAD[(i//2)%3];s=sec[i];cheio=.40 if s in('intro','fim','resp') else .5
    for k in range(8):
        if s in('intro',) and i==0 and k<0:continue
        if s=='resp' and k in(3,5,7):continue
        if s=='fim' and i==63 and k>2:continue
        v=cheio*(1.12 if k==0 else .92 if k%2 else 1.)*r.uniform(.92,1.07);corda(i*4+k*.5,q[p[k]],v,oit=(k%2==0 or s in('b1','b2')))
# baixo e cordas
ant=None;antv=None
for i,h in enumerate(H):
    s=sec[i];pcs,bx,rz=acorde(h);t=i*4;mov=[(0,.72),(.45,1.),(1,.7)]
    if s!='intro':
        O.toca('baixo_p',t,2.6,perto(bx,40),.36,ganho=.8)
        if i%2 and s not in('resp','fim'):O.toca('baixo_p',t+2.5,1.2,perto((rz+7)%12,42),.26,ganho=.65)
    if s in('a2','b1','a3','b2','a4','fim','resp'):
        O.toca('cello',t,4,perto(bx,46),.34 if s!='resp' else .28,curva=mov,liga=i>12)
        ant=vozes(pcs,55,69,ant,2);[O.toca('viola',t,4,m,.30,ganho=.8,curva=mov,liga=True) for m in ant]
    if s in('b1','b2','a4'):
        antv=vozes(pcs,62,78,antv,2);[O.toca('violino',t,4,m,.28,ganho=.7,curva=mov,liga=True) for m in antv]
# temas
TA="A4:2 D5:1 E5:1 | F5:3 E5:.5 D5:.5 | E5:2 C5:1 G4:1 | D5:3 -:1 | F5:2 D5:1 Bb4:1 | C5:2 A4:1 F4:1 | Bb4:1.5 A4:.5 G4:1 Bb4:1 | A4:3 -:1"
TA2="A4:2 D5:1 E5:1 | F5:2 G5:1 A5:1 | G5:2 E5:1 C5:1 | D5:3 -:1 | F5:1.5 E5:.5 D5:1 Bb4:1 | C5:2 A4:1 C5:1 | Bb4:1 D5:1 G5:1 F5:1 | E5:3 -:1"
TB="D5:2 F5:2 | C5:3 A4:1 | E5:2 G5:2 | F5:1 E5:1 D5:2 | F5:2 D5:1 Bb4:1 | A4:2 C5:2 | Bb4:1 D5:1 G5:2 | E5:3 -:1"
TB2="D5:2 F5:2 | C5:2 F5:1 A5:1 | G5:3 E5:1 | F5:1 E5:1 D5:2 | Bb4:2 D5:1 G5:1 | F5:2 D5:2 | E5:1.5 D5:.5 E5:1 G5:1 | E5:2 C#5:1 -:1"
O.melodia('doce',pos['a1']*4,TA,.5,nome='tema1')
O.melodia('doce',pos['a2']*4,TA2,.55,nome='tema1')
O.melodia('oboe',pos['b1']*4,TB,.42)
O.melodia('solo',pos['a3']*4,TA,.45)
# respiro: harpa e taças
for i in range(8):
    pcs,bx,rz=acorde(H[pos['resp']+i]);t=(pos['resp']+i)*4
    for k,m in enumerate(sorted(m for m in range(62,88) if m%12 in pcs[:3])[:5]):O.toca('harpa_f',t+1.5+k*.5,2.5,m,.36-.02*k,nome='harpa')
for i,m in((0,86),(2,82),(4,81),(6,79)):O.toca('taca',(pos['resp']+i)*4,7,m,.4)
O.melodia('fagote',(pos['resp']+4)*4,"D4:3 F4:1 | D4:3 Bb3:1 | C4:3 E4:1 | D4:2 E4:2",.36)
O.melodia('oboe',pos['b2']*4,TB2,.42);O.melodia('fagote',pos['b2']*4,"Bb3:4 | A3:4 | G3:4 | A3:2 D4:2 | G3:4 | F3:4 | E3:4 | A3:3 -:1",.3)
O.melodia('solo',pos['a4']*4,TA2,.5);O.melodia('doce',pos['a4']*4+4*4,"D5:4 | C5:4 | Bb4:2 D5:2 | C#5:3 -:1",.4,nome='tema1',ganho=.7)
O.toca('trompa',(pos['a4']+4)*4,4,n('F3'),.3);O.toca('trompa',(pos['a4']+5)*4,4,n('F3'),.3);O.toca('trompa',(pos['a4']+6)*4,4,n('G3'),.32);O.toca('trompa',(pos['a4']+7)*4,3.6,n('E3'),.28)
O.melodia('doce',pos['fim']*4,"D5:3 C5:1 | E5:2 C5:2 | D5:6 -:2",.38,forma=(1,.95,.7),nome='tema1')
if __name__=='__main__':
    O.mistura(dict(tema1=-23.5,oboe=-24.5,solo=-24.5,fagote=-30,strum=-26,harpa_f=-32,harpa=-29,baixo_p=-29,cello=-31,viola=-33,violino=-33.5,trompa=-32,taca=-34),seg=2.6,brilho=1.,molhado=.9,saida='1-fogo-baixo')
