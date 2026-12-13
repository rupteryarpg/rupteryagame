#!/usr/bin/env python3
"""Monta o banco de sons das habilidades: corta, mistura e normaliza gravações reais (CC0 e CC BY 4.0)
num arquivo só (src/audio/sons/efeitos.mp3) e escreve os pontos de corte em src/audio/sons/banco.gerado.js.

Uso: SONS_BRUTOS=/pasta/com/as/gravacoes python3 ferramentas/sons/montar-banco.py
As gravações originais não ficam no repositório (são grandes); a lista de autores e licenças está em
src/audio/creditos.js e aparece no jogo em Controles > Créditos.
"""
import json, os, subprocess, sys
import numpy as np

SR = 44100
BRUTOS = os.environ.get('SONS_BRUTOS', '/home/claude/sfxraw')
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.normpath(os.path.join(AQUI, '..', '..', 'src', 'audio', 'sons'))
O, C, A, I = 'oculus/', 'cc0/', 'armas/', 'inst/'
WM = C + '100-CC0-wood-metal-SFX__'
CR, CR2 = C + '80-CC0-creature-SFX__', C + '80-CC0-creature-sfx-2__'
R80, R75, R40, R100 = C + '80-CC0-RPG-SFX__', C + '75-cc0-breaking-falling-hit-sfx__bfh1_', C + '40-cc0-water-splash-slime-sfx__', C + '100-CC0-SFX__'
WF, KR, BB = C + 'warfork-cc0__sounds__', C + 'kenney_rpgaudio__Audio__', C + 'woosh__'
TROVAO = C + 'stargate-sample-pack__fugue-state-audio__found-sounds__thunder.wav'
GONGO = C + 'stargate-sample-pack__sgossner__VCSO-2-CE__Percussion__gongHit_f.wav'
RIP = C + 'Micro_Pack_-_CaptSubtle_-_Melon__Rip_and_Tear_2.wav'
SINOS = C + 'stargate-sample-pack__sgossner__VCSO-2-CE__Percussion__BellTree_Stroke1_v1_Sum.wav'

def L(f, ini=0, dur=None, db=0, em=0, tom=1, af=None, fi=.002, fo=None, rev=False):
    """uma camada: arquivo, início e duração no original, ganho (dB), atraso na mistura (s), tom (velocidade), filtro ffmpeg"""
    return dict(f=f, ini=ini, dur=dur, db=db, em=em, tom=tom, af=af, fi=fi, fo=fo, rev=rev)

