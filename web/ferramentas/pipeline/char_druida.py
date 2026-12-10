"""Druida da prancha Rupterya: guardião idoso de barba prateada, túnica de linho e manto verde com folhas facetadas.
Cajado de galhos com cristal verde; conserva o esqueleto e as animações existentes.
Clipes: Idle, Walk, Run e Hit (os mesmos movimentos de quem segura cajado, como o Mago), Cast (espinho), Raizes (ergue
o cajado e bate no chão), Cura (ergue o cajado e a mão aberta), Ira (põe a mão no chão e levanta com o cajado no alto),
Die (larga o cajado). Osso extra 'Cajado' (filho da RightHand)."""
import math
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, build_hand, build_arm, hair_shell, hairline, rrect, leaf, flower
from wizard import strand, gomo, tube_along, icosphere
from toolkit import grip_hand, grip_point, build_head, brow_tufts, shell, Pose, interp, kpose, drop_item
import wanims
from wanims import WBASE, IDLE_P, AREA_KEYS, CAST_KEYS
from feminino import S_F, HSC_F, tronco, cabeca, calota, bracos, pernas, peso_cabelo, saia_pesos
from herois_pose import Poser

NAME = 'Druida'
PAL = {
    'skin': '#c29a73', 'skin_line': '#946f50', 'lips': '#a9584e', 'mouth': '#624538', 'brow': '#c3c4c4',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'hair': '#d0d3d2', 'hair_d': '#919da1', 'hair_l': '#edf0e6',
    'robe': '#687938', 'robe_d': '#3d4c25', 'robe_l': '#8b9b46',
    'leaf': '#96ad46', 'leaf_d': '#607d2d',
    'fur': '#e4d4af', 'fur_d': '#bca67c',
    'leather': '#7a5232', 'leather_d': '#523520', 'sole': '#3a2a1c',
    'antler': '#8c6b49', 'antler_l': '#b59472',
    'wood': '#6e4a2c', 'wood_d': '#4b311c',
    'flower': '#f4cb4d', 'flower_p': '#ea7ca2', 'gem': '#8dffb0',
}
FLAT = {'eye_white', 'eye_dark', 'gem'}
GLOW = {'gem': ('M_Natureza', (0.55, 1.0, 0.7))}
# O Druida do jogo é o modelo feito no Meshy 7.5 a partir da arte (meshy_prep.py): malha, textura e cajado em
# meshy/Druida_base.glb; esqueleto, pegada e cristal medidos nele (meshy/Druida_ajuste.json). O build() abaixo é o
# boneco feito por código (não é mais usado).
MESHY = 'Druida'
MESHY_TEXTURA = 1024
MESHY_PESOS = {'manto': {}}
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Druida')
S = dict(_AJ['S'])
HK = 1.0
G = np.array(_AJ['armas']['Cajado']['grip'])
EXTRA_BONES = [('Cajado', tuple(G), tuple(G + np.array([0, -.25, 0])), 'RightHand')]
INFO = dict(grip=G, sockets={'GemSocket': ('Cajado', tuple(_AJ['armas']['Cajado']['orb']))})


HEAD_D = [
    (0.000, .058, .052, .058, .010, 0, 2.5), (.050, .076, .088, .069, 0, -.020, 2.8),
    (.085, .087, .099, .089, 0, -.006, 2.8), (.125, .092, .100, .101, 0, 0, 2.8),
    (.160, .093, .099, .106, 0, 0, 2.8), (.192, .091, .101, .106, 0, 0, 2.7),
    (.222, .085, .089, .100, .003, 0, 2.5), (.245, .071, .074, .088, .005, 0, 2.3),
    (.262, .046, .043, .058, .007, 0, 2.2)]


def leaf_plate(B, part, base, tip, width, out, col, weights):
    """A thick, ridged leaf with broad polygon faces, readable from above."""
    base, tip, out = np.asarray(base), np.asarray(tip), norm(out)
    d = tip - base
    side = norm(np.cross(d, out)) * width
    mid = base + d * .46
    ridge = mid + out * .028
    pts = [base, mid + side, tip, mid - side, ridge]
    B.hull(part, pts + [p - out * .009 for p in pts[:4]], col, weights)


