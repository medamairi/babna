"""Sendouk (SG19) opening film, Dec 10 2026. Mohamed: "the sandok need to be 3D designed and with jewelry", and the
whole template brown. A bride's chest in carved walnut with brass bands, studs and a lock plate, a strand of pearls
caught under the lid; the lid lifts, a warm light rises and the camera leans over the jewellery inside (gold
bangles, a coin necklace, pearls, rings and a khlal brooch on cream satin).

Run: python3 sendouk_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as f%04d.png; "cover" renders frame 0 alone as cover.png.
  Same calling convention as palais_film.py / dar_film.py, so .github/workflows/render-palais.yml renders it
  (request: "script": "sendouk_film.py", "dest": "sendouk").
Scale 1.0 = 780 x 1688 (a 390 x 844 phone at 2x). Blender Z is up; the chest stands at the origin, facing -Y.
"""
import math, os, random, sys

import bpy, bmesh
from mathutils import Vector

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
os.makedirs(out, exist_ok=True)
random.seed(19)

FPS = 30
HOLD, OPEN_A, OPEN_B, MOVE_A, MOVE_B, END = 12, 14, 66, 30, 120, 120
W, D, BH, LH = 1.24, 0.66, 0.6, 0.2  # chest width, depth, body height, lid height
LID_OPEN = math.radians(-104)


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


# ---------------------------------------------------------------- scene and materials
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = int(os.environ.get("SAMPLES", 64))
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.cycles.transmission_bounces = 8
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - High Contrast"
sc.view_settings.exposure = float(os.environ.get("EXPOSURE", -0.9))
sc.render.resolution_x, sc.render.resolution_y = int(780 * scale), int(1688 * scale)
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.fps = FPS
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#5A3D2A")
world.node_tree.nodes["Background"].inputs[1].default_value = 0.2


def link(o):
    sc.collection.objects.link(o)
    return o


