"""Cowboy hero (Synty-style, top-down): six-shooter, reload twirl, forward-flip dodge (toward the aim)."""
import math
import numpy as np
from mathutils import Quaternion, Vector
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import (Rig, LIMB_ANG, TORSO_ANG, HEAD_ANG, shoe_key, build_shoe, build_leg, build_arm, build_hand, bar,
                        rrect, star, surface_box)
from wizard import strand, gomo, tube_along, icosphere
from toolkit import build_head, brow_tufts, grip_hand, grip_point, shell, Pose, interp, kpose, solve, drop_item
from wanims import WBASE, keyed
from anims import QX, QY, QZ, WALK, RUN, sstep

NAME = 'Cowboy'
PAL = {
    'skin': '#bd8c64', 'skin_line': '#986342', 'stubble': '#644733', 'hair': '#352b23', 'eye_white': '#f2eee6',
    'eye_dark': '#1d1612', 'hat': '#725039', 'hat_band': '#35291f', 'shirt': '#dfcfae', 'shirt_d': '#b2a183',
    'vest': '#78543c', 'vest_d': '#513826', 'jeans': '#423d40', 'jeans_d': '#2c2a30', 'belt': '#3f3024',
    'silver': '#c8c9ca', 'brass': '#bc955d', 'boot': '#76543b', 'sole': '#29231f', 'bandana': '#316b6a',
    'dot': '#65908a', 'metal': '#45494e', 'gun_wood': '#805035', 'leather': '#644832',
    'coat': '#805940', 'coat_d': '#533b2e', 'coat_edge': '#a07858', 'bandana_d': '#214949',
}
FLAT = {'eye_white', 'eye_dark'}
GLOW = {}
# O Cowboy do jogo é o modelo feito no Meshy 7.5 a partir da arte (meshy_prep.py): malha, textura e armas em
# meshy/Cowboy_base.glb; esqueleto e pegadas medidos nele (meshy/Cowboy_ajuste.json). O build() mais abaixo é o boneco feito
# por código (não é mais usado).
MESHY = 'Cowboy'
MESHY_TEXTURA = 1024
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Cowboy')
MESHY_PESOS = {'manto': {}}
S_CODIGO = dict(hip_z=0.93, leg_x=0.094, knee_z=0.505, ankle_x=0.10, ankle_z=0.098, ball_y=-0.10, toe_y=-0.18,
         spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.465, head_z=1.548, head_top=1.86,
         arm_x=0.172, arm_z=1.425, elbow_x=0.445, wrist_x=0.685, hand_end=0.815)
