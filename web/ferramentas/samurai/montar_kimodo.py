# Junta os .bvh do Kimodo ao Samurai: converte cada um para o esqueleto do jogo e monta a config do build.
# Uso: python3 -I montar_kimodo.py <pasta com os .bvh> <parado.glb da biblioteca> <config base Samurai.json> <saida/>
# Depois: python3 -I fontes/build_monstro.py -- <saida>/Samurai.json
#
# O nome do arquivo diz o clipe (sem acento ou com): idle/parado, andar/walk, correr/run, basico/basic, q/slash,
# w/dash, e/gust, ultimate/suspiro/final, dano/hit, morte/die. Com duas sementes do mesmo clipe, vale a de
# PREFERIDA abaixo (ou a primeira em ordem alfabética). O que faltar continua com o clipe da biblioteca.
import sys, os, json, re, subprocess, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
CLIPES = [  # (palavras no nome do arquivo, clipe do jogo, opções do clipe)
    (('idle', 'parado'), 'Idle', {'loop': True}),
    (('andar', 'walk'), 'Walk', {'loop': True, 'speed': 'auto'}),
    (('correr', 'run'), 'Run', {'loop': True, 'speed': 'auto'}),
    (('basico', 'basic'), 'Basic1', {'evento': 'hit_s', 'range': 2.4, 'fixo': True}),
    (('slash', 'corte', 'q'), 'Slash', {'evento': 'hit_s', 'range': 3, 'fixo': True}),
    (('dash', 'passo', 'w'), 'Dash', {'evento': 'cut_s', 'fixo': True}),
    (('gust', 'tambor', 'e'), 'Gust', {'evento': 'hit_s', 'range': 3.5, 'fixo': True}),
    (('ultimate', 'suspiro', 'final', 'r'), 'Final', {'evento': 'hit_s', 'fixo': True}),
    (('dano', 'hit'), 'Hit', {'fixo': True}),
    (('morte', 'die', 'death'), 'Die', {'fixo': True}),
]
PREFERIDA = {'Run': '21', 'Final': '21'}  # anotado no PC: correr-21 vai mais reto, ultimate-7 agacha no fim

def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

def main():
    pasta, parado, base, saida = sys.argv[1:5]
    os.makedirs(saida, exist_ok=True)
    cfg = json.load(open(base))
    achados = {}
    for f in sorted(os.listdir(pasta)):
        if not f.lower().endswith('.bvh'): continue
        n = sem_acento(os.path.splitext(f)[0]); tk = set(re.split(r'[^a-z0-9]+', n))
        for palavras, clipe, _ in CLIPES:  # letra sozinha (q, w, e, r) só vale como palavra inteira
            if any(p in tk if len(p) == 1 else p in n for p in palavras):
                achados.setdefault(clipe, []).append(f); break
    usados = {}
    for palavras, clipe, opc in CLIPES:
        fs = achados.get(clipe)
        if not fs: continue
        pref = PREFERIDA.get(clipe)
        f = next((x for x in fs if pref and re.search(r'(^|\D)' + pref + r'(\D|$)', x)), fs[0])
        destino = os.path.join(saida, clipe + '.glb')
        subprocess.run([sys.executable, '-I', os.path.join(AQUI, 'kimodo_para_jogo.py'), parado, os.path.join(pasta, f), destino, clipe], check=True)
        cfg['clipes'][clipe] = dict(opc, arquivo=os.path.abspath(destino))
        usados[clipe] = f
    json.dump(cfg, open(os.path.join(saida, 'Samurai.json'), 'w'), indent=1, ensure_ascii=False)
    print('[kimodo] do Kimodo:', ', '.join(f'{c} <- {f}' for c, f in usados.items()) or 'nenhum')
    print('[kimodo] da biblioteca:', ', '.join(c for c in cfg['clipes'] if c not in usados))

if __name__ == '__main__':
    main()
