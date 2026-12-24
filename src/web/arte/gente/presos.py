"""Quem se resgata nas rupturas do 10 ao 50 (24/12/2026): limpador do esgoto, caçadora, escultor, barda, gladiador, barqueiro e astrônoma.
Corpo e fôlego do Arqueiro (heroi.py), com a roupa, a cabeça e o ofício de cada um. 'faz' é preso: as duas mãos na grade da gaiola. 'anda' é correndo para a saída."""
from heroi import *
from heroi import _ps
from vulto import mapa
B=_ps.BRACO
rig=lambda l,m:[''.join(m.get(c,RIG.get(c,c)) for c in r) for r in l]
def monta_(P,perto,longe,pele=None,tira=()):
    """tira o arco e a capa do Arqueiro, põe a manga nova e, preso, as duas mãos na grade"""
    r=Arqueiro(P);r.tira('corda','arco','aljava','orelha','capa',*tira);pe=pele or {}
    A=dict(perto,**{k:v for k,v in pe.items() if k in 'SstH'});L=dict(longe,**{k:v for k,v in pe.items() if k in 'SstH'})
    r.tom('braco_perto antebraco_perto',A);r.tom('braco_longe antebraco_longe',L);r.tom('mao_perto mao_longe pescoco cabeca',pe)
    if P.modo=='faz':
        k=1 if P.k in(9,10) else 0                                   # sacode a grade uma vez a cada fôlego
        for n in('braco_longe','antebraco_longe','mao_longe'):x,y,R=B['mira'][n];r.poe(n,rig(R,L),x-(3 if n!='braco_longe' else 1)-k,y+1,'torso',{'braco_longe':4.7,'antebraco_longe':4.8,'mao_longe':24.5}[n])
        for n in('braco_perto','antebraco_perto','mao_perto'):x,y,R=B['encaixa'][n];r.poe(n,rig(R,A),x+(0 if n=='braco_perto' else 5)-k,y+(1 if n!='braco_perto' else 0),'torso',{'braco_perto':22,'antebraco_perto':25,'mao_perto':26}[n])
        r.poe('antebraco_liga',rig(['SSLLl','sSLLlm','.ttmm.'],A),42-k,54,'torso',24.9)
    elif P.modo=='parado':
        for n in('braco_longe','antebraco_longe','mao_longe'):x,y,R=B['caido'][n];r.poe(n,rig(R,L),x,y,'torso',{'braco_longe':4.7,'antebraco_longe':4.8,'mao_longe':5.2}[n])      # sem o arco, o braço de longe descansa
    return r
def perna(r,cp,cl,bp,bl):
    r.tom('coxa_perto',dict(zip('ABC',cp)));r.tom('coxa_longe',dict(zip('ABC',cl)));r.tom('bota_perto',dict(zip('Llm',bp)));r.tom('bota_longe',dict(zip('LlmM',bl)))
def limpador(P):
    """Limpador do Esgoto: capa de oleado amarela, chapéu de chuva com a vela na aba, bigode grisalho, botas até o joelho e o escovão nas costas."""
    r=monta_(P,dict(G='Y',g='A',D='o',q='r',L='1',l='1',m='5'),dict(G='A',g='o',D='o',q='r',L='1',l='5',m='5'),dict(S='t',s='T',t='m',d='M'),('lenco','cabelo_tras','cabelo'))
    r.poe('torso',['oAYYAorAAoo','oAYYAorAAoo','oAYYAoYAAoo','oAYAAorAAor','oAYAAorAAor','.oAAAoYAor.','.oAAAorAor.','.oAAAorAor.','.oAAAoYAor.'],42,48);r.poe('cinto',['B11Y1115B','B11Y1115.'],43,57,'cinto')
    r.poe('quadril',['oAYYAorAAAoo','oAYYAorAAAoo','oAYAAoorAAoo','oAYAAo.rAAoo','rooooo.roooo'],42,58,'quadril');perna(r,'bnN','nNP','215','1155')
    r.poe('gola',['.oYYYAAAo...','.rAAAooor...'],42,46,'torso',15)
    r.tom('olho_perto',dict(K='K',w='g',W='W',D='B',G='m',s='T'));r.tom('olho_longe',dict(K='K',D='B',G='m',s='T'))
    r.poe('bigode',['.gllg.','gl.lg.'],47,45,'cabeca',19.5);r.poe('nuca',['bcggT','bcgTT','bcgmT','.bcgT','.bccm','..bc.'],42,41,'cabeca',20)
    r.poe('chapeu',['....AYYYYA....','...oAYYYAAo...','..rAYAAAAAoo..','..5555Y55555..','.oAYYAAAAAAAoo','oAAAoorrrrrrrr','AAoor.........','Aoo...........','oo............'],38,34,'cabeca',23);r.poe('vela',['.O.','.y.','.C.','.C.','111'],50,33+(P.ar==1),'cabeca',23.2)
    dx,dy=r.d('torso');T=Tela(W,H);x,y=36+dx+r.DX,38+dy+r.DY;T.traco([(x-2,y-6),(x+3,y+24)],[2,2],lambda f,k:'M' if k<0 else 'T' if int(f*13)%4 else 'm');mapa(T,['WlWlWlg','lWlWlgl','mTTTTmM','BmmmmMB'],x-6,y-10);r.livre('escovao',1,T);return r.tela()
