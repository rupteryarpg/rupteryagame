# Runas do Caderno de Caça: quatorze pedras, cada uma com o seu corte, a sua pedra e o seu sinal, aceso na cor do elemento. Desenhadas no relevo da casa
# (relevo.py) em dois tamanhos: 30 px nas cartas e 60 px na página, e o jogo mostra os dois em 2x.
# Uso: python3 arte/ui/runas.py [pasta da prévia]  → grava arte/entrada/runas.webp (30 px) e runas-grandes.webp (60 px)
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import relevo;from relevo import *
SAI=os.path.join(AQUI,'..','entrada');PREV=sys.argv[1] if len(sys.argv)>1 else None
# Pedras do jogo: a lousa roxa de Morvane, o basalto de Kharveth, o calcário do Altheon, a ardósia azul das galerias.
for n,s in {'lousa':'0e0b16 1b1628 2a233c 3d3454 534870 6d618b 8d82a8 b5abc9','basalto':'0f0a0b 1e1516 30211f 46302b 604239 7c594b 9c7763 c19d84','calcario':'1c1720 383040 594f5e 7d7280 a096a0 c1b8bc dcd5d2 f5f0e8',
 'ardosia':'0a0f17 141d2b 203042 30465c 44607a 5f7f98 84a3b7 b3cbd6','arenito':'1b110b 34220f 523819 745227 97703a b99154 d6b57a efd9a8','limo':'0b120e 16231a 253929 385239 4f6d4a 6c8a5d 90ab78 bccd9f',
 'sinal-fogo':'5a0d06 a82408 e8480c ff7a14 ffa62c ffd25a fff0a6 fffce6','sinal-gelo':'0c2f66 1b5fb4 3a94e4 6cc2fa 9ce0ff c6f1ff e6fbff ffffff','sinal-luz':'7a4a08 bb7c12 eab02a ffd650 ffe886 fff4b8 fffbe0 ffffff',
 'sinal-sombra':'2a0c4c 551a94 8230cc a94df0 c97cff e2acff f3daff ffffff','sinal-veneno':'12400a 257a10 3fb018 66dc2c 96f556 c2ff8e e6ffc8 ffffff','sinal-terra':'3a2a08 5e5410 7f8c1c a4bd34 c8dc5e e4ef98 f5fad0 ffffff',
 'sinal-impacto':'4a2410 8a4a1e c07a34 e6a75a f6cb8c fde6bd fff5e2 ffffff','sinal-guarda':'14305c 2a5a9c 4f8ad0 82b6ec b0d6fa d6ecff f0f8ff ffffff','sinal-vento':'0c4a48 188680 38bcb0 6ce0cf a0f3e2 cffbf0 ecfffa ffffff',
 'sinal-vida':'5c0a1c a4122e dc2c44 fb5a66 ff8e90 ffbdb8 ffe2de ffffff','sinal-mana':'0c2470 1a48c0 2f78ee 58a6ff 8cc8ff bce0ff e4f3ff ffffff','sinal-mira':'5a1208 a02a10 dc5420 f8863e ffb46c ffd8a2 fff0d8 ffffff',
 'sinal-ouro':'6a3c06 a86a10 dca020 fcc83c ffe06c fff0a0 fffad4 ffffff','sinal-saber':'3a1c68 5e36a4 8860d4 ac8cf0 ccb4ff e4d6ff f5efff ffffff'}.items(): RAMPA[n]=relevo._r(s);MATS.append(n)
