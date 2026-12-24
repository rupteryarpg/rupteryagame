# Lê as gravações CC0, corta o silêncio da frente, descobre a nota real e guarda tudo pronto para o instrumento
import os,re,glob,json,warnings;warnings.filterwarnings('ignore')
import numpy as np,soundfile as sf,librosa,soxr
from concurrent.futures import ProcessPoolExecutor
V='VSCO-2-CE/';C='VCSL/';CC=C+'Chordophones/Composite Chordophones/';E=C+'Aerophones/Edge-blown Aerophones/'
I={'cello':V+'Strings/Cello Section/susvib','cello_t':V+'Strings/Cello Section/trem','cello_s':V+'Strings/Cello Section/spic','viola':V+'Strings/Viola Section/susvib','viola_t':V+'Strings/Viola Section/trem','viola_s':V+'Strings/Viola Section/spic',
'violino':V+'Strings/Violin Section/susVib','violino_t':V+'Strings/Violin Section/Trem','violino_s':V+'Strings/Violin Section/Spic','solo':V+'Strings/Solo Violin/Arco Vib','baixo':V+'Strings/Solo Contrabass/SusVib','baixo_p':V+'Strings/Solo Contrabass/Pizz','baixo_s':V+'Strings/Solo Contrabass/Spic',
'harpa':V+'Strings/Harp','trompa':V+'Brass/F Horn/sus','trombone':V+'Brass/Tenor Trombone/sus','oboe':V+'Woodwinds/Oboe/Vib','flauta':V+'Woodwinds/Flute/susvib','clarinete':V+'Woodwinds/Clarinet/susLong','fagote':V+'Woodwinds/Bassoon/vib',
'strum':CC+'Strumstick/Finger','harpa_f':CC+'Folk Harp','cravo':C+'Chordophones/Zithers/Harpsichord, French/Sustains','salterio':C+'Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow','doce':E+'Baroque Tenor Recorder/SusVib','doce_a':E+'Baroque Alto Recorder/SusVib','orgao':E+'Pipe Organ/Quiet','orgao_p':E+'Pipe Organ/Quiet Pedal','orgao_f':E+'Pipe Organ/Loud','taca':C+'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow','sino':C+'Idiophones/Struck Idiophones/Hand Chimes'}
P={'timpano':V+'Percussion/Timpani','timpano_r':V+'Percussion/Timpani/Rolls','bumbo':V+'VSCO 1 Percussion/drums/bass','tambor':V+'VSCO 1 Percussion/drums/other/ethnic/giant/mallet','gongo':V+'VSCO 1 Percussion/varMetal/Gong','prato':V+'VSCO 1 Percussion/varMetal/Cymbals/susp'}
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def um(a):
    inst,f,tom=a;y,sr=sf.read(f,dtype='float32',always_2d=True)
    if sr!=44100:y=soxr.resample(y,sr,44100)
    if y.shape[1]==1:y=np.repeat(y,2,1)
    y=y[:,:2];m=np.abs(y).max(1);pk=m.max()
    if pk<1e-4:return None
    k=int(np.argmax(m>pk*.03));k=max(0,k-220);fim=len(m)-int(np.argmax(m[::-1]>pk*.004));y=y[k:min(len(y),fim+2000)]
    e=dict(inst=inst,f=f,dur=round(len(y)/44100,2),pk=float(pk))
    nome=os.path.basename(f)
    if tom:
        q=re.findall(r'(?<![A-Za-z])([A-G])(#|b)?(-?\d)(?!\d)',nome.replace('_',' '))
        if not q:return None
        l,ac,o=q[0];pc=(N[l]+(ac=='#')-(ac=='b'))%12
        mono=y.mean(1);s=mono[int(.12*len(mono)):int(.12*len(mono))+44100*2];s=s if len(s)>8000 else mono
        f0=librosa.yin(s,fmin=28,fmax=2300,sr=44100,frame_length=8192);md=float(np.median(librosa.hz_to_midi(f0)))
        nome_m=12*(int(o)+1)+pc;cand=[nome_m+12*d for d in(-1,0,1,2)];e.update(pc=pc,oit=int(o),yin=md,nome_m=nome_m)
    v=re.search(r'_v(?:l)?(\d)',nome) or re.search(r'_(pp|p|mp|mf|f|ff)\b',nome);e['v']=v.group(1) if v else '1'
    rms=float(np.sqrt((y[:int(44100*1.5)]**2).mean()));e['rms']=rms
    d='amostras/'+inst;os.makedirs(d,exist_ok=True);e['npy']=d+'/'+re.sub(r'\W+','_',nome)+'.npy';np.save(e['npy'],y.astype(np.float32));return e
if __name__=='__main__':
    L=[(i,f,True) for i,d in I.items() for f in sorted(glob.glob(glob.escape(d)+'/*.wav'))]+[(i,f,False) for i,d in P.items() for f in sorted(glob.glob(glob.escape(d)+'/*.wav'))]
    with ProcessPoolExecutor(2) as p:R=[r for r in p.map(um,L,chunksize=8) if r]
    # oitava: cada pasta usa uma convenção; vale a diferença mais comum entre o nome e a nota medida
    por={}
    for r in R:
        if 'yin' in r:por.setdefault(r['inst'],[]).append(r)
    for i,rs in por.items():
        d=[round((r['yin']-r['nome_m'])/12) for r in rs if abs(((r['yin']-r['nome_m']+6)%12)-6)<1.2];des=max(set(d),key=d.count) if d else 0
        for r in rs:
            r['midi']=r['nome_m']+12*des;c=((r['yin']-r['midi']+6)%12)-6;r['cent']=round(c,3) if abs(c)<.6 else 0.
        ms=sorted({r['midi'] for r in rs});print(f"{i:10s} n={len(rs):3d} oitava {des:+d} notas {ms[0]}..{ms[-1]} ({len(ms)}) dur {min(r['dur'] for r in rs):.1f}-{max(r['dur'] for r in rs):.1f}s camadas {sorted({r['v'] for r in rs})} votos {d.count(des)}/{len(rs)}")
    for i in P:print(i,sum(r['inst']==i for r in R))
    json.dump(R,open('indice.json','w'))
