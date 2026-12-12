# Os 28 ícones das habilidades. Uso: python3 icones.py [nomes...]  (sem nomes, faz todos)
import sys, os; AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import base; from base import *
from post import compor
SAIDA = os.path.join(AQUI, 'out') + '/'; os.makedirs(SAIDA, exist_ok=True)
H = hexa; PI = math.pi
ICONES = {}   # nome -> (função, (centro, borda), opções do acabamento)
def icone(nome, centro, borda, **op):
    def reg(f): ICONES[nome] = (f, centro, borda, op); return f
    return reg
def padrao(rim=(1, .6, .3), chave=2.4, cam=(0, -6, 0), alvo=(0, 0, 0), lente=70):
    limpar(); luzes(rim, chave, alvo); camera(cam, alvo, lente)

# =============================================================== MAGO
@icone('mago_q', '#8c2f14', '#170708', raios=14)
def mago_q():
    padrao((1, .45, .15), 1.7)
    c = (.4, 0, .36); ang = -2.2   # cauda para baixo/esquerda
    nucleo = mat(H('#ffe27a'), 1.15); meio = mat(H('#ff9a1f'), .75); fora = mat(H('#f2541a'), .5); rubro = mat(H('#b01f0e'), .35)
    ico(.44, 1, mat(H('#ffd95a'), .7), .08, 1, loc=(c[0], -.5, c[2]), rot=(.4, .3, .2)); ico(.22, 1, mat(H('#fff6c8'), 1.3), .05, 4, loc=(c[0] + .06, -.95, c[2] + .08)); ico(.6, 1, meio, .1, 2, loc=(c[0] - .04, -.1, c[2] - .04))
    for i, (dx, dz, r, h, m, giro, y) in enumerate([(-.1, -.1, .66, 2.15, rubro, 0, .9), (-.3, .22, .42, 1.5, rubro, .22, .8), (.2, -.34, .42, 1.45, rubro, -.22, .8),
                                                    (-.06, -.06, .52, 1.75, fora, 0, .5), (-.24, .12, .3, 1.2, fora, .25, .4), (.1, -.26, .3, 1.15, fora, -.25, .4),
                                                    (-.05, -.05, .36, 1.3, meio, .04, .15)]):
        chama(r, h, m, i, loc=(c[0] + dx, y, c[2] + dz), rot=(0, ang + giro, 0))
    faiscas(9, (-.6, 0, -.7), .7, mat(H('#ffc94a'), 1.6), 3)

@icone('mago_w', '#1c6aa6', '#06122a', raios=0)
def mago_w():
    padrao((.5, .8, 1), 2.2, cam=(0, -6, 2.1), alvo=(0, 0, .15), lente=72)
    gelo = mat(H('#7fd0ff'), .22, rough=.15, emcor=H('#2f9cf0')); gelo2 = mat(H('#d2f1ff'), .3, rough=.1, emcor=H('#6cc4ff')); fundo = mat(H('#1f6fb8'), .25, rough=.3)
    cone(1.32, 1.32, .05, 10, mat(H('#9fdcff'), .8, emcor=H('#55c2ff')), loc=(0, 0, -.62)); cone(1.12, 1.12, .07, 10, fundo, loc=(0, 0, -.62))
    cristal(.34, 1.75, 6, gelo2, .3, loc=(0, 0, -.6))
    rd = random.Random(2)
    for i in range(7):
        a = i / 7 * math.tau + .3; r = .78; h = rd.uniform(.75, 1.15)
        cristal(.2, h, 5, gelo if i % 2 else gelo2, .3, loc=(math.cos(a) * r, math.sin(a) * r, -.6), rot=(-math.sin(a) * .42, math.cos(a) * .42, rd.uniform(0, 1)))
    for i in range(5):
        a = i / 5 * math.tau + 1; cristal(.11, .5, 4, gelo2, .35, loc=(math.cos(a) * .38, math.sin(a) * .38, -.6), rot=(-math.sin(a) * .3, math.cos(a) * .3, 0))
    faiscas(8, (0, 0, .6), 1.15, mat(H('#e9fbff'), 1.4), 4, .025, .055)

