"""Folhas dos moradores da cidade: python3 -I arte/gente/exporta.py      gera ../../sprites-gente.js (genteKit)
  corpo.py      pernas, braços, panos e rosto · moradores.py  um por função · quests.py  a gente das quests · dino.py  o filhote e o gato (esqueleto dos pets)
Mesmo pixel dos heróis (escala 1,3, a do Monge), paleta Endesga 64 e contorno de arte/contorno.py. Quadros iguais são guardados uma vez só: `q` é a ordem deles.
Para olhar: python3 -I arte/gente/prova.py saida.png [nomes]"""
import sys,os,json
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from corpo import *; from moradores import GENTE; from vestidos import VESTIDOS; from quests import QUESTS,gaiola; from presos import PRESOS; from dino import tri,gato; from contorno import contorno,webp
from PIL import Image
import numpy as np
QUESTS={**QUESTS,**PRESOS}      # quem se resgata do 10 ao 50 mora em presos.py
GENTE={**GENTE,**VESTIDOS}      # vestidos: no corpo dos heróis; os outros são bicho, planta, pedra e o alien
ESCALA=1.3
# anims de cada um: parado respira e pisca; anda; faz é o trabalho
# de quem é o fôlego (corpo.FOLEGO) e o tamanho do passo: 1 é o do herói; os pesados, os velhos e os pequenos dão passo menor
QUEM=dict(guarda=('p','cavaleiro'),samurai=('pa','arqueiro',.9),bardo=('f','arqueiro'),feirante=('f','cleriga'),mercador=('pa','cleriga',.75),taverneiro=('f','cavaleiro'),crianca=('pa','cleriga',.6),varredor=('fa','cleriga',.6),marujo=('pa','arqueiro',.8),
 alien=('p','arqueiro'),robo=('pa','arqueiro',.75),tratadora=('pa','arqueiro',.75),lagarto=('pa','cleriga',.75),cogumelo=('pa','cleriga',.75),tri=('pa','cleriga'),gato=('p','cleriga'),sapo=('p','cleriga'),golem=('p','cavaleiro'))
QUEM.update(cartografa=('pf','cleriga'),aprendiz=('pfa','cleriga',.85))      # gente das quests (quests.py)
QUEM.update({n:('pfa','arqueiro',.8) for n in PRESOS})
NOME=dict(p='parado',a='anda',f='faz'); N=dict(p=28,a=8,f=28)
# sombra no chão, em px do mundo: [meia largura, desvio]. 13 é a dos heróis; cajado, vassoura e poste não contam
SOMBRA=dict(aprendiz=[11,0],samurai=[17,-3],crianca=[11,0],cogumelo=[11,0],taverneiro=[14,0],sapo=[17,-2],golem=[27,-3],tri=[20,2],gato=[13,0],lagarto=[13,-1])
BALAO=dict(peixe=['c..UU.','cUqqqU','UqWqqq','cUqqqU','c..UU.'],nota=['...kk','...kk','...k.','.kkk.','kkkk.','.kk..'],pao=['..mTT.','.mTYTT','mTYTYT','mTTTT.','.mmm..'],luz=['.YYY.','YYyYY','YYyYY','.YYY.','.ccc.','..c..'],coracao=['.R.R.','ReRRR','RRRRR','.RRR.','..R..'],alerta=['.R.','.R.','.R.','...','.R.'],flor=['.F.F.','FFyFF','.FyF.','..H..','.hH..'],caneca=['WWWW.','AYAA.','AYAAA','AYAAA','AAAA.'],caixa=['UUUUU','UqqqU','UqWqU','UqqqU','uuuuu'],reticencia=['.....','.....','k.k.k'],onda=['.uu..','u..u.','....u','.uu..','u..u.'])
def img(x): return x.img() if hasattr(x,'img') else x
def poses(n,k):
    heroi,passada=(QUEM[n][1:]+(.7,))[:2]; t=24 if n in ('tri','gato') and k!='a' else N[k]      # os bichos respiram em 12 quadros, como os pets
    return [Pose(NOME[k],i,t,heroi,passada,pisca=(t-5,) if k!='a' else ()) for i in range(t)]
def tira(f,k,n): return monta([contorno(img(f(P))) for P in poses(n,k)],k,SOMBRA.get(n,[13,0]))
def monta(q,k,sombra):
    for i,x in enumerate(q):
        a=np.asarray(x)[...,3]; assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda %s %d'%(k,i)
    un,ord_=[],[]
    for x in q:
        b=x.tobytes(); 
        if b not in un: un.append(b)
        ord_.append(un.index(b))
    u=[Image.frombytes('RGBA',q[0].size,b) for b in un]; bb=[x.getbbox() for x in u]
    x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb); s=Image.new('RGBA',((x1-x0)*len(u),y1-y0))
    for i,x in enumerate(u): s.paste(x.crop((x0,y0,x1,y1)),(i*(x1-x0),0))
    return {'s':sombra,'q':ord_,'w':x1-x0,'h':y1-y0,'dx':x0-BX,'dy':y0-CH,'src':webp(s)}
def baloes():
    s=Image.new('RGBA',(15*len(BALAO),16))
    for i,l in enumerate(BALAO.values()):
        T=Tela(15,16)
        for y in range(1,12):
            for x in range(1,14):
                if (x in(1,13)) and (y in(1,11)): continue
                T.p(x,y,'W' if y<10 else 'l')
        for x,y in ((5,12),(6,12),(7,12),(6,13)): T.p(x,y,'l')
        w=max(len(r) for r in l); T.carimbo(l,1+(13-w)//2,1+(11-len(l))//2); s.paste(contorno(T.img()),(15*i,0))
    return {'nomes':list(BALAO),'w':15,'h':16,'src':webp(s)}
def folhas():
    r={n:{NOME[k]:tira({**GENTE,**QUESTS,'tri':tri,'gato':gato}[n],k,n) for k in v[0]} for n,v in QUEM.items()}
    r['gaiola']={nome:monta([contorno(gaiola(i,frente).img()) for i in range(8)],nome,[0,0]) for nome,frente in (('tras',False),('frente',True))}   # sem corpo: parte de trás e da frente
    return r
if __name__=='__main__':
    k={'escala':ESCALA,'balao':baloes(),'gente':folhas()}; alvo=sys.argv[1] if len(sys.argv)>1 else os.path.join(AQUI,'..','..','sprites-gente.js')
    open(alvo,'w').write('// Gerado por arte/gente/exporta.py: os %d moradores da cidade e gente das quests, e os balões. Não editar à mão.\n const genteKit='%len(k['gente'])+json.dumps(k,separators=(',',':'))+';\n'); print(len(k['gente']),'moradores',os.path.getsize(alvo),'bytes')
