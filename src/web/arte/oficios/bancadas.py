# Bigorna do Ferreiro e mesa da Alquimista (pedido do dono, 23/12/2026): o palco das duas janelas dos ofícios.
# Uso: python3 arte/oficios/bancadas.py [pasta]  → grava arte/entrada/oficio-forja.webp, oficio-alquimia.webp, oficio-encanto.webp e oficio-pecas.webp.
# O fundo é a própria casa do jogador (lateral-arte.js, gerada por arte/lateral/casa.py): a forja de pedra para a bigorna, a janela do
# vale com os frascos para a mesa e o canto violeta, com o círculo de runas, para o altar da Encantadora. Bigorna, toco, mesa e alambique são desenhados aqui com o relevo do kit de ferro e ouro
# (arte/ui/relevo.py), no mesmo tamanho de pixel da casa e do herói: 1 px daqui = 1 px do jogo, mostrado em 2x. Estão em primeiro plano,
# por isso um pouco maiores que a forja do fundo. O fundo escurece para a peça ler na frente; a luz vem do fogo da forja e da lua.
import os,sys,json,base64,io
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(AQUI,'..','ui'))
from relevo import *
WEB=os.path.join(AQUI,'..','..');SAI=os.path.join(WEB,'arte','entrada');PREV=sys.argv[1] if len(sys.argv)>1 else None
W,H=256,124 # palco, em px de arte
def casa():
 s=open(os.path.join(WEB,'lateral-arte.js'),encoding='utf8').read();j=json.loads(s[s.index('=')+1:s.rindex(';')])['cenas']['casa']['arte']
 abre=lambda k:Image.open(io.BytesIO(base64.b64decode(j[k].split(',',1)[1]))).convert('RGBA')
 return {k:abre(k) for k in ('plano','ceu','longe','meio')}
def palco(c,x,ceu=False):
 o=Image.new('RGBA',(W,H),(13,9,14,255))
 if ceu: # o vale pela janela: céu, montes e mata atrás do plano da casa, no mesmo recorte
  for k,y in (('ceu',150-14),('longe',150+52),('meio',150+70)):o.alpha_composite(c[k].crop((x-128,0,x-128+W,c[k].height)),(0,y-150))
 o.alpha_composite(c['plano'].crop((x,150,x+W,150+H)))
 a=np.array(o).astype(float);yy,xx=np.mgrid[0:H,0:W].astype(float)
 # escurece o fundo para a peça ler na frente: mais nas pontas e embaixo, onde ficam os materiais
 k=.62-.20*np.clip(np.abs(xx-W/2)/(W/2),0,1)**1.6-.10*np.clip((yy-70)/54,0,1)
 a[...,:3]*=np.floor(k*16)[...,None]/16;return Image.fromarray(a.clip(0,255).astype(np.uint8))
def sombra(o,cx,y,rx,ry=2.5,f=.55):
 a=np.array(o).astype(float);yy,xx=np.mgrid[0:H,0:W].astype(float);d=((xx-cx)/rx)**2+((yy-y)/ry)**2
 a[...,:3]*=np.where(d<1,1-f*np.clip(1-d,0,1)**.6,1)[...,None];o.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)))
def toco():
 # toco de carvalho de casca grossa, com duas cintas de ferro e raízes no chão: a bigorna assenta nele
 b=Relevo(40,28);b.poligono([(6,3),(34,3),(35,20),(39,27),(1,27),(5,20)],'madeira',alt=4.2,c=4)
 r=np.random.RandomState(5)
 for x in range(7,34,2):b.traco([(x+r.uniform(-.4,.4),5),(x+r.uniform(-.8,.8),25)],.55,mat='madeira',base=2.6+r.uniform(0,1.4),k=.5)
 b.disco(20,4,14.2,'madeira',base=4.4,k=.12,ry=2.2);b.anel(20,4.2,4.5,5.6,'madeira',base=4.8,k=.4);b.anel(20,4.2,9,9.8,'madeira',base=4.8,k=.3)
 for y in (9,18):b.chapa(5,y,30,3,'ferro',alt=5.6,c=1);[b.rebite(x,y+1.5,'ferro',6.2) for x in (9,20,31)]
 im=np.array(b.pinta(ruido=.3,amb=.8,semente=11)).astype(float);ok=im[...,3]>0;im[ok,:3]*=.78
 return Image.fromarray(im.clip(0,255).astype(np.uint8))
