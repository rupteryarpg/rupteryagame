"""Mercador, varredor e criança no corpo do Arqueiro (heroi.py). Continuação de vestidos.py."""
from heroi import *
from heroi import _ps,_pc,_mt
from vulto import mapa
ERGUE=[3,2,2,3,3,2,2,3]
def rig(l,m={}):return [''.join(m.get(c,RIG.get(c,c)) for c in r) for r in l]
def firme(r,g='torso'):
    """andando, o braço de longe não balança: segura o cabo, como parado"""
    for n,z in(('braco_longe',4.7),('antebraco_longe',4.8),('mao_longe',5.2)):
        o=_pc.P[n];dx,dy=r.d(g);r.crua[n]={(o['x']+i+dx+r.DX,o['y']+j+dy+r.DY):c for j,l in enumerate(o['rows']) for i,c in enumerate(l) if c!='.'};r.px[n]={k:RIG[c] for k,c in r.crua[n].items()};r.z[n]=z
def mercador(P):
    """Mercador do deserto: turbante, barba grisalha, túnica ocre, a mochila com os tapetes enrolados e o cajado."""
    r=Arqueiro(P);an=P.modo=='anda';r.tira('corda','arco','aljava','orelha','cabelo','cabelo_tras','capa');firme(r)
    A=dict(G='L',g='a',D='a',q='T',k='m',S='a',s='T',t='m',L='V',l='V',m='V');r.tom('braco_perto antebraco_perto',A);r.tom('braco_longe antebraco_longe',dict(A,G='a',g='a',D='T',q='m',S='T',s='m',t='M'))
    r.tom('mao_perto',dict(S='T',s='m',t='M'));r.tom('mao_longe',dict(S='m',s='M',t='B'));r.tom('coxa_perto',dict(A='H',B='i',C='I'));r.tom('coxa_longe',dict(A='i',B='I',C='x'));r.tom('bota_perto',dict(L='v',l='V',m='K'));r.tom('bota_longe',dict(l='V',m='K',M='K',L='V'))
    r.poe('torso',['TaaLLHiaaT.','mTaaLHiaaTm','mTaaaHiaaTm','mTTaaHiaaTm','mTTaaHiaTTm','.mTaaHiaTm.','.mTaaHiaTm.','.mTaaHiaTm.','.mTaaHiaTm.'],42,48);r.poe('cinto',['vRRRYYRRv','vRRRYYRv.'],43,57,'cinto')
    r.poe('quadril',['mTaaLHiaaTTm','mTaaLHiaaTTm','mTaaTHiTaaTm','YoYoY..YoYoY'],42,58,'quadril');r.poe('lenco',['...vv...vv..','..vRRvvvRv..','.vRRRRRRvv..','..vvRRRvv...'],42,46,'torso',15)
    r.tom('pescoco',dict(d='B',t='M',s='M'));r.poe('cabeca',['.......mmmmm.','.......mmmmm.','...BMMmmmmT.','...MmMmmmmm.','...BMgmmmgg.','.....cgllgllg','......cglllg.','.......cglg..','........cg...'],41,40,'cabeca')
    r.tom('olho_perto',dict(K='K',w='g',W='W',D='K',G='B',s='M'));r.tom('olho_longe',dict(K='K',D='K',G='B',s='M'))
    r.poe('turbante',['.....gllWg...','...gllWWWWlg.','..glWWlggWWWl','..gllgvRvgWWg','..cggcRYRcgll','...ccggggggcc','..cg.........','..gl.........','..cg.........'],40,34,'cabeca',23)
    # mochila: saco de couro e três tapetes, um quadro atrás do corpo
    my=_ps.ANDAR[(P.k-1)%8]['torso'][1] if an else _mt.MOV['mao'][P.i%14];T=Tela(W,H);mx,y=BX-13,CH-19+my
    T.bola((mx,y+2.5),6.8,lambda u,w:'B' if u<-.72 or w>.74 else 'T' if w<-.3 and -.4<u<.5 else 'm' if w<.4 and u>-.45 else 'M',ry=8);mapa(T,['.BMMMB.','BMmTmMB','BMmmmMB','BBMMMBB'],mx-4,y+3);mapa(T,['Yo','oY'],mx-1,y+5)
    for j,(t,c,d) in enumerate((('VvRe','Y',0),('XuUq','z',1),('dDfF','y',-1))):
        yy=y-7-j*4;L=8-j;T.traco([(mx-L+d,yy+.4),(mx-1+d,yy-.4),(mx+L-3+d,yy)],[4.2,4.8,4.4],lambda f,w:t[0] if w<-.55 else t[1] if w<-.05 else t[3] if w>.45 else t[2]);T.bola((mx+L-3+d,yy),2.2,lambda u,w:t[0] if u*u+w*w>.45 else c);T.p(mx+L-3+d,yy,t[2])
        for i in(-L+2,-L+4):
            for h in(-2,-1,0,1):T.p(mx+i+d,yy+h,c if h<1 else 'o')
    r.livre('mochila',1,T)
    x=round(r.mao()[0])+1;lev=ERGUE[P.k] if an else 0;T=Tela(W,H);T.traco([(x,CH-31-lev),(x,CH-.6-lev)],[2.2,2],lambda f,k:'M' if k<0 else 'T' if int(f*14)%5 else 'm');mapa(T,['.mT.','mTTT','.M.T','.MT.'],x-2,CH-34-lev);r.livre('cajado',4.95,T)
    return r.tela()
