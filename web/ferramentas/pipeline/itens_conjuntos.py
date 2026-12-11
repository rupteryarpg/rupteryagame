"""Conjuntos de classe e os itens novos (atributos de velocidade de ataque, recarga e crítico). No jogo eles só aparecem como
ícone (o que cai no chão é a bolsa de saque), então cada peça é uma variante de uma peça que já existe, repintada com o tom do
conjunto: o matiz das cores puxa para o tom, os neutros (metal, osso, pano cinza) escurecem ou clareiam, o ouro vira o metal
do conjunto e os brilhos ganham a cor de brilho dele. As cores novas entram na paleta com o nome '<cor>__<tom>'."""
import colorsys

# h: matiz alvo (0 a 1) · mix: quanto puxa · s, v: saturação e valor · vn, sn: valor e saturação dos neutros · ouro: metal · brilho
TONS = {
    'vigilia':    dict(h=0.76, mix=0.9, s=1.1, v=0.8, vn=0.55, ouro=None, brilho='#c27aff'),       # Mago: violeta e ouro
    'crepusculo': dict(h=0.02, mix=0.6, s=1.15, v=0.85, vn=0.6, ouro='#cfd3d9', brilho='#ff5a3a'),   # Cowboy: couro escuro, prata e carmim
    'lotus':      dict(h=0.12, mix=0.9, s=0.8, v=1.15, vn=1.2, ouro=None, brilho='#7dffb0'),       # Monge: branco, ouro e jade
    'bastiao':    dict(h=0.62, mix=0.85, s=1.1, v=0.85, vn=1.05, ouro=None, brilho='#9fd0ff'),     # Guerreiro: aço, azul real e ouro
    'falcao':     dict(h=0.30, mix=0.6, s=0.9, v=0.85, vn=0.9, ouro='#c08a4a', brilho='#c8ffd8'),  # Arqueira: verde-mata e bronze
    'bosque':     dict(h=0.33, mix=0.7, s=1.0, v=0.8, vn=0.7, ouro='#d6c06a', brilho='#9dff8a'),   # Druida: casca, musgo e brilho verde
    'lua':        dict(h=0.84, mix=0.85, s=1.0, v=0.7, vn=0.45, sn=0.2, ouro='#cfd3d9', brilho='#ff5ad8'), # Ninja: preto, ameixa e prata
    'pressa':     dict(h=0.38, mix=0.95, s=1.1, v=1.0, vn=1.0, ouro=None, brilho='#5aff9a'),
    'carrasco':   dict(h=0.0, mix=0.9, s=1.0, v=0.6, vn=0.35, ouro='#9ea3ab', brilho='#ff3b2a'),
    'ampulheta':  dict(h=0.1, mix=0.8, s=0.8, v=1.0, vn=0.95, sn=0.4, ouro=None, brilho='#7fd4ff'),
    'gelo':       dict(h=0.55, mix=0.95, s=0.8, v=1.1, vn=1.15, sn=0.18, ouro='#dfe8f2', brilho='#bfeaff'),
    'furia':      dict(h=0.03, mix=0.9, s=1.15, v=1.0, vn=0.9, ouro=None, brilho='#ff7a2a'),
    'necro':      dict(h=0.45, mix=0.9, s=1.0, v=0.9, vn=0.75, sn=0.35, ouro='#9ea3ab', brilho='#7dffcf'),
    'vento':      dict(h=0.48, mix=0.9, s=1.0, v=1.0, vn=1.0, ouro=None, brilho='#a8fff0'),
    'eclipse':    dict(h=0.07, mix=0.8, s=1.1, v=0.7, vn=0.3, ouro='#6a5a3a', brilho='#ff9a2a'),
    'relampago':  dict(h=0.6, mix=0.9, s=1.1, v=1.0, vn=1.0, ouro='#ffe45a', brilho='#ffe45a'),
}
OURO = {'gold', 'gold_d', 'gold_l', 'star', 'brass', 'bronze', 'silver', 'silver_d'}

