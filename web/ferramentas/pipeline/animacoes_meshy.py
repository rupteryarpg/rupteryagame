#!/usr/bin/env python3
"""Biblioteca de animações do Laboratório (web/arte/laboratorio.html).

Converte GLBs baixados do Meshy (Animar → Baixar → glb, esqueleto Mixamo, "Tudo Adicionado") para o esqueleto
do jogo e salva um GLB leve por clipe, só com ossos e animação (sem malha), em
web/public/animacoes/<categoria>/<variante>/<arquivo>.glb, e atualiza web/public/animacoes/catalogo.json.

Uso (na raiz do repositório):
    python web/ferramentas/pipeline/animacoes_meshy.py arquivo1.glb [arquivo2.glb ...]

Retarget: para cada osso, a rotação no mundo em relação ao repouso (T) do Meshy é aplicada sobre o repouso do
esqueleto base do jogo (o do Monge); os nomes são os do Mixamo sem o prefixo "mixamorig:". O quadril leva a
translação, escalada pela altura do quadril. Rotações vão como SHORT normalizado (8 bytes por chave), 30 quadros/s.
Só numpy; não precisa do Blender.
"""
import json
import re
import struct
import sys
from pathlib import Path

import numpy as np

WEB = Path(__file__).resolve().parents[2]
SAIDA = WEB / 'public' / 'animacoes'
BASE = WEB / 'src' / 'modelos' / 'Monge.glb'
FPS = 30

OSSOS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
         'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
         'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
         'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']

