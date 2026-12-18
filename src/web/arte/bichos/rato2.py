"""Ratazana: rato gigante de esgoto, corcunda, pelo eriçado, olho vermelho e dentes à mostra."""
from pixel import *
PAL=cores({'1':'b4b4b4','2':'858585','3':'5d5d5d','4':'3d3d3d','5':'272727','b':'c7cfdd','c':'92a1b9',
 'p':'f68187','q':'c85086','r':'622461','y':'ffeb57','Y':'edab50','m':'571c27','M':'891e2b',
 'Q':'ff0040','R':'c42430','W':'ffffff','w':'f9e6cf','v':'c7cfdd'})
ID=PAL.ID
PELO=['1','2','3','4','5']
def frame(bob=0,bx=0,hx=0,hy=0,boca=0,rabo=0,olho='aberto',pernas=((8,0),(5,0),(-9,0),(-12,0)),corcunda=0,flash=False):
    t=Tela(pal=PAL);b=bob
    # rabo de escamas, atrás de tudo
    c=t.camada();pts=[]
    p0,p1,p2=(-17+bx,-9+b),(-30+bx,-20+b+rabo*3),(-44+bx+rabo*2,-4+b-rabo)
    for i in range(24):
        u=i/23;x=(1-u)**2*p0[0]+2*(1-u)*u*p1[0]+u*u*p2[0];y=(1-u)**2*p0[1]+2*(1-u)*u*p1[1]+u*u*p2[1];pts.append((x,y))
    for i,(x,y) in enumerate(pts):
        w=3 if i<8 else 2 if i<17 else 1
        for k in range(w):c.put(x,y+k-(w>2),'r' if k==w-1 and w>1 else ('q' if (i//2)%2 else 'p'))
    t.cola(c)
    # pernas de longe
    for (fx,fy),q,T in (((pernas[1]),(5+bx,-9+b),('3','4','5')),((pernas[3]),(-11+bx,-10+b),('3','4','5'))):
        c=t.camada();c.tubo(q,(fx+bx,-2-fy),4,3,T);c.mapa(['5454','w5w5'],round(fx+bx)-1,-2-round(fy),);t.cola(c,'5')
    # corpo corcunda
    c=t.camada()
    c.esfera(-5+bx,-14+b-corcunda,15,11.5,PELO,cortes=(.8,.55,.2,-.2))
    c.esfera(7+bx,-11+b,9,8,PELO,cortes=(.8,.55,.2,-.2),so_vazio=True)
    m=c.a>0
    # barriga mais clara
    bar=m&(c.PY>-6+b)&(c.PX>-12+bx);c.a[bar]=ID['c'];c.a[bar&(c.PY>-4+b)&(c.PX>-6+bx)]=ID['b']
    # cicatriz no ombro
    c.linha([(2+bx,-17+b),(6+bx,-13+b)],'b')
    t.cola(c,'5')
    # pelo eriçado no lombo
    c=t.camada()
    for i,x in enumerate(range(-18,6,3)):
        X=x+bx;Y=-14+b-corcunda-11.5*math.sqrt(max(0,1-((x+5)/15)**2))
        c.poli([(X-1.5,Y+2),(X-3.5,Y-2.5-(i%2)),(X+1.5,Y+1.5)],'3' if i%2 else '4')
    t.cola(c,'5')
    # coxa de trás
    c=t.camada();c.esfera(-11+bx,-8+b,7,6.5,PELO,cortes=(.8,.5,.15,-.2));t.cola(c,None)
    # linha da coxa só embaixo
    c=t.camada();c.linha([(-16+bx,-5+b),(-14+bx,-3+b),(-9+bx,-2.5+b)],'4');t.cola(c,None)
    # pernas de perto, com garras
    for (fx,fy),q in (((pernas[0]),(9+bx,-8+b)),((pernas[2]),(-9+bx,-5+b))):
        c=t.camada();c.tubo(q,(fx+bx,-2-fy),4.6,3.4,('1','2','3'));c.mapa(['42424','w4w4w'],round(fx+bx)-2,-2-round(fy));t.cola(c,'5')
    # orelha de longe
    c=t.camada();c.esfera(11+hx+bx,-20+hy+b,2.8,3.2,['3','4']);t.cola(c,'5')
    # cabeça em cunha, focinho comprido
    c=t.camada();X=hx+bx;Y=hy+b
    c.esfera(15+X,-12+Y,7.5,6.5,PELO,cortes=(.78,.5,.15,-.2),rot=.35)
    m=c.poli([(17+X,-17+Y),(29+X,-10+Y),(28.5+X,-8+Y-boca*.4),(18+X,-6.5+Y)],'2')
    c.linha([(18+X,-16.5+Y),(28+X,-10.5+Y)],'1');c.a[m&(c.PY>-8.5+Y)]=ID['3']
    # nariz
    c.mapa(['p1p','p2p'.replace('q','2')] if 0 else ['11','23'],28+round(X),-11+round(Y)) if 0 else None
    c.put(29+X,-10+Y,'p');c.put(30+X,-10+Y,'q');c.put(29+X,-9+Y,'q');c.put(30+X,-9+Y,'r')
    # boca: dentes amarelos compridos; aberta no ataque
    if boca:
        c.poli([(18+X,-7+Y),(28+X,-8+Y),(27+X,-4+Y+boca),(19+X,-4+Y)],'m');c.linha([(19+X,-5+Y),(26+X,-5.5+Y+boca*.6)],'M')
        c.poli([(18+X,-4.6+Y),(26+X,-4.6+Y+boca),(25+X,-2+Y+boca),(19+X,-3+Y)],'3')
    c.mapa(['yy','12','12','.2'],26+round(X),-9+round(Y),) if 0 else None
    for dx,dy,cc in ((26,-8,'y'),(27,-8,'y'),(26,-7,'y'),(27,-7,'Y'),(26,-6,'y'),(27,-6,'Y'),(26,-5,'Y')):c.put(dx+X,dy+Y+(boca*.3 if dy>-6 else 0),cc)
    t.cola(c,'5')
    # olho vermelho com sobrancelha
    c=t.camada();X=hx+bx;Y=hy+b
    if olho=='aberto':c.mapa(['555.','QQRW','RRR.'],17+round(X),-15+round(Y))
    else:c.mapa(['555','KKK'],18+round(X),-14+round(Y))
    for (x,y),k in zip([(18,-15),(19,-15)],'55'):pass
    t.cola(c,None)
    # orelha de perto, rasgada
    c=t.camada();c.esfera(9+hx+bx,-18.5+hy+b,2.8,3.4,['1','2','3']);c.esfera(9.3+hx+bx,-18.2+hy+b,1.6,2.2,['q','r','r']);c.put(8+hx+bx,-21+hy+b,'3');c.put(7+hx+bx,-22+hy+b,'.') if 0 else None
    t.cola(c)
    finaliza(t)
    # bigodes finos sem contorno
    X=hx+bx;Y=hy+b
    for y0,y1 in ((-10,-12),(-9,-8)):t.linha([(31+X,y0+Y),(34+X,y1+Y)],'v')
    if flash:t.tinge('W')
    return t
if __name__=='__main__':
    folha([frame(),frame(boca=2,hx=3,bx=1,hy=1),frame(olho='fechado',rabo=1,corcunda=1)],7,'/tmp/rato2.png',crop=(6,48,96,90))
