# Os quadros de cada animação da Clériga nova
from quadros import *
from quadros import Q as _Q
N=14;CAB=[0,0,1,1,2,2,2,2,2,1,1,0,0,0];TOR=[0,0,0,1,1,2,2,2,1,1,0,0,0,0];AUR=CAB
def parado(pisca=()):
    return [Q(cab=(0,CAB[i]),tor=(0,TOR[i]),aur=(0,AUR[i]),cabelo_=(.9,PI2*i/N,0,0),olho=i in pisca) if i else Q() for i in range(N)]
# ANDAR: 8 quadros, pernas aprovadas no Arqueiro; o cetro vai na mão de trás e a outra balança no sentido oposto
C=['apoio','atras','ponta','recolhe','passa','alcanca','frente','recebe'];B8=[0,1,1,0,0,1,1,0]
BP=['solto','f1','f2','f1','solto','t1','t2','t1'];HX=[55,54,53,54,55,56,57,56];TOPO=[1,1,2,1,1,1,0,1];LE=[(38,53),(37,54),(37,55),(38,54),(38,53),(37,54),(37,55),(38,54)]
ANDAR=[]
for i in range(8):
    b=B8[i];hx=HX[i];hy=53+b;xl,xr=LE[i]
    ANDAR.append(Q(cab=(0,b),tor=(0,b),aur=(0,b),bp=BP[i],mao=(hx,hy),cet=((hx+TOPO[i],hy-6),(hx-TOPO[i],hy+12)),perto=C[i],longe=C[(i+4)%8],
        saia=(xl,xr,[66,65,65,66,66,65,65,66][i],[66,66,65,65,66,66,65,65][i]),top=57+b,meio=[0,-1,0,1,0,-1,0,1][i],cabelo_=(1.1,PI2*i/8,3.2,1.5)))
# ATAQUE (Lança de luz): 12 quadros. A luz sai da cruz do cetro, no quadro 6
_v=dict(aurluz=True)
ATAQUE=[Q(),
 Q(cab=(0,1),tor=(0,1),mao=(55,52),cet=((55,45),(56,64)),cabelo_=(.6,1,0,0)),
 Q(cab=(-1,1),tor=(0,1),mao=(55,49),cet=((54,42),(57,61)),bp='t1',cabelo_=(.6,2,0,0)),
 Q(cab=(-1,0),tor=(0,0),mao=(56,46),cet=((55,39),(58,58)),bp='t2',luz=True,cabelo_=(.8,2,0,0),**_v),
 Q(atras=True,cab=(1,1),tor=(1,1),mao=(61,50),cet=((68,46),(53,55)),bp='t2',luz=True,cabelo_=(.8,1,2,1),**_v),
 Q(atras=True,cab=(2,1),tor=(1,1),mao=(62,51),cet=((70,49),(52,53)),bp='t2',luz=True,cabelo_=(.8,0,4,2),saia=(35,54,67,67),**_v),
 Q(atras=True,cab=(2,1),tor=(1,1),mao=(62,51),cet=((70,49),(52,53)),bp='t2',luz=True,cabelo_=(.8,1.2,4,2),saia=(35,54,67,67),**_v),
 Q(atras=True,cab=(1,1),tor=(1,1),mao=(62,51),cet=((70,49),(52,53)),bp='t2',cabelo_=(.8,2.4,3,1),saia=(35,54,67,67)),
 Q(atras=True,cab=(1,1),tor=(1,1),mao=(61,52),cet=((68,47),(52,58)),bp='t1',cabelo_=(.8,3.6,2,1)),
 Q(cab=(0,1),tor=(0,1),mao=(58,52),cet=((61,46),(52,62)),bp='t1',cabelo_=(.8,4.8,1,0)),
 Q(cab=(0,1),tor=(0,1),mao=(56,53),cet=((57,47),(54,65)),cabelo_=(.6,5.4,0,0)),
 Q(cab=(0,1),tor=(0,0))]