# Nome no Meshy -> (categoria/variante, arquivo, nome no laboratório, tipo, repete)
# tipo: parado, correr, ataque, habilidade, defesa, dano, morte, esquiva, provocar
LIB = {
    # ---------------------------------------------------------------- Magos sem cajado (mãos livres)
    'mage_soell_cast':      ('magos/sem-cajado', 'feitico-mao-erguida', 'Feitiço com a mão erguida', 'habilidade', False),
    'mage_soell_cast_1':    ('magos/sem-cajado', 'feitico-disparo-frontal', 'Disparo frontal', 'ataque', False),
    'mage_soell_cast_2':    ('magos/sem-cajado', 'feitico-invocar-do-alto', 'Invocar do alto', 'habilidade', False),
    'mage_soell_cast_3':    ('magos/sem-cajado', 'feitico-empurrao-duas-maos', 'Empurrão com as duas mãos', 'habilidade', False),
    'mage_soell_cast_4':    ('magos/sem-cajado', 'feitico-investida-lateral', 'Investida lateral', 'ataque', False),
    'mage_soell_cast_6':    ('magos/sem-cajado', 'feitico-ajoelhado', 'Feitiço ajoelhado', 'habilidade', False),
    'mage_soell_cast_7':    ('magos/sem-cajado', 'feitico-rapido', 'Feitiço rápido', 'ataque', False),
    'mage_soell_cast_8':    ('magos/sem-cajado', 'feitico-curto', 'Feitiço curto', 'ataque', False),
    'Charged_Spell_Cast':   ('magos/sem-cajado', 'feitico-carregado', 'Feitiço carregado', 'habilidade', False),
    'Charged_Spell_Cast_1': ('magos/sem-cajado', 'feitico-carregado-2', 'Feitiço carregado 2', 'habilidade', False),
    'Charged_Ground_Slam':  ('magos/sem-cajado', 'impacto-no-chao', 'Impacto no chão', 'habilidade', False),
    'Magic_Genie':          ('magos/sem-cajado', 'invocacao', 'Invocação', 'habilidade', False),
    # ---------------------------------------------------------------- Guerreiros: uma espada (com ou sem escudo)
    'Combat_Stance':        ('guerreiros/uma-espada', 'guarda-espada-escudo', 'Guarda com espada e escudo', 'parado', True),
    'Left_Slash':           ('guerreiros/uma-espada', 'corte-esquerda', 'Corte para a esquerda', 'ataque', False),
    'Double_Combo_Attack':  ('guerreiros/uma-espada', 'combo-duplo', 'Combo duplo', 'ataque', False),
    'Triple_Combo_Attack':  ('guerreiros/uma-espada', 'combo-triplo', 'Combo triplo', 'habilidade', False),
    'Right_Hand_Sword_Slash': ('guerreiros/uma-espada', 'corte-mao-direita', 'Corte com a mão direita', 'ataque', False),
    'Thrust_Slash':         ('guerreiros/uma-espada', 'estocada-e-corte', 'Estocada e corte', 'ataque', False),
    'Charged_Slash':        ('guerreiros/uma-espada', 'corte-carregado', 'Corte carregado', 'habilidade', False),
    'Charged_Upward_Slash': ('guerreiros/uma-espada', 'corte-ascendente', 'Corte ascendente carregado', 'habilidade', False),
    'Sword_Judgment':       ('guerreiros/uma-espada', 'estocada-longa', 'Estocada longa', 'habilidade', False),
    'Shield_Push_Left':     ('guerreiros/uma-espada', 'empurrao-escudo', 'Empurrão de escudo', 'habilidade', False),
    'Sword_Parry':          ('guerreiros/uma-espada', 'aparar', 'Aparar com a espada', 'defesa', False),
    'Block1':               ('guerreiros/uma-espada', 'bloqueio', 'Bloqueio', 'defesa', False),
    'Sword_Shout':          ('guerreiros/uma-espada', 'grito-espada', 'Grito com a espada', 'provocar', False),
    'Weapon_Combo':         ('guerreiros/uma-espada', 'combo-arma', 'Combo com arma', 'ataque', False),
    'Weapon_Combo_2':       ('guerreiros/uma-espada', 'combo-arma-2', 'Combo com arma 2', 'ataque', False),
    # ---------------------------------------------------------------- Guerreiros: duas espadas
    'Double_Blade_Spin':    ('guerreiros/duas-espadas', 'giro-duas-laminas', 'Giro com duas lâminas', 'habilidade', False),
    # ---------------------------------------------------------------- Guerreiros: arma de duas mãos (machado, martelo, espadão)
    'Axe_Stance':           ('guerreiros/duas-maos', 'guarda-machado', 'Guarda com machado', 'parado', True),
    'Heavy_Hammer_Swing':   ('guerreiros/duas-maos', 'martelada', 'Martelada pesada', 'ataque', False),
    'Charged_Axe_Chop':     ('guerreiros/duas-maos', 'machadada-carregada', 'Machadada carregada', 'habilidade', False),
    'Axe_Spin_Attack':      ('guerreiros/duas-maos', 'giro-machado', 'Giro com machado', 'habilidade', False),
    'Reaping_Swing':        ('guerreiros/duas-maos', 'golpe-ceifador', 'Golpe ceifador', 'ataque', False),
    'Attack':               ('guerreiros/duas-maos', 'golpe-por-cima', 'Golpe por cima', 'ataque', False),
    'Two_Handed_Parry':     ('guerreiros/duas-maos', 'defesa-duas-maos', 'Defesa com as duas mãos', 'defesa', False),
    'Chest_Pound_Taunt':    ('guerreiros/duas-maos', 'provocacao-peito', 'Provocação batendo no peito', 'provocar', False),
    # ---------------------------------------------------------------- Lutadores (mãos livres)
    'Kung_Fu_Punch':        ('lutadores/maos-livres', 'soco-kung-fu', 'Soco de kung fu', 'ataque', False),
    'Punch_Forward_with_Both_Fists': ('lutadores/maos-livres', 'golpe-duas-maos', 'Golpe com os dois punhos', 'habilidade', False),
    'Punch_Combo':          ('lutadores/maos-livres', 'combo-socos', 'Combo de socos', 'ataque', False),
    'Punch_Combo_1':        ('lutadores/maos-livres', 'combo-socos-2', 'Combo de socos 2', 'ataque', False),
    'Punch_Combo_2':        ('lutadores/maos-livres', 'combo-socos-3', 'Combo de socos 3', 'ataque', False),
    'Elbow_Strike':         ('lutadores/maos-livres', 'cotovelada', 'Cotovelada', 'ataque', False),
    'Spartan_Kick':         ('lutadores/maos-livres', 'chute-espartano', 'Chute espartano', 'habilidade', False),
    'Roundhouse_Kick':      ('lutadores/maos-livres', 'chute-circular', 'Chute circular', 'ataque', False),
    'Lunge_Spin_Kick':      ('lutadores/maos-livres', 'chute-giratorio', 'Chute giratório com avanço', 'habilidade', False),
    'Flying_Fist_Kick':     ('lutadores/maos-livres', 'chute-voador', 'Chute voador', 'habilidade', False),
    'Sweeping_Kick':        ('lutadores/maos-livres', 'rasteira', 'Rasteira', 'habilidade', False),
    'Leg_Sweep':            ('lutadores/maos-livres', 'rasteira-2', 'Rasteira 2', 'habilidade', False),
    'High_Kick':            ('lutadores/maos-livres', 'chute-alto', 'Chute alto', 'ataque', False),
    'Dodge_and_Counter':    ('lutadores/maos-livres', 'esquiva-e-contra', 'Esquiva e contra-ataque', 'defesa', False),
    'Counterstrike':        ('lutadores/maos-livres', 'contra-ataque', 'Contra-ataque', 'defesa', False),
    # ---------------------------------------------------------------- Arqueiros
    'Archery_Shot':         ('arqueiros/arco', 'tiro', 'Tiro com arco', 'ataque', False),
    'Archery_Shot_1':       ('arqueiros/arco', 'tiro-2', 'Tiro com arco 2', 'ataque', False),
    'Archery_Shot_2':       ('arqueiros/arco', 'tiro-3', 'Tiro com arco 3', 'ataque', False),
    'Draw_and_Shoot_from_Back': ('arqueiros/arco', 'sacar-das-costas', 'Sacar da aljava e atirar', 'habilidade', False),
    'Female_Bow_Charge_Left_Hand': ('arqueiros/arco', 'correr-com-arco', 'Correr com o arco', 'correr', True),
    'Archery_Aim_with_Lateral_Scan': ('arqueiros/arco', 'mirar-varrendo', 'Mirar varrendo', 'parado', True),
    'Hit_Reaction_with_Bow': ('arqueiros/arco', 'dano-com-arco', 'Dano segurando o arco', 'dano', False),
    'CrouchLookAroundBow':  ('arqueiros/arco', 'agachada-com-arco', 'Agachado com o arco', 'parado', True),
    # ---------------------------------------------------------------- Atiradores (pistola)
    'Cowboy_Quick_Draw_Shooting': ('atiradores/pistola', 'saque-rapido', 'Saque rápido', 'habilidade', False),
    'Side_Shot':            ('atiradores/pistola', 'tiro-de-lado', 'Tiro de lado', 'ataque', False),
    'Run_and_Shoot':        ('atiradores/pistola', 'correr-atirando', 'Correr atirando', 'correr', True),
    'Draw_and_Shoot_Left':  ('atiradores/pistola', 'sacar-e-atirar', 'Sacar e atirar à esquerda', 'ataque', False),
    'Forward_Roll_and_Fire': ('atiradores/pistola', 'rolar-e-atirar', 'Rolar e atirar', 'esquiva', False),
    'Standing_Reload':      ('atiradores/pistola', 'recarregar', 'Recarregar', 'habilidade', False),
    'Running_Reload':       ('atiradores/pistola', 'recarregar-correndo', 'Recarregar correndo', 'correr', True),
    # ---------------------------------------------------------------- Comum (qualquer classe)
    'Running':              ('comum/todos', 'correr-padrao', 'Correr (padrão do Meshy)', 'correr', True),
    'Run_02':               ('comum/todos', 'correr', 'Correr', 'correr', True),
    'run_fast_3':           ('comum/todos', 'correr-rapido', 'Correr rápido', 'correr', True),
    'Lean_Forward_Sprint':  ('comum/todos', 'disparada', 'Disparada inclinada', 'correr', True),
    'Standard_Forward_Charge': ('comum/todos', 'investida', 'Investida', 'correr', True),
    'Rifle_Charge':         ('comum/todos', 'investida-duas-maos', 'Investida segurando com as duas mãos', 'correr', True),
    'Idle':                 ('comum/todos', 'parado', 'Parado', 'parado', True),
    'Idle_02':              ('comum/todos', 'parado-2', 'Parado 2', 'parado', True),
    'Hit_Reaction':         ('comum/todos', 'dano', 'Dano', 'dano', False),
    'Hit_Reaction_1':       ('comum/todos', 'dano-2', 'Dano 2', 'dano', False),
    'Hit_Reaction_to_Waist': ('comum/todos', 'dano-na-cintura', 'Dano na cintura', 'dano', False),
    'Face_Punch_Reaction':  ('comum/todos', 'dano-no-rosto', 'Dano no rosto', 'dano', False),
    'BeHit_FlyUp':          ('comum/todos', 'arremessado', 'Arremessado para trás', 'dano', False),
    'Electrocution_Reaction': ('comum/todos', 'eletrocutado', 'Eletrocutado', 'dano', False),
    'Dead':                 ('comum/todos', 'morte-de-joelhos', 'Morte de joelhos', 'morte', False),
    'dying_backwards':      ('comum/todos', 'morte-para-tras', 'Morte caindo para trás', 'morte', False),
    'Knock_Down':           ('comum/todos', 'derrubado', 'Derrubado', 'morte', False),
    'Shot_and_Fall_Backward': ('comum/todos', 'morte-tombo-para-tras', 'Atingido e cai para trás', 'morte', False),
    'Shot_and_Fall_Forward': ('comum/todos', 'morte-para-frente', 'Atingido e cai para a frente', 'morte', False),
    'Electrocuted_Fall':    ('comum/todos', 'morte-eletrocutado', 'Queda eletrocutado', 'morte', False),
    'Fall_Dead_from_Abdominal_Injury': ('comum/todos', 'morte-ferido', 'Morte ferido na barriga', 'morte', False),
    'Roll_Dodge':           ('comum/todos', 'rolamento', 'Rolamento', 'esquiva', False),
    'Stand_Dodge':          ('comum/todos', 'esquiva', 'Esquiva em pé', 'esquiva', False),
    'Stand_Dodge_2':        ('comum/todos', 'esquiva-2', 'Esquiva em pé 2', 'esquiva', False),
    'Back_Jump':            ('comum/todos', 'salto-para-tras', 'Salto para trás', 'esquiva', False),
}


