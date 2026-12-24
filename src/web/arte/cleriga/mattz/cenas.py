# Os quadros de cada animação da Clériga nova
from quadros import *
from quadros import _L,_R
N=14
# RESPIRO: medido no Knight, no Viking e no Monge. O corpo de cima desce inteiro (cabeça, peito, braços, cetro), fica embaixo e sobe; só os pés ficam. A ponta do cabelo chega 1 a 2 quadros depois.
DESCE=[0,0,0,1,1,2,2,2,2,2,1,1,0,0];RITMO=7
# A SAIA NÃO ENCOLHE (correção dele em 24/12/2026: "parece que a saia dela encolhe"): com 1 px o desenho da saia desce inteiro junto com o corpo; com mais, a barra desce 1 px e o pano abre para os lados (pano) até ter o mesmo tamanho
SAIA_=[None,1,pano(59,68,68)]
def parado(pisca=()):
    r=[]
    for i in range(N):
        d=DESCE[i];v=dict(cab=(0,d),tor=(0,d),rig=True,saia=SAIA_[d],top=57+d,rabo=(DESCE[i-1],DESCE[i-2]),olho=i in pisca)
        r.append(Q(**v) if d or v['rabo']!=(0,0) else Q(olho=i in pisca))
    return r
# ANDAR: 8 quadros, pernas aprovadas no Arqueiro; o cetro vai na mão de trás e a outra balança no sentido oposto
C=['apoio','atras','ponta','recolhe','passa','alcanca','frente','recebe'];B8=[0,1,1,0,0,1,1,0]
BP=['solto','f1','f2','f1','solto','t1','t2','t1'];HX=[55,54,53,54,55,56,57,56];TOPO=[1,1,2,1,1,1,0,1];CX=[45,44.5,45,45,45,44.5,45,45];BY=[(66,66),(66,67),(66,67),(66,66),(66,66),(66,67),(66,67),(66,66)]
ANDAR=[]
for i in range(8):
    b=B8[i];hx=HX[i];hy=53+b;m=[0,-1,0,1,0,-1,0,1][i]
    ANDAR.append(Q(cab=(0,b),tor=(0,b),aur=(0,b),bp=BP[i],mao=(hx,hy),cet=((hx+TOPO[i],hy-6),(hx-TOPO[i],hy+12)),perto=C[i],longe=C[(i+4)%8],
        saia=pano(57+b,*BY[i],CX[i],0,m),top=57+b,meio=m,cabelo_=(1.1,PI2*i/8,3.2,1.5)))
# ATAQUE (Lança de luz): 12 quadros, no jeito dos originais: recolhe e segura, estoca de uma vez com o corpo todo, segura a pose do golpe, volta curto. A luz sai da cruz do cetro, no quadro 6
_v=dict(aurluz=True)
_rec=dict(cab=(-2,2),tor=(-1,2),top=59,saia=SAIA_[2],mao=(53,50),cet=((55,44),(48,62)),bp='t1')
_bote=dict(atras=True,incl=2,qx=2,top=59,perto='bote_perto',longe='bote_longe',bp='f2',cet=((74,50),(55,54)),mao=(66,52))
ATAQUE=[Q(),
 Q(cab=(-1,1),tor=(0,1),saia=1,mao=(54,51),cet=((55,44),(52,64)),bp='t1',cabelo_=(.6,1,0,0)),
 Q(luz=True,cabelo_=(.6,2,-1,0),**_rec,**_v),
 Q(luz=True,cabelo_=(.6,2.4,-1,0),**_rec,**_v),
 Q(cab=(5,2),tor=(3,2),luz=True,cabelo_=(.8,1,5,3),saia=(33,57,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,0,6,4),saia=(33,58,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,1.2,5,3),saia=(33,58,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,2.2,3.6,2),saia=(34,58,66,67),**_bote,**_v),
 Q(cab=(5,3),tor=(4,2),cabelo_=(.8,3.2,2,1),saia=(34,58,66,67),**_bote),
 Q(cab=(5,3),tor=(4,2),cabelo_=(.8,4,.6,0),saia=(34,58,66,67),**_bote),
 Q(cab=(2,2),tor=(2,2),top=59,saia=pano(59,68,68,45.5,1),qx=1,mao=(59,53),cet=((61,47),(54,65)),bp='f1',cabelo_=(.8,5,-.6,0)),
 Q(cab=(0,1),tor=(0,1),rig=True,saia=1,rabo=(1,2))]
