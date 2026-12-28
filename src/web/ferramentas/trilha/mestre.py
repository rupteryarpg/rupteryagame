# Acabamento igual para todas: clareza acima de 4 kHz, volume percebido, teto, e o MP3 com 0,2 s de sobra em cada ponta para o laço
import sys,os,re,json,subprocess
import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt
from concurrent.futures import ProcessPoolExecutor
SR=44100
T={ # arquivo: (id no jogo, volume, clareza alvo em dB)
'entrada':('entrada',-19.5,-25),'cidade':('cidade',-19.5,-24.5),'1-fogo-baixo':('casa',-19.5,None),'2-abaixo-de-morvane':('morvane',-19.5,None),'bosque':('sylvaren',-19.5,-26),'altheon':('altheon',-19.5,-25),'nerethis':('nerethis',-19.5,-26.5),'vorgath':('vorgath',-19.5,-26.5),'dungeon':('dungeon',-19.5,-27),'esgoto':('esgoto',-19.5,-26.5),'cnossos':('cnossos',-19.5,-24.5),'atrio':('atrio',-19.5,-25),'eter':('eter',-19.5,-24),'harpias':('harpias',-19.5,-25),'muralhas':('muralhas',-19.5,-26.5),'coroa':('coroa',-19.5,-25),'gvg':('gvg',-18.8,-25),
'lago':('lago',-19.5,-26.5),'tear':('tear',-19.5,-25),'serra':('serra',-19.5,-25.5),
'grifo':('chefe-grifo',-18.5,-24.5),'cavaleiro':('chefe-cavaleiro',-18.5,None),'3-machado-de-bronze':('chefe-minotauro',-18.5,None),'medusa':('chefe-medusa',-18.5,-23.5),'dragao':('chefe-dragao',-18.5,-24.5),'abismo':('chefe-abismo',-18.5,-24.5)}
def lufs(y,tmp):
    sf.write(tmp,y,SR,subtype='FLOAT');t=subprocess.run(['ffmpeg','-hide_banner','-i',tmp,'-af','ebur128=framelog=quiet:peak=true','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',t)[-1]),float(re.findall(r'LRA:\s+([\d.]+) LU',t)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',t)[-1])
def presenca(y):
    P=np.zeros(4097);m=y.mean(1)
    for i in range(0,len(m)-8192,8192):P+=np.abs(np.fft.rfft(m[i:i+8192]*np.hanning(8192)))**2
    f=np.arange(4097)*SR/8192;return 10*np.log10(P[(f>=4000)&(f<11000)].sum()/P[f>=20].sum())
def um(a):
    ident,alvo,claro=T[a];y=sf.read(a+'.wav',dtype='float32',always_2d=True)[0];N=len(y);tmp=f'/tmp/mm{os.getpid()}.wav';ant=presenca(y)
    if claro is not None:
        c=np.concatenate([y[-SR:],y,y[:SR]]);ar=(c-sosfiltfilt(butter(2,3600,'lp',fs=SR,output='sos'),c,axis=0).astype(np.float32))[SR:SR+N]
        g=0.
        for _ in range(12):
            d=claro-presenca(y+g*ar)
            if abs(d)<.15:break
            g=float(np.clip((1+g)*10**(d/20)-1,-.4,1.1))
        y=y+g*ar
    for _ in range(3):
        I,L,pk=lufs(y,tmp);y=y*10**((alvo-I)/20);z=np.abs(y)>.72;y=np.where(z,np.sign(y)*(.72+.2*np.tanh((np.abs(y)-.72)/.2)),y).astype(np.float32)
    I,L,pk=lufs(y,tmp);M=int(.2*SR);sf.write(tmp,np.concatenate([y[-M:],y,y[:M+2205]]),SR,subtype='PCM_16');os.makedirs('jogo',exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-c:a','libmp3lame','-q:a','5','-joint_stereo','1','-map_metadata','-1',f'jogo/{ident}.mp3'],check=True);os.unlink(tmp);sf.write(f'final/{ident}.wav',y,SR,subtype='PCM_16')
    deg=float(np.abs(y[0]-y[-1]).max());return ident,dict(seg=N/SR,lufs=I,lra=L,pico=pk,claro=[round(float(ant),1),round(float(presenca(y)),1)],emenda=round(deg,4),mb=round(os.path.getsize(f'jogo/{ident}.mp3')/1e6,2))
if __name__=='__main__':
    os.makedirs('final',exist_ok=True);D={}
    with ProcessPoolExecutor(2) as p:
        for i,d in p.map(um,sys.argv[1:] or list(T)):print(i,d,flush=True);D[i]=d
    A=json.load(open('medidas.json')) if os.path.exists('medidas.json') else {};A.update(D);json.dump(A,open('medidas.json','w'),indent=1);print('total MB',round(sum(d['mb'] for d in A.values()),1))
