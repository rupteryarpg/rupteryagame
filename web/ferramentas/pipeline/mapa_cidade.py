"""A cidade (ponto de partida): praça de pedra com chafariz, feira, taverna, ferraria e casas; ao norte, três portais
(Cemitério dos Esqueletos, Floresta dos Goblins e um lacrado, "em breve"). Escreve out/cidade/mapa.json.
Coordenadas do three.js (x leste, z sul, para a câmera). Área murada: x em [-15, 15], z em [-13, 13]."""
import os, json, math
from mapa_comum import Mapa, P2

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'cidade')
M = Mapa(2024)
PI = math.pi

# ---------------- praça (pedras em fiadas ao longo de x: só giro de 0 ou 180 graus para não cruzar as fiadas)
for x in range(-6, 7, 2):
    for z in range(-4, 5, 2):
        M.tile('SM_Env_Cobble_Plaza_01', x, z, M.rnd.choice([0, PI]))
for x in range(-6, 7, 2):
    M.tile('SM_Env_Cobble_Edge_01', x, -6, PI)
    M.tile('SM_Env_Cobble_Edge_Road_01' if x == 0 else 'SM_Env_Cobble_Edge_01', x, 6, 0.0)
for z in range(-4, 5, 2):
    M.tile('SM_Env_Cobble_Edge_01', -8, z, -P2)
    M.tile('SM_Env_Cobble_Edge_01', 8, z, P2)
M.tile('SM_Env_Cobble_Corner_01', 8, 6, 0.0)
M.tile('SM_Env_Cobble_Corner_01', -8, 6, -P2)
M.tile('SM_Env_Cobble_Corner_01', 8, -6, P2)
M.tile('SM_Env_Cobble_Corner_01', -8, -6, PI)
for z in (8, 10, 12):
    M.tile('SM_Env_Cobble_Road_01', 0, z, M.rnd.choice([0, PI]))
for z in (-6, -4):
    pass
# horta no sudoeste
for x in (-6, -4):
    M.tile('SM_Env_Town_Dirt_01', x, 10)

# ---------------- portais ao norte da praça
PORTAIS = [dict(id='cemiterio', x=-6.6, z=-8.4, r=0.22, destino='cemiterio'),
           dict(id='floresta', x=0.0, z=-8.8, r=0.0, destino='floresta'),
           dict(id='breve', x=6.6, z=-8.4, r=-0.22, destino=None)]
for p in PORTAIS:
    M.put('SM_Bld_Portal_01' if p['destino'] else 'SM_Bld_Portal_Sealed_01', p['x'], p['z'], p['r'])
    for sx in (-1, 1):
        M.circle(p['x'], p['z'], p['r'], 0.36, sx * 1.29, 0.0)
        M.circle(p['x'], p['z'], p['r'], 0.2, sx * 1.62, -1.05)
    if not p['destino']:  # o lacrado tem tábuas no vão: não dá para atravessar
        M.box(p['x'], p['z'], p['r'], -1.0, 1.0, -0.45, 0.3)

# ---------------- construções
def bld(p, x, z, r, x0, x1, y0, y1):
    M.put(p, x, z, r)
    M.box(x, z, r, x0, x1, y0, y1)

bld('SM_Bld_Tavern_01', -12.0, -1.0, P2, -3.6, 3.6, -2.3, 2.3)
bld('SM_Bld_Blacksmith_01', 12.0, -1.0, -P2, -2.5, 2.5, -2.05, 2.1)
M.circle(12.0, -1.0, -P2, 0.36, 0.55, -2.7)
M.circle(12.0, -1.0, -P2, 0.42, 1.75, -2.85)
M.box(12.0, -1.0, -P2, -1.5, -0.3, -3.05, -2.45)
bld('SM_Bld_House_02', -11.5, -9.6, 0.0, -1.97, 1.97, -2.3, 2.15)
bld('SM_Bld_House_01', 11.5, -9.6, 0.0, -2.15, 2.15, -1.95, 1.95)
bld('SM_Bld_House_01', -11.0, 9.0, P2, -2.15, 2.15, -1.95, 1.95)
bld('SM_Bld_House_02', 11.2, 8.8, -P2, -1.97, 1.97, -2.3, 2.15)

