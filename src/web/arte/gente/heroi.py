"""Corpo dos heróis do jogo para vestir os moradores (24/12/2026): o mesmo osso, a mesma respiração e o mesmo passo do Cavaleiro, do Viking, do Monge,
da Clériga (folhas de sprites-*.js) e do Arqueiro (as peças de arte/arqueiro/mattz). Cada morador tira a arma e a cabeça do herói e põe as dele.
  quadro(h,P)     letras do quadro do herói h naquela pose, na tela dos moradores (BX meio do corpo, CH chão), sem contorno
  arqueiro(P)     as peças do Arqueiro, por nome, para trocar uma a uma
A piscada é a única coisa que mexe no olho."""
import os,sys,re,json,io,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..','..')
sys.path[:0]=[AQUI]
from corpo import *
from pixel import PAL as LETRA
COR={v[:3]:k for k,v in reversed(list(LETRA.items()))}
ARQ=dict(glad='sprites-kits.js',viking='sprites-kits.js',monk='sprites-monk.js',clerig='sprites-clerig.js')
_G={}
def _abre(h):
    if h not in _G:
        s=open(os.path.join(WEB,ARQ[h]),encoding='utf8').read();i=s.index('"%s":{"w"'%h)+len(h)+3;k,_=json.JSONDecoder().raw_decode(s[i:]);A={}
        for modo,an in(('p','idle'),('a','walk')):
            z=k['anims'][an];im=np.asarray(Image.open(io.BytesIO(base64.b64decode(z['src'].split(',')[1]))).convert('RGBA'));A[modo]=[im[:,j*z['w']:(j+1)*z['w']] for j in range(z['n'])]
        _G[h]=(A,k.get('ax') or k['w']//2,k['foot'])
    return _G[h]
def quadro(h,P):
    A,ax,pe=_abre(h);F=A['a' if P.modo=='anda' else 'p'];n=min(14,len(F));q=F[P.i%8 if P.modo=='anda' else round((P.i%14)*n/14)%n];D={};fora=[]
    for y,x in zip(*np.nonzero(q[...,3]>99)):
        c=COR.get(tuple(int(v) for v in q[y,x,:3]));k=(int(x)-ax+BX,int(y)-pe+CH)
        if c:D[k]=c
        else:fora.append(k)
    # o contorno do herói sai; o risco escuro que separa uma peça da outra, por dentro, fica
    for (x,y) in fora:
        if sum((x+i,y+j) in D for i,j in((1,0),(-1,0),(0,1),(0,-1)))>=3:D[x,y]='K'
    return D
_Q0={}
def acha(h,P,D,x0,y0,x1,y1,folga=6):
    """quanto a caixa (cabeça, mão...) do primeiro quadro parado andou neste quadro: (dx,dy). É o que prende o chapéu na cabeça do herói."""
    if h not in _Q0:_Q0[h]=quadro(h,Pose('parado',0,28))
    M={k:c for k,c in _Q0[h].items() if x0<=k[0]<=x1 and y0<=k[1]<=y1};melhor=(-1,0,0)
    for dy in range(-folga,folga+1):
        for dx in range(-folga,folga+1):
            n=sum(D.get((x+dx,y+dy))==c for (x,y),c in M.items())-.01*(abs(dx)+abs(dy))
            if n>melhor[0]:melhor=(n,dx,dy)
    return melhor[1:]
def ve(D,x0=None,x1=None):
    xs=[x for x,y in D];ys=[y for x,y in D];x0,x1=min(xs),max(xs)
    return '\n'.join(['    '+''.join(str(x%10) for x in range(x0,x1+1))]+['%3d '%y+''.join(D.get((x,y),'.') for x in range(x0,x1+1)) for y in range(min(ys),max(ys)+1)])+f'\n x0={x0}'
# --- Arqueiro, peça por peça ------------------------------------------------------------------------------------------
sys.path[:0]=[os.path.join(AQUI,'..','arqueiro','mattz')]
import pecas as _pc, monta as _mt, anima as _an, poses as _ps
RIG=dict(H='C',S='L',s='t',t='T',a='G',b='r',c='s',d='V',G='h',g='H',D='i',q='I',k='x',L='T',l='m',m='M',M='B',A='b',B='n',C='N',W='W',w='l',v='g',K='k')
class Arqueiro:
    """r.px[peça] = {(x,y): letra da paleta dos moradores}; r.z a ordem; r.d(grupo) quanto a peça desceu neste quadro."""
    def __init__(s,P):
        s.P=P;s.px,s.z,s.crua={},{},{};DX,DY=BX-48,CH-70
        if P.modo=='anda':
            s.q=_ps.ANDAR[P.i%8];L=_an.pecas_do_quadro(s.q)
        else:
            k=P.i%14;s.q=None;s.dy={g:v[k] for g,v in _mt.MOV.items()};L=[]
            for n,o in _pc.P.items():
                rows=_mt.FECHA[n] if P.pisca and n in _mt.FECHA else o['rows'];d={}
                for j,r in enumerate(rows):
                    dx=_mt.onda(o['onda'][0],k,j,len(rows))[0] if o['onda'] else 0
                    for i,c in enumerate(r):
                        if c!='.':d[o['x']+i+dx,o['y']+j+s.dy[o['mov']]]=c
                L.append((n,o['z'],d))
        for n,z,d in L:s.crua[n]={(x+DX,y+DY):c for (x,y),c in d.items()};s.px[n]={k:RIG[c] for k,c in s.crua[n].items()};s.z[n]=z
        s.DX,s.DY=DX,DY
    def d(s,g):
        if s.q is None:return 0,s.dy[g]
        v=s.q[{'cinto':'quadril','pe':'quadril'}.get(g,g)];return v
    def tira(s,*ns):
        for n in ns:s.px.pop(n,None)
    def tom(s,ns,m):
        """troca as letras cruas do Arqueiro (G g D q, L l m, S s t, A B C...) pelas da roupa nova"""
        for n in ns.split():
            if n in s.px:s.px[n]={k:m.get(c,RIG[c]) for k,c in s.crua[n].items()}
    def poe(s,n,rows,x,y,g='torso',z=None):
        """peça desenhada nas coordenadas do Arqueiro (48 é o meio, 70 o chão), já nas letras dos moradores"""
        dx,dy=s.d(g);s.px[n]={(x+i+dx+s.DX,y+j+dy+s.DY):c for j,r in enumerate(rows) for i,c in enumerate(r) if c not in ' .'}
        if z is not None or n not in s.z:s.z[n]=z if z is not None else 12
    def livre(s,n,z,T):s.px[n]=dict(T.d);s.z[n]=z
    def mao(s,lado='longe'):
        """meio da mão, na tela"""
        K=s.px['mao_'+lado] if 'mao_'+lado in s.px else s.crua['mao_'+lado];xs=[x for x,y in K];ys=[y for x,y in K];return (min(xs)+max(xs))/2,(min(ys)+max(ys))/2
    def tela(s):
        T=Tela(W,H)
        for n in sorted(s.px,key=lambda n:s.z[n]):
            for (x,y),c in s.px[n].items():
                if y<CH:T.p(x,y,c)
        return T
