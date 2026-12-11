"""Floresta dos Goblins: clareira de terra com o acampamento (tendas de onde os goblins saem, fogueira, caldeirão,
totens, torre de vigia) cercada de mata; a trilha desce para o portal de volta à cidade, no sul.
Escreve out/floresta/mapa.json. Coordenadas do three.js (x leste, z sul). Área jogável: |x| <= 14,3, |z| <= 12,3."""
import os, json, math
from mapa_comum import Mapa, P2

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'floresta')
M = Mapa(777)
PI = math.pi

# ---------------- clareira de terra (retângulo com bordas onduladas) e trilha para o sul
X0, X1, Z0, Z1 = -8, 8, -10, 2
for x in range(X0, X1 + 1, 2):
    for z in range(Z0, Z1 + 1, 2):
        M.tile('SM_Env_Forest_Dirt_01', x, z)
for x in range(X0, X1 + 1, 2):
    M.tile('SM_Env_Forest_Dirt_Edge_01', x, Z0 - 2, PI)
    M.tile('SM_Env_Forest_Dirt_Edge_Path_01' if x == 0 else 'SM_Env_Forest_Dirt_Edge_01', x, Z1 + 2, 0.0)
for z in range(Z0, Z1 + 1, 2):
    M.tile('SM_Env_Forest_Dirt_Edge_01', X0 - 2, z, -P2)
    M.tile('SM_Env_Forest_Dirt_Edge_01', X1 + 2, z, P2)
M.tile('SM_Env_Forest_Dirt_Corner_01', X1 + 2, Z1 + 2, 0.0)
M.tile('SM_Env_Forest_Dirt_Corner_01', X0 - 2, Z1 + 2, -P2)
M.tile('SM_Env_Forest_Dirt_Corner_01', X1 + 2, Z0 - 2, P2)
M.tile('SM_Env_Forest_Dirt_Corner_01', X0 - 2, Z0 - 2, PI)
for z in (6, 8, 10, 12):
    M.tile('SM_Env_Forest_Path_01', 0, z, M.rnd.choice([0, PI]))

# ---------------- portal de volta para a cidade
PORTAIS = [dict(id='cidade', x=0.0, z=10.4, r=PI, destino='cidade')]
for p in PORTAIS:
    M.put('SM_Bld_Portal_01', p['x'], p['z'], p['r'])
    for sx in (-1, 1):
        M.circle(p['x'], p['z'], p['r'], 0.36, sx * 1.29, 0.0)
        M.circle(p['x'], p['z'], p['r'], 0.2, sx * 1.62, -1.05)

# ---------------- tendas (os goblins saem pela porta, de frente para a fogueira)
FOGO = (0.0, -4.0)
TENDAS = []
for k, (p, x, z) in enumerate((('SM_Bld_Goblin_Tent_01', -6.6, -8.2), ('SM_Bld_Goblin_Tent_02', 0.0, -10.3), ('SM_Bld_Goblin_Tent_01', 6.6, -8.2),
                                ('SM_Bld_Goblin_Tent_01', -8.0, -1.0), ('SM_Bld_Goblin_Tent_02', 8.0, -0.6))):
    r = 0.0 if abs(x) < 0.1 else math.atan2(FOGO[0] - x, FOGO[1] - z)
    M.put(p, x, z, r)
    if 'Tent_01' in p:
        M.circle(x, z, r, 1.42)
        d = 1.75
    else:
        M.box(x, z, r, -1.62, 1.62, -1.55, 1.55) if abs(r) < 0.1 else [M.circle(x, z, r, 1.0, bx, 0.0) for bx in (-0.85, 0.85)]
        d = 1.8
    sx, sz = M.front(x, z, r, d)
    TENDAS.append(dict(id=k, p=p, x=x, z=z, r=round(r, 4), sx=round(sx, 3), sz=round(sz, 3)))

# ---------------- acampamento
M.put('SM_Prop_Campfire_Big_01', FOGO[0], FOGO[1], 0.3)
M.circle(FOGO[0], FOGO[1], 0, 1.0)
M.put('SM_Prop_Cauldron_01', 3.7, -1.6, 0.6)
M.circle(3.7, -1.6, 0, 0.65)
M.put('SM_Prop_Spit_Roast_01', -3.8, -1.5, 0.35)
M.circle(-3.8, -1.5, 0, 0.45)
for x, z, r in ((-2.9, -8.4, 0.2), (2.9, -8.4, -0.2), (-9.6, 4.6, 0.6)):
    M.put('SM_Prop_Goblin_Totem_01', x, z, r)
    M.circle(x, z, 0, 0.42)
M.put('SM_Bld_Goblin_Lookout_01', -11.6, -9.6, 0.5)
M.circle(-11.6, -9.6, 0, 1.6)
M.put('SM_Prop_Goblin_Rack_01', 4.5, -10.9, -0.25)
M.put('SM_Prop_Goblin_Rack_01', -10.0, -4.6, 1.3)
M.put('SM_Prop_Hide_Rack_01', -4.3, -11.0, 0.3)
M.put('SM_Prop_Hide_Rack_01', 10.4, -5.0, -1.4)
for sx in (-1, 1):
    M.put('SM_Prop_Goblin_Banner_01', sx * 1.8, 3.6, 0.0)
M.put('SM_Prop_Goblin_Banner_01', 10.6, -10.8, -0.6)
M.put('SM_Prop_Goblin_Loot_01', 2.9, -11.9, -0.3)
M.put('SM_Prop_Bone_Pile_01', -5.4, 1.7, 0.8)
M.put('SM_Prop_Bone_Pile_01', 6.2, 2.4, 2.1)
M.put('SM_Prop_Bone_Pile_01', -1.8, -12.1, 0.2)
M.put('SM_Prop_Campfire_01', 10.8, 1.6, 0.0)
M.circle(10.8, 1.6, 0, 0.7)

