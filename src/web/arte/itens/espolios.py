# Ícones 32x32 dos espólios raros de cada hunt, no padrão da folha de itens. Uso: python3 espolios.py [prévia.png]
import sys,math
from PIL import Image
from secundarios import Icone,orbe
def anel():
    i=Icone();i.forma(lambda x,y:6.2**2<=((x-16)**2+((y-18)*1.25)**2)<=9.6**2,'ouro',lambda x,y:.75-.035*(x-8)-.03*(y-12))
    i.forma(lambda x,y:(x-16)**2+(y-9.5)**2<=3.6**2,'sombra',lambda x,y:.95 if (x-15)**2+(y-8.5)**2<1 else .6-.08*(x-14)-.08*(y-8));return i
def idolo():
    i=Icone();i.forma(lambda x,y:abs(x-16)<5.5 and 6<y<27,'madeira',lambda x,y:.7-.06*(x-11)-.008*(y-6))
    i.forma(lambda x,y:abs(x-16)<7 and 25<y<28.5,'madeira',lambda x,y:.35)
    for ex in (13.5,18.5):i.forma(lambda x,y,ex=ex:(x-ex)**2+(y-12)**2<2.2,'verde',lambda x,y:.8)
    i.forma(lambda x,y:abs(x-16)<3 and abs(y-18)<1,'couro',lambda x,y:.1);i.forma(lambda x,y:abs(x-16)<6.5 and abs(y-7)<1.3,'verde',lambda x,y:.55-.04*(x-10));return i
def insignia():
    i=Icone();i.forma(lambda x,y:abs(x-16)<4.5 and 3<y<13 ,'rubro',lambda x,y:.6-.06*(x-12))
    i.forma(lambda x,y:(x-16)**2+(y-19)**2<=8**2,'ouro',lambda x,y:.8-.04*(x-9)-.04*(y-12))
    i.forma(lambda x,y:abs(x-16)+abs(y-19)<4.2,'aco',lambda x,y:.85-.07*(x-13)-.07*(y-16));return i
def nucleo():
    i=orbe('verde');i.mat[19:,:]='';
    i.forma(lambda x,y:(x-16)**2+(y-14)**2<=3.4**2,'gelo',lambda x,y:.9-.1*(x-14)-.1*(y-12));return i
def flauta():
    i=Icone();a=math.radians(-40);ux,uy=math.cos(a),math.sin(a)
    uv=lambda x,y:((x-5)*ux+(y-25)*uy,-(x-5)*uy+(y-25)*ux)
    i.forma(lambda x,y:0<=uv(x,y)[0]<=28 and abs(uv(x,y)[1])<2.2,'madeira',lambda x,y:.65-.14*uv(x,y)[1])
    for t in (1.5,13,25):i.forma(lambda x,y,t=t:t<=uv(x,y)[0]<=t+2 and abs(uv(x,y)[1])<2.7,'ouro',lambda x,y:.7-.12*uv(x,y)[1])
    for t in (6,9,16.5,19.5,22.5):i.forma(lambda x,y,t=t:(uv(x,y)[0]-t)**2+(uv(x,y)[1]+.3)**2<.9,'couro',lambda x,y:.05)
    return i
def olho(iris,branco='papel'):
    i=Icone();i.forma(lambda x,y:((x-16)/11)**2+((y-16)/7.5)**2<=1,branco,lambda x,y:.9-.03*(x-6)-.05*(y-9))
    i.forma(lambda x,y:(x-16)**2+(y-16)**2<=5.6**2,iris,lambda x,y:.75-.07*(x-12)-.07*(y-12))
    i.forma(lambda x,y:(x-16)**2+(y-16)**2<=2.4**2,'sombra',lambda x,y:.05);i.forma(lambda x,y:(x-14)**2+(y-13.6)**2<1.3,'papel',lambda x,y:.99);return i
def ferradura():
    i=Icone();i.forma(lambda x,y:5.6**2<=((x-16)**2+(y-14)**2)<=10.2**2 and not (y>19 and abs(x-16)<5.2) and y<27,'gelo',lambda x,y:.8-.035*(x-6)-.03*(y-4))
    for k in range(5):
        a=math.radians(200+k*35);px,py=16+7.9*math.cos(a),14+7.9*math.sin(a);i.forma(lambda x,y,px=px,py=py:(x-px)**2+(y-py)**2<1,'azul',lambda x,y:.2)
    return i
ITENS=[('anel-de-morvane',anel),('idolo-de-sylvaren',idolo),('insignia-de-vigilmar',insignia),('nucleo-de-ossyr',nucleo),('flauta-do-satiro',flauta),('olho-sepulcral',lambda:olho('roxo')),('ferradura-celeste',ferradura),('olho-do-ciclope',lambda:olho('sol','couro'))]
if __name__=='__main__':
    o=Image.new('RGBA',(32*len(ITENS),32))
    for k,(_,f) in enumerate(ITENS):o.alpha_composite(f().imagem(),(32*k,0))
    o.save('espolios.png')
    if len(sys.argv)>1:
        p=Image.new('RGBA',o.size,(60,54,50,255));p.alpha_composite(o);p.resize((o.width*4,128),Image.NEAREST).save(sys.argv[1])
