#!/usr/bin/env python3
"""Régua do encaixe: confere, prédio por prédio, se porta, janela, viga e base da cidade estão alinhadas. Lê o gerador (arte/lateral/cidade.py), sem abrir o jogo.
  python3 ferramentas/encaixe.py                 mede a cidade de agora; sai com 1 se alguma casa reprovar
  python3 ferramentas/encaixe.py <commit>        mede a cidade daquele commit
  python3 ferramentas/encaixe.py prova           confere a própria régua: a cidade que o dono recusou em 24/12/2026 (3839f3b) tem de reprovar
  python3 ferramentas/encaixe.py tudo <pasta>    grava também cada prédio, para olhar
Uma casa passa quando: `tiras` 0 (nenhum pedaço vertical da parede sobe ou desce sozinho: é o que parte a porta ao meio) · `piso` 0 (a base é reta e fica na mesma linha das
vizinhas) · nenhuma janela, folha ou viga por cima do batente · viga que cai em porta ou janela cai no meio dela · janelas do mesmo andar no mesmo peitoril · a porta do
lugar em que se entra (lateral.js → lugares) bate com a porta desenhada. A medida não aprova: quem julga é o revisor, olhando cada prédio dentro do jogo."""
import sys,os,re,subprocess,tempfile,importlib.util,warnings
from collections import Counter
warnings.filterwarnings('ignore')
import numpy as np
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');LAT=os.path.join(RAIZ,'arte','lateral');RECUSADO='3839f3b'
def carrega(commit=None):
    sys.path.insert(0,LAT);os.chdir(LAT);f=os.path.join(LAT,'cidade.py')
    if commit:f=os.path.join(tempfile.mkdtemp(),'cidade_antiga.py');open(f,'wb').write(subprocess.check_output(['git','show',commit+':src/web/arte/lateral/cidade.py'],cwd=RAIZ))
    s=importlib.util.spec_from_file_location('cidade_medida',f);C=importlib.util.module_from_spec(s);s.loader.exec_module(C);return C