# Classes do laboratório. "modelos": modelos do jogo cujos clipes próprios também aparecem nessa variante;
# "previa": personagem mostrado ao abrir a variante.
CATEGORIAS = [
    {'id': 'magos', 'nome': 'Magos', 'descricao': 'Para todo tipo de mago, herói ou NPC.', 'variantes': [
        {'id': 'com-cajado', 'nome': 'Com cajado', 'previa': 'Mago', 'modelos': ['Mago', 'Druida', 'Necromante'],
         'descricao': 'Cajado numa das mãos ou nas duas. Hoje vêm dos magos do jogo; o Meshy não tem feitiços com cajado.'},
        {'id': 'sem-cajado', 'nome': 'Sem cajado', 'previa': 'Mago', 'modelos': [], 'sem_arma': True,
         'descricao': 'Feitiços com as mãos livres (biblioteca do Meshy).'}]},
    {'id': 'guerreiros', 'nome': 'Guerreiros', 'descricao': 'Corpo a corpo com armas.', 'variantes': [
        {'id': 'uma-espada', 'nome': 'Uma espada', 'previa': 'Guerreiro', 'modelos': ['Guerreiro'],
         'descricao': 'Uma espada, com ou sem escudo.'},
        {'id': 'duas-espadas', 'nome': 'Duas espadas', 'previa': 'Ninja', 'modelos': ['Ninja'],
         'descricao': 'Uma lâmina em cada mão (espadas, adagas ou facas).'},
        {'id': 'duas-maos', 'nome': 'Duas mãos', 'previa': 'GoblinBruto', 'modelos': [],
         'descricao': 'Uma arma pesada segura com as duas mãos: machado, martelo, espadão ou clava.'}]},
    {'id': 'lutadores', 'nome': 'Lutadores', 'descricao': 'Socos e chutes, sem arma.', 'variantes': [
        {'id': 'maos-livres', 'nome': 'Mãos livres', 'previa': 'Monge', 'modelos': ['Monge'], 'sem_arma': True,
         'descricao': 'Artes marciais: socos, palmas, chutes e esquivas.'}]},
    {'id': 'arqueiros', 'nome': 'Arqueiros', 'descricao': 'Ataque à distância com arco.', 'variantes': [
        {'id': 'arco', 'nome': 'Arco', 'previa': 'Arqueira', 'modelos': ['Arqueira'],
         'descricao': 'Os tiros do Meshy miram para o lado do personagem (postura de arqueiro de verdade).'}]},
    {'id': 'atiradores', 'nome': 'Atiradores', 'descricao': 'Armas de fogo.', 'variantes': [
        {'id': 'pistola', 'nome': 'Pistola', 'previa': 'Cowboy', 'modelos': ['Cowboy'],
         'descricao': 'Revólver ou pistola numa das mãos.'}]},
    {'id': 'monstros', 'nome': 'Monstros', 'descricao': 'Inimigos do jogo.', 'variantes': [
        {'id': 'mortos-vivos', 'nome': 'Mortos-vivos', 'previa': 'Zumbi', 'modelos': ['Esqueleto', 'Zumbi', 'Carnical'],
         'descricao': 'Esqueleto, zumbi e carniçal.'},
        {'id': 'goblins', 'nome': 'Goblins', 'previa': 'Goblin', 'modelos': ['Goblin', 'GoblinFacas', 'GoblinBruto'],
         'descricao': 'Goblin, goblin das facas e goblin bruto.'}]},
    {'id': 'comum', 'nome': 'Comum', 'descricao': 'Correr, dano, morte e esquiva: servem para qualquer classe.', 'variantes': [
        {'id': 'todos', 'nome': 'Todas as classes', 'previa': 'Guerreiro', 'modelos': [],
         'descricao': 'Use com qualquer personagem. No jogo ninguém anda: todos só correm.'}]},
]