@icone('mago_e', '#6a2c9a', '#12081f', raios=0)
def mago_e():
    padrao((.8, .5, 1), 2.2)
    arma('cajadoMago', loc=(0, .1, -.05), rot=(0, -.12, 0), alt=2.75)
    nucleo = mat(H('#ffe27a'), 1.15); meio = mat(H('#ff9a1f'), .7); fora = mat(H('#f2541a'), .5)
    g = [anel(1.02, .022, 40, 4, mat(H('#ffb347'), 1.3))]
    for i in range(3):
        a = i / 3 * math.tau + .5; p = (math.cos(a) * 1.02, math.sin(a) * 1.02, 0)
        g += [ico(.2, 1, nucleo, loc=p), ico(.3, 1, meio, .1, i, loc=p, esc=(1, 1, .7)),
              chama(.2, .62, fora, i, loc=p, rot=(PI / 2, 0, a + PI)), chama(.13, .4, meio, i + 3, loc=p, rot=(PI / 2, 0, a + PI))]
    junta(g, loc=(0, 0, .28), rot=(1.08, .28, 0))

@icone('mago_r', '#99400f', '#16070a', raios=0, foco=(.3, .8))
def mago_r():
    padrao((1, .5, .2), 1.7)
    rocha = mat(H('#4a3836'), rough=.9); brasa = mat(H('#ff8a22'), .8); nucleo = mat(H('#ffe08a'), 1.15); rubro = mat(H('#c22a10'), .45)
    ang = .72   # cauda para cima/direita
    for i, (x, z, s, y) in enumerate([(-.5, -.42, 1.0, 0), (.42, .2, .62, .5), (-.28, .72, .45, .9), (.92, -.5, .4, .3)]):
        ico(.4 * s, 1, rocha, .16, i, loc=(x, y - .3, z)); ico(.16 * s, 1, brasa, .1, i + 5, loc=(x - .2 * s, y - .62 * s, z - .16 * s))
        chama(.42 * s, 1.6 * s, rubro, i, loc=(x + .08 * s, y + .3, z + .08 * s), rot=(0, ang, 0))
        chama(.3 * s, 1.25 * s, brasa, i + 9, loc=(x + .12 * s, y + .15, z + .12 * s), rot=(0, ang, 0))
        chama(.16 * s, .85 * s, nucleo, i + 4, loc=(x + .2 * s, y, z + .2 * s), rot=(0, ang, 0))
    faiscas(8, (-.95, 0, -1.0), .5, mat(H('#ffc94a'), 1.6), 7)

# =============================================================== COWBOY
@icone('cowboy_q', '#8a5a26', '#170d08', raios=0, foco=(.72, .42))
def cowboy_q():
    padrao((1, .7, .35), 2.2)
    arma('revolver', loc=(-.3, 0, -.12), rot=(0, -.2, PI), alt=1.0)
    fogo = mat(H('#ffd25a'), 1.3); fogo2 = mat(H('#ff8a1f'), .8); lat = mat(H('#e2b23c'), rough=.25, metal=.9)
    bx, bz = .72, .33
    estrela(6, .5, .16, .06, fogo2, loc=(bx + .08, .1, bz), rot=(0, .3, 0)); estrela(6, .32, .1, .08, fogo, loc=(bx + .08, 0, bz), rot=(0, .9, 0))
    cone(.16, 0, .75, 5, fogo, loc=(bx, 0, bz), rot=(0, PI / 2 + .2, 0))
    junta([cone(.075, .075, .2, 8, lat), cone(.075, 0, .12, 8, lat, loc=(0, 0, .2))], loc=(1.02, -.2, .47), rot=(0, PI / 2 + .2, 0))
    faiscas(6, (.95, 0, .3), .5, fogo, 2, .02, .05)

