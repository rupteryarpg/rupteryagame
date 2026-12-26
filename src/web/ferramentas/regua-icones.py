#!/usr/bin/env python3
# Régua dos ícones de habilidade: mede cada ícone de icones-art.js e compara com as folhas que o dono mandou em 23/12/2026.
#   python3 ferramentas/regua-icones.py                       mede os nossos (`!` = fora da faixa em que ficam 9 de cada 10 das referências)
#   python3 ferramentas/regua-icones.py --guarda <imagens>    refaz docs/regua-icones.json (só números; as folhas não entram no Git)
#  vivo     saturação média do fundo (0 a 100) · luz      brilho médio do ícone (0 a 255)
#  salto    diferença de brilho entre o fio claro do contorno e o fundo dele: é o que faz o desenho pular do fundo
#  fio      % do ícone tomada pelo fio claro em volta do desenho
#  detalhe  mudança média de brilho entre pixels vizinhos: baixo é chapado, alto é ruído
#  cores    cores diferentes depois de arredondar para 32 níveis · centro   brilho do miolo menos o da borda (o olho vai para o meio)
#  igual    (só nos nossos) semelhança com o ícone mais parecido da mesma classe, em 16×16, de 0 a 100: alto demais confunde na barra
import sys,os,re,json,io,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..');ARQ=os.path.join(WEB,'..','..','docs','regua-icones.json')
def mede(im):
 a=np.asarray(im.convert('RGB').resize((32,32),Image.BOX if im.width>=64 else Image.LANCZOS if im.width!=32 else Image.NEAREST)).astype(float);L=a@[.299,.587,.114];mx,mn=a.max(2),a.min(2);S=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0)*100
 b=np.zeros((32,32),bool);b[:3]=b[-3:]=True;b[:,:3]=b[:,-3:]=True;fundo=b&(L<215);claro=(L>205)&(S<38)
 p=np.pad(L,1,'edge');viz=np.stack([p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]]);fio=claro&(viz.min(0)<L-90)
 d=(np.abs(np.diff(L,axis=0)).mean()+np.abs(np.diff(L,axis=1)).mean())/2;q=(a//8).astype(int);c=len(np.unique(q[...,0]*1024+q[...,1]*32+q[...,2]))
 return {'vivo':S[fundo].mean(),'luz':L.mean(),'salto':L[fio].mean()-L[fundo].mean() if fio.sum()>6 else 0,'fio':100*fio.mean(),'detalhe':d,'cores':c,'centro':L[10:22,10:22].mean()-L[b].mean()}
def degrada(im):
 # As folhas chegaram ampliadas e comprimidas; o nosso passa pelo mesmo caminho para a comparação ser justa.
 b=io.BytesIO();im.convert('RGB').resize((68,68),Image.BICUBIC).save(b,'JPEG',quality=82);return Image.open(b)
def recorta(arq):
 # Folha 8×6 sobre fundo escuro: as calhas são as linhas e colunas sem cor.
 a=np.asarray(Image.open(arq).convert('RGB')).astype(int);s=a.max(2)
 def faixas(v,n):
  m=v>v.min()+(v.max()-v.min())*.35;o=[];i=0
  while i<len(m):
   if m[i]:
    j=i
    while j<len(m) and m[j]: j+=1
    if j-i>20: o.append((i,j))
    i=j
   else: i+=1
  return o
 xs,ys=faixas(s.mean(0),8),faixas(s.mean(1),6);im=Image.open(arq).convert('RGB');return [im.crop((x0+1,y0+1,x1-1,y1-1)) for y0,y1 in ys for x0,x1 in xs]
if '--guarda' in sys.argv:
 L=[mede(c) for f in sys.argv[2:] for c in recorta(f)];o={'fonte':'%d ícones das folhas que o dono mandou; menor, meio e maior de 9 em cada 10'%len(L)}
 for k in L[0]: v=sorted(q[k] for q in L);o[k]=[round(v[int(p*(len(v)-1))],1) for p in(.05,.5,.95)]
 json.dump(o,open(ARQ,'w'),ensure_ascii=False,indent=1);print(json.dumps(o,ensure_ascii=False));sys.exit()
R=json.load(open(ARQ));t=open(os.path.join(WEB,'icones-art.js'),encoding='utf8').read();m=json.loads(re.search(r'const ICONES=(\{.*\});',t,re.S).group(1));S=Image.open(io.BytesIO(base64.b64decode(m['src'].split(',')[1]))).convert('RGBA');n=m['n'];peq={}
def pega(k): x,y=m['pos'][k];return S.crop((x,y,x+n,y+n))
print('faixa  '+' · '.join('%s %s a %s'%(k,v[0],v[2]) for k,v in R.items() if k!='fonte'));fora=0;tot=0
m['teclas']['males']={n:n for n in m['pos'] if n.startswith('x-')} # efeitos negativos no herói (males.js)
for cl,t in m['teclas'].items():
 V={k:np.asarray(pega(k).convert('RGB').resize((16,16),Image.BOX)).astype(float) for k in t.values()}
 for tec,k in t.items():
  q=mede(degrada(pega(k)));ig=max([100-np.abs(V[k]-V[o]).mean()/1.6 for o in V if o!=k] or [0]);tot+=1;txt=[];ruim=0
  for c,v in q.items(): x=v<R[c][0]*.97-.5 or v>R[c][2]*1.03+.5;ruim+=x;txt.append('%s %.0f%s'%(c,v,'!' if x else ''))
  x=ig>72;ruim+=x;txt.append('igual %.0f%s'%(ig,'!' if x else ''));fora+=ruim>0;print('%-7s %-5s %-10s'%(cl,tec,k),' · '.join(txt))
print(tot,'ícones,',fora,'com algo fora da faixa')