def cacadora(P):
    """Caçadora do Bosque: pele de lobo sobre os ombros com o focinho por capuz, trança loira, colete de couro e faca na coxa."""
    r=monta_(P,dict(G='H',g='i',D='i',q='I',L='m',l='M',m='B'),dict(G='i',g='i',D='I',q='I',L='M',l='B',m='B'),None,('lenco','cabelo_tras'))
    r.poe('torso',['BmTTmBmTTmB','BmTTmBmTTmB','BmTTYBmTTmB','MmTTmYmTmmB','MmTmmBYTmMB','.MmmYBmmMB.','.MmmmYmmMB.','.MmmmBmmMB.','.MmmmBmmMB.'],42,48);r.poe('cinto',['BMMMYYMMB','BMMMYoMB.'],43,57,'cinto')
    r.poe('quadril',['iHHhHiHHHiiI','iHHhHiiHHHiI','iHHHiiIiHHiI','.iHHiI.iHHI.'],42,58,'quadril');perna(r,'mMB','MBB','cbn','nnNN');r.poe('faca',['YoY','.T.','.m.','.lg','.Wg','.l.'],41,59,'quadril',12.6)
    r.poe('manto',['...glWlgWlgc..','..cgWlglgWlgc.','.cglWlgcglWlgc','bcglgcbnbcglgb','bcgcbn...bcgb.','.bcb......bc..','..b...........'],37,46,'torso',22.5)
    r.tom('cabelo',dict(a='Y',b='A',c='o',d='m'));r.tom('olho_perto olho_longe',dict(K='K',D='i',G='h'))
    r.poe('pele_de_lobo',['....cb...cb.....','...cggb.cggb....','...cglgcglgcc...','..cgllllllggcc..','..cglllYKllllgcK','.cgllllllllllglK','.cglllggcWgWgWc.','cggllc..W..W....','cglgc...........','cgggc...........','bcgc............','.bgc............'],38,30,'cabeca',23)
    dx,dy=r.d('cabeca');T=Tela(W,H);x,y=42+dx+r.DX,45+dy+r.DY;c=(0,0,1,1,1,1,0,0)[int(P.onda*8)%8];b=2 if P.modo=='anda' else 0
    for j in range(14):
        d=round(j/13*(c+b));w=4 if j<9 else 3 if j<12 else 2
        for i in range(w):T.p(x-d+i-2,y+j,'o' if (i+j)%3==0 else 'Y' if i<2 else 'A')
        if j==11:
            for i in range(w):T.p(x-d+i-2,y+j,'R')
    r.livre('tranca',22.7,T);return r.tela()
