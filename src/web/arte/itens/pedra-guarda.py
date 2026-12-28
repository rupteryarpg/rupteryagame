# Pedra da Guarda: a pedra que põe a segunda defesa na armadura. Ardósia lapidada em escudo, com aro de ouro e a runa acesa em duas metades:
# azul de aço (defesa física) e roxo (defesa mágica). Mesmo relevo das runas do Caderno (arte/ui/relevo.py).
# Uso: python3 arte/itens/pedra-guarda.py [prévia.png]  → grava arte/itens/pedra-guarda.png (32 px) e a imagem em defesas-arte.js
import os,sys,io,base64
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(AQUI,'..','ui'))
import relevo;from relevo import *
for n,s in {'ardosia':'0a0f17 141d2b 203042 30465c 44607a 5f7f98 84a3b7 b3cbd6','sinal-aco':'14305c 2a5a9c 4f8ad0 82b6ec b0d6fa d6ecff f0f8ff ffffff','sinal-magia':'2a0c4c 551a94 8230cc a94df0 c97cff e2acff f3daff ffffff'}.items(): RAMPA[n]=relevo._r(s);MATS.append(n)
N=30;b=Relevo(N,N);P=[(4,4),(15,1.6),(26,4),(27,14),(23.4,22),(15,29),(6.6,22),(3,14)]
b.poligono(P,'ouro',alt=3.4,c=1.7,modo='poe');b.poligono([(15+(x-15)*.8,15+(y-15)*.82) for x,y in P],'ardosia',alt=2.6,c=1.3,modo='poe')
sinais=[([(15,7),(9.6,8.6),(9.4,14),(11.6,18.6),(15,22)],1.0),([(15,7),(20.4,8.6),(20.6,14),(18.4,18.6),(15,22)],1.0),([(15,10.6),(15,17.8)],1.05)]
luz=np.zeros((N,N),bool);sulco=np.zeros((N,N),bool);perto=np.full((N,N),1e9)
for l,e in sinais:
 for u,v in zip(l,l[1:]): d,_=b.dist(u,v);luz|=d<=e*.93;sulco|=d<=e+.95;perto=np.minimum(perto,d-e)
sulco&=b.M==MATS.index('ardosia');b.H[sulco]-=1.1
o=np.array(b.pinta(ruido=.16,amb=.5,forca=1.15,semente=11));lado=b.X<15;LA,LM=RAMPA['sinal-aco'],RAMPA['sinal-magia']
so=(o[...,3]>0)&~luz&(b.M==MATS.index('ardosia'))
for lim,f in ((3.4,.16),(1.9,.22)):
 for L,m in((LA,lado),(LM,~lado)): z=so&(perto<=lim)&m;o[z,:3]=np.clip(o[z,:3]*(1-f)+L[3]*f,0,255)
t=np.clip(3.1+np.clip(-perto,0,2)*2.3+(b.Y/N-.5)*-1.2,2,7).astype(int)
for L,m in((LA,lado),(LM,~lado)): z=luz&m;o[z,:3]=L[t[z]];o[z,3]=255
c=Image.new('RGBA',(32,32));c.paste(Image.fromarray(o),(1,1));c.save(os.path.join(AQUI,'pedra-guarda.png'))
f=io.BytesIO();c.save(f,'WEBP',lossless=True,quality=100,method=6)
open(os.path.join(AQUI,'..','..','defesas-arte.js'),'w',encoding='utf8').write("// Pedra da Guarda, 32 px. Gerado por arte/itens/pedra-guarda.py. Não editar à mão.\nconst PEDRA_GUARDA='data:image/webp;base64,"+base64.b64encode(f.getvalue()).decode()+"';\n")
if len(sys.argv)>1:
 r=Image.open(os.path.join(AQUI,'..','entrada','runas.webp')).convert('RGBA');q=Image.new('RGBA',(32*8*2,32*8),(46,36,30,255));q.paste(c.resize((256,256),0),(0,0),c.resize((256,256),0))
 k=r.crop((0,0,min(r.width,120),30)).resize((min(r.width,120)*2,60),0);q.paste(k,(262,20),k);q.save(sys.argv[1])
