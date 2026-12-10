"""Palais v4 (Dec 8 2026, after Mohamed's Invetini reference): a bright ivory palace hall modelled in Blender,
built behind the carved door so the film's camera really moves into it.

Film coordinates (as palais_film.py): x to the right, y up, z towards the camera; the door is in the plane z = 0,
the hall floor is at y = FLOOR. Everything here is procedural, free (Blender + bpy), and tuned for a high-key,
cream-and-champagne look: polished marble floor with a gilt medallion, a double (imperial) staircase whose two
curved arms meet at a landing, a gallery, columns, a coffered ceiling with a glowing dome and a crystal chandelier.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import palais as P

random.seed(11)
FLOOR = P.FLOOR_Y
X = 7.0           # half width of the hall
D = 19.0          # depth
CEIL = 9.0        # ceiling height above the floor
LAND_Z, LAND_Y = -13.6, 2.4   # landing front edge and height
GAL_Y = 5.0       # upper gallery height
CENTER_Z = -7.5   # chandelier and floor medallion


def Y(h):
    return FLOOR + h


class Batch:
    """Many small primitives merged into one mesh per material: thousands of bpy.ops calls are far too slow."""

    def __init__(self):
        self.parts = {}

    def _bm(self, m):
        if m.name not in self.parts:
            self.parts[m.name] = (bmesh.new(), m)
        return self.parts[m.name][0]

    def sphere(self, loc, r, m, sy=1.0, ico=False):
        bm = self._bm(m)
        mat = Matrix.Translation(loc) @ Matrix.Diagonal((r, r * sy, r, 1))
        if ico:
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=mat)
        else:
            bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0, matrix=mat)

    def cyl(self, loc, r, h, m, segs=10):
        bm = self._bm(m)
        mat = Matrix.Translation(loc) @ Matrix.Rotation(math.pi / 2, 4, "X")
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=h, matrix=mat)

    def flush(self):
        for name, (bm, m) in self.parts.items():
            me = bpy.data.meshes.new(name)
            bm.to_mesh(me)
            bm.free()
            for f in me.polygons:
                f.use_smooth = True
            o = P.link(bpy.data.objects.new(name, me))
            o.data.materials.append(m)
        self.parts = {}


BATCH = Batch()


def emissive(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = P.srgb(color)
    b.inputs["Emission Color"].default_value = P.srgb(color)
    b.inputs["Emission Strength"].default_value = strength
    return m


def crystal_mat():
    m = bpy.data.materials.new("crystal")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["IOR"].default_value = 1.7
    b.inputs["Emission Color"].default_value = P.srgb("#FFF3DE")
    b.inputs["Emission Strength"].default_value = 0.6
    return m


def floor_mat():
    """Polished cream marble, nearly a mirror, with soft veins."""
    m = P.marble_mat("#F4EEE4", "#D9CCB6", 0.035)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    return m


def ring(r, w, y, z, m, segs=128):
    """A flat gilt ring inlaid in the floor."""
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=w, location=(0, y, z), rotation=(math.pi / 2, 0, 0),
                                     major_segments=segs, minor_segments=6)
    o = bpy.context.object
    o.scale = (1, 1, 0.08)
    o.data.materials.append(m)
    return o


def column(x, z, h, marble, g, paint, r=0.32):
    P.box("plinth", (r * 2.6, 0.5, r * 2.6), (x, Y(0.25), z), marble, bevel=0.03)
    P.cyl("shaft", r, h - 1.1, (x, Y(0.5 + (h - 1.1) / 2), z), marble, rot=(math.pi / 2, 0, 0), verts=48)
    for k in range(3):
        bpy.ops.mesh.primitive_torus_add(major_radius=r + 0.02, minor_radius=0.035, location=(x, Y(h - 0.6 - k * 0.1), z),
                                         rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(g)
    P.box("capital", (r * 2.8, 0.45, r * 2.8), (x, Y(h - 0.35), z), paint, bevel=0.06)
    P.box("abacus", (r * 3.1, 0.14, r * 3.1), (x, Y(h - 0.05), z), g, bevel=0.02)


def baluster_row(pts, h, paint, g, every=0.22):
    """Balusters along a polyline of (x, y, z) stair-edge points, with a gilt handrail on top."""
    rail = []
    for a, b in zip(pts, pts[1:]):
        A, B = Vector(a), Vector(b)
        n = max(1, int((B - A).xz.length / every)) if hasattr(B - A, "xz") else max(1, int((B - A).length / every))
        for i in range(n):
            p = A.lerp(B, i / n)
            BATCH.cyl((p.x, p.y + h / 2, p.z), 0.022, h, paint)
            BATCH.sphere((p.x, p.y + h * 0.35, p.z), 0.045, paint, sy=1.5)
        rail.append((A.x, A.y + h + 0.04, A.z))
    rail.append((pts[-1][0], pts[-1][1] + h + 0.04, pts[-1][2]))
    P.curve_obj("rail", rail, g, 0.05, res=12)


def straight_flight(paint, marble, g):
    n, w = 14, 4.0
    z0, z1 = -10.2, LAND_Z
    for k in range(n):
        t = (k + 1) / n
        z = z0 + (z1 - z0) * (k + 0.5) / n
        top = LAND_Y * t
        P.box("step", (w, top, (z0 - z1) / n + 0.02), (0, Y(top / 2), z), marble, bevel=0.01)
        P.box("nose", (w + 0.02, 0.025, 0.04), (0, Y(top - 0.012), z + (z0 - z1) / n / 2), g)
    for s in (-1, 1):
        x = s * (w / 2 + 0.05)
        baluster_row([(x, Y(0.2), z0 + 0.2), (x, Y(LAND_Y), z1)], 0.9, paint, g)
        P.box("newel", (0.36, 1.3, 0.36), (x, Y(0.65), z0 + 0.25), marble, bevel=0.03)
        candelabra(x, Y(1.3), z0 + 0.25, g)


def candelabra(x, y, z, g, s=1.0):
    bulb = emissive("bulb", "#FFE3B8", 22.0)
    P.cyl("stem", 0.04 * s, 0.9 * s, (x, y + 0.45 * s, z), g, rot=(math.pi / 2, 0, 0), verts=12)
    for k in range(5):
        a = k * 2 * math.pi / 5
        px, pz = x + 0.28 * s * math.cos(a), z + 0.28 * s * math.sin(a)
        P.curve_obj("arm", [(x, y + 0.7 * s, z), ((x + px) / 2, y + 0.62 * s, (z + pz) / 2), (px, y + 0.85 * s, pz)], g, 0.018 * s, res=8)
        BATCH.sphere((px, y + 0.92 * s, pz), 0.04 * s, bulb, sy=1.6)
    l = bpy.data.lights.new("cand", "POINT")
    l.energy = 25 * s
    l.color = P.srgb("#FFD8A6")[:3]
    l.shadow_soft_size = 0.3
    o = P.link(bpy.data.objects.new("cand", l))
    o.location = (x, y + 0.95 * s, z)


def curved_flight(side, paint, marble, g):
    """From the landing's end, a flight sweeps forward and up along a quarter circle to the side gallery."""
    cx, cz, R = side * 3.4, -11.6, 3.0
    n = 18
    edge_in, edge_out = [], []
    for k in range(n):
        t = (k + 0.5) / n
        a = math.pi * (1.5 + 0.5 * t) if side > 0 else math.pi * (1.5 - 0.5 * t)
        # angle in the xz plane, measured from +x; starts behind the centre, ends at the side
        px, pz = cx + R * math.cos(a), cz + R * math.sin(a)
        top = LAND_Y + (GAL_Y - LAND_Y) * (k + 1) / n
        o = P.box("cstep", (2.1, 0.18, 0.62), (px, Y(top - 0.09), pz), marble, bevel=0.01)
        o.rotation_euler = (0, -a, 0)
        P.box("cfill", (2.0, 0.55, 0.7), (px, Y(top - 0.45), pz), paint).rotation_euler = (0, -a, 0)  # floating soffit
        for rr, lst in ((R - 1.0, edge_in), (R + 1.0, edge_out)):
            lst.append((cx + rr * math.cos(a), Y(top), cz + rr * math.sin(a)))
    baluster_row(edge_in, 0.9, paint, g, every=0.3)
    baluster_row(edge_out, 0.9, paint, g, every=0.3)


