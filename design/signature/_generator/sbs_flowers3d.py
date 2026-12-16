"""Jasmine and bougainvillea for the Sidi Bou door (Dec 12 2026, Mohamed: "the flowers are not dense and real").

Modelled, not drawn: every bract, petal and leaf is a small curved surface with translucent material, thousands of
them merged into a few meshes (one per material), hanging on vines that fall over the top corners of the door.
Used by themed_doors.py (theme sbs2): rendered alone as front.png (over the door leaves in the page) and also
present, unseen, in the facade and leaf renders so their shadows fall on the wall, the stone and the door.
Geometry is given in phone pixels (390 x 844, y down) and converted with px() from themed_doors.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector

PXM = 0.005  # metres per phone pixel


def px(x, y):
    return ((x - 195.0) * PXM, (422.0 - y) * PXM)


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ------------------------------------------------------------------ templates (local units: metres)
def grid_surface(shape, nu=6, nv=5):
    """Vertices and quads of a small surface: shape(u, v) -> (x, y, z), u in [0, 1], v in [-1, 1]."""
    verts = []
    for i in range(nu + 1):
        u = i / nu
        for j in range(nv + 1):
            v = -1 + 2 * j / nv
            verts.append(Vector(shape(u, v)))
    faces = []
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
    return verts, faces


def bract(u, v):
    """Bougainvillea bract: a papery heart, cupped, its tip curling forward."""
    L, Wd = 0.038, 0.029
    w = math.sin(math.pi * min(u * 1.05, 1.0)) ** 0.7 * (1.0 - 0.25 * u)
    x = v * w * Wd / 2
    y = u * L
    z = 0.006 * (v * v) * w + 0.008 * u * u
    return (x, y, z)


def jas_petal(u, v):
    L, Wd = 0.026, 0.012
    w = math.sin(math.pi * u) ** 0.6
    return (v * w * Wd / 2, 0.003 + u * L, -0.002 * v * v * w + 0.002 * u)


def leaf_shape(u, v):
    """A pointed oval leaf, folded a little along its midrib and arched."""
    L, Wd = 0.07, 0.042
    w = math.sin(math.pi * u) ** 0.9 * (1 - 0.35 * u)
    return (v * w * Wd / 2, u * L, 0.004 * abs(v) * w - 0.006 * u * u)


def jleaf_shape(u, v):
    L, Wd = 0.05, 0.022
    w = math.sin(math.pi * u) ** 0.8
    return (v * w * Wd / 2, u * L, 0.002 * abs(v) * w)


TPL = {}


def tpl(name):
    if name not in TPL:
        TPL[name] = grid_surface({"bract": bract, "jas": jas_petal, "leaf": leaf_shape, "jleaf": jleaf_shape}[name])
    return TPL[name]


class Mesh:
    """Instances of templates merged into one mesh, with a per-vertex colour for variation."""

    def __init__(self, name):
        self.name = name
        self.verts, self.faces, self.cols = [], [], []

    def add(self, kind, M, col):
        tv, tf = tpl(kind)
        base = len(self.verts)
        for p in tv:
            self.verts.append(M @ p)
            self.cols.append(col)
        for f in tf:
            self.faces.append(tuple(base + i for i in f))

    def build(self, mat, cast_only):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        attr = me.color_attributes.new("col", "FLOAT_COLOR", "POINT")
        for i, c in enumerate(self.cols):
            attr.data[i].color = (*c, 1.0)
        for p in me.polygons:
            p.use_smooth = True
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(mat)
        if cast_only:
            o.visible_camera = False
            o.visible_glossy = False
            o.visible_transmission = False
        return o


def petal_mat(name, rough, sss, translucent):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = "col"
    nt.links.new(at.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (0.004, 0.002, 0.002)
    # thin petals let light through: mix in a translucent shader
    tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
    nt.links.new(at.outputs["Color"], tr.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = translucent
    out = nt.nodes["Material Output"]
    nt.links.new(b.outputs["BSDF"], mix.inputs[1])
    nt.links.new(tr.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return m


def rot_to(direction, roll):
    """A rotation taking local +Y onto `direction`, rolled about it."""
    d = Vector(direction).normalized()
    q = Vector((0, 1, 0)).rotation_difference(d)
    return q.to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, "Y")


# ------------------------------------------------------------------ vines (phone pixels)
def bezier(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def wander(rng, start, direction, length, step=4.0, curl=0.07, gravity=0.06):
    x, y = start
    a = math.radians(direction)
    pts = [(x, y)]
    da = 0.0
    for _ in range(int(length / step)):
        da = da * 0.85 + rng.gauss(0, curl)
        a += da + gravity * math.sin(math.pi / 2 - a)
        x += step * math.cos(a)
        y += step * math.sin(a)
        pts.append((x, y))
    return pts


def stem(pts, z, mat, cast_only, r=0.0035):
    cu = bpy.data.curves.new("stem", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (x, y, zz) in zip(sp.points, pts):
        p.co = (x, y, zz, 1)
    o = bpy.data.objects.new("stem", cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    if cast_only:
        o.visible_camera = False
        o.visible_glossy = False


PINKS = ["#F0388F", "#F7559F", "#E62A83", "#FA6BAE", "#DD2378", "#F24394"]
GREENS = ["#3B6B2A", "#4C7E33", "#2F5A22", "#5A8E3C", "#44752F"]
WHITES = ["#FFFFFF", "#FBF8F4", "#F7F1F1", "#FFFDF8"]


SPOTS = []  # (kind, x, y, z, size): where the photographed flowers go (see sbs_flowers_photo.py)


def build(cast_only=False, seed=1212, petals=True):
    """petals=False: only the leaves and stems; flower positions are still recorded in SPOTS."""
    rng = random.Random(seed)
    SPOTS.clear()
    bm = Mesh("bougain")
    jm = Mesh("jasmine")
    lm = Mesh("leaves")
    cm = Mesh("centres")
    brown = bpy.data.materials.new("stem")
    brown.use_nodes = True
    brown.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb("#5B4632"), 1)
    brown.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.8

    def zf(base):
        return base + rng.uniform(-0.03, 0.05)

    def add_leaf(x, y, z, kind="leaf", s=1.0):
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 0.6), rng.uniform(0.2, 0.9)))
        M = Matrix.Translation((x, y, z)) @ rot_to(d, rng.uniform(0, 6.28)) @ Matrix.Scale(s * rng.uniform(0.75, 1.2), 4)
        c = srgb(rng.choice(GREENS))
        k = rng.uniform(0.85, 1.12)
        lm.add(kind, M, tuple(min(1, ch * k) for ch in c))

    def add_bougain(x, y, z):
        SPOTS.append(("b", x, y, z, 1.0))
        face = Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.5, 0.4), 1.0)).normalized()
        R = Vector((0, 0, 1)).rotation_difference(face).to_matrix().to_4x4()
        s = rng.uniform(0.8, 1.2)
        col = srgb(rng.choice(PINKS))
        spin = rng.uniform(0, 6.28)
        for k in range(3):
            a = spin + k * 2 * math.pi / 3
            # each bract leaves the centre at ~40 deg from the flower's axis
            d = Vector((math.cos(a), math.sin(a), 1.15)).normalized()
            M = Matrix.Translation((x, y, z)) @ R @ rot_to(d, rng.uniform(-0.3, 0.3)) @ Matrix.Rotation(-1.1, 4, "X") @ Matrix.Scale(s, 4)
            v = rng.uniform(0.9, 1.08)
            bm.add("bract", M, tuple(min(1, ch * v) for ch in col))
        cm.add("jas", Matrix.Translation((x, y, z + 0.004)) @ R @ Matrix.Rotation(-1.5, 4, "X") @ Matrix.Scale(0.35, 4), srgb("#F4EBC8"))

    def add_jasmine(x, y, z):
        SPOTS.append(("j", x, y, z, 1.0))
        face = Vector((rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), 1.0)).normalized()
        R = Vector((0, 0, 1)).rotation_difference(face).to_matrix().to_4x4()
        s = rng.uniform(0.85, 1.15)
        spin = rng.uniform(0, 6.28)
        col = srgb(rng.choice(WHITES))
        for k in range(5):
            a = spin + k * 2 * math.pi / 5
            d = Vector((math.cos(a), math.sin(a), 0.18)).normalized()
            M = Matrix.Translation((x, y, z)) @ R @ rot_to(d, 0) @ Matrix.Scale(s, 4)
            jm.add("jas", M, col)
        cm.add("jas", Matrix.Translation((x, y, z + 0.002)) @ R @ Matrix.Scale(0.16, 4), srgb("#E6D27A"))

    def bud(x, y, z):
        SPOTS.append(("u", x, y, z, 1.0))
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0.3, 1)))
        M = Matrix.Translation((x, y, z)) @ rot_to(d, 0) @ Matrix.Scale(0.55, 4)
        jm.add("jleaf", M, srgb("#F1D9E0"))

    # ---- jasmine: a heavy cascade from the top-left corner, over the arch and down the left jamb
    J = [
        bezier((-15, 20), (60, 40), (130, 100), (190, 150)),
        bezier((-15, 70), (50, 110), (90, 170), (80, 280)),
        bezier((-10, 130), (40, 200), (20, 300), (40, 440)),
        bezier((10, 40), (70, 130), (100, 170), (130, 240)),
        bezier((-15, 240), (25, 300), (5, 380), (25, 500)),
        bezier((40, -5), (90, 30), (150, 60), (215, 85)),
        bezier((-15, 10), (20, 60), (35, 120), (20, 200)),
    ]
    for _ in range(16):
        p = rng.choice(J[:7])
        J.append(wander(rng, p[rng.randint(5, len(p) - 6)], rng.uniform(50, 120), rng.uniform(40, 110)))
    for p in J:
        z0 = rng.uniform(0.14, 0.24)
        pts3 = []
        for i, (X, Y) in enumerate(p):
            x, y = px(X, Y)
            z = z0 + 0.03 * math.sin(i * 0.3)
            pts3.append((x, y, z))
            for _ in range(2):
                if rng.random() < 0.9:
                    add_leaf(x + rng.gauss(0, 0.018), y + rng.gauss(0, 0.018), zf(z), "jleaf", 1.0)
            if rng.random() < 0.7:
                for _ in range(rng.randint(3, 6)):
                    fx, fy = x + rng.gauss(0, 0.026), y + rng.gauss(0, 0.026)
                    (bud if rng.random() < 0.22 else add_jasmine)(fx, fy, zf(z + 0.01))
        stem(pts3, 0, brown, cast_only, 0.002)

    # ---- bougainvillea: a heavy mass over the top-right corner, spilling over the arch and down the right
    B = [
        bezier((405, 5), (340, 40), (290, 70), (235, 120)),
        bezier((405, 60), (355, 110), (372, 180), (350, 270)),
        bezier((400, 140), (370, 210), (392, 290), (362, 380)),
        bezier((320, -5), (290, 30), (255, 50), (205, 60)),
        bezier((405, 20), (360, 60), (330, 120), (300, 190)),
        bezier((405, 230), (380, 290), (395, 360), (375, 450)),
    ]
    for _ in range(14):
        p = rng.choice(B[:6])
        B.append(wander(rng, p[rng.randint(4, len(p) - 5)], rng.uniform(70, 160), rng.uniform(30, 80)))
    for p in B:
        z0 = rng.uniform(0.15, 0.26)
        pts3 = []
        for i, (X, Y) in enumerate(p):
            x, y = px(X, Y)
            z = z0 + 0.03 * math.sin(i * 0.27)
            pts3.append((x, y, z))
            for _ in range(2):
                if rng.random() < 0.75:
                    add_leaf(x + rng.gauss(0, 0.025), y + rng.gauss(0, 0.025), zf(z - 0.01), "leaf", 0.9)
            if rng.random() < 0.6:
                for _ in range(rng.randint(4, 9)):
                    add_bougain(x + rng.gauss(0, 0.028), y + rng.gauss(0, 0.028), zf(z + 0.02))
        stem(pts3, 0, brown, cast_only, 0.003)

    objs = [lm.build(petal_mat("leafm", 0.42, 0.05, 0.15), cast_only)]
    if petals:
        objs += [
            bm.build(petal_mat("bract", 0.5, 0.2, 0.2), cast_only),
            jm.build(petal_mat("jpetal", 0.45, 0.3, 0.15), cast_only),
            cm.build(petal_mat("centre", 0.6, 0.1, 0.1), cast_only),
        ]
    return objs