def varredor(P):
    """Velho varredor: chapéu mole, barba branca comprida, casacão verde remendado e a vassoura nas duas mãos."""
    r=Arqueiro(P);an=P.modo=='anda';r.tira('corda','arco','aljava','orelha','cabelo','cabelo_tras','lenco','capa');B=_ps.BRACO
    v=math.sin(2*math.pi*P.i/14) if not an else 0;vx=round(1.4*v);A=dict(G='h',g='H',D='H',q='i',k='I',S='h',s='H',t='i',L='h',l='H',m='i')
    r.poe('torso',['iHhhHHiHHi.','iHhhHHiHHHi','iHHhHHiHHHi','iHHhHHiHTmi','iHHHHHiHmTi','.iHHHHiHHi.','.iHhHHiHHi.','.iHhHHiHHi.','.iHhHHiHHi.'],42,48)
    r.poe('quadril',['iHhhHHiHHHi.','iHhhHHiHHHHi','iHhHHiiHHHHi','iHHhHiiHHHHi','iHhHHi.iHHHi','iHHiH..iH.Hi','.i.H....i.i.'],42,58,'quadril');r.tom('cinto',dict(L='T',l='m',m='M',w='Y',v='o'))
    r.tom('coxa_perto',dict(A='c',B='b',C='n'));r.tom('coxa_longe',dict(A='b',B='n',C='N'))
    r.poe('braco_longe',rig(B['mira']['braco_longe'][2],A),52,50,'torso',4.7);r.poe('antebraco_longe',['.HHhH.','iHHHHi','.iiii.'],55+vx,51,'torso',4.8)
    r.tom('braco_perto antebraco_perto',A)
    dx,dy=r.d('torso');T=Tela(W,H);tx,ty=60+vx+r.DX,45+dy+r.DY;lev=ERGUE[P.k] if an else 0;px=tx+(3*v if not an else 1);cy=CH-lev
    T.traco([(tx,ty),(px,cy-6)],[2,2],lambda f,k:'M' if k<0 else 'T' if int(f*13)%4 else 'm')
    for i in range(6):
        x1=px-5+i*2-1.6*v;T.traco([(px-1.4+i*.6,cy-7),(x1,cy-.6)],[1.8,2.2],lambda f,k:'BMm'[i%3] if f<.12 else ('m' if k<-.2 else 'a' if (i+int(f*6))%3 else 'Y') if i%2 else ('M' if k<-.2 else 'o' if f>.5 else 'a'))
    T.traco([(px-2.2,cy-7),(px+2.4,cy-7)],[1.8,1.8],lambda f,k:'V' if k<0 else 'R');r.livre('vassoura',24,T);r.poe('mao_longe',['.tL','tLL','.tt'],59+vx,49,'torso',24.2)
    r.poe('cabeca',['...gtttLLLL.','...gtTtLLLL.','...gtttLLLL.','....ggtLLLLL','.....lgtLLWl.','.....glWWWWWl','.....cglWWlWl','......cglWWl.','......cglWWl.','.......cglWl.','........cgl..','.........cg..'],41,40,'cabeca',22.4)
    r.z['olho_perto']=r.z['olho_longe']=22.5;r.tom('olho_perto',dict(K='g',w='l',W='W',D='n',G='c',s='t'));r.tom('olho_longe',dict(K='g',D='n',G='c',s='t'))
    r.poe('chapeu',['....BMmmmB....','...BMmTTTmm...','..BMmmTtTTmm..','.BMmMmmmmmmmm.','.BBMMMMMMMMMMM','.glllg........','cgllllg.......','cglllgg.......','.cgllg........','..cggc........'],39,35,'cabeca',23)
    return r.tela()
