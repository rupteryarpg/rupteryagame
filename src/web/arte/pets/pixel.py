"""Pincéis em pixel inteiro, paleta Endesga 64 (a dos heróis). Sem antialias, sem contorno: o contorno é posto na exportação."""
import math
from PIL import Image
PAL={k:tuple(int(v[i:i+2],16) for i in (0,2,4))+(255,) for k,v in dict(
 P='0e071b',N='1a1932',n='2a2f4e',b='424c6e',c='657392',g='92a1b9',l='c7cfdd',W='ffffff',
 V='571c27',v='891e2b',R='c42430',r='c64524',O='ff5000',o='ed7614',A='ffa214',Y='ffc825',y='ffeb57',C='f9e6cf',
 M='5d2c28',m='8a4836',T='bf6f4a',t='e69c69',k='131313',e='ea323c',s='8e251d',a='edab50',
 j='d3fc7e',J='99e65f',h='5ac54f',H='33984b',i='1e6f50',I='134c4c',x='0c2e44',X='00396d',u='0069aa',U='0098dc',q='00cdf9',Q='0cf1ff',z='94fdff',
 d='3b1443',D='622461',f='93388f',F='ca52c9',p='f389f5',S='fdd2ed',B='391f21',K='1c121c',L='f6ca9f',G='e07438').items()}|{str(k):tuple(int(v[i:i+2],16) for i in (0,2,4))+(255,) for k,v in enumerate(('3d3d3d','5d5d5d','858585','b4b4b4','1b1b1b','f68187','f5555d','c85086'),1)}
class Tela:
    def __init__(s,w,h): s.w,s.h,s.d=w,h,{}
    def p(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h: s.d[x,y]=c
    def cola(s,o,dx=0,dy=0):
        for (x,y),c in o.d.items(): s.p(x+dx,y+dy,c)
    def limpa(s,fica='kWCMeR'):
        # ponto solto (nenhum vizinho da mesma cor) vira a cor da maioria em volta; olhos, garras e espinhos ficam
        d=dict(s.d)
        for (x,y),c in d.items():
            v=[d.get((x+i,y+j)) for i in (-1,0,1) for j in (-1,0,1) if i or j]; v=[u for u in v if u]
            if c in fica or c in v or len(v)<4: continue
            s.d[x,y]=max(set(v),key=lambda u:(v.count(u),u))
        return s
    def img(s):
        i=Image.new('RGBA',(s.w,s.h)); q=i.load()
        for (x,y),c in s.d.items(): q[x,y]=PAL[c]
        return i
    # traço que afina: tom(f,l) devolve a letra; f vai de 0 a 1 ao longo, l de -1 a 1 de um lado ao outro
    def traco(s,pts,larg,tom):
        L=[math.dist(a,b) for a,b in zip(pts,pts[1:])]; tot=sum(L) or 1; best={}
        ac=0
        for (a,b),l in zip(zip(pts,pts[1:]),L):
            if not l: continue
            ux,uy=(b[0]-a[0])/l,(b[1]-a[1])/l; R=max(larg)+1
            for x in range(math.floor(min(a[0],b[0])-R),math.ceil(max(a[0],b[0])+R)+1):
                for y in range(math.floor(min(a[1],b[1])-R),math.ceil(max(a[1],b[1])+R)+1):
                    px,py=x+.5-a[0],y+.5-a[1]; t=max(0,min(l,px*ux+py*uy)); d=math.hypot(px-t*ux,py-t*uy)
                    f=(ac+t)/tot; k=f*(len(larg)-1); i=min(int(k),len(larg)-2); r=(larg[i]+(larg[i+1]-larg[i])*(k-i))/2
                    if d<=r and (((x,y) not in best) or d<best[x,y][0]): best[x,y]=(d,f,(px*-uy+py*ux)/max(r,.01))
            ac+=l
        for (x,y),(d,f,q) in best.items():
            c=tom(f,q)
            if c: s.p(x,y,c)
    # polígono cheio: tom(x,y) devolve a letra
    def poli(s,pts,tom):
        ys=[q[1] for q in pts]
        for y in range(math.floor(min(ys)),math.ceil(max(ys))+1):
            c=y+.5; xs=sorted(a[0]+(c-a[1])*(b[0]-a[0])/(b[1]-a[1]) for a,b in zip(pts,pts[1:]+pts[:1]) if (a[1]<=c)!=(b[1]<=c))
            for a,b in zip(xs[::2],xs[1::2]):
                for x in range(round(a),max(round(b),round(a)+1)):
                    t=tom(x,y) if callable(tom) else tom
                    if t: s.p(x,y,t)
    def bola(s,c,r,tom,ry=None):
        ry=ry or r
        for y in range(math.floor(c[1]-ry)-1,math.ceil(c[1]+ry)+1):
            for x in range(math.floor(c[0]-r)-1,math.ceil(c[0]+r)+1):
                u,v=(x+.5-c[0])/r,(y+.5-c[1])/ry
                if u*u+v*v<=1:
                    t=tom(u,v) if callable(tom) else tom
                    if t: s.p(x,y,t)
    def carimbo(s,linhas,x,y):
        for j,l in enumerate(linhas):
            for i,c in enumerate(l):
                if c not in ' .': s.p(x+i,y+j,c)
def anda(p,ang,d):  # ângulo em graus, 0 = frente, 90 = cima
    a=math.radians(ang); return (p[0]+d*math.cos(a),p[1]-d*math.sin(a))
def ciclo(v,t):  # Catmull-Rom fechada: v são as poses, t de 0 a len(v)
    n=len(v); i=math.floor(t); u=t-i; a,b,c,d=(v[(i+k)%n] for k in (-1,0,1,2))
    return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