def anel_pts(cx,cy,r,n,de=0,ry=None): return [(cx+np.cos(de+i*2*np.pi/n)*r,cy+np.sin(de+i*2*np.pi/n)*(ry or r)) for i in range(n+1)]
def gira_pts(cx,cy,r0,r1,voltas,de,n=22): return [(cx+np.cos(de+t*voltas*6.283)*(r0+(r1-r0)*t),cy+np.sin(de+t*voltas*6.283)*(r0+(r1-r0)*t)) for t in np.linspace(0,1,n)]
# nome: (pedra, contorno, aro ou None, sinais [lista de pontos, espessura], semente)
R={
 'fogo':('basalto',[(16,1),(19,6),(24,10),(26,18),(23,25),(18,29),(10,28),(5,23),(4,15),(8,10),(10,5),(13,7)],None,[([(15.5,8),(12,13),(10.5,18),(12,22),(15,24),(18.5,22.5),(20,18.5),(18.5,14.5),(17.4,16.6),(16.6,12),(15.5,8)],1.15),([(15.2,17.5),(14.2,20.6)],1.2)]),
 'gelo':('ardosia',[(15,.6),(19,5),(25,7),(24,14),(27.4,20),(20,24),(15,29.4),(10,24),(2.6,20),(6,14),(5,7),(11,5)],None,[([(15,7),(15,23)],1),([(8,11),(22,19)],1),([(22,11),(8,19)],1),([(12.7,8),(15,10.4),(17.3,8)],.8),([(12.7,22),(15,19.6),(17.3,22)],.8)]),
 'sagrada':('calcario',[(5,29),(5,12),(7.5,6),(11.5,2.4),(15,1),(18.5,2.4),(22.5,6),(25,12),(25,29)],'ouro',[([(15,8),(15,24.5)],1.25),([(10.2,13.4),(19.8,13.4)],1.25),([(9.6,8.2),(11,9.6)],.8),([(20.4,8.2),(19,9.6)],.8),([(9.8,18.6),(11,17.4)],.8),([(20.2,18.6),(19,17.4)],.8)]),
 'sombra':('lousa',[(9,1),(20,3),(27,9),(22.5,13),(27,19),(23,27),(15,29),(6,26),(2.6,18),(6.5,14),(3,8)],None,[([(18.6,7.4),(13.2,8),(9.6,11.4),(8.6,15.6),(10,20),(13.8,22.8),(18.8,22.9),(14.8,20),(13.2,15.4),(14.4,11),(18.6,7.4)],.9),([(11.6,11.8),(10.8,15.4),(12.2,19.6)],1.3),([(20.6,13),(20.6,17)],.8),([(18.6,15),(22.6,15)],.8)]),
 'veneno':('limo',anel_pts(15,14,12.6,11,.2,12)[:-1]+[],None,[([(15,6.5),(11.6,12.4),(11,16),(12.8,19),(15,19.8),(17.2,19),(19,16),(18.4,12.4),(15,6.5)],1.05),([(9,21.2),(9,21.6)],1.2),([(21,21.2),(21,21.6)],1.2),([(15,23.6),(15,24)],1.1)]),
 'terra':('arenito',[(2,17),(5,9),(11,4),(19,3),(26,8),(28.4,17),(26,25),(17,28.4),(7,27)],None,[([(15,24.5),(15,13)],1.05),([(15,17),(9.6,14.6),(8.2,9.6),(13,11),(15,15)],1),([(15,14.4),(20.4,12),(21.8,7),(17,8.2),(15,12.4)],1)]),
 'impacto':('basalto',[(3,4),(15,2.4),(17,6),(21,4.4),(27,10),(25.6,16),(27.4,26),(17,27.4),(4,28),(2.4,16)],None,[([(9,9.6),(19.4,9.6)],2.3),([(14.6,11),(14.6,23.4)],1.3),([(20.8,15),(23.2,13.6)],.85),([(21,18),(23.8,18.6)],.85),([(8.6,15),(6.2,13.6)],.85),([(8.4,18),(5.8,18.6)],.85)]),
 'guarda':('ardosia',[(4,3),(15,5),(26,3),(27,14),(23,22),(15,29.2),(7,22),(3,14)],'aco',[([(15,8.5),(15,23)],1.15),([(9.2,9.6),(10.4,13.6),(15,16.4),(19.6,13.6),(20.8,9.6)],1.1)]),
 'vento':('calcario',[(4,10),(10,3.4),(19,2),(26,6.4),(28,14),(25,22),(17,27.6),(8,27),(2.6,20)],None,[(gira_pts(17.6,12.4,.6,5,1.15,.3),1),([(7,18.6),(13,17.8),(20,18.4),(23,16)],1),([(9.6,22.4),(15.4,21.8),(20,22.6)],.95)]),
 'vida':('basalto',[(15,29),(6,21.6),(2,14.6),(2.6,7.4),(8,3.2),(12.6,4.4),(15,7.4),(17.4,4.4),(22,3.2),(27.4,7.4),(28,14.6),(24,21.6)],None,[([(15,10),(15,22)],1.6),([(9.4,15.2),(20.6,15.2)],1.6)]),
 'mana':('lousa',[(15,.6),(19,6),(24,13),(26,20),(23,26),(15,29.4),(7,26),(4,20),(6,13),(11,6)],None,[([(15,6.6),(11.4,12)],.95),([(15,6.6),(18.6,12)],.95),([(8.6,16.4),(11.8,14.8),(15,16.4),(18.2,18),(21.4,16.4)],1.05),([(9.4,21.4),(12,20),(15,21.4),(18,22.8),(20.6,21.4)],1.05)]),
 'mira':('arenito',anel_pts(15,15,13.2,9,.35)[:-1],'bronze',[(anel_pts(15,15,5.6,18),.95),([(15,5.4),(15,9)],1),([(15,21),(15,24.6)],1),([(5.4,15),(9,15)],1),([(21,15),(24.6,15)],1),([(15,14.9),(15,15.1)],1.3)]),
 'ouro':('lousa',[(10,2),(20,2),(28,10),(28,20),(20,28),(10,28),(2,20),(2,10)],'ouro',[([(12,7),(12,23.4)],1.25),([(12,13.2),(16.4,11.6),(20.4,7.6)],1.1),([(12,18.4),(16.4,16.8),(20.4,12.8)],1.1)]),
 'saber':('arenito',[(1.6,6),(8,4),(15,6.6),(22,4),(28.4,6),(28.4,25),(22,23.4),(15,26.4),(8,23.4),(1.6,25)],None,[([(5.6,14.8),(10,10.8),(15,9.6),(20,10.8),(24.4,14.8),(20,18.8),(15,20),(10,18.8),(5.6,14.8)],.95),(anel_pts(15,14.8,2,10),1.1)]),
}
ORDEM=list(R)
def pedra(nome,k):
 mat,pts,aro,sinais=R[nome];N=30*k;q=lambda l:[(x*k+(k-1)/2,y*k+(k-1)/2) for x,y in l];semente=ORDEM.index(nome)*7+3;rnd=np.random.RandomState(semente);b=Relevo(N,N)
 # Lascas: o contorno anda meio pixel para dentro ou para fora entre os cantos, e a pedra tem duas quebras.
 P=[]
 for (x0,y0),(x1,y1) in zip(pts,pts[1:]+pts[:1]):
  P.append((x0,y0))
  if np.hypot(x1-x0,y1-y0)>7 and not aro: t=.35+rnd.rand()*.3;P.append((x0+(x1-x0)*t+(15-x0)*.045*rnd.rand(),y0+(y1-y0)*t+(15-y0)*.045*rnd.rand()))
 if aro: b.poligono(q(P),aro,alt=3.4*k,c=1.7*k,modo='poe');dentro=[(15+(x-15)*.84,15+(y-15)*.86) for x,y in P];b.poligono(q(dentro),mat,alt=2.5*k,c=1.2*k,modo='poe')
 else: b.poligono(q(P),mat,alt=3.4*k,c=2.6*k,modo='poe')
 # Rachaduras: fio escuro que nasce na borda.
 for _ in range(2 if nome not in('sagrada','ouro') else 1):
  i=rnd.randint(len(P));x,y=P[i];l=[(x,y)]
  for _ in range(3): x+=(15-x)*.16+rnd.uniform(-1.6,1.6);y+=(15-y)*.16+rnd.uniform(-1.6,1.6);l.append((x,y))
  for u,v in zip(q(l),q(l)[1:]): d,_=b.dist(u,v);r=(d<=.5*k)&(b.M==MATS.index(mat));b.H[r]-=.9*k
 # O sinal: um sulco aberto na pedra, com a luz no fundo.
 luz=np.zeros((N,N),bool);sulco=np.zeros((N,N),bool);perto=np.full((N,N),1e9)
 for l,e in sinais:
  l=q(l)
  for u,v in zip(l,l[1:]): d,_=b.dist(u,v);luz|=d<=e*k*.93;sulco|=d<=(e+.95)*k;perto=np.minimum(perto,d-e*k)
 sulco&=b.M==MATS.index(mat);b.H[sulco]-=1.1*k
 o=np.array(b.pinta(ruido=.16 if k==1 else .2,amb=.5,forca=1/k*1.15,semente=semente));L=RAMPA['sinal-'+{'sagrada':'luz'}.get(nome,nome)]
 # A luz derrama na pedra em volta, em dois degraus.
 so=(o[...,3]>0)&~luz&(b.M==MATS.index(mat))
 for lim,f in ((3.4*k,.14),(1.9*k,.2)): z=so&(perto<=lim);o[z,:3]=np.clip(o[z,:3]*(1-f)+L[3]*f,0,255)
 # Miolo claro, beira na cor cheia, e a parte de baixo mais viva.
 fundo=np.clip(-perto/k,0,2);t=np.clip(3.1+fundo*2.3+(b.Y/N-.5)*-1.2,2,7).astype(int);o[luz,:3]=L[t[luz]];o[luz,3]=255
 im=Image.fromarray(o)
 if nome=='terra': # musgo no alto da pedra
  M=RAMPA['verde'].astype(np.uint8);o=np.array(im);topo=np.argmax(o[...,3]>0,axis=0)
  for x in range(5*k,25*k):
   for d in range(1,1+k+rnd.randint(0,2*k+1)):
    y=topo[x]+d
    if 0<y<N and o[y,x,3] and not luz[y,x]: o[y,x,:3]=M[5 if d<=k else 4 if d<=2*k else 3]
  im=Image.fromarray(o)
 if nome=='gelo': # geada nas pontas
  o=np.array(im);G=RAMPA['sinal-gelo'].astype(np.uint8);z=(np.hypot(b.X-(N-1)/2,b.Y-(N-1)/2)>10.6*k)&(b.M>=0)&(o[...,:3].sum(-1)>90);o[z,:3]=(o[z,:3]*.45+G[4]*.55).astype(np.uint8);im=Image.fromarray(o)
 if nome=='veneno': # escorridos
  o=np.array(im);G=RAMPA['sinal-veneno'].astype(np.uint8)
  for x,c in ((7,4),(12,2),(22,5)):
   col=np.where(b.M[:,x*k]>=0)[0] # sai de dentro da pedra, para a gota nascer presa
   if len(col):
    y0=col.max()-2*k;y1=min(N-1,y0+c*k)
    for y in range(y0,y1+1):
     for j in range(k): o[y,x*k+j,:3]=G[2 if y<y0+k else 3 if y<=y1-k else 5];o[y,x*k+j,3]=255
     if y>col.max(): # contorno do escorrido
      for j in (-1,k):
       if not o[y,x*k+j,3]: o[y,x*k+j]=(5,4,8,255)
    if y1+1<N:
     for j in range(k): o[y1+1,x*k+j]=(5,4,8,255)
  im=Image.fromarray(o)
 return im
