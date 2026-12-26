#!/usr/bin/env python3
"""Régua do corpo: o vão entre as pernas de cada morador, contra o dos heróis do jogo, parado e andando.
  python3 ferramentas/corpo.py                 mede os moradores de sprites-gente.js contra docs/regua-corpo.json
  python3 ferramentas/corpo.py <sprites-gente.js>   mede outra versão
  python3 ferramentas/corpo.py prova           a versão recusada pelo dono tem de reprovar
  python3 ferramentas/corpo.py refaz <pasta>   refaz a faixa com as folhas dos heróis (ID-idle.png, ID-walk.png e indice.json)
Nos heróis a perna sai do quadril: o vão nasce estreito, em cima, e abre até o pé. O pirata recusado em 24/12/2026 tinha duas pernas penduradas
nos lados do casaco, com um buraco de 8 px já no alto.
  alto    largura do vão na primeira linha em que ele aparece, em % da altura do corpo (sem chapéu)
  pe      distância entre os dois pés, por dentro, em % da altura
  fora    de ponta a ponta dos pés, em % da altura
Cada morador é comparado com o herói de quem tem a postura (POSTURA): quem fica de pé reto, com o Cavaleiro e o Arqueiro; só os de base aberta, com o Viking e o Monge.
Marcas: o que é de cada um (docs/marcas-dos-moradores.json) tem de estar em todos os quadros: a cor certa, no lugar certo, com pelo menos tantos pixels. `perna_fina`: um dos
pés tem no máximo 3 px de largura, a perna de pau. Quem redesenha um morador não pode perder a marca dele.
Olho: o de cada morador segue o molde do olho dos heróis, em todos os quadros (função olho). O taverneiro recusado em 24/12/2026 tinha dois brancos e as íris em xadrez."""
import sys,os,re,json,base64,io
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..');REGUA=os.path.join(WEB,'..','..','docs','regua-corpo.json')
REPROVADO=os.path.join(WEB,'..','..','docs','referencias','reprovados','corpo','sprites-gente.js')
# quem tem perna à mostra; saia comprida, bicho, cogumelo e golem ficam de fora. O Aprendiz trabalhando (`faz`) está preso, com um joelho no chão: não se mede. Coluna do que ele carrega apoiado no chão, para não contar como perna.
GENTE=dict(marujo=0,samurai=0,robo=9,mercador=9,crianca=0,varredor=8,tratadora=8,bardo=0,alien=0,guarda=9,taverneiro=0,cartografa=0,aprendiz=0,limpador=0,cacadora=0,escultor=0,barda=0,gladiador=0,barqueiro=0,astronoma=0)
ESQ=dict(cartografa=-9)      # a barra do casaco dela passa atrás da bota e contava como pé
ALT=34
LARGOS=('samurai','taverneiro')      # base aberta, de luta; os outros ficam de pé, como o Cavaleiro e o Arqueiro
MARCAS=os.path.join(WEB,'..','..','docs','marcas-dos-moradores.json')
def marcas(f):
    sys.path[:0]=[os.path.join(WEB,'arte','pets')]
    from pixel import PAL
    M=json.load(open(MARCAS,encoding='utf8'));G=le_gente(f);falta=[]
    for n,L in M.items():
        for modo,k in G.get(n,{}).items():
            im=np.asarray(Image.open(io.BytesIO(base64.b64decode(k['src'].split(',')[1]))).convert('RGBA'));w=k['w'];ys,xs=np.mgrid[0:k['h'],0:w];ys=ys+k['dy'];xs=xs+k['dx']
            for nome,m in L.items():
                x0,x1,y0,y1=m['onde'];pior=999;finos=[]
                for i in sorted(set(k['q'])):
                    q=im[:,i*w:i*w+w];ok=(q[...,3]>99)&(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)
                    if m.get('perna_fina'):
                        larg=99
                        for y in (-3,-2):      # pé no ar não conta: basta uma das duas linhas mostrar o toco
                            l=((q[...,3]>99)&(ys==y)&(xs>=x0)&(xs<=x1)).any(0);c=0      # com o contorno: 3 px de madeira e 1 de cada lado
                            for v in list(l)+[False]:
                                if v:c+=1
                                elif c:larg=min(larg,c);c=0
                        finos.append(larg<=5);continue
                    pior=min(pior,int(sum((ok&(np.abs(q[...,:3].astype(int)-PAL[c][:3]).max(-1)<3)).sum() for c in m['cores'])))
                if finos:pior=int(all(finos) if modo!='anda' else sum(finos)>=len(finos)/2);print(f'{n} {modo}: perna fina em {sum(finos)} de {len(finos)} quadros') if '-v' in sys.argv else None      # andando, com o toco no ar não dá para medir
                if pior<m.get('min',1):falta.append((n,modo,nome,pior,m.get('min',1)))
    return falta
