import bpy, bmesh, math, sys, random, addon_utils
from mathutils import Vector, Matrix, Euler
addon_utils.enable('cycles', default_set=True)

RES = 384
OUT = '/tmp/sam/out'
ONLY = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []

def srgb2lin(c):
    return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def hexc(h):
    h = h.lstrip('#'); return tuple(srgb2lin(int(h[i:i+2],16)/255) for i in (0,2,4))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 64
    try:
        s.cycles.use_denoising = True
    except Exception: pass
    s.render.resolution_x = RES; s.render.resolution_y = RES
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('W'); s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*hexc('#2a3f9a'), 1); bg.inputs[1].default_value = 0.7
    return s

MATS = {}
def mat(name, color=(0.8,0.8,0.8), rough=0.5, metal=0.0, emit=None, estr=0.0, alpha=1.0, spec=0.5):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if emit is not None and color is None:
        e = nt.nodes.new('ShaderNodeEmission')
        e.inputs[0].default_value = (*emit, 1); e.inputs[1].default_value = estr
        sh = e
    else:
        p = nt.nodes.new('ShaderNodeBsdfPrincipled')
        p.inputs['Base Color'].default_value = (*color, 1)
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        if emit is not None:
            p.inputs['Emission Color'].default_value = (*emit, 1)
            p.inputs['Emission Strength'].default_value = estr
        sh = p
    if alpha < 1.0:
        t = nt.nodes.new('ShaderNodeBsdfTransparent')
        mx = nt.nodes.new('ShaderNodeMixShader')
        mx.inputs[0].default_value = alpha
        nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(sh.outputs[0], mx.inputs[2])
        sh = mx
    nt.links.new(sh.outputs[0], out.inputs[0])
    MATS[name] = m
    return m

def emis(name, hexcol, strength, alpha=1.0):
    return mat(name, None, emit=hexc(hexcol), estr=strength, alpha=alpha)

GLOW = set()
def link(ob, glow=False):
    bpy.context.scene.collection.objects.link(ob)
    if glow: GLOW.add(ob.name)
    return ob

