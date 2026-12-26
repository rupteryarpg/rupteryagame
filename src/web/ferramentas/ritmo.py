#!/usr/bin/env python3
"""Régua do movimento: mede como os heróis respiram e andam no jogo e compara os moradores da cidade com eles, no ritmo em que a tela mostra.
  python3 -I ferramentas/ritmo.py                  mede os moradores (sprites-moradores.js) e a gente das quests (sprites-gente.js) contra docs/regua-ritmo.json; sai com 1 se alguém reprovar
  python3 -I ferramentas/ritmo.py <sprites> <lateral>   idem, com outros arquivos
  python3 -I ferramentas/ritmo.py prova            confere a própria régua: dos 28 movimentos que o dono recusou em 24/12/2026, ao menos 22 têm de reprovar
  python3 -I ferramentas/ritmo.py refaz <pasta>    refaz a faixa: <herói>-idle.png, <herói>-walk.png e meta.json tirados do jogo (RAW e imgs, em game.js)
Parado: `folego_s` (segundos por respiração), `desce` (px que o corpo baixa), `lado` (px que ele anda de lado), `treme` (vezes que muda de rumo por respiração) e
`por_s` (quadros por segundo) e `ferve` (% do tronco que troca de cor entre dois quadros, já descontado o que ele se mexeu). Andando: `por_s`, `abre` (distância maior entre os pés, % da altura), `desce`, `lado`, `treme` e `escorrega` (px que o pé de apoio desliza por quadro).
A medida não aprova: quem julga é o revisor, vendo o filme ao lado de um herói."""
import sys,os,re,json,io,base64
import numpy as np
from PIL import Image
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');DOCS=os.path.join(RAIZ,'..','..','docs');REGUA=os.path.join(DOCS,'regua-ritmo.json');RECUSADO=os.path.join(DOCS,'referencias','reprovados','movimento')
W,H,CX,CY=96,80,48,74
FPS=dict(arch=(10,14),clerig=(7,13))      # quadros por segundo parado e andando que o jogo dá a cada herói; os outros, 7 e 11 (game.js → render, `fps` das folhas)
def palco(q,bx,pe):
    S=Image.new('RGBA',(W*3,H*3));S.paste(q,(W+round(CX-bx),H+round(CY-pe)));a=np.asarray(S.crop((W,H,W*2,H*2))).astype(np.int32)
    return np.where(a[...,3]>127,a[...,0]*65536+a[...,1]*256+a[...,2],-1)
def desloc(a,b,Y,X,s=5):
    p=a[Y[0]:Y[1],X[0]:X[1]];m=p>=0;B=np.pad(b,s,constant_values=-1);r=None
    if m.sum()<20:return 0,0,0
    for dy in range(-s,s+1):
        for dx in range(-s,s+1):
            e=float((B[Y[0]+s+dy:Y[1]+s+dy,X[0]+s+dx:X[1]+s+dx]!=p)[m].mean());k=e+.004*(abs(dx)+abs(dy))
            if r is None or k<r[0]:r=(k,dx,dy,e)
    return r[1:]
def trilha(C,de=.38,ate=.62):
    """quanto o tronco desce e anda de lado em cada quadro, contra o primeiro"""
    ys=np.where((C[0]>=0)[:,CX-7:CX+7].any(1))[0];y0=ys.min();alt=CY-y0;Y=(round(y0+de*alt),round(y0+ate*alt));R=[desloc(C[0],c,Y,(CX-8,CX+7)) for c in C];return [r[0] for r in R],[r[1] for r in R],alt
def rumos(v):
    d=[b-a for a,b in zip(v,v[1:]+v[:1])];d=[1 if x>0 else -1 for x in d if x];return sum(a!=b for a,b in zip(d,d[1:]+d[:1]))
def pes(c):
    """centro de cada pé no chão ou perto dele, pelas 3 linhas de baixo"""
    m=(c[CY-3:CY+1,CX-20:CX+20]>=0).any(0);g=[];i=0
    while i<len(m):
        if m[i]:
            j=i
            while j<len(m) and m[j]:j+=1
            g.append(((i+j-1)/2-20,j-i));i=j
        else:i+=1
    return g
def parado(C,fps,cabeca=False):
    x,y,alt=trilha(C,.04,.3) if cabeca else trilha(C);base=min(y);v=[k-base for k in y];n=len(v);amp=max(v)
    # uma respiração: menor período em que a trilha se repete
    fe=[]
    ys=np.where((C[0]>=0)[:,CX-7:CX+7].any(1))[0];y0=ys.min();Y=(round(y0+.3*(CY-y0)),round(y0+.62*(CY-y0)))
    for a,b in zip(C,C[1:]+C[:1]):fe.append(desloc(a,b,Y,(CX-12,CX+12),3)[2])
    per=next((p for p in range(4,n+1) if n%p==0 and all(v[i]==v[(i+p)%n] for i in range(n))),n)
    return dict(folego_s=round(per/fps,2),desce=amp,lado=max(x)-min(x),treme=rumos(v[:per]),por_s=round(fps,1),ferve=round(100*float(np.mean(fe)),1))
def andando(C,fps,passo=None,escala=1.3):
    x,y,alt=trilha(C);ab=0
    for c in C:
        g=[p for p in pes(c) if p[1]>=2]
        if g:ab=max(ab,max(p[0]+p[1]/2 for p in g)-min(p[0]-p[1]/2 for p in g))
    r=dict(por_s=round(fps,1),abre=round(100*ab/alt),desce=max(y)-min(y),lado=max(x)-min(x),treme=rumos(y))
    return r