OLHOS=('taverneiro','marujo','samurai','mercador','crianca','varredor','tratadora','feirante','bardo','cartografa','aprendiz','limpador','cacadora','escultor','barda','gladiador','barqueiro','astronoma')
def acha_olho(im,w,i,dx):
    """[(x,y)]: o branco do olho de cada rosto do quadro que segue o molde dos heróis"""
    q=im[:,i*w:i*w+w];c=max(0,-dx-8);linhas=np.flatnonzero((q[...,3]>99)[:,c:-dx+12].any(1));L=[];topo=linhas[0]
    br=(q[...,:3].min(-1)>225)&(q[...,3]>99);d=lambda a,b:abs(a[:3]-b[:3]).max()
    for y in range(topo+3,min(topo+24,q.shape[0])):
        for x in range(max(1,c),min(-dx+12,w-4)):
            if br[y,x] and not br[y,x+1:x+5].any() and d(q[y,x+1],q[y,x+4])<3 and d(q[y,x+1],q[y,x+2])>25 and d(q[y,x+1],q[y,x+3])>25 and q[y-1,x+1,:3].sum()<=q[y,x+1,:3].sum() and d(q[y-1,x+1],q[y-1,x+4])<3 and q[y,x+1:x+4,3].min()>99:L.append((x,y))
    return q,L
def abre(k):return np.asarray(Image.open(io.BytesIO(base64.b64decode(k['src'].split(',')[1]))).convert('RGBA')).astype(int)
def olho(f,G=None):
    """Molde do olho dos heróis (Viking, Cavaleiro, Clériga, Arqueiro, Monge), virado para a direita, em duas linhas: um branco só, a íris de perto encostada
    nele, dois pontos de pele e a íris de longe, sem branco: `W i . . i`. Todo quadro tem um; só na piscada (até 3 quadros seguidos) ele some."""
    G=G or le_gente(f);ruim=[]
    for n in OLHOS:
        for modo,k in G.get(n,{}).items():
            im=abre(k);tem={i:len(acha_olho(im,k['w'],i,k['dx'])[1]) for i in set(k['q'])};seg=m=0
            for i in list(k['q'])*2:
                m=0 if tem[i] else m+1;seg=max(seg,m)
            if seg>3:ruim.append((n,modo,sum(not tem[i] for i in k['q']),len(k['q'])))
    return ruim
def rosto_do_quadro(q,x,y):
    """testa: linhas de pele acima do olho, na coluna do meio do rosto; sobra: pele além da íris de longe (nos heróis o rosto acaba nela);
    aberto: pontos claros da cabeça encostados no vazio, sem contorno"""
    e=lambda a,b:abs(a[:3]-b[:3]).max()<3 and a[3]>99
    sys.path[:0]=[os.path.join(WEB,'arte','pets')]
    from pixel import PAL                    # pele: os tons vizinhos do olho e os quatro tons de pele da paleta (cabelo não conta)
    peles=[q[y,x+2],q[y,x+3],q[y-1,x+2],q[y-1,x+3]]+[np.array(PAL[c][:3]) for c in 'CLtT'];pele=lambda a:any(e(a,b) for b in peles)
    testa=0
    while y-2-testa>=0 and pele(q[y-2-testa,x+2]):testa+=1
    sobra=max(int(pele(q[v,x+5])) if x+5<q.shape[1] else 0 for v in(y-1,y))
    A=np.pad(q[...,3]>99,1);claro=q[...,:3].sum(-1)>330;z=(q[...,3]>99)&claro&~(A[2:,1:-1]&A[:-2,1:-1]&A[1:-1,2:]&A[1:-1,:-2]);return testa,sobra,int(z[max(0,y-9):y+4,max(0,x-4):x+7].sum())