SOLTA=5
# CURA (Prece): 12 quadros. Ergue o cetro, a mão no peito, a auréola acende
def _c(y,**k):return Q(mao=(56,y),cet=((56,y-7),(56,y+12)),**k)
CURA=[Q(),
 Q(cab=(0,1),tor=(0,1),mao=(55,53),bp='f1',cabelo_=(.6,1,0,0)),
 _c(50,cab=(0,1),tor=(0,1),bp='peito',cabelo_=(.6,2,0,0)),
 _c(46,bp='peito',cabelo_=(.8,3,1,0)),
 _c(43,bp='peito',luz=True,cabelo_=(.8,4,2,1),saia=(35,55,67,67),**_v),
 _c(42,aur=(0,-2),bp='peito',luz=True,cabelo_=(.8,5,2.6,1),saia=(34,56,67,67),**_v),
 _c(42,aur=(0,-2),bp='peito',luz=True,cabelo_=(.8,6,2.6,1),saia=(35,56,67,67),**_v),
 _c(42,aur=(0,-2),bp='peito',luz=True,cabelo_=(.8,7,2.6,1),saia=(34,55,67,67),**_v),
 _c(43,bp='peito',luz=True,cabelo_=(.8,8,2,1),saia=(35,55,67,67),**_v),
 _c(47,cab=(0,1),bp='peito',cabelo_=(.8,9,1,0)),
 _c(51,cab=(0,1),tor=(0,1),bp='f1',cabelo_=(.6,10,0,0)),
 Q(cab=(0,1),tor=(0,1),cabelo_=(.6,11,0,0))]
LUZ_CURA=5
# DANO: clarão, joga o corpo para trás, volta
_r=dict(perto='parado_perto',longe='erguida',olho=True)
R1=Q(cab=(-3,0),tor=(-2,0),aur=(-1,0),qx=-1,mao=(53,52),cet=((56,46),(50,64)),saia=(36,56,66,62),cabelo_=(1,3,-1.5,-1),bp='f1',**_r)
R2=Q(cab=(-4,0),tor=(-3,0),aur=(-3,0),qx=-2,mao=(52,52),cet=((56,46),(48,63)),saia=(35,56,66,62),cabelo_=(1,3.6,-2,-1),bp='f1',**_r)
R3=Q(cab=(-3,1),tor=(-2,1),aur=(-4,1),qx=-1,mao=(53,54),cet=((55,48),(51,66)),olho=True,cabelo_=(1,4.4,-1,0))
V1=Q(cab=(0,2),tor=(0,2),aur=(-1,2),mao=(55,54),cet=((55,48),(55,67)),cabelo_=(1,5.4,0,0))
DANO=[Q(branco=True),R1,R2,R3,V1,Q(cab=(0,1),tor=(0,1),aur=(0,1))]
# MORTE: clarão, recuo, perde a força, cai de costas; o cetro tomba e a auréola apaga
AJ=Q(cab=(0,6),tor=(0,5),aur=(0,3),mao=(54,58),cet=((57,52),(52,69)),olho=True,saia=(35,55,69,69),top=62,cabelo_=(.6,1,-1,0),bp='chao')
AJ2=Q(cab=(-1,8),tor=(0,7),aur=(1,4),mao=(54,61),cet=((61,58),(54,69)),olho=True,saia=(33,57,69,69),top=64,cabelo_=(.6,1,-1,0),bp='chao')
_deita=Q(aur=False,semcetro=True,olho=True,mao=(51,57),pes=(2,-3),saia=(41,51,67,66),cabelo_=(0,0,-4,-7))
CETRO_CHAO=cetro(74,67,56,69)
def deitada(g,dx,dy,cet,aur):
    R=gira(junta(_deita),-g,47,60);corpo=gira({k:c for n,_,p in pecas(_deita) if n in('saia','torso','bota_perto','bota_longe') for k,c in p.items()},-g,47,60);b=max(y for _,y in corpo)   # quem encosta no chão é o corpo, não o cabelo nem o braço
    R={(x+dx,y+CHAO-b+dy):c for (x,y),c in R.items()};R={k:c for k,c in R.items() if 0<=k[0]<W and k[1]<=CHAO};S={k:c for k,c in cet.items() if k not in R and k[1]<=CHAO};S.update(R)
    if aur:S.update({k:c for k,c in anda(AUREOLA,*aur[:2]).items() if k not in S and (len(aur)<3 or sum(k)%2)})
    return dict(pronto=S,branco=False,olho=True,perto=None,longe=None)
MORTE=[Q(branco=True),R1,R2,R3,{**V1,'olho':True},AJ,AJ2,
 deitada(35,-2,0,cetro(67,61,56,69),(-12,14)),deitada(66,-3,0,CETRO_CHAO,(-20,20,1)),deitada(90,-4,0,CETRO_CHAO,None),deitada(90,-4,0,CETRO_CHAO,None)]
ANIMS={'andar':(ANDAR,100),'ataque':(ATAQUE,75),'cura':(CURA,90),'dano':(DANO,80),'morte':(MORTE,110)}