def escultor(P):
    """Escultor: velho forte de barba branca, faixa vermelha na testa, avental de couro escuro sujo de pó, a marreta nas costas e o cinzel atrás da orelha."""
    r=monta_(P,dict(G='l',g='g',D='c',q='b',L='t',l='T',m='m'),dict(G='g',g='c',D='b',q='n',L='T',l='m',m='M'),dict(S='t',s='T',t='m',d='M'),('lenco','cabelo_tras'))
    r.poe('torso',['cglBmmmBggc','cgWBMmMBlgc','cglBmMMMBgb','cgBMmMMMMBb','cBMmMMMMMBB','.BMmMMMMBB.','.BMMClMMBB.','.BMlWCMMBB.','.BMMlMMMBB.'],42,48);r.poe('cinto',['BTTTTTTTB','BTTYYTTT.'],43,57,'cinto')
    r.poe('quadril',['BMmMMMMMMMBB','BMmMMMlMMMBB','BMmMMMMClMBB','BMMMMMMMCMBB','BMMMMMMMMBB.','.BMMMMMMMBB.','.BMMBMMBMBB.','..BMB.BMBB..'],42,58,'quadril');perna(r,'32n','21N','TmM','mMBB')
    dx,dy=r.d('torso');T=Tela(W,H);x,y=37+dx+r.DX,41+dy+r.DY;T.traco([(x-1,y-1),(x+4,y+21)],[2,2],lambda f,k:'M' if k<0 else 'T' if int(f*11)%4 else 'm');mapa(T,['.4llll4l4.','34ll4l4443','3444443433','2334333322','.22322222.'],x-6,y-6);r.livre('marreta',.9,T)
    r.poe('cabeca',['.......ttttttt','.......tttttTt','...cggttttttTt','...cglttttTTt.','...cggggttttgg','...ccglggggggl','....cglgglggll','....cgggllggg.','.....cgglggg..','.....ccglgg...','......ccgg....','.......cc.....'],39,40,'cabeca');r.tom('olho_perto',dict(K='K',w='g',W='W',D='X',G='u',s='T'));r.tom('olho_longe',dict(K='K',D='X',G='u',s='T'))
    r.poe('cabelo',['....bcccb....','..bccgggccb..','.bcggcggggccb','.vRRReRRRRRRv','.vvRRRRRRRRvv','vRvcg........','RvbccT.......','.vbccT.......','..bcc........'],40,35,'cabeca',20);r.poe('cinzel',['l..','ll.','.lY','..T'],38,38,'cabeca',20.4);return r.tela()
def barda(P):
    """Barda: cabelo cor de cobre em ondas, chapéu de aba larga com pena, corpete vinho com fitas e o alaúde nas costas."""
    r=monta_(P,dict(G='C',g='L',D='t',q='T',L='f',l='D',m='d'),dict(G='L',g='t',D='T',q='m',L='D',l='d',m='d'),None,('lenco','cabelo_tras'))
    r.poe('torso',['CLCSSSSLCCt','LRRSSsSRRLt','vRReSseRRvt','vReRYYReRvv','vReRRRReRv.','.vReYYeRv..','.vReRReRv..','.vReYYeRv..','.vRRRRRRv..'],42,48);r.poe('cinto',['oYYYYYYAo','oYyYYYAo.'],43,57,'cinto')
    r.poe('quadril',['dDfFfDfFfDdd','dDfFfDDfFfDd','DfFffDDffFfD','DfFffDdDfFfD','DffFfd.DffFD','YoYYo..oYYoY'],42,58,'quadril');perna(r,'CLt','LtT','vVV','VVVV')
    r.tom('cabelo',dict(a='G',b='r',c='s',d='V'));r.tom('olho_perto olho_longe',dict(K='K',D='D',G='F'))
    dx,dy=r.d('cabeca');T=Tela(W,H);x,y=41+dx+r.DX,42+dy+r.DY;c=(0,0,1,1,1,1,0,0)[int(P.onda*8)%8];b=2 if P.modo=='anda' else 0
    for j in range(17):
        d=round(j/16*(c+b)+1.3*math.sin(j*.75));w=5 if j<8 else 4 if j<13 else 3 if j<16 else 2
        for i in range(w):T.p(x-d+i-2,y+j,'V' if i==w-1 else 'G' if i<2 and j%5<3 else 'r')
    r.livre('ondas',16.5,T)
    r.poe('chapeu',['.....vRRRv......','....vReRRRv.....','....vRRRRRv.....','....YyYYYYY.....','.vvRRRRRRRRRRv..','vRReRRRRRRRRRRRv','.vvvvVVVVVVvvvv.'],38,32,'cabeca',23);dx,dy=r.d('cabeca');T=Tela(W,H);a=P.ar;hx,hy=43+dx+r.DX,34+dy+r.DY;T.traco([(hx,hy+1),(hx-4,hy-3),(hx-9,hy-2+(a>1))],[1.4,3,1.2],lambda f,d:'l' if d>.2 else 'W');r.livre('pena',23.2,T)
    dx,dy=r.d('torso');T=Tela(W,H);x,y=35+dx+r.DX,52+dy+r.DY;T.traco([(x-2,y-4),(x-8,y-17)],[3.4,2.6],lambda f,d:'B' if d>.25 else 'T' if d<-.3 else 'm');T.bola((x,y+2),6.4,lambda u,w:'V' if u*u+w*w>.8 else 'r' if u<-.2 else 'G' if w<0 else 'r',ry=7.4);T.bola((x-1,y+1),2,'K');mapa(T,['BmT','YmY','YBY'],x-10,y-20);[T.p(x-1-round(q*.42)+(0 if q>0 else 0),y+4-q,'C' if q%2 else 'L') for q in range(-1,17)];r.livre('alaude',.8,T);return r.tela()
