"""Mistura o que ferramentas/som-da-luta.cjs anotou, com os arquivos de verdade, e mede: o volume da luta inteira, de cada canal e o pico.
Uso: python3 ferramentas/som-da-luta.py <anotado.json> <saida.mp3> [de] [até]   (segundos a partir de quando o chefe acorda)"""
import base64,glob,json,os,subprocess,sys
import numpy as np
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SR=32000
d=json.load(open(sys.argv[1]));ini=d['de']+(float(sys.argv[3]) if len(sys.argv)>3 else 0);fim=min(d['t'],d['de']+(float(sys.argv[4]) if len(sys.argv)>4 else 1e9));N=int((fim-ini)*SR)
nos={n['i']:n for n in d['nos']};ids={n['id'] for n in d['nos'] if n.get('id')};som={}
for g in {i.split('/')[0] for i in ids}:
    b=json.load(open(f'{W}/audio-{g}.json'))
    for i in ids:
        if i in b:
            r=subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','2','-ar',str(SR),'-'],input=base64.b64decode(b[i]),capture_output=True).stdout;som[i]=np.frombuffer(r,'f4').reshape(-1,2)
def curva(l,t):
    """O valor de um controle em cada instante de t (segundos, crescente)."""
    v=np.full(len(t),l[0][2],'f8')
    l=sorted(l,key=lambda e:e[1]);atual=l[0][2];ti=l[0][1]
    for k,e in enumerate(l):
        if e[0]=='corta':continue
        a=np.searchsorted(t,e[1])
        if e[0]=='v':v[a:]=e[2]
        elif e[0]=='alvo':
            v0=v[a] if a<len(t) else 0;v[a:]=e[2]+(v0-e[2])*np.exp(-(t[a:]-e[1])/max(1e-3,e[3]))
        else:
            t0=l[k-1][1];a0=np.searchsorted(t,t0);v0=v[min(a0,len(t)-1)] if len(t) else 0;m=t[a0:a];v[a0:a]=v0+(e[2]-v0)*(m-t0)/max(1e-6,e[1]-t0);v[a:]=e[2]
    return v
canal={};quem=[]
for n in d['nos']:
    if n['tipo']!='fonte' or n.get('ini') is None or n['id'] not in som:continue
    s=som[n['id']];a=max(ini,n['ini']);dura=1e9 if n['loop'] else len(s)/SR/max(.2,n['r'][-1][2] if len(n['r'])>1 else 1);b=min(fim,n['ini']+dura,n['fim'] if n.get('fim') else 1e9)
    if b<=a:continue
    t=np.arange(int((a-ini)*SR),int((b-ini)*SR))/SR+ini;rate=curva(n['r'],t);pos=n['off']+(a-n['ini'])*rate[0]+np.concatenate([[0],np.cumsum(rate[:-1])/SR]) if len(t) else np.zeros(0)
    if n['loop']:
        ls,le=n.get('ls') or 0,n.get('le') or len(s)/SR;pos=np.where(pos>le,ls+(pos-ls)%(le-ls),pos)
    k=pos*SR;i0=np.clip(k.astype(int),0,len(s)-2);f=(k-i0)[:,None];y=s[i0]*(1-f)+s[i0+1]*f;y[k>=len(s)-1]=0
    q=nos.get(n['para']);g=np.ones(len(t));pan=np.zeros(len(t));barra=None
    while q is not None:
        if q['tipo']=='gain':
            if nos.get(q['para'],{}).get('tipo')=='gain' and nos.get(nos[q['para']]['para'],{}).get('tipo')=='limite':barra=q['i'];g=g*curva(q['g'],t);break
            g=g*curva(q['g'],t)
        elif q['tipo']=='pan':pan=curva(q['p'],t)
        q=nos.get(q['para'])
    x=(pan+1)*np.pi/4;L=np.cos(x);R=np.sin(x);y=np.stack([y[:,0]*np.where(pan<=0,1,np.cos(pan*np.pi/2))+y[:,1]*np.where(pan<0,-np.sin(pan*np.pi/2),0),y[:,1]*np.where(pan>=0,1,np.cos(pan*np.pi/2))+y[:,0]*np.where(pan>0,np.sin(pan*np.pi/2),0)],1)*g[:,None]*.91
    c=canal.setdefault(n['id'].split('/')[0] if n['id'].split('/')[0] in('suspense','ambientes','lugares') else 'longe' if '/longe-' in n['id'] or '/grito' in n['id'] else 'serra ligada' if '/serra-marcha' in n['id'] or '/serra-berro' in n['id'] else 'golpes e chefe',np.zeros((N,2)));o=int((a-ini)*SR);m=min(len(y),N-o);c[o:o+m]+=y[:m]
    quem.append((round(n['ini']-d['de'],2),n['id'],round(20*np.log10(max(1e-6,np.sqrt((y**2).mean()))),1)))
db=lambda x:20*np.log10(max(1e-6,float(x)));mix=sum(canal.values())
print(os.path.basename(sys.argv[1]),f'{N/SR:.0f} s · mistura {db(np.sqrt((mix**2).mean())):.1f} dB, pico {db(abs(mix).max()):.1f}')
J=SR//2
for k,c in canal.items():
    r=np.sqrt((c[:N//J*J].reshape(-1,J*2)**2).mean(1));l=r>1e-4;print(f'  {k}: ligado {100*l.mean():.0f}% do tempo · {db(np.sqrt((r[l]**2).mean())) if l.any() else -99:.1f} dB quando toca · meio segundo mais alto {db(r.max()):.1f}')
f=np.tanh(np.clip(mix,-4,4)*1.0) if abs(mix).max()>1 else mix
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-b:a','128k',sys.argv[2]],stdin=subprocess.PIPE);p.communicate(f.astype('f4').tobytes())
json.dump(sorted(quem),open(sys.argv[2]+'.json','w'),ensure_ascii=False)
