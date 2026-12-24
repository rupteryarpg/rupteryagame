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
CHAO=57 # primeira linha de tábua na imagem do chão da casa (pé do palco da Encantadora)
def casa():
 s=open(os.path.join(WEB,'lateral-arte.js'),encoding='utf8').read();j=json.loads(s[s.index('=')+1:s.rindex(';')])['cenas']['casa']['arte']
 abre=lambda k:Image.open(io.BytesIO(base64.b64decode(j[k].split(',',1)[1]))).convert('RGBA')
 return {k:abre(k) for k in ('plano','ceu','longe','meio','chao')}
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
# ─── Encantadora (24/12/2026): palco maior, 320 × 184, com a peça grande no centro e quatro pedras de runa em volta ───
# As pedras são os bônus: acende uma no Comum e as quatro no Lendário. As de cima pendem da viga por correntes; as de baixo ficam no chão.
EW,EH=320,184
RUNAS=[(58,122),(97,64),(223,64),(262,122)] # centro da cava de cada pedra, na ordem em que acendem (oficios.js → BANCA.encanto.runas)
def clareia(im,cx,cy,r,cor,f):
 a=np.array(im).astype(float);yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float);g=np.floor(np.clip(1-np.hypot((xx-cx),(yy-cy)*1.1)/r,0,1)**1.4*7)/7*f
 a[...,:3]+=g[...,None]*np.array(cor,float);return Image.fromarray(a.clip(0,255).astype(np.uint8))
def altar():
 # altar de pedra lavrada em dois degraus: tampo com fio de ouro, círculo de runas violeta na frente e dois cristais nas quinas
 b=Relevo(88,54);b.poligono([(10,12),(78,12),(75,44),(82,50),(6,50),(13,44)],'pedra',alt=6,c=3.4)
 b.chapa(2,47,84,7,'pedra',alt=7,c=2);b.chapa(4,5,80,8,'pedra',alt=8,c=2.4);b.traco([(5,5.4),(83,5.4)],.7,mat='ouro',base=8.6,k=.5);b.traco([(12,13.4),(76,13.4)],.5,mat='ouro',base=6.6,k=.4)
 for x in (22,66): # colunelos lavrados dos lados do círculo
  b.chapa(x-4,16,8,29,'pedra',alt=8,c=1.6)
  for y in (21,30,39):b.traco([(x-2,y),(x+2,y)],.6,mat='violeta',base=8.2,k=.4)
 b.anel(44,30,10,12.6,'violeta',base=7,k=.6);b.disco(44,30,8.6,'violeta',base=5.4,k=.3,brilho=.12)
 import math as m
 for g in range(0,360,45):b.disco(44+m.cos(m.radians(g))*15.4,30+m.sin(m.radians(g))*14.6,1.2,'violeta',base=7.2,k=.5,brilho=.1)
 b.poligono([(44,24),(48,30),(44,36),(40,30)],'violeta',alt=3,c=2,base=7,modo='max')
 for x in (9,79):b.poligono([(x-3,7),(x,0),(x+3,7)],'violeta',alt=4,c=1.6,base=8);b.disco(x,7.5,2.6,'ouro',base=9,k=.6)
 return clareia_peca(b.pinta(ruido=.26,amb=.7,semente=29),44,30,20)
def clareia_peca(im,cx,cy,r):
 a=np.array(im).astype(float);ok=a[...,3]>0;yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float);g=np.clip(1-np.hypot(xx-cx,yy-cy)/r,0,1)*.5
 a[...,0]=np.where(ok,a[...,0]+g*60,a[...,0]);a[...,2]=np.where(ok,a[...,2]+g*120,a[...,2]);return Image.fromarray(a.clip(0,255).astype(np.uint8))
def cava(b,cx,cy):
 # a cava da runa: aro de ouro velho e fundo escuro de 24 px, onde o jogo mostra o bônus
 b.chapa(cx-14,cy-14,28,28,'ouro',alt=7,c=1.4);b.chapa(cx-12,cy-12,24,24,'ferro',alt=2.2,c=1)
 for x,y in ((-13,-13),(12,-13),(-13,12),(12,12)):b.disco(cx+x+.5,cy+y+.5,1.8,'ouro',base=7.6,k=.6)
def pedra_chao(sem):
 b=Relevo(42,66);b.poligono([(8,9),(15,2),(27,1),(35,7),(37,34),(38,56),(4,56),(5,30)],'pedra',alt=6,c=4)
 b.poligono([(1,54),(41,54),(41,64),(1,64)],'pedra',alt=7,c=2.4);cava(b,21,24)
 for x,y in ((13,44),(21,47),(29,44)):b.traco([(x,y-2),(x,y+2)],.6,mat='violeta',base=6.6,k=.4);b.traco([(x,y-2),(x+2,y)],.5,mat='violeta',base=6.6,k=.4)
 return b.pinta(ruido=.3,amb=.75,semente=sem)