def build():
    B, rig = Builder(), Rig(S)
    # Broad, straight male silhouette on the existing skeleton: no changes to sockets or animation offsets.
    T = [(.80,.075,.060,.068,0,0,2.7), (.87,.164,.098,.108,0,0,2.8),
         (.96,.168,.100,.108,0,0,2.8), (1.05,.158,.096,.100,0,0,2.8),
         (1.16,.175,.106,.101,0,0,2.8), (1.25,.190,.115,.105,0,0,2.8),
         (1.34,.196,.112,.108,0,0,2.8), (1.40,.150,.078,.085,0,-.006,2.7),
         (1.445,.063,.055,.059,0,-.006,2.4)]
    tsec = Section((0,0,0), Z, X, -Y, T)
    B.loft('torso', tsec, [p[0] for p in T], TORSO_ANG, 'fur', rig.torso, cap0='fur', cap1='skin')
    nsec = Section((0,0,0), Z, X, -Y,
                  [(S['neck_z']-.035,.060,.056,.059,0,-.006,2.5),
                   (S['head_z']+.025,.054,.052,.055,0,-.006,2.5)])
    B.loft('neck', nsec, [S['neck_z']-.035,S['head_z']+.025], LIMB_ANG, 'skin', rig.torso)
    # Cream under-robe with large angular folds; ankles and boots remain free.
    ks = [(.15,.205,.170,.182,0,0,2.8),(.30,.202,.163,.176,0,0,2.8),
          (.52,.193,.145,.158,0,0,2.8),(.74,.185,.127,.142,0,0,2.8),
          (.91,.177,.109,.125,0,0,2.8),(1.01,.161,.099,.108,0,0,2.8)]
    ksec = Section((0,0,0), Z, X, -Y, ks)
    wsk = saia_pesos(rig, S, .10)
    B.loft('linen_robe', ksec, [p[0] for p in ks], TORSO_ANG,
           lambda i,j:'fur_d' if j % 4 == 1 else 'fur', wsk, cap0='fur_d')
    # Long open green cloak: a distinct silhouette, opening wide over the cream front.
    cks = [(.12,.255,.193,.230,0,0,2.7),(.30,.239,.184,.218,0,0,2.7),
           (.55,.222,.166,.200,0,0,2.7),(.82,.204,.145,.176,0,0,2.7),
           (1.05,.185,.122,.150,0,0,2.7),(1.26,.214,.139,.153,0,0,2.7),
           (1.37,.215,.125,.145,0,0,2.7),(1.44,.072,.063,.072,0,0,2.5)]
    csec = Section((0,0,0), Z, X, -Y, cks)
    shell(B, 'leaf_cloak', csec, [p[0] for p in cks], [.016]*len(cks),
          [58,55,50,46,41,27,18,12], 'robe', wsk, edge='robe_l', hem='robe_d', jag=.025)
    # Wide leather belt and a hanging set of carved bone charms.
    B.loft('belt', tsec, [.965,1.035], TORSO_ANG, 'leather_d', rig.torso, ts=.028)
    hb = B.cast_radial(['belt'],1.0,0)
    if hb is not None:
        B.decal('belt',['belt'],hb,rrect(.060,.052,.18),'antler_l',offset=.002,thick=.008)
        B.decal('belt',['belt'],hb,rrect(.035,.028,.12),'leather_d',offset=.011)
    for k in range(3):
        top=np.array([-.10+.052*k,-.154,.965])
        bot=top+np.array([.009,-.012,-(.15+.025*(k%2))])
        tube_along(B,'charms',[top,bot],[.009,.009],[.009,.009],'wood_d',rig.torso,X,n=4)
        strand(B,'charms',[bot,bot+np.array([0,-.008,-.045]),bot+np.array([0,0,-.09])],
               [.023,.027,0],[.018,.020,0],'fur',wsk,-Y)
    # Overlapping leaf mantle, with sculpted central ridges and a broad shoulder outline.
    for row,(z,n,length,width) in enumerate(((1.37,10,.19,.065),(1.31,12,.20,.063))):
        for k in range(n):
            phi=360*k/n+(18 if row else 0)
            a=math.radians(phi); radial=np.array([math.sin(a),-math.cos(a),0.0])
            base=tsec.ring(z,[phi],.020)[0][0]+Z*.03
            tip=base+radial*(.10 if abs(math.sin(a))>.6 else .07)-Z*length
            leaf_plate(B,'leaf_mantle',base,tip,width,radial+Z*.4,
                       'leaf' if (k+row)%3 else 'leaf_d',rig.torso)
    # Sleeves and broad leather cuffs. Hands retain their original geometry/locations.
    Ak=[(.09,.062,.059,.059,0,0,2.6),(.15,.065,.063,.063,0,0,2.6),
        (.23,.060,.060,.060,0,0,2.6),(.31,.052,.054,.052,0,0,2.6),
        (.41,.044,.047,.046,0,0,2.6),(.48,.047,.049,.047,0,0,2.6),
        (.56,.037,.040,.038,0,0,2.6),(.635,.029,.033,.031,0,0,2.6)]
    for side in (1,-1):
        build_arm(B,S,rig,side,Ak,[.09,.15,.23,.31,.40,.45,.50,.53,.58,.635],
                  [.009,.009,.010,.012,.018,.026,.025,.008,.008,.004],
                  ['fur','fur','fur','fur','fur_d','fur','fur_d','leather','leather'],'skin')
    build_hand(B,S,rig,1,'skin',k=HK)
    grip_hand(B,rig,S,-1,'skin',k=HK)
    gem=build_staff(B)
    pernas(B,S,rig,[.96,.86,.73,.60,.485,.38,.25,.14,.09],.004,
           ['fur_d']*6+['leather','leather'],'leather','sole',cano=.20)
    # Weathered male face with a swept silver crown and a sculpted forked beard.
    sc=1.08
    hsec,base,hp=build_head(B,rig,S,HEAD_D,sc,dict(skin='skin',eye_k=.96,eye_h=.72,lid='skin_line',
        nose=[(0,-.099,.185),(.015,-.100,.162),(-.015,-.100,.162),(0,-.146,.113),
              (.029,-.097,.106),(-.029,-.097,.106),(0,-.116,.096),(0,-.080,.13)]))
    hw=rig.bone('Head')
    brow_tufts(B,rig,hp,sc,'hair',z=.184,angle=.20,k=1.18)
    hair_shell(B,hsec,[v[0]*sc for v in HEAD_D[1:]],
               hairline(.222*sc,.12*sc,.058*sc,-.012,.022),'hair_d',hw,top_extra=.014)
    for k,(x,z) in enumerate(((-.07,.23),(-.035,.25),(0,.26),(.035,.245),(.07,.225))):
        strand(B,'silver_hair',[hp(x,-.025,z),hp(x-.022,-.070,z+.028),hp(x-.040,-.106,z-.038)],
               [.07,.075,0],[.035,.038,0],'hair' if k%2 else 'hair_l',hw,-Y)
    for side in (1,-1):
        for k in range(3):
            r0=hp(side*(.075+.007*k),.015+.035*k,.19-.025*k)
            strand(B,'silver_hair',[r0,r0+np.array([side*.035,.025,-.015]),r0+np.array([side*.045,.045,-.10])],
                   [.065,.062,0],[.032,.029,0],'hair' if k%2 else 'hair_d',hw,np.array([side,0,.3]))
    beard=[hp(x,y,z) for x,y,z in [(-.083,-.045,.122),(.083,-.045,.122),(-.069,-.109,.089),
        (.069,-.109,.089),(0,-.14,.081),(-.046,-.137,-.005),(.046,-.137,-.005),(0,-.150,-.10),
        (0,-.072,.072),(-.062,-.050,.045),(.062,-.050,.045)]]
    B.hull('silver_beard',beard,'hair_d',hw)
    for x,l,w in ((-.045,.16,.056),(0,.22,.066),(.045,.17,.055)):
        strand(B,'silver_beard',[hp(x,-.117,.075),hp(x*.9,-.155,.005),hp(x*.55,-.150,.075-l)],
               [w,w*.75,0],[.028,.032,0],'hair' if x else 'hair_l',hw,-Y)
    for side in (1,-1):
        strand(B,'moustache',[hp(side*.006,-.145,.113),hp(side*.038,-.147,.099),hp(side*.068,-.125,.067)],
               [.023,.027,0],[.018,.019,0],'hair_l',hw,-Y)
    EXTRA_BONES[:]=[('Cajado',tuple(G),tuple(G+np.array([0,-.25,0])),'RightHand')]
    return B,dict(grip=G,sockets={'GemSocket':('Cajado',tuple(gem))})


