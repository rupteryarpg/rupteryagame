import indexa as X,glob,json,os
from indexa import V,C,E,um
from concurrent.futures import ProcessPoolExecutor
Z=C+'Chordophones/Zithers/';S=C+'Idiophones/Struck Idiophones/';M=C+'Membranophones/Struck Membranophones/'
I={'tuba':V+'Brass/Tuba/sus','tuba_s':V+'Brass/Tuba/stac','trompete':V+'Brass/Trumpet/sus','trompete_s':V+'Brass/Trumpet/stac','trompa_s':V+'Brass/F Horn/stac','trombone_s':V+'Brass/Tenor Trombone/stac','violino_p':V+'Strings/Violin Section/Pizz','viola_p':V+'Strings/Viola Section/pizz','cello_p':V+'Strings/Cello Section/pizzT','baixo_t':V+'Strings/Solo Contrabass/Trem',
'doce_b':E+'Baroque Bass Recorder/SusVib','ocarina':E+'Ocarina, Typical/Sustains/SusVib','orgao_fp':E+'Pipe Organ/Loud Pedal','tranh':Z+'Dan Tranh/Normal','tranh_t':Z+'Dan Tranh/Tremolo','balafon':S+'Balafon/Soft Mallet','marimba':S+'Marimba','tubular':S+'Tubular Bells 1','tubular_a':S+'Tubular Bells 2','glock':S+'Glockenspiel','piano':Z+'Grand Piano, Steinway B/Sus'}
P={'didge':C+'Aerophones/Lip Aerophones/Didgeridoo','bigorna':S+'Anvil','darbuka':M+'Darbuka','quadro':M+'Frame Drum','caixa':M+'Snare Drum, Rope Tension/Low','bumbo_n':M+'Bass Drum 1','pandeiro':S+'Tambourine 1','tenor':V+'VSCO 1 Percussion/drums/tenor/tenor_lower','tambor_m':V+'VSCO 1 Percussion/drums/other/ethnic/giant/hand','tambor_v':V+'VSCO 1 Percussion/drums/other/ethnic/giant/sticks'}
if __name__=='__main__':
    L=[(i,f,True) for i,d in I.items() for f in sorted(glob.glob(glob.escape(d)+'/*.wav'))]+[(i,f,False) for i,d in P.items() for f in sorted(glob.glob(glob.escape(d)+'/*.wav'))]
    with ProcessPoolExecutor(2) as p:R=[r for r in p.map(um,L,chunksize=8) if r]
    por={}
    for r in R:
        if 'yin' in r:por.setdefault(r['inst'],[]).append(r)
    for i,rs in por.items():
        d=[round((r['yin']-r['nome_m'])/12) for r in rs if abs(((r['yin']-r['nome_m']+6)%12)-6)<1.2];des=max(set(d),key=d.count) if d else 0
        for r in rs:
            r['midi']=r['nome_m']+12*des;c=((r['yin']-r['midi']+6)%12)-6;r['cent']=round(c,3) if abs(c)<.6 else 0.
        ms=sorted({r['midi'] for r in rs});ce=[abs(r['cent']) for r in rs];print(f"{i:10s} n={len(rs):3d} oit {des:+d} {ms[0]}..{ms[-1]} ({len(ms)}) dur {min(r['dur'] for r in rs):.1f}-{max(r['dur'] for r in rs):.1f} cam {sorted({r['v'] for r in rs})} votos {d.count(des)}/{len(rs)} |cent|med {sorted(ce)[len(ce)//2]:.2f} max {max(ce):.2f}")
    for i in P:print(i,sum(r['inst']==i for r in R),[round(r['dur'],1) for r in R if r['inst']==i][:12])
    A=[r for r in json.load(open('indice.json')) if r['inst'] not in {**I,**P}];json.dump(A+R,open('indice.json','w'));print(len(A)+len(R))
