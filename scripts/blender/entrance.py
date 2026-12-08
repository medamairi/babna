"""Babna 3D entrance (the door the camera flies through), modelled, lit and baked in Blender Cycles.

All the light (sun, sky bounce, contact shadows) is baked into small textures, and the app draws the
model unlit in Three.js: it looks like a film render but runs at 60 fps on phones.

Usage: python scripts/blender/entrance.py CODE PALETTE(1-3) OUTDIR [BAKE_SAMPLES] [preview]
Writes OUTDIR/CODE-PALETTE.glb and a still of its first frame, OUTDIR/CODE-PALETTE.webp.

Four kinds of entrance (KIND below, mirrored in src/lib/entrances.ts), animated by the app from node names:
  door      leaf_L / leaf_R swing on their hinges
  sliding   slide_L / slide_R glass leaves slide into the wall (glass panes are child meshes glass*)
  curtain   curtain_L / curtain_R gather towards the sides (they scale on x from the outer edge)
  envelope  flap folds up and back, card rises out of the envelope and turns to face the guest
"""
import math
import os
import random
import sys

import bpy  # noqa: I001
import bmesh
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from lib import (arch_points, cyl, emissive, foliage, mat, mix_hex, palette, put, rect_points, reset, srgb,  # noqa: E402
                 wall_with_opening)

CODE, PAL, OUT = sys.argv[1], int(sys.argv[2]) - 1, sys.argv[3]
BS = int(sys.argv[4]) if len(sys.argv) > 4 else 64
PREVIEW = len(sys.argv) > 5 and sys.argv[5] == "preview"
os.makedirs(OUT, exist_ok=True)
P = palette(CODE, PAL)

GOLD = "#D9B56A"
# Which entrance each template plays (Mohamed, 2026-12-06: more variety, not a door everywhere).
KIND = {"W1": "envelope", "W3": "envelope", "J1": "envelope", "J2": "envelope", "P1": "curtain", "P2": "curtain",
        "C1": "sliding", "C2": "sliding", "C3": "sliding"}.get(CODE, "door")
# Each template's entrance: opening shape, leaf style, colours and what stands around the door.
STYLES = {
    "W1": dict(shape="arch", leaf="studded", decor="olive", wall=P["light"], leafc=P["light"], panel=P["sky"], metal=P["accent"]),
    "W2": dict(shape="arch", leaf="studded", decor="olive", wall=P["light"], leafc=P["light"], panel=P["sky"], metal=P["accent"]),
    "W3": dict(shape="arch", leaf="studded", decor="olive", wall=P["light"], leafc=mix_hex(P["light"], P["sky"], 0.3), panel=P["sky"],
               metal=P["accent"]),
    "W4": dict(shape="arch", leaf="studded", decor="bougainvillea", wall="#FFFFFF", leafc=P["deep"], panel=mix_hex(P["deep"], "#FFFFFF", 0.25),
               metal=mix_hex(P["ink"], "#FFFFFF", 0.15), flower=P["accent"]),
    "J1": dict(shape="arch", leaf="panel", decor="palm", wall=P["light"], leafc=mix_hex(P["mid"], "#FFFFFF", 0.35),
               panel=mix_hex(P["sky"], "#FFFFFF", 0.3), metal=GOLD),
    "J2": dict(shape="arch", leaf="panel", decor="olive", wall=P["light"], leafc=mix_hex(P["mid"], "#FFFFFF", 0.2),
               panel=mix_hex(P["sky"], "#FFFFFF", 0.2), metal=GOLD),
    "J7": dict(shape="arch", leaf="panel", decor="olive", wall=P["light"], leafc=mix_hex(P["deep"], "#FFFFFF", 0.35),
               panel=mix_hex(P["sky"], "#FFFFFF", 0.2), metal=GOLD),
    "P1": dict(shape="arch", leaf="lacquer", decor="balloons", wall=P["light"], leafc=mix_hex(P["sky"], "#FFFFFF", 0.15),
               panel=mix_hex(P["mid"], "#FFFFFF", 0.2), metal="#E8E8EC"),
    "P2": dict(shape="arch", leaf="lacquer", decor="balloons", wall=P["light"], leafc=mix_hex(P["sky"], "#FFFFFF", 0.15),
               panel=mix_hex(P["mid"], "#FFFFFF", 0.3), metal="#E8E8EC"),
    "C1": dict(shape="rect", leaf="glass", decor="boxwood", wall="#FFFFFF", leafc=mix_hex(P["ink"], "#FFFFFF", 0.66), panel=P["sky"],
               metal=mix_hex(P["ink"], "#FFFFFF", 0.5)),
    "C2": dict(shape="rect", leaf="glass", decor="boxwood", wall="#FFFFFF", leafc=mix_hex(P["ink"], "#FFFFFF", 0.66), panel=P["sky"],
               metal=mix_hex(P["ink"], "#FFFFFF", 0.5)),
    "C3": dict(shape="rect", leaf="glass", decor="boxwood", wall="#FFFFFF", leafc=mix_hex(P["ink"], "#FFFFFF", 0.66), panel=P["sky"],
               metal=mix_hex(P["ink"], "#FFFFFF", 0.5)),
}
S = STYLES[CODE]