CATA=[['..R..Y.','.vRR.YY','..RWoY.','.HHWuu.','hH..uU.','.H...U.'],['.RR....','..vRYY.','.HHWooY','HhHuuo.','...UUu.','...U...'],['.R...Y.','.RRvYY.','...WYo.','.iHWuuU','.hH..uU','..h....'],['...RR..','YYoRv..','.oYWHH.','..uuHhH','.UUu...','..U....']]
def crianca(P):
    """Menina do cata-vento: o corpo dos heróis em ponto pequeno, macacão azul, blusa amarela, sapato vermelho e o cabelo preso."""
    r=Arqueiro(P);an=P.modo=='anda';r.tira('corda','arco','aljava','orelha','capa','cabelo_tras','lenco');firme(r)
    A=dict(G='Y',g='A',D='A',q='o',S='t',s='T',t='m',L='t',l='T',m='m');r.tom('braco_perto antebraco_perto',A);r.tom('braco_longe antebraco_longe',dict(A,G='A',g='A',D='o',q='s'));r.tom('mao_perto mao_longe pescoco',dict(S='t',s='T',t='m',d='M'))
    r.poe('torso',['oAuYYuAAoo.','oAUuuUuAAoo','oAUUUUuuAoo','oAUUUUUuAoo','ouUUUUUuXoo','.uUUYUUuX..','.uUUUUUuX..','.uUUUUUuX..','.uUUUUUuX..'],42,48);r.poe('cinto',['XuUUUUuuX','XuUUUUuX.'],43,57,'cinto');r.poe('quadril',['XuUUUuuUUuX.','XuUUuXuUUuX.','.XuuX.XuuuX.'],42,58,'quadril')
    r.tom('coxa_perto',dict(A='t',B='t',C='T'));r.tom('coxa_longe',dict(A='T',B='T',C='m'));r.tom('bota_perto',dict(L='e',l='R',m='v'));r.tom('bota_longe',dict(l='R',m='v',M='V',L='R'))
    r.tom('cabeca',dict(S='t',s='T',t='m'));r.tom('olho_perto',dict(K='B',w='g',W='W',D='B',G='m',s='T'));r.tom('olho_longe',dict(K='B',D='B',G='m',s='T'));r.tom('cabelo',dict(a='m',b='M',c='B',d='B'))
    r.poe('maria',['.BMB..','BMmMB.','BmmMR.','BMmBv.','.BMB..','.BM...','..B...'] if P.ar<2 else ['.BMB..','BMmMB.','BmmMR.','BMmBv.','BMB...','BM....','B.....'],35,38,'cabeca',16)
    for lado in('perto','longe'):
        for k in list(r.px['coxa_'+lado]):
            r.px['coxa_'+lado][k]={'t':'u','T':'X','m':'x'}[r.px['coxa_'+lado][k]]
        cano=min(y for x,y in r.px['bota_'+lado])
        for k in list(r.px['bota_'+lado]):
            if k[1]==cano:r.px['bota_'+lado][k]='t' if lado=='perto' else 'T'      # o joelho à mostra, entre o short e a bota
        J={**{k:('coxa_'+lado,c) for k,c in r.px['coxa_'+lado].items()},**{k:('bota_'+lado,c) for k,c in r.px['bota_'+lado].items()}};r.px['coxa_'+lado]={};r.px['bota_'+lado]={}
        for y in {y for x,y in J}:
            xs=[x for x,yy in J if yy==y];m=(min(xs)+max(xs))/2;d=round((BX+(m-BX)*.68)-m)
            for x in xs:n,c=J[x,y];r.px[n][x+d,y]=c
    # em ponto pequeno: saem linhas do tronco e da perna; a cabeça fica, como em toda criança
    D=r.tela().d;ty=min(y for (x,y) in r.px['torso']);sai=[ty+2,ty+4,ty+6,ty+8,ty+10,ty+13];sobe=lambda y:sum(1 for q in sai if q>y);T=Tela(W,H);xs,ys=r.mao();mx,my=round(xs)-3,round(ys)+sobe(round(ys))
    T.d.update({(x,y+sobe(y)):c for (x,y),c in D.items() if y not in sai and x<=mx+1});g=P.i%4 if an else (P.i//2)%4
    for q in range(-10,4):T.p(mx+1,my+q,'m' if q%4 else 'M')
    mapa(T,CATA[g],mx-2,my-14);mapa(T,['.tt','tTt','.TT'],mx-1,my-1);return T