def twin_flight(side, paint, marble, g):
    """One arm of the double (imperial) staircase: it leaves the floor at the front of the hall on its side, sweeps
    outward and back along an arc and arrives at the landing near the middle, facing its twin (Mohamed, Dec 9:
    "the palais with two staircases"). Treads in marble on a smooth curved body with panelled cheeks."""
    # Mohamed (Dec 9): "the inverse": both arms start together at the middle of the hall and curve OUTWARD,
    # one to each side of the landing, like open arms.
    R = 3.0
    cz = LAND_Z + 0.47 * R
    th0, th1 = math.radians(12), math.radians(118)
    n = 24
    w = 1.7
    rin, rout = R - w / 2, R + w / 2

    def at(rr, th):
        return side * rr * math.sin(th), cz + rr * math.cos(th)

    edge_in, edge_out = [], []
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n
        tm = (t0 + t1) / 2
        top = LAND_Y * (k + 1) / n
        # a tread is a thin wedge between two radii and two angles, with a nosing overhang
        bm = bmesh.new()
        ths = [th0 + (th1 - th0) * t for t in (t0 - 0.004, t1)]
        vs = []
        for hh in (top - 0.15, top):
            for rr in (rin - 0.04, rout + 0.04):
                for th in ths:
                    x, z = at(rr, th)
                    vs.append(bm.verts.new((x, Y(hh), z)))
        bmesh.ops.convex_hull(bm, input=vs)
        me = bpy.data.meshes.new("tread")
        bm.to_mesh(me)
        bm.free()
        o = P.link(bpy.data.objects.new("tread", me))
        o.data.materials.append(marble)
        th = th0 + (th1 - th0) * tm
        for rr, lst in ((rin - 0.02, edge_in), (rout + 0.02, edge_out)):
            x, z = at(rr, th)
            lst.append((x, Y(top), z))
    # the body: curved inner and outer cheeks from the floor to just under the treads, and the risers' face
    bm = bmesh.new()
    m = 64
    for rr in (rin, rout):
        prev = None
        for i in range(m + 1):
            t = i / m
            th = th0 + (th1 - th0) * t
            x, z = at(rr, th)
            hi = max(0.05, LAND_Y * t - 0.15)
            pair = (bm.verts.new((x, Y(0), z)), bm.verts.new((x, Y(hi), z)))
            if prev:
                f = (prev[0], pair[0], pair[1], prev[1])
                bm.faces.new(f if rr == rout else tuple(reversed(f)))
            prev = pair
    me = bpy.data.meshes.new("body")
    bm.to_mesh(me)
    bm.free()
    body = P.link(bpy.data.objects.new("body", me))
    body.data.materials.append(paint)
    # gilt mouldings along both cheeks, following the rake
    for rr in (rin - 0.005, rout + 0.005):
        pts = []
        for i in range(33):
            t = i / 32
            x, z = at(rr, th0 + (th1 - th0) * t)
            pts.append((x, Y(max(0.08, LAND_Y * t - 0.35)), z))
        P.curve_obj("cheekGold", pts, g, 0.022, res=6)
    baluster_row(edge_in, 0.9, paint, g, every=0.24)
    baluster_row(edge_out, 0.9, paint, g, every=0.24)
    x, z = at(rout, th0)
    P.box("tnewel", (0.34, 1.25, 0.34), (x, Y(0.62), z + 0.12), marble, bevel=0.03)
    candelabra(x, Y(1.25), z + 0.12, g)


