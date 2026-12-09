"""Monge da prancha Rupterya: pele marrom, wrap laranja de um ombro, contas de madeira e calças escuras.
Abilities: palm combo (Palm1/Palm2/Palm3), hundred palms (Flurry), leaping palm slam (Leap), golden body (Golden).
Solved key poses are cached in cache/monge_poses.json (keyed by a hash of the solve inputs)."""
import math, os, json, hashlib
import numpy as np
from builder import Builder, Section, X, Y, Z, norm
from characters import Rig, LIMB_ANG, TORSO_ANG, shoe_key, build_shoe, build_arm
from wizard import tube_along, icosphere
from toolkit import Pose, interp, kpose, solve
from wanims import WBASE
from anims import WALK, RUN, sstep

NAME = 'Monge'
PAL = {
    'skin': '#a86f49', 'skin_line': '#70462f', 'skin_hi': '#b87c53', 'skin_d': '#8d583b',
    'brow': '#2b201b', 'mouth': '#693f2d', 'eye_white': '#d7b48c', 'eye_dark': '#211a16',
    'robe': '#dc7924', 'robe_d': '#aa4f19', 'robe_hi': '#ec902c',
    'pants': '#3c3440', 'pants_d': '#2b2530', 'pants_hi': '#4c4050',
    'kasaya': '#ee952f', 'kasaya_d': '#bf5e1c', 'cinto': '#43323f', 'cinto_hi': '#57404f',
    'wrap': '#dfcfb4', 'wrap_hi': '#eee0c6', 'wrap_d': '#af987b',
    'shoe': '#795039', 'shoe_hi': '#986445', 'sole': '#513527',
    'bead': '#65402b', 'bead_g': '#7c4c2b', 'cord': '#3d2a20',
}
FLAT = {'eye_white', 'eye_dark'}
GLOW = {}
# O Monge do jogo é o modelo feito no Meshy a partir da arte (meshy_prep.py): malha e textura em meshy/Monge_base.glb
# e o esqueleto medido nela (meshy/Monge_ajuste.json). O build() abaixo é o boneco feito por código (não é mais usado).
MESHY = 'Monge'
from meshy_heroi import ajuste as _ajuste
S = dict(_ajuste('Monge')['S'])
S_CODIGO = dict(hip_z=0.93, leg_x=0.097, knee_z=0.505, ankle_x=0.10, ankle_z=0.098, ball_y=-0.10, toe_y=-0.18,
                spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.465, head_z=1.548, head_top=1.85,
                arm_x=0.176, arm_z=1.425, elbow_x=0.445, wrist_x=0.685, hand_end=0.85)
# Broad, planar jaw and crown from the approved board, with no scalp markings.
HEAD_C = [(.024, .042, .044, .052, .010, 0, 2.8),
          (.048, .061, .074, .061, .000, -.010, 3.1),
          (.085, .077, .091, .079, .000, -.014, 3.0),
          (.120, .087, .096, .096, .000, .000, 2.8),
          (.160, .089, .094, .103, .000, .000, 2.9),
          (.205, .087, .092, .102, .003, .000, 2.8),
          (.245, .076, .075, .089, .006, .000, 2.8),
          (.270, .050, .043, .058, .008, .000, 2.7)]
HSC = 1.00
HK = 1.25                   # preserve the original strike/socket scale
EXTRA_BONES = []


def _folded_panel(B, part, rows, color, weight, reverse=False):
    """Layered cloth with a raised longitudinal fold and an oblique, uneven hem.

    Rows are (x, y, z, half_width, ridge, hem_tilt). Keeping several rows near
    the hip lets the existing leg weights bend cloth during the original clips.
    """
    rings, centers = [], []
    for x, y, z, width, ridge, tilt in rows:
        direction = 1 if reverse else -1
        rings.append(np.array([(x-width, y, z+tilt),
                               (x-.15*width, y+direction*ridge, z+.12*tilt),
                               (x+width, y, z-tilt),
                               (x+width, y-direction*.012, z-tilt),
                               (x-.15*width, y-direction*.012+direction*ridge*.3, z+.12*tilt),
                               (x-width, y-direction*.012, z+tilt)]))
        centers.append(np.array([x, y, z]))
    B.loft_pts(part, rings, centers, color, weight, cap0=color, cap1=color)


def _cloth_volume(B, part, points, color, weight, ridge=None, depth=.016):
    """A solid folded cloth patch; its center is deliberately proud of the edge."""
    pts = np.asarray(points, float)
    area = sum(a[0]*b[2]-b[0]*a[2] for a,b in zip(pts,np.roll(pts,-1,axis=0)))
    if area < 0:
        pts = pts[::-1]
    center = pts.mean(axis=0) if ridge is None else np.asarray(ridge, float)
    if ridge is None:
        center[1] -= .025
    front = [B.v(p, weight(p)) for p in pts]
    back_pts = pts + np.array([0, depth, 0])
    back = [B.v(p, weight(p)) for p in back_pts]
    mid = B.v(center, weight(center))
    for j in range(len(front)):
        nxt = (j+1) % len(front)
        B.f([front[j], front[nxt], mid], color, part)
        B.f([front[nxt], front[j], back[j], back[nxt]], color, part)
    B.f(back[::-1], color, part)