def build_antlers(B, hp, hw, sc):
    for side in (1, -1):
        beam = [hp(side * 0.05, 0.02, 0.245), hp(side * 0.085, 0.04, 0.31), hp(side * 0.125, 0.07, 0.37), hp(side * 0.15, 0.115, 0.43),
                hp(side * 0.14, 0.16, 0.49)]
        strand(B, 'antler', beam, [0.034, 0.03, 0.026, 0.02, 0], [0.03, 0.026, 0.022, 0.016, 0], 'antler', hw, np.array([0, -1.0, 0]))
        for pts, ws in (([hp(side * 0.088, 0.04, 0.318), hp(side * 0.095, 0.0, 0.38), hp(side * 0.085, -0.03, 0.43)], [0.022, 0.016, 0]),
                        ([hp(side * 0.126, 0.07, 0.372), hp(side * 0.185, 0.07, 0.41), hp(side * 0.22, 0.09, 0.445)], [0.02, 0.014, 0]),
                        ([hp(side * 0.148, 0.112, 0.43), hp(side * 0.19, 0.13, 0.48), hp(side * 0.2, 0.15, 0.52)], [0.016, 0.012, 0])):
            strand(B, 'antler', pts, ws, [w * 0.85 for w in ws], 'antler_l', hw, np.array([0, -1.0, 0]))
        # folhas e flores na base de cada chifre
        for k, (dx, dy, dz, rot) in enumerate(((0.0, -0.04, 0.255, 20), (0.03, 0.0, 0.27, 70), (0.0, 0.05, 0.255, 140), (-0.02, -0.02, 0.27, -30))):
            c = hp(side * (0.06 + dx), dy, dz)
            out = norm(np.array([side * 0.6, dy * 6, 0.8]))
            t1 = norm(np.cross(out, Z if abs(out[2]) < 0.95 else Y))
            t2 = np.cross(out, t1)
            L = 0.07
            a = math.radians(rot)
            d = t1 * math.cos(a) + t2 * math.sin(a)
            n = np.cross(d, out)
            pts = [c, c + d * L * 0.4 + n * 0.02, c + d * L * 0.4 - n * 0.02, c + d * L]
            B.hull('leaves', [p + out * 0.003 for p in pts] + [p - out * 0.003 for p in pts], 'leaf' if k % 2 else 'leaf_d', hw)
        for k, (dx, dy) in enumerate(((0.01, -0.06), (0.045, -0.035))):
            c = hp(side * (0.06 + dx), dy, 0.262)
            gomo(B, 'flower', c, (0.014, 0.014, 0.01), 'flower' if (k + (side > 0)) % 2 else 'flower_p', hw, seed=120 + k, jitter=0.05)