def gladiador(P):
    """Gladiador Cativo: peito nu com cicatriz, elmo de bronze de crista curta, uma manga de escamas, saiote de tiras e a corrente partida no pulso."""
    r=monta_(P,dict(G='t',g='T',D='T',q='m',L='Y',l='o',m='m'),dict(G='T',g='T',D='m',q='M',L='o',l='m',m='M'),dict(S='t',s='T',t='m',d='M'),('lenco','cabelo_tras','cabelo'))
    r.poe('torso',['TLtttTtttTm','TLtttTLttTm','TttLtTtttTm','mTttTTTtTmM','mTtttTttTmM','.mTtTTtTm..','.mTttTtTm..','.mTtTTtTm..','.mTttTtTm..'],42,48);r.poe('cicatriz',['m...','.m..','..m.','...m'],43,49,'torso',12.3);r.poe('cinto',['BoYYyYYoB','BoYYyYoB.'],43,57,'cinto')
    r.poe('quadril',['BvRvBvRvBvRB','BvRvBvRvBvRB','BvRvBvRvBvRB','.YoY.YoY.YoY'],42,58,'quadril');perna(r,'tTm','TmM','YoM','omMB')
    r.poe('correia',['MB.......','.MB......','..mB.....','...MB....','....mB...','.....MB..','......mB.'],42,48,'torso',12.5)
    r.poe('ombreira',['.oYYYo..','oYyYYoM.','oYYooYoM','YoYoYoYM','.YoYoYM.','.oYoYM..'],36,46,'torso',22.6);r.tom('olho_perto',dict(K='K',w='g',W='W',D='B',G='B',s='T'));r.tom('olho_longe',dict(K='K',D='B',G='B',s='T'))
    r.poe('elmo',['...eRRRRRe....','..eRReRReRRe..','..vRvvRvvRvR..','...oYyyYYYo...','..oYyyYYYYYo..','..oYYYYYYYYYoM','.MoooooooooooM','.oYYo.........','.oYYo.........','.oYYYo........','..oYYo........','...oo.........'],39,34,'cabeca',23)
    r.poe('dentro_do_elmo',['BMT','BMT','BmT','.MT','..m'],44,42,'cabeca',20)
    T=Tela(W,H);x,y=r.mao('perto');x,y=round(x),round(y);dx=1 if P.ar==1 else 0
    for j,c in enumerate('gcgcg'):T.p(x-1+(j%2)+(dx if j>2 else 0),y+2+j,c)
    r.livre('corrente',26.5,T);return r.tela()
