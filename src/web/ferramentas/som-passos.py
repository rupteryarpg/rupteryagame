#!/usr/bin/env python3
"""Passo dos monstros que chiava (pedido do dono, 25/12/2026: "os lizardman tão fazendo barulho estranho ao andar [...] bem desconfortavel de ouvir").
O passo do Lizardman tinha 96% da força acima de 2,5 kHz e durava 0,35 s: com vários andando, virava um chiado contínuo.
  python3 ferramentas/som-passos.py            mede todos os passos; sai com 1 se algum passar de 65% em agudo
  python3 ferramentas/som-passos.py --grava    refaz o do Lizardman com os passos de terra do jogo, mais graves e curtos, amacia a voz dele e tira o agudo dos passos de armadura"""
import sys,os,json,base64,subprocess,tempfile
import numpy as np
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');B=os.path.join(W,'audio-bestiario.json');SR=44100
# Kobold, Lanceiro, Paladino, Berserker e Orc: cota e armadura. Fica o tilintar, sem a ponta aguda.
ARMADURA=('kob','lance','pal','hammer','w_orc');AGUDO,TETO=2500,65
def le(b,filtro='anull'): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-af',filtro,'-ac','1','-ar',str(SR),'-f','f32le','-'],input=b,capture_output=True,check=True).stdout,np.float32)
def grava(x):
    with tempfile.NamedTemporaryFile(suffix='.mp3') as f:
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-b:a','96k','-map_metadata','-1',f.name],input=x.astype(np.float32).tobytes(),check=True);return open(f.name,'rb').read()
def agudo(x): S=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2;f=np.fft.rfftfreq(len(x),1/SR);return 100*S[f>AGUDO].sum()/S.sum()
def nivel(x,rms,pico=.5): x=x*(rms/np.sqrt((x**2).mean()));return x*min(1,pico/np.abs(x).max())
d=json.load(open(B))
if '--grava' in sys.argv:
    P=json.load(open(os.path.join(W,'audio-passos.json')))
    for i,(n,tom) in enumerate((('terra-02',.80),('terra-04',.74)),1):      # pé pesado de bicho: o passo do herói mais grave, com o arrasto curto da cauda
        x=le(base64.b64decode(P['passos/%s.wav'%n]),'asetrate=%d,aresample=%d,highpass=f=70,lowpass=f=1900,lowpass=f=2600'%(SR*tom,SR))
        k=np.argmax(np.abs(x)>.08*np.abs(x).max());x=x[max(0,k-int(.004*SR)):][:int(.24*SR)].copy();x[-int(.07*SR):]*=np.linspace(1,0,int(.07*SR))**1.5;x[:int(.002*SR)]*=np.linspace(0,1,int(.002*SR))
        d['bestiario/liz/movimento-%d.mp3'%i]=base64.b64encode(grava(nivel(x,.060))).decode()
    for t in ('alerta','ataque-1','ataque-2','ataque2'):      # o sibilo dele fica, sem a ponta que machuca o ouvido
        c='bestiario/liz/%s.mp3'%t;o=le(base64.b64decode(d[c]))
        if agudo(o)<=50: continue
        for g in range(-3,-22,-1):
            y=le(base64.b64decode(d[c]),'treble=g=%d:f=2600:w=0.6,lowpass=f=7000'%g)
            if agudo(y)<=45: break
        d[c]=base64.b64encode(grava(nivel(y,float(np.sqrt((o**2).mean()))*.92))).decode()
    for m in ARMADURA:
        for i in (1,2):
            c='bestiario/%s/movimento-%d.mp3'%(m,i);x=le(base64.b64decode(d[c]))
            if agudo(x)<=TETO: continue
            for g in range(-3,-22,-1):      # abaixa a ponta aguda só até o tilintar virar um terço do som
                y=le(base64.b64decode(d[c]),'treble=g=%d:f=2600:w=0.6,lowpass=f=6500'%g)
                if agudo(y)<=35: break
            d[c]=base64.b64encode(grava(nivel(y,.042))).decode()
    open(B,'w').write(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
ruim=0
for c in sorted(d):
    if '/movimento-' not in c: continue
    a=agudo(le(base64.b64decode(d[c])))
    if a>TETO or any('/%s/'%m in c for m in ('liz',)+ARMADURA): print('%-36s %3d%% em agudo%s'%(c,a,'   FORA' if a>TETO else ''))
    ruim+=a>TETO
print('passos fora:',ruim);sys.exit(bool(ruim))
