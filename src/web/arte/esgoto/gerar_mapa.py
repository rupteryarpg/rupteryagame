# Gera map-esgoto.json: esgoto da cidade, hunt de ratazanas (nível baixo).
import json,random,sys
random.seed(7)
W,H=64,48
WALL,FLOOR,WALK,BRICK,WATER,BRIDGE,LAJE=29,16,33,12,21,11,17
PATCH=[32]
g=[WALL]*(W*H)
def rect(x0,y0,x1,y1,t):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y*W+x]=t
def get(x,y): return g[y*W+x] if 0<=x<W and 0<=y<H else WALL
# salão de chegada (entrada) com o portal de volta
rect(26,20,38,28,BRICK)
# canal principal leste-oeste
rect(3,30,60,31,WALK); rect(3,32,60,33,WATER); rect(3,34,60,35,WALK)
rect(31,29,33,29,BRICK)
# alas oeste e leste: canais verticais
rect(10,4,11,29,WALK); rect(12,4,13,31,WATER); rect(14,4,15,29,WALK)
rect(48,4,49,29,WALK); rect(50,4,51,31,WATER); rect(52,4,53,29,WALK)
# corredores do salão para as alas
rect(16,23,25,25,WALK); rect(39,23,47,25,WALK)
# salas do norte
rect(2,3,8,12,FLOOR); rect(9,6,9,9,WALK)            # ninho noroeste
rect(55,3,61,12,FLOOR); rect(54,6,54,9,WALK)        # ninho nordeste
rect(20,3,43,13,FLOOR); rect(16,7,19,9,WALK); rect(44,7,47,9,WALK)  # cisterna norte
rect(29,7,34,9,WATER)                               # poço da cisterna
# salas do sul
rect(3,38,20,45,FLOOR); rect(24,38,40,45,FLOOR); rect(44,38,60,45,FLOOR)
rect(9,36,11,37,WALK); rect(31,36,33,37,WALK); rect(52,36,54,37,WALK)
rect(25,41,27,43,WATER); rect(55,40,57,42,WATER)
# pontes
for x0 in (9,31,52): rect(x0,32,x0+2,33,BRIDGE)
for y0 in (10,19): rect(12,y0,13,y0+1,BRIDGE); rect(50,y0,51,y0+1,BRIDGE)
rect(12,24,13,24,BRIDGE); rect(50,24,51,24,BRIDGE)
# manchas de piso para não ficar liso
for _ in range(110):
    x,y=random.randrange(W),random.randrange(H)
    if get(x,y)==FLOOR: g[y*W+x]=random.choice(PATCH)
objs=[];used=set()
def put(k,x,y,**kw):
    if (x,y) in used: return False
    used.add((x,y));o={'k':k,'x':x,'y':y};o.update(kw);objs.append(o);return True
def walk(t): return t in (FLOOR,WALK,BRICK,BRIDGE,LAJE,22)
put('portal',32,20,link={'id':'inicial','x':32,'y':24})
# lampiões no salão e nas alas, encostados na parede de cima
for x,y in [(27,20),(37,20),(26,28),(38,28),(10,5),(15,5),(48,5),(53,5),(20,3),(43,3),(3,38),(20,38),(24,38),(40,38),(44,38),(60,38),(3,30),(60,30)]:
    put('pn_light',x,y)
# grades na beira do canal no salão
for x in (28,29,35,36): put('rail',x,29)
# canos vazando vapor e goteiras nas paredes de cima dos corredores
for x,y in [(6,30),(22,30),(42,30),(58,30),(17,23),(44,23),(2,3),(61,3),(24,3),(40,13)]: put('pvfx165',x,y)
for x,y in [(14,30),(27,30),(37,30),(55,30),(10,14),(53,14),(5,38),(36,38),(47,38),(22,23)]: put('pvfx636',x,y)
# ondas e brilho venenoso na água
for x in range(5,60,6): put('pvfx639',x,32)
for y in range(6,30,7): put('pvfx639',12,y); put('pvfx639',50,y)
for x,y in [(18,33),(45,33),(13,15),(51,15),(30,8)]: put('pvfx21',x,y)
for x,y in [(26,42),(56,41),(33,8)]: put('pvfx136',x,y)
for x,y in [(6,8),(58,8),(12,42),(50,43),(32,12)]: put('pvfx12',x,y)
# tralha: barris, caixas, potes, ossos e caveiras nos ninhos
clutter={'nw':[(2,11),(3,12),(2,12),(8,3)],'ne':[(61,11),(60,12),(61,12),(55,3)],'n':[(20,13),(21,13),(43,12),(42,13),(20,4),(43,4)],
 'sw':[(3,45),(4,45),(20,45),(19,45),(3,44)],'s':[(24,45),(40,45),(39,45),(40,44)],'se':[(60,45),(59,45),(44,45),(60,44)]}
kinds=['pn_barrel','pn_crate','pn_jar','pn_barrel','pn_crate']
for pts in clutter.values():
    for i,(x,y) in enumerate(pts): put(kinds[i%len(kinds)],x,y)
bones=[f'dead_Bones_shadow1_{i}' for i in range(1,19)]
for x,y in [(5,5),(7,10),(57,5),(59,10),(23,6),(40,11),(26,11),(37,5),(8,40),(16,43),(29,39),(36,43),(48,40),(58,44),(18,40),(46,44)]:
    put(random.choice(bones),x,y)
for x,y in [(4,7),(58,6),(22,10),(41,7),(14,41),(47,42)]: put('skulls',x,y)
# pilares nas salas grandes
for x,y in [(24,6),(39,6),(24,11),(39,11),(8,42),(16,42),(28,39),(36,39),(48,42),(53,39)]: put('pier',x,y)
# hunt: ratazanas perto da entrada, gigantes no fundo (cisterna norte e ninho nordeste, sala sudeste)
sp=[]
def mob(k,x,y):
    assert walk(get(x,y)),(k,x,y,get(x,y))
    sp.append({'k':k,'x':x,'y':y,'count':1,'radius':2,'seconds':7})
R,G='rpg_w_rat','rpg_w_rat_gigante'
for x,y in [(10,20),(15,16),(10,8),(15,27),(5,6),(4,10),(7,4),(6,32 if False else 34),(20,30),(22,34),
            (6,40),(12,43),(16,39),(19,43),(26,39),(30,44),(36,40),(38,43),(42,34),(44,30),(48,20),(53,17)]:
    mob(R,x,y)
for x,y in [(23,5),(26,12),(38,12),(41,5),(36,6),(57,4),(60,9),(56,11),(47,40),(51,44),(58,39),(52,26)]:
    mob(G,x,y)
m={'ground':g,'objects':objs,'spawns':sp}
rows=[','.join(map(str,g[i:i+W])) for i in range(0,len(g),W)]
d=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
open(sys.argv[1],'w').write('{\n  "ground": [\n'+',\n'.join('    '+r for r in rows)+'\n  ],\n  "spawns": [\n'+',\n'.join('    '+d(o) for o in sp)+'\n  ],\n  "objects": [\n'+',\n'.join('    '+d(o) for o in objs)+'\n  ]\n}\n')
print(len(objs),'objetos',len(sp),'criaturas',sum(s['k']==R for s in sp),'ratazanas')