def mesh_obj(name, verts, faces, mats, mat_idx=None, glow=False, flat=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    for m in mats: me.materials.append(m)
    if mat_idx is not None:
        for i, p in enumerate(me.polygons): p.material_index = mat_idx[i]
    for p in me.polygons: p.use_smooth = not flat
    ob = bpy.data.objects.new(name, me)
    return link(ob, glow)

def ribbon(name, pts, widths, depth, mats, closed=False, glow=True, rim_offset=1):
    """2D centerline (u,v) in local XZ plane, extruded along Y by depth; mats[0]=faces, mats[1]=rim."""
    n = len(pts)
    P = [Vector((p[0], p[1])) for p in pts]
    L, R = [], []
    for i in range(n):
        if closed:
            a = P[(i-1) % n]; b = P[(i+1) % n]
            d1 = (P[i]-a).normalized(); d2 = (b-P[i]).normalized()
        else:
            d1 = (P[i]-P[i-1]).normalized() if i > 0 else (P[1]-P[0]).normalized()
            d2 = (P[i+1]-P[i]).normalized() if i < n-1 else d1
        n1 = Vector((-d1.y, d1.x)); n2 = Vector((-d2.y, d2.x))
        nm = (n1+n2); nm = nm.normalized() if nm.length > 1e-6 else n1
        k = 1.0/max(0.45, nm.dot(n1))
        w = widths[i]/2*k
        L.append(P[i]+nm*w); R.append(P[i]-nm*w)
    hd = depth/2
    verts = []
    for side in (-hd, hd):
        for q in L: verts.append((q.x, side, q.y))
        for q in R: verts.append((q.x, side, q.y))
    def vid(side, lr, i): return side*2*n + lr*n + i
    faces, mi = [], []
    segs = range(n) if closed else range(n-1)
    for i in segs:
        j = (i+1) % n
        # front (y=-hd, facing camera at -Y)
        faces.append((vid(0,0,i), vid(0,0,j), vid(0,1,j), vid(0,1,i))); mi.append(0)
        faces.append((vid(1,0,i), vid(1,1,i), vid(1,1,j), vid(1,0,j))); mi.append(0)
        # rims
        faces.append((vid(0,0,i), vid(1,0,i), vid(1,0,j), vid(0,0,j))); mi.append(rim_offset)
        faces.append((vid(0,1,i), vid(0,1,j), vid(1,1,j), vid(1,1,i))); mi.append(rim_offset)
    if not closed:
        for i in (0, n-1):
            faces.append((vid(0,0,i), vid(0,1,i), vid(1,1,i), vid(1,0,i))); mi.append(rim_offset)
    ob = mesh_obj(name, verts, faces, mats, mi, glow=glow)
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return ob

def bolt_pts(start, end, nseg, amp, seed, jag=0.5):
    rnd = random.Random(seed)
    s = Vector(start); e = Vector(end)
    d = e - s; nrm = Vector((-d.y, d.x)).normalized()
    pts = []
    for i in range(nseg+1):
        t = i/nseg
        off = 0.0 if i in (0, nseg) else amp*(1 if i % 2 else -1)*(0.6+jag*rnd.random())
        q = s + d*t + nrm*off
        pts.append((q.x, q.y))
    return pts

def bolt(name, start, end, nseg, amp, w0, w1, depth, seed, core='#ffffff', edge='#4a8cff', cs=3.0, es=1.6, alpha=1.0, halo=True, rim='#9fd6ff', loc=(0,0,0), rot=(0,0,0)):
    pts = bolt_pts(start, end, nseg, amp, seed)
    n = len(pts)
    ws = [w0 + (w1-w0)*i/(n-1) for i in range(n)]
    mc = emis(name+'_c', core, cs, alpha); mr = emis(name+'_r', rim, es*1.2, alpha)
    o = ribbon(name, pts, ws, depth, [mc, mr])
    o.location = loc; o.rotation_euler = rot
    objs = [o]
    if halo:
        me_ = emis(name+'_e', edge, es, alpha*0.9)
        h = ribbon(name+'_halo', pts, [w*2.1+0.02 for w in ws], depth*0.5, [me_, me_])
        h.location = (loc[0], loc[1]+depth*0.6+0.01, loc[2]); h.rotation_euler = rot
        objs.append(h)
    return objs

def spark(name, loc, size, hexcol='#e8f4ff', st=3.0, rot=None, glow=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=0, radius=size) if False else None
    # octahedron
    v = [(size,0,0),(-size,0,0),(0,size*0.6,0),(0,-size*0.6,0),(0,0,size*1.4),(0,0,-size*1.4)]
    f = [(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]
    bm.free()
    o = mesh_obj(name, v, f, [emis('sp_'+hexcol+str(st), hexcol, st)], glow=glow)
    o.location = loc
    r = random.Random(hash(name) & 0xffff)
    o.rotation_euler = rot if rot else (r.uniform(0,1), r.uniform(0,1), r.uniform(-0.8,0.8))
    return o

def cyl(name, r, h, n, m, loc=(0,0,0), rot=(0,0,0), sx=1.0, sy=1.0, r2=None, glow=False):
    r2 = r if r2 is None else r2
    verts = []
    for z, rr in ((-h/2, r), (h/2, r2)):
        for i in range(n):
            a = 2*math.pi*i/n + math.pi/n
            verts.append((rr*math.cos(a)*sx, rr*math.sin(a)*sy, z))
    faces = [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)]
    faces.append(tuple(reversed(range(n)))); faces.append(tuple(range(n, 2*n)))
    o = mesh_obj(name, verts, faces, [m], glow=glow)
    o.location = loc; o.rotation_euler = rot
    return o

def lathe(name, profile, n, mats_idx_fn, mats, loc=(0,0,0), rot=(0,0,0)):
    """profile: list of (r,z). faces between rings; caps."""
    verts = []
    for (rr, z) in profile:
        for i in range(n):
            a = 2*math.pi*i/n
            verts.append((rr*math.cos(a), rr*math.sin(a), z))
    faces, mi = [], []
    m = len(profile)
    for k in range(m-1):
        for i in range(n):
            j = (i+1) % n
            faces.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i)); mi.append(mats_idx_fn(k, i))
    faces.append(tuple(reversed(range(n)))); mi.append(mats_idx_fn(-1, 0))
    faces.append(tuple(range((m-1)*n, m*n))); mi.append(mats_idx_fn(-2, 0))
    o = mesh_obj(name, verts, faces, mats, mi)
    o.location = loc; o.rotation_euler = rot
    return o