@icone('cowboy_e', '#7a3a1e', '#160a08', raios=0)
def cowboy_e():
    padrao((1, .6, .3), 2.3)
    verm = mat(H('#c8372c'), rough=.6); verm2 = mat(H('#8f2019'), rough=.7); faixa = mat(H('#2e2622'), rough=.8); papel = mat(H('#e6cfa0'), rough=.8)
    ps = []
    for x, y in ((-.24, .12), (.24, .12), (0, -.24)):
        ps += [cone(.235, .235, 1.5, 8, verm, loc=(x, y, -.75)), cone(.24, .24, .1, 8, verm2, loc=(x, y, .7)), cone(.24, .24, .1, 8, verm2, loc=(x, y, -.8)), cone(.2, .2, .03, 8, papel, loc=(x, y, .8))]
    for z in (-.35, .3): ps.append(cone(.53, .53, .17, 12, faixa, loc=(0, 0, z - .085)))
    pav = mat(H('#d9c79a'), rough=.9)
    ps.append(tubo([(0, -.24, .8), (.03, -.24, 1.0), (.14, -.22, 1.17), (.32, -.2, 1.26), (.5, -.2, 1.22)], .035, .028, 5, pav))
    fogo = mat(H('#ffd25a'), 1.3); fogo2 = mat(H('#ff7a1f'), .8)
    ps += [estrela(6, .3, .1, .06, fogo2, loc=(.54, -.15, 1.22)), estrela(5, .18, .06, .08, fogo, loc=(.54, -.25, 1.22), rot=(0, .6, 0))]
    ps += faiscas(7, (.6, -.2, 1.3), .5, fogo, 5, .02, .045)
    junta(ps, loc=(-.12, 0, -.2), rot=(.25, .42, 0), esc=.92)

def pos(nome):
    return bpy.data.objects[nome].matrix_world.translation.copy()
def cena_heroi(nome, acao, quadro, cam, alvo, lente=50, rim=(1, .6, .3), chave=1.5, rotz=0):
    limpar(); arm, corpo = heroi(nome, acao, quadro, rotz=rotz); luzes(rim, chave, alvo); camera(cam, alvo, lente); return arm, corpo
def fantasma(corpo, cor, emis=.6, alpha=.55, grupos=None, desloca=(0, 0, 0)):
    o = congelar(corpo, grupos); o.data.materials.clear(); o.data.materials.append(mat(H(cor), emis, alpha=alpha)); o.location = Vector(o.location) + Vector(desloca); return o
def quadro(arm, acao, q):
    a = bpy.data.actions.get(acao); arm.animation_data.action = a
    try: arm.animation_data.action_slot = a.slots[0]
    except Exception: pass
    f0, f1 = a.frame_range; bpy.context.scene.frame_set(int(round(f0 + (f1 - f0) * q))); bpy.context.view_layer.update()

@icone('cowboy_w', '#7d5a2a', '#150d08', raios=0)
def cowboy_w():
    arm, corpo = cena_heroi('Cowboy', 'Dodge', .55, (.6, -4.4, 1.25), (0, 0, 1.0), 62, (1, .75, .4), 1.5)
    bb = [corpo.matrix_world @ Vector(c) for c in corpo.bound_box]
    luzc = mat(H('#ffe9b0'), 1.1); luz2 = mat(H('#f2a23a'), .7)
    arco(.98, .5, 5.2, .2, .04, 26, luzc, loc=(0, .5, 1.0)); arco(1.16, 1.2, 4.3, .1, .04, 22, luz2, loc=(0, .6, 1.0))
    faiscas(6, (0, .3, 1.0), 1.2, luzc, 4, .02, .04)

@icone('cowboy_r', '#8c1d1d', '#140606', raios=0, foco=(.5, .4))
def cowboy_r():
    arm, corpo = cena_heroi('Cowboy', 'DeadEye', .5, (.35, -2.5, 1.66), (0, 0, 1.58), 62, (1, .2, .15), 1.1)
    verm = mat(H('#ff3b2f'), 1.5); c = (-.02, -.75, 1.55)
    g = [anel(.3, .016, 40, 4, verm), anel(.12, .012, 24, 4, verm)]
    for a in range(4):
        g.append(cubo(.16, .03, .03, verm, loc=(math.cos(a * PI / 2) * .36, math.sin(a * PI / 2) * .36, 0), rot=(0, 0, a * PI / 2)))
    junta(g, loc=c, rot=(PI / 2 - .05, 0, 0))

