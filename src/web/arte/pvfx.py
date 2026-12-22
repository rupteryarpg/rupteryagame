#!/usr/bin/env python3
"""Monta pvfx-art.js com os efeitos do PVFX Foundry 1.0.0 (Pixel VFX Studio, CC0 1.0).
Uso: python3 -I arte/pvfx.py /caminho/do/pacote     (a pasta que tem pack.json)
Cada linha de L: nome no jogo, efeito do pacote, quadros (ini, fim) e ajustes:
  tom=(matiz 0-360, saturação x, valor x, faixa de matiz trocada)  ·  ponta=True alinha pela cabeça do projétil
  pivo=(x,y) troca a âncora do pacote  ·  miolo=n recorta n pixels do centro  ·  ate=n fica só com n pixels à frente da âncora  ·  atras=n apaga o que passa de n pixels atrás dela (resto de rastro)  ·  ms=duração de cada quadro, quando o original não serve
"""
import base64, colorsys, io, json, sys
from pathlib import Path
from PIL import Image
RAIZ = Path(sys.argv[1]); PACOTE = {e['id']: e for e in json.loads((RAIZ/'pack.json').read_text())['effects']}
# Efeitos que só existem no site (ver arte/pvfx-extra/LEIA.md): mesma forma do pacote, uma fileira de quadros.
EXTRA = Path(__file__).resolve().parent/'pvfx-extra'; FORA = {}
for f in EXTRA.glob('*/*/efeito.json'):
    e = json.loads(f.read_text()); FORA[e['id']] = f.parent; PACOTE[e['id']] = e
def fonte(ident):
    e = PACOTE[ident]
    if ident in FORA:
        w, h = e['size']; return Image.open(FORA[ident]/'sprite-sheet.png').convert('RGBA'), {'frames': [{'sheet': {'x': k*w, 'y': 0}, 'duration': {'numerator_ms': e['frame_ms'], 'denominator': 1}} for k in range(e['frames'])]}
    return Image.open(RAIZ/'effects'/ident/'lit/grid/sprite-sheet.png').convert('RGBA'), json.loads((RAIZ/'effects'/ident/'lit/grid/manifest.json').read_text())