reset(exposure=-1.2)
sc = bpy.context.scene

M_WALL = mat("plaster", S["wall"], 0.9, bump=0.12)
M_WOOD = mat("woodpaint", S["leafc"], 0.35 if S["leaf"] == "lacquer" else 0.45, bump=0.03, scale=180,
             coat=0.6 if S["leaf"] == "lacquer" else 0.0)
M_PANEL = mat("panel", S["panel"], 0.5)
M_METAL = mat("brass", S["metal"], 0.28, 1.0 if S["leaf"] != "lacquer" else 0.6)
M_STONE = mat("stone", mix_hex(S["wall"], P["sky"], 0.5), 0.55, bump=0.2, scale=14)
M_LEAF = mat("olive", "#93A585", 0.6)
M_TRUNK = mat("trunk", "#8B7B66", 0.8)

# Opening: width OW, springline SP (arch) or height TOP (rectangle). Same size for every template, so
# the camera script (src/scenes/door-3d/cinematic.ts) fits them all.
OW, SP, T_WALL, T_LEAF = 1.7, 2.05, 0.45, 0.08
R = OW / 2
TOP = SP + R


def prism(name, pts, y0, depth, material, bevel=0.008):
    bm = bmesh.new()
    front = [bm.verts.new((x, y0, z)) for x, z in pts]
    back = [bm.verts.new((x, y0 + depth, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    put(o, material)
    if bevel:
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 2
        md.limit_method = "ANGLE"
    return o


def leaf_shape(side):
    """One leaf: half of the opening, hinge on the outer edge, 1.2 cm clearance all round."""
    r = R - 0.012
    if S["shape"] == "rect":
        x0, x1 = (-r, -0.004) if side == "L" else (0.004, r)
        return [(x0, 0.012), (x1, 0.012), (x1, TOP - 0.012), (x0, TOP - 0.012)]
    if side == "L":
        pts = [(-r, 0.012), (-0.004, 0.012), (-0.004, SP + r)]
        for i in range(1, 25):
            a = math.pi / 2 + (math.pi / 2) * i / 24
            pts.append((r * math.cos(a), SP + r * math.sin(a)))
    else:
        pts = [(0.004, 0.012), (r, 0.012)]
        for i in range(0, 24):
            a = (math.pi / 2) * i / 24
            pts.append((r * math.cos(a), SP + r * math.sin(a)))
        pts.append((0.004, SP + r))
    return pts


def inset(pts, k, cx, cz):
    return [(cx + (x - cx) * k, cz + (z - cz) * k) for x, z in pts]


class Studs:
    """Many small brass studs in one mesh (fast to build, one object to bake)."""

    def __init__(self, name):
        self.bm = bmesh.new()
        self.name = name

    def add(self, loc, r=0.016):
        m = Matrix.Translation(Vector(loc)) @ Matrix.Diagonal((r, r * 0.55, r, 1))
        bmesh.ops.create_uvsphere(self.bm, u_segments=8, v_segments=4, radius=1.0, matrix=m)

    def obj(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for p in me.polygons:
            p.use_smooth = True
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        return put(o, M_METAL)


def ring(loc, rr, thick, material=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=rr, minor_radius=thick, major_segments=48, minor_segments=6,
                                     location=loc, rotation=(math.pi / 2, 0, 0))
    return put(bpy.context.object, material or M_METAL)


def join_all(parts, base):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        bpy.context.view_layer.objects.active = p
        for m in list(p.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        p.select_set(True)
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    return base


def build_leaf(side):
    sx = -1 if side == "L" else 1
    parts = []
    glass = None
    if S["leaf"] == "glass":
        # slim metal frame, a pull bar, and a glass pane (child mesh, see-through in the app)
        x_out, x_in = sx * (R - 0.012), sx * 0.004
        f = 0.06
        xs = sorted((x_out, x_in))
        base = None
        for (a, b, c, d) in ((xs[0], xs[0] + f, 0.012, TOP - 0.012), (xs[1] - f, xs[1], 0.012, TOP - 0.012),
                             (xs[0], xs[1], 0.012, 0.012 + 0.14), (xs[0], xs[1], TOP - 0.012 - f, TOP - 0.012)):
            o = prism(f"frame{side}", [(a, c), (b, c), (b, d), (a, d)], -T_LEAF, T_LEAF * 0.7, M_METAL, bevel=0.004)
            base = base or o
            parts.append(o)
        bar_x = sx * 0.11
        parts.append(cyl((bar_x, -T_LEAF - 0.06, 1.1), 0.014, 1.1, M_METAL, verts=16))
        for z in (0.62, 1.58):
            parts.append(cyl((bar_x, -T_LEAF - 0.03, z), 0.01, 0.06, M_METAL, verts=12, rot=(math.pi / 2, 0, 0)))
        glass = prism(f"glass{side}", [(xs[0] + f, 0.152), (xs[1] - f, 0.152), (xs[1] - f, TOP - 0.072), (xs[0] + f, TOP - 0.072)],
                      -T_LEAF * 0.5, 0.012, mat("glass", "#FFFFFF", 0.02, transmission=1.0), bevel=0)
    else:
        base = prism(f"leaf{side}", leaf_shape(side), -T_LEAF, T_LEAF, M_WOOD)
        parts.append(base)
        cx, cz = sx * R / 2, SP * 0.55
        if S["leaf"] in ("studded", "panel"):
            parts.append(prism(f"panel{side}", inset(leaf_shape(side), 0.8, cx, cz), -T_LEAF - 0.012, 0.012, M_PANEL))
        if S["leaf"] == "panel":
            # a second, lower raised panel and a slim brass handle
            parts.append(prism(f"panel2{side}", inset(leaf_shape(side), 0.6, cx, SP * 0.3), -T_LEAF - 0.024, 0.012, M_WOOD))
            parts.append(cyl((sx * 0.1, -T_LEAF - 0.04, 1.1), 0.012, 0.36, M_METAL, verts=12))
        if S["leaf"] == "lacquer":
            # a round porthole with a brass rim and a long pull
            parts.append(ring((sx * R * 0.5, -T_LEAF - 0.01, SP * 0.95), 0.2, 0.014))
            parts.append(prism(f"disc{side}", [(sx * R * 0.5 + 0.19 * math.cos(a), SP * 0.95 + 0.19 * math.sin(a))
                                                for a in [2 * math.pi * k / 48 for k in range(48)]], -T_LEAF - 0.006, 0.006, M_PANEL, bevel=0))
            parts.append(cyl((sx * 0.1, -T_LEAF - 0.05, 1.05), 0.016, 0.8, M_METAL, verts=16))
        if S["leaf"] == "studded":
            st = Studs(f"studs{side}")
            outline = inset(leaf_shape(side), 0.9, cx, cz)
            for (x1, z1), (x2, z2) in zip(outline, outline[1:] + outline[:1]):
                steps = max(1, int(math.hypot(x2 - x1, z2 - z1) / 0.11))
                for k in range(steps):
                    t = k / steps
                    st.add((x1 + (x2 - x1) * t, -T_LEAF - 0.004, z1 + (z2 - z1) * t))
            st.add((sx * 0.16, -T_LEAF - 0.01, 1.23), 0.024)
            mz, mx = SP * 0.86, sx * R * 0.5
            st.add((mx, -T_LEAF - 0.014, mz), 0.03)
            for k in range(8):
                a = k * math.pi / 4
                st.add((mx + 0.108 * math.cos(a), -T_LEAF - 0.014, mz + 0.108 * math.sin(a)), 0.011)
            parts.append(st.obj())
            parts.append(ring((sx * 0.16, -T_LEAF - 0.03, 1.15), 0.07, 0.009))
            for rr in (0.13, 0.085):
                parts.append(ring((mx, -T_LEAF - 0.016, mz), rr, 0.006))
    join_all(parts, base)
    bpy.context.scene.cursor.location = (sx * R, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    base.name = f"leaf_{side}"
    if glass:
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = glass
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        glass.parent = base
        glass.matrix_parent_inverse = base.matrix_world.inverted()
        glass.name = f"glass_{side}"
    return base, glass


def balloon_cluster(x, y, seed):
    rnd = random.Random(seed)
    cols = [P["sky"], P["mid"], P["accent"], P["deep"], "#FFFFFF"]
    objs = []
    bm = bmesh.new()
    for k in range(7):
        loc = Vector((x + rnd.uniform(-0.35, 0.35), y + rnd.uniform(-0.25, 0.25), 2.3 + rnd.uniform(-0.25, 0.55)))
        r = rnd.uniform(0.2, 0.28)
        m = mat(f"balloon{k}", mix_hex(cols[(k + seed) % len(cols)], "#FFFFFF", 0.1), 0.12, coat=0.6)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=loc)
        b = bpy.context.object
        b.scale.z = 1.12
        objs.append(put(b, m, smooth=True))
        # string down to a small weight on the ground
        a, c = loc - Vector((0, 0, r * 1.12)), Vector((x, y, 0.08))
        mid = (a + c) / 2
        d = a - c
        rot = d.to_track_quat("Z", "Y").to_euler()
        objs.append(cyl(tuple(mid), 0.003, d.length, mat("string", "#FFFFFF", 0.5), verts=6, rot=tuple(rot)))
    objs.append(cyl((x, y, 0.05), 0.07, 0.1, M_METAL, verts=24, bevel=0.01))
    bm.free()
    return objs


def build_facade():
    inner = arch_points(OW, SP, 96) if S["shape"] == "arch" else rect_points(OW, TOP, 8)
    wall = wall_with_opening("wall", 5.6, 7.5, inner, T_WALL, -T_WALL, M_WALL)
    trim = []
    if S["shape"] == "arch":
        bpy.ops.mesh.primitive_torus_add(major_radius=R + 0.09, minor_radius=0.018, major_segments=128, minor_segments=10,
                                         location=(0, -T_WALL - 0.01, SP), rotation=(math.pi / 2, 0, 0))
        tr = bpy.context.object
        bm = bmesh.new()
        bm.from_mesh(tr.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.001], context="VERTS")
        bm.to_mesh(tr.data)
        bm.free()
        trim.append(put(tr, M_METAL))
        for s in (-1, 1):
            trim.append(cyl((s * (R + 0.09), -T_WALL - 0.01, SP / 2), 0.018, SP, M_METAL, verts=10))
    else:
        # a slim metal portal and a canopy over a modern glass entrance
        for s in (-1, 1):
            trim.append(prism("jamb", [(s * (R + 0.02), 0), (s * (R + 0.09), 0), (s * (R + 0.09), TOP + 0.09), (s * (R + 0.02), TOP + 0.09)],
                              -T_WALL - 0.03, 0.04, M_METAL, bevel=0.003))
        trim.append(prism("head", [(-R - 0.09, TOP + 0.02), (R + 0.09, TOP + 0.02), (R + 0.09, TOP + 0.09), (-R - 0.09, TOP + 0.09)],
                          -T_WALL - 0.03, 0.04, M_METAL, bevel=0.003))
        trim.append(prism("canopy", [(-1.4, TOP + 0.35), (1.4, TOP + 0.35), (1.4, TOP + 0.45), (-1.4, TOP + 0.45)],
                          -T_WALL - 1.1, 1.1, mat("canopy", mix_hex(P["light"], "#FFFFFF", 0.5), 0.4), bevel=0.01))
        trim.append(prism("sign", [(-0.6, TOP + 0.6), (0.6, TOP + 0.6), (0.6, TOP + 0.95), (-0.6, TOP + 0.95)],
                          -T_WALL - 0.02, 0.02, mat("sign", P["sky"], 0.3), bevel=0.004))
    # threshold, steps and the ground (light stone, so the baked contact shadows read well)
    for i, (d, h) in enumerate(((0.9, -0.006), (1.3, -0.146))):
        bpy.ops.mesh.primitive_cube_add(location=(0, -T_WALL - d / 2 + 0.2, h - 0.07))
        st = bpy.context.object
        st.scale = (1.4 + i * 0.5, d / 2, 0.07)
        bpy.ops.object.transform_apply(scale=True)
        md = st.modifiers.new("b", "BEVEL")
        md.width = 0.01
        md.segments = 2
        trim.append(put(st, M_STONE))
    bpy.ops.mesh.primitive_cube_add(location=(0, -T_WALL / 2 - 0.05, -0.045))
    sl = bpy.context.object
    sl.scale = (R + 0.05, T_WALL / 2 + 0.25, 0.05)
    bpy.ops.object.transform_apply(scale=True)
    trim.append(put(sl, M_STONE))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -T_WALL - 3.0, -0.21))
    gr = bpy.context.object
    gr.scale = (7, 5.6, 1)
    bpy.ops.object.transform_apply(scale=True)
    trim.append(put(gr, M_STONE))

    plants = []
    decor = S["decor"]
    for s in (-1, 1):
        x, y = s * 1.42, -T_WALL - 0.55
        if decor in ("olive", "palm", "bougainvillea"):
            plants.append(cyl((x, y, 0.31), 0.3, 0.62, M_WALL, bevel=0.03))
            plants.append(cyl((x, y, 1.3), 0.035, 1.5, M_TRUNK, verts=10))
            leafc = {"olive": M_LEAF, "palm": mat("palm", "#86A97F", 0.6), "bougainvillea": M_LEAF}[decor]
            plants += foliage((x, y, 2.15), 0.55, 0.85, 220, leafc, 7 + s, leaf=0.085, spread_y=0.6, lowpoly=True)
        elif decor == "boxwood":
            plants.append(prism("planter", [(x - 0.32, 0), (x + 0.32, 0), (x + 0.32, 0.62), (x - 0.32, 0.62)], y - 0.32, 0.64,
                                mat("planter", mix_hex(P["light"], P["sky"], 0.4), 0.4), bevel=0.02))
            plants += foliage((x, y, 1.05), 0.34, 0.6, 260, mat("box", "#7FA27A", 0.65), 9 + s, leaf=0.065, spread_y=1.0, lowpoly=True)
        elif decor == "balloons":
            plants += balloon_cluster(x, y, 3 + s)
    if decor == "bougainvillea":
        fl = mat("bougainvillea", S.get("flower", "#E9A6B8"), 0.55)
        for k, (x, z, r) in enumerate(((-1.25, 3.9, 0.75), (-0.5, 3.75, 0.5), (-1.7, 3.0, 0.45), (1.3, 4.0, 0.55))):
            plants += foliage((x, -T_WALL - 0.12, z), r, 0.7, 340, fl, 31 + k, leaf=0.05, squash=(1, 0.6, 0.8), spread_y=0.25, lowpoly=True)
            plants += foliage((x, -T_WALL - 0.08, z - 0.05), r, 0.7, 90, M_LEAF, 51 + k, leaf=0.05, spread_y=0.25, lowpoly=True)
    out = [wall]
    for name, ps in (("trim", trim), ("plants", plants)):
        ps = [p for p in ps if p]
        if ps:
            o = join_all(ps, ps[0])
            o.name = name
            out.append(o)
    return out


def build_curtain(side):
    """A pleated velvet curtain over half the opening; its origin is on the outer edge so it gathers there."""
    sx = -1 if side == "L" else 1
    nx, nz = 72, 2
    w, h, y = R + 0.06, TOP + 0.12, -T_WALL * 0.5
    bm = bmesh.new()
    rows = []
    for j in range(nz + 1):
        z = h * j / nz
        row = []
        for i in range(nx + 1):
            u = i / nx
            x = sx * (0.0 + w * u) - sx * 0.03
            row.append(bm.verts.new((x, y + 0.03 * math.sin(u * w / 0.15 * 2 * math.pi), z)))
        rows.append(row)
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    me = bpy.data.meshes.new(f"curtain{side}")
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new(f"curtain_{side}", me)
    bpy.context.collection.objects.link(o)
    put(o, mat("velvet", mix_hex(P["mid"], "#FFFFFF", 0.25), 0.62, bump=0.02, scale=300), smooth=True)
    bpy.context.scene.cursor.location = (sx * (R + 0.03), 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o


# Envelope: 1.2 m x 0.84 m, centred at the camera's height, 0.3 m in front of a paper backdrop.
EW, EH, EC, EY = 1.2, 0.84, 1.65, -0.3


def build_envelope():
    z0, z1 = EC - EH / 2, EC + EH / 2
    paper = mat("paper", mix_hex(P["light"], "#FFFFFF", 0.55), 0.8, bump=0.015, scale=400)
    lining = mat("lining", mix_hex(P["sky"], "#FFFFFF", 0.35), 0.7)
    gold = mat("gold", GOLD, 0.3, 1.0)
    backdrop = prism("backdrop", [(-4, -1), (4, -1), (4, 6), (-4, 6)], 0.0, 0.05, mat("backdrop", mix_hex(P["light"], "#F4F1EA", 0.4), 0.9,
                                                                                         bump=0.05, scale=30), bevel=0)
    body = [prism("back", [(-EW / 2, z0), (EW / 2, z0), (EW / 2, z1), (-EW / 2, z1)], EY, 0.006, lining, bevel=0),
            prism("pocket", [(-EW / 2, z0), (EW / 2, z0), (EW / 2, z1), (0, EC - 0.04), (-EW / 2, z1)], EY - 0.022, 0.005, paper, bevel=0.002)]
    body = join_all(body, body[0])
    body.name = "envelope"
    # card: cream, a gold frame and a small gold ring (the names appear on the page after the reveal)
    cw, ch = EW - 0.1, EH - 0.07
    cz = z0 + 0.035 + ch / 2
    card = [prism("card", [(-cw / 2, cz - ch / 2), (cw / 2, cz - ch / 2), (cw / 2, cz + ch / 2), (-cw / 2, cz + ch / 2)], EY - 0.012, 0.004,
                  mat("cardstock", "#FFFDF8", 0.6, bump=0.01, scale=500), bevel=0.001)]
    b, t = 0.045, 0.006
    for (a, c, d, e) in ((-cw / 2 + b, cz - ch / 2 + b, cw / 2 - b, cz - ch / 2 + b + t), (-cw / 2 + b, cz + ch / 2 - b - t, cw / 2 - b, cz + ch / 2 - b),
                         (-cw / 2 + b, cz - ch / 2 + b, -cw / 2 + b + t, cz + ch / 2 - b), (cw / 2 - b - t, cz - ch / 2 + b, cw / 2 - b, cz + ch / 2 - b)):
        card.append(prism("frame", [(a, c), (d, c), (d, e), (a, e)], EY - 0.0135, 0.0015, gold, bevel=0))
    card.append(ring((0, EY - 0.014, cz + 0.05), 0.09, 0.005, gold))
    card = join_all(card, card[0])
    card.name = "card"
    bpy.context.scene.cursor.location = (0, EY - 0.01, cz)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = card
    card.select_set(True)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    # flap and its wax seal; the pivot sits behind the card, so the opened flap stands behind it
    flap = [prism("flap", [(-EW / 2, z1), (EW / 2, z1), (0, z1 - 0.56)], EY - 0.03, 0.005, paper, bevel=0.002)]
    flap.append(cyl((0, EY - 0.036, z1 - 0.5), 0.075, 0.012, mat("wax", mix_hex(P["deep"], P["accent"], 0.4), 0.35), verts=32,
                    rot=(math.pi / 2, 0, 0), bevel=0.004))
    flap.append(ring((0, EY - 0.043, z1 - 0.5), 0.045, 0.006, mat("wax2", mix_hex(P["deep"], P["accent"], 0.4), 0.3)))
    flap = join_all(flap, flap[0])
    flap.name = "flap"
    bpy.context.scene.cursor.location = (0, EY + 0.004, z1)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = flap
    flap.select_set(True)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    # a few sprigs around the envelope, as on a styled flat lay
    decor = []
    leafm = mat("sprig", "#93A585" if S["decor"] != "palm" else "#86A97F", 0.6)
    for k, (x, z, r) in enumerate(((-0.75, z0 - 0.05, 0.32), (0.78, z1 + 0.08, 0.28), (0.95, z0 + 0.05, 0.2), (-0.9, z1 + 0.2, 0.18))):
        decor += foliage((x, -0.1, z), r, 0.4, 120, leafm, 61 + k, leaf=0.06, squash=(1, 0.3, 0.8), spread_y=0.15, lowpoly=True)
    for k, (x, z) in enumerate(((-0.55, z1 + 0.35), (0.4, z0 - 0.3), (0.95, EC + 0.1), (-1.0, EC - 0.2), (0.15, z1 + 0.55))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.018 + 0.006 * (k % 2), location=(x, -0.04, z))
        decor.append(put(bpy.context.object, gold, smooth=True))
    back = join_all([backdrop, *decor], backdrop)
    back.name = "backdrop"
    return [back, body], flap, card


if KIND == "envelope":
    facade, leafL, leafR = build_envelope()
    glasses = []
else:
    facade = build_facade()
    if KIND == "curtain":
        leafL, leafR = build_curtain("L"), build_curtain("R")
        glasses = []
    else:
        leafL, glassL = build_leaf("L")
        leafR, glassR = build_leaf("R")
        glasses = [g for g in (glassL, glassR) if g]
        if KIND == "sliding":
            leafL.name, leafR.name = "slide_L", "slide_R"
START_Z = 3.6 if KIND == "envelope" else 6.2  # camera distance at t = 0 (src/scenes/door-3d/cinematic.ts)

w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = srgb(mix_hex(P["light"], "#F4F1EA", 0.5))
bg.inputs["Strength"].default_value = 1.4
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(55), 0, math.radians(-35)))
sun = bpy.context.object
sun.data.energy = 3.2
sun.data.angle = math.radians(4)
sun.data.color = srgb("#FFEBD2")[:3]

bpy.ops.object.camera_add(location=(0, -START_Z - 0.45, 1.65), rotation=(math.radians(90), 0, 0))
cam = bpy.context.object
cam.data.lens = 34
cam.data.sensor_fit = "VERTICAL"
cam.data.sensor_height = 36
sc.camera = cam

if PREVIEW:
    sc.cycles.samples = BS
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 390, 844
    sc.render.film_transparent = True
    sc.render.filepath = os.path.join(OUT, f"{CODE}-{PAL + 1}-preview.png")
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# Bakes ignore the view transform: scale the light so the brightest plaster stays below 1.0.
sun.data.energy *= 0.42
bg.inputs["Strength"].default_value *= 0.42

# Cover: the closed door as the app's first frame shows it (camera of cinematic.ts at t = 0). Same light
# as the bake, plain sRGB at the app's 1.05 gain, so the hand-over to the 3D is seamless.
cover_cam = bpy.data.objects.new("cover_cam", bpy.data.cameras.new("cover_cam"))
sc.collection.objects.link(cover_cam)
cover_cam.data.sensor_fit = "VERTICAL"
cover_cam.data.sensor_height = 36
cover_cam.data.lens = 18 / math.tan(math.radians(25))
# Level and face-on (Mohamed, 2026-12-06: the door must look straight, not tilted).
cover_cam.location = (0, -START_Z, 1.65)
cover_cam.rotation_euler = (math.radians(90), 0, 0)
sc.camera = cover_cam
sc.view_settings.view_transform = "Standard"
sc.view_settings.exposure = math.log2(1.05)
sc.cycles.samples = max(32, BS)
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 780, 1688
sc.render.film_transparent = False
sc.render.image_settings.file_format = "WEBP"
sc.render.image_settings.quality = 84
sc.render.filepath = os.path.join(OUT, f"{CODE}-{PAL + 1}.webp")
# The app draws the glass at 32 % over the bright light beyond the door: show the cover glass the same
# way (flat, unlit) rather than as real glass, which reads grey against the dark lobby behind it.
glass_look = emissive("glass_cover", mix_hex(mix_hex(P["light"], "#FFFFFF", 0.6), mix_hex(P["sky"], "#FFFFFF", 0.25), 0.45), 0.93)
for g in glasses:
    g.data.materials.clear()
    g.data.materials.append(glass_look)
bpy.ops.render.render(write_still=True)
print("cover", CODE, PAL + 1, flush=True)

sc.cycles.samples = BS
sc.cycles.use_denoising = False
sc.cycles.bake_type = "COMBINED"
sc.render.bake.margin = 8
for g in glasses:
    g.hide_render = True


def bake(obj, size):
    for i, m in enumerate(obj.data.materials):
        obj.data.materials[i] = m.copy()
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new(f"{obj.name}_bake", size, size)
    for m in obj.data.materials:
        tex = m.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = img
        m.node_tree.nodes.active = tex
    bpy.ops.object.bake(type="COMBINED")
    baked = bpy.data.materials.new(f"{obj.name}_baked")
    baked.use_nodes = True
    nt = baked.node_tree
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = img
    nt.links.new(tx.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    obj.data.materials.clear()
    obj.data.materials.append(baked)
    img.pack()
    print("baked", obj.name, flush=True)


if KIND == "envelope":
    # flap and card lit as they are once open/out of the envelope (both sides of the flap are seen);
    # the rest lit with both gone
    facade[1].hide_render = True
    leafR.hide_render = True
    bake(leafL, 1024)
    leafR.hide_render = False
    leafL.hide_render = True
    bake(leafR, 1024)
    facade[1].hide_render = False
else:
    bake(leafL, 1024)
    bake(leafR, 1024)
leafL.hide_render = leafR.hide_render = True  # the facade is lit as when the door is open
for o in facade:
    bake(o, 2048 if o.name == "wall" else 1024)
leafL.hide_render = leafR.hide_render = False
for g in glasses:
    g.hide_render = False
    gm = mat("glass_tint", mix_hex(P["sky"], "#FFFFFF", 0.4), 0.1)
    g.data.materials.clear()
    g.data.materials.append(gm)

bpy.ops.object.select_all(action="DESELECT")
for o in (*facade, leafL, leafR, *glasses):
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, f"{CODE}-{PAL + 1}.glb"),
    use_selection=True,
    export_format="GLB",
    export_image_format="WEBP",
    export_image_quality=80,
    export_apply=True,
    export_yup=True,
    export_materials="EXPORT",
    export_normals=False,
)
print("exported", CODE, PAL + 1, flush=True)