# Paleta curta por pedra, como a dos ícones do jogo (régua: até 27 cores), sem pontilhado.
def curta(im,n):
 a=np.array(im)[...,3];q=im.convert('RGB').quantize(n,method=Image.Quantize.MEDIANCUT,kmeans=2,dither=Image.Dither.NONE).convert('RGBA');q.putalpha(Image.fromarray(a));o=np.array(q);o[a==0]=0;return Image.fromarray(o)
def folha(k):
 S=Image.new('RGBA',(30*k*len(ORDEM),30*k))
 for i,n in enumerate(ORDEM): S.paste(curta(pedra(n,k),22 if k==1 else 26),(30*k*i,0))
 return S
P,G=folha(1),folha(2)
# O ponto de caça: 12 px, uma conta de âmbar com três riscos de garra.
def ponto():
 b=Relevo(12,12);b.poligono([(3.4,1),(7.6,1),(10,3.4),(10,7.6),(7.6,10),(3.4,10),(1,7.6),(1,3.4)],'bronze',alt=2.4,c=1.2,modo='poe');b.disco(5.5,5.5,3.7,'sinal-ouro',base=1.4,k=.16,modo='poe')
 o=np.array(b.pinta(ruido=.03,amb=.3,forca=.8));e=RAMPA['basalto'][1].astype(np.uint8);c=RAMPA['sinal-ouro'][6].astype(np.uint8)
 for x0 in (3,5,7):
  for x,y in ((x0+1,3),(x0+1,4),(x0,5),(x0,6),(x0-(x0<7),7)): o[y,x,:3]=e
 o[2,4,:3]=c;return Image.fromarray(o)
ponto().save(os.path.join(SAI,'runas-ponto.webp'),lossless=True,quality=100,method=6)
P.save(os.path.join(SAI,'runas.webp'),lossless=True,quality=100,method=6);G.save(os.path.join(SAI,'runas-grandes.webp'),lossless=True,quality=100,method=6)
if PREV:
 os.makedirs(PREV,exist_ok=True);W=Image.new('RGBA',(7*140,2*140+2*80),(52,46,58,255))
 for i in range(len(ORDEM)):
  a=G.crop((60*i,0,60*i+60,60)).resize((120,120),0);c=P.crop((30*i,0,30*i+30,30)).resize((60,60),0);W.alpha_composite(a,(10+140*(i%7),10+(i//7)*220));W.alpha_composite(c,(40+140*(i%7),140+(i//7)*220))
 W.alpha_composite(ponto().resize((72,72),0),(900,360));W.save(os.path.join(PREV,'runas.png'))
print(ORDEM,os.path.getsize(os.path.join(SAI,'runas.webp')),os.path.getsize(os.path.join(SAI,'runas-grandes.webp')))