ROXO = (278, 1, 1, None); ACO = (214, .95, 1.06, None); RUBRO = (356, 1.15, .96, None); OURO = (44, 1, 1.05, (200, 350))
L = [
 # Pyromancer
 ('pyro-bola', 'fire/fireball-impact', (0, 3), {}), ('pyro-estouro', 'fire/fireball-impact', (4, 13), {}),
 ('pyro-toque', 'impacts/punch-hit', (0, 10), {}), ('pyro-tornado', 'fire/fire-tornado', None, {}),
 ('pyro-chao', 'fire/ground-flames', None, {'miolo': 40}), ('pyro-sopro', 'fire/flamethrower', None, {}),
 ('pyro-meteoro', 'fire/meteor-strike', None, {}), ('pyro-arde', 'status/burning-aura', None, {}), ('pyro-mao', 'explosions/small-explosion', (0, 6), {}),
 # Arcanista
 ('arc-some', 'arcane/blink-out', None, {}), ('arc-surge', 'arcane/teleport-in', None, {}), ('arc-escudo', 'arcane/shield-shatter', None, {'pivo': (26, 50)}),
 ('arc-prende', 'status/frozen-chill', None, {'tom': ROXO}),
 # Mago (troca de dez/2026, a pedido do dono): orbe no ataque básico, dardo no Q, relógio (Time stop) no E, chuva no R e poço de gravidade no F. Só do site, em arte/pvfx-extra.
 ('arc-orbe', 'arcane/arcane-orb-projectile-site', (4, 8), {'ponta': True}), ('arc-orbe-estouro', 'arcane/arcane-orb-projectile-site', (9, 26), {}),
 ('arc-orbe-carga', 'arcane/arcane-orb-projectile-site', (0, 3), {'pivo': (15, 26)}), ('arc-dardo', 'projectiles/arcane-bolt-flight', None, {}),
 ('arc-chuva', 'arcane/arcane-rain', None, {}), ('arc-relogio', 'arcane/time-stop', None, {}), ('arc-poco', 'arcane/gravity-well', None, {}),
 # Knight
 ('aco-combo', 'melee/sword-combo', None, {}), ('aco-golpe', 'impacts/parry', (1, 9), {}), ('aco-barreira', 'holy/barrier-block', None, {'pivo': (20, 28)}),
 ('aco-estocada', 'melee/spear-thrust', None, {}), ('aco-vento', 'wind/whirlwind', None, {'tom': (212, .9, 1.15, (60, 200))}), ('po', 'smoke/dust-puff', None, {}),
 # Viking
 ('vk-raio', 'lightning/lightning-strike', None, {}), ('vk-faisca', 'status/electrified', None, {}), ('vk-choque', 'lightning/static-burst', (1, 10), {}),
 ('vk-golpe', 'impacts/crit-hit', (1, 9), {}), ('vk-furia', 'status/power-up-aura', None, {'tom': RUBRO}), ('vk-impeto', 'status/power-up-aura', None, {}),
 # Anão
 ('an-martelo', 'melee/hammer-smash', None, {}), ('an-pedra', 'nature/boulder-toss', (1, 4), {'bola': True}), ('an-pedregulho', 'nature/boulder-toss', (6, 20), {}),
 ('an-lava', 'fire/lava-burst', None, {}), ('an-vapor', 'smoke/steam-vent', None, {}), ('an-espinho', 'nature/earth-spike', None, {}), ('an-cratera', 'explosions/big-explosion', None, {}),
 # Arqueiro
 ('arq-flecha', 'projectiles/arrow-impact', (1, 2), {'ponta': True}), ('arq-crava', 'projectiles/arrow-impact', (3, 14), {}), ('arq-vento', 'wind/wind-gust', None, {}),
 ('arq-folhas', 'nature/leaf-storm', None, {'pivo': (16, 27)}), ('arq-lamina', 'wind/wind-blade', (2, 7), {'ponta': True}), ('arq-corte', 'wind/wind-blade', (8, 14), {'pivo': (66, 22)}),
 # Clériga
 ('luz-orbe', 'arcane/arcane-orb-projectile', (5, 8), {'ponta': True, 'tom': OURO}), ('luz-toque', 'arcane/arcane-orb-projectile', (9, 18), {'tom': OURO}),
 ('luz-castigo', 'holy/holy-smite', (0, 11), {}), ('luz-cura', 'holy/holy-heal', None, {}), ('luz-solo', 'holy/regen-aura', None, {'tom': (46, 1.15, 1.08, (60, 200))}),
 ('luz-feixe', 'holy/divine-beam', None, {}), ('luz-milagre', 'holy/resurrect', None, {}), ('luz-penas', 'holy/angel-feathers', None, {}), ('luz-redoma', 'holy/shield-bubble', None, {}),
 # Monge: a nuvem do salto (só no site), o impacto da queda e a fenda do Tremor
 ('mg-salto', 'impacts/death-poof', None, {}), ('mg-impacto', 'impacts/ground-slam', None, {}), ('mg-fenda', 'nature/fissure', None, {'ate': 52}),
 # Monstros (dez/2026). O resto do que eles usam é folha das classes. Quadros vazios do fim ficam de fora.
 ('mb-sombra', 'shadow/shadow-bolt', (2, 6), {'ponta': True}), ('mb-sombra-bate', 'shadow/shadow-bolt', (8, 15), {}), ('mb-raio', 'arcane/arcane-beam', None, {}),
 ('mb-tentaculo', 'shadow/shadow-tendrils', (0, 19), {}), ('mb-garra', 'melee/shadow-claw', (0, 9), {}), ('mb-garra-fogo', 'melee/shadow-claw', (0, 9), {'tom': (20, 1.25, 1.35, (180, 360))}),
 ('mb-arranha', 'melee/shadow-claw', (2, 9), {'tom': (356, 1.25, 1.15, (180, 360))}), ('mb-talho', 'impacts/punch-hit', (1, 7), {'tom': (356, 1.15, .96, (0, 70))}),
 ('mb-acido', 'nature/acid-spit', (1, 4), {'ponta': True}), ('mb-acido-bate', 'projectiles/poison-dart', (4, 13), {'atras': 20}), ('mb-acido-chao', 'nature/acid-splash', (0, 24), {}), ('mb-bolha', 'water/bubble-burst', (1, 9), {}),
 ('mb-brilho', 'ui/treasure-glint', (0, 5), {'miolo': 32, 'tom': (46, .4, 1.1, (0, 80))}),
]
def so_a_partir(im, x):
    o = Image.new('RGBA', im.size); o.paste(im.crop((x, 0, im.width, im.height)), (x, 0)); return o
def tinge(im, tom):
    alvo, sat, val, faixa = tom; px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
            if faixa and not (faixa[0] <= h*360 <= faixa[1]): continue
            if not faixa and alvo > 340: h2 = (alvo + (h*360 - 30)*.45)/360 % 1          # do ouro para o rubro, mantendo a rampa
            elif not faixa: h2 = (alvo + (h*360 - 212)*.5)/360 % 1
            else: h2 = alvo/360
            r, g, b = colorsys.hsv_to_rgb(h2, min(1, s*sat), min(1, v*val)); px[x, y] = (round(r*255), round(g*255), round(b*255), a)
    return im
