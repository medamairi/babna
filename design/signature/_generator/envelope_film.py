"""Fil d'or opening film, v2 (Dec 14 2026). Mohamed on v1: "treat it with 3D and be realistic, the thread needs to
open like it is real". An ivory envelope of thick cotton paper, edged in gold, lies on a linen cloth in soft
window light, seen at an angle with a shallow depth of field. It is tied with a gold cord in a bow; the cord is
simulated like a real one (rope_sim.py): one tail is pulled, the loop is drawn through the knot, the cord
unwinds round the envelope and is drawn away. Then the flap lifts and the card rises toward the camera, which
comes down over it until the ivory card fills the screen and the invitation page takes over. No wax seal.

v6 (Dec 15 2026, Mohamed): a plain white envelope with gilt edges, the card in gold metallic paper (brushed foil,
softboxes seen in the reflections), no flowers on the linen (two gold rings only). Camera and timings unchanged, so the card text track
in signature.ts (filmCard) still fits.

Run: python3 envelope_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as PNG; "cover" renders frame 0 alone. Rendered by the render-palais
  workflow (request "script": "envelope_film.py", "dest": "fildor").
"""
import math
import os
import sys

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
import rope_sim  # noqa: E402
import bpy  # noqa: E402,F401  (bpy must load before bmesh)
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

os.makedirs(out, exist_ok=True)
FPS = 30
# envelope (landscape since Dec 15, Mohamed: "too high, make something horizontal"), opening along the top edge
EW, EH = 1.3, 0.88
ET = 0.011                    # the back panel (thick cotton board)
CW, CH, CT = 1.2, 0.8, 0.006  # the card (landscape too)
FLAP_H = 0.54                 # the pointed top flap
Z_POCKET = ET + CT + 0.0006   # the front flaps lie on the card
FLAP_A, FLAP_B = 62, 132      # the flap lifts once the cord is off (Dec 14 evening, Mohamed: slower, ~2.5x)
CARD_A, CARD_B = 118, 186     # the card rises out of the envelope (Dec 14, Mohamed: slower, ~2x)
MOVE_A, MOVE_B = 12, 198      # the camera moves from the first frame of the opening
LAST = MOVE_B                 # last frame of the film (render request "last")
CARD_RISE = 0.62
FLAP_REST = math.pi


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_in(t):
    t = min(1.0, max(0.0, t))
    return t * t


def walk(t, m0=0.5):
    """Already moving at the start (slope m0), easing out at the end (cubic Hermite)."""
    t = min(1.0, max(0.0, t))
    return (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2)


def link(o):
    bpy.context.collection.objects.link(o)
    return o


