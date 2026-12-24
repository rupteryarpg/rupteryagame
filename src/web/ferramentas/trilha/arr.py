# Mesa de arranjo por cima do orq.py: seções, desenhos repetidos, camas, batidas e conferência da melodia contra o acorde
from orq import *
import orq
J.update({'tuba':('s',.08,.4,.06,.42,28,4500,1.),'tuba_s':('p',.002,.25,.06,.38,28,5000,1.),'trompete':('s',.05,.35,.26,.42,150,8500,.9),'trompete_s':('p',.001,.25,.26,.4,150,9000,.9),'trompa_s':('p',.002,.3,-.2,.45,60,6500,1.),'trombone_s':('p',.002,.25,.3,.42,45,6500,1.),
'violino_p':('p',.001,.6,-.34,.36,170,9000,.9),'viola_p':('p',.001,.6,.12,.34,120,8500,.9),'cello_p':('p',.001,.8,.32,.32,50,7000,1.),'baixo_t':('s',.25,.7,.16,.34,28,4500,.9),'doce_b':('s',.07,.35,-.1,.42,150,7500,.9),'ocarina':('s',.06,.35,.04,.46,250,8500,.85),
'orgao_f':('s',.08,.6,0.,.45,45,7000,.8),'orgao_fp':('s',.1,.7,0.,.36,24,3000,1.),'tranh':('p',.001,.9,-.24,.34,90,9500,.95),'tranh_t':('s',.02,.8,-.24,.4,110,9000,.8),'balafon':('p',.001,.6,.22,.36,150,8000,.95),'marimba':('p',.001,1.2,.2,.36,60,7500,1.),
'tubular':('p',.001,6.,.36,.5,120,9000,.8),'tubular_a':('p',.001,6.,.36,.5,120,9000,.8),'glock':('p',.001,2.5,.4,.5,400,11000,.6),'piano':('p',.001,3.5,-.05,.36,30,7500,1.),
'didge':('s',.3,1.2,-.1,.4,35,4500,1.),'bigorna':('p',.001,1.2,.28,.45,250,10000,.8),'darbuka':('p',.001,.8,.18,.32,55,10000,1.),'quadro':('p',.001,1.4,-.14,.38,40,7000,1.),'caixa':('p',.001,1.2,.1,.38,90,10000,.9),'bumbo_n':('p',.001,1.8,0.,.38,25,3500,1.),'pandeiro':('p',.001,.8,-.22,.34,300,11000,.7),'tenor':('p',.001,1.4,.14,.4,40,7000,1.),'tambor_m':('p',.001,1.2,-.06,.4,32,6000,1.),'tambor_v':('p',.001,1.4,-.06,.4,32,7000,1.),
# as cordas passam por um filtro de vogal: ficam com cor de coro, sempre ao fundo
'coro_g':('s',.45,1.1,.1,.62,70,5200,.9),'coro_a':('s',.45,1.1,-.12,.62,150,5600,.8)})
for a,b in(('coro_g','cello'),('coro_a','viola')):G[a]=G[b];CAM[a]=CAM[b]
for i in G:
    if i not in CAM:CAM[i]=camadas(i)
AC.update({'m9':(0,3,7,14),'6':(0,4,7,9),'m6':(0,3,7,9),'7sus':(0,5,7,10),'dim7':(0,3,6,9),'aug':(0,4,8),'b5':(0,4,6),'mM7':(0,3,7,11),'add9':(0,4,7,14),'M7#11':(0,4,7,11,18),'b9':(0,4,7,13)})
_re=re.compile(r'([A-G][#b]?)(M7#11|madd9|add9|mM7|m9|m7|M7|m6|7sus|sus2|sus|dim7|dim|aug|b5|b9|m|7|6|5)?(?:/([A-G][#b]?))?$')
def acorde(s):
    m=_re.match(s);assert m,s;pc=lambda q:n(q+'4')%12;r=pc(m[1]);return [(r+i)%12 for i in AC[m[2] or 'M']],pc(m[3]) if m[3] else r,r
