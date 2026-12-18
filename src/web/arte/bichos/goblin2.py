"""Goblin de fantasia: corcunda, orelhas compridas, olho em brasa, sorriso de dentes, cutelo enferrujado."""
from pixel import *
PAL=cores({'1':'99e65f','2':'5ac54f','3':'33984b','4':'1e6f50','5':'134c4c','6':'134c4c',
 'e':'ffeb57','E':'ffc825','r':'ff5000','t':'f9e6cf','T':'c7cfdd','m':'571c27','M':'891e2b',
 'p':'e69c69','P':'bf6f4a','o':'ffc825','O':'ed7614',
 'c':'bf6f4a','C':'8a4836','d':'5d2c28','D':'391f21','s':'c7cfdd','S':'92a1b9','x':'657392','X':'424c6e','f':'e07438','F':'c64524','b':'f9e6cf','B':'f6ca9f'})
ID=PAL.ID
CABECA=[
"..............KKKKKKKK............",
"............KK11111122KK..........",
"..........KK1111122222222K........",
".........K111122222222222K........",
"........K11222222222222222K.......",
"KKK.....K122222222222222222K......",
"K11KK..K1222222222222222222K......",
".K121KKK22222222222255555222K.....",
".K12pp2K2222222222255KKKKK522K....",
"..K1pPp2222222222225KeEErK2222KK..",
"..K12pPp322222222222255KK222211222K",
"...K12PP3322222222222222222211112K",
"....KK2P33322222222222223332222KK.",
"......KK3333222222222KKKKKK333K...",
"........K333322222KKKtmtmtmKKK....",
"........K43333222KmmmmmmmmmK......",
".........K4333332KtTKtTKtTKK......",
".........K44333333KKKKKKKK4K......",
"..........K4443333333333344K......",
"...........KK44444444444KK........",
".............KKKKKKKKKKK.........."]
PE=["..KK...","KK33KK.","K3334K.","K34444KK","KK5K5K5K"]
def cutelo(t,mao,ang,L=12,larg=5):
    th=math.radians(ang);d=np.array([math.cos(th),math.sin(th)]);n=np.array([-d[1],d[0]]);m=np.array(mao,float)
    c=t.camada();c.tubo(m-d*4,m+d*1.5,2.2,2.2,['c','C','d'])
    # lâmina: costas retas, fio levemente curvo
    p0=m+d*1.5;pts=[p0-n*1,p0+d*L-n*1,p0+d*(L+1)+n*(larg*.55),p0+d*(L*.5)+n*larg,p0+n*(larg*.8)]
    b=c.poli(pts,'S');k=((c.PX-p0[0])*n[0]+(c.PY-p0[1])*n[1])
    c.a[b&(k>larg*.62)]=ID['s'];c.a[b&(k<.6)]=ID['x']
    for f,g,cor in ((.35,.4,'f'),(.62,.55,'F'),(.8,.3,'f'),(.5,.75,'f')):x,y=p0+d*L*f+n*larg*g;c.put(x,y,cor)
    t.cola(c,'X')
