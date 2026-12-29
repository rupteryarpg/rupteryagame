"""Rei Gosma, Campeão Esquecido e Leviatã Pálido com a arte nova do dono (pacote Rupterya-Tres-Chefes, 29/12/2026), no lugar da que
arte/chefes-do-dono.py trouxe em 25/12. O pacote fica fora do Git (guardado em rupterya/tres-chefes-novos/ na pasta do projeto).
Uso: python3 -I tres-chefes.py <pasta do pacote> [--grava]     sem --grava só mede
O desenho é o dele, no pixel nativo, quadro por quadro. Aqui só:
 - a cor: cada chefe vinha com 20 a 60 mil cores por folha e as três somavam 4,3 MB; ficam 128 cores tiradas dele mesmo, uma paleta só para todas
   as folhas do chefe, para nada piscar (diferença média de 3 em 255);
 - o nome da batida da Enchente: `flood` no pacote, `attack4` no jogo, que só toca como golpe o que começa por attack (RPBestiary.state);
 - `ciclo`: a perna acompanha o chão que o corpo cobre, para o pé não escorregar: a passada nova é maior que a antiga;
 - `afunda`: na queda, o Leviatã desce na água como na prévia dele: de que segundo, em quantos e quantos px.
Os outros chefes de sprites-quests.js não mudam."""
import sys,os,io,json,base64
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));D=os.path.join(AQUI,'..','sprites-quests.js');CORES=128
IDS=('q_gosma','q_campeao','q_leviata');AFUNDA={'q_leviata':[1.26,.69,47]}
# px de chão por volta completa do andar, medidos no pé de apoio (Campeão) e na prévia dele (Gosma e Leviatã); e quadros por segundo na velocidade de cada um no jogo
CICLO={'q_gosma':(74,15),'q_campeao':(90,16),'q_leviata':(77,19)}
def paleta(T,n,it=10):
    """as n cores que melhor contam o chefe inteiro: corta a caixa mais larga ao meio, depois k-médias"""
    u,inv,q=np.unique(T//2,axis=0,return_inverse=True,return_counts=True);u=u.astype(np.float32)*2+.5;G=[np.arange(len(u))]
    while len(G)<n:
        k=max(range(len(G)),key=lambda i:0 if len(G[i])<2 else float(np.ptp(u[G[i]],0).max())*np.sqrt(q[G[i]].sum()));g=G.pop(k);e=int(np.ptp(u[g],0).argmax())
        o=g[np.argsort(u[g,e],kind='stable')];c=np.cumsum(q[o]);m=min(max(int(np.searchsorted(c,c[-1]/2)),1),len(o)-1);G+=[o[:m],o[m:]]
    C=np.stack([np.average(u[g],0,q[g]) for g in G]);perto=lambda:((u*u).sum(1)[:,None]-2*u@C.T+(C*C).sum(1)).argmin(1)
    for _ in range(it):
        L=perto();s=np.stack([np.bincount(L,q*u[:,i],n) for i in range(3)],1);p=np.bincount(L,q,n);C=np.where(p[:,None]>0,s/np.maximum(p,1)[:,None],C).astype(np.float32)
    return np.round(C)[perto()[inv.ravel()]].astype(np.uint8)
def abre(a):return np.asarray(Image.open(io.BytesIO(base64.b64decode(a['src'].split(',')[1]))).convert('RGBA'))
def grava(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=100,method=6,exact=False);r=b.getvalue()
    assert (np.asarray(Image.open(io.BytesIO(r)).convert('RGBA'))[np.asarray(im)[...,3]>0]==np.asarray(im)[np.asarray(im)[...,3]>0]).all()
    return 'data:image/webp;base64,'+base64.b64encode(r).decode()
def um(t):
    id,K=t;F={k:abre(a) for k,a in K['anims'].items()}
    for k,f in F.items():
        a=K['anims'][k];assert set(np.unique(f[...,3]))<={0,255} and f.shape[1]==a['w']*a['cols'] and f.shape[0]==a['h']*-(-a['n']//a['cols']),(id,k)
    vis={k:f[...,3]>0 for k,f in F.items()};T=np.concatenate([f[vis[k]][:,:3] for k,f in F.items()]);Q=paleta(T,CORES);erro=np.abs(T.astype(int)-Q).mean();i=0;AN={}
    nomes={'idle':'idle','walk':'walk','attack':'attack','attack2':'attack2','attack3':'attack3','flood':'attack4','hurt':'hurt','death':'death'}
    folhas={}
    for k,f in F.items():
        g=np.zeros_like(f);n=int(vis[k].sum());g[vis[k],:3]=Q[i:i+n];g[vis[k],3]=255;i+=n;folhas[k]=g
    for k,v in nomes.items():
        if k in F:AN[v]={**{c:x for c,x in K['anims'][k].items() if c!='src'},'src':grava(Image.fromarray(folhas[k]))}
    # O retrato (wiki, Caderno, aviso da ruptura) lê o primeiro quadro do parado, que fica numa tira só.
    assert AN['idle']['cols']==AN['idle']['n'];del AN['idle']['cols']
    r={**K,'fps':dict(K['fps']),'anims':AN,'pontos':{nomes[k]:v for k,v in K['pontos'].items()}}
    r['ciclo'],r['fps']['walk']=CICLO[id]
    if id in AFUNDA:r['afunda']=AFUNDA[id]
    return id,r,f'{id}: erro médio {erro:.1f} · '+' '.join(f"{k} {len(a['src'])*3//4096}" for k,a in AN.items())+f" · {sum(len(a['src']) for a in AN.values())*3//4096} KB"
if __name__=='__main__':
    N=json.load(open(os.path.join(sys.argv[1],'motor','chefes.json'),encoding='utf8'));assert sorted(N)==sorted(IDS)
    t=open(D,encoding='utf8').read();i=t.index('const questsKit=')+16;K=json.loads(t[i:].strip().rstrip(';'));antes={k:json.dumps(v) for k,v in K.items()}
    with ProcessPoolExecutor(3) as p:
        for id,r,l in p.map(um,[(id,N[id]) for id in IDS]):
            v=K[id];assert all(r[c]==v[c] for c in('width','scale','mirror','four','lift','morre','sozinho','ritmo')),id;K[id]=r;print(l)
    assert all(json.dumps(v)==antes[k] for k,v in K.items() if k not in IDS)
    if '--grava' in sys.argv:
        cab='''// Chefes das quests. O Olho é gerado por arte/olho.py; Gosma, Campeão e Leviatã por arte/tres-chefes.py; os outros quatro por arte/chefes-do-dono.py, tudo arte do dono. Não editar à mão.
// seq: ordem dos quadros · de: usa a folha de outra animação · cols: quadros por linha · sobe: px acima do chão em cada quadro · ciclo: px de chão por volta do andar · pontos: da mão, boca ou arma, dois números por quadro: px à frente e px acima do pé · afunda: na queda, [de que segundo, em quantos, quantos px] desce.
'''
        open(D,'w',encoding='utf8').write(cab+'const questsKit='+json.dumps(K,separators=(',',':'),ensure_ascii=False)+';\n');print('gravado',os.path.getsize(D)//1024,'KB')