def build_staff(B):
    """Cajado de galho torto ao longo de Y pelo punho direito (topo para -Y): três galhos se enroscam no cristal."""
    w = lambda p: {'Cajado': 1.0}
    ys = [1.1, 0.85, 0.58, 0.3, 0.08, -0.15, -0.36, -0.55, -0.64]
    rr = [0.016, 0.018, 0.02, 0.021, 0.021, 0.022, 0.023, 0.025, 0.028]
    wob = [(0.0, 0.0), (0.008, -0.004), (-0.006, 0.006), (0.007, 0.003), (0.0, 0.0), (-0.006, -0.004), (0.008, 0.005), (-0.004, 0.006), (0.0, 0.0)]
    pts = [G + np.array([wx, y, wz]) for y, (wx, wz) in zip(ys, wob)]
    tube_along(B, 'staff', pts, [2 * r for r in rr], [2 * r for r in rr], 'wood', w, X, n=6, p=2.0)
    tube_along(B, 'staff', [G + np.array([0, -0.08, 0]), G + np.array([0, 0.1, 0])], [0.05, 0.05], [0.05, 0.05], 'leather', w, X, n=6, p=2.0)
    for y0 in (0.42, 0.72):
        gomo(B, 'staff', G + np.array([0.01, y0, 0.0]), (0.03, 0.026, 0.03), 'wood_d', w, seed=int(y0 * 100), jitter=0.12)
    topo = G + np.array([0, -0.64, 0])
    gem_c = G + np.array([0, -0.8, 0])
    for k, th in enumerate((30, 150, 270)):
        a = math.radians(th)
        rd = np.array([math.cos(a), 0.0, math.sin(a)])
        rt = np.array([math.cos(a + 1.2), 0.0, math.sin(a + 1.2)])
        p0 = topo + rd * 0.014
        p1 = topo + rd * 0.06 + np.array([0, -0.06, 0])
        p2 = gem_c + rt * 0.062 + np.array([0, -0.01, 0])
        p3 = gem_c + rt * 0.026 + np.array([0, -0.1, 0])
        strand(B, 'staff', [p0, p1, p2, p3], [0.038, 0.032, 0.025, 0], [0.030, 0.026, 0.020, 0], 'wood', w, rd)
    cristal = [gem_c + np.array([0, -0.085, 0]), gem_c + np.array([0, 0.06, 0])]
    for k in range(6):
        a = math.radians(k * 60)
        cristal.append(gem_c + np.array([0.038 * math.cos(a), -0.01, 0.038 * math.sin(a)]))
    B.hull('gem', cristal, 'gem', w)
    for k, (yy, th) in enumerate(((-0.6, 40), (-0.66, 200), (-0.3, 300), (0.5, 120))):
        a = math.radians(th)
        rd = np.array([math.cos(a), 0.0, math.sin(a)])
        c = G + np.array([0, yy, 0]) + rd * 0.022
        d = norm(rd + np.array([0, -0.6, 0]))
        n = norm(np.cross(d, rd))
        pts = [c, c + d * 0.03 + n * 0.018, c + d * 0.03 - n * 0.018, c + d * 0.07]
        B.hull('staff', [p + rd * 0.003 for p in pts] + [p - rd * 0.003 for p in pts], 'leaf' if k % 2 else 'leaf_d', w)
    return gem_c