def bigorna():
 # bigorna de aço de lado: chifre à esquerda, mesa grossa, cintura e pé largo; fio de ouro na mesa e ponto de luz do fogo
 b=Relevo(76,30)
 b.poligono([(17,2),(64,2),(66,4),(72,4),(72,9),(64,9),(60,12),(16,12),(12,9)],'aco',alt=6,c=2.6)
 b.traco(b.curva((17,5),(7,5.5),(1,9)),4.4,1.1,'aco',base=2.6,k=.8) # chifre
 b.poligono([(26,12),(50,12),(47,19),(29,19)],'ferro',alt=5,c=2)
 b.poligono([(22,19),(54,19),(58,27),(18,27)],'ferro',alt=6,c=2.2)
 b.traco([(18,26.6),(58,26.6)],1.3,mat='ferro',base=6,k=.5)
 b.traco([(17,2.2),(63,2.2)],.75,mat='ouro',base=7.2,k=.6) # fio de ouro na mesa
 for x in (33,43):b.rebite(x,22.5,'ouro',6.6)
 b.disco(60,7,1.4,'aco',base=7,k=.4) # furo do quadrado
 im=b.pinta(ruido=.16,amb=.6,semente=13)
 a=np.array(im).astype(float);a[...,:3]=np.minimum(a[...,:3]*.86,226);yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float);ok=a[...,3]>0
 # o fogo da forja atrás pinta a beira esquerda de laranja
 f=np.clip(1-(xx-6)/30,0,1)*np.clip(1-yy/26,0,1)*.45;a[...,0]=np.where(ok,a[...,0]+f*120,a[...,0]);a[...,1]=np.where(ok,a[...,1]+f*48,a[...,1])
 return Image.fromarray(a.clip(0,255).astype(np.uint8))
def martelo():
 # martelo de forja para a martelada (fica fora do palco; o jogo gira e anima)
 b=Relevo(22,12);b.traco([(3,6),(19,6)],1.3,mat='madeira',base=2,k=.9);b.chapa(14,0,8,12,'ferro',alt=5,c=2);b.traco([(14.5,1),(14.5,11)],.6,mat='ouro',base=5.6,k=.5)
 return b.pinta(ruido=.12,amb=.5,semente=17)
def mesa():
 # mesa de trabalho da Alquimista: tampo grosso, pernas torneadas e travessa; alambique de bronze e vidro, almofariz e livro
 b=Relevo(104,44)
 b.chapa(2,18,100,6,'madeira',alt=5,c=2);b.traco([(3,18.4),(101,18.4)],.7,mat='madeira',base=5.4,k=.5)
 for x in (8,92):
  b.chapa(x,24,6,20,'madeira',alt=4,c=2)
  for y in (28,36):b.disco(x+3,y,3.6,'madeira',base=3.6,k=.5,ry=1.6)
 b.chapa(12,35,80,3,'madeira',alt=3,c=1)
 for x in (6,98):b.rebite(x,21,'bronze',5.6)
 # alambique: caldeira de bronze no fogareiro, pescoço e cano até o frasco da direita
 b.disco(24,11,7.5,'bronze',base=2,k=.8);b.chapa(17,14,15,4,'ferro',alt=4,c=1.4)
 b.traco([(24,4),(24,0.5)],1.7,mat='bronze',base=3,k=.8);b.traco(b.curva((24,1),(32,-2),(40,6)),1.1,.8,'bronze',base=3.2,k=.7)
 # almofariz de pedra e mão de pilão
 b.poligono([(70,11),(80,11),(78,18),(72,18)],'pedra',alt=4,c=1.8);b.traco([(76,13),(81,4)],1.1,mat='madeira',base=4,k=.6)
 # livro aberto
 b.poligono([(84,15),(91,13),(98,15),(98,18),(84,18)],'osso',alt=2.4,c=1);b.traco([(91,13.4),(91,17.6)],.5,mat='couro',base=2.6,k=.3)
 im=b.pinta(ruido=.2,amb=.65,semente=19)
 a=np.array(im).astype(float);yy,xx=np.mgrid[0:44,0:104].astype(float);ok=a[...,3]>0
 # luar da janela por trás: fio frio no alto; brasa do fogareiro embaixo da caldeira
 f=np.clip(1-yy/14,0,1)*.28;a[...,2]=np.where(ok,a[...,2]+f*90,a[...,2]);a[...,1]=np.where(ok,a[...,1]+f*30,a[...,1])
 g=(np.abs(xx-24)<6)&(np.abs(yy-15.5)<1.2)&ok;a[g,:3]=[[255,120,40]] if False else a[g,:3]*.4+np.array([255,130,50])*.6
 return Image.fromarray(a.clip(0,255).astype(np.uint8))