def _bandages(B, part, section, bands, axis, color, weight, tilt=.012):
    """Thick overlapping strips around a limb, with slanted edges and shaded seams."""
    for index, (center, width, thickness) in enumerate(bands):
        rings, centers = [], []
        for step, (offset, radius) in enumerate(((-.5, .002), (-.39, thickness), (.40, thickness*.75), (.50, .001))):
            s = center + offset * width
            ring, centroid = section.ring(s, LIMB_ANG, radius)
            ring = np.asarray(ring)
            for j, angle in enumerate(LIMB_ANG):
                ring[j] += axis * tilt * math.sin(math.radians(angle - 25 + index * 13))
            rings.append(ring); centers.append(centroid)
        B.loft_pts(part, rings, centers,
                   lambda i, j: 'wrap_d' if i == 0 else color if i == 1 else 'wrap',
                   weight, cap0='wrap_d', cap1='wrap')


def _closed_fist(B, rig, side):
    """Compact solid fist, including the folded fingers and a beveled thumb."""
    def point(x, y, z):
        return np.array([side*(S['wrist_x']+x*HK),y*HK,S['arm_z']+z*HK])
    points=[]
    for x,width,top,bottom in ((-.012,.033,.027,-.028),(.025,.048,.027,-.039),
                               (.080,.050,.024,-.059),(.112,.044,.005,-.065),
                               (.039,.042,-.040,-.068),(.102,.040,-.045,-.073)):
        points.extend(point(x,y,z) for y in (-width,width) for z in (top,bottom))
    B.hull('hand',points,'skin',rig.arm(side))
    thumb=[(.015,-.045,.014),(.041,-.069,.012),(.078,-.067,-.021),
           (.074,-.060,-.054),(.036,-.055,-.058),(.013,-.044,-.022),(.050,-.044,-.016)]
    B.hull('thumb',[point(*p) for p in thumb],'skin',rig.arm(side))