def principled(name, color, rough, metallic=0.0, coat=0.0, sheen=0.0, trans=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["IOR"].default_value = ior
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.12
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
        b.inputs["Sheen Tint"].default_value = (1, 0.95, 0.85, 1)
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    return m


def walnut(name, light, dark, scale_=7.0, coat=0.55, bump=0.015):
    """Polished walnut: long distorted grain broken by a slow noise (no fine stripes), a thin clear coat."""
    m = principled(name, light, 0.5, coat=coat)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 3.0, 1.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = scale_
    wv.inputs["Distortion"].default_value = 9.0
    wv.inputs["Detail"].default_value = 4
    wv.inputs["Detail Scale"].default_value = 1.5
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.0
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY"
    nt.links.new(wv.outputs["Fac"], mix.inputs[0])
    nt.links.new(nz.outputs["Fac"], mix.inputs[1])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(dark)
    ramp.color_ramp.elements[1].color = srgb(light)
    ramp.color_ramp.elements[1].position = 0.6
    nt.links.new(mix.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = bump
    nt.links.new(wv.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


WOOD = walnut("walnut", "#3A1F0F", "#160904", scale_=5, coat=0.22)
BURL = walnut("burl", "#5E351B", "#3A1E0C", scale_=7, coat=0.3)
BRASS = principled("brass", "#D4AE62", 0.22, metallic=1.0)
GOLD = principled("gold", "#E8C277", 0.16, metallic=1.0)
GOLD_ROSE = principled("goldRose", "#E7B48E", 0.18, metallic=1.0)
PEARL = principled("pearl", "#F6F1EA", 0.12, coat=1.0, sheen=0.4)
SATIN = principled("satin", "#2C0D0B", 0.7, sheen=0.1)  # deep rose-brown velvet: pearls and gold stand out
RUBY = principled("ruby", "#B0122E", 0.02, trans=1.0, ior=1.76)
EMERALD = principled("emerald", "#0F7A4C", 0.02, trans=1.0, ior=1.58)
FLOOR = walnut("floor", "#2C1A0E", "#1A0E06", scale_=3, coat=0.25, bump=0.0)
WALL = principled("wall", "#3F2A1D", 0.85)
PETAL = principled("petal", "#E9C2B4", 0.45, sheen=0.5)
GLOW = bpy.data.materials.new("glow")
GLOW.use_nodes = True
_em = GLOW.node_tree.nodes.new("ShaderNodeEmission")
_em.inputs["Color"].default_value = srgb("#FFE3B0")
_em.inputs["Strength"].default_value = 0.0
GLOW.node_tree.links.new(_em.outputs[0], GLOW.node_tree.nodes["Material Output"].inputs["Surface"])
GLOW_STRENGTH = _em.inputs["Strength"]


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def box(name, size, loc, m, bevel=0.0, segs=3, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = segs
        md.limit_method = "ANGLE"
    o.data.materials.append(m)
    smooth(o)
    if parent:
        o.parent = parent
    return o


def sphere(r, loc, m, parent=None, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = smooth(bpy.context.object)
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def torus(R, r, loc, rot, m, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=64, minor_segments=16)
    o = smooth(bpy.context.object)
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def cyl(r, depth, loc, rot, m, parent=None, verts=40):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = smooth(bpy.context.object)
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def tube(name, pts, m, bevel, cyclic=False, parent=None):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 12
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.use_endpoint_u = not cyclic
    sp.use_cyclic_u = cyclic
    sp.order_u = 4
    o = link(bpy.data.objects.new(name, cu))
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def beads(pts, r, gap, m, parent=None, every=None, alt=None):
    """Beads (pearls) threaded along a polyline, evenly spaced. One mesh, instanced spheres would be lighter but this
    keeps the script simple and fast enough (a few hundred beads)."""
    out_pts = []
    acc = 0.0
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b)
        seg = (b - a).length
        while acc <= seg:
            out_pts.append(a + (b - a) * (acc / seg))
            acc += gap
        acc -= seg
    for i, p in enumerate(out_pts):
        mm = alt if (alt and every and i % every == 0) else m
        sphere(r * (1.25 if mm is alt else 1.0), tuple(p), mm, parent, seg=16)
    return out_pts


def catenary(a, b, sag, n=40, bulge=(0, 0, 0)):
    a, b = Vector(a), Vector(b)
    bulge = Vector(bulge)
    return [tuple(a + (b - a) * t + Vector((0, 0, -sag * 4 * t * (1 - t))) + bulge * 4 * t * (1 - t)) for t in [i / n for i in range(n + 1)]]


# ---------------------------------------------------------------- room: brown wall, walnut floor, petals
box("floor", (8, 8, 0.1), (0, 1.5, -0.05), FLOOR)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 2.2, 2.0), rotation=(math.pi / 2, 0, 0))
wall = bpy.context.object
wall.scale = (8, 5, 1)
wall.data.materials.append(WALL)
for i in range(16):
    a = random.uniform(0, 2 * math.pi)
    rr = random.uniform(0.78, 1.5)
    x, y = rr * math.cos(a) * 0.9, -0.2 + rr * math.sin(a) * 0.55
    if abs(x) < W / 2 + 0.05 and -D / 2 - 0.05 < y < D / 2 + 0.05:
        continue
    p = sphere(0.03, (x, y, 0.004), PETAL, seg=12)
    p.scale = (1.0, 0.7, 0.12)
    p.rotation_euler = (random.uniform(-0.2, 0.2), random.uniform(-0.2, 0.2), random.uniform(0, math.pi))

# ---------------------------------------------------------------- the chest body
body = box("body", (W, D, BH), (0, 0, BH / 2 + 0.05), WOOD, bevel=0.012)
# plinth and four bun feet
box("plinth", (W + 0.06, D + 0.06, 0.07), (0, 0, 0.085), WOOD, bevel=0.02)
for sx in (-1, 1):
    for sy in (-1, 1):
        f = sphere(0.05, (sx * (W / 2 - 0.02), sy * (D / 2 - 0.02), 0.04), BRASS)
        f.scale = (1, 1, 0.8)
# a moulding along the top of the body
box("rim", (W + 0.03, D + 0.03, 0.035), (0, 0, BH + 0.035), WOOD, bevel=0.012)
# hollow: the inside is a satin-lined well, opened by a cut in the body's top
cut = box("cut", (W - 0.1, D - 0.1, BH), (0, 0, BH / 2 + 0.25), WOOD)
for o in (body,):
    md = o.modifiers.new("hollow", "BOOLEAN")
    md.object = cut
    md.operation = "DIFFERENCE"
cut.hide_render = True
cut.hide_viewport = True
rim_cut = bpy.data.objects["rim"].modifiers.new("hollow", "BOOLEAN")
rim_cut.object = cut
rim_cut.operation = "DIFFERENCE"
# satin lining and a cushion near the rim, where the jewellery lies
cushion = box("cushion", (W - 0.11, D - 0.11, 0.1), (0, 0, BH - 0.18), SATIN, bevel=0.03, segs=5)

# front: three arched panels in burl walnut framed by a brass bead, brass studs along every edge
FRONT_Y = -D / 2 - 0.002


def arch_panel(cx, cz, w, h):
    r = w / 2
    pts = [(cx + r * math.cos(a), FRONT_Y - 0.012, cz + h / 2 - r + r * math.sin(a)) for a in [math.pi * i / 24 for i in range(25)]]
    pts += [(cx - r, FRONT_Y - 0.012, cz - h / 2), (cx + r, FRONT_Y - 0.012, cz - h / 2), (cx + r, FRONT_Y - 0.012, cz + h / 2 - r)]
    # recessed burl field
    bm = bmesh.new()
    vs = [bm.verts.new((x, FRONT_Y - 0.006, z)) for x, _, z in pts[:-1]]
    bm.faces.new(vs)
    me = bpy.data.meshes.new("field")
    bm.to_mesh(me)
    bm.free()
    fo = link(bpy.data.objects.new("field", me))
    fo.data.materials.append(BURL)
    sol = fo.modifiers.new("s", "SOLIDIFY")
    sol.thickness = 0.008
    tube("bead", pts, BRASS, 0.006)
    # a small brass rosette with a pearl in the panel
    for k in range(8):
        a = k * math.pi / 4
        p = sphere(0.016, (cx + 0.03 * math.cos(a), FRONT_Y - 0.016, cz - 0.02 + 0.03 * math.sin(a)), BRASS, seg=12)
        p.scale = (1, 0.5, 0.6)
        p.rotation_euler = (0, -a, 0)
    sphere(0.014, (cx, FRONT_Y - 0.02, cz - 0.02), PEARL, seg=16)


PZ = 0.05 + BH / 2 - 0.01
arch_panel(-0.38, PZ, 0.28, 0.4)
arch_panel(0.38, PZ, 0.28, 0.4)
arch_panel(0.0, PZ - 0.03, 0.24, 0.3)
# brass bands with studs, top and bottom of the front and around the corners
for z in (0.12, BH + 0.0):
    box("band", (W + 0.012, 0.008, 0.026), (0, FRONT_Y - 0.004, z), BRASS, bevel=0.003)
    for i in range(23):
        sphere(0.008, (-W / 2 + 0.03 + i * (W - 0.06) / 22, FRONT_Y - 0.01, z), BRASS, seg=12)
for sx in (-1, 1):
    box("corner", (0.03, 0.03, BH - 0.02), (sx * (W / 2 + 0.002), -D / 2 - 0.002, BH / 2 + 0.06), BRASS, bevel=0.006)
    for k in range(9):
        sphere(0.008, (sx * (W / 2 + 0.006), -D / 2 - 0.018, 0.12 + k * (BH - 0.12) / 8), BRASS, seg=12)
# lock plate (escutcheon) on the top band
lp = cyl(0.055, 0.01, (0, FRONT_Y - 0.01, BH - 0.07), (math.pi / 2, 0, 0), BRASS)
lp.scale = (0.85, 1.25, 1)
box("keyhole", (0.012, 0.004, 0.03), (0, FRONT_Y - 0.016, BH - 0.08), principled("dark", "#1E140D", 0.6))
cyl(0.011, 0.004, (0, FRONT_Y - 0.016, BH - 0.062), (math.pi / 2, 0, 0), principled("dark2", "#1E140D", 0.6))

# ---------------------------------------------------------------- the lid, hinged at the back top edge
hinge = link(bpy.data.objects.new("hinge", None))
hinge.location = (0, D / 2, BH + 0.05)
lid_z0 = BH + 0.05
lid = box("lid", (W + 0.04, D + 0.04, LH * 0.55), (0, 0, lid_z0 + LH * 0.275), WOOD, bevel=0.015, parent=None)
# domed top: a half cylinder squashed, lying along X
top = cyl(D / 2 + 0.02, W + 0.04, (0, 0, lid_z0 + LH * 0.55), (0, math.pi / 2, 0), WOOD, verts=64)
top.scale = (0.42, 1, 1)
for o in (lid, top):
    o.parent = hinge
    o.matrix_parent_inverse = hinge.matrix_world.inverted()
# brass bands over the dome and studs on them
for x in (-W / 2 + 0.12, 0, W / 2 - 0.12):
    pts = [(x, (D / 2 + 0.024) * math.cos(a), lid_z0 + LH * 0.55 + (D / 2 + 0.024) * 0.42 * math.sin(a)) for a in [math.pi * i / 20 for i in range(21)]]
    pts = [(x, -(D / 2 + 0.024), lid_z0 + 0.01)] + pts + [(x, D / 2 + 0.024, lid_z0 + 0.01)]
    b = tube("lidBand", pts, BRASS, 0.012)
    b.parent = hinge
    b.matrix_parent_inverse = hinge.matrix_world.inverted()
    for k in range(1, 20, 2):
        a = math.pi * k / 20
        s = sphere(0.009, (x, (D / 2 + 0.036) * math.cos(a), lid_z0 + LH * 0.55 + (D / 2 + 0.036) * 0.42 * math.sin(a)), BRASS, seg=12)
        s.parent = hinge
        s.matrix_parent_inverse = hinge.matrix_world.inverted()
# lid front band, studs and the hasp that drops over the lock
for i in range(23):
    s = sphere(0.008, (-W / 2 + 0.03 + i * (W - 0.06) / 22, -D / 2 - 0.03, lid_z0 + LH * 0.27), BRASS, seg=12)
    s.parent = hinge
    s.matrix_parent_inverse = hinge.matrix_world.inverted()
hasp = box("hasp", (0.04, 0.008, 0.07), (0, -D / 2 - 0.03, lid_z0 + 0.01), BRASS, bevel=0.005)
hasp.parent = hinge
hasp.matrix_parent_inverse = hinge.matrix_world.inverted()
# satin lining under the lid
lin = box("lidLining", (W - 0.06, D - 0.06, 0.012), (0, 0, lid_z0 - 0.004), SATIN, bevel=0.004)
lin.parent = hinge
lin.matrix_parent_inverse = hinge.matrix_world.inverted()

# ---------------------------------------------------------------- jewellery
JZ = BH - 0.125  # top of the cushion
# pearl strands lying in loops on the satin, one running out over the front edge and down the chest
for k, (cx, cy, rx, ry) in enumerate(((-0.3, 0.05, 0.16, 0.1), (0.28, -0.04, 0.17, 0.11), (0.02, 0.1, 0.2, 0.07))):
    pts = [(cx + rx * math.cos(a) + 0.01 * math.sin(5 * a), cy + ry * math.sin(a), JZ + 0.012 + 0.004 * math.sin(3 * a)) for a in [2 * math.pi * i / 60 for i in range(61)]]
    beads(pts, 0.011 if k != 2 else 0.009, 0.022 if k != 2 else 0.018, PEARL, every=9 if k == 1 else None, alt=GOLD)
over = [(-0.12, -0.1, JZ + 0.012), (-0.16, -D / 2 + 0.03, BH + 0.06), (-0.17, -D / 2 - 0.03, BH + 0.06)]
over += [(-0.17 - 0.02 * t, -D / 2 - 0.035 - 0.01 * math.sin(t * 3), BH + 0.04 - 0.34 * t) for t in [i / 10 for i in range(1, 11)]]
over += [(-0.21, -D / 2 - 0.04, BH - 0.32), (-0.26, -D / 2 - 0.04, BH - 0.28)]
beads(over, 0.011, 0.022, PEARL)
# gold bangles, stacked and lying
for i, (x, y, tilt) in enumerate(((0.33, 0.12, 0.0), (0.36, 0.1, 0.25), (0.31, 0.15, -0.2), (-0.36, -0.1, 0.1))):
    torus(0.07, 0.009, (x, y, JZ + 0.012 + i % 3 * 0.012), (tilt, 0.1 * i, 0), GOLD if i != 2 else GOLD_ROSE)
# coin necklace (sometimes called skhab): a gold chain with hanging coins
chain = [(-0.25 + 0.5 * t, -0.13 + 0.09 * math.sin(math.pi * t) * -1 + 0.02, JZ + 0.014) for t in [i / 30 for i in range(31)]]
tube("chain", chain, GOLD, 0.004)
for i in range(1, 30, 2):
    x, y, z = chain[i]
    c = cyl(0.02, 0.003, (x, y - 0.028, z + 0.002), (0, 0, 0), GOLD, verts=32)
    torus(0.02, 0.002, (x, y - 0.028, z + 0.004), (0, 0, 0), GOLD)
# khlal: the Tunisian brooch, a ring with a pin and a ruby, laid in the middle
torus(0.085, 0.01, (0.0, 0.02, JZ + 0.02), (0, 0, 0), GOLD)
cyl(0.006, 0.24, (0.0, 0.02, JZ + 0.03), (0, math.pi / 2, 0.5), GOLD)
sphere(0.03, (0.0, 0.11, JZ + 0.03), GOLD)
sphere(0.022, (0.0, 0.11, JZ + 0.045), RUBY)
# rings with stones
for x, y, gem in ((0.18, 0.15, EMERALD), (-0.16, 0.18, RUBY), (0.48, -0.12, RUBY)):
    torus(0.022, 0.004, (x, y, JZ + 0.026), (math.radians(70), 0, random.uniform(0, 3)), GOLD)
    sphere(0.012, (x, y, JZ + 0.05), gem)
# on the walnut floor, in front: a bangle and a ring that fell from the chest
torus(0.07, 0.01, (0.55, -0.62, 0.011), (0, 0, 0), GOLD)
torus(0.022, 0.004, (0.42, -0.7, 0.022), (math.radians(80), 0, 0.4), GOLD)
sphere(0.012, (0.42, -0.7, 0.046), EMERALD)


# ---------------------------------------------------------------- lights and camera
def area(name, loc, size, energy, color, target):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = srgb(color)[:3]
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    l.spread = math.radians(70)  # no hard edge where the light's half-space meets the wall
    return o


area("key", (-1.8, -2.6, 2.8), 2.0, 300, "#FFF1DE", (0, 0, 0.4))
area("fill", (2.4, -2.2, 1.4), 2.5, 90, "#F6F2EE", (0, 0, 0.4))
area("rim", (0.8, 1.6, 2.2), 1.5, 160, "#FFE2B6", (0, 0, 0.6))
# a soft warm halo on the wall behind the chest
halo = bpy.data.lights.new("halo", "POINT")
halo.energy = 90
halo.shadow_soft_size = 1.0
halo.color = srgb("#FFD9A8")[:3]
link(bpy.data.objects.new("halo", halo)).location = (0, 1.7, 1.4)
inner = bpy.data.lights.new("inner", "POINT")
inner.color = srgb("#FFDDA0")[:3]
inner.shadow_soft_size = 0.25
inner_o = link(bpy.data.objects.new("inner", inner))
inner_o.location = (0, -0.05, BH + 0.12)
above = area("above", (0, -0.4, 1.6), 1.0, 0, "#FFE3B8", (0, 0, 0.45))

cd = bpy.data.cameras.new("cam")
cd.lens = 35
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24 * 1688 / 780 * 0.5
cd.dof.use_dof = True
cd.dof.aperture_fstop = 4.0
cam = link(bpy.data.objects.new("cam", cd))
sc.camera = cam
CAM0, AIM0 = Vector((0, -4.7, 1.7)), Vector((0, 0, 0.92))
CAM1, AIM1 = Vector((0, -0.25, 2.3)), Vector((0, 0.0, JZ))


def frame_state(f):
    """Lid angle, glow and camera for frame f (0 = the closed chest, the cover)."""
    t_open = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    hinge.rotation_euler = (LID_OPEN * t_open, 0, 0)
    inner.energy = 14 * ease((f - OPEN_A - 4) / 46)
    above.data.energy = 20 * ease((f - OPEN_A - 4) / 46)
    t_move = ease_io((f - MOVE_A) / (MOVE_B - MOVE_A))
    pos = CAM0.lerp(CAM1, t_move)
    aim = AIM0.lerp(AIM1, t_move)
    cam.location = pos
    cam.rotation_euler = (aim - pos).to_track_quat("-Z", "Y").to_euler()
    cd.dof.focus_distance = (aim - pos).length


if cover:
    frame_state(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        frame_state(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