def pedra_viga(sem,corrente):
 h=corrente+42;b=Relevo(38,h)
 for x in (9,28):
  for y in range(0,corrente+3,4):b.anel(x+.5,y+1.5,.7,2.1,'ferro',base=3+(y//4%2),k=.7)
 y=corrente;b.poligono([(4,y+4),(9,y+1),(29,y+1),(34,y+4),(36,y+20),(33,y+36),(26,y+40),(11,y+40),(5,y+36),(2,y+20)],'pedra',alt=6,c=4)
 for x in (9,28):b.disco(x+.5,y+2,2.4,'ferro',base=7,k=.6)
 cava(b,19,y+20);return b.pinta(ruido=.3,amb=.75,semente=sem)
def pedestal():
 # pedestal do selo, na frente do altar
 b=Relevo(34,30);b.chapa(5,5,24,22,'pedra',alt=5,c=2.4);b.chapa(1,25,32,5,'pedra',alt=6,c=1.6);b.chapa(1,0,32,6,'pedra',alt=7,c=1.8);b.traco([(2,.7),(32,.7)],.6,mat='ouro',base=7.4,k=.4)
 b.poligono([(17,10),(21,15),(17,20),(13,15)],'violeta',alt=2.6,c=1.6,base=5);return b.pinta(ruido=.24,amb=.7,semente=31)
def velas():
 # castiçal de ferro com três velas acesas: a luz quente do outro lado do pedestal
 b=Relevo(34,44);b.traco([(17,40),(17,16)],1.5,mat='ferro',base=3,k=.8);b.chapa(8,39,18,4,'ferro',alt=5,c=1.6)
 b.traco(b.curva((5,17),(17,30),(29,17)),1.3,mat='ferro',base=3,k=.8)
 for x,y in ((5,8),(17,5),(29,8)):b.chapa(x-3,y+8,7,2,'ouro',alt=5,c=.8);b.chapa(x-2,y,5,9,'osso',alt=4,c=1.6)
 im=b.pinta(ruido=.12,amb=.5,semente=37);a=np.array(im)
 for x,y in ((5,8),(17,5),(29,8)):
  for dx,dy,c in ((0,-1,(255,150,60)),(0,-2,(255,214,120)),(0,-3,(255,240,190)),(0,-4,(255,170,80)),(-1,-2,(255,140,50)),(1,-2,(230,110,40))):
   if 0<=y+dy:a[y+dy,x+dx]=(*c,255)
 return Image.fromarray(a)
def encanto(c):
 x0,y0=598-EW//2,98;o=Image.new('RGBA',(EW,EH),(13,9,14,255))
 for k,y in (('ceu',150-14),('longe',150+52),('meio',150+70)):
  if y-y0<EH:o.alpha_composite(c[k].crop((x0-128,0,x0-128+EW,c[k].height)),(0,max(0,y-y0)))
 o.alpha_composite(c['chao'].crop((x0,CHAO,x0+EW,CHAO+23)),(0,EH-23));o.alpha_composite(c['plano'].crop((x0,y0,x0+EW,y0+EH)))
 a=np.array(o).astype(float);yy,xx=np.mgrid[0:EH,0:EW].astype(float)
 k=.56-.22*np.clip(np.abs(xx-EW/2)/(EW/2),0,1)**1.6-.06*np.clip((60-yy)/60,0,1);a[...,:3]*=np.floor(k*16)[...,None]/16
 o=Image.fromarray(a.clip(0,255).astype(np.uint8));o=clareia(o,160,92,78,(66,24,118),.62)
 # círculo de runas de luz atrás da peça: dois aros finos pontilhados e oito sinais
 a=np.array(o).astype(float);r=np.hypot(xx-159.5,yy-91.5);g=np.degrees(np.arctan2(yy-91.5,xx-159.5))%360
 for raio,passo,f in ((41,6,.75),(35,9,.5)):
  ok=(abs(r-raio)<.55)&((g%passo)<passo*.66);a[ok,:3]=a[ok,:3]*(1-f)+np.array([184,128,255])*f
 import math as m
 for n in range(8):
  cx,cy=159.5+m.cos(m.radians(n*45+22.5))*38,91.5+m.sin(m.radians(n*45+22.5))*38;d=abs(xx-cx)+abs(yy-cy);ok=d<2.6;a[ok,:3]=np.where((d<1.2)[ok,None],[244,228,255],[168,104,246])
 o=Image.fromarray(a.clip(0,255).astype(np.uint8))
 def poe(im,x,y,som=None):
  nonlocal o
  if som:o=sombra2(o,*som)
  o.alpha_composite(im,(x,y))
 for (cx,cy),s in ((RUNAS[1],41),(RUNAS[2],43)):p=pedra_viga(s,cy-20);poe(p,cx-19,0)
 for (cx,cy),s in ((RUNAS[0],45),(RUNAS[3],47)):poe(pedra_chao(s),cx-21,cy-24,(cx,cy+40,25,4))
 poe(altar(),160-44,EH-56,(160,EH-3,52,5));poe(pedestal(),103-17,EH-33,(103,EH-3,20,3));poe(velas(),217-17,EH-47,(217,EH-3,14,3))
 return clareia(o,217,EH-44,26,(120,62,20),.5)
def sombra2(o,cx,y,rx,ry=2.5,f=.6):
 a=np.array(o).astype(float);yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float);d=((xx-cx)/rx)**2+((yy-y)/ry)**2
 a[...,:3]*=np.where(d<1,1-f*np.clip(1-d,0,1)**.6,1)[...,None];return Image.fromarray(a.clip(0,255).astype(np.uint8))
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