# ---------------- paliçada atrás do acampamento (na borda do mapa, só cenário)
for k, x in enumerate(range(-14, 15, 2)):
    M.put('SM_Env_Palisade_Broken_01' if k in (3, 11) else 'SM_Env_Palisade_01', x, -13.2, 0.0)
for side in (-1, 1):
    for k, z in enumerate(range(-12, 1, 2)):
        M.put('SM_Env_Palisade_Broken_01' if k == 4 else 'SM_Env_Palisade_01', side * 15.2, z, side * P2)

# ---------------- mata dentro da área jogável (com colisão) e muitos detalhes miúdos
# árvores grandes só nas beiradas: no meio e no sul elas tapariam o herói (a câmera fica ao sul dele)
TREES = [('SM_Env_Tree_Pine_Big_01', -12.6, 6.6), ('SM_Env_Tree_Pine_Big_02', -12.9, 11.2), ('SM_Env_Tree_Pine_Big_01', 12.5, 7.4),
         ('SM_Env_Tree_Pine_Big_02', 13.1, 11.6), ('SM_Env_Tree_Birch_01', -12.8, -1.6), ('SM_Env_Tree_Pine_Big_01', 13.2, -2.2),
         ('SM_Env_Tree_Pine_Big_02', -13.4, -5.8), ('SM_Env_Tree_Forest_01', 12.6, -8.8)]
for p, x, z in TREES:
    s = M.rnd.uniform(0.9, 1.1)
    M.put(p, x, z, M.rnd.uniform(0, 6.28), s=s)
    M.circle(x, z, 0, (0.3 if 'Birch' in p else 0.5 if 'Forest' in p else 0.45) * s)
for x, z, r in ((-9.2, 3.6, 0.3), (10.2, 3.9, 1.1), (-12.6, 2.4, 2.0), (12.8, 4.6, 0.6)):
    s = M.rnd.uniform(0.85, 1.05)
    M.put('SM_Env_Rocks_Moss_01', x, z, r, s=s)
    M.circle(x, z, 0, 0.95 * s)
for x, z, r in ((-7.4, 5.2, 0.45), (8.4, 8.8, -0.8), (-5.2, 9.6, 2.6)):
    M.put('SM_Env_Log_01', x, z, r)
    for bx in (-0.85, 0.0, 0.85):
        M.circle(x, z, r, 0.38, bx, 0.0)
for x, z in ((4.8, 5.0), (-10.4, 11.6), (11.8, -11.8), (5.8, 9.8), (-4.4, 6.8)):
    M.put('SM_Env_Stump_Forest_01', x, z, M.rnd.uniform(0, 6.28))
    M.circle(x, z, 0, 0.55)
for x, z in ((-4.2, 5.8), (2.4, 6.0), (-10.6, 8.6), (9.6, 6.0), (-2.4, 8.4), (5.4, 11.8), (-13.6, 8.4), (13.8, 9.0), (-6.6, 12.2), (12.0, 1.0)):
    M.put('SM_Env_Fern_01', x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.85, 1.2))
for x, z in ((-8.6, 7.6), (8.2, 8.0), (-2.0, 6.2), (1.8, 12.4), (-12.2, -11.0), (13.6, -6.6), (-5.2, 9.4)):
    M.put('SM_Env_Mushrooms_01', x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.8, 1.2))
for x, z in ((-13.8, 5.0), (13.6, 2.8), (-4.6, 12.4), (8.4, 12.4), (-11.6, -3.6), (11.8, -3.4)):
    M.put('SM_Env_Bush_Forest_01', x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.85, 1.15))

# ---------------- piso: chão de mata no resto; fora, mata fechada
for x in range(-14, 15, 2):
    for z in range(-12, 13, 2):
        if (x, z) not in M.tiles:
            M.tile('SM_Env_Forest_Ground_02' if M.rnd.random() < 0.35 else 'SM_Env_Forest_Ground_01', x, z)
for x in range(-24, 25, 2):
    for z in range(-20, 22, 2):
        if -15 < x < 15 and -13 < z < 13:
            continue
        if x == 0 and z >= 14:
            M.out_tile('SM_Env_Forest_Path_01', x, z, 0.0)
        else:
            M.out_tile('SM_Env_Forest_Ground_Far_01', x, z)
FORA = ['SM_Env_Tree_Pine_Big_01', 'SM_Env_Tree_Pine_Big_02', 'SM_Env_Tree_Forest_01', 'SM_Env_Tree_Pine_Big_01', 'SM_Env_Tree_Birch_01']
for k in range(64):
    for _ in range(200):
        x, z = M.rnd.uniform(-24, 24), M.rnd.uniform(-21, 22)
        if (abs(x) > 16.2 or abs(z) > 14.4) and not (abs(x) < 2.4 and z > 13):
            break
    M.put(FORA[k % len(FORA)], x, z, M.rnd.uniform(0, 6.28), s=M.rnd.uniform(0.95, 1.4), fora=1)

mapa = dict(nome='Floresta dos Goblins', tile=2.0, limites=dict(x=14.3, z=12.3), inicio=[0.0, 7.0, PI],
            tiles=list(M.tiles.values()) + M.outside, itens=M.items, covas=[], tendas=TENDAS, portais=PORTAIS,
            colisao=dict(circulos=M.circ, caixas=M.boxes))
os.makedirs(OUT, exist_ok=True)
json.dump(mapa, open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('floresta', len(mapa['tiles']), 'tiles', len(M.items), 'itens', len(TENDAS), 'tendas', len(M.circ), 'círculos', len(M.boxes), 'caixas')