# ------------------------------------------------------------------------------------------------ glTF
COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def ler_glb(caminho):
    b = Path(caminho).read_bytes()
    assert b[:4] == b'glTF', f'{caminho}: não é GLB'
    pos, js, binario = 12, None, b''
    while pos < len(b):
        n, tipo = struct.unpack('<II', b[pos:pos + 8])
        dado = b[pos + 8:pos + 8 + n]
        if tipo == 0x4E4F534A:
            js = json.loads(dado)
        elif tipo == 0x004E4942:
            binario = dado
        pos += 8 + n
    return js, binario


def acessor(js, binario, i):
    a = js['accessors'][i]
    v = js['bufferViews'][a['bufferView']]
    if 'extensions' in v:
        raise SystemExit('GLB comprimido (meshopt/draco) não é suportado: baixe o GLB original do Meshy.')
    tipo = COMP[a['componentType']]
    k = NCOMP[a['type']]
    ini = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    passo = v.get('byteStride', 0) or np.dtype(tipo).itemsize * k
    bruto = np.frombuffer(binario, dtype=np.uint8, count=passo * (a['count'] - 1) + np.dtype(tipo).itemsize * k, offset=ini)
    linhas = np.lib.stride_tricks.as_strided(bruto, shape=(a['count'], np.dtype(tipo).itemsize * k), strides=(passo, 1))
    x = np.frombuffer(np.ascontiguousarray(linhas).tobytes(), dtype=tipo).reshape(a['count'], k).astype(np.float64)
    if a.get('normalized'):
        x /= {np.int8: 127.0, np.uint8: 255.0, np.int16: 32767.0, np.uint16: 65535.0}[tipo]
        if tipo in (np.int8, np.int16):
            x = np.maximum(x, -1.0)
    return x if k > 1 else x[:, 0]