def build():
    B, rig = Builder(), Rig(S)
    # Athletic V torso: wide clavicles and pectorals taper into the waist sash.
    T = [(.800,.125,.106,.112,0,0,2.6), (.880,.171,.119,.126,0,0,2.6),
         (.960,.178,.111,.119,0,0,2.7), (1.040,.160,.098,.107,0,0,2.8),
         (1.125,.160,.108,.105,0,0,2.8), (1.220,.192,.128,.114,0,0,2.9),
         (1.315,.220,.144,.123,0,0,2.9), (1.390,.227,.129,.119,0,-.002,2.8),
         (1.455,.191,.098,.105,0,-.008,2.6), (1.500,.075,.067,.071,0,-.010,2.3)]
    tsec = Section((0,0,0), Z, X, -Y, T)
    B.loft('torso',tsec,[k[0] for k in T],TORSO_ANG,
           lambda i,j: 'pants' if i<2 else 'skin',rig.torso,cap0='pants',cap1='skin')
    nsec=Section((0,0,0),Z,X,-Y,[(1.410,.074,.068,.070,0,-.006,2.5),
                                (1.485,.071,.066,.068,0,-.008,2.6),
                                (1.545,.057,.054,.056,0,-.008,2.6)])
    B.loft('neck',nsec,[1.410,1.485,1.545],LIMB_ANG,'skin',rig.neck)
    # Broad planar pectorals, blending into the body instead of a cylindrical chest.
    for side in (1,-1):
        points=[(.018,-.125,1.418),(.080,-.147,1.432),(.194,-.122,1.410),
                (.215,-.120,1.334),(.148,-.163,1.283),(.027,-.151,1.296),
                (.100,-.183,1.354),(.080,-.115,1.345)]
        B.hull('pectorals',[np.array([side*x,y,z]) for x,y,z in points],'skin',rig.torso)
    for side in (1,-1):
        B.hull('obliques',[np.array([side*x,y,z]) for x,y,z in
               ((.035,-.113,1.300),(.130,-.147,1.283),(.178,-.123,1.234),
                (.124,-.128,1.162),(.024,-.116,1.181),(.080,-.143,1.240))],
               'skin_d',rig.torso)

    # One-shoulder orange wrap, with substantial cloth volume and a clear bare right shoulder.
    angles=[i*22.5 for i in range(16)]
    rings,centers=[],[]
    for u in (0,.12,.40,.72,.93,1):
        ring=[]
        for phi in angles:
            a=math.radians(phi)
            top=1.315+.185*math.sin(a)
            z=.985+(top-.985)*u
            radius=.030+.014*math.sin(3*a+.5)*math.sin(math.pi*u)
            ring.append(tsec.ring(z,[phi],radius)[0][0])
        ring=np.asarray(ring); rings.append(ring)
        centers.append(np.array([0,0,ring[:,2].mean()]))
    B.loft_pts('shoulder_wrap',rings,centers,
               lambda i,j:'kasaya' if i==4 else 'robe_d' if j in (5,6,7) else 'robe',rig.torso)
    # The three large folds seen across the chest/abdomen in the board.
    _cloth_volume(B,'wrap_drape',[(.112,-.129,1.492),(.206,-.114,1.462),
                  (.226,-.139,1.368),(.162,-.191,1.235),(.030,-.195,1.169),
                  (.071,-.198,1.308)],'robe_hi',rig.torso,ridge=(.145,-.220,1.346))
    _cloth_volume(B,'wrap_drape',[(-.190,-.141,1.118),(-.178,-.162,1.171),
                  (.045,-.217,1.266),(.162,-.190,1.338),(.100,-.222,1.193),
                  (-.081,-.184,1.100)],'robe',rig.torso,ridge=(-.035,-.244,1.184))
    _cloth_volume(B,'wrap_drape',[(-.170,-.151,1.055),(-.073,-.203,1.116),
                  (.101,-.204,1.190),(.184,-.144,1.128),(.195,-.123,1.055),
                  (.060,-.173,1.027)],'kasaya_d',rig.torso,ridge=(.070,-.228,1.097))

    # Dark voluminous cropped trousers, gathered immediately below the knees.
    LK=[(1.00,.106,.108,.114,0,0,2.5),(.91,.126,.124,.133,.012,0,2.6),
        (.76,.133,.133,.138,.025,.002,2.4),(.61,.142,.138,.140,.035,.005,2.4),
        (.51,.141,.135,.139,.038,.008,2.5),(.445,.122,.116,.124,.030,.006,2.5),
        (.405,.078,.071,.079,.020,.002,2.8),(.385,.066,.061,.066,.016,0,2.6),
        (.28,.060,.057,.062,.012,0,2.5),(.18,.055,.051,.057,.006,0,2.5),
        (.105,.052,.048,.052,0,0,2.5)]
    for side in (1,-1):
        lsec=Section((side*S['leg_x'],0,0),Z,side*X,-Y,LK)
        levels=[1.0,.91,.76,.61,.51,.445,.405,.385,.28,.18,.105]
        B.loft('trousers',lsec,levels,LIMB_ANG,
               lambda i,j:'wrap_d' if i>=7 else 'pants_d' if i==6 else
               'pants_hi' if j in (0,5) and i in (2,3,4) else 'pants',rig.leg(side))
        _bandages(B,'shin_wraps',lsec,[(.372,.066,.010),(.315,.068,.012),(.258,.067,.009),
                  (.202,.064,.011),(.147,.061,.009)],Z,'wrap_hi',rig.leg(side),tilt=.025)
        SK=[shoe_key(-.067,.047,.105,.019,p=2.7),shoe_key(-.038,.059,.118,.018,p=2.8),
            shoe_key(.018,.064,.110,.018,p=2.8),shoe_key(.085,.067,.079,.018,p=3.0),
            shoe_key(.150,.060,.065,.018,p=3.0),shoe_key(.191,.042,.057,.019,p=3.0)]
        SO=[shoe_key(-.070,.050,.025,0,p=3.0),shoe_key(-.020,.064,.024,0,p=3.0),
            shoe_key(.095,.069,.024,0,p=3.0),shoe_key(.193,.044,.024,0,p=3.0)]
        foot=build_shoe(B,S,rig,side,SK,
                        lambda i,j:'shoe_hi' if j in (0,7) else 'shoe',SO,'sole')
        _bandages(B,'foot_wrap',foot,[(.062,.063,.006)],-Y,'wrap',rig.shoe(side),tilt=.016)

    # Layered asymmetric skirt. Its hems vary in length and angle, rather than two rectangular flaps.
    panels=[
        (-1,'robe_d',[(-.155,-.070,.984,.078,.012,.005),(-.175,-.105,.919,.080,.022,.010),
                      (-.194,-.125,.800,.088,.032,.015),(-.217,-.130,.642,.082,.025,.030),
                      (-.211,-.145,.586,.061,.014,.041)]),
        (-1,'robe',[(-.074,-.151,.978,.094,.015,0),(-.084,-.167,.920,.093,.022,.006),
                    (-.099,-.182,.790,.096,.037,.012),(-.110,-.188,.635,.084,.030,.021),
                    (-.091,-.194,.525,.065,.021,.035)]),
        (1,'kasaya_d',[(.149,-.078,.982,.070,.014,0),(.170,-.115,.915,.078,.020,.008),
                      (.190,-.133,.800,.078,.029,.015),(.218,-.151,.709,.058,.022,.033)]),
        (1,'robe_hi',[(.069,-.171,.976,.076,.016,0),(.079,-.192,.913,.077,.024,.003),
                     (.080,-.210,.807,.081,.038,.011),(.068,-.213,.687,.066,.030,.024),
                     (.090,-.219,.610,.050,.022,.036)]),
        (-1,'kasaya',[(-.105,-.188,.944,.101,.012,0),(-.133,-.204,.881,.107,.023,.011),
                     (-.160,-.220,.820,.092,.018,-.027)]),
        (-1,'robe_hi',[(-.100,-.206,.855,.104,.012,0),(-.119,-.222,.802,.106,.021,.009),
                      (-.154,-.235,.751,.088,.018,-.034)]),
    ]
    for side,col,rows in panels:
        _folded_panel(B,'skirt_folds',rows,col,rig.leg(side))
    for side in (1,-1):
        _folded_panel(B,'skirt_back',[(side*.105,.133,.984,.102,.012,0),
                      (side*.128,.160,.915,.108,.019,0),
                      (side*.150,.185,.780,.116,.025,.015*side),
                      (side*.175,.190,.644,.085,.018,.042*side)],'robe_d',rig.leg(side),reverse=True)

    # Broad plum-brown cloth sash, tied in front with long unequal ends.
    B.loft('sash',tsec,[.950,.970,1.015,1.047],TORSO_ANG,
           lambda i,j:'cinto_hi' if i==2 else 'cinto',rig.torso,ts=[.043,.045,.045,.035])
    _cloth_volume(B,'sash_fold',[(-.180,-.144,1.025),(-.165,-.162,1.059),(.162,-.163,1.038),
                  (.178,-.146,1.002),(.015,-.190,1.019)],'cinto_hi',rig.torso,ridge=(0,-.198,1.037),depth=.012)
    B.hull('sash_knot',[(.033,-.193,.970),(.055,-.230,.982),(.107,-.233,.976),
           (.129,-.192,.988),(.104,-.200,1.050),(.053,-.212,1.048),(.070,-.241,1.021)],
           'cinto_hi',rig.torso)
    for rows,col in [([(.074,-.223,.994,.026,.011,0),(.080,-.245,.922,.031,.014,.002),
                       (.074,-.248,.813,.033,.013,.003),(.058,-.244,.650,.031,.008,.021)],'cinto'),
                     ([(.108,-.211,1.009,.025,.012,0),(.135,-.232,.918,.028,.014,0),
                       (.157,-.225,.811,.031,.010,.004),(.180,-.214,.738,.027,.009,-.014)],'cinto_hi')]:
        _folded_panel(B,'sash_tails',rows,col,rig.leg(1))

    # Distinct deltoid and biceps volumes, with broad segmented cream bandages.
    Ak=[(.095,.073,.066,.070,0,0,2.5),(.165,.102,.092,.094,.010,0,2.7),
        (.230,.111,.102,.099,.010,0,2.7),(.285,.091,.091,.090,-.004,0,2.7),
        (.345,.096,.085,.087,-.012,0,2.7),(.395,.078,.073,.074,-.006,0,2.6),
        (.445,.061,.059,.063,0,0,2.5),(.490,.069,.066,.068,0,0,2.6),
        (.555,.063,.061,.063,0,0,2.6),(.620,.052,.050,.053,0,0,2.7),
        (.690,.043,.041,.044,0,0,2.7)]
    for side in (1,-1):
        asec=build_arm(B,S,rig,side,Ak,[k[0] for k in Ak],0.0,['skin']*(len(Ak)-1),'skin')
        if side == 1:
            rings,centers=[],[]
            for u in (0,.38,.76,1):
                ring=[]
                # Match the arm's radial facets so the thin fabric never cuts
                # across a raised skin facet between two different tessellations.
                for phi in (-22.5,22.5,67.5,112.5,157.5,202.5):
                    end=.230+.022*math.cos(math.radians(phi))
                    s=.125+(end-.125)*u
                    ring.append(asec.ring(s,[phi],.009+.002*math.sin(math.pi*u))[0][0])
                ring=np.asarray(ring)
                rings.append(ring); centers.append(ring.mean(axis=0))
            B.loft_pts('shoulder_drape',rings,centers,
                       lambda i,j:'kasaya' if j in (1,2) else 'robe',rig.arm(side),closed=False)
        _bandages(B,'arm_wraps',asec,[(.478,.067,.013),(.536,.065,.015),
                  (.592,.063,.011),(.647,.062,.012)],side*X,'wrap_hi',rig.arm(side),tilt=.027)
        # Compact, closed fists match the board; the original palm sockets stay fixed.
        _closed_fist(B,rig,side)

    # Angular face: a wide front plane, beveled cheekbones and a short square jaw.
    base=np.array([0.0,0.0,S['head_z']-.060])
    keys=[(z*HSC,w*HSC,df*HSC,db*HSC,0,-yc*HSC,p,tilt*HSC)
          for z,w,df,db,yc,tilt,p in HEAD_C]
    hsec=Section(base,Z,X,-Y,keys)
    hw=rig.bone('Head')
    B.loft('head',hsec,[k[0] for k in keys],[-150,-112,-78,-48,-28,28,48,78,112,150,180],
           'skin',hw,cap0='skin',cap1='skin')
    hp=lambda x,y,z:base+HSC*np.array([x,y,z])
    B.hull('nose',[hp(*p) for p in [(0,-.090,.178),(.008,-.091,.158),(-.008,-.091,.158),
           (0,-.126,.124),(.018,-.089,.113),(-.018,-.089,.113),(0,-.106,.107),
           (.010,-.076,.166),(-.010,-.076,.166),(0,-.077,.107)]],'skin',hw)
    for side in (1,-1):
        B.hull('ears',[hp(side*x,y,z) for x,y,z in
               ((.082,.022,.112),(.083,-.006,.125),(.084,.030,.177),(.084,-.002,.173),
                (.102,.029,.124),(.105,.009,.141),(.104,.031,.171),(.100,.007,.177))],'skin',hw)
        hit=B.cast(['head'],hp(side*.036,-.30,.161),Y)
        if hit is not None:
            eye=[(-.017,.002),(.017,.006),(.013,-.008),(-.013,-.010)]
            B.decal('face',['head'],hit,[(side*x*HSC,z*HSC) for x,z in eye],
                    'eye_dark',offset=.002)
        hit=B.cast(['head'],hp(side*.036,-.30,.174),Y)
        if hit is not None:
            brow=[(-.024,-.005),(.023,.005),(.025,.015),(-.021,.006)]
            B.decal('brows',['head'],hit,[(side*x*HSC,z*HSC) for x,z in brow],
                    'brow',offset=.0025,thick=.004)
    hit=B.cast(['head'],hp(0,-.30,.093),Y)
    if hit is not None:
        B.decal('face',['head'],hit,[(-.020,-.002),(-.011,.001),(0,.003),(.012,.001),
                (.020,-.002),(.012,.004),(0,.006),(-.012,.004)],'mouth',offset=.0015)

    # Close-set wooden beads trace a continuous U on the chest and around the neck.
    targets=['torso','pectorals','shoulder_wrap','wrap_drape']
    bead_centers=[]
    samples=[]
    for angle in np.linspace(-math.pi/2,math.pi/2,160):
        x=.132*math.sin(angle)
        z=1.325+.150*(1-math.cos(angle))
        hit=B.cast(targets,np.array([x,-.6,z]),Y)
        y=-.130 if hit is None else hit[0][1]-.029
        samples.append(np.array([x,y,z]))
    samples=np.asarray(samples)
    distances=np.r_[0,np.cumsum(np.linalg.norm(np.diff(samples,axis=0),axis=1))]
    for distance in np.linspace(0,distances[-1],11):
        bead_centers.append(np.array([np.interp(distance,distances,samples[:,k]) for k in range(3)]))
    for angle in np.linspace(0,math.pi,7)[1:-1]:
        bead_centers.append(np.array([.132*math.cos(angle),.085*math.sin(angle),1.478+.015*math.sin(angle)]))
    cord=bead_centers+[bead_centers[0]]
    tube_along(B,'bead_cord',cord,[.007]*len(cord),[.007]*len(cord),'cord',rig.torso,Z,n=5,p=2)
    sphere=icosphere(1)
    for index,center in enumerate(bead_centers):
        radius=.026 if index==5 else .024
        B.hull('beads',center+sphere*radius,'bead_g' if index%4==0 else 'bead',rig.torso)

    palm={side:tuple(palm_rest(side)) for side in (1,-1)}
    return B,dict(sockets={'PalmL':('LeftHand',palm[1]),'PalmR':('RightHand',palm[-1])})