def frame(bob=0,ux=0,hx=0,hy=0,olho=None,mao=(13,-17),cut=-35,mao2=(0,-16),pes=((-4,0),(5,0)),joelho=3,flash=False,giro=0,dx=0):
    t=Tela(pal=PAL);b=bob
    # braço de longe
    c=t.camada();om=(-1+ux,-28+b);co=(-5+ux,-21+b);c.tubo(om,co,4,3.4,['3','4','5']);c.tubo(co,mao2,3.4,3,['3','4','5'])
    c.mapa(['53.','345','.4.'],round(mao2[0])-1,round(mao2[1])-1);t.cola(c,'6')
    # pernas dobradas
    for i,(fx,lv) in enumerate(pes):
        c=t.camada();q=((-4 if i==0 else 2)+ux,-15+b);pe=(fx,-2-lv);jo=((q[0]+pe[0])/2+joelho,(q[1]+pe[1])/2)
        T=['3','4','5'] if i==0 else ['2','3','4']
        c.tubo(q,jo,4.6,3.6,T);c.tubo(jo,pe,3.4,3,T)
        c.mapa(PE,round(fx)-2,-4-round(lv));t.cola(c,'6')
    # tanga rasgada
    c=t.camada();y=b;m=c.poli([(-7+ux,-17+y),(5+ux,-17+y),(6+ux,-9+y),(4+ux,-11+y),(2+ux,-8+y),(0+ux,-11+y),(-2+ux,-8+y),(-4+ux,-11+y),(-7+ux,-9+y)],'C')
    c.a[m&(c.PX<-3+ux)]=ID['d'];c.a[m&(c.PX>2+ux)&(c.PY<-13+y)]=ID['c'];t.cola(c,'D')
    # tronco curvado para frente, com corcunda: colete de couro costurado
    c=t.camada();m=c.poli([(-8+ux,-25+b),(-5+ux,-30+b),(1+ux,-32+b),(7+ux,-30+b),(9+ux,-24+b),(6+ux,-16+b),(-5+ux,-16+b),(-9+ux,-20+b)],'C')
    c.a[m&(c.PX>1+ux)&(c.PY<-23+b)]=ID['c'];c.a[m&(c.PX<-4+ux)]=ID['d'];c.a[m&(c.PY>-18.5+b)]=ID['d']
    for x,y in ((-7,-23),(-7,-20),(-5,-27),(6,-27),(8,-24)):c.put(x+ux,y+b,'D')
    c.mapa(['cC','Cd'],-3+ux,-23+b)
    z=m&(c.PY>-19.5+b)&(c.PY<-17.5+b);c.a[z]=ID['D'];c.mapa(['bB','Bb'],1+ux,-20+b)
    c.linha([(-6+ux,-28+b),(6+ux,-19+b)],'D');c.linha([(-5+ux,-29+b),(7+ux,-20+b)],'d')
    for x,y in ((-2,-25.4),(2,-22.3)):c.put(x+ux,y+b,'s')
    t.cola(c,'D')
    # ombreira de metal com espeto, atrás do queixo
    c=t.camada();m=c.poli([(-4+ux,-29+b),(3+ux,-30+b),(6+ux,-26+b),(5+ux,-22+b),(-3+ux,-23+b)],'S')
    c.a[m&(c.PY<-27.5+b)]=ID['s'];c.a[m&(c.PY>-24+b)]=ID['x']
    c.mapa(['X.','sX','SsX'],-2+ux,-34+b);c.put(-1+ux,-26+b,'f');c.put(3+ux,-24+b,'F');t.cola(c,'X')
    # cabeça, à frente e baixa (corcunda), por cima da ombreira
    c=t.camada();c.mapa(CABECA,-10+ux+hx,-49+b+hy)
    if olho=='dor':c.mapa(['2K2K','22K2'],11+ux+hx,-40+b+hy)
    t.cola(c)
    # braço de perto com o cutelo
    c=t.camada();om=(7+ux,-26+b);co=((om[0]+mao[0])/2+1.5,(om[1]+mao[1])/2+2.5);c.tubo(om,co,4,3.4,['2','3','4']);c.tubo(co,mao,3.4,3,['2','3','4']);t.cola(c,'5')
    cutelo(t,mao,cut)
    c=t.camada();c.mapa(['42.','223','.3.'],round(mao[0])-1,round(mao[1])-1);t.cola(c,'5')
    return finaliza(t,giro,dx=dx,flash='e' if flash else None)
if __name__=='__main__':
    folha([frame(),frame(cut=-120,mao=(9,-27),hx=-1),frame(cut=20,mao=(16,-14),ux=2,hx=2),frame(olho='dor',hx=-2,ux=-2)],8,'/tmp/gob2.png',crop=(30,20,90,88))
