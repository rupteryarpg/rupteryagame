"""Adapter: the wizard through the generic cast pipeline. Adds a 'Staff' bone (child of RightHand) so the staff can
be dropped on death, and grounds every clip on the skinned mesh."""
import numpy as np
import wizard, wanims
from wanims import IDLE_P, AREA_KEYS
from toolkit import Pose, kpose, drop_item, solve

NAME = 'Mago'
# O Mago do jogo é o modelo feito no Meshy a partir da arte (meshy_prep.py): malha, textura e cajado em
# meshy/Mago_base.glb; esqueleto, pegada e cristal medidos nele (meshy/Mago_ajuste.json). O build() abaixo é o Mago feito
# por código (não é mais usado no herói; o Necromante continua saindo do wizard.py).
MESHY = 'Mago'
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Mago')
S = dict(_AJ['S'])
_ARMA = _AJ['arma']
_GRIP = np.array(_ARMA['grip'])
# a túnica e a capa seguem o quadril (e só em parte as pernas); o chapéu vai inteiro na cabeça
MESHY_PESOS = {'manto': {}}
MESHY_TEXTURA = 1024
# Hero-only art direction. WPAL is also read by the enemy pipeline, so keep it
# immutable and give the playable mage his own violet / navy / antique-gold ramp.
PAL = dict(wizard.WPAL, robe='#6945a1', robe_in='#25263f', cape='#38304f', gold='#d9ad58',
           tunic='#7860a5', trousers='#3c354d', leather='#775236', boot='#614735',
           wood='#93633c', wood_d='#65422d', orb='#aa67ef', beard='#eee9df', hair='#d5d2d4')
FLAT = wizard.FLAT
GLOW = {'orb': ('M_CristalArcano', (0.62, 0.31, 0.92), 0.55)}
# o cajado é um osso extra filho da mão direita (cai na morte); o orbe sai do cristal
EXTRA_BONES = [('Staff', tuple(_GRIP), tuple(_GRIP + np.array([0.0, -0.25, 0.0])), 'RightHand')]
INFO = dict(grip=_GRIP, sockets={'OrbSocket': ('Staff', tuple(_ARMA['orb']))})


def build():
    """Mago feito por código (antes do Meshy)."""
    B, info = wizard.build()
    G = np.asarray(info['grip'], float)
    staff_v = {i for f, p in zip(B.F, B.P) if p in ('staff', 'orb') for i in f}
    for i in staff_v:
        B.W[i] = {'Staff': 1.0}
    EXTRA_BONES[:] = [('Staff', tuple(G), tuple(G + np.array([0.0, -0.25, 0.0])), 'RightHand')]
    info['sockets'] = {'OrbSocket': ('Staff', tuple(info['orb']))}
    return B, info


def BODY():
    return Pose(S)


DIE_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.18, dict(IDLE_P, lean=-12, head=-14, armL=-22, downL=52, elbowL=30, armR=-10, elbowR=96, kneeL=12, kneeR=14)),
    (0.45, dict(hipL=42, hipR=46, kneeL=84, kneeR=90, ankleL=24, ankleR=26, lean=22, head=8, armL=12, downL=74,
                elbowL=30, armR=10, downR=78, elbowR=60, abdL=6, abdR=6)),
    (0.74, dict(pitch=-58, hy=0.22, hipL=18, hipR=24, kneeL=46, kneeR=52, lean=-6, head=6,
                armL=40, downL=40, elbowL=20, armR=36, downR=34, elbowR=34, abdL=6, abdR=6)),
    (1.00, dict(pitch=-86, hy=0.36, hipL=6, hipR=10, kneeL=18, kneeR=24, lean=0, head=10,
                armL=24, downL=18, elbowL=18, armR=26, downR=16, elbowR=20, abdL=8, abdR=8)),
]


def die(body, t):
    return drop_item(body, lambda u: kpose(body, DIE_KEYS, u, ground='skin'), t, 'Staff', 0.2, 0.55,
                     (0, -1, 0), (0, 0, 1), spin=0.0, push=0.3)


CLIPS = [c if c[0] != 'Die' else ('Die', die, 40, False) for c in wanims.CLIPS]
EVENTS = wanims.EVENTS

# ------------------------------------------------------------------ fire buff: raise the staff and the free hand
_B = Pose(S)
_RAISE = {k: v for k, v in AREA_KEYS[1][1].items() if k != 'hz_add'}      # CastArea raise: staff overhead


def _hand_cost(fk, p):
    R, pos, h = fk['LeftHand']
    tip = R @ (np.array([S['hand_end'], 0.0, S['arm_z']]) - h) + pos
    palm = R @ np.array([0.0, 0.0, -1.0])
    return 200 * float(np.sum((tip - np.array([0.36, -0.22, 1.96])) ** 2)) + float(np.sum((palm - np.array([0.0, -0.45, 0.89])) ** 2))


BUFF_UP, _f = solve(_B, dict(_RAISE, armL=60, downL=-10, elbowL=20, twistL=0, wristL=0, devL=0, lean=-9, head=-18, neck=-4,
                              ankleL=-14, ankleR=-14, kneeL=4, kneeR=4),
                    ['armL', 'downL', 'elbowL', 'twistL', 'wristL'], _hand_cost, restarts=6)