TESTA=4                                    # o Monge, careca, tem 3; os outros heróis, de 0 a 2
SOBRA=dict(aprendiz=1)                     # gente das quests já aprovada e com selo: um ponto de pele entre a íris de longe e o cabelo. Redesenhou, tira daqui
def rosto(f):
    """proporção do rosto de cada morador contra a dos heróis. O taverneiro recusado em 24/12/2026 tinha 5 linhas de testa e pele sobrando além do olho"""
    G=le_gente(f);ruim=[]
    for n in OLHOS:
        for modo,k in G.get(n,{}).items():
            im=abre(k);v=[]
            for i in set(k['q']):
                q,L=acha_olho(im,k['w'],i,k['dx'])
                if L:v.append(rosto_do_quadro(q,*L[0]))
            if not v:continue
            m=[max(c) for c in zip(*v)]
            if m[0]>TESTA or m[1]>SOBRA.get(n,0) or m[2]:ruim.append((n,modo,*m))
            elif '-v' in sys.argv:print(f'{n:11}{modo:8} testa {m[0]} · pele além do olho {m[1]} · contorno aberto {m[2]}')
    return ruim
def vao(a,cx,alt=ALT,lim=(-13,13)):
    """a: máscara do quadro com o pé na última linha; cx: meio do corpo"""
    H,W=a.shape;c=max(0,cx+lim[0]);d=min(W,cx+lim[1]);L=[]
    for y in range(H-1,max(-1,H-17),-1):
        l=a[y,c:d];xs=np.flatnonzero(l)
        if not len(xs):L.append(None);continue
        g=[(xs[i+1]-xs[i]-1,xs[i]+1) for i in range(len(xs)-1) if xs[i+1]-xs[i]>1];L.append((max(g)[0] if g else 0,xs[-1]-xs[0]+1))
    pes=[x for x in L[1:3] if x];pe=max((x[0] for x in pes),default=0);fora=max((x[1] for x in pes),default=0)
    alto=0;n=0
    for x in L[1:]:
        if not x or not x[0]:break
        alto=x[0];n+=1
    return dict(alto=round(100*alto/alt),pe=round(100*pe/alt),fora=round(100*fora/alt),linhas=n)
def le_gente(f):
    s=open(f,encoding='utf8').read();return json.loads(s[s.index('genteKit=')+9:s.rindex('}')+1])['gente']