def palm_rest(side):
    """Centre of the palm surface in the rest (T) pose: fingers along side*X, palm facing -Z.
    No Monge do Meshy a mão é um punho fechado: o ponto é o meio do punho, um pouco abaixo do eixo do braço."""
    if MESHY:
        return np.array([side * (S['wrist_x'] + 0.55 * (S['hand_end'] - S['wrist_x'])), S.get('arm_y', 0.0), S['arm_z'] - 0.02])
    return np.array([side * (S['wrist_x'] + 0.06 * HK), 0.0, S['arm_z'] - 0.03 * HK])


INFO = dict(sockets={'PalmL': ('LeftHand', tuple(palm_rest(1))), 'PalmR': ('RightHand', tuple(palm_rest(-1)))})
# os alvos das mãos foram pensados para o boneco feito por código; no modelo do Meshy o ombro e o alcance são outros,
# então cada alvo é levado em volta do meio dos ombros na proporção do alcance (ombro até a palma)
_C0, _C1 = np.array([0.0, 0.0, S_CODIGO['arm_z']]), np.array([0.0, 0.0, S['arm_z']])
_K = (palm_rest(1)[0] - S['arm_x']) / (S_CODIGO['wrist_x'] + 0.06 * HK - S_CODIGO['arm_x']) if MESHY else 1.0


