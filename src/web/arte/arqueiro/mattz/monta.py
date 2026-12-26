import sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from pecas import P,PAL
W,H,N=96,80,14
MOV={'torso' :[0,0,1,2,3,3,3,3,3,2,1,0,0,0],
     'mao'   :[0,0,0,1,2,3,3,3,3,2,2,1,0,0],
     'arco'  :[0,0,0,1,2,2,2,2,2,2,1,1,0,0],
     'cinto' :[0,0,0,1,1,2,2,2,2,1,1,0,0,0],
     'quadril':[0,0,0,1,1,2,2,2,2,1,1,0,0,0],'pe':[0]*14}
MOV['cabeca']=MOV['torso']  # A gola acompanha o queixo durante a respiração.
def cor(c):h=PAL[c];return tuple(int(h[i:i+2],16) for i in(0,2,4))+(255,)
def onda(tipo,q,l,n):
    f=2*math.pi*(q-2 if tipo=="capa" else q)/N;k=l/max(1,n-1)
    if tipo=='capa':return round(-1.9*k*math.sin(f-1.6*k)+1.9*k*math.sin(-1.6*k)),0
    if tipo=='cabelo':return round(1.0*k*math.sin(f-1.6*k)-1.0*k*math.sin(-1.6*k)),0
FECHA={'olho_perto':["s.","ss","KK"],'olho_longe':[".","s","K"]}
# O punho fica em (64,55). A madeira e a corda giram juntas até a pose de descanso.
from poses import arco_baixo
DESCANSO=dict(zip(('arco','corda'),arco_baixo(64,55,73)))
def camada(nome,q=0,pisca=False):
    im=Image.new('RGBA',(W,H));o=P[nome];rows=FECHA[nome] if pisca and nome in FECHA else o['rows'];dy=MOV[o['mov']][q]
    # O ombro acompanha a respiração antes da aljava e da mão do arco.
    if nome=='aljava':dy=MOV['torso'][(q-1)%N]
    pulso=[0,0,0,0,0,1,1,1,1,0,0,0,0,0][q] if o['mov']=='arco' else 0
    if nome in DESCANSO:
        for (x,y),c in DESCANSO[nome].items():im.putpixel((x+pulso,y+dy),cor(c))
        return im
    borda=99
    for j,r in enumerate(rows):
        dx=onda(o['onda'][0],q,j,len(rows))[0] if o['onda'] else 0
        if nome=='capa' and j<len(rows)-2:   # a borda de trás só abre para baixo, sem dente de serra
            e=len(r)-len(r.lstrip('.'));dx=min(dx,borda-e);borda=e+dx
        for i,c in enumerate(r):
            if c!='.':im.putpixel((o['x']+i+dx+pulso,o['y']+j+dy),cor(c))
        if nome=='capa' and dx<0:   # a capa abre para trás e continua presa atrás do braço
            u=len(r.rstrip('.'))-1
            for i in range(u+dx+1,u+1):im.putpixel((o['x']+i,o['y']+j+dy),cor(r[u]))
    return im
def quadro(q=0,pisca=False):
    o=Image.new('RGBA',(W,H))
    for n in sorted(P,key=lambda n:P[n]['z']):o.alpha_composite(camada(n,q,pisca))
    return o
def folha(pisca=()):
    f=Image.new('RGBA',(W*N,H))
    for q in range(N):f.paste(quadro(q,q in pisca),(q*W,0))
    return f


if __name__=='__main__':
    folha().save(sys.argv[1]+'/idle.png');folha((11,)).save(sys.argv[1]+'/idle-pisca.png')