def quadros(k):
    im=Image.open(io.BytesIO(base64.b64decode(k['src'].split(',')[1]))).convert('RGBA');a=np.asarray(im)[...,3]>99;w=k['w'];U=[a[:,i*w:i*w+w] for i in range(a.shape[1]//w)];return [U[i] for i in k['q']],-k['dx']
def mede(f):
    R={}
    T=le_gente(f)
    for n,extra in GENTE.items():
        for modo,k in T.get(n,{}).items():      # as folhas recusadas são de antes de alguns deles
            if (n,modo)==('aprendiz','faz'):continue
            Q,cx=quadros(k);d=k.get('dy',0)+k['h'];M=[vao(q[:q.shape[0]-max(0,d)] if d>0 else q,cx,lim=(ESQ.get(n,-13),extra or 13)) for q in Q];R[n,modo]={c:(max if modo=='anda' else lambda v:round(float(np.median(v))))([m[c] for m in M]) for c in M[0]}
    return R
if __name__=='__main__':
    A=[a for a in sys.argv[1:] if a!='-v']
    if A and A[0]=='refaz':
        P=A[1];I=json.load(open(P+'/indice.json'));G={}
        for h in('glad','viking','monk','arch'):
            for an,modo in(('idle','parado'),('walk','anda')):
                k=I[h];z=k['anims'][an];a=np.asarray(Image.open(f'{P}/{h}-{an}.png').convert('RGBA'))[...,3]>99;w=z['w'];ax=k['ax'] or w//2;M=[]
                for i in range(z['n']):
                    q=a[:,i*w:i*w+w];ys=np.flatnonzero(q[:, ax-14:ax+14].any(1));M.append(vao(q[:ys[-1]+1],ax,k['height'],lim=(-14,11) if h=='arch' else (-13,13)))
                G[h+'-'+modo]={c:(max if modo=='anda' else lambda v:round(float(np.median(v))))([m[c] for m in M]) for c in M[0]}
        F={m:{c:[min(v[c] for k,v in G.items() if k.endswith(m)),max(v[c] for k,v in G.items() if k.endswith(m))] for c in('alto','pe','fora')} for m in('parado','anda')}
        F['reto']={c:[min(G[h+'-parado'][c] for h in('glad','arch')),max(G[h+'-parado'][c] for h in('glad','arch'))] for c in('alto','pe','fora')}
        json.dump({'herois':G,'faixa':F},open(REGUA,'w'),indent=1,ensure_ascii=False);print(json.dumps(G,indent=0));print(F);sys.exit()
    F=json.load(open(REGUA))['faixa'];prova=A==['prova'];R=mede(REPROVADO if prova else A[0] if A else os.path.join(WEB,'sprites-gente.js'));mal=0;ruim_pirata=False
    for (n,modo),m in R.items():
        f=F['anda' if modo=='anda' else 'parado' if n in LARGOS else 'reto'];x=[c for c in('alto','pe','fora') if m[c]>f[c][1]+(6 if c=='alto' else 3)];mal+=bool(x);ruim_pirata|=bool(x) and n=='marujo';print(f"{n:11}{modo:8}",m,'REPROVA '+','.join(x) if x else 'ok')
    fonte=REPROVADO if prova else A[0] if A else os.path.join(WEB,'sprites-gente.js');sem=marcas(fonte)
    for n,modo,nome,tem,quer in sem:print(f'{n:11}{modo:8} SEM A MARCA: {nome} ({tem} de {quer})')
    olhos=olho(os.path.join(WEB,'..','..','docs','referencias','reprovados','olho','sprites-gente.js') if prova else fonte)
    for n,modo,q,t in olhos:print(f'{n:11}{modo:8} OLHO FORA DO MOLDE ({q} de {t} quadros)')
    print(len(OLHOS)-len({n for n,*_ in olhos}),'de',len(OLHOS),'olhos no molde dos heróis')
    caras=rosto(os.path.join(WEB,'..','..','docs','referencias','reprovados','cabeca','sprites-gente.js') if prova else fonte)
    for n,modo,a,b,c in caras:print(f'{n:11}{modo:8} ROSTO FORA: testa {a} (até {TESTA}), pele além do olho {b}, contorno aberto {c}')
    print(len(OLHOS)-len({n for n,*_ in caras}),'de',len(OLHOS),'rostos na proporção dos heróis')
    print(len(R)-mal,'de',len(R),'pernas na faixa dos heróis;',len(sem),'marcas faltando')
    if prova:sys.exit(0 if [n for n,*_ in olhos]==['taverneiro'] and {n for n,*_ in caras}=={'taverneiro','feirante'} and ruim_pirata and any(n=='marujo' and nome=='perna de pau' for n,_,nome,_,_ in sem) else 'a régua deixou passar o pirata, o olho ou a cabeça recusada')
    sys.exit(bool(mal or sem or olhos or caras))