SOLTA=5
# CURA (Prece): 12 quadros, no jeito do Knight erguendo a espada: abaixa e segura, ergue o cetro de uma vez, segura com a luz acesa, volta curto
def _c(y,**k):return Q(mao=(56,y),cet=((56,y-7),(56,y+12)),**k)
_ab=dict(cab=(1,5),tor=(0,4),top=61,saia=pano(61,69,69),mao=(55,57),cet=((56,51),(54,69)),bp='f1',olho=False)
_er=dict(aur=(0,-2),bp='peito',luz=True)
E_=[pano(56,67,67),pano(56,67,67,45,0,0,1.06),pano(56,67,67,44.5,0,0,1.1)]
CURA=[Q(),
 Q(cab=(0,2),tor=(0,2),rig=True,top=59,saia=SAIA_[2],rabo=(1,0),bp='f1'),
 Q(cabelo_=(.6,2,1.4,0),**_ab),
 Q(cabelo_=(.6,2.6,0,0),**_ab),
 _c(43,cab=(0,-1),tor=(0,-1),aur=(0,-3),bp='peito',luz=True,cabelo_=(.8,4,-2.4,0),saia=E_[0],top=56,**_v),
 _c(42,cab=(0,-1),tor=(0,-1),aur=(0,-3),bp='peito',luz=True,cabelo_=(.8,5,3,1),saia=E_[1],top=56,**_v),
 _c(42,cab=(0,-1),tor=(0,-1),aur=(0,-3),bp='peito',luz=True,cabelo_=(.8,6,4,2),saia=E_[2],top=56,**_v),
 _c(42,cab=(0,-1),tor=(0,-1),aur=(0,-3),bp='peito',luz=True,cabelo_=(.8,7,3.4,1),saia=E_[1],top=56,**_v),
 _c(42,cab=(0,-1),tor=(0,-1),aur=(0,-3),bp='peito',luz=True,cabelo_=(.8,8,3.8,2),saia=E_[2],top=56,**_v),
 _c(42,cab=(0,-1),tor=(0,-1),aur=(0,-2),bp='peito',cabelo_=(.8,9,2.4,1),saia=E_[0],top=56),
 Q(mao=(56,53),cet=((56,47),(55,66)),cab=(0,2),tor=(0,2),top=59,saia=SAIA_[2],bp='f1',cabelo_=(.6,10,1.6,0)),
 Q(cab=(0,1),tor=(0,1),rig=True,saia=1,rabo=(1,2))]
LUZ_CURA=5
# DANO: clarão, joga o corpo para trás, volta
_r=dict(perto='parado_perto',longe='erguida',olho=True)
R1=Q(cab=(-3,0),tor=(-2,0),aur=(-1,0),qx=-1,mao=(53,52),cet=((56,46),(50,64)),saia=pano(57,66,62,46,-1),cabelo_=(1,3,-1.5,-1),bp='f1',**_r)
R2=Q(cab=(-4,0),tor=(-3,0),aur=(-3,0),qx=-2,mao=(52,52),cet=((56,46),(48,63)),saia=pano(57,66,62,45.5,-2),cabelo_=(1,3.6,-2,-1),bp='f1',**_r)
R3=Q(cab=(-3,1),tor=(-2,1),aur=(-4,1),qx=-1,mao=(53,54),cet=((55,48),(51,66)),saia=1,olho=True,cabelo_=(1,4.4,-1,0))
V1=Q(cab=(0,2),tor=(0,2),aur=(-1,2),mao=(55,54),cet=((55,48),(55,67)),top=59,saia=SAIA_[2],cabelo_=(1,5.4,0,0))
DANO=[Q(branco=True),R1,R2,R3,V1,Q(cab=(0,1),tor=(0,1),rig=True,saia=1)]
# MORTE: clarão, recuo, perde a força e cai de joelhos com a cabeça pendida, como o Knight, o Viking e o Monge; o cetro tomba na frente dela e a auréola apaga
AJ=Q(cab=(0,5),tor=(0,5),aur=(0,3),mao=(55,58),cet=((57,52),(53,69)),olho=True,saia=pano(62,69,69),top=62,cabelo_=(.6,1,1.4,0),bp='chao')
AJ2=Q(cab=(1,7),tor=(0,7),aur=(1,4),mao=(56,61),cet=((62,56),(54,69)),olho=True,saia=pano(64,69,69,45.5,0,0,.93),top=64,cabelo_=(.6,1,1,0),bp='chao')
CETRO_CHAO=cetro(76,67,57,69)
def _joelho(cab,tor,incl,g,cet,aur,**k):
    P=junta(Q(cab=cab,tor=tor,incl=incl,gcab=g,aur=False,semcetro=True,olho=True,saia=pano(57+tor[1],69,69,46.5,tor[0]//2,0,.93),qx=tor[0]//2,top=57+tor[1],mao=(60,63+(tor[1]>6)),bp='f2',**k));S={k_:c for k_,c in cet.items() if k_[1]<=CHAO}
    if aur:S={**{k_:({'5':'1','4':'1','8':'3','1':'3'}.get(c,c) if len(aur)>2 else c) for k_,c in anda(AUREOLA,*aur[:2]).items()},**S}   # apagando: ouro escuro
    S.update(P);return dict(pronto={k_:c for k_,c in S.items() if k_[1]<=CHAO},branco=False,olho=True,perto=None,longe=None)
_fim=dict(rabo=(12,12))
MORTE=[Q(branco=True),R1,R2,R3,{**V1,'olho':True},AJ,AJ2,
 _joelho((3,8),(1,6),2,14,cetro(72,60,56,69),(6,7),rabo=(8,8)),_joelho((6,10),(2,7),4,26,CETRO_CHAO,(9,8,1),rabo=(9,9)),
 _joelho((6,11),(2,7),4,30,CETRO_CHAO,None,rabo=(11,11)),_joelho((6,11),(2,7),4,30,CETRO_CHAO,None,rabo=(11,11))]
ANIMS={'andar':(ANDAR,100),'ataque':(ATAQUE,75),'cura':(CURA,90),'dano':(DANO,80),'morte':(MORTE,110)}