# ================================================================== animação (base de quem segura cajado: wanims)
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


P = Poser(S, 'druida')
PALMA = np.array([S['wrist_x'] + 0.06, 0.0, S['arm_z'] - 0.02])
_RAISE = {k: v for k, v in AREA_KEYS[1][1].items() if k != 'hz_add'}       # cajado lá em cima (início das raízes)


def palma(p, n=None, dedos=None):
    c = [('p', 'LeftHand', PALMA, p, 100.0)]
    if n is not None:
        c.append(('d', 'LeftHand', -Z, n, 1.0))
    if dedos is not None:
        c.append(('d', 'LeftHand', X, dedos, 0.5))
    return c


# cura: junta as mãos no peito e abre para o alto, olhando para cima
JUNTA = P('cura_junta', dict(IDLE_P, armR=30, downR=80, elbowR=110, devR=20, lean=8, head=10, hipL=8, hipR=8, kneeL=14, kneeR=14,
                             armL=60, downL=80, elbowL=100),
          L=palma((0.05, -0.22, 1.25), (0.0, 1.0, 0.0), (-0.5, 0.0, 0.86)))
ABRE = P('cura_abre', dict(_RAISE, lean=-8, head=-18, neck=-6, ankleL=-10, ankleR=-10, armL=120, downL=40, elbowL=20),
         L=palma((0.38, -0.3, 1.62), (0.0, 0.0, 1.0), (0.7, -0.7, 0.0)))