# =============================================================== MONGE
@icone('monge_q', '#b06a1a', '#190c06', raios=0, foco=(.42, .46))
def monge_q():
    arm, corpo = cena_heroi('Monge', 'Palm2', .32, (-1.9, -2.9, 1.5), (-.05, -.45, 1.22), 58, (1, .75, .3), 1.5)
    p = pos('PalmR'); ouro = mat(H('#ffd766'), 1.25); ouro2 = mat(H('#ffab2e'), .8)
    for i, (r, d, m) in enumerate([(.13, .06, ouro), (.22, .2, ouro), (.33, .36, ouro2)]):
        anel(r, .014 + .004 * i, 28, 4, m, loc=(p.x, p.y - d, p.z), rot=(PI / 2, 0, 0))
    faiscas(7, (p.x, p.y - .4, p.z), .5, ouro, 3, .02, .04, .3)

@icone('monge_w', '#a85f18', '#180b06', raios=0)
def monge_w():
    arm, corpo = cena_heroi('Monge', 'Palm2', .32, (-.25, -4.0, 1.5), (0, -.3, 1.2), 58, (1, .75, .3), 1.5)
    braco = congelar(corpo, ['RightForeArm', 'RightHand']); me = braco.data; me.transform(braco.matrix_world); braco.matrix_world = Matrix.Identity(4)
    om = pos('PalmR'); eixo = Vector((om.x * .4, .1, om.z - .02)); me.transform(Matrix.Translation(-eixo))
    me.materials.clear(); me.materials.append(mat(H('#ffc94a'), .55, rough=.4, alpha=.9))
    for i, (rz, rx) in enumerate([(-.95, -.25), (-.5, .45), (.55, .5), (1.0, -.2), (-.3, -.75), (.4, -.8), (0, .85)]):
        o = bpy.data.objects.new('braco', me); bpy.context.scene.collection.objects.link(o); o.location = eixo; o.rotation_euler = (rx, 0, rz); o.scale = (1.12,) * 3
    bpy.data.objects.remove(braco)
    faiscas(8, (0, -.8, 1.3), 1.0, mat(H('#ffe07a'), 1.2), 3, .02, .04, .3)

@icone('monge_e', '#9c5a1c', '#170b07', raios=0, foco=(.5, .72))
def monge_e():
    arm, corpo = cena_heroi('Monge', 'Leap', .42, (1.3, -4.6, 2.3), (0, 0, 1.06), 62, (1, .75, .3), 1.5)
    ouro = mat(H('#ffd766'), 1.1); ouro2 = mat(H('#ff9a2e'), .7); terra = mat(H('#5a4636'), rough=.9)
    anel(.95, .03, 36, 4, ouro, loc=(0, 0, .02)); anel(1.3, .022, 40, 4, ouro2, loc=(0, 0, .02))
    rd = random.Random(4)
    for i in range(9):
        a = i / 9 * math.tau + rd.uniform(-.2, .2); L = rd.uniform(.5, .95)
        cubo(L, .035, .02, ouro2, loc=(math.cos(a) * (.3 + L / 2), math.sin(a) * (.3 + L / 2), .02), rot=(0, 0, a))
        ico(rd.uniform(.05, .1), 1, terra, .2, i, loc=(math.cos(a) * 1.1, math.sin(a) * 1.1, rd.uniform(.08, .35)))

@icone('monge_r', '#c9871c', '#1c0f05', raios=16, foco=(.5, .4))
def monge_r():
    arm, corpo = cena_heroi('Monge', 'Golden', .62, (.3, -4.1, 1.35), (0, 0, 1.12), 58, (1, .8, .3), 1.7)
    recolorir(corpo, H('#f2b632'), .28, .32, .85, H('#ffb400'))
    ouro = mat(H('#ffe07a'), 1.2)
    anel(.62, .022, 40, 4, ouro, loc=(0, .5, 1.5), rot=(PI / 2, 0, 0)); anel(.9, .014, 44, 4, mat(H('#ffb42e'), .8), loc=(0, .6, 1.5), rot=(PI / 2, 0, 0))
    faiscas(10, (0, 0, 1.2), 1.15, ouro, 6, .02, .05, .4)