def quest(lateral):
    """gente das quests não passeia pela cidade: a corrida de quem foi libertado está em quests.js"""
    f=os.path.join(os.path.dirname(lateral),'quests.js');m=re.search(r'andou:u\*([\d.]+),ciclo:([\d.]+)',open(f,encoding='utf8').read()) if os.path.exists(f) else None;return 'v:%s,ciclo:%s'%m.groups() if m else ''
def moradores(sprites,lateral):
    s=open(sprites,encoding='utf8').read();K=json.loads(s[s.index('{'):s.rindex('}')+1]);t=open(lateral,encoding='utf8').read();R={}
    P=float((re.search(r'PARADO=(\d+)',t) or [0,8])[1]);A=float((re.search(r'ANDA=(\d+)',t) or [0,0])[1]);CI=float((re.search(r'CICLO=([\d.]+)',t) or [0,0])[1])
    for n,g in K['gente'].items():
        if n=='gaiola':continue      # cristal, não é gente
        m=(re.search(r"\{id:'%s'[^{}]*\}"%n,t) or [quest(lateral)])[0];pega=lambda k:(lambda q:float(q[1]) if q else None)(re.search(r'\b%s:([\d.]+)'%k,m))
        for k,a in g.items():
            im=Image.open(io.BytesIO(base64.b64decode(a['src'].split(',')[1]))).convert('RGBA');C=[palco(im.crop((i*a['w'],0,(i+1)*a['w'],a['h'])),-a['dx'],-a['dy']) for i in a['q']]
            if k!='anda':R[n+(' parado' if k=='parado' else ' fazendo')]=parado(C,P,n in('feirante','escultor','barqueiro'))      # o braço passa na frente do tronco: mede a cabeça
            else:
                ci=pega('ciclo') or CI;v=pega('v') or ci*(pega('ritmo') or A)/8;R[n+' andando']=andando(C,v/ci*8)
    return R
def julga(F,R,BICHO=('tri','gato','sapo','golem')):
    ruim={}
    for n,m in R.items():
        q,modo=n.split();f=F['parado' if modo=='fazendo' else modo];av=[]
        for k,v in m.items():
            if q in BICHO and k in('abre','desce','ferve') or q in('varredor','lagarto','cogumelo','mercador','robo','tratadora','crianca') and k=='abre':continue      # quatro patas, corpo de pedra; vassoura, rabo, galho, cajado, poste e laço perto do chão contam como pé, e a criança é baixa: a perna deles quem mede é corpo.py
            a,b=f[k]
            if k=='ferve':a=0      # parado demais não é tremor: quem diz se falta vida é o olho
            if q in('tri','varredor') and k=='por_s' and modo=='andando':a=9      # o passo dos pets e o do velho
            if not a<=v<=b:av.append('%s %g (heróis %g a %g)'%(k,v,a,b))
        if av:ruim[n]=av
    return ruim
def mostra(ruim,R):
    for n,m in R.items():print('%-20s %s%s'%(n,' '.join('%s %g'%i for i in m.items()),'   FORA: '+' · '.join(ruim[n]) if n in ruim else ''))
    print(len(R)-len(ruim),'de',len(R),'no ritmo dos heróis')
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['refaz']:
        M=json.load(open(a[1]+'/meta.json'))['m'];J={}
        for h in ('glad','viking','monk','arch','clerig','pyro'):      # os heróis no pixel de hoje
            for st,modo in (('idle','parado'),('walk','andando')):
                m=M[h+'-'+st];im=Image.open('%s/%s-%s.png'%(a[1],h,st)).convert('RGBA');C=[palco(im.crop((i*m['w'],0,(i+1)*m['w'],m['h'])),m['w']/2+dict(viking=-1,arch=-4).get(h,0),m['foot']) for i in range(m['n'])]
                J[h+' '+modo]=parado(C,FPS.get(h,(7,11))[0]) if st=='idle' else andando(C,FPS.get(h,(7,11))[1])
        F={modo:{k:[min(v[k] for n,v in J.items() if n.endswith(modo)),max(v[k] for n,v in J.items() if n.endswith(modo))] for k in next(v for n,v in J.items() if n.endswith(modo))} for modo in('parado','andando')}
        json.dump(dict(herois=J,faixas=F),open(REGUA,'w',encoding='utf8'),ensure_ascii=False,indent=1)
        for n,v in J.items():print(n,v)
        print(F);sys.exit()
    F=json.load(open(REGUA,encoding='utf8'))['faixas']
    if a[:1]==['prova']:
        R=moradores(RECUSADO+'/sprites-gente.js',RECUSADO+'/lateral-gente.js');ruim=julga(F,R);ok=[n for n in R if n not in ruim];print('a régua reprova %d dos %d movimentos recusados; no número passam: %s'%(len(ruim),len(R),', '.join(ok)));sys.exit(len(ruim)<22)
    if a:R=moradores(*a);ruim=julga(F,R)
    else:
        L=RAIZ+'/lateral-gente.js';R=moradores(RAIZ+'/sprites-gente.js',L);ruim=julga(F,R);R2=moradores(RAIZ+'/sprites-moradores.js',L)
        for m in R2.values():m.pop('abre',None)      # morador passeia: o passo dele é de 14 px, mais curto que a corrida do herói
        ruim.update(julga(F,R2));R.update(R2)
    mostra(ruim,R);sys.exit(bool(ruim))
