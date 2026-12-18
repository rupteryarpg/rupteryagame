# ptEsgoto: remodela o portal do Cemitério (mesmas pedras e musgo do jogo) para a entrada do esgoto.
# Uso: python3 -I portal_esgoto.py folha-portais.png saida.png
import sys
from PIL import Image
src=Image.open(sys.argv[1]).convert('RGBA')
FW,FH,Y0=92,98,728
COR={ # espiral roxa -> lodo verde; musgo -> limo; velas somem
 (36,26,74):(22,40,26),(60,44,134):(38,72,38),(106,82,196):(76,118,48),(164,138,240):(134,168,66),(216,200,255):(196,214,118),(251,246,255):(236,242,184),
 (56,89,83):(52,88,44),(83,117,99):(82,124,52),(131,147,117):(128,160,78),(37,66,64):(32,60,34),
}
VELA={(236,229,66),(239,230,208),(184,168,144),(255,176,64)}
FERRO=[(38,36,46),(64,62,74),(98,94,106),(142,138,148)]
FERRUGEM=(118,76,50)
LODO=[(46,86,34),(98,150,48),(168,208,92)]
def frame(i):
 f=src.crop((i*96,Y0,i*96+FW,Y0+FH)).copy();px=f.load()
 for y in range(FH):
  for x in range(FW):
   r,g,b,a=px[x,y]
   if not a:continue
   if y<=15 and (x<=19 or x>=72):px[x,y]=(0,0,0,0);continue   # cruzes
   if 7<=y<=16 and 30<=x<=62:px[x,y]=(0,0,0,0);continue       # morcego
   if (r,g,b) in VELA:px[x,y]=(*COR[(56,89,83)],255);continue
   if (r,g,b) in COR:px[x,y]=(*COR[(r,g,b)],255)
 def put(x,y,c):
  if 0<=x<FW and 0<=y<FH:px[x,y]=(*c,255)
 # cano de ferro saindo do alto de cada pilar, boca virada para o portal, com lodo escorrendo
 for lado in (0,1):
  m=(lambda x:x) if lado==0 else (lambda x:FW-1-x)
  for y in range(7,16):                       # tubo vertical
   for k,x in enumerate(range(9,15)):put(m(x),y,FERRO[[0,2,3,2,1,0][k]])
  for x in range(9,21):                       # cotovelo para o lado do portal
   for k,y in enumerate(range(4,10)):put(m(x),y,FERRO[[0,3,2,1,1,0][k]])
  for y in range(3,11):put(m(20),y,FERRO[0]);put(m(21),y,FERRO[1] if 4<y<9 else FERRO[0])
  for y in range(5,9):put(m(19),y,FERRO[0])   # boca escura
  for x in (10,13):put(m(x),12,FERRUGEM);put(m(x+1),14,FERRUGEM)
  put(m(16),5,FERRUGEM);put(m(12),8,FERRUGEM)
  for x in range(8,16):put(m(x),15,FERRO[1])   # braçadeira
  # fio de lodo da boca até o chão, com gotas que descem a cada quadro
  for y in range(9,93):
   x=22 if y<12 else 23
   put(m(x),y,LODO[0]);put(m(x+1),y,LODO[1] if y>11 else LODO[0])
   if (y+i*5)%10 in (0,1):put(m(x+1),y,LODO[2])
  for dx,dy in ((-2,0),(-1,-1),(0,-1),(1,-1),(2,0),(3,0),(-3,1),(4,1)):put(m(23+dx),92+dy,LODO[1 if (dx+i)%2 else 2])
 # grade de bueiro no alto, no lugar do morcego
 for x in range(38,55):
  for y in range(9,16):
   borda=y in (9,15) or x in (38,54)
   put(x,y,FERRO[0] if borda else (FERRO[2] if (x-38)%3==0 else (16,22,18)))
 for x in range(39,54):put(x,10,FERRO[3] if x%3==2 else FERRO[1])
 put(40,14,FERRUGEM);put(51,12,FERRUGEM)
 return f
out=src.copy()
row=Image.new('RGBA',(576,104),(0,0,0,0))
for i in range(6):row.alpha_composite(frame(i),(i*96,0))
W,H=out.size;novo=Image.new('RGBA',(W,H+104),(0,0,0,0));novo.alpha_composite(out,(0,0));novo.alpha_composite(row,(0,H))
novo.save(sys.argv[2]);print('linha nova em y',H)