def altar():
 # altar da Encantadora: bloco de pedra lavrada, tampo com o círculo de runas violeta embutido e cantos de ouro velho
 b=Relevo(52,40);b.poligono([(4,8),(48,8),(46,34),(50,39),(2,39),(6,34)],'pedra',alt=5,c=3)
 b.chapa(1,4,50,6,'pedra',alt=6.4,c=2);b.traco([(2,4.4),(50,4.4)],.7,mat='ouro',base=7,k=.5)
 b.anel(26,22,7,9.5,'violeta',base=5.4,k=.6);b.disco(26,22,6.2,'violeta',base=4.2,k=.3,brilho=.12)
 for a_ in range(0,360,45):
  import math as _m;b.disco(26+_m.cos(_m.radians(a_))*11.5,22+_m.sin(_m.radians(a_))*11.5,1.1,'violeta',base=5.6,k=.5,brilho=.1)
 for x in (6,46):b.disco(x,8,2.1,'ouro',base=7.4,k=.7)
 im=np.array(b.pinta(ruido=.26,amb=.7,semente=29)).astype(float);ok=im[...,3]>0;yy,xx=np.mgrid[0:40,0:52].astype(float)
 g=np.clip(1-np.hypot(xx-26,yy-22)/14,0,1)*.5;im[...,0]=np.where(ok,im[...,0]+g*60,im[...,0]);im[...,2]=np.where(ok,im[...,2]+g*120,im[...,2])
 return Image.fromarray(im.clip(0,255).astype(np.uint8))
def pedestal():
 # pedestal baixo para o selo, ao lado do altar
 b=Relevo(26,16);b.chapa(2,3,22,13,'pedra',alt=4,c=2);b.chapa(0,0,26,4,'pedra',alt=5,c=1.4);b.traco([(1,.6),(25,.6)],.5,mat='ouro',base=5.6,k=.4)
 return b.pinta(ruido=.24,amb=.7,semente=31)
def encanto(c):
 o=palco(c,470,ceu=True)
 sombra(o,128,121,30,3,.6);sombra(o,81,121,14,2,.5);o.alpha_composite(altar(),(128-26,H-41));o.alpha_composite(pedestal(),(81-13,H-17))
 return o
def vidro(w,h,cor,nivel):
 # frasco de vidro com o líquido aceso por dentro (o mesmo jeito dos frascos da casa)
 b=Relevo(w,h);cx=w/2;b.disco(cx,h-w/2,w/2-.5,'aco',base=1,k=.5);b.chapa(cx-1.5,0,3,h-w+2,'aco',alt=1.6,c=1)
 im=np.array(b.pinta(ruido=0,amb=.3,semente=23)).astype(float);yy,xx=np.mgrid[0:h,0:w].astype(float);ok=im[...,3]>0
 liq=ok&(yy>h-nivel)&(np.hypot(xx-cx,yy-(h-w/2))<w/2-1.2);c=np.array(cor,float);l=np.clip(1-(yy-(h-nivel))/nivel,0,1)
 im[liq,:3]=(c*(.55+.6*l[liq,None])).clip(0,255);im[ok&~liq,:3]=im[ok&~liq,:3]*.55+np.array([60,80,110])*.25
 im[ok&(xx<cx-1)&(yy>h-w+2)&(yy<h-w/2),:3]+=40;return Image.fromarray(im.clip(0,255).astype(np.uint8))
def forja(c):
 o=palco(c,150)
 sombra(o,128,121,40,3,.6);t=toco();o.alpha_composite(t,(128-20,H-29))
 a=bigorna();o.alpha_composite(a,(128-38,H-29-26))
 return o
def alquimia(c):
 o=palco(c,330,ceu=True)
 sombra(o,128,121,56,3,.6);m=mesa();o.alpha_composite(m,(128-52,H-45))
 for x,cor,n,w,h in ((-38,(120,230,255),7,9,14),(42,(220,120,255),6,8,13)):o.alpha_composite(vidro(w,h,cor,n),(128+x-w//2,H-45+18-h))
 return o
def pecas():
 # folha das peças soltas: martelo (0,0,22,12) e frasco da Poeira vazio e cheio (24,0,10,16) e (36,0,10,16)
 f=Image.new('RGBA',(48,16),(0,0,0,0));f.alpha_composite(martelo(),(0,2));f.alpha_composite(vidro(10,16,(80,120,230),2),(24,0));f.alpha_composite(vidro(10,16,(150,110,255),11),(36,0));return f
def grava(nome,im):
 im.save(os.path.join(SAI,'oficio-'+nome+'.webp'),lossless=True,quality=100,method=6)
 if PREV:amplia(im,3).save(os.path.join(PREV,'oficio-'+nome+'.png'))
if __name__=='__main__':
 c=casa()
 for n,f in (('forja',lambda:forja(c)),('alquimia',lambda:alquimia(c)),('encanto',lambda:encanto(c)),('pecas',pecas)):grava(n,f())
 print('ok',[(n,os.path.getsize(os.path.join(SAI,'oficio-'+n+'.webp'))) for n in ('forja','alquimia','encanto','pecas')])
