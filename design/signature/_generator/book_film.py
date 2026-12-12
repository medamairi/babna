"""Hikayetna opening film (Dec 12 2026, Mohamed sent a video of a book opening: "our book needs to be the same,
even the cover"). An ivory book with gilt filigree, a painted sprig and gold corner caps lies on a linen cloth
on an old table in warm window light. The cover lifts and falls open to the left, two leaves turn after it, and
the camera, moving from the first frame of the opening, comes down over the right-hand page until the aged
leaf fills the screen: the invitation page (same parchment) takes over from there. One page, nothing off screen,
no stamp. The cover art is drawn by book_cover.py into _generator/book/ (committed).

Run: python3 book_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as PNG; "cover" renders frame 0 alone. Rendered by the render-palais
  workflow (request "script": "book_film.py", "dest": "book").
"""
import math
import os
import sys

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.environ.get("BOOK_TEX", os.path.join(HERE, "book"))  # drawn by book_cover.py, committed

import bpy  # noqa: E402,F401  (bpy must load before bmesh)
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

os.makedirs(out, exist_ok=True)
FPS = 30
HOLD = 12
# the book (metres-ish units): 1.0 x 1.4, block 0.2 thick, boards 0.025
BW, BH = 1.0, 1.4
BOARD = 0.034
BLOCK = 0.2
OVER = 0.02
ZTOP = BOARD + BLOCK            # top of the page block
HINGE_X = -BW / 2 - OVER        # the front cover's hinge, along the spine
COVER_A, COVER_B = 12, 46       # the cover swings open
LEAVES = [(32, 62), (44, 74)]   # two leaves turn after it
MOVE_A, MOVE_B = 12, 120        # the camera moves from the first frame of the opening
REST = math.radians(193)        # past flat: the open cover slopes down from the spine to the table


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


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


def image(nt, path, non_color=False):
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(path)
    if non_color:
        t.image.colorspace_settings.name = "Non-Color"
    t.interpolation = "Cubic"
    return t