saida, bytes_ = [], 0
for nome, ident, corte, op in L:
    folha, m = fonte(ident); e = PACOTE[ident]; w, h = e['size']; px, py = op.get('pivo') or e['pivot']; ini, fim = corte or (0, e['frames']-1)
    Q, D = [], []
    for k in range(ini, fim+1):
        s = m['frames'][k]['sheet']; Q.append(folha.crop((s['x'], s['y'], s['x']+w, s['y']+h))); D.append(op.get('ms') or m['frames'][k]['duration']['numerator_ms']/m['frames'][k]['duration']['denominator'])
    if 'tom' in op: Q = [tinge(q, op['tom']) for q in Q]
    ancora = [(px, py)]*len(Q)
    if op.get('ponta') or op.get('bola'):                                              # cada quadro ancorado na cabeça do próprio projétil
        ancora = []
        for q in Q:
            a = q.getchannel('A').point(lambda v: 255 if v > 200 else 0); x0, y0, x1, y1 = a.getbbox()
            if op.get('bola'): lum = q.convert('L'); P = [(x, y) for y in range(y0, y1) for x in range(x0, x1) if q.getpixel((x, y))[3] > 200 and q.getpixel((x, y))[2] > q.getpixel((x, y))[0]*.9]; ancora.append((round(sum(p[0] for p in P)/len(P)), round(sum(p[1] for p in P)/len(P)))); continue
            col = next(c for c in ([y for y in range(h) if a.getpixel((x1-d, y))] for d in (3, 4, 5, 6, 2, 1)) if c); ancora.append((x1-4, round(sum(col)/len(col))))
    if 'ate' in op: Q = [q.crop((0, 0, px+op['ate'], h)) for q in Q]
    if 'atras' in op: Q = [so_a_partir(q, px-op['atras']) for q in Q]
    if 'miolo' in op: c = op['miolo']; Q = [q.crop((px-c//2, 0, px-c//2+c, h)) for q in Q]; ancora = [(c//2, py)]*len(Q)
    # Recorte comum: a menor caixa, em relação à âncora, que serve para todos os quadros.
    cx = [(q.getbbox(), a) for q, a in zip(Q, ancora)]; cx = [((b or (a[0], a[1], a[0]+1, a[1]+1)), a) for b, a in cx]
    l = max(a[0]-b[0] for b, a in cx); r = max(b[2]-a[0] for b, a in cx); t = max(a[1]-b[1] for b, a in cx); d = max(b[3]-a[1] for b, a in cx); l, r, t, d = [max(1, v) for v in (l, r, t, d)]
    cw, ch, n = l+r, t+d, len(Q); col = max(1, min(n, 2000//cw)); arte = Image.new('RGBA', (col*cw, -(-n//col)*ch)); xy = []
    for i, (q, a) in enumerate(zip(Q, ancora)):
        o = Image.new('RGBA', (cw, ch)); o.paste(q, (l-a[0], t-a[1])); arte.paste(o, (i % col*cw, i//col*ch)); xy.append([i % col*cw, i//col*ch])
    b = io.BytesIO(); arte.save(b, 'WEBP', lossless=True, quality=100, method=6, exact=False); bytes_ += b.tell()
    passo = 20; dura = [max(1, round(ms/passo)) for ms in D]                                                      # respeita o tempo de cada quadro
    saida.append(f'"{nome}":[{cw},{ch},{l},{t},{col},{json.dumps(dura, separators=(",", ":"))},"data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}"]')
# No arquivo cada folha é [largura, altura, âncora x, âncora y, colunas, duração de cada quadro em passos de 20 ms, imagem]. Ao carregar vira o objeto que o jogo usa:
# xy = canto do quadro em cada passo, n = passos, q[k] = passo em que começa o quadro k.
ABRE = '''.map(([k,[w,h,ax,ay,col,d,src]])=>{const xy=[],q=[0];d.forEach((n,i)=>{for(let j=0;j<n;j++)xy.push([i%col*w,Math.floor(i/col)*h]);q.push(xy.length)});return [k,{w,h,ax,ay,ms:20,n:xy.length,q,xy,src}]}))'''
Path(__file__).resolve().parent.parent.joinpath('pvfx-art.js').write_text('// Gerado por arte/pvfx.py. Arte do PVFX Foundry, de Pixel VFX Studio (https://pvfx.deimos.studio), CC0 1.0: pacote 1.0.0 e, em arte/pvfx-extra, o que só existe no site.\nconst PVFX=Object.fromEntries(Object.entries({\n' + ',\n'.join(saida) + '\n})' + ABRE + ';\n')
print(len(L), 'efeitos,', bytes_//1024, 'KB')