# nome: (camadas, duração final, alvo de volume em dB (RMS curto máximo))
BANCO = {
  # ---- revólver .38 (Smith & Wesson 642, gravado no estande) e cão do revólver (Ruger Single Six)
  'tiro38a':   ([L(A + 'V_27P.wav', .78, 1.0), L(A + 'V_22P.wav', .655, 1.0, db=-9, af='lowpass=f=5000')], .95, -9),
  'tiro38b':   ([L(A + 'V_27P.wav', 6.19, 1.0), L(A + 'V_22P.wav', 5.485, 1.0, db=-8, af='lowpass=f=5000')], .95, -9),
  'engatilhar':([L(A + 'ruger_S_6.wav', .68, .5, af='highpass=f=180')], .48, -16),
  # ---- socos, chutes e baques (gravações de foley)
  'soco1':     ([L(O + 'FGHTImpt_PunchRegular_OS_02.ogg', 0, .36)], .36, -12),
  'soco2':     ([L(O + 'FGHTImpt_PunchRegular_OS_05.ogg', 0, .32)], .32, -12),
  'soco3':     ([L(O + 'FGHTImpt_PunchRegular_OS_01.ogg', 0, .45)], .45, -12),
  'soco4':     ([L(O + 'FGHTImpt_PunchRegular_OS_06.ogg', 0, .38)], .38, -12),
  'socoForte': ([L(O + 'FGHTImpt_PunchHarder_OS_02.ogg', 0, .36), L(O + 'FGHTImpt_Kick_OS_01.ogg', 0, .4, db=-8, af='lowpass=f=400')], .4, -10),
  'socoMax':   ([L(O + 'FGHTImpt_PunchHardest_OS_01.ogg', 0, .5), L(O + 'FGHTImpt_Kick_OS_04.ogg', 0, .4, db=-6, af='lowpass=f=300')], .5, -9),
  'baque':     ([L(R100 + 'slam_03.ogg', 0, .5), L(R75 + 'rock_breaking_02.ogg', 0, .8, db=-7, em=.02), L(O + 'WOODImpt_LargeWoodDrop_OS_01.ogg', 0, .45, db=-5, af='lowpass=f=350')], .8, -9),
  'pouso':     ([L(O + 'FEETHmn_ShoeDirtLand_OS_02.ogg', .3, .45)], .45, -15),
  # ---- espadas, facas e sopros
  'espada1':   ([L(O + 'WEAPSwrd_Sword_OS_01.ogg', 0, .45), L(O + 'SWSH_Swoosh_OS_03.ogg', 0, .4, db=-6)], .45, -12),
  'espada2':   ([L(O + 'WEAPSwrd_Sword_OS_02.ogg', 0, .6), L(O + 'SWSH_Swoosh_OS_05.ogg', 0, .4, db=-6)], .6, -12),
  'choque':    ([L(O + 'WEAPSwrd_SwordClash_OS_01.ogg', 0, .75)], .75, -12),
  'raspa':     ([L(O + 'WEAPSwrd_SwordScrape_OS_02.ogg', 0, .7)], .7, -15),
  'metal':     ([L(O + 'METLImpt_HammerAnvil_OS_01.ogg', 0, .7)], .7, -13),
  'faca1':     ([L(KR + 'knifeSlice2.ogg', 0, .45)], .45, -13),
  'faca2':     ([L(R80 + 'blade_02.ogg', 0, .3)], .3, -13),
  'faca3':     ([L(R80 + 'blade_01.ogg', 0, .25), L(BB + 'Slash.wav', 0, .15, db=-4)], .25, -13),
  'swoosh1':   ([L(O + 'SWSH_Swoosh_OS_01.ogg', 0, .38)], .38, -14),
  'swoosh2':   ([L(O + 'SWSH_Swoosh_OS_02.ogg', 0, .44)], .44, -14),
  'swoosh3':   ([L(O + 'SWSH_Swoosh_OS_06.ogg', 0, .43)], .43, -14),
  'whoosh':    ([L(O + 'WHSH_WhooshMedium_OS_03.ogg', 0, .26)], .26, -14),
  'whooshP':   ([L(O + 'WHSH_WhooshSmall_OS_01.ogg', 0, .2)], .2, -15),
  'roupa':     ([L(O + 'CLOTHMvmt_ClothingMovement_OS_04.ogg', 0, .75)], .75, -17),
  'giro':      ([L(BB + 'Twirl_Smol_1.wav', .05, .95)], .95, -15),
  'vulto':     ([L(O + 'SWSH_Swoosh_OS_02.ogg', 0, .5, tom=.62, rev=True, af='lowpass=f=3000')], .8, -15),
  'grito':     ([L(O + 'VOXEfrt_Male01Effort_OS_01.ogg', 0, .3), L(O + 'CREAHmn_OgreEffort_OS_01.ogg', 0, .65, db=-9, tom=1.1)], .65, -11),
  # ---- arco e flechas: corda grave de aço beliscada (curta, mais grave) + baque de madeira + assobio da flecha
  'arco':      ([L(I + 'INSGuitarSteel_StringLowE_Vel03_E2_01.ogg', 0, .35, tom=.8, af='lowpass=f=2200', fo=.3),
                 L(BB + 'Thunk_1.wav', 0, .25, db=-2), L(BB + 'Whistle_2.wav', 0, .21, db=-5, em=.03)], .38, -12),
  'assobio':   ([L(BB + 'Whistle_1.wav', 0, .78)], .78, -15),
  'cravar':    ([L(BB + 'Thunk_2.wav', 0, .26), L(R80 + 'wood_05.ogg', 0, .2, db=-6)], .28, -15),
  'flechaVoo': ([L(BB + 'Whistle_3.wav', 0, .18), L(BB + 'Swish_4.wav', 0, .2, db=-4)], .22, -15),
  # ---- fogo, explosões, meteoros
  'orbe':      ([L(R80 + 'spell_02.ogg', 0, .45)], .45, -14),
  'fogoLanca': ([L(R80 + 'spell_fire_06.ogg', 0, .8), L(O + 'WHSH_WhooshMedium_OS_01.ogg', 0, .22, db=-6)], .8, -11),
  'fogoImpacto':([L(R100 + 'explosion.ogg', .08, .45), L(R80 + 'spell_fire_07.ogg', 0, .55, db=-3, em=.03), L(WF + 'weapons__gren_strong_explosion2.ogg', 0, .9, db=-12, af='lowpass=f=900')], .9, -9),
  'fogoAcende':([L(R80 + 'spell_fire_03.ogg', 0, 1.5), L(O + 'MAGSpel_MagicSpell_OS_01.ogg', 0, 1.3, db=-10)], 1.5, -12),
  'invocar':   ([L(TROVAO, 1.3, 2.6, af='lowpass=f=700', fo=1.2), L(R80 + 'spell_fire_04.ogg', 0, 1.3, db=-4, em=.2)], 2.4, -11),
  'meteoro':   ([L(WF + 'weapons__rocket_strong_explosion.ogg', 0, 1.4, fo=.7), L(R75 + 'rock_breaking_02.ogg', 0, .8, db=-6, em=.03), L(R75 + 'rock_falling_01.ogg', 0, .8, db=-10, em=.2)], 1.4, -8),
  'explosao':  ([L(WF + 'weapons__gren_strong_explosion1.ogg', 0, 1.12), L(R75 + 'rock_falling_03.ogg', 0, .7, db=-9, em=.18), L(O + 'FGHTImpt_Kick_OS_01.ogg', 0, .4, db=-6, af='lowpass=f=120')], 1.25, -7),
  'pavio':     ([L(R80 + 'spell_fire_02.ogg', 0, .9, af='highpass=f=2600', fo=.25)], .9, -19),
  # ---- gelo: vidro estilhaçando (um pouco mais grave), sopro gelado agudo e um baque surdo
  'gelo':      ([L(O + 'WHSH_WhooshMedium_OS_02.ogg', 0, .24, db=-6, tom=1.35, af='highpass=f=1800'),
                 L(R75 + 'glass_breaking_06.ogg', .3, .62, tom=.9, em=.05), L(O + 'GLASBrk_WindowPaneSmallBreak_OS_01.ogg', .2, .45, db=-4, em=.06),
                 L(R100 + 'slam_01.ogg', 0, .4, db=-8, em=.05, af='lowpass=f=260')], .8, -10),
  'cristal':   ([L(R75 + 'glass_hit_02.ogg', 0, .33, tom=.85)], .35, -16),
  # ---- natureza: espinho, raízes, cura, ira da floresta
  'espinho':   ([L(BB + 'Whistle_3.wav', 0, .18, db=-3), L(R80 + 'wood_02.ogg', 0, .14, em=.03)], .2, -14),
  'estalo':    ([L(BB + 'Swish_4.wav', 0, .2, db=-4), L(R75 + 'wood_breaking_03.ogg', 0, .3, em=.04)], .34, -12),
  # raízes (W da Druida): só galhos estalando, quebrando e caindo
  'raizes':    ([L(WM + 'wood_cracking_01.ogg', 0, .18), L(WM + 'wood_cracking_03.ogg', 0, .3, db=-2, em=.12), L(R75 + 'wood_breaking_01.ogg', 0, .3, em=.26),
                 L(WM + 'wood_breaking_02.ogg', 0, .55, db=-1, em=.4), L(WM + 'wood_falling_02.ogg', 0, .45, db=-7, em=.62), L(WM + 'wood_cracking_02.ogg', 0, .25, db=-3, em=.82)], 1.15, -12),
  'cura':      ([L(O + 'MAGSpel_MagicSpell_OS_02.ogg', .1, 1.5, db=-6, fo=.6), L(SINOS, .36, 2.2, af='afftdn=nr=18,highpass=f=1500', fo=.9),
                 L(R100 + 'bell_02.ogg', 0, .4, db=-12, tom=1.5)], 2.0, -14),
  # ira da floresta (R da Druida): galhos grossos estalando e caindo em volta
  'ira':       ([L(WM + 'wood_breaking_01.ogg', 0, .56, tom=.8), L(WM + 'wood_cracking_04.ogg', 0, .25, db=-3, em=.12), L(R75 + 'wood_breaking_03.ogg', 0, .49, tom=.85, em=.3),
                 L(WM + 'wood_falling_05.ogg', 0, .68, db=-3, em=.48), L(WM + 'wood_breaking_02.ogg', 0, .57, tom=.75, em=.75), L(WM + 'wood_falling_06.ogg', 0, .65, db=-5, em=.98),
                 L(WM + 'wood_cracking_01.ogg', 0, .18, db=-4, em=1.2), L(R75 + 'wood_falling_01.ogg', 0, .7, db=-6, em=1.32), L(WM + 'wood_misc_09.ogg', 0, .7, db=-8, tom=.85, em=1.5)], 2.3, -10),
  # ---- monge: gongo e brilho dourado
  'gongo':     ([L(R100 + 'gong_01.ogg', 0, 1.4), L(GONGO, 0, 2.6, db=-6, fo=1.6)], 2.4, -12),
  # ---- ninja: veneno e relâmpago
  'veneno':    ([L(O + 'WEAPSwrd_SwordScrape_OS_01.ogg', 0, .55, db=-3), L(R40 + 'slime_09.ogg', 0, .6, em=.2), L(R40 + 'bubble_01.ogg', 0, .55, db=-6, em=.35)], .95, -13),
  'relampago': ([L(O + 'WHSH_WhooshMedium_OS_02.ogg', 0, .24), L(TROVAO, 1.38, .5, db=-6, af='highpass=f=900', fo=.35, em=.04), L(O + 'CLOTHMvmt_ClothingMovement_OS_01.ogg', 0, .5, db=-8)], .55, -11),
  'sombra':    ([L(O + 'SWSH_Swoosh_OS_04.ogg', 0, .5, tom=.55, rev=True, af='lowpass=f=2400'), L(O + 'MAGSpel_MagicSpell_OS_01.ogg', 0, 1.0, db=-12, tom=.6, fo=.5)], 1.0, -14),
  # ---- monstros: garras, gemidos, rosnados, grunhidos, feitiços e sangue
  'garra1':    ([L(O + 'SWSH_Swoosh_OS_05.ogg', 0, .3, tom=1.25), L(RIP, .78, .28, db=-2, em=.06), L(O + 'GORESqsh_BloodSquishSlimy_OS_01.ogg', 0, .3, db=-9, em=.08)], .45, -13),
  'garra2':    ([L(O + 'WHSH_WhooshMedium_OS_01.ogg', 0, .22, tom=1.1), L(O + 'WEAPKnif_KnifeScrape_OS_01.ogg', 0, .2, db=-9, em=.05, af='highpass=f=1500'),
                 L(O + 'GORESqsh_BloodSquishSlimy_OS_03.ogg', 1.12, .3, db=-5, em=.06)], .45, -13),
  'osso':      ([L(O + 'GOREBone_BonesBreaking_OS_02.ogg', .06, .26, af='highpass=f=500')], .28, -18),
  'gemido':    ([L(O + 'VOXMale_GroanCreepy_OS_01.ogg', .55, 1.05, tom=.88, fi=.06, fo=.35)], 1.0, -13),
  'rosnado':   ([L(O + 'CREAMnstr_CreatureCreepy_OS_02.ogg', .12, .9, fi=.03, fo=.3)], .85, -13),
  'goblin1':   ([L(CR + 'grunt_02.ogg', 0, .52, tom=1.35)], .4, -14),
  'goblin2':   ([L(CR + 'grunt_04.ogg', 0, .46, tom=1.3)], .36, -14),
  'orc':       ([L(O + 'CREAHmn_OgreEffort_OS_01.ogg', 0, .63, tom=.95)], .62, -12),
  'troll':     ([L(O + 'CREAHmn_TrollEffort_OS_01.ogg', 0, .5, tom=.8), L(CR + 'troll_02.ogg', 0, .55, db=-7, tom=.85, em=.05)], .7, -11),
  'fera':      ([L(CR2 + 'roar_04.ogg', 0, .72, fo=.25)], .72, -12),
  'gorila':    ([L(O + 'CREAHmn_GiantEffort_OS_01.ogg', 0, 1.1, tom=.9, fo=.4)], 1.1, -11),
  'sombrio':   ([L(O + 'MAGSpel_MagicSpell_OS_02.ogg', .1, .9, tom=.65, af='lowpass=f=2500', fo=.35), L(O + 'WHSH_WhooshMedium_OS_03.ogg', 0, .3, db=-5, tom=.8)], .85, -13),
  'sussurro':  ([L(O + 'VOXWhsp_WhispersCreepy_OS_01.ogg', .35, 1.5, fi=.1, fo=.5), L(O + 'DSGNImpt_ImpactCreepyReverb_OS_01.ogg', 0, 1.5, db=-8, fo=.6)], 1.5, -13),
  'sangue':    ([L(O + 'WHSH_WhooshMedium_OS_02.ogg', 0, .24, db=-4, tom=.9), L(O + 'GORESqsh_BloodSquishSlimy_OS_03.ogg', 1.12, .42, em=.04), L(R40 + 'slime_04.ogg', 0, .29, db=-8, em=.1)], .55, -13),
}