def _alvo(p):
    return _C1 + (np.asarray(p, float) - _C0) * _K if MESHY else np.asarray(p, float)


# ================================================================== animation
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


_B = Body()
FWD, UP, LEFT = np.array([0, -1.0, 0]), np.array([0, 0, 1.0]), np.array([1.0, 0, 0])
LIM = {1: {'armL': (-80, 200), 'downL': (-50, 135), 'elbowL': (0, 150), 'twistL': (-115, 115), 'wristL': (-95, 95), 'devL': (-40, 40)},
       -1: {'armR': (-80, 200), 'downR': (-50, 135), 'elbowR': (0, 150), 'twistR': (-115, 115), 'wristR': (-95, 95), 'devR': (-40, 40)}}
_CF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'monge_poses.json')
try:
    _CACHE = json.load(open(_CF))
except Exception:
    _CACHE = {}


def _limits(p, lim):
    return sum(max(0.0, lo - p[n]) ** 2 + max(0.0, p[n] - hi) ** 2 for n, (lo, hi) in lim.items() if n in p)


def _palm_cost(side, pos, fing, nrm):
    L = 'Left' if side > 0 else 'Right'
    pr = palm_rest(side)
    fing = None if fing is None else norm(np.asarray(fing, float))
    nrm = None if nrm is None else norm(np.asarray(nrm, float))

    def cost(fk, p):
        hz = p['hz'] if 'hz' in p else _B.plant(dict(WBASE, **p))
        R = fk[L + 'Hand'][0]
        c = Pose.point(fk, L + 'Hand', pr) + np.array([0, 0, hz])
        e = 100.0 * float(np.sum((c - np.asarray(pos, float)) ** 2))
        if fing is not None:
            e += float(np.sum((R @ (side * X) - fing) ** 2))
        if nrm is not None:
            e += float(np.sum((R @ (-Z) - nrm) ** 2))
        return e + 0.01 * _limits(p, LIM[side])
    return cost


TARGETS = {}