# =============================================================== GUERREIRO
@icone('guerreiro_q', '#8a2a22', '#15080a', raios=0)
def guerreiro_q():
    padrao((1, .5, .3), 2.3)
    arma('espada', loc=(.12, -.2, .05), rot=(.0, .72, 0), alt=2.7)
    corte = mat(H('#ff6a3a'), 1.0); claro = mat(H('#ffd9a0'), 1.3)
    arco(1.1, -.55, 2.3, .5, .05, 26, corte, loc=(-.1, .5, -.3)); arco(1.22, -.3, 1.95, .16, .05, 22, claro, loc=(-.1, .35, -.3))
    faiscas(6, (.8, 0, .8), .45, claro, 2, .02, .05)

@icone('guerreiro_w', '#8f2520', '#15070a', raios=18)
def guerreiro_w():
    padrao((1, .4, .3), 2.2)
    arma('escudo', loc=(0, 0, -.05), rot=(.1, 0, 0), alt=1.9)
    verm = mat(H('#ff4a36'), 1.1); verm2 = mat(H('#ff8a5a'), .8)
    for r, m, l in ((1.15, verm, .12), (1.38, verm2, .07)):
        arco(r, -.6, .6, l, .04, 16, m, loc=(0, .3, 0), afina=True); arco(r, PI - .6, PI + .6, l, .04, 16, m, loc=(0, .3, 0), afina=True)
    for x in (-.3, 0, .3):
        cristal(.07, .42, 4, verm, .7, loc=(x * 1.2, .2, 1.02 - abs(x) * .25), rot=(0, x * .9, 0))

@icone('guerreiro_e', '#6a5a7a', '#0e0b16', raios=0, foco=(.4, .5))
def guerreiro_e():
    arm, corpo = cena_heroi('Guerreiro', 'Charge', .45, (-2.6, -3.3, 1.3), (-.1, -.25, 1.0), 52, (.7, .8, 1), 1.5)
    branco = mat(H('#eaf2ff'), 1.0); azul = mat(H('#8fb4ff'), .7)
    rd = random.Random(3)
    for i in range(9):
        L = rd.uniform(.7, 1.5); cubo(.03, L, .03, branco if i % 2 else azul, loc=(rd.uniform(-.75, .75), .9 + L / 2 + rd.uniform(0, .5), rd.uniform(.3, 1.8)))
    for i in range(6): ico(rd.uniform(.08, .16), 1, mat(H('#b9a48c'), rough=.95), .2, i, loc=(rd.uniform(-.6, .6), rd.uniform(.4, 1.2), rd.uniform(.05, .25)))

@icone('guerreiro_r', '#7a3a2a', '#14090a', raios=0)
def guerreiro_r():
    arm, corpo = cena_heroi('Guerreiro', 'Spin', .1, (.4, -4.3, 2.6), (0, 0, .95), 52, (1, .6, .35), 1.5)
    aco = mat(H('#f2f6ff'), 1.1); fogo = mat(H('#ff8a3a'), .8)
    arco(1.25, .3, 5.6, .34, .03, 40, aco, loc=(0, 0, 1.05), rot=(PI / 2, 0, 0)); arco(1.05, 2.2, 7.2, .2, .03, 40, fogo, loc=(0, 0, .6), rot=(PI / 2, 0, 0))
    arco(.85, 4.0, 8.6, .14, .03, 36, aco, loc=(0, 0, 1.5), rot=(PI / 2, 0, 0))

# =============================================================== ARQUEIRA
@icone('arqueira_q', '#2f6a3a', '#08140c', raios=0)
def arqueira_q():
    padrao((.7, 1, .5), 2.3)
    arma('arco', loc=(-.35, 0, 0), rot=(0, 0, 0), alt=2.5)
    flecha(2.1, '#6fc04a', '#b6ff6a', loc=(.25, -.1, 0), rot=(0, PI / 2, 0))
    luzv = mat(H('#b6ff6a'), 1.2)
    arco(.5, -.9, .9, .08, .03, 12, luzv, loc=(1.0, .1, 0)); faiscas(6, (1.15, 0, 0), .4, luzv, 3, .02, .04)