# ------------------------------------------------------------------ materials
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def paper(name, col_a, col_b, fibre=1.0):
    """Cotton paper: a faint mottle, fine fibres in the bump, matte with a little light passing through."""
    m, nt, b = principled(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 6
    n.inputs["Detail"].default_value = 6
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(col_a)
    ramp.color_ramp.elements[1].color = srgb(col_b)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.88
    b.inputs["Subsurface Weight"].default_value = 0.08
    b.inputs["Subsurface Radius"].default_value = (0.5, 0.4, 0.3)
    b.inputs["Subsurface Scale"].default_value = 0.005
    f = nt.nodes.new("ShaderNodeTexNoise")
    f.inputs["Scale"].default_value = 420
    f.inputs["Detail"].default_value = 4
    f.inputs["Distortion"].default_value = 1.2
    nt.links.new(tc.outputs["Object"], f.inputs["Vector"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.12 * fibre
    bu.inputs["Distance"].default_value = 0.0005
    nt.links.new(f.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def foil(name, col_a, col_b, rough=0.3):
    """Gold metallic paper (Dec 15 2026, Mohamed: envelope, card and paper in real gold metallic paper): a brushed
    foil, metallic with a fine directional grain, soft enough to keep the paper's body."""
    m, nt, b = principled(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 40.0, 1.0)  # brushed across the sheet
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 30
    n.inputs["Detail"].default_value = 8
    nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(col_a)
    ramp.color_ramp.elements[1].color = srgb(col_b)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Metallic"].default_value = 0.92
    b.inputs["Roughness"].default_value = rough
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.05
    bu.inputs["Distance"].default_value = 0.0004
    nt.links.new(n.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def gold():
    m, nt, b = principled("gold")
    b.inputs["Metallic"].default_value = 1.0
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 60
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#B58D4C")
    ramp.color_ramp.elements[1].color = srgb("#E8CB8A")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.28
    return m


def thread_mat():
    """Twisted gold cord: metallic with a spiral sheen."""
    m, nt, b = principled("thread")
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Base Color"].default_value = srgb("#C9A45A")
    b.inputs["Roughness"].default_value = 0.32
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.wave_type = "BANDS"
    wv.bands_direction = "DIAGONAL"
    wv.inputs["Scale"].default_value = 12
    nt.links.new(tc.outputs["UV"], wv.inputs["Vector"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.5
    nt.links.new(wv.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def linen():
    m, nt, b = principled("linen")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 2.5
    n.inputs["Detail"].default_value = 8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#C9BCA3")
    ramp.color_ramp.elements[1].color = srgb("#D6CAB3")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.4
    w1 = nt.nodes.new("ShaderNodeTexWave")
    w1.inputs["Scale"].default_value = 160
    w2 = nt.nodes.new("ShaderNodeTexWave")
    w2.bands_direction = "Y"
    w2.inputs["Scale"].default_value = 160
    for w in (w1, w2):
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    mx = nt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    nt.links.new(w1.outputs["Fac"], mx.inputs[0])
    nt.links.new(w2.outputs["Fac"], mx.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.35
    nt.links.new(mx.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


# ------------------------------------------------------------------ geometry
def slab(name, pts, z0, z1, mat, bevel=0.0012):
    """A flat polygon (x, y points) given thickness: envelope panels, the card, gilt strips."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]
    hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(hi)
    bm.faces.new(list(reversed(lo)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, (z1 - z0) * 0.45), segments=2, affect="EDGES")
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat)
    return ob


def strip(name, a, b, width, z0, z1, mat):
    """A thin gilt line from a to b."""
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    ln = math.hypot(dx, dy)
    nx, ny = -dy / ln * width / 2, dx / ln * width / 2
    return slab(name, [(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny), (ax - nx, ay - ny)], z0, z1, mat,
                bevel=0)


def tube(name, pts, radius, mat):
    """A cord along a poly line of (x, y, z) points."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.points, pts):
        p.co = (x, y, z, 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    sp.resolution_u = 12
    ob = link(bpy.data.objects.new(name, cu))
    ob.data.materials.append(mat)
    return ob


RING = 10
SMOOTH = 3


def smooth_path(x):
    """Catmull-Rom through the simulated points, SMOOTH steps per segment."""
    p = np.vstack([x[0] * 2 - x[1], x, x[-1] * 2 - x[-2]])
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(SMOOTH):
            t = k / SMOOTH
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(x[-1])
    return np.array(out)


def tube_verts(x):
    """Ring vertices round the path, oriented by parallel transport (no twisting flips)."""
    c = smooth_path(x)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12
    n = np.cross(t[0], [0.0, 0.0, 1.0])
    if np.linalg.norm(n) < 1e-6:
        n = np.cross(t[0], [1.0, 0.0, 0.0])
    n /= np.linalg.norm(n)
    rings = []
    a = np.linspace(0, 2 * math.pi, RING, endpoint=False)
    for i in range(len(c)):
        n = n - t[i] * np.dot(n, t[i])
        n /= np.linalg.norm(n) + 1e-12
        bnm = np.cross(t[i], n)
        rings.append(c[i] + rope_sim.R * (np.outer(np.cos(a), n) + np.outer(np.sin(a), bnm)))
    return np.vstack(rings), len(c)


def build_cord(mat, x):
    """The cord as a tube mesh (UVs run along it, so the twist of the gold strands follows the cord)."""
    v, m = tube_verts(x)
    me = bpy.data.meshes.new("cord")
    faces, uvs = [], []
    for i in range(m - 1):
        for j in range(RING):
            k = (j + 1) % RING
            faces.append((i * RING + j, (i + 1) * RING + j, (i + 1) * RING + k, i * RING + k))
    me.from_pydata(v.tolist(), [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uv.data[li].uv = (vi // RING * 0.004, (vi % RING) / RING)
    for poly in me.polygons:
        poly.use_smooth = True
    ob = link(bpy.data.objects.new("cord", me))
    ob.data.materials.append(mat)
    return ob


def set_cord(ob, x):
    v, _ = tube_verts(x)
    ob.data.vertices.foreach_set("co", v.astype(np.float32).ravel())
    ob.data.update()


def cloth(mat):
    """A pale linen cloth with soft folds, flat where the envelope lies."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=260, size=14, location=(0, 4.0, -0.002))
    ob = bpy.context.object
    for v in ob.data.vertices:
        x, y = v.co.x, v.co.y + 4.0
        far = min(1.0, max(0.0, max(abs(x) - 0.65, abs(y - 0.2) - 1.1)) / 0.5)
        k = min(1.0, far)
        h = (0.03 * math.sin(x * 3.1 + y * 1.3) + 0.025 * math.sin(x * 6.3 - y * 4.1 + 1.2)
             + 0.015 * math.sin(y * 9.0 + x * 1.7)) * k
        v.co.z = max(0.0, h + 0.025 * k)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    return ob


# ------------------------------------------------------------------ the flat lay round the envelope
def leaf_disc(name, r, mat, cup=0.35):
    """A round eucalyptus leaf, a little cupped."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    centre = bm.verts.new((0, 0, r * cup * 0.08))
    ring = []
    for i in range(28):
        a = 2 * math.pi * i / 28
        x, y = r * math.cos(a), r * 0.92 * math.sin(a)
        ring.append(bm.verts.new((x, y, r * cup * 0.08 + (x * x + y * y) / r * cup * 0.25)))
    for i in range(28):
        bm.faces.new((centre, ring[i], ring[(i + 1) % 28]))
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat)
    so = ob.modifiers.new("t", "SOLIDIFY")
    so.thickness = 0.002
    sub = ob.modifiers.new("s", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def sprig(origin, angle, length, n, rnd, leaf_m, stem_m):
    """A eucalyptus sprig: a thin curved stem with round leaves in pairs, smaller toward the tip."""
    ox, oy = origin
    pts = []
    for i in range(12):
        t = i / 11
        a = angle + 0.35 * t * t
        pts.append((ox + math.cos(a) * length * t, oy + math.sin(a) * length * t, 0.004 + 0.002 * math.sin(t * 3)))
    tube("stem", pts, 0.0035, stem_m)
    for k in range(n):
        t = 0.12 + 0.86 * k / (n - 1)
        a = angle + 0.35 * t * t
        bx, by = ox + math.cos(a) * length * t, oy + math.sin(a) * length * t
        r = 0.075 * (1.05 - 0.55 * t) * (0.9 + 0.2 * rnd.random())
        for side in (-1, 1):
            d = r * 0.95
            lf = leaf_disc("leaf", r, leaf_m)
            lf.location = (bx + math.cos(a + side * 1.57) * d, by + math.sin(a + side * 1.57) * d, 0.006 + 0.004 * rnd.random())
            lf.rotation_euler = (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), rnd.uniform(0, 6.28))


def petal(name, mat, rnd):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rx, ry = 0.04 * rnd.uniform(0.8, 1.2), 0.03 * rnd.uniform(0.8, 1.2)
    centre = bm.verts.new((0, 0, 0.004))
    ring = []
    for i in range(24):
        a = 2 * math.pi * i / 24
        x, y = rx * math.cos(a), ry * math.sin(a) * (1 + 0.25 * math.cos(a))
        ring.append(bm.verts.new((x, y, 0.004 + (x / rx) ** 2 * 0.012 + abs(y / ry) * 0.004)))
    for i in range(24):
        bm.faces.new((centre, ring[i], ring[(i + 1) % 24]))
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat)
    sub = ob.modifiers.new("s", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def flat_lay(flowers=False):
    """Two gold rings on the linen (Dec 15, Mohamed: no flowers); with flowers, eucalyptus and rose petals too."""
    import random

    rnd = random.Random(7)
    au = gold()
    for (x, y, rot) in ((-0.5, -0.74, 0.0), (-0.43, -0.78, 0.7)):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.011, major_segments=64, minor_segments=16,
                                         location=(x, y, 0.012))
        ring = bpy.context.object
        ring.rotation_euler = (0.12, rot * 0.3, rot)
        ring.data.materials.append(au)
        bpy.ops.object.shade_smooth()
    if not flowers:
        return
    leaf_m, nt, b = principled("eucalyptus")
    b.inputs["Base Color"].default_value = srgb("#8FA596")
    b.inputs["Roughness"].default_value = 0.55
    b.inputs["Sheen Weight"].default_value = 0.6
    b.inputs["Sheen Tint"].default_value = (0.9, 0.95, 1.0, 1)
    b.inputs["Subsurface Weight"].default_value = 0.1
    stem_m = principled("stem")[0]
    stem_m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = srgb("#7A6A55")
    # kept clear of the envelope and of the card's way up (leaves must not pass through either)
    sprig((0.86, 1.6), math.radians(236), 0.52, 7, rnd, leaf_m, stem_m)
    sprig((1.02, 0.15), math.radians(172), 0.38, 5, rnd, leaf_m, stem_m)
    sprig((-0.95, -1.15), math.radians(18), 0.66, 8, rnd, leaf_m, stem_m)
    pm = []
    for col in ("#F2DCD3", "#E9C7BC", "#F8EEE8"):
        m, nt, b = principled("petal")
        b.inputs["Base Color"].default_value = srgb(col)
        b.inputs["Roughness"].default_value = 0.6
        b.inputs["Sheen Weight"].default_value = 0.8
        b.inputs["Subsurface Weight"].default_value = 0.25
        b.inputs["Subsurface Radius"].default_value = (0.8, 0.4, 0.3)
        b.inputs["Subsurface Scale"].default_value = 0.01
        pm.append(m)
    placed = 0
    while placed < 30:
        x, y = rnd.uniform(-0.75, 0.75), rnd.uniform(-1.6, 1.7)
        if abs(x) < EW / 2 + 0.06 and abs(y) < EH / 2 + 0.06:
            continue
        if abs(x) < 0.5 and 0.6 < y < 1.5:   # where the card rises
            continue
        p = petal("petal", pm[placed % 3], rnd)
        p.location = (x, y, 0.0)
        p.rotation_euler = (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), rnd.uniform(0, 6.28))
        placed += 1


# ------------------------------------------------------------------ scene
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("SAMPLES", "48"))
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x = int(390 * 2 * scale)
    sc.render.resolution_y = int(844 * 2 * scale)
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = float(os.environ.get("EXPOSURE", "0.0"))
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F2EEE6")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    sc.world = w

    # Dec 15: gold metallic paper throughout (Mohamed): champagne foil envelope, a paler foil card, deeper lining
    # then (Mohamed): "make the envelope simple white maybe with gold edges": white cotton envelope, gilt edges
    env = paper("envelope", "#F3F1EC", "#FBFAF7", 2.0)
    card_m = foil("card", "#C79B45", "#E6C272", 0.24)
    lining = paper("lining", "#EFECE6", "#F7F5F0")
    au = gold()
    rule_m = principled("rule")[0]
    rb = rule_m.node_tree.nodes["Principled BSDF"]
    rb.inputs["Base Color"].default_value = srgb("#7A5A2B")
    rb.inputs["Metallic"].default_value = 1.0
    rb.inputs["Roughness"].default_value = 0.25
    cl = cloth(linen())

    hx, hy = EW / 2, EH / 2
    # back panel (its inside is seen once the flap is open)
    slab("back", [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)], 0, ET, lining)
    # the card, with a gilt double rule just inside its edge
    card = link(bpy.data.objects.new("card", None))
    cx, cy = CW / 2, CH / 2
    slab("cardbody", [(-cx, -cy), (cx, -cy), (cx, cy), (-cx, cy)], ET, ET + CT, card_m).parent = card
    for inset, wd in ((0.045, 0.006), (0.06, 0.0025)):
        x0, y0, x1, y1 = -cx + inset, -cy + inset, cx - inset, cy - inset
        for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            s = strip("rule", a, b, wd, ET + CT, ET + CT + 0.0004, rule_m)
            s.parent = card
    # the front of the envelope: two side flaps and the bottom flap folded over the card (the seams show)
    zp = Z_POCKET
    mid = (0.0, -0.06)
    slab("left", [(-hx, -hy), (mid[0] - 0.02, mid[1]), (-hx, hy)], zp, zp + 0.0012, env)
    slab("right", [(hx, hy), (mid[0] + 0.02, mid[1]), (hx, -hy)], zp, zp + 0.0012, env)
    slab("bottom", [(-hx, -hy), (hx, -hy), (hx - 0.03, -hy + 0.04), (0.0, -0.02), (-hx + 0.03, -hy + 0.04)],
         zp + 0.0012, zp + 0.0026, env)
    # the pointed top flap on its hinge along the top edge, edged in gold
    hinge = link(bpy.data.objects.new("hinge", None))
    hinge.location = (0, hy, zp + 0.0026)
    tip = (0.0, -FLAP_H)
    flap = slab("flap", [(-hx, 0), (hx, 0), (tip[0] + 0.03, tip[1] + 0.02), (tip[0] - 0.03, tip[1] + 0.02)], 0,
                0.0025, env)
    flap.parent = hinge
    # a gilt rim right along the flap's two edges (gold-edged stationery)
    for a, b in (((-hx + 0.006, -0.0035), (tip[0] - 0.03, tip[1] + 0.024)),
                 ((hx - 0.006, -0.0035), (tip[0] + 0.03, tip[1] + 0.024))):
        g = strip("flapgilt", a, b, 0.009, 0.0025, 0.0028, au)
        g.parent = hinge
    # gilt edges round the envelope's front (left, right and bottom; the top edge is the flap's hinge)
    ez = zp + 0.0026
    for a, b in (((-hx + 0.006, hy - 0.004), (-hx + 0.006, -hy + 0.006)), ((-hx + 0.006, -hy + 0.006), (hx - 0.006, -hy + 0.006)),
                 ((hx - 0.006, -hy + 0.006), (hx - 0.006, hy - 0.004))):
        strip("edgegilt", a, b, 0.009, ez, ez + 0.0003, au)
    cord = build_cord(thread_mat(), ROPE[0])
    flat_lay()
    # soft morning light from the upper left, and a broad fill so the paper stays light
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 5.0
    sun.angle = math.radians(4)
    sun.color = (1.0, 0.95, 0.88)
    so = link(bpy.data.objects.new("sun", sun))
    so.rotation_euler = (math.radians(58), math.radians(-14), math.radians(-38))
    # window light: the sun falls through leaves outside, a soft dappled shade over the cloth (a gobo, unseen)
    bpy.ops.mesh.primitive_plane_add(size=9, location=(0, 0, 1.4))
    gobo = bpy.context.object
    gobo.visible_camera = False
    gobo.visible_glossy = False
    gm, gnt, gb = principled("gobo")
    gnt.nodes.remove(gb)
    gout = gnt.nodes["Material Output"]
    tr = gnt.nodes.new("ShaderNodeBsdfTransparent")
    hold = gnt.nodes.new("ShaderNodeBsdfDiffuse")
    mix = gnt.nodes.new("ShaderNodeMixShader")
    tc = gnt.nodes.new("ShaderNodeTexCoord")
    vo = gnt.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 2.4
    gnt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
    no = gnt.nodes.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = 3.0
    no.inputs["Detail"].default_value = 6
    gnt.links.new(tc.outputs["Object"], no.inputs["Vector"])
    ad = gnt.nodes.new("ShaderNodeMath")
    ad.operation = "ADD"
    gnt.links.new(vo.outputs["Distance"], ad.inputs[0])
    gnt.links.new(no.outputs["Fac"], ad.inputs[1])
    ramp = gnt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.62
    ramp.color_ramp.elements[1].position = 0.78
    gnt.links.new(ad.outputs["Value"], ramp.inputs["Fac"])
    # leaves only over the top and the sides of the frame, the envelope itself mostly in light
    grad = gnt.nodes.new("ShaderNodeTexGradient")
    gmap = gnt.nodes.new("ShaderNodeMapping")
    gmap.inputs["Rotation"].default_value = (0, 0, math.radians(120))
    gmap.inputs["Scale"].default_value = (0.35, 0.35, 0.35)
    gnt.links.new(tc.outputs["Object"], gmap.inputs["Vector"])
    gnt.links.new(gmap.outputs["Vector"], grad.inputs["Vector"])
    mx = gnt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    gnt.links.new(ramp.outputs["Color"], mx.inputs[0])
    gnt.links.new(grad.outputs["Fac"], mx.inputs[1])
    gnt.links.new(mx.outputs["Value"], mix.inputs["Fac"])
    gnt.links.new(hold.outputs["BSDF"], mix.inputs[1])
    gnt.links.new(tr.outputs["BSDF"], mix.inputs[2])
    gnt.links.new(mix.outputs["Shader"], gout.inputs["Surface"])
    gobo.data.materials.append(gm)
    # softboxes seen only in reflections, so the foil catches broad highlights like metal under studio light
    for (loc, rot, sz, power) in (((-0.9, 1.4, 2.6), (math.radians(-30), math.radians(-18), 0), (2.2, 0.7), 5.0),
                                  ((0.8, -0.6, 3.0), (math.radians(12), math.radians(16), 0), (2.6, 1.2), 2.2)):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
        sb = bpy.context.object
        sb.scale = (sz[0], sz[1], 1)
        sb.rotation_euler = rot
        sb.visible_camera = False
        sb.visible_diffuse = False
        sb.visible_shadow = False
        em = bpy.data.materials.new("softbox")
        em.use_nodes = True
        ent = em.node_tree
        ent.nodes.remove(ent.nodes["Principled BSDF"])
        e = ent.nodes.new("ShaderNodeEmission")
        e.inputs["Color"].default_value = (1.0, 0.97, 0.9, 1)
        e.inputs["Strength"].default_value = power
        ent.links.new(e.outputs["Emission"], ent.nodes["Material Output"].inputs["Surface"])
        sb.data.materials.append(em)
    ar = bpy.data.lights.new("fill", "AREA")
    ar.energy = 90
    ar.size = 3
    ao = link(bpy.data.objects.new("fill", ar))
    ao.location = (1.2, -1.5, 2.5)
    ao.rotation_euler = (math.radians(35), math.radians(25), 0)
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.lens = 50
    cd.clip_start = 0.02
    cd.dof.use_dof = True
    cam = link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    return sc, hinge, card, cord, cam


# camera: from a gentle three-quarter view of the whole envelope (room above it for the names) to straight over
# the risen card, filling the frame with ivory paper
T0 = Vector((0.0, 0.02, 0.0))
T1 = Vector((0.0, CARD_RISE, ET + CT + 0.05))
# Dec 14, Mohamed: the envelope faces the screen (seen from above, not lying on a floor), smaller, with a styled
# flat lay round it
TILT0, TILT1 = math.radians(5), math.radians(0)
D0, D1 = 5.6, 4.0


def pose(f, hinge, card, cord, cam):
    set_cord(cord, ROPE[min(f, len(ROPE) - 1)])
    c = ease_io((f - FLAP_A) / (FLAP_B - FLAP_A))
    hinge.rotation_euler = (-FLAP_REST * c, 0, 0)
    # the open flap settles at the level of the back panel, under the card that slides out over it
    hinge.location.z = Z_POCKET + 0.0026 + (ET - 0.0016 - Z_POCKET - 0.0026) * ease_io((f - FLAP_A - 30) / 45)
    k = ease_io((f - CARD_A) / (CARD_B - CARD_A))
    card.location = (0, CARD_RISE * k, 0.0)  # no lift: its gilt rules would show through the front flaps
    # the camera: a slow drift toward the envelope while the cord comes undone, then down over the card
    # Dec 14 (slower card reveal): the camera stays wide while the card slides out, and only dives in at the end
    u1 = walk((f - MOVE_A) / (162 - MOVE_A), 0.6) * 0.36
    u2 = walk((f - 152) / (MOVE_B - 152), 0.3) * 0.64
    u = u1 + u2
    tgt = T0.lerp(T1, u)
    tilt = TILT0 + (TILT1 - TILT0) * u
    d = D0 + (D1 - D0) * u
    cam.location = tgt + Vector((0, -math.sin(tilt) * d, math.cos(tilt) * d))
    cam.rotation_euler = (tilt, 0, 0)
    cam.data.dof.focus_distance = d
    cam.data.dof.aperture_fstop = 5.6


ROPE = rope_sim.simulate(LAST)
sc, hinge, card, cord, cam = build()
frames = [int(x) for x in os.environ["FRAMES"].split(",")] if os.environ.get("FRAMES") else None
if cover:
    sc.cycles.samples = int(os.environ.get("SAMPLES", 128))
    pose(0, hinge, card, cord, cam)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in frames or range(first, last + 1):
        sc.frame_set(f)
        pose(f, hinge, card, cord, cam)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