def barqueiro(P):
    """Barqueiro: capuz azul de lona, barba cinza comprida, corda na cintura, lampião na cinta e o remo nas costas, mais alto que ele."""
    r=monta_(P,dict(G='c',g='b',D='n',q='N',L='b',l='n',m='N'),dict(G='b',g='n',D='N',q='P',L='n',l='N',m='N'),dict(S='t',s='T',t='m',d='M'),('lenco','cabelo_tras','cabelo'))
    r.poe('torso',['nbccbnbcbnN','nbccbnbccbn','nbccbnbccbn','nbcbbnbcbbn','nbcbbnbcbnN','.nbbbnbbnN.','.nbbbnbbnN.','.nbbbnbbnN.','.nbbbnbbnN.'],42,48);r.poe('cinto',['TaTaTaTaT','aTaTaTaT.'],43,57,'cinto')
    r.poe('quadril',['nbccbnbccbnN','nbccbnbccbnN','nbcbbnbcbbnN','nbcbbnbcbbnN','nbcbbnNbcbnN','nbbbnN.nbbnN','cn.bn..nb.cn'],42,58,'quadril');perna(r,'nNP','NPP','mMB','MBBK')
    r.poe('cabeca',['.......ttttttt','.......tttttTt','...BMmtttttTtt','...BgcttttTTt.','...cglggttttgg','...cgllgglggll','...bcgllllllgg','....cgglllggc.','....bcggllgc..','.....cgglgc...','.....bcggc....','......bcg.....'],39,40,'cabeca',22.4);r.z['olho_perto']=r.z['olho_longe']=22.5;r.tom('olho_perto',dict(K='K',w='g',W='W',D='i',G='H',s='T'));r.tom('olho_longe',dict(K='K',D='i',G='H',s='T'))
    r.poe('capuz',['.....bccgb....','...bccggggcb..','..bccggggccccb','.nbccgccbbnnNb','.nbccbnNNNN...','nbccbnN.......','nbccbN........','nbccbnN.......','.nbccbnN......','.nbbccbbn.....','..nnbbbcbbn...'],37,35,'cabeca',23)
    r.poe('lampiao',['.K.','KYK','YyY','YWY','KYK'],52,59+(P.ar==1),'quadril',13.4)
    dx,dy=r.d('torso');T=Tela(W,H);x,y=36+dx+r.DX,36+dy+r.DY;T.traco([(x-4,y+1),(x+4,y+29)],[2.2,2.2],lambda f,k:'M' if k<0 else 'T' if int(f*17)%5 else 'm');mapa(T,['.mTTTM..','.mTtTmM.','.mTtTmM.','.mTTTmM.','.mTtTmMB','..mTTmMB','..mTtmMB','..uUUuX.','..mTTmM.','...mTmM.','...mTM..'],x-9,y-9);r.livre('remo',.7,T);return r.tela()
def astronoma(P):
    """Astrônoma: túnica azul-noite com estrelas de fio de ouro, cabelo prateado em coque com dois pentes de lua, mecha solta na nuca e a esfera de latão na cintura."""
    r=monta_(P,dict(G='U',g='u',D='X',q='x',L='Y',l='o',m='m'),dict(G='u',g='X',D='x',q='N',L='o',l='m',m='m'),dict(S='L',s='t',t='T',d='m'),('lenco','cabelo_tras'))
    r.poe('torso',['xXuUYCYUuXx','xXuYuCuYuXx','xXuUuYuUuXx','xXuYXuXuUXx','xXuUuXuuuXx','.xXuUXuYXx.','.xXYuXuuXx.','.xXuuXuuXx.','.xXuUXuuXx.'],42,48);r.poe('cinto',['oYYYyYYYo','oYYYyYYo.'],43,57,'cinto')
    r.poe('quadril',['xXuUuXuUuuXx','xXuYuXuUuYXx','xXuUuXXuUuXx','xXuUuXxuuYXx','xXYuuXxXuuXx','xXuuuXxXuuXx','oYYYYo.oYYYo'],42,58,'quadril');perna(r,'uXx','XxN','cbn','nnNN')
    r.tom('cabelo',dict(a='W',b='l',c='g',d='c'));r.poe('mecha',['cglg','bcgl','.bcg','..bc'],42,44,'cabeca',20);r.tom('olho_perto olho_longe',dict(K='n',D='u',G='U'))
    r.poe('coque',['..glWl..','.glWWWl.','gYlWWlg.','cglWlgc.','.cggcc..'],37,34,'cabeca',22.9);r.poe('luas',['.yY','yY.','yY.','.yY'],44,33,'cabeca',23.1)
    T=Tela(W,H);dx,dy=r.d('quadril');x,y=54+dx+r.DX,60+dy+r.DY+(P.ar==1);T.bola((x,y+3),3.6,lambda u,w:'m' if u*u+w*w>.72 else 'y' if u+w<-.4 else 'Y' if u+w<.5 else 'o',ry=3.6);[T.p(x+i,y+3+(1 if i%2 else 0),'m') for i in range(-3,4)];T.p(x,y-2,'o');T.p(x,y-1,'o');r.livre('esfera',13.4,T);return r.tela()
PRESOS=dict(limpador=limpador,cacadora=cacadora,escultor=escultor,barda=barda,gladiador=gladiador,barqueiro=barqueiro,astronoma=astronoma)