# peça nova -> (peça de base, tom)
CONJUNTOS = {
    # Mago · Vigília do Arquimago
    'SM_Set_Vigilia_Arma_01': ('SM_Item_Staff_Bone_01', 'vigilia'), 'SM_Set_Vigilia_Cabeca_01': ('SM_Item_Hat_Archmage_01', 'vigilia'),
    'SM_Set_Vigilia_Peito_01': ('SM_Item_Robe_Arcane_01', 'vigilia'), 'SM_Set_Vigilia_Pernas_01': ('SM_Item_Pants_Starry_01', 'vigilia'),
    'SM_Set_Vigilia_Pes_01': ('SM_Item_Slippers_Astral_01', 'vigilia'), 'SM_Set_Vigilia_Sec_01': ('SM_Item_Grimoire_01', 'vigilia'),
    # Cowboy · Pistoleiro do Crepúsculo
    'SM_Set_Crepusculo_Arma_01': ('SM_Item_Revolver_Silver_01', 'crepusculo'), 'SM_Set_Crepusculo_Cabeca_01': ('SM_Item_Hat_Gunslinger_01', 'crepusculo'),
    'SM_Set_Crepusculo_Peito_01': ('SM_Item_Duster_01', 'crepusculo'), 'SM_Set_Crepusculo_Pernas_01': ('SM_Item_Chaps_01', 'crepusculo'),
    'SM_Set_Crepusculo_Pes_01': ('SM_Item_Boots_Spur_01', 'crepusculo'), 'SM_Set_Crepusculo_Sec_01': ('SM_Item_Bandolier_01', 'crepusculo'),
    # Monge · Punho do Lótus Dourado
    'SM_Set_Lotus_Arma_01': ('SM_Item_Bracers_Jade_01', 'lotus'), 'SM_Set_Lotus_Cabeca_01': ('SM_Item_Headband_Temple_01', 'lotus'),
    'SM_Set_Lotus_Peito_01': ('SM_Item_Robe_Master_01', 'lotus'), 'SM_Set_Lotus_Pernas_01': ('SM_Item_Pants_Master_01', 'lotus'),
    'SM_Set_Lotus_Pes_01': ('SM_Item_Geta_01', 'lotus'), 'SM_Set_Lotus_Sec_01': ('SM_Item_Bell_01', 'lotus'),
    # Guerreiro · Bastião do Juramento
    'SM_Set_Bastiao_Arma_01': ('SM_Item_Sword_Oath_01', 'bastiao'), 'SM_Set_Bastiao_Cabeca_01': ('SM_Item_Helm_Plume_01', 'bastiao'),
    'SM_Set_Bastiao_Peito_01': ('SM_Item_Mail_01', 'bastiao'), 'SM_Set_Bastiao_Pernas_01': ('SM_Item_Greaves_Steel_01', 'bastiao'),
    'SM_Set_Bastiao_Pes_01': ('SM_Item_Sabatons_01', 'bastiao'), 'SM_Set_Bastiao_Sec_01': ('SM_Item_Shield_Star_01', 'bastiao'),
    # Arqueira · Olho do Falcão
    'SM_Set_Falcao_Arma_01': ('SM_Item_Bow_Grove_01', 'falcao'), 'SM_Set_Falcao_Cabeca_01': ('SM_Item_Hood_Falcon_01', 'falcao'),
    'SM_Set_Falcao_Peito_01': ('SM_Item_Jerkin_01', 'falcao'), 'SM_Set_Falcao_Pernas_01': ('SM_Item_Leggings_Hunter_01', 'falcao'),
    'SM_Set_Falcao_Pes_01': ('SM_Item_Boots_Elven_01', 'falcao'), 'SM_Set_Falcao_Sec_01': ('SM_Item_Quiver_01', 'falcao'),
    # Druida · Coração do Bosque Antigo
    'SM_Set_Bosque_Arma_01': ('SM_Item_Staff_Crystal_01', 'bosque'), 'SM_Set_Bosque_Cabeca_01': ('SM_Item_Crown_Antler_01', 'bosque'),
    'SM_Set_Bosque_Peito_01': ('SM_Item_Robe_Moss_01', 'bosque'), 'SM_Set_Bosque_Pernas_01': ('SM_Item_Leggings_Bark_01', 'bosque'),
    'SM_Set_Bosque_Pes_01': ('SM_Item_Boots_Root_01', 'bosque'), 'SM_Set_Bosque_Sec_01': ('SM_Item_Totem_Stag_01', 'bosque'),
    # Ninja · Lua Silenciosa
    'SM_Set_Lua_Arma_01': ('SM_Item_Daggers_Viper_01', 'lua'), 'SM_Set_Lua_Cabeca_01': ('SM_Item_Mask_Oni_01', 'lua'),
    'SM_Set_Lua_Peito_01': ('SM_Item_Vest_Lamellar_01', 'lua'), 'SM_Set_Lua_Pernas_01': ('SM_Item_Shinguards_Ninja_01', 'lua'),
    'SM_Set_Lua_Pes_01': ('SM_Item_Tabi_Silk_01', 'lua'), 'SM_Set_Lua_Sec_01': ('SM_Item_Smoke_Bomb_01', 'lua'),
    # itens novos fora dos conjuntos
    'SM_Item_Ring_Haste_01': ('SM_Item_Ring_Ruby_01', 'pressa'), 'SM_Item_Ring_Executioner_01': ('SM_Item_Ring_Bone_01', 'carrasco'),
    'SM_Item_Ring_Hourglass_01': ('SM_Item_Ring_Ghost_01', 'ampulheta'), 'SM_Item_Ring_ColdBlood_01': ('SM_Item_Ring_Ruby_01', 'gelo'),
    'SM_Item_Amulet_Hourglass_01': ('SM_Item_Amulet_Ghost_01', 'ampulheta'), 'SM_Item_Beads_Fury_01': ('SM_Item_Beads_01', 'furia'),
    'SM_Item_Amulet_Necro_01': ('SM_Item_Amulet_Ghost_01', 'necro'), 'SM_Item_Cape_Wind_01': ('SM_Item_Cape_01', 'vento'),
    'SM_Item_Shroud_Moon_01': ('SM_Item_Shroud_01', 'lua'),
    'SM_Item_Staff_Eclipse_01': ('SM_Item_Staff_Ember_01', 'eclipse'), 'SM_Item_Revolver_Storm_01': ('SM_Item_Revolver_01', 'relampago'),
    'SM_Item_Bracers_Thunder_01': ('SM_Item_Bracers_Jade_01', 'relampago'), 'SM_Item_Sword_Executioner_01': ('SM_Item_Sword_Oath_01', 'carrasco'),
    'SM_Item_Bow_Twin_01': ('SM_Item_Bow_Grove_01', 'gelo'), 'SM_Item_Staff_Winter_01': ('SM_Item_Staff_Crystal_01', 'gelo'),
    'SM_Item_Daggers_Crimson_01': ('SM_Item_Daggers_Viper_01', 'carrasco'),
}