@icone('arqueira_w', '#3a6a5a', '#08130f', raios=0, foco=(.6, .45))
def arqueira_w():
    padrao((.7, 1, .6), 2.3)
    flecha(1.9, '#6fc04a', None, loc=(.42, 0, .3), rot=(0, PI / 2 - .25, 0))
    claro = mat(H('#eafff0'), 1.1); verde = mat(H('#7fe08a'), .8)
    for i in range(3):
        x = -.25 - i * .34; extrusao([(0, 0), (.2, .26), (.08, .26), (-.12, 0), (.08, -.26), (.2, -.26)], .06, claro if i == 0 else verde, loc=(x, 0, -.5 - i * .03), esc=1.25 - i * .22)
    arco(1.25, 3.5, 5.0, .12, .04, 18, verde, loc=(.1, .3, .55)); faiscas(5, (.9, 0, .5), .4, claro, 5, .02, .04)

@icone('arqueira_e', '#3f6a2a', '#0a1408', raios=0, foco=(.5, .78))
def arqueira_e():
    padrao((.8, 1, .5), 2.3)
    for i in range(5):
        a = (i - 2) * .36; flecha(1.75, '#6fc04a', '#c8ff7a' if i == 2 else None, loc=(math.sin(a) * .55, abs(i - 2) * .12, -.95 + math.cos(a) * .95), rot=(0, a, 0))
    arco(1.72, PI / 2 - .85, PI / 2 + .85, .1, .03, 22, mat(H('#b6ff6a'), .9), loc=(0, .3, -1.1))

@icone('arqueira_r', '#2a5a4a', '#07120f', raios=0, foco=(.45, .8))
def arqueira_r():
    padrao((.7, 1, .7), 2.2, cam=(0, -6, 1.5), alvo=(0, 0, .1))
    verde = mat(H('#8dffa0'), 1.0)
    anel(1.05, .03, 40, 4, verde, loc=(-.1, 0, -.95)); anel(.6, .02, 30, 4, mat(H('#4fd070'), .7), loc=(-.1, 0, -.95))
    rd = random.Random(8)
    for i, (x, y, z) in enumerate([(-.55, .3, .25), (.1, .5, .75), (.6, .2, .1), (-.15, -.3, -.2), (.85, -.2, .7), (-.9, -.1, .85), (.35, -.5, -.45)]):
        flecha(1.25, '#6fc04a', '#c8ff7a' if i in (3, 6) else None, loc=(x, y, z), rot=(0, PI - .32, 0))
        cubo(.02, .02, .7, verde, loc=(x + .32, y + .1, z + .95), rot=(0, -.32, 0))

# =============================================================== DRUIDA
@icone('druida_q', '#3a6a22', '#0a1407', raios=0, foco=(.6, .4))
def druida_q():
    padrao((.8, 1, .4), 2.3)
    casca = mat(H('#7a5632'), rough=.8); casca2 = mat(H('#4f3620'), rough=.9); fol = mat(H('#6cc23e'), rough=.6); verde = mat(H('#b4ff5a'), 1.1)
    ps = [cone(.26, 0, 1.9, 5, casca, loc=(0, 0, -.7)), cone(.3, .26, .22, 5, casca2, loc=(0, 0, -.92))]
    for i, (z, a) in enumerate([(-.35, 0), (.0, 2.2), (.3, 4.1)]):
        ps.append(cone(.07, 0, .32, 4, casca2, loc=(math.cos(a) * .17 * (1 - (z + .7) / 1.9), math.sin(a) * .17, z), rot=(math.sin(a) * 1.1, math.cos(a) * 1.1 + .0, 0)))
    for a in (0, 2.1, 4.2): ps.append(folha(.62, .2, fol, loc=(math.cos(a) * .12, math.sin(a) * .12, -.95), rot=(math.sin(a) * 2.3 + PI, math.cos(a) * .0, a)))
    junta(ps, loc=(.1, 0, 0), rot=(0, .95, 0), esc=1.05)
    arco(.75, 2.6, 5.3, .12, .04, 20, verde, loc=(-.45, .3, -.4)); arco(1.05, 2.9, 4.9, .07, .04, 18, mat(H('#7fe04a'), .7), loc=(-.4, .4, -.35))
    faiscas(6, (-.8, 0, -.7), .45, verde, 4, .02, .04)