BOLT_SHAPE = [(-0.05, 1.0), (0.36, 1.0), (0.09, 0.2), (0.40, 0.2), (-0.26, -1.0), (-0.03, -0.12), (-0.33, -0.12)]
def thunderbolt(name, size=1.0, depth=0.16, bev=0.05, loc=(0,0,0), rot=(0,0,0), shape=None, front='#e8f4ff', bevc='#9fd6ff', side='#4a8cff', fs=0.62, bs=0.55, ss=0.75, alpha=1.0, glow=True, sx=1.0):
    shape = shape or BOLT_SHAPE
    bm = bmesh.new()
    vs = [bm.verts.new((x*size*sx, -depth/2, z*size)) for x, z in shape]
    f = bm.faces.new(vs)
    bm.normal_update()
    if f.normal.y > 0: f.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    nv = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=nv, vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # bevel the front perimeter edges -> facets
    fe = [e for e in bm.edges if all(abs(v.co.y + depth/2) < 1e-6 for v in e.verts)]
    if bev > 0:
        bmesh.ops.bevel(bm, geom=fe, offset=bev, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in (mat(name+'_f', tuple(c*0.55 for c in hexc(front)), rough=0.5, emit=hexc(front), estr=fs, alpha=alpha),
              mat(name+'_b', tuple(c*0.6 for c in hexc(bevc)), rough=0.4, emit=hexc(bevc), estr=bs, alpha=alpha),
              mat(name+'_s', tuple(c*0.5 for c in hexc(side)), rough=0.5, emit=hexc(side), estr=ss, alpha=alpha)):
        me.materials.append(m)
    for p in me.polygons:
        ny = p.normal.y
        p.material_index = 0 if abs(ny) > 0.97 else (1 if ny < -0.2 else 2)
        p.use_smooth = False
    o = bpy.data.objects.new(name, me); link(o, glow)
    o.location = loc; o.rotation_euler = rot
    return o

# ---------------- katana ----------------
def katana_mats():
    return dict(
        steel=mat('steel', hexc('#c9d3e0'), rough=0.32, metal=0.35),
        hamon=mat('hamon', hexc('#eef4fb'), rough=0.25, metal=0.2),
        gold=mat('gold', hexc('#e0a93a'), rough=0.35, metal=0.85),
        red=mat('redlac', hexc('#b3141c'), rough=0.45, metal=0.0),
        dark=mat('ito', hexc('#1b1d2e'), rough=0.7),
        tsuba=mat('tsuba', hexc('#2a2a33'), rough=0.45, metal=0.6),
    )

def katana(prefix, L=1.45, sheathed=False, gap=0.0, blade_glow=None):
    M = katana_mats()
    parts = []
    curve = lambda t: -0.10*t*t
    # blade
    secs = 9
    verts, faces, mi = [], [], []
    for k in range(secs):
        t = k/(secs-1)*0.93
        z = 0.06 + t*L
        w = 0.14 - 0.035*t
        th = 0.03 - 0.01*t
        x0 = curve(t)
        verts += [(x0 + w/2, 0, z), (x0 - w*0.05, -th, z), (x0 - w/2, 0, z), (x0 - w*0.05, th, z)]
    tipz = 0.06 + L; tip = (curve(1.0) - 0.04, 0, tipz)
    verts.append(tip); ti = len(verts)-1
    for k in range(secs-1):
        for i in range(4):
            j = (i+1) % 4
            faces.append((k*4+i, k*4+j, (k+1)*4+j, (k+1)*4+i))
            mi.append(1 if i in (0, 3) else 0)   # edge-side facets brighter
    base = (secs-1)*4
    for i in range(4):
        faces.append((base+i, base+(i+1)%4, ti)); mi.append(1 if i in (0,3) else 0)
    faces.append((3, 2, 1, 0)); mi.append(0)
    if not sheathed:
        bm_ = blade_glow
        mats = [M['steel'], M['hamon']]
        b = mesh_obj(prefix+'_blade', verts, faces, mats, mi)
        parts.append(b)
    else:
        # saya: octagonal oval tube along the blade curve
        n = 8; sv, sf = [], []
        ks = 10
        z0 = 0.06 + gap
        for k in range(ks):
            t = k/(ks-1)
            z = z0 + t*(L+0.05-gap)
            x0 = curve(t*0.98) - 0.005
            rx, ry = 0.078 - 0.012*t, 0.05 - 0.008*t
            for i in range(n):
                a = 2*math.pi*i/n + math.pi/n
                sv.append((x0 + rx*math.cos(a), ry*math.sin(a), z))
        for k in range(ks-1):
            for i in range(n):
                j = (i+1) % n
                sf.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
        sf.append(tuple(reversed(range(n)))); sf.append(tuple(range((ks-1)*n, ks*n)))
        parts.append(mesh_obj(prefix+'_saya', sv, sf, [M['red']]))
        # koiguchi, kurikata band, kojiri
        parts.append(cyl(prefix+'_koi', 0.084, 0.045, 8, M['gold'], loc=(curve(0)-0.005, 0, z0+0.02), sy=0.66))
        parts.append(cyl(prefix+'_band', 0.08, 0.035, 8, M['gold'], loc=(curve(0.28)-0.005, 0, z0+0.28*(L-gap)), sy=0.66))
        tk = 0.97
        parts.append(cyl(prefix+'_kojiri', 0.07, 0.08, 8, M['gold'], loc=(curve(tk)-0.005, 0, z0+tk*(L+0.05-gap)), sy=0.66, r2=0.05))
        if gap > 0:
            mats = [M['steel'], M['hamon']]
            vv = [v for v in verts]
            # only the visible bit of the blade between habaki and saya
            b = mesh_obj(prefix+'_blade', verts, faces, mats, mi)
            parts.append(b)
    # habaki
    parts.append(cyl(prefix+'_habaki', 0.07, 0.07, 6, M['gold'], loc=(0, 0, 0.03), sy=0.55))
    # tsuba (octagon, slightly oval) + seppa
    parts.append(cyl(prefix+'_tsuba', 0.15, 0.032, 8, M['tsuba'], loc=(0, 0, -0.012), sx=1.12))
    parts.append(cyl(prefix+'_tsubarim', 0.158, 0.02, 8, M['gold'], loc=(0, 0, -0.012), sx=1.12))
    # fuchi
    parts.append(cyl(prefix+'_fuchi', 0.064, 0.05, 6, M['gold'], loc=(0.004, 0, -0.055), sy=0.75))
    # tsuka: alternating wraps
    hl = 0.52; nb = 9
    for k in range(nb):
        z = -0.08 - (k+0.5)*hl/nb
        t = (k+0.5)/nb
        xo = 0.01*t
        parts.append(cyl(prefix+f'_tsr{k}', 0.054, hl/nb*1.02, 6, M['red'], loc=(xo, 0, z), sy=0.72))
        parts.append(cyl(prefix+f'_tsd{k}', 0.06, hl/nb*0.45, 6, M['dark'], loc=(xo, 0, z), sy=0.78, rot=(0, 0, 0.5*(k%2))))
    parts.append(cyl(prefix+'_kashira', 0.062, 0.05, 6, M['gold'], loc=(0.012, 0, -0.08-hl-0.02), sy=0.75, r2=0.05))
    root = bpy.data.objects.new(prefix+'_root', None); link(root)
    for p in parts: p.parent = root
    return root

# ---------------- scene setup ----------------
def camera(scale=2.4, tilt=0.0, target=(0,0,0)):
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = scale
    c = bpy.data.objects.new('cam', cd); link(c)
    a = math.radians(tilt); d = 12
    c.location = (target[0], target[1]-d*math.cos(a), target[2]+d*math.sin(a))
    c.rotation_euler = (math.radians(90)-a, 0, 0)
    bpy.context.scene.camera = c
    cd.clip_end = 50

def lights(rim='#6fb4ff', rim_str=6.0, key=3.2, keycol='#fff1e0', rim2=None):
    def sun(name, rot, col, en, ang=0.2):
        ld = bpy.data.lights.new(name, 'SUN'); ld.energy = en; ld.color = hexc(col); ld.angle = ang
        o = bpy.data.objects.new(name, ld); o.rotation_euler = [math.radians(x) for x in rot]; link(o)
    sun('key', (55, 0, -35), keycol, key)        # from upper-left-front
    sun('fill', (70, 0, 60), '#8aa8ff', 0.9)      # from right
    sun('rim', (-60, 0, 20), rim, rim_str)        # from behind/top
    if rim2: sun('rim2', (-70, 0, -150), rim2[0], rim2[1])

def render(name):
    s = bpy.context.scene
    s.cycles.samples = 64
    s.render.filepath = f'{OUT}/{name}_beauty.png'
    bpy.ops.render.render(write_still=True)
    # glow pass: hold out everything non-emissive
    for o in s.objects:
        if o.type == 'MESH' and o.name not in GLOW: o.is_holdout = True
    s.cycles.samples = 24
    s.render.filepath = f'{OUT}/{name}_glow.png'
    bpy.ops.render.render(write_still=True)

def place(root, loc, rot):
    root.location = loc; root.rotation_euler = rot

# ---------------- icons ----------------
def crescent(name, cx, cz, R, a0, a1, wmax, N=32, y=0.3, col='#6fb0ff', st=1.2, core='#ffffff', cst=3.0, skew=0.5):
    def arcpts(RR): return [(cx + RR*math.cos(a0+(a1-a0)*i/(N-1)), cz + RR*math.sin(a0+(a1-a0)*i/(N-1))) for i in range(N)]
    prof = [math.sin(math.pi*i/(N-1))**0.9 * ((1-skew)+skew*i/(N-1)) for i in range(N)]
    o1 = ribbon(name, arcpts(R), [wmax*p+0.003 for p in prof], 0.02, [emis(name+'a', col, st)]*2); o1.location = (0, y, 0)
    o2 = ribbon(name+'c', arcpts(R+wmax*0.22), [wmax*0.45*p for p in prof], 0.02, [emis(name+'b', core, cst)]*2); o2.location = (0, y-0.05, 0)

def icon_q():
    reset(); MATS.clear(); GLOW.clear()
    camera(2.3)
    lights()
    k = katana('k')
    k.scale = (1.06,)*3
    k.rotation_euler = Euler((math.radians(-14), math.radians(46), math.radians(-25)), 'XYZ')
    k.location = (-0.36, -0.3, -0.4)
    crescent('arc', 0.0, 0.0, 0.74, math.radians(172), math.radians(-40), 0.27)
    bolt('b1', (0, 0), (0.26, -0.12), 3, 0.05, 0.05, 0.0, 0.02, 3, loc=(0.56, 0.2, -0.56), halo=True)
    bolt('b2', (0, 0), (-0.2, 0.24), 3, 0.045, 0.045, 0.0, 0.02, 7, loc=(-0.8, 0.2, 0.12))
    bolt('b3', (0, 0), (0.16, 0.26), 3, 0.04, 0.04, 0.0, 0.02, 11, loc=(0.36, 0.2, 0.66))
    for i, (x, z, s) in enumerate([(0.82, 0.5, 0.026), (0.94, 0.25, 0.018), (0.68, 0.86, 0.018), (-0.62, 0.7, 0.02), (0.9, -0.32, 0.018), (-0.95, -0.25, 0.015)]):
        spark(f'sp{i}', (x, 0.1, z), s)
    render('q')

def icon_w():
    reset(); MATS.clear(); GLOW.clear()
    camera(2.3)
    lights()
    R0 = math.radians(-58)
    for j, (x, z, sz, al, col) in enumerate([(-0.62, -0.2, 0.44, 0.22, '#3d6fe0'), (-0.25, -0.08, 0.5, 0.38, '#6aa2ff')]):
        thunderbolt(f'ghost{j}', size=sz, depth=0.05, bev=0.0, loc=(x, 0.5+0.2*(1-j), z), rot=(0, R0, 0),
                    front=col, bevc=col, side=col, fs=0.9, bs=0.9, ss=0.7, alpha=al)
    thunderbolt('main', size=0.58, depth=0.18, bev=0.055, loc=(0.25, -0.1, 0.08), rot=(math.radians(10), R0, math.radians(-22)))
    for i, (x0, z0, ln) in enumerate([(-1.0, 0.42, 0.55), (-1.02, 0.12, 0.75), (-1.0, -0.5, 0.5), (-0.85, -0.74, 0.4), (-0.9, 0.66, 0.3)]):
        pts = [(x0, z0), (x0+ln, z0+ln*0.2)]
        o = ribbon(f'ml{i}', pts, [0.0, 0.03], 0.01, [emis('mlc', '#cfe6ff', 1.4)]*2)
        o.location = (0, 0.7, 0)
    for i, (x, z, s_) in enumerate([(0.9, 0.62, 0.024), (0.66, 0.86, 0.017), (0.95, 0.12, 0.016), (0.4, 0.88, 0.015), (0.82, -0.5, 0.018)]):
        spark(f'sp{i}', (x, 0.1, z), s_)
    bolt('s1', (0, 0), (0.2, -0.12), 3, 0.04, 0.04, 0.0, 0.02, 4, loc=(0.74, 0.2, 0.36))
    bolt('s2', (0, 0), (0.18, 0.08), 3, 0.035, 0.035, 0.0, 0.02, 9, loc=(0.7, 0.2, -0.28))
    render('w')

def icon_e():
    reset(); MATS.clear(); GLOW.clear()
    camera(2.3, tilt=30, target=(0, 0, -0.17))
    lights(rim_str=5.0)
    M = katana_mats()
    head = mat('head', hexc('#efe3c6'), rough=0.6)
    prof = [(0.40, -0.25), (0.44, -0.16), (0.47, -0.05), (0.47, 0.05), (0.44, 0.16), (0.40, 0.25)]
    zc = -0.42
    lathe('drum', prof, 16, lambda k, i: 1 if k < 0 else 0, [M['red'], head], loc=(0, 0, zc))
    for zz in (-0.25, 0.25):
        cyl('rim'+str(zz), 0.415, 0.05, 16, M['dark'], loc=(0, 0, zc+zz))
        for i in range(16):
            a = 2*math.pi*i/16
            cyl(f'tack{zz}_{i}', 0.022, 0.02, 6, M['gold'], loc=(0.43*math.cos(a), 0.43*math.sin(a), zc+zz-0.06*(1 if zz > 0 else -1)), rot=(math.pi/2, 0, a+math.pi/2))
    cyl('headtop', 0.4, 0.012, 16, head, loc=(0, 0, zc+0.281))
    cyl('band', 0.475, 0.05, 16, M['gold'], loc=(0, 0, zc))
    for j in range(3):
        a0 = 2*math.pi*j/3
        pts = [(0.2*math.cos(a0+t*1.7), 0.2*math.sin(a0+t*1.7)) for t in [i/8 for i in range(9)]]
        o = ribbon(f'tomoe{j}', pts, [0.08*(1-i/8)+0.012 for i in range(9)], 0.01, [mat('tomoe', hexc('#1c3a9a'), rough=0.6)]*2, glow=False)
        o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, 0, zc+0.29)
    gz = zc - 0.27
    def ring(name, R, w, col, st, al=1.0, seg=48, dz=0.0):
        pts = [(R*math.cos(2*math.pi*i/seg), R*math.sin(2*math.pi*i/seg)) for i in range(seg)]
        o = ribbon(name, pts, [w]*seg, 0.015, [emis(name+'m', col, st, al)]*2, closed=True)
        o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, 0, gz+dz)
    ring('r1', 1.0, 0.075, '#6fb0ff', 1.3)
    ring('r1c', 1.0, 0.028, '#ffffff', 2.6, dz=0.006)
    ring('r2', 0.74, 0.03, '#4a8cff', 1.2, al=0.85)
    for i in range(12):
        a = 2*math.pi*i/12 + 0.13
        pts = [(0.8*math.cos(a), 0.8*math.sin(a)), (0.92*math.cos(a), 0.92*math.sin(a))]
        o = ribbon(f'tick{i}', pts, [0.055, 0.02], 0.01, [emis('tk', '#9fd6ff', 1.4)]*2)
        o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, 0, gz)
    top = zc + 0.26
    thunderbolt('up0', size=0.46, depth=0.12, bev=0.045, loc=(0.0, 0.25, top+0.5), rot=(0, math.pi, 0))
    bolt('up1', (0, 0), (-0.55, 0.62), 4, 0.06, 0.1, 0.0, 0.06, 32, cs=2.2, es=1.2, loc=(-0.2, 0.05, top-0.02))
    bolt('up2', (0, 0), (0.56, 0.6), 4, 0.06, 0.1, 0.0, 0.06, 37, cs=2.2, es=1.2, loc=(0.2, 0.05, top-0.02))
    for i, (x, z, s) in enumerate([(-0.85, 0.45, 0.024), (0.88, 0.5, 0.024), (-0.5, 0.92, 0.018), (0.55, 0.95, 0.02), (-1.0, 0.05, 0.016), (1.0, 0.0, 0.016)]):
        spark(f'sp{i}', (x, 0.2, z), s)
    render('e')