# ---------------- praça: chafariz, feira, bancos, poço, luzes
M.put('SM_Prop_Fountain_01', 0, 0, 0.0)
M.circle(0, 0, 0, 2.0)
for p, x, z, r in (('SM_Prop_Market_Stall_01', 5.7, -2.4, -P2), ('SM_Prop_Market_Stall_02', 5.7, 1.5, -P2), ('SM_Prop_Market_Stall_03', -5.7, -2.2, P2)):
    bld(p, x, z, r, -1.1, 1.1, -0.6, 0.6)
M.put('SM_Prop_Well_01', -5.5, 2.5, 0.3)
M.circle(-5.5, 2.5, 0, 0.8)
M.put('SM_Prop_Bench_01', -3.3, 0.0, P2)
M.put('SM_Prop_Bench_01', 3.3, 0.0, -P2)
M.put('SM_Prop_Bench_01', 0.0, 3.3, 0.0)
for x, z in ((-7.0, 5.0), (7.0, 5.0), (-7.0, -5.0), (7.0, -5.0), (-3.3, -6.9), (3.3, -6.9)):
    M.put('SM_Prop_Lamp_Post_01', x, z, 0.0)
for sx in (-1, 1):
    M.put('SM_Prop_Banner_Pole_01', sx * 1.75, 12.0, 0.0)
M.put('SM_Prop_Notice_Board_01', -3.6, 6.7, 0.0)
M.put('SM_Prop_Sign_Post_01', 3.0, 6.9, 0.35)
M.put('SM_Prop_Cart_01', 8.7, 4.3, 0.35)
M.box(8.7, 4.3, 0, -0.6, 0.6, -0.6, 0.6)
M.put('SM_Prop_Crates_01', 9.4, 2.4, 0.4)
M.put('SM_Prop_Barrels_01', 8.9, -4.4, 0.2)
M.put('SM_Prop_Barrel_01', -8.6, 3.4, 0.0)
M.put('SM_Prop_Crate_01', -8.9, -5.0, 0.5)
M.put('SM_Prop_Flower_Bed_01', 13.6, -6.9, 0.0)
M.put('SM_Prop_Flower_Bed_01', -9.0, -6.6, 0.0)
M.put('SM_Prop_Flower_Bed_01', -3.3, -10.6, 0.0)
M.put('SM_Prop_Flower_Bed_01', 3.3, -10.6, 0.0)

# ---------------- horta (cerca de madeira) e canto do celeiro
for x in (-6, -4):
    M.put('SM_Env_Fence_Wood_01', x, 8.95, 0.0)
    M.put('SM_Env_Fence_Wood_01', x, 11.05, PI)
M.put('SM_Env_Fence_Wood_01', -7.05, 10, P2)
M.put('SM_Prop_Flower_Bed_01', -5.9, 10.2, 0.08)
M.put('SM_Prop_Hay_Bale_01', -3.9, 10.4, 1.2)
M.put('SM_Prop_Cart_01', 5.6, 10.2, -0.5)
M.box(5.6, 10.2, 0, -0.65, 0.65, -0.65, 0.65)
M.put('SM_Prop_Hay_Bale_01', 7.9, 11.2, 0.1)
M.put('SM_Prop_Hay_Bale_01', 4.0, 11.6, 0.7)
M.put('SM_Prop_Barrels_01', 8.6, 6.9, 0.9)
M.put('SM_Prop_Hay_Bale_01', 11.9, 4.6, 1.3)

