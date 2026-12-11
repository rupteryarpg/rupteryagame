"""Ninja da prancha Rupterya: cabelo escuro preso, máscara e lenço ameixa, gi azul-noturno, placas facetadas
nos ombros e antebraços, abas de tecido e tabi. Tantō na mão direita (pegada normal) e kunai na esquerda (pegada invertida), como na
referência: o kunai alto na frente do peito e o tantō baixo, apontando para o chão.
Clipes: Idle, Walk, Run (a pose da referência), Stab1, Stab2, Stab3 (combo de adagas), Dash (corrida em linha com corte),
Poison (passa veneno nas lâminas), Vanish (selo de mão e afunda no chão), Ambush (a sombra sai do chão pulando e crava as
duas adagas), Emerge (o original volta do chão), Hit e Die (larga as duas).
Ossos extras: 'AdagaR' (filho da RightHand) e 'AdagaL' (filho da LeftHand). Soquetes: 'PontaR' e 'PontaL' (pontas).
A lâmina usa o material M_LaminaNinja: o jogo troca por um verde que brilha quando as adagas estão envenenadas."""
import math
import os
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, HEAD_ANG, shoe_key, build_shoe, build_leg, build_arm, hair_shell, hairline
from wizard import strand, gomo, tube_along
from toolkit import build_head, brow_tufts, grip_hand, grip_point, shell, Pose, interp, kpose, drop_item
from wanims import WBASE
from anims import WALK, RUN
from envkit import seg_decal
from herois_pose import Poser

NAME = 'Ninja'
PAL = {
    'skin': '#c89d75', 'skin_line': '#936946', 'brow': '#24212c', 'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'gi': '#34384f', 'gi_d': '#25283c', 'gi_l': '#50536b',
    'hood': '#63536f', 'hood_d': '#453b54', 'hair': '#292433', 'hair_l': '#454052',
    'sash': '#875d78', 'sash_d': '#624257',
    'plate': '#656176', 'plate_d': '#414154', 'plate_l': '#8d839c', 'spike': '#d6dbe2',
    'glove': '#35313d', 'wrap': '#61596d', 'wrap_d': '#423b4e',
    'tabi': '#2c2e35', 'sole': '#17181b',
    'blade': '#dfe4ea', 'blade_d': '#98a1ad', 'grip': '#2a2430', 'grip_l': '#665286', 'guard': '#3f424a', 'ring': '#8c939d',
}
FLAT = {'eye_white', 'eye_dark'}
# a lâmina vai num material próprio (sem brilho no Blender); o jogo a pinta de verde quando o veneno está ativo
GLOW = {'blade': ('M_LaminaNinja', (0.74, 0.78, 0.83), 0.0)}
# O Ninja do jogo é o modelo feito no Meshy 7.5 a partir da arte (meshy_prep.py): malha, textura e armas em
# meshy/Ninja_base.glb; esqueleto e pegadas medidos nele (meshy/Ninja_ajuste.json). O build() mais abaixo é o boneco feito
# por código (não é mais usado).
MESHY = 'Ninja'
MESHY_TEXTURA = 1024
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Ninja')
MESHY_PESOS = {}
S_CODIGO = dict(hip_z=0.93, leg_x=0.097, knee_z=0.505, ankle_x=0.10, ankle_z=0.098, ball_y=-0.10, toe_y=-0.18,
         spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.465, head_z=1.548, head_top=1.85,
         arm_x=0.176, arm_z=1.425, elbow_x=0.445, wrist_x=0.685, hand_end=0.815)
HEAD_C = [(0.000, 0.047, 0.046, 0.050, 0.010, 0.000, 2.0), (0.050, 0.068, 0.085, 0.062, 0.000, -0.025, 2.4),
          (0.085, 0.082, 0.098, 0.087, 0.000, -0.010, 2.6), (0.125, 0.088, 0.100, 0.099, 0.000, 0.000, 2.8),
          (0.160, 0.091, 0.099, 0.104, 0.000, 0.000, 2.8), (0.192, 0.090, 0.100, 0.106, 0.000, 0.000, 2.7),
          (0.222, 0.085, 0.090, 0.100, 0.003, 0.000, 2.5), (0.245, 0.072, 0.074, 0.088, 0.005, 0.000, 2.3),
          (0.262, 0.046, 0.044, 0.058, 0.007, 0.000, 2.2), (0.270, 0.012, 0.010, 0.016, 0.008, 0.000, 2.0)]
S = dict(_AJ['S'])
HSC = 1.1
HK = 1.15                      # luvas um pouco maiores: leem bem de cima
SK = 1.4                       # adagas maiores que as de verdade, pelo mesmo motivo
GR = np.array(_AJ['armas']['AdagaR']['grip'])     # cabo do tantō (punho direito): lâmina para -Y no repouso (lado do polegar)
GL = np.array(_AJ['armas']['AdagaL']['grip'])     # cabo do kunai (punho esquerdo), pegada invertida: lâmina para +Y (lado do mindinho)
EXTRA_BONES = [('AdagaR', tuple(GR), tuple(GR + np.array([0, -0.2, 0])), 'RightHand'),
               ('AdagaL', tuple(GL), tuple(GL + np.array([0, 0.2, 0])), 'LeftHand')]
INFO = dict(grip=GR, sockets={'PontaR': ('AdagaR', tuple(_AJ['armas']['AdagaR']['ponta'])),
                              'PontaL': ('AdagaL', tuple(_AJ['armas']['AdagaL']['ponta']))})


def capuz_t(z, a):
    """Grossura do capuz em cada ponto da cabeça (negativo = buraco): a faixa dos olhos fica aberta na frente."""
    zz = z / HSC
    fr = abs(((a + 180) % 360) - 180)          # 0 = frente, 180 = nuca
    if fr <= 62 and 0.127 <= zz <= 0.2:
        return -0.004
    t = 0.014 + 0.008 * smoothstep(90, 170, fr)
    if fr < 24 and 0.08 <= zz < 0.127:
        t += 0.012 * (1 - fr / 24)             # o nariz por baixo da máscara
    if zz > 0.2:
        t += 0.004
    return t