HEAD_C = [(0.000, 0.046, 0.046, 0.050, 0.010, 0.000, 2.0), (0.050, 0.066, 0.084, 0.060, 0.000, -0.025, 2.4),
          (0.085, 0.080, 0.098, 0.085, 0.000, -0.010, 2.6), (0.125, 0.087, 0.101, 0.098, 0.000, 0.000, 2.8),
          (0.160, 0.090, 0.099, 0.104, 0.000, 0.000, 2.8), (0.192, 0.089, 0.101, 0.106, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6), (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]
S = dict(_AJ['S'])
HSC = 1.1
EXTRA_BONES = []   # definido mais abaixo (depois da pegada)


def _coat_panel(B,part,pts,col,w,thickness=.016):
    front=np.asarray(pts,float)
    B.hull(part,np.vstack((front,front+np.array([0,thickness,0]))),col,w)


def build_duster(B,rig):
    """Open leather coat with two separate tails and a folded storm yoke.

    Above the belt it uses the existing torso weights. Each tail blends toward
    its own leg, leaving a centre slit so the running/dodge clips stay usable.
    """
    keys=[(.31,.273,.162,.191,0,.007,2.5),(.36,.265,.157,.186,0,.005,2.5),
          (.56,.238,.143,.166,0,0,2.6),(.80,.209,.130,.147,0,0,2.6),
          (.99,.184,.114,.128,0,0,2.6),(1.10,.174,.113,.118,0,0,2.6),
          (1.25,.187,.121,.120,0,0,2.6),(1.39,.208,.119,.124,0,-.003,2.6),
          (1.46,.183,.095,.103,0,-.009,2.6),(1.50,.080,.068,.075,0,-.008,2.2)]
    sec=Section((0,0,0),Z,X,-Y,keys)
    zs=[k[0] for k in keys]
    opens=[49,48,42,35,27,23,21,27,31,38]
    backs=[167,169,173,176,180,180,180,180,180,180]
    def coat_w(p):
        if p[2]>=1.04: return rig.torso(p)
        k=.20+.32*smoothstep(1.03,.30,p[2])
        leg=rig.leg(1 if p[0]>=0 else -1)(p)
        return mixw(({'Hips':1.0},1-k),(leg,k))
    for side in (1,-1):
        kw=[]
        for o,b in zip(opens,backs):
            a=[o,o+7,70,98,124,148,b]
            if side<0: a=[360-q for q in reversed(a)]
            kw.append({'angles':a})
        B.loft('duster',sec,zs,None,
               lambda i,j:'coat_edge' if i==0 else 'coat_d' if j in (0,5) else 'coat',
               coat_w,closed=False,ring_kw=kw,ts=.016)
        # A distinct dark lining is visible at the front opening and split hem.
        B.loft('duster_lining',sec,zs,None,'coat_d',coat_w,closed=False,ring_kw=kw,ts=.002)
        for edge in (0,-1):
            outer=[sec.ring(z,k['angles'],.016)[0][edge] for z,k in zip(zs,kw)]
            inner=[sec.ring(z,k['angles'],.002)[0][edge] for z,k in zip(zs,kw)]
            for i in range(len(zs)-1):
                seam_n=norm(np.cross(outer[i+1]-outer[i],inner[i]-outer[i]))
                B.hull('duster_edge',[outer[i],outer[i+1],inner[i],inner[i+1],
                                      (outer[i]+outer[i+1])/2+seam_n*.002],
                       'coat_edge' if edge==(0 if side>0 else -1) else 'coat_d',coat_w)
        # Two chunky lapel pieces form an actual notch instead of a flat print.
        _coat_panel(B,'lapel',[(side*.064,-.116,1.493),(side*.155,-.131,1.475),
                              (side*.193,-.142,1.399),(side*.117,-.162,1.348)],'coat_edge',rig.torso,.025)
        _coat_panel(B,'lapel',[(side*.115,-.160,1.369),(side*.169,-.164,1.315),
                              (side*.086,-.151,1.139),(side*.060,-.136,1.361)],'coat',rig.torso,.024)
        # Short broad storm flap at the shoulders, with a stepped lower edge.
        pts=[(side*.105,-.082,1.505),(side*.225,-.076,1.505),(side*.311,-.054,1.438),
             (side*.278,-.107,1.369),(side*.169,-.145,1.398)]
        _coat_panel(B,'shoulder_yoke',pts,'coat_edge',rig.torso,.034)
        _coat_panel(B,'shoulder_yoke',[(side*.116,-.100,1.513),(side*.225,-.093,1.517),
                                      (side*.299,-.073,1.457),(side*.272,-.126,1.398),
                                      (side*.180,-.162,1.418)],'coat',rig.torso,.020)
        # Welt pockets sit on the outside of the coat and remain legible.
        h=B.cast_radial(['duster'],.923,side*58)
        if h is not None:
            B.decal('coat_pocket',['duster'],h,rrect(.070,.018,.1),'coat_d',offset=.003,thick=.006)
    # Raised back collar and the V-shaped storm yoke across the shoulder blades.
    collar=Section((0,0,0),Z,X,-Y,[(1.44,.164,.094,.108,0,0,2.6),(1.535,.077,.066,.075,0,0,2.3)])
    B.loft('coat_collar',collar,[1.44,1.50,1.535],[68,100,140,180,220,260,292],
           'coat_d',rig.torso,closed=False,ts=.014)
    _coat_panel(B,'storm_yoke',[(-.201,.139,1.433),(.201,.139,1.433),(.176,.151,1.290),
                              (0,.168,1.236),(-.176,.151,1.290)],'coat_edge',rig.torso,.022)


def build():
    B, rig = Builder(), Rig(S)
    # ---- torso: shirt + jeans
    T = [(0.835, 0.072, 0.058, 0.062, 0, 0, 2.4), (0.880, 0.152, 0.087, 0.094, 0, 0, 2.6), (0.950, 0.170, 0.097, 0.110, 0, 0, 2.6),
         (1.030, 0.162, 0.094, 0.098, 0, 0, 2.6), (1.110, 0.154, 0.094, 0.090, 0, 0, 2.6), (1.210, 0.166, 0.104, 0.094, 0, 0, 2.6),
         (1.310, 0.184, 0.114, 0.102, 0, 0, 2.6), (1.390, 0.194, 0.108, 0.104, 0, -0.004, 2.6), (1.455, 0.168, 0.082, 0.087, 0, -0.010, 2.6),
         (1.490, 0.074, 0.060, 0.062, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'jeans' if i <= 2 else 'shirt', rig.torso,
           cap0='jeans', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.058, 0.055, 0.059, 0, -0.008, 2.2),
                                         (S['head_z'] + 0.02, 0.054, 0.051, 0.054, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)], 'skin', rig.torso)
    # ---- vest: open front, pointed fronts, darker edge band, pockets, buttons
    zs = [1.0, 1.06, 1.13, 1.21, 1.31, 1.39, 1.455, 1.495]
    shell(B, 'vest', tsec, zs, [0.016, 0.015, 0.016, 0.016, 0.014, 0.013, 0.013, 0.012], [14, 14, 15, 16, 18, 22, 28, 34],
          'vest', rig.torso, edge='vest_d', hem='vest_d', tilt0=-0.04)
    for side in (1, -1):
        h = B.cast_radial(['vest'], 1.16, side * 42)
        B.decal('vest', ['vest'], h, rrect(0.07, 0.012, 0.2), 'vest_d', offset=0.001, thick=0.003)
        h = B.cast_radial(['vest'], 1.33, side * 40)
        B.decal('vest', ['vest'], h, rrect(0.06, 0.05, 0.3), 'vest_d', offset=0.001, thick=0.003)
    for z in (1.09, 1.18, 1.27):
        h = B.cast_radial(['vest'], z, 34)
        B.decal('vest', ['vest'], h, rrect(0.012, 0.012), 'silver', offset=0.001, thick=0.003)
    # shirt collar points over the vest
    for side in (1, -1):
        h = B.cast_radial(['vest'], 1.44, side * 32)
        if h is not None:
            B.decal('collar', ['vest'], h, [(side * a, b) for a, b in [(-0.026, 0.026), (0.012, 0.02), (0.026, -0.04), (-0.012, -0.012)]],
                    'shirt', offset=0.002, thick=0.004)
    # Full open duster: split coat tails, thick lapels and angular shoulder yoke.
    # This is sculpted clothing over the original rig, not a palette-only swap.
    build_duster(B, rig)
    # ---- bandana: neck band + front triangle with dots + knot
    bsec = Section((0, 0, 0), Z, X, -Y, [(1.47, 0.068, 0.068, 0.07, 0, -0.008, 2.2), (1.53, 0.062, 0.062, 0.064, 0, -0.008, 2.2)])
    B.loft('bandana', bsec, [1.47, 1.53], [22.5 + 45 * i for i in range(8)], 'bandana', rig.torso)
    h = B.cast(['bandana', 'torso', 'vest'], np.array([0, -0.6, 1.47]), Y)
    if h is not None:
        H, N, W0 = h
        pts = [H + np.array([-.093,-.025,.034]), H + np.array([.093,-.025,.034]), H + np.array([.012,-.050,-.142]),
               H + np.array([-.093,-.005,.034]), H + np.array([.093,-.005,.034]), H + np.array([.012,-.029,-.142])]
        B.hull('bandana', pts, 'bandana', rig.torso)
        # A broad fold runs across the scarf; no polka-dot print at game scale.
        B.hull('bandana_fold',[H+np.array(p) for p in [(-.085,-.034,.030),(.081,-.034,.028),
                    (.008,-.056,-.073),(-.051,-.043,-.017),(-.085,-.023,.030),(.081,-.023,.028)]],
               'bandana_d',rig.torso)
    gomo(B, 'bandana', np.array([0, 0.075, 1.5]), (0.028, 0.02, 0.022), 'bandana', rig.torso, seed=2)
    # ---- belt with buckle, bullet loops, holster + leg strap
    B.loft('belt', tsec, [0.99, 1.04], TORSO_ANG, 'belt', rig.torso, ts=0.012)
    h = B.cast_radial(['belt'], 1.015, 0)
    B.decal('belt', ['belt'], h, rrect(.075,.060,.12),
            'silver', offset=0.001, thick=0.006)
    B.decal('belt', ['belt'], h, rrect(.048,.036,.10), 'belt', offset=.008, thick=.002)
    for phi in list(range(40, 80, 9)) + list(range(115, 245, 11)):
        h = B.cast_radial(['belt'], 1.015, phi)
        if h is not None:
            B.decal('belt', ['belt'], h, rrect(0.009, 0.034, 0.3), 'brass', offset=0.001, thick=0.004)
    hwt = lambda p: mixw((rig.leg(-1)(p), 0.65), ({'Hips': 1.0}, 0.35))
    hh = B.cast_radial(['belt'], 1.0, -96)
    if hh is not None:
        H, N, _ = hh
        Nh = norm(np.array([N[0], N[1], 0]))
        t1 = norm(np.cross(Z, Nh))
        c = H + Nh * 0.03
        pts = [c + t1 * a + Z * b + Nh * cdep for a, b, cdep in
               [(-0.04, 0.0, -0.02), (0.045, 0.0, -0.02), (-0.04, 0.0, 0.03), (0.045, 0.0, 0.03),
                (-0.03, -0.2, -0.015), (0.03, -0.2, -0.015), (-0.03, -0.2, 0.025), (0.03, -0.2, 0.025), (0.0, -0.23, 0.005)]]
        B.hull('holster', pts, 'leather', hwt)
    # ---- coat sleeves, cream shirt cuffs, leather gloves
    A = [(0.100, 0.060, 0.058, 0.058, -0.005, 0, 2.4), (0.172, 0.068, 0.064, 0.064, 0.0, 0, 2.4),
         (0.250, 0.060, 0.058, 0.058, 0, 0, 2.4), (0.330, 0.053, 0.053, 0.052, 0, 0, 2.4),
         (0.445, 0.044, 0.046, 0.048, 0, 0, 2.4), (0.505, 0.048, 0.050, 0.048, 0, 0, 2.4),
         (0.605, 0.039, 0.042, 0.041, 0, 0, 2.4), (0.690, 0.030, 0.036, 0.035, 0, 0, 2.4)]
    for side in (1, -1):
        sec = build_arm(B, S, rig, side, A, [.10,.172,.26,.36,.445,.535,.592,.592,.642,.658,.69],
                        [.019,.024,.019,.016,.015,.017,.020,.009,.009,.006,.004],
                        ['coat','coat','coat','coat_d','coat','coat','coat_edge','shirt','shirt_d','leather'], 'leather')
        B.loft('wrist_cuff',sec,[.656,.693],LIMB_ANG,'leather',rig.arm(side),ts=.009)
    build_hand(B, S, rig, 1, 'leather', k=1.15)
    G = grip_hand(B, rig, S, -1, 'leather', k=1.15)
    muzzle = build_revolver(B, G)
    # ---- legs: bootcut jeans over cowboy boots with heels and spurs
    LK = [(1.000, 0.082, 0.082, 0.084, 0.000, 0.000, 2.4), (0.900, 0.094, 0.093, 0.099, 0.002, 0.000, 2.4),
          (0.760, 0.086, 0.086, 0.089, 0.004, 0.002, 2.4), (0.620, 0.072, 0.074, 0.072, 0.005, 0.004, 2.4),
          (0.500, 0.066, 0.068, 0.064, 0.006, 0.006, 2.4), (0.400, 0.064, 0.063, 0.066, 0.006, 0.004, 2.4),
          (0.260, 0.062, 0.062, 0.063, 0.006, 0.002, 2.4), (0.150, 0.066, 0.068, 0.066, 0.006, 0.000, 2.4),
          (0.100, 0.066, 0.068, 0.066, 0.006, 0.000, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [1.0, 0.9, 0.76, 0.62, 0.5, 0.4, 0.26, 0.15, 0.15, 0.12],
                  [0, 0, 0, 0, 0, 0, 0, 0, -0.02, -0.02], ['jeans'] * 7 + ['jeans_d', 'boot'])
        SK = [shoe_key(-0.07, 0.036, 0.1, 0.05), shoe_key(-0.058, 0.044, 0.30, 0.05), shoe_key(-0.012, 0.049, 0.30, 0.03),
              shoe_key(0.035, 0.051, 0.12, 0.022), shoe_key(0.095, 0.05, 0.075, 0.018), shoe_key(0.15, 0.036, 0.055, 0.018),
              shoe_key(0.19, 0.012, 0.045, 0.02)]
        SO = [shoe_key(-0.074, 0.04, 0.052, 0.0, 6), shoe_key(-0.03, 0.044, 0.052, 0.0, 6), shoe_key(-0.026, 0.05, 0.02, 0.0, 6),
              shoe_key(0.09, 0.054, 0.02, 0.0, 6), shoe_key(0.15, 0.042, 0.02, 0.0, 6), shoe_key(0.19, 0.016, 0.022, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, 'boot', SO, 'sole')
        ax = side * S['ankle_x']
        sw = rig.shoe(side)
        strap = [(ax + side * 0.047, 0.012, 0.088), (ax + side * 0.047, 0.05, 0.078), (ax + side * 0.032, 0.076, 0.074),
                 (ax, 0.084, 0.072), (ax - side * 0.032, 0.076, 0.074), (ax - side * 0.047, 0.05, 0.078),
                 (ax - side * 0.047, 0.012, 0.088)]
        for a, b in zip(strap[:-1], strap[1:]):
            bar(B, 'spur', a, b, (0.012, 0.007), 'silver', sw)
        bar(B, 'spur', (ax, 0.08, 0.073), (ax, 0.112, 0.07), (0.007, 0.007), 'silver', sw)
        disc = [(ax + dx, 0.112 + 0.022 * math.cos(a), 0.07 + 0.022 * math.sin(a))
                for a in np.linspace(0, 2 * math.pi, 10, endpoint=False) for dx in (-0.003, 0.003)]
        B.hull('spur', disc, 'silver', sw)
    # ---- head: squint, stern brows and a short, angular full beard
    hsec, base, hp = build_head(B, rig, S, HEAD_C, HSC, dict(
        skin='skin', nose=[(0, -0.099, 0.183), (0.008, -0.099, 0.163), (-0.008, -0.099, 0.163), (0, -0.136, 0.12),
                           (0.024, -0.097, 0.11), (-0.024, -0.097, 0.11), (0, -0.11, 0.106), (0.012, -0.08, 0.173),
                           (-0.012, -0.08, 0.173), (0, -0.08, 0.104)],
        eye_k=1.12, eye_h=0.8, lid='skin_line'))
    hw = rig.bone('Head')
    brow_tufts(B, rig, hp, HSC, 'hair', z=0.181, angle=0.18, k=1.05)
    # A boxed chin and narrow jaw strips leave the mouth exposed. Keeping these
    # separate avoids the long, triangular mask of a single convex beard hull.
    B.hull('beard',[hp(*p) for p in [(-.052,-.108,.047),(.052,-.108,.047),
             (-.035,-.104,-.004),(.035,-.104,-.004),(-.043,-.124,.011),(.043,-.124,.011),
             (-.029,-.127,.049),(.029,-.127,.049)]],'hair',hw)
    for side in (1, -1):
        B.hull('beard',[hp(side*x,y,z) for x,y,z in [(.078,-.058,.121),(.074,-.096,.086),
               (.050,-.116,.027),(.035,-.123,.019),(.029,-.119,.055),(.053,-.111,.066),
               (.061,-.082,.118),(.064,-.064,.102)]],'hair',hw)
        strand(B, 'beard', [hp(side*.003,-.131,.101),hp(side*.030,-.128,.101),hp(side*.052,-.115,.083)],
               [.024*HSC,.026*HSC,0],[.017*HSC,.019*HSC,0],
               'hair', hw, np.array([0, -1.0, 0.0]))
        strand(B, 'beard', [hp(side * 0.086, 0.004, 0.176), hp(side * 0.09, -0.014, 0.142), hp(side * 0.087, -0.022, 0.12)],
               [0.02 * HSC, 0.02 * HSC, 0], [0.007 * HSC, 0.007 * HSC, 0], 'hair', hw, np.array([side, -0.15, 0]))
    for c, r, sd in (((0, 0.092, 0.15), (0.07, 0.04, 0.05), 21), ((0.05, 0.08, 0.165), (0.035, 0.03, 0.035), 22),
                     ((-0.05, 0.08, 0.165), (0.035, 0.03, 0.035), 23)):
        gomo(B, 'hair', hp(*c), np.array(r) * HSC, 'hair', hw, seed=sd)
    build_cowboy_hat(B, rig, base, HSC)
    EXTRA_BONES[:] = [('Revolver', tuple(REV_HEAD), tuple(REV_HEAD + np.array([-0.15, 0.0, 0.0])), 'RightHand')]
    return B, dict(grip=G, sockets={'MuzzleSocket': ('Revolver', tuple(muzzle))})


def build_revolver(B, G, k=1.3):
    """Rest pose: grip along Y through the right fist, top (sights) toward -Y, barrel toward -X (fingers).
    Oversized by k (outside the fist) so it reads from the top-down camera."""
    w = lambda p: {'Revolver': 1.0}
    o = lambda dx, dy, dz=0.0: G + np.array([dx * k, dy * (1 + (k - 1) * 0.45), dz])
    tube_along(B, 'gun', [o(0.014, 0.05, -0.004), o(0.004, 0.012, 0), o(-0.004, -0.034, 0)], [0.034, 0.032, 0.03],
               [0.022, 0.022, 0.022], 'gun_wood', w, X, n=6, p=3)
    B.box('gun', o(-0.03, -0.05), (0.075 * k, 0.03, 0.026), 'metal', w)
    tube_along(B, 'gun', [o(-0.008, -0.064), o(-0.052, -0.064)], [0.046 * k, 0.046 * k], [0.046 * k, 0.046 * k],
               'metal', w, Y, n=6, p=2)
    tube_along(B, 'gun', [o(-0.05, -0.072), o(-0.2, -0.072)], [0.02 * k, 0.019 * k], [0.02 * k, 0.019 * k], 'metal', w, Y,
               n=6, p=2)
    tube_along(B, 'gun', [o(-0.05, -0.058), o(-0.17, -0.058)], [0.011 * k, 0.011 * k], [0.011 * k, 0.011 * k], 'metal', w, Y,
               n=6, p=2)
    B.box('gun', o(-0.195, -0.085), (0.012 * k, 0.012, 0.006), 'silver', w)
    B.box('gun', o(0.012, -0.076), (0.018 * k, 0.02, 0.012), 'metal', w)
    tube_along(B, 'gun', [o(-0.005, -0.03), o(-0.03, -0.012), o(-0.05, -0.03)], [0.008, 0.008, 0.008], [0.012, 0.012, 0.012],
               'metal', w, Z, n=4, p=2)
    for sz in (1, -1):
        B.box('gun', o(-0.03, -0.064, sz * 0.0235 * k), (0.032 * k, 0.026 * k, 0.004), 'silver', w)
    return o(-0.205, -0.072)


def build_cowboy_hat(B, rig, base, sc):
    hw = rig.bone('Head')
    zc = base[2] + 0.196 * sc
    n = 14
    ang = np.radians(np.arange(n) * 360.0 / n)
    rin = [(0.098 * np.sin(a), -0.106 * np.cos(a) + 0.004) for a in ang]
    inner_top, outer_top, outer_bot, inner_bot = [], [], [], []
    for (ix, iy), a in zip(rin, ang):
        s2 = abs(np.sin(a)) ** 1.6
        lift = 0.044 * s2 - 0.019 * (1 - s2)
        ox, oy = 0.257 * np.sin(a), -0.255 * np.cos(a) + 0.008
        inner_top.append((ix, iy, zc + 0.008))
        outer_top.append((ox, oy, zc + lift + 0.009))
        outer_bot.append((ox * 0.985, oy * 0.985, zc + lift - 0.008))
        inner_bot.append((ix * 0.98, iy * 0.98, zc - 0.012))
    rings = [np.array(r) for r in (inner_top, outer_top, outer_bot, inner_bot)]
    cents = [np.array([0, 0, zc + 0.008]), np.array([0, 0, zc - 0.02]), np.array([0, 0, zc - 0.04]), np.array([0, 0, zc - 0.012])]
    B.loft_pts('hat', rings, cents, lambda i,j:'coat_edge' if i==1 else 'hat_band' if i==2 else 'hat', hw, closed=True)
    # crown: teardrop with front pinches and a centre crease
    cang = np.radians(np.arange(12) * 30.0)
    crings, ccent = [], []
    for z, rx, ry, pinch in ((zc - 0.005, 0.110, 0.118, 0.0), (zc + 0.065, 0.104, 0.111, 0.5), (zc + 0.150, 0.083, 0.092, 1.0)):
        pts = []
        for a in cang:
            fr = max(0.0, np.cos(a))
            r = 1.0 - pinch * 0.18 * np.exp(-((abs(np.degrees(a) % 360 - 180) - 145) / 22) ** 2)
            pts.append((rx * np.sin(a) * r, -ry * np.cos(a) * (1 - 0.06 * pinch * fr) + 0.006, z + 0.006 * pinch * (1 - fr)))
        crings.append(np.array(pts))
        ccent.append(np.array([0, 0.006, z]))
    B.loft_pts('hat', crings, ccent, 'hat', hw, closed=True, cap1='hat_band', cap1_pt=np.array([0, 0.012, zc + 0.132]))
    band = []
    for z in (zc - 0.002, zc + 0.03):
        band.append(np.array([(0.113 * np.sin(a), -0.123 * np.cos(a) + 0.006, z) for a in cang]))
    B.loft_pts('hat', band, [np.array([0, 0, zc]), np.array([0, 0, zc + 0.03])], 'hat_band', hw, closed=True)
    h = B.cast(['hat'], np.array([0.4, 0.0, zc + 0.014]), -X)
    if h is not None:
        B.decal('hat', ['hat'], h, star(6, 0.014, 0.009, 0), 'silver', offset=0.002, thick=0.003)


# ------------------------------------------------------------------ animation
_REV = _AJ['armas']['Revolver']
GRIP = np.array(_REV['grip'])
REV_HEAD = GRIP + np.array([-0.028 * 1.3, -0.048 * 1.135, 0.0])
EXTRA_BONES[:] = [('Revolver', tuple(REV_HEAD), tuple(REV_HEAD + np.array([-0.15, 0.0, 0.0])), 'RightHand')]
# boca do cano: ponta de -X do revólver, na altura do cano (83% da altura da arma de pé)
INFO = dict(grip=GRIP, sockets={'MuzzleSocket': ('Revolver', tuple(GRIP + np.array([_REV['caixa'][0][0], -(0.83 * _REV['caixa'][1][2] - 0.035), 0.0])))})
BARREL, GUN_TOP, GUN_N = np.array([-1.0, 0, 0]), np.array([0, -1.0, 0]), np.array([0, 0, 1.0])


class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


IDLE_P = dict(hipL=1, hipR=1, kneeL=4, kneeR=2, abdL=5, abdR=3, lean=1, downR=79, elbowR=10, armR=3, downL=77, elbowL=18)
_B = Body()


def _aim_cost(fk, p):
    R = fk['RightHand'][0]
    d, up = R @ BARREL, R @ GUN_TOP
    return 20 * float(np.sum((d - np.array([0, -1.0, 0])) ** 2)) + float(np.sum((up - np.array([0, 0, 1.0])) ** 2))


AIM_P, _f = solve(_B, dict(IDLE_P, twist=30, lean=3, head=-3, headYaw=-28, armR=86, downR=66, elbowR=6, twistR=0,
                           armL=10, downL=64, elbowL=70, hipL=8, kneeL=8, abdL=7, hipR=-5, abdR=5, shrugR=-4),
                  ['armR', 'downR', 'twistR'], _aim_cost)
assert _f < 1e-3, ('aim', _f)


def _reload_cost(fk, p):
    R, pos, h = fk['RightHand']
    x = R @ (REV_HEAD - h) + pos
    n, d = R @ GUN_N, R @ BARREL
    return (200 * float(np.sum((x - np.array([-0.06, -0.33, 1.2])) ** 2)) + 2 * (1 - abs(float(n[2])))
            + float(np.sum((d - norm(np.array([0.55, -0.83, 0]))) ** 2)))


RELOAD_P, _f = solve(_B, dict(AIM_P, twist=8, lean=7, head=12, headYaw=-4, armR=40, downR=88, elbowR=105, twistR=0,
                              devR=0, wristR=0, armL=42, downL=74, elbowL=104, twistL=0, shrugR=0),
                     ['armR', 'downR', 'elbowR', 'twistR', 'devR', 'wristR'], _reload_cost, restarts=6)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(IDLE_P)
    p.update(downL=77 - 1.2 * s, armL=3 + 1.0 * c, elbowL=18 + 2 * s, downR=79 - 1.0 * s, armR=3 + 1.0 * c,
             lean=1.5 - 1.2 * s, shrugL=-0.8 * s, shrugR=-0.8 * s, head=-1 + 1.0 * s, headYaw=4 * c,
             roll=1.5 * c, side=-1.2 * c, devR=2 * s)
    p['hz'] = body.plant(dict(WBASE, **p)) - 0.004 * (1 + s) / 2
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt)
        p['knee' + sd] = WALK['knee'](tt)
        p['ankle' + sd] = WALK['ankle'](tt)
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 2.0
    p.update(armL=-17 * c + 3, armR=12 * c + 4, downL=77, downR=79, elbowR=14 + 6 * max(0, c))
    p['elbowL'] = 16 + 0.6 * max(0.0, p['armL'])
    p.update(yaw=-6 * c, twist=7 * c, roll=-3 * s, side=1.6 * s, lean=4, head=-2, headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt)
        p['knee' + sd] = RUN['knee'](tt)
        p['ankle' + sd] = RUN['ankle'](tt)
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.2
    p.update(armL=-38 * c + 10, armR=34 * c + 12, elbowL=86 - 16 * c, elbowR=84 + 12 * c, downL=80, downR=80, devR=-10)
    p.update(yaw=-8 * c, twist=12 * c, roll=-3.5 * s, side=2 * s, lean=11, head=-7, headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.026 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


def aim(body, t):
    s = math.sin(2 * math.pi * t)
    p = dict(AIM_P)
    p.update(lean=AIM_P['lean'] + 0.6 * s, shrugR=AIM_P.get('shrugR', 0) - 0.6 * s, head=AIM_P['head'] + 0.5 * s)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def shoot(body, t):
    k = math.exp(-((t - 0.14) / 0.12) ** 2) if t > 0.03 else (t / 0.03) * math.exp(-((0.03 - 0.14) / 0.12) ** 2)
    p = dict(AIM_P)
    p.update(devR=-30 * k, elbowR=AIM_P['elbowR'] + 14 * k, armR=AIM_P['armR'] + 6 * k, lean=AIM_P['lean'] - 2.5 * k,
             head=AIM_P['head'] - 2 * k, shrugR=AIM_P.get('shrugR', 0) + 3 * k)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


RELOAD_KEYS = [(0.0, AIM_P), (0.18, RELOAD_P), (0.82, RELOAD_P), (1.0, AIM_P)]


def reload(body, t):
    def post(p, tt):
        u = sstep(min(1.0, max(0.0, (tt - 0.2) / 0.58)))
        p['xtra'] = {'Revolver': Quaternion(Vector((0, 0, 1)), math.radians(-720 * u))}
        b = math.sin(math.pi * min(1.0, max(0.0, (tt - 0.18) / 0.64)))
        p['armL'] = p.get('armL', 0) + 6 * b * math.sin(6 * math.pi * tt)
    return kpose(body, RELOAD_KEYS, t, post=post)


DODGE_KEYS = [(0.00, dict(IDLE_P)),      # forward somersault: crouch, spring up, tuck, roll over, land facing the same way
              (0.12, dict(hipL=56, hipR=56, kneeL=92, kneeR=92, ankleL=32, ankleR=32, lean=34, head=-16, armL=-40, armR=-40,
                          downL=62, downR=62, elbowL=24, elbowR=24, abdL=6, abdR=6)),
              (0.24, dict(hipL=4, hipR=4, kneeL=6, kneeR=6, ankleL=-28, ankleR=-28, lean=10, head=-8, armL=150, armR=150,
                          downL=74, downR=74, elbowL=16, elbowR=16, pitch=26)),
              (0.38, dict(hipL=118, hipR=118, kneeL=134, kneeR=134, ankleL=-4, ankleR=-4, lean=34, head=28, armL=64, armR=64,
                          downL=74, downR=74, elbowL=106, elbowR=106, pitch=150, abdL=8, abdR=8)),
              (0.52, dict(hipL=116, hipR=116, kneeL=132, kneeR=132, ankleL=-4, ankleR=-4, lean=34, head=26, armL=62, armR=62,
                          downL=74, downR=74, elbowL=104, elbowR=104, pitch=256, abdL=8, abdR=8)),
              (0.66, dict(hipL=58, hipR=58, kneeL=72, kneeR=72, ankleL=6, ankleR=6, lean=18, head=4, armL=70, armR=70,
                          downL=56, downR=56, elbowL=40, elbowR=40, pitch=330, abdL=6, abdR=6)),
              (0.80, dict(hipL=52, hipR=52, kneeL=86, kneeR=86, ankleL=28, ankleR=28, lean=26, head=-8, armL=40, armR=46,
                          downL=66, downR=70, elbowL=28, elbowR=20, pitch=360, abdL=6, abdR=6)),
              (1.00, dict(IDLE_P, pitch=360))]
DODGE_AIR = (0.22, 0.72)


def dodge(body, t):
    a, b = DODGE_AIR
    lift = 0.0
    if a < t < b:
        u = (t - a) / (b - a)
        lift = 0.58 * math.sin(math.pi * u) * (1 - 0.15 * u)

    p = interp(DODGE_KEYS, t)
    p['hz'] = body.ground_hz(p) + lift
    return body.pose(p)


HIT_KEYS = [(0.0, dict(IDLE_P)),
            (0.24, dict(IDLE_P, lean=-14, head=-14, twist=10, armL=-18, downL=58, elbowL=36, armR=-12, downR=70, elbowR=34,
                        devR=-12, kneeL=10, kneeR=10, hipL=6, hipR=6)),
            (1.0, dict(IDLE_P))]
DIE_KEYS = [(0.00, dict(IDLE_P)),
            (0.16, dict(IDLE_P, lean=-16, head=-16, twist=-14, armL=-30, downL=48, elbowL=26, armR=-20, downR=56, elbowR=30,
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
    return drop_item(body, lambda u: kpose(body, DIE_KEYS, u, ground='skin'), t, 'Revolver', 0.2, 0.5,
                     BARREL, GUN_N, spin=30.0, push=0.25)


CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True), ('Aim', aim, 48, True),
         ('Shoot', shoot, 9, False), ('Reload', reload, 33, False), ('Dodge', dodge, 22, False),
         ('Hit', hit, 14, False), ('Die', die, 40, False)]
EVENTS = {'Shoot': {'fire_s': 0.0}, 'Reload': {'twirl_s': [round(0.2 * 1.1, 3), round(0.78 * 1.1, 3)], 'ammo_s': 0.9},
          'Dodge': {'airborne_s': [round(DODGE_AIR[0] * 22 / 30, 3), round(DODGE_AIR[1] * 22 / 30, 3)], 'dir': 'forward'}}


# ------------------------------------------------------------------ abilities 3 and 4: dynamite throw, Dead Eye (fan the hammer)
HAMMER_REST = GRIP + np.array([0.012 * 1.3, -0.076 * (1 + 0.3 * 0.45), 0.0])


def _lhand(fk):
    return Pose.point(fk, 'LeftHand', (S['wrist_x'] + 0.07, 0.0, S['arm_z']))


def _limits(p, lim):
    return sum(max(0.0, lo - p[n]) ** 2 + max(0.0, p[n] - hi) ** 2 for n, (lo, hi) in lim.items() if n in p)


LIM_L = {'elbowL': (2, 145), 'twistL': (-80, 80), 'devL': (-45, 45), 'wristL': (-60, 60), 'downL': (-40, 135), 'armL': (-60, 200)}
LIM_R = {'elbowR': (2, 145), 'twistR': (-80, 80), 'devR': (-45, 45), 'wristR': (-60, 60), 'downR': (-40, 110)}


def _reach_left(base, target, names=('armL', 'downL', 'elbowL', 'twistL', 'wristL')):
    def cost(fk, p):
        hz = _B.plant(dict(WBASE, **p))
        return 100 * float(np.sum((_lhand(fk) + np.array([0, 0, hz]) - np.asarray(target)) ** 2)) + 0.02 * _limits(p, LIM_L)
    p, f = solve(_B, base, list(names), cost, restarts=6, spread=30.0)
    return p, f


GRAB, _f1 = _reach_left(dict(IDLE_P, twist=8, lean=4, head=4, armL=-10, downL=70, elbowL=60), (0.2, 0.06, 0.95))
WIND, _f2 = _reach_left(dict(IDLE_P, twist=-30, yaw=-8, lean=-6, head=-6, headYaw=22, hipL=-4, hipR=16, kneeR=20, abdL=6, abdR=6,
                             armL=80, downL=0, elbowL=100), (0.3, 0.32, 1.78))
RELEASE, _f3 = _reach_left(dict(IDLE_P, twist=24, yaw=8, lean=12, head=-8, headYaw=-6, hipL=18, kneeL=20, hipR=-6, abdL=6, abdR=6,
                                armL=120, downL=40, elbowL=20), (0.16, -0.48, 1.62))
FOLLOW, _f4 = _reach_left(dict(IDLE_P, twist=30, yaw=10, lean=20, head=-10, hipL=22, kneeL=26, hipR=-4, abdL=6, abdR=6,
                               armL=40, downL=60, elbowL=30), (0.0, -0.38, 1.06))
THROW_KEYS = [(0.0, dict(IDLE_P)), (0.16, GRAB), (0.4, WIND), (0.55, RELEASE), (0.72, FOLLOW), (1.0, dict(IDLE_P))]


def throw(body, t):
    return kpose(body, THROW_KEYS, t)


def _hip_cost(fk, p):
    R = fk['RightHand'][0]
    d, up = R @ BARREL, R @ GUN_TOP
    hz = _B.plant(dict(WBASE, **p))
    g = Pose.point(fk, 'RightHand', GRIP) + np.array([0, 0, hz])
    return (20 * float(np.sum((d - np.array([0, -1.0, 0])) ** 2)) + float(np.sum((up - np.array([0, 0, 1.0])) ** 2))
            + 60 * float(np.sum((g - np.array([-0.07, -0.34, 1.02])) ** 2)) + 0.002 * _limits(p, LIM_R))


HIP, _f5 = solve(_B, dict(IDLE_P, hipL=14, hipR=10, kneeL=22, kneeR=18, ankleL=8, ankleR=6, lean=10, head=6, neck=2, abdL=9, abdR=9, twist=-14,
                          armR=40, downR=70, elbowR=80, twistR=0, devR=0, wristR=0),
                 ['armR', 'downR', 'elbowR', 'twistR', 'devR', 'wristR'], _hip_cost, restarts=6)
_rot, _loc = _B.pose(dict(HIP, hz=_B.plant(dict(HIP))))
_fk = _B.fk(_rot, _loc)
_ham = Pose.point(_fk, 'RightHand', HAMMER_REST)
FAN_UP, _f6 = _reach_left(dict(HIP, armL=40, downL=95, elbowL=60), _ham + np.array([0.03, 0.05, 0.15]))
FAN_DN, _f7 = _reach_left(dict(FAN_UP), _ham + np.array([0.0, -0.02, 0.04]))
SHOTS = [0.24 + 0.1 * k for k in range(6)]


def _deadeye_keys():
    K = [(0.0, dict(IDLE_P)), (0.14, dict(FAN_UP))]
    for k, ts in enumerate(SHOTS):
        sway = 4.0 * (1 if k % 2 else -1)
        K.append((ts - 0.035, dict(FAN_UP, twist=HIP.get('twist', 0) + sway)))
        K.append((ts, dict(FAN_DN, twist=HIP.get('twist', 0) + sway, devR=HIP['devR'] - 14, elbowR=HIP['elbowR'] + 6,
                           lean=HIP['lean'] - 2)))
    K.append((0.86, dict(FAN_UP)))
    K.append((1.0, dict(IDLE_P)))
    return K


DEADEYE_KEYS = _deadeye_keys()


def deadeye(body, t):
    return kpose(body, DEADEYE_KEYS, t)


CLIPS = CLIPS + [('Throw', throw, 27, False), ('DeadEye', deadeye, 54, False)]
EVENTS = dict(EVENTS, Throw={'grab_s': round(0.16 * 0.9, 3), 'release_s': round(0.55 * 0.9, 3)},
              DeadEye={'shots_s': [round(s * 1.8, 3) for s in SHOTS]})


# ---- ataque básico: ergue o revólver da cintura para a mira, dispara e segura o coice (só a parte de cima, como o tiro)
T_BASIC = 0.3


def basic(body, t):
    u = sstep(min(1.0, t / T_BASIC))
    k = math.exp(-((t - T_BASIC - 0.08) / 0.1) ** 2) if t > T_BASIC else 0.0
    p = dict(AIM_P)
    p.update(armR=AIM_P['armR'] - 30 * (1 - u) + 6 * k, downR=AIM_P['downR'] + 8 * (1 - u), elbowR=AIM_P['elbowR'] + 24 * (1 - u) + 14 * k,
             devR=AIM_P.get('devR', 0) - 30 * k, lean=AIM_P['lean'] - 2.5 * k, head=AIM_P['head'] - 2 * k,
             shrugR=AIM_P.get('shrugR', 0) + 3 * k)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


CLIPS = CLIPS + [('Basic', basic, 18, False)]
EVENTS = dict(EVENTS, Basic={'release_s': round(T_BASIC * 18 / 30, 3)})