# ---------------- árvores, arbustos e pedras
TREES = [('SM_Env_Tree_Oak_01', -13.2, -6.4, 1.0), ('SM_Env_Tree_Oak_02', 13.3, -5.4, 2.0), ('SM_Env_Tree_Oak_01', -13.3, 4.6, 3.1),
         ('SM_Env_Tree_Pine_01', 13.5, 3.0, 0.2), ('SM_Env_Tree_Oak_02', -3.4, -12.2, 0.6), ('SM_Env_Tree_Oak_01', 3.6, -12.3, 2.4),
         ('SM_Env_Tree_Pine_01', -8.6, -12.2, 0.0), ('SM_Env_Tree_Pine_01', 8.8, -12.3, 1.0), ('SM_Env_Tree_Oak_02', -2.6, 11.9, 0.4),
         ('SM_Env_Tree_Oak_01', 2.8, 12.0, 1.7), ('SM_Env_Tree_Pine_01', -13.7, 12.1, 0.4), ('SM_Env_Tree_Pine_01', 13.8, 12.0, 0.9)]
for p, x, z, r in TREES:
    s = M.rnd.uniform(0.92, 1.12)
    M.put(p, x, z, r, s=s)
    M.circle(x, z, 0, (0.36 if 'Pine' in p else 0.4) * s)
for x, z in ((-9.4, -11.6), (9.6, -11.8), (-14.0, -3.4), (14.0, -3.9), (-1.2, -11.9), (1.4, -12.0), (-9.0, 12.2), (9.8, 12.3), (-14.0, 7.2)):
    M.put('SM_Env_Bush_Flowers_01' if M.rnd.random() < 0.45 else 'SM_Env_Bush_01', x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.85, 1.15))
for x, z in ((-13.9, 1.0), (13.9, 6.4), (-1.6, 12.6)):
    M.put('SM_Env_Rocks_Town_01', x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.8, 1.1))

# ---------------- muro baixo de pedra com pilares de lanterna; a rua sai pelo sul
for x in range(-14, 15, 2):
    M.put('SM_Env_Wall_Town_01', x, -13.0, 0.0)
for x in range(-14, 15, 2):
    if abs(x) > 1:
        M.put('SM_Env_Wall_Town_01', x, 13.0, PI)
for side in (-1, 1):
    for z in range(-12, 13, 2):
        M.put('SM_Env_Wall_Town_01', side * 15.0, z, side * P2)
for x, z in ((-15, -13), (15, -13), (-15, 13), (15, 13), (-1.55, 13), (1.55, 13), (-15, 0), (15, 0), (-7, -13), (7, -13)):
    M.put('SM_Env_Wall_Town_Pillar_01', x, z, 0.0)

# ---------------- piso: grama no resto, anel de fora com árvores e a estrada seguindo para o sul
for x in range(-14, 15, 2):
    for z in range(-12, 13, 2):
        if (x, z) not in M.tiles:
            u = M.rnd.random()
            M.tile('SM_Env_Town_Grass_Flowers_01' if u < 0.18 else ('SM_Env_Town_Grass_02' if u < 0.38 else 'SM_Env_Town_Grass_01'), x, z)
for x in range(-22, 23, 2):
    for z in range(-18, 21, 2):
        if -15 < x < 15 and -13 < z < 13:
            continue
        if x == 0 and z >= 14:
            M.out_tile('SM_Env_Cobble_Road_01', x, z, 0.0)
        else:
            M.out_tile('SM_Env_Town_Grass_Far_01', x, z)
for k in range(34):
    while True:
        x, z = M.rnd.uniform(-22, 22), M.rnd.uniform(-19, 20)
        if (abs(x) > 16.8 or abs(z) > 14.6) and not (abs(x) < 2.6 and z > 13):
            break
    M.put(['SM_Env_Tree_Oak_01', 'SM_Env_Tree_Pine_01', 'SM_Env_Tree_Oak_02'][k % 3], x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.95, 1.35), fora=1)

mapa = dict(nome='Cidade de Rupterya', tile=2.0, limites=dict(x=14.3, z=12.3), inicio=[0.0, -3.2, PI],
            tiles=list(M.tiles.values()) + M.outside, itens=M.items, covas=[], tendas=[], portais=PORTAIS,
            colisao=dict(circulos=M.circ, caixas=M.boxes))
os.makedirs(OUT, exist_ok=True)
json.dump(mapa, open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('cidade', len(mapa['tiles']), 'tiles', len(M.items), 'itens', len(M.circ), 'círculos', len(M.boxes), 'caixas')
