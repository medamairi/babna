"""Sahara (SG16) page edges: an oasis grove of date palms, a small white domed kiosk (qubba), shrubs, grasses,
stones and a clay jar, modelled in Blender and rendered on a transparent background. figure_wc.py then paints it
as a watercolour cut-out (Mohamed's reference, Dec 9: palm groves and a white kiosk cropped by the page edge).

Run: python3 sahara_grove.py <l|r> <out.png> [scale]   (env SAMPLES, default 64)
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix

SIDE = sys.argv[1] if len(sys.argv) > 1 else "l"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/grove.png"
SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
rnd = random.Random(7 if SIDE == "l" else 11)


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = int(os.environ.get("SAMPLES", 64))
sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.resolution_x, sc.render.resolution_y = int(760 * SCALE), int(1400 * SCALE)
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F2ECE2")
world.node_tree.nodes["Background"].inputs[1].default_value = 0.9


def link(o):
    bpy.context.collection.objects.link(o)
    return o


def mat(name, hexes, rough=0.7, scale=6.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    if len(hexes) == 1:
        b.inputs["Base Color"].default_value = srgb(hexes[0])
        return m
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].color = srgb(hexes[0])
    r.color_ramp.elements[1].color = srgb(hexes[1])
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    return m


TRUNK = mat("trunk", ["#7A6449", "#A38B67"], 0.9, 30)
FROND = mat("frond", ["#6F8452", "#AEB98A"], 0.6, 3)
FROND2 = mat("frond2", ["#7D8C5C", "#BFC49A"], 0.6, 3)
WHITE = mat("white", ["#EDE2CE", "#FAF5EA"], 0.8, 4)
SHRUB = mat("shrub", ["#5E7748", "#9FB07A"], 0.7, 5)
AGAVE = mat("agave", ["#7F978C", "#B5C3B2"], 0.6, 4)
GRASS = mat("grass", ["#8E9A5A", "#C8C08A"], 0.7, 4)
STONE = mat("stone", ["#C9B597", "#E6D9C2"], 0.9, 8)
CLAY = mat("clay", ["#C7A27A", "#DDBF97"], 0.8, 5)
DATES = mat("dates", ["#B5652C", "#D88B3E"], 0.5, 20)
FLOWER = mat("flower", ["#F3EEE4"], 0.6)


def mesh_obj(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(m)
    return o


def palm(base, height, lean, n_fronds=18, frond_len=1.5):
    """A date palm: a gently curved ringed trunk and a crown of arching pinnate fronds with date clusters."""
    lx, ly = lean
    pts = []
    for i in range(30):
        t = i / 29
        pts.append(Vector((base[0] + lx * t ** 1.6, base[1] + ly * t ** 1.6, base[2] + height * t)))
    bm = bmesh.new()
    seg = 14
    rings = []
    for i, p in enumerate(pts):
        t = i / (len(pts) - 1)
        r = 0.13 * (1 - 0.35 * t) * (1.25 if i == 0 else 1)
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            rr = r * (1 + 0.06 * math.sin(a * 3 + i))
            ring.append(bm.verts.new((p.x + rr * math.cos(a), p.y + rr * math.sin(a), p.z)))
        rings.append(ring)
    for a_, b_ in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a_[k], a_[(k + 1) % seg], b_[(k + 1) % seg], b_[k]))
    tr = mesh_obj("trunk", bm, TRUNK)
    # leaf-base scars: a stack of short rough cones along the trunk
    for i in range(3, len(pts) - 1, 1):
        t = i / (len(pts) - 1)
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.15 * (1 - 0.35 * t), radius2=0.11 * (1 - 0.35 * t),
                                        depth=height / 30 * 0.9, location=pts[i])
        c = bpy.context.object
        c.rotation_euler = (rnd.uniform(-.06, .06), rnd.uniform(-.06, .06), rnd.uniform(0, 6))
        c.data.materials.append(TRUNK)
    top = pts[-1]
    bm = bmesh.new()
    for f in range(n_fronds):
        az = 2 * math.pi * f / n_fronds + rnd.uniform(-0.15, 0.15)
        up = rnd.uniform(0.1, 0.8) if f % 2 else rnd.uniform(-0.7, 0.1)
        L = frond_len * rnd.uniform(0.8, 1.1)
        d = Vector((math.cos(az), math.sin(az), 0))
        side = Vector((-math.sin(az), math.cos(az), 0))
        prev = None
        steps = 26
        for s in range(steps + 1):
            t = s / steps
            # rachis: rises, then arches over and droops
            p = top + d * (L * t) + Vector((0, 0, L * (up * t - (0.55 + 0.3 * (1 - up)) * t * t)))
            nxt = top + d * (L * min(1, t + 0.04)) + Vector((0, 0, L * (up * min(1, t + .04) - (0.55 + 0.3 * (1 - up)) * min(1, t + .04) ** 2)))
            tang = (nxt - p).normalized()
            if s == 0 or s % 1:
                continue
            ll = 0.36 * L * math.sin(math.pi * (0.12 + 0.88 * t)) * (1 - 0.3 * t)
            for sg in (-1, 1):
                for k in (0, 1):  # two leaflets per side, in a V
                    dirn = (side * sg * 0.7 + tang * 0.6 + Vector((0, 0, 0.1 if k else -0.75))).normalized()
                    tip = p + dirn * ll * rnd.uniform(0.85, 1.05)
                    w = 0.012 + 0.008 * (1 - t)
                    off = tang * w
                    v1 = bm.verts.new(p - off)
                    v2 = bm.verts.new(p + off)
                    mid = (p + tip) / 2 + Vector((0, 0, -0.04 * ll))
                    v3 = bm.verts.new(mid + off * 0.9)
                    v4 = bm.verts.new(tip)
                    v5 = bm.verts.new(mid - off * 0.9)
                    bm.faces.new((v1, v2, v3, v4, v5))
            prev = p
    fr = mesh_obj("fronds", bm, FROND if rnd.random() < 0.6 else FROND2, smooth=False)
    sol = fr.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.006
    # date clusters under the crown
    for k in range(rnd.randint(2, 4)):
        az = rnd.uniform(0, 6.28)
        cpos = top + Vector((0.16 * math.cos(az), 0.16 * math.sin(az), -0.25))
        for j in range(26):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.028,
                                                 location=cpos + Vector((rnd.gauss(0, .06), rnd.gauss(0, .06), -abs(rnd.gauss(0, .14)))))
            bpy.context.object.data.materials.append(DATES)


def kiosk(loc, s=1.0, turn=0.6):
    before = set(bpy.data.objects)
    _kiosk((0, 0, 0), s)
    for o in set(bpy.data.objects) - before:
        o.location = Matrix.Rotation(turn, 3, "Z") @ o.location + Vector(loc)
        o.rotation_euler.z += turn


def _kiosk(loc, s=1.0):
    """A small whitewashed qubba: square base with horseshoe-arched openings, a drum and a dome with a finial."""
    x, y, z = loc
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + 0.55 * s))
    body = bpy.context.object
    body.scale = (1.0 * s, 1.0 * s, 1.1 * s)
    bpy.ops.object.transform_apply(scale=True)
    for ax in (0, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.3 * s, depth=1.6 * s,
                                            location=(x, y, z + 0.72 * s))
        cyl = bpy.context.object
        cyl.rotation_euler = (math.pi / 2, 0, 0) if ax == 0 else (0, math.pi / 2, 0)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + 0.36 * s))
        bx = bpy.context.object
        bx.scale = (0.5 * s, 1.6 * s, 0.72 * s) if ax == 0 else (1.6 * s, 0.5 * s, 0.72 * s)
        for cut in (cyl, bx):
            md = body.modifiers.new("b", "BOOLEAN")
            md.object = cut
            md.operation = "DIFFERENCE"
            bpy.context.view_layer.objects.active = body
            bpy.ops.object.modifier_apply(modifier=md.name)
            bpy.data.objects.remove(cut)
    # hollow it so the arches look through
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + 0.5 * s))
    inner = bpy.context.object
    inner.scale = (0.8 * s, 0.8 * s, 0.98 * s)
    md = body.modifiers.new("b", "BOOLEAN")
    md.object = inner
    md.operation = "DIFFERENCE"
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(inner)
    bv = body.modifiers.new("bv", "BEVEL")
    bv.width = 0.015 * s
    bv.segments = 2
    body.data.materials.append(WHITE)
    # cornice, drum, dome, finial
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + 1.13 * s))
    c = bpy.context.object
    c.scale = (1.1 * s, 1.1 * s, 0.07 * s)
    c.data.materials.append(WHITE)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.42 * s, depth=0.16 * s, location=(x, y, z + 1.24 * s))
    bpy.context.object.data.materials.append(WHITE)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.43 * s, location=(x, y, z + 1.32 * s))
    d = bpy.context.object
    d.scale = (1, 1, 1.12)
    d.data.materials.append(WHITE)
    for p in d.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.012 * s, depth=0.22 * s, location=(x, y, z + 1.88 * s))
    bpy.context.object.data.materials.append(CLAY)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03 * s, location=(x, y, z + 1.84 * s))
    bpy.context.object.data.materials.append(CLAY)
    # step
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + 0.03 * s))
    st = bpy.context.object
    st.scale = (1.2 * s, 1.2 * s, 0.06 * s)
    st.data.materials.append(WHITE)


def shrub(loc, r=0.35, n=260, m=SHRUB, flowers=0):
    bm = bmesh.new()
    for i in range(n):
        u, v = rnd.random(), rnd.random()
        th, ph = 2 * math.pi * u, math.acos(1 - 1.0 * v)  # upper hemisphere
        c = Vector(loc) + Vector((r * math.sin(ph) * math.cos(th), r * math.sin(ph) * math.sin(th) * 0.8, r * 0.9 * math.cos(ph)))
        dirn = (c - Vector(loc)).normalized() + Vector((rnd.gauss(0, .3), rnd.gauss(0, .3), 0.4))
        dirn.normalize()
        L = rnd.uniform(0.09, 0.16) * r / 0.35
        side = dirn.cross(Vector((0, 0, 1)))
        if side.length < 1e-3:
            side = Vector((1, 0, 0))
        side = side.normalized() * 0.025 * r / 0.35
        base = c - dirn * L * 0.3
        tip = c + dirn * L
        mid = (base + tip) / 2
        bm.faces.new((bm.verts.new(base), bm.verts.new(mid + side), bm.verts.new(tip), bm.verts.new(mid - side)))
    o = mesh_obj("shrub", bm, m, smooth=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.004
    for i in range(flowers):
        th = rnd.uniform(0, 6.28)
        p = Vector(loc) + Vector((r * 0.8 * math.cos(th), r * 0.6 * math.sin(th) - 0.1, rnd.uniform(0.2, 0.9) * r))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.035, location=p)
        bpy.context.object.scale = (1, 1, 0.5)
        bpy.context.object.data.materials.append(FLOWER)


def grass(loc, n=70, h=0.55, spread=0.25, m=GRASS):
    bm = bmesh.new()
    for i in range(n):
        b = Vector(loc) + Vector((rnd.gauss(0, spread * .4), rnd.gauss(0, spread * .3), 0))
        a = rnd.uniform(0, 6.28)
        tilt = rnd.uniform(0.1, 0.7)
        L = h * rnd.uniform(0.5, 1.1)
        d = Vector((math.cos(a) * tilt, math.sin(a) * tilt * 0.6, 1)).normalized()
        side = Vector((-math.sin(a), math.cos(a), 0)) * 0.012
        mid = b + d * L * 0.5 + Vector((math.cos(a), math.sin(a), 0)) * L * 0.1 * tilt
        tip = b + d * L + Vector((math.cos(a), math.sin(a), -0.3)) * L * 0.25 * tilt
        bm.faces.new((bm.verts.new(b - side), bm.verts.new(b + side), bm.verts.new(mid + side * .7), bm.verts.new(tip),
                      bm.verts.new(mid - side * .7)))
    o = mesh_obj("grass", bm, m, smooth=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.003


def agave(loc, r=0.5, n=22):
    bm = bmesh.new()
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-.2, .2)
        tilt = rnd.uniform(0.25, 1.2)
        L = r * rnd.uniform(0.7, 1.1) * (1.1 - 0.3 * tilt)
        d = Vector((math.cos(a) * tilt, math.sin(a) * tilt, 1)).normalized()
        side = Vector((-math.sin(a), math.cos(a), 0)) * 0.05 * r
        b = Vector(loc)
        mid = b + d * L * 0.45
        tip = b + d * L + Vector((math.cos(a), math.sin(a), -0.2)) * 0.2 * L * tilt
        bm.faces.new((bm.verts.new(b - side * .6), bm.verts.new(mid + side), bm.verts.new(tip), bm.verts.new(mid - side)))
    o = mesh_obj("agave", bm, AGAVE, smooth=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.01


def stone(loc, r):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=loc)
    o = bpy.context.object
    o.scale = (rnd.uniform(1, 1.5), rnd.uniform(.8, 1.1), rnd.uniform(.45, .7))
    for v in o.data.vertices:
        v.co *= 1 + rnd.uniform(-.12, .12)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(STONE)


def jar(loc, s=1.0):
    prof = [(0, .1), (.02, .13), (.12, .2), (.25, .22), (.38, .19), (.46, .13), (.5, .11), (.53, .13), (.55, .13)]
    bm = bmesh.new()
    seg = 40
    rings = []
    for z, r in prof:
        rings.append([bm.verts.new((loc[0] + s * r * math.cos(2 * math.pi * k / seg), loc[1] + s * r * math.sin(2 * math.pi * k / seg),
                                    loc[2] + s * z)) for k in range(seg)])
    for a_, b_ in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a_[k], a_[(k + 1) % seg], b_[(k + 1) % seg], b_[k]))
    bm.faces.new(list(reversed(rings[0])))
    mesh_obj("jar", bm, CLAY)


if SIDE == "l":
    # tall palms behind, the kiosk at the foot, a flowering shrub and grasses in front
    palm((-0.2, 0.9, 0), 5.6, (0.5, 0.0), 20, 1.6)
    palm((0.75, 1.5, 0), 4.3, (-0.3, 0.1), 18, 1.4)
    palm((-0.75, 1.6, 0), 3.2, (-0.2, 0), 16, 1.2)
    kiosk((0.15, 0.2, 0), 1.3)
    shrub((0.95, -0.2, 0), 0.5, 380, flowers=16)
    shrub((-0.8, -0.3, 0), 0.42, 300, flowers=8)
    agave((-0.35, -0.75, 0), 0.55)
    agave((1.25, -0.6, 0), 0.4)
    grass((-1.1, -0.5, 0), 50, 1.1, 0.3)
    grass((0.45, -0.6, 0), 80, 0.9, 0.4)
    grass((-0.55, -0.7, 0), 60, 0.6)
    for p, r in [((0.2, -0.75, 0.03), 0.09), ((0.55, -0.85, 0.02), 0.06), ((-0.15, -0.85, 0.02), 0.07)]:
        stone(p, r)
    target = Vector((0.05, 0, 3.0))
else:
    # two palms, a clay jar among shrubs and stones
    palm((0.1, 0.8, 0), 5.0, (-0.6, 0), 20, 1.6)
    palm((-0.6, 1.4, 0), 3.6, (0.25, 0.1), 18, 1.3)
    jar((0.25, -0.2, 0), 1.2)
    shrub((-0.45, -0.1, 0), 0.5, 360)
    shrub((0.85, 0.1, 0), 0.4, 280, m=GRASS)
    agave((-0.9, -0.55, 0), 0.5)
    shrub((0.0, -0.75, 0), 0.32, 200, flowers=10)
    grass((0.6, -0.5, 0), 70, 0.7, 0.35)
    grass((-0.2, -0.6, 0), 50, 0.5)
    for p, r in [((-0.1, -0.6, 0.03), 0.1), ((0.75, -0.7, 0.02), 0.08), ((0.5, -0.8, 0.02), 0.05)]:
        stone(p, r)
    target = Vector((-0.1, 0, 2.7))


def sun():
    l = bpy.data.lights.new("sun", "SUN")
    l.energy = 4.2
    l.angle = math.radians(8)
    l.color = srgb("#FFF1DC")[:3]
    o = link(bpy.data.objects.new("sun", l))
    o.rotation_euler = (math.radians(55), 0, math.radians(-68))


sun()
cd = bpy.data.cameras.new("cam")
cd.lens = 50
cam = link(bpy.data.objects.new("cam", cd))
cam.location = target + Vector((0, -10.8, -0.9))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.camera = cam
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