CURA = [(0.0, IDLE_P), (0.24, JUNTA), (0.46, ABRE), (0.74, dict(ABRE, head=-20, lean=-9)), (1.0, IDLE_P)]
T_CURA = 0.48


def cura(body, t):
    return kpose(body, CURA, t)


# ira da floresta: agacha e põe a mão no chão, levanta com o cajado no alto e os espinhos rompem em volta
AGACHA = dict(hipL=72, hipR=60, kneeL=120, kneeR=118, ankleL=36, ankleR=34, abdL=12, abdR=12, lean=36, head=-22, neck=-6,
              armR=40, downR=80, elbowR=70, devR=30)
CHAO = P('ira_chao', dict(AGACHA, armL=70, downL=70, elbowL=20), L=palma((0.22, -0.42, 0.44), (0.0, 0.0, -1.0), (0.2, -1.0, 0.0)),
         R=[('p', 'RightHand', G, (-0.3, -0.18, 0.74), 100.0), ('d', 'RightHand', Y, (-0.25, 0.85, -0.45), 1.0)])
ERGUE = P('ira_ergue', dict(_RAISE, lean=-12, head=-22, neck=-8, ankleL=-16, ankleR=-16, armL=150, downL=30, elbowL=10),
          L=palma((0.38, -0.15, 1.86), (0.0, -0.9, 0.44), (0.3, 0.4, 0.86)))
IRA = [(0.0, IDLE_P), (0.2, dict(CHAO, lean=26)), (0.34, CHAO), (0.46, CHAO), (0.6, ERGUE), (0.82, dict(ERGUE, head=-26)), (1.0, IDLE_P)]
T_IRA = 0.6


def ira(body, t):
    return kpose(body, IRA, t, ground='skin')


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
    return drop_item(body, lambda u: kpose(body, DIE_KEYS, u, ground='skin'), t, 'Cajado', 0.2, 0.55,
                     (0, -1, 0), (0, 0, 1), spin=0.0, push=0.3)


CLIPS = [('Idle', wanims.idle, 72, True), ('Walk', wanims.walk, 28, True), ('Run', wanims.run, 16, True),
         ('Cast', wanims.cast, 24, False), ('Raizes', wanims.cast_area, 30, False), ('Cura', cura, 36, False),
         ('Ira', ira, 54, False), ('Hit', wanims.hit, 14, False), ('Die', die, 40, False)]
_s = lambda frames, u: round(u * frames / 30.0, 3)
EVENTS = {'Cast': {'release_s': wanims.EVENTS['Cast']['release_s']}, 'Raizes': {'impact_s': wanims.EVENTS['CastArea']['impact_s']},
          'Cura': {'heal_s': _s(36, T_CURA)}, 'Ira': {'touch_s': _s(54, 0.34), 'burst_s': _s(54, T_IRA)}}


# ---- ataque básico: arremessa um espinho com a mão livre (a esquerda); o cajado fica na direita
BASIC_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.26, dict(IDLE_P, twist=-16, lean=-4, head=-6, headYaw=-6, armL=150, downL=78, elbowL=112, twistL=10, hipL=6, kneeL=8)),
    (0.42, dict(IDLE_P, twist=14, lean=9, head=-6, armL=82, downL=84, elbowL=8, twistL=-6,
                hipR=14, kneeR=14, ankleR=4, hipL=-4, kneeL=6, abdL=4, abdR=4)),
    (0.62, dict(IDLE_P, twist=10, lean=6, head=-5, armL=62, downL=84, elbowL=18, hipR=10, kneeR=10, abdL=4, abdR=4)),
    (1.00, dict(IDLE_P)),
]


def basic(body, t):
    return wanims.keyed(BASIC_KEYS, t, body)


CLIPS = CLIPS + [('Basic', basic, 16, False)]
EVENTS = dict(EVENTS, Basic={'release_s': _s(16, 0.42)})