def cover_mat():
    """Aged ivory cloth with gilt tooling: the gold mask drives metal, gloss and a pressed relief."""
    m, nt, b = principled("cover")
    col = image(nt, os.path.join(TEX, "cover-col.jpg"))
    gm = image(nt, os.path.join(TEX, "cover-gold.png"), True)
    nt.links.new(col.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(gm.outputs["Color"], b.inputs["Metallic"])
    rr = nt.nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = 0.72
    rr.inputs["To Max"].default_value = 0.3
    nt.links.new(gm.outputs["Color"], rr.inputs["Value"])
    nt.links.new(rr.outputs["Result"], b.inputs["Roughness"])
    # cloth weave + the tooled gilt pressed into it
    weave = nt.nodes.new("ShaderNodeTexNoise")
    weave.inputs["Scale"].default_value = 900
    weave.inputs["Detail"].default_value = 2
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = -0.6
    nt.links.new(gm.outputs["Color"], add.inputs[0])
    nt.links.new(weave.outputs["Fac"], add.inputs[2])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.35
    bu.inputs["Distance"].default_value = 0.002
    nt.links.new(add.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def page_mat():
    m, nt, b = principled("page")
    t = image(nt, os.path.join(TEX, "page.jpg"))
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Subsurface Weight"].default_value = 0.15
    b.inputs["Subsurface Radius"].default_value = (0.6, 0.4, 0.2)
    b.inputs["Subsurface Scale"].default_value = 0.01
    return m


def edge_mat():
    """Page edges: fine stacked lines, darker with age and handling."""
    m, nt, b = principled("edges")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.bands_direction = "Z"
    wv.inputs["Scale"].default_value = 160
    wv.inputs["Distortion"].default_value = 1.5
    wv.inputs["Detail"].default_value = 3
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#B59A6C")
    ramp.color_ramp.elements[1].color = srgb("#EADBB8")
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.9
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.4
    nt.links.new(wv.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def plain(name, col, rough, metal=0.0):
    m, nt, b = principled(name)
    b.inputs["Base Color"].default_value = srgb(col)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def brass():
    m, nt, b = principled("caps")
    b.inputs["Metallic"].default_value = 1.0
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 40
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#9C7A3C")
    ramp.color_ramp.elements[1].color = srgb("#D9B56A")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.3
    return m


def linen():
    m, nt, b = principled("linen")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 2.5
    n.inputs["Detail"].default_value = 8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#76838C")
    ramp.color_ramp.elements[1].color = srgb("#93A0A8")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.5
    # the weave
    w1 = nt.nodes.new("ShaderNodeTexWave")
    w1.inputs["Scale"].default_value = 140
    w2 = nt.nodes.new("ShaderNodeTexWave")
    w2.bands_direction = "Y"
    w2.inputs["Scale"].default_value = 140
    for w in (w1, w2):
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    mx = nt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    nt.links.new(w1.outputs["Fac"], mx.inputs[0])
    nt.links.new(w2.outputs["Fac"], mx.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.45
    nt.links.new(mx.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def walnut():
    m, nt, b = principled("table")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.3, 1.6, 1.0)  # long grain running across the table
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.bands_direction = "Y"
    wv.inputs["Scale"].default_value = 2.5
    wv.inputs["Distortion"].default_value = 4
    wv.inputs["Detail"].default_value = 8
    wv.inputs["Detail Roughness"].default_value = 0.7
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#47301F")
    ramp.color_ramp.elements[1].color = srgb("#6E4C30")
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.45
    return m


# ------------------------------------------------------------------ geometry
def board(name, x0, x1, y0, y1, z0, z1, top_mat, under_mat, side_mat, uv_flip=False):
    """A box whose top face carries the full art (planar UVs), the underside the endpaper."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = x0 + (v.co.x + 0.5) * (x1 - x0)
        v.co.y = y0 + (v.co.y + 0.5) * (y1 - y0)
        v.co.z = z0 + (v.co.z + 0.5) * (z1 - z0)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(0.006, (z1 - z0) * 0.3), segments=3, affect="EDGES")
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        f.material_index = 0 if n.z > 0.5 else (1 if n.z < -0.5 else 2)
        f.smooth = True
        for lo in f.loops:
            u = (lo.vert.co.x - x0) / (x1 - x0)
            vv = (lo.vert.co.y - y0) / (y1 - y0)
            lo[uv].uv = (1 - u if uv_flip else u, vv)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    for mm in (top_mat, under_mat, side_mat):
        ob.data.materials.append(mm)
    return ob


def corner_caps(parent, xs, ys, z0, z1, mat):
    """Gold metal corner protectors folded over the free corners of a board."""
    s = 0.11
    for x, sx in xs:
        for y, sy in ys:
            me = bpy.data.meshes.new("cap")
            bm = bmesh.new()
            pts = [(x, y), (x - sx * s, y), (x, y - sy * s)]
            for z in (z0 - 0.003, z1 + 0.003):
                for px, py in pts:
                    bm.verts.new((px + sx * 0.003, py + sy * 0.003, z))
            bm.verts.ensure_lookup_table()
            v = bm.verts
            for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)):
                bm.faces.new([v[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.003, segments=2, affect="EDGES")
            bm.to_mesh(me)
            bm.free()
            ob = link(bpy.data.objects.new("cap", me))
            ob.data.materials.append(mat)
            ob.parent = parent
            for p in ob.data.polygons:
                p.use_smooth = True


def leaf_mesh(name, mat):
    """One leaf as a strip of columns across x (from the hinge), reshaped every frame by bend_leaf."""
    nx, ny = 40, 2
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = [[bm.verts.new((i / nx, (j / ny - 0.5) * (BH - 0.03), 0)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            for lo in f.loops:
                lo[uv].uv = (lo.vert.co.x, lo.vert.co.y / (BH - 0.03) + 0.5)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    so = ob.modifiers.new("thick", "SOLIDIFY")
    so.thickness = 0.003
    ob["u"] = [v.co.x for v in me.vertices]
    return ob


def bend_leaf(ob, theta, hinge, length):
    """Shape the leaf at turn angle theta: it lifts at the hinge and its free edge trails, curving the paper."""
    lag = 0.85 * math.sin(min(theta, math.pi)) if theta > 0 else 0.0
    us = ob["u"]
    me = ob.data
    # integrate the curve along the leaf
    n = 40
    xs, zs = [0.0], [0.0]
    for i in range(n):
        s = (i + 0.5) / n
        phi = theta - lag * s ** 1.4
        xs.append(xs[-1] + math.cos(phi) * length / n)
        zs.append(zs[-1] + math.sin(phi) * length / n)
    for v, u in zip(me.vertices, us):
        k = round(u * n)
        v.co.x = hinge[0] + xs[k]
        v.co.z = hinge[1] + zs[k]
    me.update()


def cloth(mat):
    """A linen cloth with soft folds, flat where the book lies."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=3.4, location=(0, 0.4, -0.002))
    ob = bpy.context.object
    for v in ob.data.vertices:
        x, y = v.co.x - 0.25, v.co.y + 0.35
        far = max(0.0, max(abs(x) - 0.62, abs(y) - 0.85)) / 0.5
        k = min(1.0, far)
        h = (0.035 * math.sin(x * 3.1 + y * 1.3) + 0.03 * math.sin(x * 6.3 - y * 4.1 + 1.2)
             + 0.018 * math.sin(y * 9.0 + x * 1.7) + 0.012 * math.sin(x * 13 + y * 5)) * k
        # the hem lifts a little where the cloth ends
        edge = max(abs(v.co.x), abs(v.co.y))
        v.co.z = max(0.0, h + 0.03 * k) + max(0.0, edge - 1.62) * 0.4
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    return ob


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
    sc.view_settings.exposure = float(os.environ.get("EXPOSURE", "-0.1"))
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#E8E4DC")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.3
    sc.world = w

    cm, pm, em = cover_mat(), page_mat(), edge_mat()
    endp = plain("endpaper", "#E6D7B5", 0.85)
    caps = brass()
    # table and cloth
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(walnut())
    cl = cloth(linen())
    cl.location = (0.25, -0.35, 0)
    cl.rotation_euler.z = math.radians(-9)
    # back board, spine, page block
    board("back", -BW / 2 - OVER, BW / 2 + OVER, -BH / 2 - OVER, BH / 2 + OVER, 0, BOARD, endp, cm, cm)
    board("block", -BW / 2, BW / 2 - 0.004, -BH / 2, BH / 2, BOARD, ZTOP - 0.0065, pm, em, em)
    # the rounded spine stays under the level of the page, so the open book shows a clean gutter
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=ZTOP / 2 - 0.004, depth=BH + 2 * OVER,
                                        location=(-BW / 2 - OVER + 0.01, 0, ZTOP / 2),
                                        rotation=(math.radians(90), 0, 0))
    sp = bpy.context.object
    sp.scale.x = 0.22
    sp.data.materials.append(plain("spine", "#D9C9A4", 0.7))
    bpy.ops.object.shade_smooth()
    # raised bands on the spine
    for y in (-0.42, -0.14, 0.14, 0.42):
        bpy.ops.mesh.primitive_torus_add(major_radius=ZTOP / 2 - 0.012, minor_radius=0.008,
                                         location=(-BW / 2 - OVER + 0.01, y, ZTOP / 2),
                                         rotation=(math.radians(90), 0, 0))
        t = bpy.context.object
        t.scale.x = 0.24
        t.data.materials.append(caps)
        bpy.ops.object.shade_smooth()
    # front cover on its hinge
    hinge = link(bpy.data.objects.new("hinge", None))
    hinge.location = (HINGE_X, 0, ZTOP)
    front = board("front", 0, BW + 2 * OVER, -BH / 2 - OVER, BH / 2 + OVER, 0, BOARD, cm, endp, cm)
    front.parent = hinge
    corner_caps(front, [(BW + 2 * OVER, 1)], [(BH / 2 + OVER, 1), (-BH / 2 - OVER, -1)], 0, BOARD, caps)
    corner_caps(bpy.data.objects["back"], [(BW / 2 + OVER, 1)], [(BH / 2 + OVER, 1), (-BH / 2 - OVER, -1)], 0,
                BOARD, caps)
    leaves = [leaf_mesh(f"leaf{i}", pm) for i in range(len(LEAVES))]
    # warm low window light from the upper left, soft fill
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 4.0
    sun.angle = math.radians(3)
    sun.color = (1.0, 0.9, 0.76)
    so = link(bpy.data.objects.new("sun", sun))
    so.rotation_euler = (math.radians(38), math.radians(-30), math.radians(-25))
    # camera
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.lens = 34
    cd.clip_start = 0.02
    cam = link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    return sc, hinge, leaves, cam


# camera: from a three-quarter view of the closed book to straight over the right-hand page, filling the frame
T0 = Vector((-0.12, 0.0, 0.1))
T1 = Vector((0.02, 0.0, ZTOP))
TILT0, TILT1 = math.radians(36), math.radians(0)
D0, D1 = 3.05, 1.0


def camera_t(f):
    """A slow drift while the cover and the leaves turn (so they are seen), then the fall into the page."""
    a = walk((f - MOVE_A) / (74 - MOVE_A), 0.8) * 0.3
    b = walk((f - 64) / (MOVE_B - 64), 0.4) * 0.7
    return a + b


def pose(f, hinge, leaves, cam):
    c = ease_io((f - COVER_A) / (COVER_B - COVER_A))
    hinge.rotation_euler = (0, -REST * c, 0)
    # the leaf turned first lies on top of the block, and ends just under the next one on the open side
    for i, (lf, (a, b)) in enumerate(zip(leaves, LEAVES)):
        t = ease_io((f - a) / (b - a))
        z = ZTOP - 0.0015 - 0.0025 * i
        bend_leaf(lf, (REST - 0.025 - 0.012 * i) * t, (-BW / 2 + 0.004, z), BW - 0.01)
    t = camera_t(f)
    tgt = T0.lerp(T1, t)
    tilt = TILT0 + (TILT1 - TILT0) * t
    d = D0 + (D1 - D0) * t
    cam.location = tgt + Vector((0, -math.sin(tilt) * d, math.cos(tilt) * d))
    cam.rotation_euler = (tilt, 0, 0)


sc, hinge, leaves, cam = build()
if cover:
    sc.cycles.samples = int(os.environ.get("SAMPLES", 128))
    pose(0, hinge, leaves, cam)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        sc.frame_set(f)
        pose(f, hinge, leaves, cam)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