def arms(tag, base, L=None, R=None):
    """Solve each arm so its palm centre reaches pos with the fingers along fing and the palm facing nrm (cached)."""
    L = None if L is None else (_alvo(L[0]),) + tuple(L[1:])
    R = None if R is None else (_alvo(R[0]),) + tuple(R[1:])
    enc = lambda tg: None if tg is None else [None if v is None else [round(float(x), 5) for x in np.ravel(v)] for v in tg]
    key = json.dumps([{k: round(float(v), 4) for k, v in base.items()}, enc(L), enc(R),
                      {k: round(float(v), 4) for k, v in S.items()}], sort_keys=True)
    h = hashlib.md5(key.encode()).hexdigest()
    TARGETS[tag] = (L, R)
    rec = _CACHE.get(tag)
    if rec and rec.get('h') == h:
        return dict(rec['p'])
    p = dict(base)
    worst = 0.0
    for side, tgt in ((1, L), (-1, R)):
        if tgt is None:
            continue
        s = 'L' if side > 0 else 'R'
        names = [n + s for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')]
        p, f = solve(_B, p, names, _palm_cost(side, *tgt), restarts=6, spread=35.0)
        worst = max(worst, f)
    print('POSE', tag, round(worst, 5))
    _CACHE[tag] = {'h': h, 'p': p, 'f': worst}
    os.makedirs(os.path.dirname(_CF), exist_ok=True)
    json.dump(_CACHE, open(_CF, 'w'), indent=0, sort_keys=True)
    return dict(p)


# arm guesses (degrees) the solver starts from
G_FWD = lambda s: {'arm' + s: 80, 'down' + s: 72, 'elbow' + s: 40, 'twist' + s: 0, 'wrist' + s: 40, 'dev' + s: 0}
G_HIP = lambda s: {'arm' + s: -20, 'down' + s: 70, 'elbow' + s: 100, 'twist' + s: 0, 'wrist' + s: 0, 'dev' + s: 0}
VERT = (norm(np.array([0, -0.38, 0.92])), norm(np.array([0, -0.92, -0.38])))   # palm strike: fingers up-forward, palm forward
CHAMBER = (FWD, UP)                    # palm up at the hip, fingers forward

STANCE = dict(hipL=16, hipR=10, kneeL=24, kneeR=20, ankleL=8, ankleR=10, abdL=9, abdR=9, lean=6, head=-3)
# guarda de kung fu (base larga): mão direita aberta estendida para o lado e para a frente, na altura do peito, dedos para
# cima e palma para fora; mão esquerda na frente da barriga, dedos atravessando o corpo e palma para baixo
GUARD_PERNAS = dict(STANCE, hipL=14, kneeL=28, ankleL=12, hipR=22, kneeR=30, ankleR=8, abdL=20, abdR=16, lean=5, twist=10, head=-3)
GUARD = arms('guard', dict(GUARD_PERNAS, **G_HIP('L'), **G_FWD('R')),
             L=((0.04, -0.3, 1.04), norm(np.array([-0.95, -0.3, 0.0])), np.array([0.0, 0.0, -1.0])),
             R=((-0.52, -0.33, 1.3), norm(np.array([-0.1, -0.15, 0.98])), norm(np.array([-0.55, -0.83, 0.0]))))


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(GUARD)
    p.update(lean=GUARD['lean'] + 1.6 * s, head=GUARD['head'] - 1.0 * s, headYaw=4 * c, kneeL=GUARD['kneeL'] + 3 * s,
             kneeR=GUARD['kneeR'] + 3 * s, hipL=GUARD['hipL'] + 1.5 * s, hipR=GUARD['hipR'] + 1.5 * s,
             armL=GUARD['armL'] + 2 * s, armR=GUARD['armR'] + 1.5 * c, shrugL=-1.0 * s, shrugR=-1.0 * s, roll=1.2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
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
        p['abd' + sd] = 2.5
    p.update(armL=10 - 18 * c, armR=10 + 18 * c, downL=74, downR=74, elbowL=30 + 10 * max(0, -c), elbowR=30 + 10 * max(0, c), wristL=10, wristR=10,
             yaw=-5 * c, twist=7 * c, roll=-3 * s, side=1.5 * s, lean=5, head=-2, headYaw=-2 * c)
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
    p.update(armL=-40 * c + 12, armR=40 * c + 12, elbowL=84 - 14 * c, elbowR=84 + 14 * c, downL=78, downR=78, wristL=10, wristR=10,
             yaw=-8 * c, twist=12 * c, roll=-3.5 * s, side=2 * s, lean=13, head=-8, headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.028 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


def mirror_arm(p, src='R', dst='L'):
    return {n + dst: (-p[n + src] if n == 'twist' else p[n + src]) for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}


# ---- palm combo: right palm, left palm, twin palms
STEP_R = dict(STANCE, hipL=24, kneeL=34, ankleL=12, hipR=2, kneeR=12, ankleR=4, lean=12, twist=22, head=-6)
STEP_L = dict(STANCE, hipL=4, kneeL=14, ankleL=4, hipR=26, kneeR=36, ankleR=12, lean=12, twist=-22, head=-6)
P1_WIND = arms('p1_wind', dict(STANCE, twist=-14, lean=4, **G_HIP('R'), **G_FWD('L')),
               L=((0.13, -0.42, 1.32),) + VERT, R=((-0.17, 0.02, 1.02),) + CHAMBER)
P1_HIT = arms('p1_hit', dict(STEP_R, **G_FWD('R'), **G_HIP('L')),
              L=((0.17, 0.0, 1.02),) + CHAMBER, R=((-0.03, -0.62, 1.30),) + VERT)
P2_WIND = arms('p2_wind', dict(STANCE, twist=14, lean=4, **G_HIP('L'), **G_FWD('R')),
               L=((0.17, 0.02, 1.02),) + CHAMBER, R=((-0.13, -0.42, 1.32),) + VERT)
P2_HIT = arms('p2_hit', dict(STEP_L, **mirror_arm(P1_HIT), **G_HIP('R')),
              L=((0.03, -0.62, 1.30),) + VERT, R=((-0.17, 0.0, 1.02),) + CHAMBER)
SINK = dict(STANCE, hipL=34, hipR=34, kneeL=58, kneeR=58, ankleL=22, ankleR=22, abdL=14, abdR=14, lean=4, head=-4)
LUNGE = dict(hipL=46, kneeL=62, ankleL=18, hipR=-14, kneeR=10, ankleR=-6, abdL=8, abdR=6, lean=16, head=-8)
P3_WIND = arms('p3_wind', dict(SINK, **G_HIP('L'), **G_HIP('R')), L=((0.18, 0.04, 0.98),) + CHAMBER, R=((-0.18, 0.04, 0.98),) + CHAMBER)
P3_HIT = arms('p3_hit', dict(LUNGE, **mirror_arm(P1_HIT), **{n + 'R': P1_HIT[n + 'R'] for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}),
              L=((0.11, -0.57, 1.18),) + VERT, R=((-0.11, -0.57, 1.18),) + VERT)
PALM1 = [(0.0, GUARD), (0.22, P1_WIND), (0.40, P1_HIT), (0.58, P1_HIT), (1.0, GUARD)]
PALM2 = [(0.0, GUARD), (0.22, P2_WIND), (0.40, P2_HIT), (0.58, P2_HIT), (1.0, GUARD)]
PALM3 = [(0.0, GUARD), (0.30, P3_WIND), (0.44, P3_HIT), (0.64, P3_HIT), (1.0, GUARD)]


def palm1(body, t):
    return kpose(body, PALM1, t)


def palm2(body, t):
    return kpose(body, PALM2, t)


def palm3(body, t):
    return kpose(body, PALM3, t)


# ---- hundred palms: low horse stance, alternating palms at different heights
HORSE = dict(hipL=32, hipR=32, kneeL=56, kneeR=56, ankleL=20, ankleR=20, abdL=18, abdR=18, lean=10, head=-6)
FL_R = [arms('fl_r%d' % i, dict(HORSE, twist=12, **G_FWD('R'), **G_FWD('L')), R=(p,) + VERT,
             L=((0.10, -0.30, 1.22),) + VERT) for i, p in enumerate([(-0.05, -0.58, 1.30), (-0.12, -0.56, 1.12), (0.02, -0.60, 1.21)])]
FL_L = [arms('fl_l%d' % i, dict(HORSE, twist=-12, **mirror_arm(FL_R[i]), **G_FWD('R')), L=(p,) + VERT,
             R=((-0.10, -0.30, 1.22),) + VERT) for i, p in enumerate([(0.05, -0.58, 1.25), (0.12, -0.56, 1.08), (-0.02, -0.60, 1.33)])]
FL_T = [0.14 + 0.05 * k for k in range(15)]


def _flurry_keys():
    K = [(0.0, GUARD), (0.09, dict(FL_L[0], twist=-4))]
    for k, tk in enumerate(FL_T):
        K.append((tk, FL_R[k // 2 % 3] if k % 2 == 0 else FL_L[k // 2 % 3]))
    K.append((0.92, dict(HORSE, **{n: GUARD[n] for n in GUARD if n[:-1] in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')})))
    K.append((1.0, GUARD))
    return K


FLURRY = _flurry_keys()


def flurry(body, t):
    return kpose(body, FLURRY, t)


# ---- leaping palm: crouch, jump with the right palm raised, slam it flat on the ground
CROUCH = dict(hipL=60, hipR=60, kneeL=96, kneeR=96, ankleL=30, ankleR=30, abdL=8, abdR=8, lean=34, head=-12)
LP_CROUCH = arms('lp_crouch', dict(CROUCH, **G_HIP('L'), **G_HIP('R')),
                 L=((0.24, 0.20, 0.86), (0, 0.45, -0.89), None), R=((-0.24, 0.20, 0.86), (0, 0.45, -0.89), None))
LP_UP = arms('lp_up', dict(hipL=4, hipR=4, kneeL=8, kneeR=8, ankleL=-26, ankleR=-26, lean=2, head=-12, armR=170, downR=80, elbowR=10,
                           hz=0.0, **G_FWD('L')),
             L=((0.30, -0.42, 1.36), UP, FWD), R=((-0.13, -0.16, 1.97), UP, FWD))
LP_APEX = arms('lp_apex', dict(hipL=66, hipR=58, kneeL=98, kneeR=92, ankleL=10, ankleR=10, lean=10, head=-10, armR=175, downR=80,
                               elbowR=20, hz=0.0, **G_FWD('L')),
               L=((0.32, -0.38, 1.38), UP, FWD), R=((-0.10, -0.28, 1.92), UP, FWD))
SLAM = dict(hipL=80, hipR=72, kneeL=114, kneeR=110, ankleL=34, ankleR=32, abdL=22, abdR=22, lean=48, head=-24)
LP_SLAM = arms('lp_slam', dict(SLAM, armR=60, downR=70, elbowR=10, armL=-30, downL=60, elbowL=40),
               L=((0.38, 0.14, 0.98), None, None), R=((-0.08, -0.45, 0.50), FWD, -UP))
LEAP = [(0.0, GUARD), (0.16, LP_CROUCH), (0.27, LP_UP), (0.44, LP_APEX), (0.58, dict(LP_APEX, hipL=40, hipR=36, kneeL=46, kneeR=42)),
        (0.64, LP_SLAM), (0.80, LP_SLAM), (1.0, GUARD)]
LEAP_AIR = (0.27, 0.62)


def leap(body, t):
    a, b = LEAP_AIR
    lift = 0.0
    if a < t < b:
        u = (t - a) / (b - a)
        lift = 0.95 * math.sin(math.pi * u) * (1 - 0.2 * u)
    p = interp(LEAP, t)
    p['hz'] = body.plant(dict(WBASE, **p)) + lift
    return body.pose(p)


# ---- golden body: palms together, sink and gather, burst open
PRAYER = arms('gd_prayer', dict(STANCE, hipL=8, hipR=8, kneeL=12, kneeR=12, abdL=4, abdR=4, lean=4, head=14, neck=6,
                                **G_FWD('L'), **G_FWD('R')),
              L=((0.016, -0.26, 1.30), norm(np.array([0, -0.45, 0.89])), -LEFT), R=((-0.016, -0.26, 1.30), norm(np.array([0, -0.45, 0.89])), LEFT))
GATHER = arms('gd_gather', dict(SINK, abdL=20, abdR=20, hipL=40, hipR=40, kneeL=66, kneeR=66, head=20, neck=8, lean=6,
                                **{k: PRAYER[k] for k in PRAYER if k[:-1] in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}),
              L=((0.016, -0.26, 1.18), norm(np.array([0, -0.45, 0.89])), -LEFT), R=((-0.016, -0.26, 1.18), norm(np.array([0, -0.45, 0.89])), LEFT))
BURST = arms('gd_burst', dict(SINK, abdL=22, abdR=22, hipL=30, hipR=30, kneeL=48, kneeR=48, lean=-8, head=-14, neck=-4,
                              armL=8, downL=-4, elbowL=8, twistL=0, wristL=80, devL=0, armR=8, downR=-4, elbowR=8, twistR=0, wristR=80, devR=0),
             L=((0.68, -0.10, 1.47), UP, LEFT), R=((-0.68, -0.10, 1.47), UP, -LEFT))
GOLDEN = [(0.0, GUARD), (0.18, PRAYER), (0.30, PRAYER), (0.50, GATHER), (0.58, BURST), (0.78, BURST), (1.0, GUARD)]


def golden(body, t):
    return kpose(body, GOLDEN, t)


HIT_KEYS = [(0.0, GUARD), (0.24, dict(GUARD, lean=-12, head=-14, twist=10, kneeL=GUARD['kneeL'] + 10, kneeR=GUARD['kneeR'] + 10,
                                       armL=GUARD['armL'] - 24, armR=GUARD['armR'] - 18, elbowL=GUARD['elbowL'] + 20)), (1.0, GUARD)]
DIE_KEYS = [(0.00, GUARD),
            (0.16, dict(GUARD, lean=-16, head=-16, twist=-14, armL=-30, downL=48, elbowL=26, armR=-20, downR=56, elbowR=30,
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
    return kpose(body, DIE_KEYS, t, ground='skin')


CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True),
         ('Palm1', palm1, 15, False), ('Palm2', palm2, 15, False), ('Palm3', palm3, 22, False),
         ('Flurry', flurry, 42, False), ('Leap', leap, 36, False), ('Golden', golden, 48, False),
         ('Hit', hit, 14, False), ('Die', die, 40, False)]
_s = lambda frames, u: round(u * frames / 30.0, 3)
EVENTS = {'Palm1': {'hit_s': _s(15, 0.40), 'range_m': 1.9}, 'Palm2': {'hit_s': _s(15, 0.40), 'range_m': 1.9},
          'Palm3': {'hit_s': _s(22, 0.44), 'range_m': 2.3},
          'Flurry': {'hits_s': [_s(42, t) for t in FL_T], 'range_m': 2.2},
          'Leap': {'takeoff_s': _s(36, LEAP_AIR[0]), 'land_s': _s(36, 0.64), 'max_m': 6.5},
          'Golden': {'burst_s': _s(48, 0.58), 'dur_s': 12.0}}


# ---- ataque básico: jab de esquerda e direto de direita, curtos e sem a abertura das palmas
PUNHO_L = (FWD, -LEFT)   # dedos para a frente, palma virada para dentro (punho em pé)
PUNHO_R = (FWD, LEFT)
GUARD_L = ((0.12, -0.47, 1.30),) + VERT
GUARD_R = ((-0.04, -0.34, 1.18), norm(np.array([0, -0.5, 0.86])), norm(np.array([1.0, -0.45, 0.0])))
J_HIT = arms('jab_hit', dict(STANCE, twist=-16, lean=10, head=-5, hipL=24, kneeL=32, ankleL=10, **G_FWD('L'), **G_FWD('R')),
             L=((0.05, -0.72, 1.38),) + PUNHO_L, R=GUARD_R)
X_WIND = arms('cross_wind', dict(STANCE, twist=-12, lean=4, **G_FWD('L'), **G_HIP('R')), L=GUARD_L, R=((-0.17, -0.12, 1.22),) + PUNHO_R)
X_HIT = arms('cross_hit', dict(STEP_R, twist=26, **G_FWD('R'), **G_FWD('L')), L=((0.15, -0.30, 1.24),) + VERT,
             R=((-0.02, -0.74, 1.38),) + PUNHO_R)
BASIC1 = [(0.0, GUARD), (0.16, dict(GUARD, twist=6, lean=4)), (0.36, J_HIT), (0.52, J_HIT), (1.0, GUARD)]
BASIC2 = [(0.0, GUARD), (0.2, X_WIND), (0.4, X_HIT), (0.56, X_HIT), (1.0, GUARD)]


def basic1(body, t):
    return kpose(body, BASIC1, t)


def basic2(body, t):
    return kpose(body, BASIC2, t)


CLIPS = CLIPS + [('Basic1', basic1, 13, False), ('Basic2', basic2, 14, False)]
EVENTS = dict(EVENTS, Basic1={'hit_s': _s(13, 0.36)}, Basic2={'hit_s': _s(14, 0.40)})