def icon_r():
    reset(); MATS.clear(); GLOW.clear()
    camera(2.3)
    lights(rim='#ffc65a', rim_str=7.0, rim2=('#7fc0ff', 4.0))
    def ring(name, R, w, col, st, y, seg=56, al=1.0):
        pts = [(R*math.cos(2*math.pi*i/seg), R*math.sin(2*math.pi*i/seg)) for i in range(seg)]
        o = ribbon(name, pts, [w]*seg, 0.01, [emis(name+'m', col, st, al)]*2, closed=True)
        o.location = (0, y, 0.0)
    ring('halo', 0.92, 0.055, '#ffc84a', 1.5, 1.2)
    ring('haloc', 0.92, 0.02, '#fff3c4', 2.4, 1.15)
    ring('halo2', 0.76, 0.022, '#ffb43a', 1.2, 1.2, al=0.8)
    # big bolt striking down behind the sword
    thunderbolt('big', size=0.95, depth=0.16, bev=0.06, loc=(0.02, 0.5, 0.02), rot=(0, math.radians(-6), 0), sx=0.95, side='#ffb43a', ss=0.9, bevc='#fff0c0', bs=0.6)
    k = katana('k', sheathed=True, gap=0.14)
    k.scale = (0.96,)*3
    k.rotation_euler = Euler((math.radians(-12), math.radians(-42), math.radians(22)), 'XYZ')
    k.location = (0.33, -0.3, -0.44)
    bolt('fork1', (0, 0), (-0.42, 0.22), 3, 0.05, 0.06, 0.0, 0.04, 78, loc=(-0.25, -0.6, 0.12))
    bolt('fork2', (0, 0), (0.42, -0.2), 3, 0.05, 0.06, 0.0, 0.04, 79, loc=(0.25, -0.6, -0.15))
    for i, (x, z, s, c) in enumerate([(-0.82, 0.72, 0.028, '#ffe08a'), (0.8, 0.78, 0.024, '#ffe08a'), (-0.98, -0.3, 0.02, '#e8f4ff'), (0.98, -0.15, 0.02, '#ffe08a'), (0.55, 1.0, 0.017, '#e8f4ff'), (-0.6, -0.95, 0.02, '#ffe08a'), (0.75, -0.9, 0.016, '#e8f4ff')]):
        spark(f'sp{i}', (x, -0.7, z), s, hexcol=c)
    render('r')

for nm, fn in (('q', icon_q), ('w', icon_w), ('e', icon_e), ('r', icon_r)):
    if not ONLY or nm in ONLY: fn()
print('DONE')