def anota(C):
    """anota o que cada Casa desenha: porta (meio, largura, soleira), janela (meio, meia largura com peitoril e folhas, peitoril), viga em pé"""
    R=[];K=C.Casa;ini,po,ja,vi,pr=K.__init__,K.porta,K.janela,K.v,K.pronta;cc=C.Cidade.casa
    def i_(s,w,seed,*a,**k):ini(s,w,seed,*a,**k);s.nota=dict(porta=[],janela=[],viga=[],nome=sys._getframe(1).f_code.co_name,w=w,muro=[])
    def p_(s,x,w=24,h=45,k=0,y=0,**q):s.nota['porta'].append((x,w,y));return po(s,x,w,h,k,y,**q)
    def j_(s,x,y,w=15,h=19,k=0,**q):s.nota['janela'].append((x,w/2+4 if q.get('folhas') is None else w/2+2+max(5,w*.42),y,h));return ja(s,x,y,w,h,k,**q)
    def v_(s,x0,y0,x1,y1,e=2.6,k=0):
        if x0==x1:s.nota['viga'].append((x0,min(y0,y1),max(y0,y1)))
        return vi(s,x0,y0,x1,y1,e,k)
    def f_(s,verde=.0):
        cru=s.o.copy();r=pr(s,verde);a=r[0];n=s.nota;H,W=cru.shape[:2];y0=s.y0
        # quanto cada coluna da peça pronta andou para cima ou para baixo em relação ao desenho
        D=[]
        for x in range(int(s.X(1)),int(s.X(s.w-1))):
            c=cru[y0-40:y0+1,x,:3].astype(int);b=[np.abs(a[y0-40+d+1:y0+1+d+1,x+1,:3].astype(int)-c).max(1) for d in(-1,0,1)];D.append(int(np.argmin([(q>24).mean()+abs(d)*.01 for d,q in zip((-1,0,1),b)]))-1)
        D=[sorted(D[max(0,i-3):i+4])[len(D[max(0,i-3):i+4])//2] for i in range(len(D))]      # tira de verdade tem 7 px ou mais; coluna solta é hera ou flor
        n['tiras']=sum(p!=q for p,q in zip(D,D[1:]));pe=[int(np.where(a[:,x,3]>0)[0].max()) for x in range(int(s.X(3))+1,int(s.X(s.w-3))+1) if (a[y0-6:,x,3]>0).any() and all(abs(x-1-s.X(p))>w/2+10 for p,w,_ in n['porta'])]      # o degrau da porta fica de fora
        m=Counter(pe).most_common(1)[0][0] if pe else 0
        n['base']=sum(abs(p-m)>0 for p in pe if abs(p-m)<4)
        return r
    def c_(s,q,x,dy=9,*a,**k):r=cc(s,q,x,dy,*a,**k);q.nota.update(x=x,dy=dy,rua=s);R.append(q.nota);return r
    K.__init__,K.porta,K.janela,K.v,K.pronta,C.Cidade.casa=i_,p_,j_,v_,f_,c_;return R
def julga(R,lugares):
    out=[];ruas=[];NOME={'cidade1':'casa azul','cidade2':'casa do mercado'}
    for n in R:
        if not any(n['rua'] is r for r in ruas):ruas.append(n['rua'])
        n['f']=next(i for i,r in enumerate(ruas) if r is n['rua'])
    for n in R:
        fachada=[m['dy'] for m in R if m['f']==n['f'] and m['porta']];av=[]
        if not n['porta']:continue      # barraca, arco e portão não têm porta
        if n['tiras']:av.append('%d tiras fora do lugar'%n['tiras'])
        p=Counter(fachada).most_common(1)[0][0]
        if n['dy']!=p:av.append('base %d px %s que as vizinhas'%(abs(n['dy']-p),'mais alta' if n['dy']<p else 'mais baixa'))
        if n['base']>2:av.append('base torta em %d colunas'%n['base'])
        for x,w,y in n['porta']:
            l=w/2+6
            for a,h,_,alt in n['janela']:
                if _>-45 and abs(a-x)<l+h:av.append('janela por cima do batente, %.0f px'%(l+h-abs(a-x)))
            for v,y0,y1 in n['viga']:
                if y1>-45 and 1.5<abs(v-x)<l-2:av.append('viga %.0f px fora do meio da porta'%abs(v-x))
        for a,h,y,alt in n['janela']:
            for v,y0,y1 in n['viga']:
                if y1>y-alt and y0<y and 1.5<abs(v-a)<h:av.append('viga %.0f px fora do meio da janela'%abs(v-a))
        for andar in (lambda y:y>-45,lambda y:y<=-45):
            ys={y for _,_,y,_ in n['janela'] if andar(y)}
            if len(ys)>1:av.append('peitoris em alturas diferentes')
        for nome,px,f in lugares:
            d=[n['x']-n['w']/2+x-px for x,_,_ in n['porta']]
            if f==n['f'] and abs(n['x']-px)<40 and min(map(abs,d))>4:av.append('entrada de "%s" a %.0f px da porta'%(nome,min(map(abs,d))))
        out.append((NOME.get(n['nome'],n['nome']).replace('_',' '),n['x'],n['f']+1,av))
    return out
if __name__=='__main__':
    a=sys.argv[1:];prova=a[:1]==['prova'];C=carrega(RECUSADO if prova else a[0] if a and a[0]!='tudo' else None);R=anota(C);pasta=a[1] if a[:1]==['tudo'] else None
    if pasta:
        pasta=os.path.abspath(pasta) if os.path.isabs(pasta) else pasta;os.makedirs(pasta,exist_ok=True);from PIL import Image;f=C.Casa.pronta
        def g(s,v=.0):r=f(s,v);Image.fromarray(r[0]).save('%s/%s-%d.png'%(pasta,s.nota['nome'],s.seed));return r
        C.Casa.pronta=g
    C.cidade1();C.cidade2()
    L=[(m[1],int(m[2]),int(m[3])) for m in re.finditer(r"\{id:'[a-z_]+',nome:'([^']+)',px:(\d+),f:(\d)",open(os.path.join(RAIZ,'lateral.js'),encoding='utf8').read())]
    J=julga(R,L);ruim=[j for j in J if j[3]]
    for n,x,f,av in J:print('%-22s trecho %d, x %-5d %s'%(n,f,x,'alinhada' if not av else 'FORA: '+' · '.join(av)))
    print(len(J)-len(ruim),'de',len(J),'casas alinhadas')
    if prova:print('a régua reprova a cidade recusada' if len(ruim)==len(J) else 'A RÉGUA DEIXOU PASSAR casas da cidade recusada');sys.exit(len(ruim)!=len(J))
    sys.exit(bool(ruim))