def sobe(txt,o):return re.sub(r'([A-G][#b]?)(\d)',lambda m:m[1]+str(int(m[2])+o),txt)
ONDA={'s':[(0,.6),(.5,1.),(1,.62)],'c':[(0,.85),(.5,1.),(1,.85)],'cr':[(0,.35),(1,1.)],'d':[(0,1.),(1,.4)],'ac':[(0,1.),(.18,.62),(1,.5)],'r':None}
def vogal(x):
    y=.25*sosfilt(butter(1,420,'lp',fs=SR,output='sos'),x,axis=0)
    for f,q,g in((620,130,1.),(980,150,.62),(2650,300,.2),(3300,380,.12)):y=y+g*sosfilt(butter(1,[f-q,f+q],'bp',fs=SR,output='sos'),x,axis=0)
    return y.astype(np.float32)
_f=orq.filtro
class Peca(Obra):
    def __init__(s,nome,bpm,comp,secs,forca=None,seed=1,cauda=9.,plano=True):
        s.nome=nome;s.comp=comp;s.cola=.5 if plano else .32;s.pos={};s.H=[];s.sec=[]
        for k,h in secs:
            h=h.split();s.pos[k]=len(s.H);s.H+=h;s.sec+=[k]*len(h)
        s.forca={k:(1-(1-v)*.62 if plano else v) for k,v in (forca or {}).items()};s.queixa=[];s.lideres=set();super().__init__(bpm,comp*len(s.H),seed=seed,cauda=cauda)
    def em(s,q):
        q=q.split() if isinstance(q,str) else q
        for i,k in enumerate(s.sec):
            if '*' in q and '-'+k not in q or k in q:yield i,i*s.comp,s.H[i],k,s.forca.get(k,1.),i-s.pos[k]
    def t(s,k,b=0):return (s.pos[k]+b)*s.comp
    def grau(s,h,centro):
        pcs,bx,rz=acorde(h);r0=perto(rz,centro);T=sorted({(p-rz)%12 for p in pcs});K=len(T)
        def g(tok):
            m=re.match(r'(-?\d+)([\^v]?)$',tok);d=int(m[1]);x=r0+T[d%K]+12*(d//K);return x+(s.vizinha(x) if m[2]=='^' else {'':0,'v':-1}[m[2]])
        return g
    esc=None
    def vizinha(s,x):
        # nota de cima dentro da escala do lugar; sem escala, meio tom
        return 1 if not s.esc else next(d for d in(1,2,3) if (x+d)%12 in s.esc)
    def ost(s,inst,q,des,passo=.5,centro=50,vel=.5,dur=None,lim=(0,127),so=None,solto=.007,**k):
        D=[p.split() for p in des.split('|')]
        for i,t,h,sc,f,j in s.em(q):
            if so is not None and j%len(so)>=0 and not so[j%len(so)]:continue
            g=s.grau(h,centro);P=D[j%len(D)]
            for u,tok in enumerate(P):
                if tok=='.':continue
                a='!' in tok;x=g(tok.replace('!','').replace('~',''));sv='~' in tok
                while x>lim[1]:x-=12
                while x<lim[0]:x+=12
                v=vel*f*(1.18 if a else .72 if sv else .94)*s.r.uniform(.93,1.06);s.toca(inst,t+u*passo,dur or passo*.95,x,float(min(1,v)),solto=solto,**k)
    def baixo(s,inst,q,des,centro=38,vel=.5,**k):
        """'tempo:grau:dur:força' com graus 0 (baixo do acorde), 5 (quinta), 8 (oitava), 3 (terça), ^ (meio tom acima)"""
        D=[[z.split(':') for z in p.split()] for p in des.split('|')]
        for i,t,h,sc,f,j in s.em(q):
            pcs,bx,rz=acorde(h);b=perto(bx,centro)
            for z in D[j%len(D)]:
                b0,g,d=float(z[0]),z[1],float(z[2]);v=float(z[3]) if len(z)>3 else 1.
                x={'0':b,'8':b+12,'5':perto((rz+pcs_quinta(pcs,rz))%12,b+6),'3':perto(pcs[1],b+3),'^':b+s.vizinha(b),'-5':b-5}[g];s.toca(inst,t+b0,d,x,float(min(1,vel*f*v)),liga=False if J[inst][0]=='s' and b0>0 else (J[inst][0]=='s' and i>0),**k)
    def pad(s,inst,q,lo,hi,k_=2,vel=.32,onda='s',nome=None,dur=None,liga=True,so=None,**k):
        va=None
        for i,t,h,sc,f,j in s.em(q):
            if so and not so[j%len(so)]:continue
            va=vozes(acorde(h)[0],lo,hi,va,k_)
            for m in va:s.toca(inst,t,dur or s.comp,m,float(min(1,vel*f)),curva=ONDA[onda],liga=liga,nome=nome,**k)
    def bate(s,inst,q,des,exato=None,vel=.6,ganho=1.,midi=None,nome=None,solto=.006):
        """batida: 'tempo:força' por compasso, '|' alterna compassos"""
        D=[[z.split(':') for z in p.split()] for p in des.split('|')]
        for i,t,h,sc,f,j in s.em(q):
            for z in D[j%len(D)]:
                v=float(z[1]) if len(z)>1 else 1.;m=None if midi is None else perto(acorde(h)[1],midi) if midi>0 else -midi
                s.toca(inst,t+float(z[0]),1.5,m,float(min(1,vel*f*v)),ganho=ganho*(.35+.65*v)*(.5+.5*f),exato=exato,nome=nome,solto=solto)
    def mel(s,inst,sec,txt,vel=.5,oit=0,des=0,nome=None,lider=True,forma=(.88,1.08,.92),**k):
        if oit:txt=sobe(txt,oit)
        C=[p.split() for p in txt.split('|')];t0=s.pos[sec]+des
        for i,p in enumerate(C):
            tot=sum(float(q.split(':')[1]) for q in p);assert abs(tot-s.comp)<1e-6,(s.nome,sec,i,tot,p);pcs,bx,rz=acorde(s.H[t0+i]);u=0
            for q in p:
                a,d=q.split(':');d=float(d)
                if a!='-':
                    pc=n(a)%12;ch=set(pcs)|{bx}
                    if (d>=max(1.5,s.comp/4+.01) or u==0 and d>=1) and pc not in ch and any((pc+z)%12 in ch for z in(1,-1)):s.queixa.append(f'{sec}+{des+i} {s.H[t0+i]} {a}:{d:g}@{u:g}')
                u+=d
        nm=nome or 'L_'+inst if lider else nome or inst
        if lider:s.lideres.add(nm)
        s.melodia(inst,t0*s.comp,txt,vel*s.forca.get(sec,1.),forma=forma,nome=nm,**k)
    def entra(s,secs,rolo=True,prato=True,gongo=False,comp=1,nota=None,v=.55):
        """sobe o tímpano e o prato até a virada da seção"""
        for k in secs.split():
            t=s.t(k);f=s.forca.get(k,1.)
            if rolo:s.toca('timpano_r',t-comp*s.comp,comp*s.comp*.97,nota or perto(acorde(s.H[s.pos[k]])[1],42),v*f,curva=[(0,.08),(.7,.5),(1,1.)])
            if prato:s.toca('prato',t-s.comp,s.comp,None,v*f,exato='softmall_roll2_cresc|woodmall_roll_cresc',ganho=.8*f,curva=[(0,.08),(.8,.7),(1,1)]);s.toca('prato',t,5,None,v*f,exato='softmall_ff' if f>.7 else 'softmall',ganho=.9*f)
            if gongo:s.toca('gongo',t,14,None,.4*f,exato='gong_hit_mf|gong_hit_mp.wav',ganho=.9*f)
    def fecha(s,niveis=None,seg=3.1,brilho=1.,molhado=1.,alvo=-19.5,alvo_l=1.,saida=None):
        N=dict(PADRAO);N.update(niveis or {});L={}
        for k,(b,inst) in s.f.items():L[k]=N.get(k,N.get('L' if k in s.lideres else inst,-30.))
        # equilíbrio: o canto fica à altura do resto na faixa em que o ouvido entende melodia (300 a 5000 Hz)
        sos=butter(2,[300,5000],'bp',fs=SR,output='sos');W=17640;env={}
        for k,(b,inst) in s.f.items():
            tipo,at,so,lado,rv,lo,hi,g=J[inst]
            if inst.startswith('coro'):b[:]=vogal(b)
            b[:]=_f(b,lo,hi);x=b[:s.N];e=(x[:len(x)//W*W]**2).reshape(-1,W,2).mean((1,2));w_=np.sqrt(e+1e-14);at_=w_[w_>w_.max()*.09];ativo=20*np.log10(np.sqrt((at_**2).mean()));m=sosfilt(sos,x.mean(1));env[k]=((m[:len(m)//W*W]**2).reshape(-1,W).mean(1),ativo)
        s.filtrado=1;orq._c.clear();rel={}
        for _ in range(3):
            P={k:env[k][0]*10**((L[k]-env[k][1])/10) for k in env}
            tl=sum(P[k] for k in s.lideres)
            for k in s.lideres:
                e=P[k];on=e>e.max()*.02;resto=sum(P[q] for q in P if q not in s.lideres)[on]+1e-12;r=10*np.log10(np.median(tl[on]/resto));rel[k]=round(float(r),1);L[k]+=float(np.clip((alvo_l-r)*.6,-3,3))
        s.rel=rel;s.niv={k:round(v,1) for k,v in L.items()}
        if s.queixa:print('  choque com o acorde:',s.nome,'; '.join(s.queixa))
        print('  canto contra o resto (dB):',rel);return s.mistura(L,seg=seg,brilho=brilho,molhado=molhado,alvo=alvo,saida=saida or s.nome)
def escala(t):return {n(q+'4')%12 for q in t.split()}
def pcs_quinta(pcs,rz):
    q=[(p-rz)%12 for p in pcs];return 7 if 7 in q else 6 if 6 in q else 8 if 8 in q else 7
PADRAO=dict(L=-24.,cello=-29.5,viola=-32,violino=-32,cello_t=-33,viola_t=-34,violino_t=-34.5,baixo=-29.5,baixo_t=-31,baixo_p=-27,baixo_s=-27.5,cello_s=-26.5,viola_s=-29.5,violino_s=-30.5,cello_p=-28,viola_p=-30,violino_p=-31,
 solo=-27,trompa=-29,trompa_s=-29,trombone=-29.5,trombone_s=-29,tuba=-29,tuba_s=-28,trompete=-29,trompete_s=-30,oboe=-29,flauta=-29,clarinete=-29.5,fagote=-30.5,doce=-29,doce_a=-29,doce_b=-29,ocarina=-28,cravo=-30,strum=-28.5,harpa=-30,harpa_f=-29.5,tranh=-28.5,tranh_t=-32,orgao=-33,orgao_p=-31,orgao_f=-30,orgao_fp=-29,
 coro_g=-31,coro_a=-32,taca=-34,sino=-33.5,tubular=-31,tubular_a=-32,glock=-36,marimba=-29,balafon=-30,piano=-28.5,timpano=-26.5,timpano_r=-31,bumbo=-27.5,bumbo_n=-27,tambor=-28,tambor_m=-28.5,tambor_v=-28,tenor=-29,quadro=-28.5,darbuka=-30,caixa=-33,pandeiro=-37,gongo=-33,prato=-33,bigorna=-34,didge=-32)