def gallery(paint, marble, g):
    """Landing across the back and the upper gallery with its balustrade."""
    P.box("landing", (2 * X, LAND_Y, 3.6), (0, Y(LAND_Y / 2), LAND_Z - 1.8), marble, bevel=0.02)
    P.box("galleryL", (2.2, 0.35, D - 6), (-X + 1.1, Y(GAL_Y - 0.17), -D / 2 - 2.5), paint, bevel=0.03)
    P.box("galleryR", (2.2, 0.35, D - 6), (X - 1.1, Y(GAL_Y - 0.17), -D / 2 - 2.5), paint, bevel=0.03)
    P.box("galleryB", (2 * X, 0.35, 2.2), (0, Y(GAL_Y - 0.17), -D + 1.1), paint, bevel=0.03)
    for s in (-1, 1):
        x = s * (X - 2.2)
        baluster_row([(x, Y(GAL_Y), -4.0), (x, Y(GAL_Y), -8.5)], 0.9, paint, g, every=0.3)
    # glowing arched doorway on the landing, the light of the ballroom beyond
    glow = emissive("glow", "#FFF1DA", 2.2)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, Y(LAND_Y + 2.0), -D + 0.02))
    o = bpy.context.object
    o.scale = (2.4, 4.0, 1)
    o.data.materials.append(glow)
    pts = [(1.25 * math.cos(a), Y(LAND_Y + 4.0) + 1.25 * math.sin(a), -D + 0.06) for a in [i * math.pi / 16 for i in range(17)]]
    P.curve_obj("archGold", [(1.25, Y(LAND_Y), -D + 0.06)] + pts + [(-1.25, Y(LAND_Y), -D + 0.06)], g, 0.07)


