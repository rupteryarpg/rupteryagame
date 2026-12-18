import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from elfo2 import *
PAR={'idle':{'rabo_poly':[(-28,16),(-9,17),(-9,24),(-12,27),(-15,29),(-15,31),(-28,32)]},'walk':{},'attack':{'rabo_poly':[(-28,22),(-9,18),(-6,18),(-7,26),(-9,31),(-28,36)]},'hurt':{'fechado':1},'death':{'fechado':1}}
def flash(f):
    o=np.zeros_like(f);o[f[...,3]>0]=hx('ffffff');return o
def gera(an):
    fr=folha(an);out=[]
    for i,f in enumerate(fr):
        if an in('hurt','death') and i==0:out.append(None);continue
        P=dict(PAR[an]);P.update(PAR.get((an,i),{}))
        out.append(veste(f,eye_de(f),P))
    if out[0] is None:out[0]=flash(out[1])
    return out
if __name__=='__main__':
    for an in sys.argv[1:]:salva(gera(an),f'/tmp/e_{an}.png')