# ------------------------------------------------------------------------------------------------ quatérnios (x, y, z, w)
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0)
    bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by,
                     aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw,
                     aw * bw - ax * bx - ay * by - az * bz], -1)


def qinv(q):
    return q * np.array([-1, -1, -1, 1.0])


def qnorm(q):
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def qrot(q, v):
    qv = np.concatenate([v, np.zeros(v.shape[:-1] + (1,))], -1)
    return qmul(qmul(q, qv), qinv(q))[..., :3]


def qslerp(a, b, t):
    d = np.sum(a * b, -1, keepdims=True)
    b = np.where(d < 0, -b, b)
    d = np.abs(d)
    t = t[..., None] if np.ndim(t) else t
    perto = d > 0.9995
    th = np.arccos(np.clip(d, -1, 1))
    s = np.sin(th)
    s = np.where(s == 0, 1, s)
    wa = np.where(perto, 1 - t, np.sin((1 - t) * th) / s)
    wb = np.where(perto, t, np.sin(t * th) / s)
    return qnorm(wa * a + wb * b)


def mat2q(m):
    m = m / np.linalg.norm(m, axis=0, keepdims=True)
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1.0) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        q = [0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        q = [(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else:
        s = np.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s]
    return qnorm(np.array(q))


# ------------------------------------------------------------------------------------------------ esqueletos
def nome_osso(n):
    return re.sub(r'^.*[:|]', '', n or '')


class Esqueleto:
    """Nós de um glTF com TRS de repouso; fk() devolve rotação e posição no mundo por quadro."""

    def __init__(self, js):
        self.nos = js['nodes']
        self.pai = {}
        for i, n in enumerate(self.nos):
            for c in n.get('children', []):
                self.pai[c] = i
        self.idx = {}
        for i, n in enumerate(self.nos):
            nb = nome_osso(n.get('name'))
            if nb in OSSOS and nb not in self.idx:
                self.idx[nb] = i

    def trs(self, i):
        n = self.nos[i]
        if 'matrix' in n:
            m = np.array(n['matrix'], float).reshape(4, 4).T
            s = np.linalg.norm(m[:3, :3], axis=0)
            return m[:3, 3].copy(), mat2q(m[:3, :3]), s
        return (np.array(n.get('translation', [0, 0, 0]), float), np.array(n.get('rotation', [0, 0, 0, 1]), float),
                np.array(n.get('scale', [1, 1, 1]), float))

    def cadeia(self, i):
        c = [i]
        while c[-1] in self.pai:
            c.append(self.pai[c[-1]])
        return c[::-1]

    def mundo(self, i, local=None, nq=1):
        """Rotação (nq,4) e posição (nq,3) do nó i no mundo; local[j] = (t, r, s) animados (nq, ...) por nó."""
        local = local or {}
        R = np.tile([0, 0, 0, 1.0], (nq, 1))
        P = np.zeros((nq, 3))
        S = np.ones((nq, 3))
        for j in self.cadeia(i):
            t, r, s = local.get(j, (None, None, None))
            t0, r0, s0 = self.trs(j)
            t = np.broadcast_to(t0 if t is None else t, (nq, 3))
            r = np.broadcast_to(r0 if r is None else r, (nq, 4))
            s = np.broadcast_to(s0 if s is None else s, (nq, 3))
            P = P + qrot(R, S * t)
            R = qnorm(qmul(R, r))
            S = S * s
        return R, P


def amostrar(js, binario, anim, fps=FPS):
    """Canais da animação amostrados a fps: {nó: (t|None, r|None, s|None)}, duração."""
    dur = 0.0
    canais = []
    for c in anim['channels']:
        sp = anim['samplers'][c['sampler']]
        tin = acessor(js, binario, sp['input'])
        out = acessor(js, binario, sp['output'])
        if sp.get('interpolation') == 'CUBICSPLINE':
            out = out.reshape(len(tin), 3, -1)[:, 1]
        dur = max(dur, float(tin[-1]))
        canais.append((c['target'].get('node'), c['target']['path'], tin, out, sp.get('interpolation', 'LINEAR')))
    n = max(2, int(round(dur * fps)) + 1)
    tq = np.minimum(np.arange(n) / fps, dur)
    local = {}
    for no, path, tin, out, interp in canais:
        if no is None or path not in ('translation', 'rotation', 'scale'):
            continue
        k = np.clip(np.searchsorted(tin, tq, side='right') - 1, 0, len(tin) - 1)
        k1 = np.minimum(k + 1, len(tin) - 1)
        dt = np.where(tin[k1] > tin[k], tin[k1] - tin[k], 1)
        u = np.clip((tq - tin[k]) / dt, 0, 1)
        if interp == 'STEP':
            u = np.zeros_like(u)
        if path == 'rotation':
            v = qslerp(qnorm(out[k]), qnorm(out[k1]), u)
        else:
            v = out[k] + (out[k1] - out[k]) * u[:, None]
        t, r, s = local.get(no, (None, None, None))
        local[no] = (v if path == 'translation' else t, v if path == 'rotation' else r, v if path == 'scale' else s)
    return local, tq, dur


# ------------------------------------------------------------------------------------------------ base do jogo
def esqueleto_base():
    js, _ = ler_glb(BASE)
    sk = Esqueleto(js)
    faltam = [o for o in OSSOS if o not in sk.idx]
    assert not faltam, f'ossos ausentes no esqueleto base: {faltam}'
    pai = {}
    for o in OSSOS:
        p = sk.pai.get(sk.idx[o])
        pai[o] = nome_osso(sk.nos[p]['name']) if p is not None and nome_osso(sk.nos[p]['name']) in OSSOS else None
    repouso = {o: sk.trs(sk.idx[o]) for o in OSSOS}
    Rw = {o: sk.mundo(sk.idx[o])[0][0] for o in OSSOS}
    Pw = {o: sk.mundo(sk.idx[o])[1][0] for o in OSSOS}
    return pai, repouso, Rw, Pw


def repouso_fonte(js, binario, sk):
    """Repouso do Meshy: matrizes inversas de bind da skin (pose T de verdade); sem skin, o TRS dos nós."""
    Rw, Pw = {}, {}
    if js.get('skins'):
        skin = js['skins'][0]
        ibm = acessor(js, binario, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        for k, j in enumerate(skin['joints']):
            nb = nome_osso(js['nodes'][j].get('name'))
            if nb in OSSOS:
                m = np.linalg.inv(ibm[k])
                Rw[nb] = mat2q(m[:3, :3])
                Pw[nb] = m[:3, 3]
        # a skin vale no espaço da malha: leva para o mundo com o pai comum dos ossos (Armature do Meshy)
        raiz = sk.idx['Hips']
        if raiz in sk.pai:
            Rp, Pp = sk.mundo(sk.pai[raiz])
            Rp, Pp = Rp[0], Pp[0]
            esc = np.ones(3)
            for j in sk.cadeia(sk.pai[raiz]):
                esc = esc * sk.trs(j)[2]
            for nb in list(Rw):
                Rw[nb] = qnorm(qmul(Rp, Rw[nb]))
                Pw[nb] = Pp + qrot(Rp, esc * Pw[nb])
    for nb, i in sk.idx.items():
        if nb not in Rw:
            R, P = sk.mundo(i)
            Rw[nb], Pw[nb] = R[0], P[0]
    return Rw, Pw


FILHO = {'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head',
         'LeftShoulder': 'LeftArm', 'LeftArm': 'LeftForeArm', 'LeftForeArm': 'LeftHand',
         'RightShoulder': 'RightArm', 'RightArm': 'RightForeArm', 'RightForeArm': 'RightHand',
         'LeftUpLeg': 'LeftLeg', 'LeftLeg': 'LeftFoot', 'LeftFoot': 'LeftToeBase',
         'RightUpLeg': 'RightLeg', 'RightLeg': 'RightFoot', 'RightFoot': 'RightToeBase'}


def alinhar(a, b):
    """Menor rotação que leva a direção a até b."""
    a = a / np.linalg.norm(a)
    b = b / np.linalg.norm(b)
    c = np.cross(a, b)
    d = float(np.dot(a, b))
    if d < -0.9999:
        eixo = np.cross(a, [1, 0, 0]) if abs(a[0]) < 0.9 else np.cross(a, [0, 1, 0])
        return qnorm(np.array([*eixo, 0.0]))
    return qnorm(np.array([c[0], c[1], c[2], 1.0 + d]))


def retarget(js, binario, anim, base):
    pai, rep_b, Rw_b, Pw_b = base
    sk = Esqueleto(js)
    faltam = [o for o in OSSOS if o not in sk.idx]
    if faltam:
        raise SystemExit(f'o GLB não tem os ossos {faltam}: baixe com o esqueleto "Mixamo"')
    Rw_s, Pw_s = repouso_fonte(js, binario, sk)
    local, tq, dur = amostrar(js, binario, anim)
    nq = len(tq)
    Rm = {}
    for o in OSSOS:
        R, P = sk.mundo(sk.idx[o], local, nq)
        # A leva a direção do osso no repouso do jogo para a do Meshy: o osso aponta para onde o do Meshy aponta,
        # mesmo que os dois repousos em T não sejam idênticos (braço um pouco caído, pé mais aberto etc.)
        f = FILHO.get(o)
        A = alinhar(Pw_b[f] - Pw_b[o], Pw_s[f] - Pw_s[o]) if f else np.array([0, 0, 0, 1.0])
        Rm[o] = qnorm(qmul(qmul(qmul(R, qinv(Rw_s[o])), A), Rw_b[o]))
        if o == 'Hips':
            Ph = P
    rot = {}
    for o in OSSOS:
        p = pai[o]
        rot[o] = qnorm(qmul(qinv(Rm[p]), Rm[o])) if p else Rm[o]
        # continuidade (sem saltos de sinal entre quadros)
        q = rot[o]
        for i in range(1, nq):
            if np.dot(q[i], q[i - 1]) < 0:
                q[i] = -q[i]
    k = Pw_b['Hips'][1] / max(Pw_s['Hips'][1], 1e-6)
    hips = Pw_b['Hips'] + (Ph - Pw_s['Hips']) * k
    desl = hips[-1, [0, 2]] - hips[0, [0, 2]]
    alcance = np.max(np.linalg.norm(hips[:, [0, 2]] - hips[0, [0, 2]], axis=1))
    return rot, hips, tq, dur, float(np.linalg.norm(desl)), float(alcance)


# ------------------------------------------------------------------------------------------------ escrita
def escrever_glb(caminho, base, rot, hips, tq, nome_clipe, extras):
    pai, rep_b, _, _ = base
    nos = [{'name': 'Armature', 'children': [1]}]
    ordem = ['Hips'] + [o for o in OSSOS if o != 'Hips']
    idx = {o: i + 1 for i, o in enumerate(ordem)}
    for o in ordem:
        t, r, s = rep_b[o]
        n = {'name': o, 'translation': [round(float(x), 6) for x in t], 'rotation': [round(float(x), 7) for x in r]}
        filhos = [idx[c] for c in ordem if pai[c] == o]
        if filhos:
            n['children'] = filhos
        nos.append(n)
    blob = bytearray()
    views, accs = [], []

    def add(arr, comp, tipo, normalizado=False, minmax=False):
        while len(blob) % 4:
            blob.append(0)
        dado = np.ascontiguousarray(arr).tobytes()
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(dado)})
        blob.extend(dado)
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
        if normalizado:
            a['normalized'] = True
        if minmax:
            a['min'] = [float(arr.min())]
            a['max'] = [float(arr.max())]
        accs.append(a)
        return len(accs) - 1

    a_t = add(tq.astype(np.float32), 5126, 'SCALAR', minmax=True)
    samplers, canais = [], []
    for o in ordem:
        q = np.clip(np.round(rot[o] * 32767), -32767, 32767).astype(np.int16)
        samplers.append({'input': a_t, 'output': add(q, 5122, 'VEC4', normalizado=True), 'interpolation': 'LINEAR'})
        canais.append({'sampler': len(samplers) - 1, 'target': {'node': idx[o], 'path': 'rotation'}})
    samplers.append({'input': a_t, 'output': add(hips.astype(np.float32), 5126, 'VEC3'), 'interpolation': 'LINEAR'})
    canais.append({'sampler': len(samplers) - 1, 'target': {'node': idx['Hips'], 'path': 'translation'}})
    while len(blob) % 4:
        blob.append(0)
    js = {'asset': {'version': '2.0', 'generator': 'Rupterya animacoes_meshy.py'},
          'scene': 0, 'scenes': [{'name': nome_clipe, 'nodes': [0]}], 'nodes': nos,
          'animations': [{'name': nome_clipe, 'channels': canais, 'samplers': samplers}],
          'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}], 'extras': extras}
    jb = json.dumps(js, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    jb += b' ' * (-len(jb) % 4)
    total = 12 + 8 + len(jb) + 8 + len(blob)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_bytes(struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(jb), 0x4E4F534A) + jb
                        + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))


def identificar(nome_anim):
    """O nome do clipe no GLB do Meshy -> chave do LIB (aceita 'Armature|Nome|baselayer' e variações)."""
    partes = [p for p in re.split(r'[|]', nome_anim or '') if p and p.lower() not in ('armature', 'baselayer')]
    for p in partes + [nome_anim or '']:
        if p in LIB:
            return p
        for k in LIB:
            if k.lower() == p.lower():
                return k
    return None


def main(arquivos):
    base = esqueleto_base()
    catalogo_p = SAIDA / 'catalogo.json'
    cat = json.loads(catalogo_p.read_text('utf-8')) if catalogo_p.exists() else {'animacoes': []}
    por_id = {a['id']: a for a in cat.get('animacoes', [])}
    feitos, ignorados = [], []
    for arq in arquivos:
        js, binario = ler_glb(arq)
        for anim in js.get('animations', []):
            chave = identificar(anim.get('name'))
            if not chave:
                ignorados.append(anim.get('name'))
                continue
            pasta, slug, nome, tipo, repete = LIB[chave]
            rot, hips, tq, dur, desl, alcance = retarget(js, binario, anim, base)
            rel = f'{pasta}/{slug}.glb'
            cat_id, var = pasta.split('/')
            extras = {'fonte': 'Meshy (biblioteca de animações)', 'meshy': chave, 'categoria': cat_id, 'variante': var,
                      'nome': nome, 'tipo': tipo, 'fps': FPS, 'esqueleto': 'Rupterya (base: Monge)'}
            escrever_glb(SAIDA / rel, base, rot, hips, tq, slug, extras)
            por_id[rel[:-4]] = {'id': rel[:-4], 'categoria': cat_id, 'variante': var, 'nome': nome, 'tipo': tipo,
                                'arquivo': rel, 'duracao': round(dur, 3), 'quadros': len(tq), 'repete': repete,
                                'desloca_m': round(desl, 2), 'alcance_m': round(alcance, 2), 'fonte': 'Meshy', 'meshy': chave,
                                'kb': round((SAIDA / rel).stat().st_size / 1024, 1)}
            feitos.append(rel)
    cat['versao'] = 1
    cat['esqueleto'] = {'base': 'Monge', 'ossos': OSSOS, 'fps': FPS}
    cat['categorias'] = CATEGORIAS
    cat['animacoes'] = sorted(por_id.values(), key=lambda a: a['id'])
    cat = {k: cat[k] for k in ('versao', 'esqueleto', 'categorias', 'animacoes')}
    catalogo_p.parent.mkdir(parents=True, exist_ok=True)
    catalogo_p.write_text(json.dumps(cat, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    print(f'{len(feitos)} clipes salvos em {SAIDA}')
    for f in feitos:
        print('  ', f)
    if ignorados:
        print('sem entrada no LIB (ignorados):', ignorados)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