def arch_frame(name, x, y0, y1, w, z, g, fill=None):
    """A tall arched panel: optional fill (mirror or glowing window) inside a gilt moulding."""
    r = w / 2
    if fill is not None:
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, (y0 + y1 - r) / 2, z))
        o = bpy.context.object
        o.scale = (w, y1 - r - y0, 1)
        o.data.materials.append(fill)
        bpy.ops.mesh.primitive_circle_add(vertices=32, radius=r, fill_type="NGON", location=(x, y1 - r, z))
        c = bpy.context.object
        c.data.materials.append(fill)
        c.scale = (1, 1, 1)
    pts = [(x + r * math.cos(a), y1 - r + r * math.sin(a), z + 0.03) for a in [i * math.pi / 20 for i in range(21)]]
    P.curve_obj(name, [(x + r, y0, z + 0.03)] + pts + [(x - r, y0, z + 0.03)], g, 0.05)


def back_wall(g, paint):
    """Mirrors flanking the ballroom doorway, tall bright windows above the gallery, gilt panels under the landing."""
    mirror = bpy.data.materials.new("mirror")
    mirror.use_nodes = True
    b = mirror.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = P.srgb("#EEF0F0")
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.06
    window = emissive("window", "#F7FAFC", 1.6)
    soft = emissive("softpanel", "#F3F1EC", 0.9)
    z = -D + 0.04
    for s in (-1, 1):
        arch_frame("mirrorFrame", s * 3.0, Y(LAND_Y + 0.25), Y(GAL_Y - 0.45), 1.3, z, g, soft)
        for x in (3.0, 5.4):
            arch_frame("winFrame", s * x, Y(GAL_Y + 0.7), Y(CEIL - 1.3), 1.4, z, g, window)
        for x in (3.3, 5.6):  # gilt mouldings on the landing's face
            fz = LAND_Z + 0.01
            P.curve_obj("panel", [(s * x - 0.9, Y(0.35), fz), (s * x + 0.9, Y(0.35), fz), (s * x + 0.9, Y(LAND_Y - 0.35), fz),
                                  (s * x - 0.9, Y(LAND_Y - 0.35), fz), (s * x - 0.9, Y(0.35), fz)], g, 0.025, res=2, poly=True)


