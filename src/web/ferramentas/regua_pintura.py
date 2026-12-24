"""Régua da pintura a óleo da tela de entrada. Mede uma pintura e compara com as faixas de docs/regua-pintura.json,
tiradas das cinco ilustrações dos anos 70 e 80 que o dono mandou em 24/12/2026 (são de outros artistas e ficam fora do Git: aqui só entram números).
Ela mede cor e luz. NÃO sabe separar desenho de realismo: a pintura realista recusada passa perto. Isso só o olho vê.

  python3 -I regua_pintura.py medir pintura.png [zonas.json]   confere e diz o que saiu da faixa
  python3 -I regua_pintura.py paleta pintura.png zonas.json    cinco tons de cada zona, do escuro ao claro
  python3 -I regua_pintura.py prova                            as artes que NÃO têm esse estilo precisam reprovar

zonas.json: {"nome": {"tipo": "pele|cabelo|barba|aco|dourado|pano|figura|fundo", "caixa": [x0, y0, x1, y1]}}, em fração de 0 a 1.
A caixa fica só dentro do material. A régua aponta onde olhar; quem aprova é o olho, com a lista do agente pintor-da-entrada."""
import json,sys,os
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));FAIXAS=os.path.join(AQUI,'../../../docs/regua-pintura.json');ALT=435
def lab(im):
    a=np.asarray(im,float)/255;a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92);x=a@np.array([[.4124564,.2126729,.0193339],[.3575761,.7151522,.119192],[.1804375,.072175,.9503041]])/np.array([.95047,1,1.08883])
    f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def abre(p):
    im=Image.open(p).convert('RGB');return im.resize((round(im.width*ALT/im.height),ALT),Image.LANCZOS if im.height>ALT else Image.BICUBIC)
def tons(L,n=5):
    """n tons por claridade: cada um é a média de uma faixa igual de L, com o quanto ela ocupa"""
    p=L.reshape(-1,3);lo,hi=np.percentile(p[:,0],[2,98]);e=np.linspace(lo,hi,n+1);e[0]=-1;e[-1]=101;o=[]
    for a,b in zip(e,e[1:]):
        q=p[(p[:,0]>=a)&(p[:,0]<b)]
        if len(q):m=np.median(q,0);o.append((*m,len(q)/len(p)))
    return o
matiz=lambda t:float(np.degrees(np.arctan2(t[2],t[1]))%360);croma=lambda t:float(np.hypot(t[1],t[2]))
def fino(l):
    """energia do detalhe miúdo (menor que 3 px na altura de 435)"""
    k=np.array([1,4,6,4,1])/16;b=l
    for e in(0,1):b=np.apply_along_axis(lambda v:np.convolve(np.pad(v,2,'edge'),k,'valid'),e,b)
    return np.abs(l-b)
def geral(L):
    l=L[...,0];C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]))%360;q=C>8
    return dict(escuro=100*(l<20).mean(),claro=100*(l>70).mean(),meio=float(np.median(l)),cor_forte=float(np.percentile(C,90)),quente=100*(q&((h<100)|(h>330))).mean(),frio=100*(q&(h>=100)&(h<=330)).mean(),azul_puro=100*((C>45)&(h>240)&(h<330)).mean(),amarelo=100*((C>30)&(h>62)&(h<108)&(l>50)).mean())
def zona(L,tipo):
    t=tons(L);d=dict(salto=t[-1][0]-t[0][0])
    if tipo in('pele','cabelo','barba','dourado'):
        cla=[x for x in t if x[3]>.03];d['giro']=((matiz(cla[-1])-matiz(cla[0])+180)%360)-180;d['cor_no_meio']=max(croma(x) for x in t if 28<x[0]<72) if any(28<x[0]<72 for x in t) else 0.
    if tipo in('barba','pano'):d['branco_frio']=100*float(((L[...,0]>75)&(np.hypot(L[...,1],L[...,2])<8)).mean())
    if tipo=='aco':C=np.hypot(L[...,1],L[...,2]);d['reflexo']=100*float((C>12).mean());d['escuro']=100*float((L[...,0]<20).mean())
    if tipo=='fundo':d['escuro']=100*float((L[...,0]<20).mean())
    return d
def mede(p,Z):
    im=abre(p);L=lab(im);H,W=L.shape[:2];o={'geral':geral(L)};fi=fino(L[...,0]);f={'figura':[],'fundo':[]}
    for n,z in (Z or {}).items():
        x0,y0,x1,y1=z['caixa'];c=(slice(int(y0*H),max(int(y0*H)+4,int(y1*H))),slice(int(x0*W),max(int(x0*W)+4,int(x1*W))))
        if z['tipo'] in f:f[z['tipo']].append(fi[c].mean())
        if z['tipo']!='figura':o[n]=(z['tipo'],zona(L[c],z['tipo']))
    if f['figura'] and f['fundo']:o['geral']['fundo_calmo']=float(np.mean(f['fundo'])/np.mean(f['figura']))
    return o
def confere(o,F,mostra=True):
    fora=0
    for n,v in o.items():
        tipo,d=('geral',v) if n=='geral' else v
        for k,x in d.items():
            if k not in F.get(tipo,{}):continue
            a,b=F[tipo][k]['faixa'];ok=a<=x<=b;fora+=not ok
            if mostra:print(f"{'ok  ' if ok else 'FORA'} {n:22s} {k:12s} {x:7.2f}  ({a:g} a {b:g})  {'' if ok else F[tipo][k]['falta'] if x<a else F[tipo][k]['sobra']}")
    return fora
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['medir']:
        o=mede(a[1],json.load(open(a[2])) if len(a)>2 else {});n=confere(o,json.load(open(FAIXAS)));print('fora da faixa:',n)
    elif a[:1]==['paleta']:
        L=lab(abre(a[1]));H,W=L.shape[:2];im=np.asarray(abre(a[1]))
        for n,z in json.load(open(a[2])).items():
            x0,y0,x1,y1=z['caixa'];c=L[int(y0*H):int(y1*H)+1,int(x0*W):int(x1*W)+1];r=im[int(y0*H):int(y1*H)+1,int(x0*W):int(x1*W)+1].reshape(-1,3);l=c.reshape(-1,3)[:,0]
            print(f'{n:22s}',' '.join('#%02x%02x%02x (%d%%)'%(*np.median(r[np.abs(l-t[0])<=4],0).astype(int),round(100*t[3])) for t in tons(c)))
    elif a[:1]==['prova']:
        F=json.load(open(FAIXAS));mau=0
        for f in('arte/entrada/caverna.webp','arte/entrada/santuario.webp'):
            n=confere(mede(os.path.join(AQUI,'..',f),{}),F,False);print(f,'reprovada' if n>=2 else 'PASSOU, a régua quebrou',n);mau+=n<2
        sys.exit(mau)
    else:print(__doc__)