@icone('druida_w', '#4a5a22', '#0c1107', raios=0, foco=(.5, .7))
def druida_w():
    padrao((.8, 1, .4), 2.3, cam=(0, -6, 1.6), alvo=(0, 0, .05))
    raiz = mat(H('#7a5632'), rough=.85); raiz2 = mat(H('#5a3d24'), rough=.9); verde = mat(H('#a4f05a'), .9); terra = mat(H('#4a3a2a'), rough=.95)
    cone(1.25, 1.35, .08, 10, terra, loc=(0, 0, -.98)); anel(1.18, .025, 36, 4, verde, loc=(0, 0, -.88))
    rd = random.Random(6)
    for i in range(6):
        a = i / 6 * math.tau + .35; pts = []
        for k in range(7):
            t = k / 6; r = .95 * (1 - t * .78) + math.sin(t * 5 + i) * .1; aa = a + t * 1.5
            pts.append((math.cos(aa) * r, math.sin(aa) * r, -.95 + t * 1.75 + (.12 if k == 6 else 0)))
        tubo(pts, .17, .03, 5, raiz if i % 2 else raiz2)
        folha(.28, .1, mat(H('#6cc23e'), rough=.6), loc=pts[4], rot=(rd.uniform(-.8, .8), rd.uniform(-.8, .8), a))
    faiscas(6, (0, 0, .5), .9, verde, 2, .02, .04, .5)

@icone('druida_e', '#1f7a5a', '#06150f', raios=14)
def druida_e():
    padrao((.6, 1, .7), 2.2)
    verde = mat(H('#4fe8a0'), .38, rough=.25); claro = mat(H('#e2fff0'), 1.2); fol = mat(H('#58b83a'), rough=.6); fol2 = mat(H('#3f8f2e'), rough=.6)
    # coração facetado
    pts = []
    for i in range(22):
        t = i / 22 * math.tau; x = 16 * math.sin(t) ** 3; z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t); pts.append((x * .05, z * .05))
    extrusao(pts, .34, verde, .07, loc=(0, 0, .22))
    for sx in (-1, 1):
        folha(.95, .3, fol, loc=(sx * .1, .15, -.92), rot=(0, sx * .95, 0)); folha(.7, .24, fol2, loc=(sx * .1, .25, -.95), rot=(0, sx * 1.45, 0))
    for x, z, s in ((-.92, .75, 1), (.95, .5, .8), (.75, 1.02, .55), (-.75, -.1, .6)):
        cubo(.3 * s, .06, .09 * s, claro, loc=(x, -.2, z)); cubo(.09 * s, .06, .3 * s, claro, loc=(x, -.2, z))

@icone('druida_r', '#2f7a2a', '#07140a', raios=0, foco=(.5, .6))
def druida_r():
    arm, corpo = cena_heroi('Druida', 'Ira', .8, (.9, -5.6, 2.9), (0, 0, 1.08), 58, (.6, 1, .4), 1.5)
    casca = mat(H('#7a5632'), rough=.85); casca2 = mat(H('#56391f'), rough=.9); verde = mat(H('#a8ff5a'), 1.0)
    anel(1.2, .03, 40, 4, verde, loc=(0, 0, .03)); anel(.75, .02, 32, 4, mat(H('#6ad84a'), .7), loc=(0, 0, .03))
    rd = random.Random(9)
    for i in range(11):
        a = i / 11 * math.tau; r = 1.18; h = rd.uniform(.7, 1.15)
        cone(.15, 0, h, 5, casca if i % 2 else casca2, loc=(math.cos(a) * r, math.sin(a) * r, 0), rot=(-math.sin(a) * .4, math.cos(a) * .4, rd.uniform(0, 1)))
    faiscas(8, (0, -.3, 1.3), 1.3, verde, 5, .02, .045, .5)