def chandelier(x, y, z, s, g, crystal):
    """A great crystal chandelier: four tiers of candle arms, cascades of drops, a crown."""
    bulb = emissive("cbulb", "#FFE6C0", 30.0)
    wax = emissive("wax", "#FFF8EE", 2.0)
    BATCH.cyl((x, y + 2.5 * s, z), 0.02 * s, 3.0 * s, g)
    tiers = ((1.5, 0.0, 22), (1.15, 0.45, 16), (0.8, 0.85, 12), (0.45, 1.2, 8))
    for r, dy, n in tiers:
        bpy.ops.mesh.primitive_torus_add(major_radius=r * s, minor_radius=0.03 * s, location=(x, y + dy * s, z), rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(g)
        for i in range(n):
            a = i * 2 * math.pi / n
            px, pz = x + r * s * math.cos(a), z + r * s * math.sin(a)
            BATCH.cyl((px, y + (dy + 0.05) * s, pz), 0.045 * s, 0.06 * s, g)
            BATCH.cyl((px, y + (dy + 0.14) * s, pz), 0.022 * s, 0.14 * s, wax)
            BATCH.sphere((px, y + (dy + 0.25) * s, pz), 0.035 * s, bulb, sy=1.7)
            for d in range(4):
                BATCH.sphere((px, y + (dy - 0.12 - d * 0.12) * s, pz), 0.034 * s * (1 - d * 0.12), crystal, sy=1.9, ico=True)
            for t in range(1, 6):  # swags between the arms
                b = a + (t / 6) * 2 * math.pi / n
                sag = math.sin(t / 6 * math.pi) * 0.2 * s
                BATCH.sphere((x + r * s * math.cos(b), y + dy * s - sag, z + r * s * math.sin(b)), 0.02 * s, crystal, ico=True)
    # long cascade of drops below the bowl
    for i in range(60):
        a = i * 2.4
        rr = 0.1 + (i % 11) * 0.075
        for d in range(9 - (i % 11) // 2):
            BATCH.sphere((x + rr * s * math.cos(a), y - (0.2 + d * 0.13 + (i % 5) * 0.05) * s, z + rr * s * math.sin(a)), 0.03 * s, crystal, ico=True)
    for k in range(2):
        l = bpy.data.lights.new("chand", "POINT")
        l.energy = 500 * s
        l.color = P.srgb("#FFDDB0")[:3]
        l.shadow_soft_size = 1.0 * s
        o = P.link(bpy.data.objects.new("chand", l))
        o.location = (x, y + (0.3 + k * 0.8) * s, z)


def build_hall(scale=0.55, front=True):
    before = set(bpy.data.objects)
    g = P.gold()
    paint = P.mat("paint", "#F5F2EC", 0.42)
    wall = P.mat("hallwall", "#F2EEE7", 0.55, bump=0.01, bump_scale=200)
    marble = P.marble_mat("#F4F1EB", "#D3CCBF", 0.12)
    crystal = crystal_mat()
    # floor and its medallion
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, FLOOR, -D / 2))
    fl = bpy.context.object
    fl.rotation_euler = (math.pi / 2, 0, 0)
    fl.scale = (2 * X, D, 1)
    fl.data.materials.append(floor_mat())
    for r, w in ((3.0, 0.03), (2.75, 0.015), (1.6, 0.02), (0.6, 0.02)):
        ring(r, w, FLOOR + 0.002, CENTER_Z, g)
    for i in range(16):  # star rays of the medallion
        a = i * math.pi / 8
        P.curve_obj("ray", [(0.6 * math.cos(a), FLOOR + 0.004, CENTER_Z + 0.6 * math.sin(a)),
                            ((1.6 if i % 2 else 2.75) * math.cos(a), FLOOR + 0.004, CENTER_Z + (1.6 if i % 2 else 2.75) * math.sin(a))],
                    g, 0.012, res=2, poly=True)
    # walls, pilasters and columns
    for s in (-1, 1):
        P.box("wall", (0.3, CEIL, D), (s * (X + 0.15), Y(CEIL / 2), -D / 2), wall)
        for z in (-2.5, -6.0, -9.5):
            column(s * (X - 1.4), z, GAL_Y, marble, g, paint)
            column(s * (X - 1.4), z - 0.0, 0.01, marble, g, paint) if False else None
        for z in (-2.5, -6.0, -9.5, -13.0, -16.5):
            column(s * (X - 0.55), z, CEIL - 0.9, marble, g, paint, r=0.26)
            # gilt wall sconce
            candelabra(s * (X - 0.25), Y(3.2), z + 1.75, g, s=0.7)
    P.box("back", (2 * X, CEIL, 0.3), (0, Y(CEIL / 2), -D - 0.15), wall)
    if front:  # in the film the carved door's wall closes the hall instead
        P.box("front", (2 * X, CEIL, 0.3), (0, Y(CEIL / 2), 0.15 - 0.6), wall).visible_camera = False
    # entablature and coffered ceiling with a glowing dome over the chandelier
    for s in (-1, 1):
        P.box("cornice", (0.7, 0.5, D), (s * (X - 0.3), Y(CEIL - 0.85), -D / 2), paint, bevel=0.05)
        P.curve_obj("corniceGold", [(s * (X - 0.66), Y(CEIL - 1.0), 0), (s * (X - 0.66), Y(CEIL - 1.0), -D)], g, 0.03, res=2, poly=True)
    P.box("ceiling", (2 * X, 0.3, D), (0, Y(CEIL + 0.15), -D / 2), paint)
    for i in range(-3, 4):
        P.box("beamX", (0.18, 0.3, D), (i * 2.0, Y(CEIL - 0.15), -D / 2), paint, bevel=0.03)
    for j in range(10):
        P.box("beamZ", (2 * X, 0.3, 0.18), (0, Y(CEIL - 0.15), -j * 2.0), paint, bevel=0.03)
    dome = emissive("dome", "#FFF4E2", 0.7)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=3.2, location=(0, Y(CEIL), CENTER_Z), segments=64, ring_count=32)
    d = bpy.context.object
    d.scale = (1, 0.45, 1)
    d.data.materials.append(dome)
    ring(3.25, 0.06, Y(CEIL - 0.02), CENTER_Z, g)
    # staircase, landing, gallery
    for s_ in (-1, 1):
        twin_flight(s_, paint, marble, g)
    gallery(paint, marble, g)
    # balustrades: the landing reads as a terrace, the back gallery as a bridge
    for s in (-1, 1):
        # the arms arrive at x = +-2.65: balustrade between them and outside them
        baluster_row([(s * 0.05, Y(LAND_Y), LAND_Z + 0.15), (s * 1.75, Y(LAND_Y), LAND_Z + 0.15)], 0.9, paint, g)
        baluster_row([(s * 3.55, Y(LAND_Y), LAND_Z + 0.15), (s * (X - 0.3), Y(LAND_Y), LAND_Z + 0.15)], 0.9, paint, g)
        for xx in (1.75, 3.55):
            P.box("lnewel", (0.36, 1.2, 0.36), (s * xx, Y(LAND_Y + 0.6), LAND_Z + 0.15), marble, bevel=0.03)
    baluster_row([(-X + 0.3, Y(GAL_Y), -D + 2.25), (X - 0.3, Y(GAL_Y), -D + 2.25)], 0.85, paint, g)
    chandelier(0, Y(6.3), CENTER_Z, 1.25, g, crystal)
    for s in (-1, 1):
        chandelier(s * 4.2, Y(6.3), -14.5, 0.6, g, crystal)
    # high-key fill: the hall must read bright cream, not gold-dark
    back_wall(g, paint)
    P.area("hallKey", (0, Y(CEIL - 0.5), -6), 8, 420, "#FBF9F6", target=(0, FLOOR, -9))
    P.area("hallBack", (0, Y(CEIL - 0.5), -15), 8, 360, "#FAF7F2", target=(0, FLOOR, -12))
    P.area("hallFront", (0, Y(4), -1.0), 6, 160, "#FCFBF8", target=(0, Y(2), -14))
    BATCH.flush()
    # the hall is a model: scaling it about the doorway's foot moves the staircase back into the frame
    root = P.link(bpy.data.objects.new("hallRoot", None))
    root.location = (0, FLOOR, 0)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before - {root}:
        if o.parent is None:
            o.parent = root
            o.matrix_parent_inverse = root.matrix_world.inverted()
        if o.type == "LIGHT":
            o.data.energy *= scale ** 2
            if o.data.type == "AREA":
                o.data.size *= scale
            else:
                o.data.shadow_soft_size *= scale
    root.scale = (scale, scale, scale)
    bpy.context.view_layer.update()
    return root
