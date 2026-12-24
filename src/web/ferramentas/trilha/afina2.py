# afina as gravações novas pela própria nota: soma de harmônicos numa grade fina em volta da nota do nome
import json,re,numpy as np
from concurrent.futures import ProcessPoolExecutor
SR=44100;R=json.load(open('indice.json'));NOVOS=['tuba','tuba_s','trompete','trompete_s','trompa_s','trombone_s','violino_p','viola_p','cello_p','baixo_t','doce_b','ocarina','orgao_fp','tranh','tranh_t','balafon','marimba','piano','tubular','tubular_a','glock']
def um(r):
    y=np.load(r['npy']).mean(1);curto=r['dur']<1.7;a=1800 if curto or r['inst'] in('piano','tranh','marimba','violino_p','viola_p','cello_p') else int(.1*len(y));s=y[a:a+(22000 if curto else 60000)]
    if len(s)<3000:return r['npy'],0.,0
    S=np.abs(np.fft.rfft(s*np.hanning(len(s)),262144));hz=SR/262144;H=(1,2,3,4,5,6) if r['inst'] not in('balafon','marimba','glock','tubular','tubular_a') else (1,)
    def en(c):
        f=440*2**((r['midi']+c-69)/12);t=0
        for h in H:
            if f*h<9000:k=f*h/hz;w=max(2,k*.0012);t+=np.sqrt(S[int(k-w):int(k+w)+2].max())
        return t
    g=np.arange(-.6,.601,.02);e=np.array([en(c) for c in g]);c=float(g[e.argmax()]);viz=max(en(-2),en(-1),en(1),en(2));return r['npy'],c,float(e.max()/viz)
if __name__=='__main__':
    L=[r for r in R if r['inst'] in NOVOS]
    with ProcessPoolExecutor(2) as p:M={a:(c,q) for a,c,q in p.map(um,L,chunksize=16)}
    from collections import defaultdict
    D=defaultdict(list)
    for r in L:
        c,q=M[r['npy']];sino=r['inst'] in('tubular','tubular_a','glock');D[r['inst']].append((r['midi'],round(r['cent'],2),round(c,2),round(q,2)))
        if not sino:r['cent']=round(c,3) if q>1.12 and abs(c)<.5 else 0.
        else:r['cent']=0.
        r['q']=round(q,2)
    for k,v in D.items():
        cs=np.array([x[2] for x in v]);print(k,'mediana',round(float(np.median(cs)),2),'|c|>.2:',[x for x in v if abs(x[2])>.2][:8],'fracas:',[x for x in v if x[3]<1.12][:6])
    # acertos à mão: glockenspiel um pouco alto, e do didjeridu só as duas notas longas, que soam perto de dó sustenido
    for r in R:
        if r['inst']=='glock':r['cent']=.18
        if r['inst']=='didge' and re.search(r'Sus(2|8)_',r['f']):r['midi']=37;r['cent']=.05 if 'Sus2' in r['f'] else .43
    R=[r for r in R if r['inst']!='didge' or 'midi' in r]
    json.dump(R,open('indice.json','w'))