# =============================================================== NINJA
@icone('ninja_q', '#4a2a7a', '#0d0818', raios=0)
def ninja_q():
    padrao((.8, .5, 1), 2.3)
    arma('adagaL', loc=(.05, .1, 0), rot=(0, .62, 0), alt=2.35); arma('adagaR', loc=(-.05, -.1, 0), rot=(0, -.62, 0), alt=2.35)
    roxo = mat(H('#c78bff'), 1.0); claro = mat(H('#f2e2ff'), 1.25)
    arco(1.3, .35, 1.75, .2, .04, 18, roxo, loc=(-.55, .5, -.75)); arco(1.3, PI - 1.75, PI - .35, .2, .04, 18, roxo, loc=(.55, .5, -.75))
    faiscas(6, (0, 0, .95), .6, claro, 2, .02, .045)

@icone('ninja_w', '#3a2a8a', '#0a0818', raios=0, foco=(.6, .45))
def ninja_w():
    arm, corpo = cena_heroi('Ninja', 'Dash', .88, (-.3, -4.3, 1.3), (.25, 0, 1.0), 55, (.7, .5, 1), 1.5)
    for i, dx in enumerate((-.5, -.95)): fantasma(corpo, '#9a6bff', .7, .5 - i * .17, desloca=(dx, .15 + i * .1, 0))
    violeta = mat(H('#d9b8ff'), 1.25)
    raio([(1.25, 1.85), (.95, 1.35), (1.2, 1.25), (.85, .7), (1.08, .62), (.8, .1)], .09, .05, violeta, loc=(0, -.4, 0))
    raio([(-.9, 1.9), (-.7, 1.5), (-.88, 1.42), (-.62, 1.0)], .06, .05, mat(H('#b08aff'), .9), loc=(0, .3, 0))

@icone('ninja_e', '#2a6a3a', '#08140c', raios=0)
def ninja_e():
    padrao((.6, 1, .5), 2.3)
    arma('adagaR', loc=(0, 0, .05), rot=(0, -.5, 0), alt=2.6)
    ven = mat(H('#8dff5a'), 1.05); ven2 = mat(H('#4fd03a'), .7)
    arco(.95, .2, 2.4, .13, .04, 20, ven, loc=(-.05, .35, -.1)); arco(.75, 3.4, 5.5, .1, .04, 18, ven2, loc=(.05, .35, .1))
    for x, z, s in ((.62, -.55, 1), (.3, -.95, .7), (.9, -.15, .55)):
        chama(.13 * s, .42 * s, ven, 2, loc=(x, -.1, z), rot=(PI, 0, 0))
    faiscas(6, (.45, 0, .6), .5, ven, 3, .02, .04)

@icone('ninja_r', '#5a2a8a', '#0c0618', raios=0, foco=(.5, .62))
def ninja_r():
    arm, corpo = cena_heroi('Ninja', 'Ambush', .42, (0, -4.6, 1.9), (0, 0, 1.0), 60, (.8, .4, 1), 1.5)
    for i, (dx, dy) in enumerate(((-.72, .5), (.72, .5))): fantasma(corpo, '#2a1646', .12, .92, desloca=(dx, dy, -.12))
    roxo = mat(H('#b57aff'), 1.0)
    anel(1.2, .03, 40, 4, roxo, loc=(0, .2, .03)); cone(1.16, 1.16, .02, 24, mat(H('#1c0f33'), .1), loc=(0, .2, 0))
    faiscas(8, (0, 0, 1.3), 1.3, roxo, 6, .02, .045, .5)

if __name__ == '__main__':
    nomes = sys.argv[1:] or list(ICONES)
    for n in nomes:
        f, centro, borda, op = ICONES[n]; f(); render(SAIDA + n + '_r.png')
        compor(SAIDA + n + '_r.png', centro, borda, **op).save(SAIDA + n + '.png'); print('ok', n)
