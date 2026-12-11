"""O Salão da Guilda dos Aventureiros: o lugar central do jogo (substitui a cidade). Interior fechado, sem portais:
as caçadas saem do balcão de missões. Escreve out/guilda/mapa.json.
Coordenadas do three.js (x leste, z sul, para a câmera). Salão: x em [-12, 12], z em [-9, 9]."""
import os, json, math
from mapa_comum import Mapa, P2

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'guilda')
M = Mapa(77)
PI = math.pi

# ---------------- piso de tábuas e tapete no meio
for x in range(-11, 12, 2):
    for z in range(-8, 9, 2):
        M.tile('SM_Guild_Floor_02' if M.rnd.random() < 0.25 else 'SM_Guild_Floor_01', x, z, M.rnd.choice([0, PI]))
M.put('SM_Guild_Seal_01', 0.0, 0.9, 0.0)   # o selo de Rupterya no meio do salão

# ---------------- paredes: fundo alto com janelas, lados altos, frente baixa (a câmera vê por cima)
for x in range(-11, 12, 2):
    M.put('SM_Guild_Wall_Window_01' if x in (-9, -5, 5, 9) else 'SM_Guild_Wall_01', x, -9.225, 0.0)
for z in range(-8, 9, 2):
    w = 'SM_Guild_Wall_Window_01' if z in (-4, 4) else 'SM_Guild_Wall_01'
    M.put(w, -12.225, z, P2)
    M.put(w, 12.225, z, -P2)
for x in range(-11, 12, 2):
    M.put('SM_Guild_Wall_Low_01', x, 9.225, PI)
for x, z in ((-12.2, -9.2), (12.2, -9.2), (-12.2, 9.2), (12.2, 9.2), (-12.2, 0.0), (12.2, 0.0), (-6.0, -9.2), (6.0, -9.2)):
    M.put('SM_Guild_Pillar_01', x, z, 0.0)
M.box(0, -9.225, 0, -12.5, 12.5, -0.3, 0.3)
M.box(0, 9.225, 0, -12.5, 12.5, -0.3, 0.3)
for sx in (-1, 1):
    M.box(sx * 12.225, 0, 0, -0.3, 0.3, -9.5, 9.5)

# ---------------- balcão de missões no meio do fundo (o centro do salão): mural na parede, balcão na frente,
# estandartes dos lados. O jogo acha o balcão pelo nome da peça e o ponto de atendimento em 'balcao'.
M.put('SM_Guild_Board_01', 0.0, -9.0, 0.0)
M.put('SM_Guild_Counter_01', 0.0, -5.6, 0.0)
M.box(0.0, -5.6, 0.0, -1.75, 1.75, -0.6, 0.55)
M.box(0.0, -7.6, 0.0, -2.4, 2.4, -1.6, 1.3)     # atrás do balcão não se entra
for x in (-2.6, 2.6):
    M.put('SM_Guild_Banner_01', x, -9.0, 0.0)

# ---------------- lareira (nordeste) e troféu
M.put('SM_Guild_Fireplace_01', 7.6, -8.45, 0.0)
M.box(7.6, -8.45, 0.0, -2.0, 2.0, -0.9, 0.6)
M.put('SM_Guild_Trophy_01', 4.4, -9.0, 0.0)

# ---------------- lojas: alquimista (noroeste, contra a parede do fundo) e ferreiro (leste, contra a parede)
M.put('SM_Guild_Alchemy_01', -8.0, -8.22, 0.0)
M.box(-8.0, -8.22, 0.0, -1.5, 1.5, -1.05, 0.8)
M.put('SM_Guild_Forge_01', 11.0, 2.5, -P2)
M.box(11.0, 2.5, -P2, -1.65, 1.65, -0.85, 1.0)

# ---------------- mesas, canto de treino, barris e luzes
for x, z in ((-5.4, -1.6), (5.4, -1.6), (5.0, 4.8)):
    M.put('SM_Guild_Table_01', x, z, 0.0)
    M.box(x, z, 0.0, -1.7, 1.7, -1.05, 1.05)
M.put('SM_Guild_Rack_01', -11.55, 4.2, P2)
M.box(-11.55, 4.2, P2, -0.9, 0.9, -0.5, 0.2)
for x, z in ((-8.6, 2.6), (-8.6, 6.0)):
    M.put('SM_Guild_Dummy_01', x, z, M.rnd.uniform(-0.4, 0.4))
    M.circle(x, z, 0, 0.42)
for p, x, z, r in (('SM_Guild_Barrels_01', -11.0, -2.2, P2), ('SM_Guild_Crates_01', 11.0, -8.0, 0.3),
                   ('SM_Guild_Barrels_01', 11.0, 7.9, PI), ('SM_Guild_Crates_01', -11.0, 7.9, -0.2)):
    M.put(p, x, z, r)
    M.circle(x, z, 0, 0.95)
for x, z in ((-2.9, -4.4), (2.9, -4.4), (-2.9, 6.6), (2.9, 6.6), (-9.8, -4.6), (10.0, -5.4)):
    M.put('SM_Guild_Candelabra_01', x, z, 0.0)
    M.circle(x, z, 0, 0.3)

mapa = dict(nome='Salão da Guilda', tile=2.0, limites=dict(x=11.5, z=8.55), inicio=[0.0, 2.2, PI],
            tiles=list(M.tiles.values()), itens=M.items, covas=[], tendas=[], portais=[],
            balcao=dict(x=0.0, z=-4.45), colisao=dict(circulos=M.circ, caixas=M.boxes))
os.makedirs(OUT, exist_ok=True)
json.dump(mapa, open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('guilda', len(mapa['tiles']), 'tiles', len(M.items), 'itens', len(M.circ), 'círculos', len(M.boxes), 'caixas')