BUFF_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.20, dict(IDLE_P, armR=18, downR=80, elbowR=104, devR=12, armL=34, downL=74, elbowL=100, twistL=-40, lean=10, head=6,
                hipL=8, hipR=8, kneeL=16, kneeR=16, ankleL=6, ankleR=6)),
    (0.40, BUFF_UP),
    (0.66, dict(BUFF_UP, lean=BUFF_UP['lean'] - 2, head=BUFF_UP['head'] - 3, armL=BUFF_UP['armL'] + 4)),
    (0.84, dict(IDLE_P, armR=60, downR=86, elbowR=50, devR=40, armL=40, downL=64, elbowL=40, lean=0, head=-4)),
    (1.00, dict(IDLE_P)),
]


def cast_buff(body, t):
    return kpose(body, BUFF_KEYS, t)


CLIPS = CLIPS + [('CastBuff', cast_buff, 36, False)]
EVENTS = dict(EVENTS, CastBuff={'buff_s': round(0.42 * 36 / 30, 3), 'buff_dur_s': 60})

# ------------------------------------------------------------------ ultimate: meteor rain (levitate, channel, slam the staff)
from char_goblin import WEAPON_LONG
STAFF_BOT = None


def _staff_pts():
    """Pegada, pé e cristal do cajado no repouso."""
    if MESHY:
        return _GRIP, np.array(_ARMA['base']), np.array(_ARMA['orb'])
    B0, info0 = wizard.build()
    G0 = np.asarray(info0['grip'], float)
    return G0, G0 + np.array([0.0, 1.12, 0.0]), G0 + np.array([0.0, -0.8, 0.0])


_G0, _BOT, _ORB = _staff_pts()


def _slam_cost(fk, p):
    bot = Pose.point(fk, 'RightHand', _BOT) + np.array([0, 0, _B.plant(dict(wanims.WBASE, **p))])
    orb = Pose.point(fk, 'RightHand', _ORB) + np.array([0, 0, _B.plant(dict(wanims.WBASE, **p))])
    d = (orb - bot) / max(1e-6, np.linalg.norm(orb - bot))
    lim = sum(max(0.0, lo - p[n]) ** 2 + max(0.0, p[n] - hi) ** 2
              for n, (lo, hi) in {'elbowR': (2, 140), 'devR': (-50, 60), 'twistR': (-70, 70), 'wristR': (-50, 50)}.items() if n in p)
    return 30 * float(np.sum((bot - np.array([-0.16, -0.64, 0.05])) ** 2)) + float(np.sum((d - np.array([0.04, 0.3, 0.95])) ** 2)) + 0.002 * lim


SLAM, _fs = solve(_B, dict(IDLE_P, hipL=56, hipR=40, kneeL=86, kneeR=68, ankleL=26, ankleR=20, lean=30, head=-16, neck=-6,
                           armL=-30, downL=30, elbowL=24, abdL=8, abdR=8, armR=70, downR=80, elbowR=40, devR=20, twistR=0, wristR=0),
                  ['armR', 'downR', 'elbowR', 'devR', 'twistR', 'wristR'], _slam_cost, restarts=6)
CHANNEL = dict(BUFF_UP, lean=-14, head=-32, neck=-10, armL=150, downL=34, elbowL=14, twistL=0, ankleL=-38, ankleR=-34, toeL=-20,
               toeR=-20, kneeL=22, kneeR=12, hipL=12, hipR=4, lift=0.34)
ULT_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.14, dict(IDLE_P, hipL=22, hipR=22, kneeL=40, kneeR=40, ankleL=14, ankleR=14, lean=20, head=12, neck=4, armL=30, downL=80,
                elbowL=112, twistL=-30, armR=36, downR=82, elbowR=104, devR=30)),
    (0.36, CHANNEL),
    (0.62, dict(CHANNEL, head=-38, lean=-16, armL=156, lift=0.42)),
    (0.73, dict(CHANNEL, head=-26, lean=-20, armL=160, elbowL=10, lift=0.48)),
    (0.80, dict(SLAM, lift=0.0)),
    (0.88, dict(SLAM, lean=SLAM['lean'] + 3, lift=0.0)),
    (1.00, dict(IDLE_P)),
]


def cast_ultimate(body, t):
    return kpose(body, ULT_KEYS, t, ground='skin')


CLIPS = CLIPS + [('CastUltimate', cast_ultimate, 66, False)]
EVENTS = dict(EVENTS, CastUltimate={'channel_s': [round(0.36 * 2.2, 3), round(0.73 * 2.2, 3)], 'impact_s': round(0.8 * 2.2, 3)})


# ---- ataque básico: estalo curto do cajado para a frente; o orbe sai da ponta no fim do estalo (não é a bola de fogo)
BASIC_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.24, dict(IDLE_P, armR=34, downR=58, elbowR=118, devR=-8, twistR=26, twist=18, lean=-3, head=-3, headYaw=6,
                armL=14, downL=72, elbowL=34, hipR=6, kneeR=8)),
    (0.42, dict(armR=70, downR=96, elbowR=28, devR=66, twistR=-6, twist=-14, lean=8, head=-6,
                armL=26, downL=70, elbowL=24, hipL=14, kneeL=14, ankleL=4, hipR=-6, kneeR=6, abdL=4, abdR=4)),
    (0.62, dict(armR=62, downR=94, elbowR=36, devR=58, twist=-10, lean=6, head=-5,
                armL=22, downL=72, elbowL=22, hipL=10, kneeL=10, hipR=-4, kneeR=6, abdL=4, abdR=4)),
    (1.00, dict(IDLE_P)),
]


def basic(body, t):
    return wanims.keyed(BASIC_KEYS, t, body)


CLIPS = CLIPS + [('Basic', basic, 16, False)]
EVENTS = dict(EVENTS, Basic={'release_s': round(0.42 * 16 / 30, 3)})
