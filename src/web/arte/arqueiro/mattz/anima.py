# Monta os quadros de poses.py com as peças do rig. python3 -I anima.py PASTA
import sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from pecas import P,PAL
from monta import cor,FECHA,W,H,DESCANSO
from poses import *
GRUPO={'capa':'torso','aljava':'torso','corda':'arco','arco':'arco','antebraco_longe':'arco','braco_longe':'torso','mao_longe':'arco','quadril':'quadril','torso':'torso','cinto':'quadril','pescoco':'torso','lenco':'torso','cabelo_tras':'cabeca','cabeca':'cabeca','olho_perto':'cabeca','olho_longe':'cabeca','cabelo':'cabeca','orelha':'cabeca','antebraco_perto':'mao','braco_perto':'torso','mao_perto':'mao'}
CHAO=69
def pecas_do_quadro(q):
    """lista de (nome, ordem, {(x,y):letra}) do quadro"""
    out=[]
    def pinta(rows,x,y):return {(x+i,y+j):c for j,r in enumerate(rows) for i,c in enumerate(r) if c!='.'}
    troca={};[troca.update(BRACO[k]) for k in(q['bp'],q['bl']) if k]
    for n in sorted(P,key=lambda n:P[n]['z']):
        o=P[n]
        if n in('coxa_perto','coxa_longe','bota_perto','bota_longe'):
            lado=n.split('_')[1];pose=q[lado]
            if pose is None:
                dx,dy=q['quadril'] if 'coxa' in n else (0,0);px=pinta(o['rows'],o['x']+dx,o['y']+dy)
            else:
                T=TOM_PERTO if lado=='perto' else TOM_LONGE;px={(x+i,y):T[c] for y,x,r in PERNA[pose] for i,c in enumerate(r) if (c.isdigit())==('coxa' in n)}
            # A guarnição da bota segue a canela também durante a passada.
            if pose and n.startswith('bota_') and px:
                topo=min(y for x,y in px)
                for k in px:
                    if k[1]==topo:px[k]='w' if lado=='perto' else 'v'
            out.append((n,o['z'],px));continue
        dx,dy=q[GRUPO[n]];x,y,rows=o['x'],o['y'],o['rows'];z=o['z']
        if n in troca:
            x,y,rows=troca[n]
            if q['bl']==q['bp']:dx,dy=0,0  # rig em coordenadas absolutas
        elif q['bl']=='mira' and n in('arco','corda'):y-=4      # arco na altura do ombro
        if n=='quadril' and(q['perto'] or q['longe']):rows=rows[:6]   # com as pernas abertas a barra da túnica acaba reta
        if n in FECHA and q['olho']:rows=FECHA[n]
        if n=='antebraco_longe' and q['bl'] and q['baixo'] is None:z=4.8                 # antebraço esticado passa na frente da manga
        if n in('antebraco_longe','mao_longe') and q['bl']=='caido':z=8.5 if n[0]=='a' else 8.6   # mão apoiada no joelho, por cima da coxa
        if n=='mao_perto' and q['bp'] in('puxa','puxa_cima','encaixa','abre','solta_cima','volta'):z=25
        if n=='antebraco_perto' and q['bp'] in('puxa','puxa_cima','abre','solta_cima','volta','encaixa'):z=23.5
        if n in DESCANSO and not q['bl'] and not q['solto']:
            out.append((n,z,{(a+dx,b+dy):c for (a,b),c in DESCANSO[n].items()}));continue
        if n in('arco','corda') and q['solto']:
            if q['solto']=='chao':
                ax,ay,R=ARCO_DEITADO;px=pinta(R,ax,ay);px={k:c for k,c in px.items() if (c in'wW')==(n=='corda')}
            else:   # tombando: o arco em pé, inclinado para a frente
                px={};b=len(P['arco']['rows'])
                for (a,c0),c in pinta(rows,x,0).items():
                    j=c0+(y+4 if False else 0)+(P['corda']['y']-P['arco']['y'] if n=='corda' else 0);h=(b-1-j);px[(a+1+round(h*.62),CHAO-round(h*.78))]=c
            out.append((n,1 if q['solto']=='chao' else z,px));continue
        if n in('arco','corda') and q['cima'] is not None:   # tiro para cima: o arco e a corda passam por trás da cabeça, na frente do tronco e do braço
            mx,my,_=troca['mao_longe'];ma=(45+q['mao'][0],52+q['mao'][1]) if q['puxado'] is not None else None;px=arco_mira(mx+dx+2.6,my+dy+2.6,q['cima'],ma)[n=='corda'];out.append((n,16.5 if n=='corda' and ma else z,px));continue
        if n in('arco','corda') and q['baixo'] is not None:
            mx,my,_=troca['mao_longe'];px=arco_baixo(mx+dx+2,my+dy+3.4,q['baixo'])[n=='corda'];out.append((n,z,{k:c for k,c in px.items() if k[0]>=51+q['torso'][0]}));continue   # inteiro até entrar atrás do corpo
        if n=='arco' and q['puxado'] is not None:x,y,rows=ARCO_PUXADO
        if n=='corda' and q['puxado'] is not None:
            hx,hy=45+q['mao'][0],51+q['mao'][1];ax,ay=57+dx,40+dy;px={}
            for a,b in reta(ax,ay+1,hx,hy)+reta(ax,ay+22,hx,hy+1):px[(a,b)]='W'
            out.append((n,24,px));continue
        if n=='capa' and q['capa'] and q['capa'][0]=='cai':
            x,y,rows=CAPA_CAI;u=q['capa'][1];out.append((n,z,{(a+dx,b+dy-(u if a-x<10 else 0)-(u if a-x<4 else 0)):c for (a,b),c in pinta(rows,x,y).items()}));continue   # u = a ponta bate no vento
        if n=='capa' and q['capa']:
            tipo,f=q['capa'];px={};borda=99;m=len(rows)
            src=rows
            if tipo=='anda':   # na corrida a barra sobe e a capa abre para trás
                m-=round(5*f);src=[rows[round(j*(len(rows)-1)/(m-1))] for j in range(m)]
            for j,r in enumerate(src):
                k=j/(m-1);d=-round(k**1.15*(1.5+6*f)) if tipo=='anda' else -round(3*f*k)
                e=len(r)-len(r.lstrip('.'))
                if j<m-2:d=min(d,borda-e);borda=e+d
                u=len(r.rstrip('.'))-1
                for i,c in enumerate(r):
                    if c!='.':px[(x+dx+i+d,y+dy+j)]=c
                for i in range(u+d+1,u+1):px[(x+dx+i,y+dy+j)]=r[u]
            out.append((n,z,{k:v for k,v in px.items() if k[1]<=CHAO}));continue
        if n=='antebraco_longe' and not q['bl'] and dy<q['torso'][1]:y+=1;rows=rows[1:]   # braço mais alto que o ombro: a ponta do cotovelo fica dentro da manga
        px=pinta(rows,x+dx,y+dy)
        if n=='cabelo_tras' and q['cabelo']:
            px={(a+round(q['cabelo']*(b-y-dy)/(len(rows)-1)),b):c for (a,b),c in px.items()}
        if n=='cabelo_tras' and q['bp']=='abre':px={k:c for k,c in px.items() if k[1]<=51}   # a ponta do cabelo some atrás do cotovelo erguido
        out.append((n,z,{k:v for k,v in px.items() if k[1]<=CHAO}))
    if q['flecha']=='corda' and q['cima'] is not None:
        x,y=45+q['mao'][0],52+q['mao'][1];px={(x+i,y-i):'m' for i in range(1,22)};px.update({(x+a,y-b):c for a,b,c in((22,22,'W'),(21,22,'W'),(20,22,'W'),(22,21,'W'),(22,20,'W'),(21,21,'W'),(19,22,'w'),(22,19,'w'),(23,23,'w'))});out.append(('flecha',24.5,px))
    elif q['flecha']=='corda':
        x,y=45+q['mao'][0],50+q['mao'][1];x+=0;out.append(('flecha',24.5,pinta(FLECHA,x,y)))
    if q['flecha']=='mao':
        px={}
        for i,(a,b) in enumerate(reta(47,57,67,52)):px[(a,b)]='m'
        px.update({(68,50):'W',(69,50):'W',(67,51):'W',(68,51):'W',(69,51):'W',(70,51):'w',(68,52):'W',(69,52):'w',(68,53):'w'});out.append(('flecha',24.5,px))
    # frestas de até 3 px entre a capa e o corpo: a capa continua por trás
    tudo=set().union(*[set(px) for n,z,px in out if n not in('corda','arco','flecha')]);capa=next(px for n,z,px in out if n=='capa')
    corpo=set().union(*[set(px) for n,z,px in out if n in('torso','quadril','cinto','coxa_perto','coxa_longe')])
    for y in range(50,65):
        xs=[x for x,b in capa if b==y]
        if not xs:continue
        x=max(xs)+1;v=[]
        while (x,y) not in corpo and len(v)<9 and x<60:
            if (x,y) not in tudo:v.append(x)
            x+=1
        if (x,y) in corpo and len(v)<=3:
            for a in v:capa[(a,y)]='k'
    return sorted(out,key=lambda t:t[1])
def quadro_pose(q):
    im=Image.new('RGBA',(W,H))
    for n,z,px in pecas_do_quadro(q):
        for (x,y),c in px.items():
            if 0<=x<W and 0<=y<H:im.putpixel((x,y),cor('W') if q['branco'] else cor(c))
    return im
def folha_anim(n):
    Qs=ANIMS[n][0];f=Image.new('RGBA',(W*len(Qs),H))
    for i,q in enumerate(Qs):f.paste(quadro_pose(q),(i*W,0))
    return f
if __name__=='__main__':
    for n in ANIMS:folha_anim(n).save(sys.argv[1]+'/%s.png'%n)
