# Os quadros de cada animação da Clériga nova
from quadros import *
from quadros import _L,_R
N=14
# A mão, a cabeça e a auréola chegam ao ponto baixo em tempos diferentes.
DESCE=[0,0,0,1,1,2,2,2,2,2,1,1,0,0];RITMO=7
SAIA_=[None,1,pano(59,68,68)]
def parado(pisca=()):
    r=[]
    for i,d in enumerate(DESCE):
        pulso=DESCE[i-1]
        a=[0,0,-1,-1,-1,-1,0,0,1,1,1,0,0,0][i]
        r.append(Q(cab=(0,d),tor=(0,d),aur=(0,a),mp=(0,DESCE[i-1]),
                   mao=(55,53+pulso),cet=None,
                   saia=SAIA_[pulso],top=57+pulso,rabo=(DESCE[i-2],DESCE[i-3]),olho=i in pisca))
    return r
# Mesmo rig do Arqueiro, respeitando a saia e a mão que sustenta o cetro.
import json,subprocess
def passos():
    rig=os.path.join(os.path.dirname(__file__),'..','..','rig-herois.cjs')
    dados=json.loads(subprocess.check_output(['node',rig,'clerig']))
    def pose(tipo,r):
        nome=tipo+str(r['i'])
        PERNA[nome+'P'],PERNA[nome+'L']=r['faixas']
        def faixa(f):
            x,y,linhas=f
            return L(*[(y+j,x,l) for j,l in enumerate(linhas)])
        PERTO[nome]=tuple(faixa(f) for f in r['livre'])
        y=r['y']; a=r['a']; tecido=r['ambiente']; meio=r['vento']
        return Q(cab=(0,y),tor=(0,y),aur=(0,tecido['aureola']),bp=nome,mp=(0,0),mao=tuple(r['arma']['pivo']),cet=None,
            perto=nome+'P',longe=nome+'L',saia=pano(57+y,tecido['esq'],tecido['dir'],45,0,meio),top=57+y,
            meio=meio,cabelo_=(1.4,2*a,2.35,1.5))
    return [[pose(k,r) for r in dados[k]] for k in ('walk','start')]
ANDAR,INICIO=passos()
# ATAQUE (Lança de luz): 12 quadros, no jeito dos originais: recolhe e segura, estoca de uma vez com o corpo todo, segura a pose do golpe, volta curto. A luz sai da cruz do cetro, no quadro 6
_v=dict(aurluz=True)
_rec=dict(cab=(-2,2),tor=(-1,2),top=59,saia=SAIA_[2],mao=(53,50),cet=((55,44),(48,62)),bp='t1')
_bote=dict(atras=True,incl=2,qx=2,top=59,perto='bote_perto',longe='bote_longe',bp='f2',cet=((74,50),(55,54)),mao=(66,52))
ATAQUE=[Q(),
 Q(cab=(-1,1),tor=(0,1),saia=1,mao=(54,51),cet=((55,44),(52,64)),bp='t1',cabelo_=(.6,1,0,0)),
 Q(luz=True,cabelo_=(.6,2,-1,0),**_rec,**_v),
 Q(cab=(0,2),tor=(0,2),top=59,saia=SAIA_[2],mao=(57,51),cet=((62,47),(47,59)),
   bp='t1',luz=True,cabelo_=(.6,2.4,-1,1),**_v),
 Q(cab=(5,2),tor=(3,2),luz=True,cabelo_=(.8,1,5,3),saia=(33,57,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,0,6,4),saia=(33,58,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,1.2,5,3),saia=(33,58,66,67),**_bote,**_v),
 Q(cab=(6,3),tor=(4,2),luz=True,cabelo_=(.8,2.2,3.6,2),saia=(34,58,66,67),**_bote,**_v),
 Q(cab=(5,3),tor=(4,2),cabelo_=(.8,3.2,2,1),saia=(34,58,66,67),**_bote),
 Q(cab=(5,3),tor=(4,2),cabelo_=(.8,4,.6,0),saia=(34,58,66,67),**_bote),
 Q(cab=(2,2),tor=(2,2),top=59,saia=pano(59,68,68,45.5,1),qx=1,mao=(59,53),cet=((61,47),(54,65)),bp='f1',cabelo_=(.8,5,-.6,0)),
 Q(cab=(0,1),tor=(0,1),rig=True,saia=1,rabo=(1,2))]
SOLTA=5
# Braço e punho seguem o centro da haste. A cruz (x,y) também é a origem do tiro.
def gesto(x,y,dx,dy,altura=0,frente=0,braco='solto',luz=False,fecha=False,vento=0,halo=0):
    return Q(cab=(frente,altura),tor=(round(frente*.6),altura),aur=(frente,halo),
             mao=(x+round(dx/3),y+round(dy/3)),cet=((x,y),(x+dx,y+dy)),bp=braco,
             luz=luz,aurluz=luz,olho=fecha,top=57+altura,saia=SAIA_[altura],
             cabelo_=(.7 if vento else 0,vento,vento,vento*.55))