def _rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def _hex(c):
    return '#' + ''.join(f'{max(0, min(255, round(x * 255))):02x}' for x in c)


def tingir(nome, cor, t, brilhos):
    """A cor repintada pelo tom t."""
    r, g, b = _rgb(cor)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if nome in brilhos:
        th, ts, tv = colorsys.rgb_to_hsv(*_rgb(t['brilho']))
        return _hex(colorsys.hsv_to_rgb(th, ts, max(tv, v)))
    if nome in OURO and t['ouro']:
        th, ts, tv = colorsys.rgb_to_hsv(*_rgb(t['ouro']))
        return _hex(colorsys.hsv_to_rgb(th, ts, min(1.0, tv * v / 0.85)))
    if s < 0.15:   # neutro: ganha um pouco do matiz e escurece ou clareia
        return _hex(colorsys.hsv_to_rgb(t['h'] % 1.0, min(1.0, s + t.get('sn', 0.1)), min(1.0, v * t['vn'])))
    dh = ((t['h'] - h + 0.5) % 1.0) - 0.5
    return _hex(colorsys.hsv_to_rgb((h + dh * t['mix']) % 1.0, min(1.0, s * t['s']), min(1.0, v * t['v'])))


def registrar(PIECES, IPAL, IFLAT, IGLOW):
    """Cria as cores de cada tom (só as que as peças de base usam) e devolve as peças novas."""
    usadas = {}
    for novo, (base, tom) in CONJUNTOS.items():
        B, _ = PIECES[base]()
        usadas.setdefault(tom, set()).update(B.C)
    mapas = {}
    for tom, nomes in usadas.items():
        t, m = TONS[tom], {}
        for n in sorted(nomes):
            if n not in IPAL:
                continue
            d = f'{n}__{tom}'
            IPAL[d] = tingir(n, IPAL[n], t, IGLOW)
            if n in IFLAT:
                IFLAT.add(d)
            if n in IGLOW:
                mat, _rgbv = IGLOW[n][:2]
                IGLOW[d] = (f'{mat}_{tom}', _rgb(IPAL[d])) + tuple(IGLOW[n][2:])
            m[n] = d
        mapas[tom] = m

    def variante(base, tom):
        def fn():
            B, meta = PIECES[base]()
            B.C = [mapas[tom].get(c, c) for c in B.C]
            return B, dict(meta)
        return fn
    return {novo: variante(base, tom) for novo, (base, tom) in CONJUNTOS.items()}