def build():
    B, rig = Builder(), Rig(S)
    # ---- tronco: calça escura no quadril, gi por cima
    T = [(0.835, 0.074, 0.058, 0.062, 0, 0, 2.4), (0.880, 0.154, 0.088, 0.096, 0, 0, 2.6), (0.950, 0.170, 0.098, 0.108, 0, 0, 2.6),
         (1.030, 0.160, 0.094, 0.096, 0, 0, 2.6), (1.110, 0.152, 0.094, 0.090, 0, 0, 2.6), (1.210, 0.166, 0.106, 0.096, 0, 0, 2.6),
         (1.310, 0.188, 0.116, 0.104, 0, 0, 2.6), (1.390, 0.198, 0.110, 0.106, 0, -0.004, 2.6), (1.455, 0.170, 0.084, 0.088, 0, -0.010, 2.6),
         (1.490, 0.074, 0.060, 0.062, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'gi_d' if i <= 2 else 'gi', rig.torso, cap0='gi_d', cap1='hood')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.062, 0.058, 0.061, 0, -0.008, 2.2),
                                         (S['head_z'] + 0.02, 0.057, 0.053, 0.056, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], LIMB_ANG, 'sash_d', rig.torso)
    # o capuz entra na gola do gi: um rolo escuro em volta do pescoço
    B.loft('cowl', nsec, [S['neck_z']-.07,S['neck_z']-.02,S['neck_z']+.035], LIMB_ANG,
           lambda i,j:'sash_d' if i==0 else 'sash', rig.torso, ts=[.049,.057,.028])
    # Folded scarf spreads over the collarbones; its pointed front is a modeled volume.
    B.hull('scarf', [(-.16,-.108,1.44),(.16,-.108,1.44),(-.09,-.158,1.37),
                     (.075,-.170,1.31),(.15,-.13,1.405),(-.14,-.13,1.405),
                     (0,-.190,1.39),(0,-.099,1.40)], 'sash', rig.torso)
    B.hull('scarf_fold', [(-.13,-.139,1.42),(.13,-.139,1.42),(.08,-.176,1.365),
                         (0,-.192,1.388),(-.12,-.125,1.42),(.12,-.125,1.42)], 'sash_d', rig.torso)
    # gi fechado do quadril à gola, barra mais escura
    zs = [0.86, 0.93, 1.0, 1.08, 1.18, 1.29, 1.38, 1.45, 1.488]
    shell(B, 'gi', tsec, zs, [0.03, 0.026, 0.018, 0.016, 0.016, 0.015, 0.014, 0.013, 0.011], [0] * 9, 'gi', rig.torso,
          hem='gi_d', closed_front=True)
    # gola cruzada: faixa mais clara do lado direito do pescoço até o lado esquerdo do peito
    prev = None
    for k in range(9):
        u = k / 8.0
        x, z = -0.075 + 0.16 * u, 1.47 - 0.25 * u ** 0.85
        h = B.cast(['gi'], np.array([x, -0.6, z]), Y)
        if h is None:
            continue
        P = h[0] + h[1] * 0.004
        if prev is not None:
            bar = [prev[0] + prev[1] * a + Z * b for a in (0.0, 0.007) for b in (-0.017, 0.017)] + \
                  [P + h[1] * a + Z * b for a in (0.0, 0.007) for b in (-0.017, 0.017)]
            B.hull('gi', bar, 'gi_l', rig.torso)
        prev = (P, h[1])
    # faixa (obi) roxa escura com nó no quadril esquerdo e duas pontas
    B.loft('obi', tsec, [0.968, 1.052], TORSO_ANG, 'sash', rig.torso, ts=0.032)
    B.loft('obi', tsec, [0.962, 0.972], TORSO_ANG, 'sash_d', rig.torso, ts=0.036)
    knot = tsec.ring(1.01, [56], 0.052)[0][0]
    gomo(B, 'obi', knot, (0.036, 0.028, 0.032), 'sash_d', rig.torso, seed=5)
    hwt = lambda p: mixw((rig.leg(1)(p), 0.55), ({'Hips': 1.0}, 0.45))
    for dx, ln in ((-0.014, 0.24), (0.026, 0.19)):
        a = knot + np.array([dx, -0.012, -0.02])
        strand(B, 'obi', [a, a + np.array([0.012, -0.01, -ln * 0.5]), a + np.array([0.02, -0.006, -ln])],
               [0.05, 0.046, 0.03], [0.012, 0.012, 0.01], 'sash', hwt, np.array([0.5, -1.0, 0.0]))
    # bolsinha de couro escuro nas costas, do lado direito
    hb = B.cast_radial(['obi'], 1.0, -150)
    if hb is not None:
        H, N, _ = hb
        Nh = norm(np.array([N[0], N[1], 0]))
        R = np.stack([norm(np.cross(Z, Nh)), Nh, Z], 1)
        B.box('obi', H + Nh * 0.028 - Z * 0.02, (0.08, 0.05, 0.075), 'wrap_d', rig.torso, rot=R)
        B.box('obi', H + Nh * 0.054, (0.084, 0.012, 0.03), 'hood_d', rig.torso, rot=R)
    # ---- braços: manga larga até o cotovelo, braçadeira de ferro com cravos, luvas pretas
    Ak = [(0.100, 0.062, 0.060, 0.060, -0.005, 0, 2.4), (0.172, 0.068, 0.064, 0.064, 0.0, 0, 2.4),
          (0.250, 0.062, 0.060, 0.060, 0, 0, 2.4), (0.330, 0.056, 0.056, 0.056, 0, 0, 2.4),
          (0.445, 0.045, 0.047, 0.049, 0, 0, 2.4), (0.505, 0.047, 0.049, 0.047, 0, 0, 2.4),
          (0.605, 0.039, 0.041, 0.040, 0, 0, 2.4), (0.690, 0.030, 0.035, 0.034, 0, 0, 2.4)]
    ss = [0.10, 0.17, 0.26, 0.34, 0.41, 0.445, 0.445, 0.48, 0.60, 0.66, 0.69]
    ts = [0.014, 0.016, 0.017, 0.019, 0.026, 0.031, 0.0, 0.003, 0.003, 0.002, 0.004]
    cols = ['gi', 'gi', 'gi', 'gi', 'gi', 'gi_d', 'wrap', 'wrap', 'wrap_d', 'wrap']
    for side in (1, -1):
        build_arm(B, S, rig, side, Ak, ss, ts, cols, 'glove')
        bsec = Section((0, 0, S['arm_z']), side * X, Z, -Y, [(0.47, 0.050, 0.052, 0.051, 0, 0, 2.6), (0.64, 0.041, 0.044, 0.043, 0, 0, 2.6)])
        aw = rig.arm(side)
        B.loft('bracer', bsec, [0.468, 0.482, 0.62, 0.636], LIMB_ANG, lambda i, j: 'plate_d' if i != 1 else 'plate', aw,
               ts=[0.006, 0.012, 0.012, 0.006])
        # Three broad lamellar plates replace the old spikes.
        for k, xx in enumerate((.498,.55,.603)):
            zc=S['arm_z']+.061-(xx-.47)*.055
            B.hull('bracer_lames', [np.array([side*(xx+dx),dy,zc+dz])
                    for dx,dy,dz in [(-.027,-.044,0),(.027,-.041,0),(-.027,.044,0),(.027,.041,0),
                                     (-.021,-.034,.018),(.024,-.031,.018),(-.021,.034,.018),(.024,.031,.018)]],
                   'plate' if k%2 else 'plate_l', aw)
        grip_hand(B, rig, S, side, 'glove', k=HK)
    # Angular shoulder guards in two overlapping planes, each following its arm joint.
    for side in (1,-1):
        L='Left' if side>0 else 'Right'
        sw=lambda p,L=L:{L+'Arm':.6,L+'Shoulder':.4}
        for k in range(2):
            dx=.057*k; dz=-.055*k
            points=[(.13,-.09,1.46),(.13,.09,1.46),(.26,-.09,1.44),(.26,.09,1.44),
                    (.18,0,1.525),(.29,0,1.39),(.18,-.075,1.50),(.18,.075,1.50)]
            B.hull('shoulder_plate',[np.array([side*(x+dx),y,z+dz]) for x,y,z in points],
                   'plate' if k==0 else 'plate_d',sw)
    # Split lower coat panels make the new silhouette recognizable from the game camera.
    def coat_panel(part, top, bottom, w_top, w_bottom, thick, color, side):
        top, bottom = np.asarray(top), np.asarray(bottom)
        centers, rings = [], []
        for u in (0.0, .13, .26, .62, 1.0):
            center = top * (1 - u) + bottom * u
            width = w_top * (1 - u) + w_bottom * u
            centers.append(center)
            rings.append([center + np.array([dx * width, dy * thick / 2, 0])
                          for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        B.loft_pts(part, rings, centers, color, rig.leg(side), cap0=color, cap1=color)
    for side in (1,-1):
        # The split panels track their corresponding thigh through every stride.
        # A two-leg average makes a planted skirt that intersects the lead leg.
        coat_panel('coat_panel',(side*.108,-.13,.98),(side*.17,-.155,.60),.094,.125,.017,
                   'gi' if side<0 else 'sash_d',side)
        coat_panel('coat_back',(side*.10,.13,.97),(side*.155,.175,.61),.095,.115,.016,'gi_d',side)
    tip_r = build_tanto(B)
    tip_l = build_kunai(B)
    # ---- pernas: calça larga presa na canela, faixas, caneleiras e joelheiras de ferro, tabi
    LK = [(1.000, 0.088, 0.088, 0.090, 0.000, 0.000, 2.4), (0.900, 0.100, 0.098, 0.102, 0.002, 0.000, 2.4),
          (0.760, 0.096, 0.094, 0.096, 0.004, 0.002, 2.4), (0.620, 0.086, 0.085, 0.085, 0.005, 0.004, 2.4),
          (0.500, 0.082, 0.080, 0.079, 0.006, 0.006, 2.4), (0.400, 0.074, 0.073, 0.075, 0.006, 0.004, 2.4),
          (0.330, 0.056, 0.056, 0.058, 0.006, 0.002, 2.4), (0.260, 0.050, 0.050, 0.052, 0.006, 0.002, 2.4),
          (0.150, 0.046, 0.048, 0.048, 0.006, 0.000, 2.4), (0.100, 0.048, 0.050, 0.048, 0.006, 0.000, 2.4)]
    lz = [1.0, 0.9, 0.76, 0.62, 0.5, 0.40, 0.355, 0.355, 0.30, 0.30, 0.24, 0.24, 0.18, 0.12]
    lt = [0, 0, 0, 0, 0, 0, 0.006, -0.006, -0.004, -0.007, -0.004, -0.007, -0.005, -0.006]
    lc = ['gi_d'] * 6 + ['hood_d', 'wrap', 'wrap_d', 'wrap', 'wrap_d', 'wrap', 'wrap']
    for side in (1, -1):
        L = 'Left' if side > 0 else 'Right'
        build_leg(B, S, rig, side, LK, lz, lt, lc)
        x0 = side * S['leg_x']
        kw = lambda p, L=L: {L + 'Leg': 0.6, L + 'UpLeg': 0.4}
        gomo(B, 'knee', np.array([x0 + side * 0.004, -0.066, 0.505]), (0.046, 0.024, 0.05), 'plate', kw, seed=11, jitter=0.05)
        gw = lambda p, L=L: {L + 'Leg': 1.0}
        B.hull('greave', [np.array([x0 + side * dx, y, z]) for dx, y, z in
                          [(-0.046, -0.052, 0.40), (0.046, -0.052, 0.40), (-0.05, -0.058, 0.2), (0.05, -0.058, 0.2),
                           (-0.04, -0.03, 0.39), (0.04, -0.03, 0.39), (-0.044, -0.03, 0.2), (0.044, -0.03, 0.2), (0.0, -0.078, 0.3),
                           (0.0, -0.07, 0.385), (0.0, -0.072, 0.21)]], 'plate', gw)
        B.hull('greave', [np.array([x0 + side * dx, y, z]) for dx, y, z in
                          [(-0.008, -0.079, 0.37), (0.008, -0.079, 0.37), (-0.008, -0.08, 0.23), (0.008, -0.08, 0.23),
                           (0.0, -0.088, 0.3), (0.0, -0.07, 0.37), (0.0, -0.07, 0.23)]], 'plate_d', gw)
        SKs = [shoe_key(-0.07, 0.036, 0.09, 0.034), shoe_key(-0.058, 0.044, 0.11, 0.034), shoe_key(-0.012, 0.049, 0.106, 0.03),
               shoe_key(0.035, 0.051, 0.084, 0.026), shoe_key(0.095, 0.05, 0.068, 0.026), shoe_key(0.15, 0.04, 0.056, 0.026),
               shoe_key(0.19, 0.016, 0.046, 0.028)]
        SO = [shoe_key(-0.074, 0.04, 0.036, 0.0, 6), shoe_key(-0.03, 0.046, 0.036, 0.0, 6), shoe_key(0.09, 0.055, 0.034, 0.0, 6),
              shoe_key(0.15, 0.044, 0.034, 0.0, 6), shoe_key(0.195, 0.018, 0.034, 0.0, 6)]
        build_shoe(B, S, rig, side, SKs, 'tabi', SO, 'sole')
        # dedão separado do tabi: um sulco no bico
        h = B.cast(['shoe'], np.array([side * S['ankle_x'] - side * 0.012, -0.16, 0.4]), -Z)
        if h is not None:
            seg_decal(B, 'shoe', ['shoe'], h, (0.0, -0.03), (0.0, 0.035), 0.007, 'sole')
    # Visible hair and topknot, with a lower-face mask instead of an enclosing hood.
    hsec,base,hp=build_head(B,rig,S,HEAD_C,HSC,dict(skin='skin',eye_k=1.12,eye_h=.70,lid='skin_line',ears=False))
    hw=rig.bone('Head')
    brow_tufts(B,rig,hp,HSC,'brow',z=.184,angle=.5,k=1.18)
    B.loft('mask',hsec,[z*HSC for z in (.008,.05,.085,.112,.133)],HEAD_ANG,
           lambda i,j:'sash_d' if i==0 else 'sash',hw,ts=[.011,.017,.022,.025,.014])
    hair_shell(B,hsec,[z*HSC for z in (.10,.13,.17,.20,.222,.245,.262,.270)],
               hairline(.218*HSC,.140*HSC,.100*HSC,-.013,.020),'hair',hw,top_extra=.012)
    # Broad swept locks have a small number of deliberate flat faces.
    for k,x in enumerate((-.067,-.031,.012,.055)):
        strand(B,'hair_locks',[hp(x,-.018,.25),hp(x+.010,-.070,.28),hp(x+.025,-.107,.19+.012*(k%2))],
               [.071,.065,0],[.039,.037,0],'hair_l' if k%3==0 else 'hair',hw,-Y)
    for side in (1,-1):
        strand(B,'hair_locks',[hp(side*.077,.01,.22),hp(side*.115,.025,.19),hp(side*.108,.06,.11)],
               [.065,.062,0],[.033,.030,0],'hair',hw,np.array([side,0,.3]))
    gomo(B,'hair_knot',hp(0,.045,.318),(.053,.048,.055),'hair_l',hw,seed=14,jitter=.04)
    strand(B,'hair_knot',[hp(0,.06,.32),hp(-.015,.10,.36),hp(-.045,.125,.35)],
           [.058,.050,0],[.042,.038,0],'hair',hw,Y)
    tube_along(B,'hair_tie',[hp(0,.042,.283),hp(0,.048,.301)],[.073,.073],[.066,.066],
               'sash_d',hw,X,n=6)
    gomo(B,'mask_knot',hp(0,.123,.117),(.029,.020,.023),'sash_d',hw,seed=17,jitter=.06)
    for sd in (1,-1):
        strand(B,'mask_tails',[hp(sd*.01,.13,.117),hp(sd*.03,.18,.075),hp(sd*.05,.22,.005)],
               [.040,.034,0],[.014,.013,0],'sash',hw,Y)
    EXTRA_BONES[:] = [('AdagaR', tuple(GR), tuple(GR + np.array([0, -0.2, 0])), 'RightHand'),
                      ('AdagaL', tuple(GL), tuple(GL + np.array([0, 0.2, 0])), 'LeftHand')]
    return B, dict(grip=GR, sockets={'PontaR': ('AdagaR', tuple(tip_r)), 'PontaL': ('AdagaL', tuple(tip_l))})


def build_tanto(B):
    """Tantō: cabo enrolado atravessando o punho direito ao longo de Y, tsuba redonda e lâmina para -Y (faces para +-Z)."""
    w = lambda p: {'AdagaR': 1.0}
    o = lambda x, y, z=0.0: GR + np.array([x, y, z]) * SK
    tube_along(B, 'tanto', [o(0, 0.078), o(0, -0.052)], [0.03, 0.03], [0.026, 0.026], 'grip', w, X, n=6, p=2)
    for y in (0.045, 0.008):
        tube_along(B, 'tanto', [o(0, y + 0.008), o(0, y - 0.008)], [0.034, 0.034], [0.03, 0.03], 'grip_l', w, X, n=6, p=2)
    gomo(B, 'tanto', o(0, 0.084), np.array([0.024, 0.014, 0.022]) * SK, 'guard', w, seed=3, jitter=0.04)
    tube_along(B, 'tanto', [o(0, -0.054), o(0, -0.066)], [0.074, 0.074], [0.058, 0.058], 'guard', w, X, n=8, p=2.2)
    blade = [(0.02, -0.068), (-0.017, -0.068), (-0.017, -0.30), (-0.004, -0.35), (0.02, -0.315)]
    B.hull('tanto', [o(x, y, s * (0.0065 if x < 0 else 0.002)) for x, y in blade for s in (-1, 1)], 'blade', w)
    for s in (-1, 1):
        h = B.cast(['tanto'], o(-0.006, -0.19, s * 0.3), np.array([0, 0, -s]))
        if h is not None:
            seg_decal(B, 'tanto', ['tanto'], h, (0.0, -0.1 * SK), (0.0, 0.1 * SK), 0.008, 'blade_d')
    return o(-0.004, -0.35)


def build_kunai(B):
    """Kunai em pegada invertida: lâmina de folha para +Y (lado do mindinho), cabo enrolado e argola do lado do polegar."""
    w = lambda p: {'AdagaL': 1.0}
    o = lambda x, y, z=0.0: GL + np.array([x, y, z]) * SK
    tube_along(B, 'kunai', [o(0, -0.062), o(0, 0.052)], [0.028, 0.028], [0.024, 0.024], 'grip', w, X, n=6, p=2)
    for y in (-0.036, 0.0, 0.036):
        tube_along(B, 'kunai', [o(0, y - 0.007), o(0, y + 0.007)], [0.032, 0.032], [0.028, 0.028], 'grip_l', w, X, n=6, p=2)
    ring = [o(0.026 * math.cos(t), -0.094 + 0.03 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)[:-1]]
    B.tube_path('kunai', ring, 0.0065 * SK, 4, 'ring', w, closed=True, up=Z)
    tube_along(B, 'kunai', [o(0, 0.05), o(0, 0.066)], [0.036, 0.036], [0.022, 0.022], 'guard', w, X, n=6, p=2)
    folha = [(0.013, 0.064), (0.04, 0.11), (0.03, 0.2), (0.0, 0.28), (-0.03, 0.2), (-0.04, 0.11), (-0.013, 0.064)]
    B.hull('kunai', [o(x, y, s * 0.003) for x, y in folha for s in (-1, 1)] + [o(0, y, s * 0.011) for y in (0.075, 0.24) for s in (-1, 1)],
           'blade', w)
    for s in (-1, 1):
        h = B.cast(['kunai'], o(0.0, 0.15, s * 0.3), np.array([0, 0, -s]))
        if h is not None:
            seg_decal(B, 'kunai', ['kunai'], h, (0.0, -0.07 * SK), (0.0, 0.07 * SK), 0.006, 'blade_d')
    return o(0, 0.28)


# ================================================================== animação
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


P = Poser(S, 'ninja')


def adR(grip, d, w=1.0, dorso=None):
    """Tantō na mão direita: o cabo vai para 'grip' e a lâmina aponta para 'd'."""
    c = [('p', 'RightHand', GR, grip, 100.0), ('d', 'RightHand', -Y, d, w)]
    if dorso is not None:
        c.append(('d', 'RightHand', Z, dorso, 0.3))
    return c


def adL(grip, d, w=1.0, dorso=None):
    """Kunai na mão esquerda, pegada invertida: a lâmina sai do lado do mindinho (+Y no repouso)."""
    c = [('p', 'LeftHand', GL, grip, 100.0), ('d', 'LeftHand', Y, d, w)]
    if dorso is not None:
        c.append(('d', 'LeftHand', Z, dorso, 0.3))
    return c


GA = dict(armL=30, downL=80, elbowL=90, twistL=0, wristL=0, devL=0, armR=10, downR=80, elbowR=40, twistR=0, wristR=0, devR=0)
# a pose da referência: base larga e joelhos dobrados, kunai invertido alto na frente do peito, tantō baixo apontando o chão
STANCE = dict(GA, hipL=26, hipR=10, kneeL=44, kneeR=32, ankleL=16, ankleR=12, abdL=11, abdR=13, lean=13, twist=-9, head=-7, headYaw=6)


G_KUNAI = adL((0.07, -0.33, 1.30), (-0.55, -0.28, -0.79))
G_TANTO = adR((-0.27, -0.18, 0.95), (-0.82, -0.22, -0.53))
GUARD = P('guard', STANCE, L=G_KUNAI, R=G_TANTO)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(GUARD)
    p.update(lean=GUARD['lean'] + 1.4 * s, head=GUARD['head'] - 1.0 * s, headYaw=GUARD['headYaw'] + 4 * c,
             kneeL=GUARD['kneeL'] + 2.5 * s, kneeR=GUARD['kneeR'] + 2.5 * s, hipL=GUARD['hipL'] + 1.2 * s, hipR=GUARD['hipR'] + 1.2 * s,
             armL=GUARD['armL'] + 1.5 * s, armR=GUARD['armR'] + 1.5 * c, shrugL=-1.0 * s, shrugR=-1.0 * s, roll=1.0 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


# ---- andar agachado com as adagas na pose da referência; correr inclinado com os braços para trás (corrida ninja)
CARRY = P('carry', dict(GA, lean=16, head=-7, twist=-6), L=adL((0.08, -0.3, 1.25), (-0.5, -0.3, -0.81)),
          R=adR((-0.26, -0.15, 0.94), (-0.84, -0.16, -0.52)))
CARRY_RUN = P('carry_run', dict(GA, armL=-40, downL=70, elbowL=20, armR=-40, downR=70, elbowR=20, lean=24, head=-16),
              L=adL((0.22, 0.3, 1.02), (0.25, 0.75, 0.6), 0.6), R=adR((-0.22, 0.3, 1.02), (-0.25, 0.75, 0.6), 0.6))


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(CARRY)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt) + 9
        p['knee' + sd] = WALK['knee'](tt) + 18
        p['ankle' + sd] = WALK['ankle'](tt) + 9
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 4
    p.update(armL=CARRY['armL'] - 4 * c, armR=CARRY['armR'] + 8 * c, yaw=-5 * c, twist=CARRY['twist'] + 6 * c, roll=-3 * s, side=1.5 * s,
             lean=CARRY['lean'], head=CARRY['head'], headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(CARRY_RUN)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt) + 4
        p['knee' + sd] = RUN['knee'](tt) + 6
        p['ankle' + sd] = RUN['ankle'](tt) + 2
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.2
    p.update(armL=CARRY_RUN['armL'] - 6 * c, armR=CARRY_RUN['armR'] + 6 * c, yaw=-8 * c, twist=10 * c, roll=-3.5 * s, side=2 * s,
             lean=CARRY_RUN['lean'], head=CARRY_RUN['head'], headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.03 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


# ---- combo de adagas: corte do tantō da direita para a esquerda, kunai cravado de cima, corte em X com as duas
LUNGE = dict(GA, hipL=36, kneeL=52, ankleL=14, hipR=-4, kneeR=18, ankleR=4, abdL=9, abdR=9, lean=18, head=-9)
W1 = P('s1_wind', dict(STANCE, twist=-32, lean=10, head=-8, headYaw=12),
       L=adL((0.12, -0.26, 1.22), (-0.5, -0.3, -0.81)), R=adR((-0.42, -0.08, 1.3), (-0.25, 0.35, 0.9), 0.7))
H1 = P('s1_hit', dict(LUNGE, twist=26), L=adL((0.16, -0.22, 1.16), (-0.45, -0.35, -0.82)), R=adR((0.12, -0.6, 1.2), (0.75, -0.6, -0.1)))
F1 = P('s1_follow', dict(LUNGE, twist=34, lean=20), L=adL((0.18, -0.2, 1.14), (-0.45, -0.35, -0.82)),
       R=adR((0.26, -0.32, 1.04), (0.85, 0.3, -0.4)))
STEP_L = dict(GA, hipL=8, kneeL=20, ankleL=6, hipR=30, kneeR=46, ankleR=14, abdL=9, abdR=9, lean=16, head=-8)
W2 = P('s2_wind', dict(STANCE, twist=16, lean=6, head=-10), L=adL((0.22, -0.14, 1.62), (0.0, -0.77, -0.64)),
       R=adR((-0.24, -0.16, 0.98), (-0.82, -0.22, -0.53)))
H2 = P('s2_hit', dict(STEP_L, twist=-24, lean=20), L=adL((0.02, -0.58, 1.06), (0.0, -0.3, -0.95)),
       R=adR((-0.26, -0.1, 0.98), (-0.82, -0.22, -0.53)))
F2 = P('s2_follow', dict(STEP_L, twist=-28, lean=24), L=adL((-0.02, -0.56, 0.94), (0.0, -0.1, -0.99)),
       R=adR((-0.26, -0.08, 0.98), (-0.82, -0.22, -0.53)))
SINK = dict(GA, hipL=34, hipR=34, kneeL=60, kneeR=60, ankleL=22, ankleR=22, abdL=14, abdR=14, lean=10, head=-6)
W3 = P('s3_wind', dict(SINK, twist=-4), L=adL((0.34, -0.06, 1.42), (0.25, 0.55, 0.8), 0.7), R=adR((-0.34, -0.06, 1.42), (-0.25, 0.55, 0.8), 0.7))
H3 = P('s3_hit', dict(LUNGE, lean=24, hipL=44, kneeL=60), L=adL((-0.08, -0.52, 1.08), (-0.75, -0.45, -0.48)),
       R=adR((0.08, -0.52, 1.16), (0.75, -0.5, 0.42)))
STAB1 = [(0.0, GUARD), (0.28, W1), (0.46, H1), (0.62, F1), (1.0, GUARD)]
STAB2 = [(0.0, GUARD), (0.26, W2), (0.46, H2), (0.62, F2), (1.0, GUARD)]
STAB3 = [(0.0, GUARD), (0.3, W3), (0.48, H3), (0.66, H3), (1.0, GUARD)]


def stab1(body, t):
    return kpose(body, STAB1, t)


def stab2(body, t):
    return kpose(body, STAB2, t)


def stab3(body, t):
    return kpose(body, STAB3, t)


# ---- passo relâmpago: agacha, dispara em linha reta (braços para trás) e abre um corte em X no fim
CROUCH = dict(GA, hipL=52, hipR=46, kneeL=86, kneeR=80, ankleL=26, ankleR=24, abdL=8, abdR=8, lean=34, head=-18)
D_LOW = P('d_low', CROUCH, L=adL((0.26, 0.12, 0.9), (0.25, 0.8, 0.55), 0.6), R=adR((-0.26, 0.12, 0.9), (-0.25, 0.8, 0.55), 0.6))
D_RUN = P('d_run', dict(GA, armL=-50, downL=70, elbowL=15, armR=-50, downR=70, elbowR=15, lean=36, head=-24),
          L=adL((0.22, 0.34, 1.0), (0.2, 0.8, 0.55), 0.6), R=adR((-0.22, 0.34, 1.0), (-0.2, 0.8, 0.55), 0.6))
D_CUT = P('d_cut', dict(LUNGE, lean=22, hipL=40, kneeL=56), L=adL((0.5, -0.26, 1.16), (0.55, 0.5, -0.67)),
          R=adR((-0.5, -0.28, 1.18), (-0.7, -0.6, 0.3)))
DASH_T = (0.16, 0.72)
DASH = [(0.0, GUARD), (0.12, D_LOW), (0.2, D_RUN), (0.7, D_RUN), (0.8, D_CUT), (0.9, D_CUT), (1.0, GUARD)]


def dash(body, t):
    p = interp(DASH, t)
    a, b = DASH_T
    if a < t < b:
        u = (t - a) / (b - a)
        k = math.sin(math.pi * u) ** 0.4
        for sd, off in (('L', 0.0), ('R', 0.5)):
            for j in ('hip', 'knee', 'ankle', 'toe'):
                p[j + sd] = p.get(j + sd, 0.0) * (1 - k) + (RUN[j](u * 2.2 + off) + (8 if j == 'knee' else 0)) * k
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


# ---- veneno: cruza as lâminas na frente do rosto, raspa uma na outra duas vezes e sacode para os lados
ALTA = dict(GA, hipL=14, hipR=8, kneeL=24, kneeR=18, ankleL=8, ankleR=6, abdL=9, abdR=9, lean=6, head=12, neck=4)
P_CRUZA = P('p_cruza', ALTA, L=adL((0.08, -0.3, 1.2), (-0.55, -0.3, 0.78), 0.8), R=adR((-0.05, -0.31, 1.25), (0.55, -0.25, 0.8), 0.8))
P_RASPA = P('p_raspa', ALTA, L=adL((0.08, -0.3, 1.2), (-0.55, -0.3, 0.78), 0.8), R=adR((-0.22, -0.36, 1.36), (0.6, -0.2, 0.77), 0.8))
P_SACODE = P('p_sacode', dict(STANCE, head=-4, lean=10), L=adL((0.48, -0.22, 1.02), (0.55, -0.4, -0.73), 0.8),
             R=adR((-0.48, -0.24, 0.98), (-0.55, -0.45, -0.7), 0.8))
POISON = [(0.0, GUARD), (0.16, P_CRUZA), (0.28, P_RASPA), (0.38, P_CRUZA), (0.5, P_RASPA), (0.66, P_SACODE), (0.82, P_SACODE),
          (1.0, GUARD)]
T_VENENO = 0.66


def poison(body, t):
    return kpose(body, POISON, t)


# ---- some no chão: selo de mão com as duas adagas, agacha fundo e afunda inteiro (o jogo esconde o corpo depois)
V_SELO = P('v_selo', dict(GA, hipL=12, hipR=12, kneeL=20, kneeR=20, ankleL=8, ankleR=8, abdL=8, abdR=8, lean=4, head=12),
           L=adL((0.03, -0.27, 1.2), (0.0, -0.15, -0.99), 0.7), R=adR((-0.03, -0.27, 1.27), (0.0, -0.15, 0.99), 0.7))
BAIXO = dict(GA, hipL=72, hipR=72, kneeL=122, kneeR=122, ankleL=38, ankleR=38, abdL=10, abdR=10, lean=38, head=-6)
V_BAIXO = P('v_baixo', BAIXO, L=adL((0.04, -0.36, 0.82), (0.0, -0.3, -0.95), 0.7), R=adR((-0.04, -0.36, 0.88), (0.0, -0.3, 0.95), 0.7))
VANISH = [(0.0, GUARD), (0.18, V_SELO), (0.36, V_SELO), (0.5, dict(V_BAIXO, lift=0.0)), (0.6, dict(V_BAIXO, lift=-0.2)),
          (0.92, dict(V_BAIXO, lift=-2.0)), (1.0, dict(V_BAIXO, lift=-2.0))]
SOME = (0.5, 0.92)


def vanish(body, t):
    return kpose(body, VANISH, t)


# ---- emboscada (as sombras da suprema): sai do chão pulando com as adagas no alto e crava as duas no alvo
A_BAIXO = P('a_baixo', BAIXO, L=adL((0.2, -0.2, 1.0), (0.0, -0.6, -0.8), 0.6), R=adR((-0.2, -0.2, 1.0), (-0.1, 0.4, 0.9), 0.6))
A_SOBE = P('a_sobe', dict(GA, hipL=4, hipR=8, kneeL=10, kneeR=16, ankleL=-20, ankleR=-16, lean=2, head=-14),
           L=adL((0.16, -0.12, 1.92), (0.0, -0.6, -0.8), 0.6), R=adR((-0.16, -0.12, 1.95), (0.1, 0.4, 0.9), 0.6))
A_ALTO = P('a_alto', dict(GA, hipL=62, hipR=56, kneeL=92, kneeR=88, ankleL=10, ankleR=10, lean=14, head=-16),
           L=adL((0.14, -0.3, 1.5), (0.0, -0.6, -0.8), 0.6), R=adR((-0.14, -0.26, 1.54), (0.0, 0.6, 0.8), 0.6))
A_CRAVA = P('a_crava', dict(BAIXO, hipL=60, hipR=54, kneeL=102, kneeR=96, lean=40, head=-14),
            L=adL((0.09, -0.5, 0.92), (0.0, -0.3, -0.95), 0.7), R=adR((-0.08, -0.48, 1.0), (0.0, -0.2, -0.98), 0.7))
AMBUSH = [(0.0, dict(A_BAIXO, lift=-1.8)), (0.12, dict(A_BAIXO, lift=-1.15)), (0.24, dict(A_SOBE, lift=0.1)),
          (0.36, dict(A_ALTO, lift=0.6)), (0.5, dict(A_CRAVA, lift=0.04)), (0.56, dict(A_CRAVA, lift=0.0)), (0.8, dict(A_CRAVA, lift=0.0)),
          (1.0, dict(GUARD, lift=0.0))]
T_SAI, T_CRAVA = 0.17, 0.5


def ambush(body, t):
    return kpose(body, AMBUSH, t)


# ---- o original volta: sobe do chão num pulinho, braços abertos, e cai na guarda
E_PULO = P('e_pulo', dict(GA, hipL=20, hipR=26, kneeL=34, kneeR=40, ankleL=-6, ankleR=-6, lean=6, head=-10),
           L=adL((0.46, -0.18, 1.24), (0.45, -0.45, -0.77), 0.6), R=adR((-0.46, -0.2, 1.2), (-0.8, -0.3, -0.5), 0.6))
EMERGE = [(0.0, dict(V_BAIXO, lift=-2.0)), (0.3, dict(V_BAIXO, lift=-0.45)), (0.45, dict(E_PULO, lift=0.22)),
          (0.62, dict(GUARD, kneeL=60, kneeR=50, hipL=34, hipR=20, lift=0.0)), (0.8, dict(GUARD, lift=0.0)), (1.0, dict(GUARD, lift=0.0))]
T_SOBE = 0.3


def emerge(body, t):
    return kpose(body, EMERGE, t)


HIT_KEYS = [(0.0, GUARD), (0.24, dict(GUARD, lean=-10, head=-12, twist=GUARD['twist'] + 10, kneeL=GUARD['kneeL'] + 10,
                                       kneeR=GUARD['kneeR'] + 10, armL=GUARD['armL'] - 15, armR=GUARD['armR'] - 12,
                                       elbowL=GUARD['elbowL'] + 10)), (1.0, GUARD)]
DIE_KEYS = [(0.00, GUARD),
            (0.16, dict(GUARD, lean=-16, head=-16, twist=-14, armL=-20, downL=48, elbowL=26, armR=-20, downR=56, elbowR=30,
                        kneeL=12, kneeR=16, hipL=4, hipR=8)),
            (0.42, dict(hipL=44, hipR=50, kneeL=86, kneeR=94, ankleL=24, ankleR=26, lean=24, head=10, twist=-8, armL=16,
                        downL=74, elbowL=34, armR=14, downR=74, elbowR=40, abdL=6, abdR=6)),
            (0.72, dict(pitch=-60, hy=0.22, hipL=20, hipR=26, kneeL=46, kneeR=54, lean=-6, head=8, armL=44, downL=36,
                        elbowL=22, armR=46, downR=34, elbowR=26, abdL=6, abdR=6)),
            (1.00, dict(pitch=-86, hy=0.36, hipL=6, hipR=12, kneeL=16, kneeR=26, lean=0, head=12, headYaw=18, armL=26,
                        downL=16, elbowL=18, armR=28, downR=12, elbowR=22, abdL=8, abdR=10))]


def hit(body, t):
    return kpose(body, HIT_KEYS, t)


def die(body, t):
    fn = lambda u: kpose(body, DIE_KEYS, u, ground='skin')
    f2 = lambda u: drop_item(body, fn, u, 'AdagaL', 0.2, 0.55, Y, Z, spin=30.0, push=0.35)
    return drop_item(body, f2, t, 'AdagaR', 0.17, 0.5, -Y, Z, spin=-25.0, push=0.3)


_s = lambda frames, u: round(u * frames / 30.0, 3)
CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True),
         ('Stab1', stab1, 13, False), ('Stab2', stab2, 13, False), ('Stab3', stab3, 19, False),
         ('Dash', dash, 22, False), ('Poison', poison, 34, False), ('Vanish', vanish, 24, False),
         ('Ambush', ambush, 28, False), ('Emerge', emerge, 22, False), ('Hit', hit, 14, False), ('Die', die, 44, False)]
EVENTS = {'Stab1': {'hit_s': _s(13, 0.46), 'range_m': 2.0}, 'Stab2': {'hit_s': _s(13, 0.46), 'range_m': 2.0},
          'Stab3': {'hit_s': _s(19, 0.48), 'range_m': 2.3},
          'Dash': {'dash_s': [_s(22, DASH_T[0]), _s(22, DASH_T[1])], 'cut_s': _s(22, 0.8), 'max_m': 7.0},
          'Poison': {'coat_s': _s(34, T_VENENO), 'dur_s': 10.0},
          'Vanish': {'sink_s': [_s(24, SOME[0]), _s(24, SOME[1])]},
          'Ambush': {'out_s': _s(28, T_SAI), 'stab_s': _s(28, T_CRAVA)},
          'Emerge': {'up_s': _s(22, T_SOBE)}}
if os.environ.get('NINJA_SO'):
    CLIPS = [c for c in CLIPS if c[0] in os.environ['NINJA_SO'].split(',')]


# ---- ataque básico: estocada rápida do tantō e o corte de revés do kunai (curtos, sem a abertura do combo das adagas)
BW1 = P('b1_wind', dict(STANCE, twist=-18, lean=12), L=G_KUNAI, R=adR((-0.32, 0.02, 1.02), (-0.05, -0.99, 0.12)))
BH1 = P('b1_hit', dict(LUNGE, twist=16, lean=20), L=adL((0.12, -0.28, 1.24), (-0.5, -0.3, -0.81)),
        R=adR((-0.06, -0.66, 1.12), (0.08, -0.99, 0.08)))
BW2 = P('b2_wind', dict(STANCE, twist=14, lean=12), L=adL((-0.08, -0.34, 1.34), (-0.7, -0.2, -0.68)), R=G_TANTO)
BH2 = P('b2_hit', dict(STEP_L, twist=-20, lean=18), L=adL((0.24, -0.5, 1.12), (0.82, -0.36, -0.44)),
        R=adR((-0.26, -0.12, 0.98), (-0.82, -0.22, -0.53)))
BASIC1 = [(0.0, GUARD), (0.18, BW1), (0.38, BH1), (0.54, BH1), (1.0, GUARD)]
BASIC2 = [(0.0, GUARD), (0.2, BW2), (0.4, BH2), (0.56, BH2), (1.0, GUARD)]


def basic1(body, t):
    return kpose(body, BASIC1, t)


def basic2(body, t):
    return kpose(body, BASIC2, t)


CLIPS = CLIPS + [('Basic1', basic1, 12, False), ('Basic2', basic2, 12, False)]
EVENTS = dict(EVENTS, Basic1={'hit_s': _s(12, 0.38)}, Basic2={'hit_s': _s(12, 0.40)})


# ---- animações do Laboratório (web/public/animacoes): parada, corrida, golpes, dano e morte
# O tantō e o kunai seguem as mãos do clipe. Nos golpes a lâmina do tantō é virada para a frente (ao longo do antebraço)
# para o soco do clipe virar estocada. Dash, Poison, Vanish, Ambush e Emerge continuam feitos por código.
from lab_clips import trecho as _trecho
_L = 'lutadores/maos-livres/'
idle_lab = _trecho('comum/todos/parado-2', 0.0, 1.85, 56)
# ciclo=True: a disparada da biblioteca anda para a frente; sem tirar esse deslocamento o quadril escorregava 80 cm por
# volta e pulava de volta. 14 quadros devolvem a velocidade de corrida que o Ninja tinha antes (3,5 m/s).
run_lab = _trecho('comum/todos/disparada', 0.0, 0.567, 14, ciclo=True)


def _estocada(fn):
    """Lâminas (tantō e kunai) apontando para onde o antebraço aponta durante o golpe: o soco do clipe vira estocada."""
    def g(body, t):
        rot, loc = fn(body, t)
        for lado, osso, rest in (('Right', 'AdagaR', -1.0), ('Left', 'AdagaL', 1.0)):
            fk = body.fk(rot, loc)
            _, ph, _ = fk[lado + 'Hand']
            _, pe, _ = fk[lado + 'ForeArm']
            ante = ph - pe
            ante /= max(np.linalg.norm(ante), 1e-6)
            Ra, pa, _ = fk[osso]
            lam = Ra @ np.array([0.0, rest, 0.0])
            eixo = np.cross(lam, ante)
            sn, cs = np.linalg.norm(eixo), float(np.dot(lam, ante))
            if sn < 1e-6:
                continue
            ang = math.atan2(sn, cs)
            eixo /= sn
            Kx = np.array([[0, -eixo[2], eixo[1]], [eixo[2], 0, -eixo[0]], [-eixo[1], eixo[0], 0]])
            Rr = np.eye(3) + math.sin(ang) * Kx + (1 - math.cos(ang)) * Kx @ Kx
            rot, loc = body.set_world(rot, loc, osso, Rr @ Ra, pa)
        return rot, loc
    return g


_G = dict(guarda=idle_lab)
stab1_lab = _estocada(_trecho(_L + 'combo-socos-2', 0.30, 0.85, 13, ancoras=[(0.58, _s(13, 0.46))], emenda=(0.06, 0.1), **_G))
stab2_lab = _estocada(_trecho(_L + 'combo-socos-2', 0.62, 1.05, 13, ancoras=[(0.82, _s(13, 0.46))], emenda=(0.06, 0.1), **_G))
stab3_lab = _estocada(_trecho('guerreiros/duas-espadas/giro-duas-laminas', 1.0, 2.0, 19, ancoras=[(1.55, _s(19, 0.48))],
                              emenda=(0.06, 0.16), **_G))
basic1_lab = _estocada(_trecho(_L + 'combo-socos-2', 0.36, 0.76, 12, ancoras=[(0.58, _s(12, 0.38))], emenda=(0.05, 0.1), **_G))
basic2_lab = _estocada(_trecho(_L + 'combo-socos-2', 0.62, 1.0, 12, ancoras=[(0.82, _s(12, 0.40))], emenda=(0.05, 0.1), **_G))
hit_lab = _trecho('comum/todos/dano', 0.15, 0.8, 14, **_G, emenda=(0.04, 0.12))
_morte = _trecho('comum/todos/morte-para-frente', 0.0, 2.15, 44, solto=True, guarda=idle_lab, emenda=(0.08, 0.0))


def die_lab(body, t):
    f2 = lambda u: drop_item(body, lambda v: _morte(body, v), u, 'AdagaL', 0.25, 0.55, Y, Z, spin=30.0, push=0.35)
    return drop_item(body, f2, t, 'AdagaR', 0.22, 0.5, -Y, Z, spin=-25.0, push=0.3)


_TROCA = {'Idle': (idle_lab, 56), 'Walk': (run_lab, 14), 'Run': (run_lab, 14), 'Stab1': (stab1_lab, 13),
          'Stab2': (stab2_lab, 13), 'Stab3': (stab3_lab, 19), 'Basic1': (basic1_lab, 12), 'Basic2': (basic2_lab, 12),
          'Hit': (hit_lab, 14), 'Die': (die_lab, 44)}
CLIPS = [(n, _TROCA[n][0], _TROCA[n][1], l) if n in _TROCA else (n, f, q, l) for n, f, q, l in CLIPS]