# Básico: pulso curto sem o avanço do Q. A ponta chega ao disparo em 45%.
BASICO=[Q(),gesto(54,46,2,19,1),gesto(55,45,0,19,1,-1),
        gesto(59,45,-7,18,1,0,'f1'),gesto(63,46,-12,15,0,1,'f1',True,vento=1),
        gesto(64,46,-12,15,0,1,'f1',True,vento=1.5),gesto(63,46,-12,15,0,1,'f1',vento=1),
        gesto(60,46,-8,17,1,0,'f1'),gesto(57,47,-3,19,1),Q()]
# E: mãos junto ao peito, olhos fechados e um arco curto ao abrir a prece.
CURA=[Q(),gesto(54,46,1,19,1,0,'f1'),gesto(53,46,1,19,2,1,'peito',False,True),
      gesto(53,45,1,19,2,1,'peito',False,True),gesto(53,44,1,19,1,0,'peito',False,True),
      gesto(53,43,1,19,0,0,'peito',True,True,1,-1),
      gesto(53,43,1,19,0,0,'peito',True,True,2,-2),
      gesto(53,43,1,19,0,0,'peito',True,True,2.5,-2),
      gesto(54,44,0,19,0,0,'peito',True,False,1,-1),
      gesto(54,45,0,19,1,0,'peito'),gesto(55,46,0,19,1,0,'f1'),Q()]
# R: a extremidade inferior bate no piso em y=69. O cabelo continua o movimento.
SOLO=[Q(),gesto(56,45,0,19,0,0,'f1'),gesto(57,43,1,19,0,0,'f1'),
      gesto(58,42,1,19,0,1,'f2'),gesto(59,45,0,19,1,1,'f2'),
      gesto(59,50,0,19,2,2,'f2',True,False,3,1),
      gesto(59,50,0,19,2,2,'f2',True,False,2,2),
      gesto(59,50,0,19,2,2,'f2',True,False,0,2),
      gesto(59,50,0,19,2,1,'f1',True,False,-1,1),
      gesto(58,49,0,19,1,1,'f1'),gesto(56,48,0,19,1),Q()]
# F: braço livre aberto, cabelo levantado e auréola maior no ápice.
PERTO['aberto']=(L((52,34,'2666662'),(53,34,'4222227'),(54,34,'1BBBB')),
                 L((51,31,'AA'),(52,30,'AAAC'),(53,31,'CCH')))
MILAGRE=[Q(),gesto(55,48,0,19,1,0,'f1'),gesto(54,49,1,19,2,1,'peito',False,True),
         gesto(56,45,0,19,1,0,'peito',False,True),gesto(57,40,-1,19,0,0,'t1',False,False,1,-1)]
for y,v,a in [(36,3,-3),(35,5,-4),(35,6,-4),(36,5,-3),(37,3,-2)]:
    q=gesto(57,y,-2,19,0,0,'aberto',True,False,v,a)
    q.update(saia=pano(57,66,66,alvo=1.05),ampla=True)
    MILAGRE.append(q)
MILAGRE.extend([gesto(57,40,-2,19,0,0,'t2',vento=2,halo=-1),
                gesto(56,44,-1,19,1,0,'t1',vento=1),Q()])
LUZ_CURA=5

# Saídas antecipadas: o tronco completa o gesto enquanto os pés já andam.
def saida(poses):
    r=[]
    for passo,pose in zip(ANDAR,poses):
        q=pose.copy()
        for k in ('perto','longe','saia','top','meio','qx'):q[k]=passo[k]
        r.append(q)
    return r
PARADA=[Q(cab=(0,1),tor=(0,1),aur=(0,0),mao=(56,53),cet=None,bp='t1',
          top=58,saia=1,cabelo_=(.7,2,2,1.1)),
        Q(mao=(55,53),cet=None,cabelo_=(.7,1,1,.55))]
SAIDAS={'attack':saida(BASICO[7:9]),'lance':saida([gesto(67,48,-16,10,2,3,'f2',vento=2),ATAQUE[10],BASICO[8]]),
        'heal':saida(CURA[9:11]),'ground':saida(SOLO[9:11]),'miracle':saida(MILAGRE[10:12]+[BASICO[8]])}
# DANO: clarão, joga o corpo para trás, volta
_r=dict(perto='parado_perto',longe='erguida',olho=True)
R1=Q(cab=(-3,0),tor=(-2,0),aur=(-1,0),qx=-1,mao=(53,52),cet=((56,46),(50,64)),saia=pano(57,66,62,46,-1),cabelo_=(1,3,-1.5,-1),bp='f1',**_r)
R2=Q(cab=(-4,0),tor=(-3,0),aur=(-3,0),qx=-2,mao=(52,52),cet=((56,46),(48,63)),saia=pano(57,66,62,45.5,-2),cabelo_=(1,3.6,-2,-1),bp='f1',**_r)
R3=Q(cab=(-3,1),tor=(-2,1),aur=(-4,1),qx=-1,mao=(53,54),cet=((55,48),(51,66)),saia=1,olho=True,cabelo_=(1,4.4,-1,0))
V1=Q(cab=(0,2),tor=(0,2),aur=(-1,2),mao=(55,54),cet=((55,48),(55,67)),top=59,saia=SAIA_[2],cabelo_=(1,5.4,0,0))
DANO=[Q(branco=True),R1,R2,{**R2,"aur":(-4,-1),"cabelo_":(1,4,1,0)},R3,V1,Q(cab=(0,1),tor=(0,1),rig=True,saia=1)]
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