def ler(c):
    filtros = []
    if c['tom'] != 1: filtros.append(f"asetrate={SR}*{c['tom']},aresample={SR}")
    if c['af']: filtros.append(c['af'])
    if c['rev']: filtros.append('areverse')
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(c['ini'])]
    if c['dur']: cmd += ['-t', str(c['dur'] / c['tom'] * 1.0 + .02)]
    cmd += ['-i', os.path.join(BRUTOS, c['f']), '-ac', '1', '-ar', str(SR)]
    if filtros: cmd += ['-af', ','.join(filtros)]
    cmd += ['-f', 'f32le', '-']
    r = subprocess.run(cmd, capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    if not len(x): sys.exit(f"vazio: {c['f']} {r.stderr.decode()[:200]}")
    return x

def fade(x, fi, fo):
    n = len(x); a = int(fi * SR); b = int(min(fo, n / SR) * SR) if fo else 0
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[n - b:] *= np.linspace(1, 0, b) ** 2
    return x

def montar(nome, camadas, dura, alvo):
    n = int(dura * SR); mix = np.zeros(n)
    for c in camadas:
        x = ler(c); x = fade(x, c['fi'], c['fo'] if c['fo'] else min(.08, len(x) / SR * .3))
        x *= 10 ** (c['db'] / 20); k = int(c['em'] * SR); m = min(len(x), n - k)
        if m > 0: mix[k:k + m] += x[:m]
    mix = fade(mix, 0, min(.12, dura * .3))
    w = int(.03 * SR); rms = np.sqrt(np.convolve(mix ** 2, np.ones(w) / w, 'same')).max()
    ganho = 10 ** (alvo / 20) / max(rms, 1e-9)
    pico = np.abs(mix).max() * ganho; lim = 10 ** (-1 / 20)
    if pico > lim: ganho *= lim / pico
    return mix * ganho

def main():
    vazio = lambda s: np.zeros(int(s * SR))
    partes, mapa, t = [vazio(.1)], {}, .1
    for nome, (camadas, dura, alvo) in BANCO.items():
        x = montar(nome, camadas, dura, alvo)
        mapa[nome] = [round(t, 4), round(len(x) / SR, 4)]
        partes += [x, vazio(.15)]; t += len(x) / SR + .15
    tudo = np.concatenate(partes).astype(np.float32)
    marca = next(i for i, v in enumerate(np.abs(tudo)) if v > .05) / SR
    os.makedirs(SAIDA, exist_ok=True)
    wav = os.path.join('/tmp', 'banco_efeitos.f32')
    tudo.tofile(wav)
    mp3 = os.path.join(SAIDA, 'efeitos.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', wav, '-c:a', 'libmp3lame', '-q:a', os.environ.get('SONS_QUALIDADE', '6'),
                    '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', mp3], check=True)
    js = ("// Gerado por ferramentas/sons/montar-banco.py: não edite à mão.\n"
          "// Pontos de corte (início e duração, em segundos) de cada som dentro de efeitos.mp3. 'marca' é o primeiro\n"
          "// som audível do arquivo, para acertar o atraso que cada navegador põe no começo do MP3.\n"
          f"export const BANCO = Object.freeze({{marca:{marca:.4f}, duracao:{len(tudo) / SR:.3f}, sons:Object.freeze({json.dumps(mapa, separators=(',', ':'))})}});\n")
    open(os.path.join(SAIDA, 'banco.gerado.js'), 'w').write(js)
    print(f"{len(mapa)} sons, {len(tudo) / SR:.1f} s, {os.path.getsize(mp3) / 1024:.0f} KB em {mp3}")

if __name__ == '__main__':
    main()
