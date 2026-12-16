"""L'écrin (SG22) opening film. Dec 12 2026 after the Far7a analysis; Dec 14 2026 v2 after Mohamed's review:
"two rings for men and women". A wide blush velvet ring box with a gold rim stands on an ivory marble table in a
bright, soft room, warm out-of-focus lights far behind. The lid lifts on its back hinge onto a cream satin cushion
holding the pair: her slim gold solitaire with a brilliant-cut diamond on the left, his wider gold band with a
satin-finished centre on the right. The camera pushes in from the first frame and ends looking into the open box.

Run: python3 ecrin_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as f%04d.png; "cover" renders frame 0 alone as cover.png.
  Same calling convention as palais_film.py, so .github/workflows/render-palais.yml renders it
  (request: "script": "ecrin_film.py", "dest": "ecrin").
Scale 1.0 = 780 x 1688 (a 390 x 844 phone at 2x). Blender Z is up; the box stands at the origin, facing -Y.
"""
import math, os, random, sys

import bpy, bmesh
from mathutils import Vector

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
os.makedirs(out, exist_ok=True)
random.seed(22)

FPS = 30
# Dec 14 v3 (Mohamed: "slow down the opening ... add a light coming from the ecrin"): 7 s instead of 4 s
LAST = 210
HOLD, OPEN_A, OPEN_B, MOVE_A, MOVE_B = 12, 26, 128, 12, LAST
BW, BD, BH, LH = 0.80, 0.56, 0.28, 0.19  # box width, depth, body height, lid height (decimetres: an 8 cm double box)
LID_OPEN = math.radians(-108)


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
sc.cycles.max_bounces = 10
sc.cycles.transmission_bounces = 10
sc.cycles.glossy_bounces = 6
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Base Contrast"
sc.view_settings.exposure = float(os.environ.get("EXPOSURE", 0.05))
sc.render.resolution_x, sc.render.resolution_y = int(780 * scale), int(1688 * scale)
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.fps = FPS
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F4ECE2")
world.node_tree.nodes["Background"].inputs[1].default_value = 0.55


def link(o):
    sc.collection.objects.link(o)
    return o


def principled(name, color, rough, metallic=0.0, coat=0.0, sheen=0.0, trans=0.0, ior=1.45, sheen_tint="#FFF4EA"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["IOR"].default_value = ior
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
        b.inputs["Sheen Roughness"].default_value = 0.35
        b.inputs["Sheen Tint"].default_value = srgb(sheen_tint)
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    return m


def marble(name):
    """Ivory marble: a warm white with soft grey-gold veins from a distorted noise, polished."""
    m = principled(name, "#F3EEE6", 0.16, coat=0.5)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 1.4
    nz.inputs["Detail"].default_value = 9
    nz.inputs["Distortion"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = 0.9
    wv.inputs["Distortion"].default_value = 14
    wv.inputs["Detail"].default_value = 6
    nt.links.new(nz.outputs["Color"], wv.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = srgb("#D8CFC2")
    ramp.color_ramp.elements[1].position = 0.07
    ramp.color_ramp.elements[1].color = srgb("#F4EFE8")
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m



def velvet(name, color, tint, light):
    """Velvet: dull base, strong sheen, lighter at grazing angles (the pile catching light), a fine pile bump."""
    m = principled(name, color, 1.0, sheen=1.0, sheen_tint=tint)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Sheen Roughness"].default_value = 0.5
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.45
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = srgb(color)
    mix.inputs[7].default_value = srgb(light)
    nt.links.new(lw.outputs["Facing"], mix.inputs[0])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 900
    nz.inputs["Detail"].default_value = 2
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = srgb(color)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


VELVET = velvet("velvet", "#D49A8D", "#FBE3DA", "#EEC6BC")  # blush velvet
VELVET_IN = velvet("velvetIn", "#C88B7E", "#F6D7CC", "#DDAA9E")
SATIN = principled("satin", "#F6EDE2", 0.28, sheen=0.7)  # cream satin cushion and lid lining
SATIN.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = srgb("#FFE3B0")
SATIN_GLOW = SATIN.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]  # the satin lights up as it opens
GOLD = principled("gold", "#EBC47A", 0.1, metallic=1.0)  # polished yellow gold
GOLD_SATIN = principled("goldSatin", "#E6BF7A", 0.38, metallic=1.0)  # his band's brushed centre
GOLD_SOFT = principled("goldSoft", "#E2BD7A", 0.3, metallic=1.0)
PLAT = principled("platinum", "#EEECE8", 0.07, metallic=1.0)
DIAMOND = principled("diamond", "#FFFFFF", 0.0, trans=1.0, ior=2.42)
_db = DIAMOND.node_tree.nodes["Principled BSDF"]
if "Dispersion" in _db.inputs:  # Cycles spectral fire where this Blender has it
    _db.inputs["Dispersion"].default_value = 0.6
MARBLE = marble("marble")
LINEN = principled("linen", "#F8EFE4", 0.85, sheen=0.3)
PEARL = principled("pearl", "#FBF6EE", 0.1, coat=1.0, sheen=0.5)
BOKEH = emission("bokeh", "#FFE2B8", 6.0)

def rbox(name, size, loc, mat, bevel=0.02, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    md = o.modifiers.new("b", "BEVEL")
    md.width = bevel
    md.segments = seg
    md.limit_method = "NONE"
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def cyl(name, r, depth, loc, mat, rot=(0, 0, 0), verts=48, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    if smooth:
        bpy.ops.object.shade_smooth()
    return o


def sphere(r, loc, mat, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def parent_to(child, par):
    child.parent = par
    child.matrix_parent_inverse = par.matrix_world.inverted()




# ---------------------------------------------------------------- room: marble table top, linen wall far behind
rbox("table", (9.0, 9.0, 0.12), (0, -1.5, -0.06), MARBLE, bevel=0.03)
rbox("wall", (14.0, 0.1, 9.0), (0, 4.6, 3.0), LINEN, bevel=0.0, seg=1)
# warm little lights far behind, blurred into soft discs by the lens
for i in range(16):
    sphere(random.uniform(0.04, 0.07), (random.uniform(-1.8, 1.8), random.uniform(2.4, 3.4), random.uniform(0.7, 2.8)),
           BOKEH, seg=12)
# a few loose pearls on the marble catch the light in front of the box
for i in range(7):
    a = random.uniform(-2.7, -0.45)
    rr = random.uniform(0.72, 1.25)
    sphere(random.uniform(0.024, 0.034), (rr * math.cos(a) * 1.1, -0.05 + rr * math.sin(a) * 0.55, 0.03), PEARL)

# ---------------------------------------------------------------- the box body
rbox("body", (BW, BD, BH), (0, 0, BH / 2), VELVET, bevel=0.05, seg=6)
rbox("rimBody", (BW + 0.012, BD + 0.012, 0.018), (0, 0, BH - 0.009), GOLD, bevel=0.006)
# the cushion: two satin pillows meeting in one slit that runs across the box, the rings stand in it
PZ = BH + 0.05  # top of the pillows, puffed above the rim
rbox("well", (BW - 0.05, BD - 0.05, 0.02), (0, 0, BH - 0.005), VELVET_IN, bevel=0.008)
for y in (-0.124, 0.124):
    rbox("pillow", (BW - 0.09, 0.25, 0.16), (0, y, PZ - 0.08), SATIN, bevel=0.075, seg=12)
cyl("slit", 0.022, BW - 0.12, (0, 0, PZ - 0.065), VELVET_IN, rot=(0, math.radians(90), 0), verts=24)

# ---------------------------------------------------------------- the lid, hinged on the back top edge
hz = BH + 0.004
bpy.ops.object.empty_add(location=(0, BD / 2, hz))
hinge = bpy.context.object
for name, size, z, mat, bev, seg in (("lid", (BW, BD, LH), hz + LH / 2, VELVET, 0.07, 8),
                                     ("rimLid", (BW + 0.012, BD + 0.012, 0.018), hz + 0.009, GOLD, 0.006, 4),
                                     ("lidLining", (BW - 0.035, BD - 0.035, 0.01), hz + 0.004, SATIN, 0.004, 4)):
    parent_to(rbox(name, size, (0, 0, z), mat, bevel=bev, seg=seg), hinge)
parent_to(rbox("clasp", (0.08, 0.012, 0.035), (0, -BD / 2 - 0.006, hz + 0.02), GOLD, bevel=0.005), hinge)
for x in (-BW * 0.34, BW * 0.34):  # gold hinges at the back
    cyl("hingePin", 0.012, 0.08, (x, BD / 2 + 0.008, hz), GOLD_SOFT, rot=(0, math.radians(90), 0), verts=16)


# ---------------------------------------------------------------- the rings
def band(name, rr, width, thick, mat, n=128):
    """A ring band turned from a comfort-fit profile (flat outside, rounded edges), axis along Y, at the origin."""
    prof = []
    k = 24
    for i in range(k):
        a = 2 * math.pi * i / k
        c, s = math.cos(a), math.sin(a)
        # superellipse: squarer for a modern band
        x = thick / 2 * math.copysign(abs(c) ** 0.55, c)
        z = width / 2 * math.copysign(abs(s) ** 0.4, s)
        prof.append((rr + thick / 2 + x, z))
    bm = bmesh.new()
    rings = []
    for j in range(n):
        th = 2 * math.pi * j / n
        rings.append([bm.verts.new((r * math.cos(th), z, r * math.sin(th))) for r, z in prof])
    for j in range(n):
        a, b = rings[j], rings[(j + 1) % n]
        for i in range(k):
            bm.faces.new((a[i], a[(i + 1) % k], b[(i + 1) % k], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(mat)
    return o


def brilliant(r, mat, n=32):
    """A round brilliant at the origin: table, crown and pavilion facets, flat shaded."""
    bm = bmesh.new()
    tbl, crown_h, pav_h = r * 0.56, r * 0.34, r * 0.86
    star = [bm.verts.new((r * 0.8 * math.cos(2 * math.pi * (i + .5) / n), r * 0.8 * math.sin(2 * math.pi * (i + .5) / n),
                          crown_h * 0.45)) for i in range(n)]
    top = [bm.verts.new((tbl * math.cos(2 * math.pi * i / n), tbl * math.sin(2 * math.pi * i / n), crown_h)) for i in range(n)]
    gird = [bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0)) for i in range(n)]
    low = [bm.verts.new((r * 0.45 * math.cos(2 * math.pi * (i + .5) / n), r * 0.45 * math.sin(2 * math.pi * (i + .5) / n),
                         -pav_h * 0.55)) for i in range(n)]
    c_top = bm.verts.new((0, 0, crown_h))
    tip = bm.verts.new((0, 0, -pav_h))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((c_top, top[i], top[j]))
        bm.faces.new((top[i], star[i], top[j]))
        bm.faces.new((top[i], gird[i], star[i]))
        bm.faces.new((star[i], gird[j], top[j]))
        bm.faces.new((star[i], gird[i], gird[j]))
        bm.faces.new((gird[i], low[i], gird[j]))
        bm.faces.new((low[i], tip, low[j]))
        bm.faces.new((gird[j], low[i], low[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("diamond")
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new("diamond", me))
    o.data.materials.append(mat)
    return o


def rig(name, x, turn):
    bpy.ops.object.empty_add(location=(0, 0, 0))
    e = bpy.context.object
    e.name = name
    e.rotation_euler = (0, 0, math.radians(turn))
    e.location = (x, 0, 0)
    return e


def put(o, par, loc=(0, 0, 0), rot=(0, 0, 0)):
    o.location, o.rotation_euler = loc, rot
    o.parent = par


# Hers: slim polished band (inner radius 0.085), cathedral platinum head with four claws, a 0.5 dm brilliant.
RH = 0.085
hers = rig("hers", -0.17, 10)
put(band("herBand", RH, 0.022, 0.016, GOLD), hers, (0, 0, RH))
TZ = 2 * RH + 0.016  # top of her band
put(brilliant(0.058, DIAMOND), hers, (0, 0, TZ + 0.05))
put(cyl("basket", 0.026, 0.03, (0, 0, 0), PLAT, verts=32), hers, (0, 0, TZ + 0.01))
for i in range(4):  # four claw prongs hugging the girdle, ball tips over the crown
    a = math.radians(45 + 90 * i)
    p = cyl("prong", 0.0055, 0.07, (0, 0, 0), PLAT, verts=12)
    put(p, hers, (0.058 * math.cos(a), 0.058 * math.sin(a), TZ + 0.035), (-0.08 * math.sin(a), 0.08 * math.cos(a), 0))
    put(sphere(0.0068, (0, 0, 0), PLAT, seg=12), hers, (0.053 * math.cos(a), 0.053 * math.sin(a), TZ + 0.072))
for s in (-1, 1):  # the cathedral shoulders rising to the head
    put(cyl("shoulder", 0.007, 0.06, (0, 0, 0), PLAT, verts=12), hers, (s * 0.022, 0, TZ - 0.012), (0, s * 0.55, 0))

# His: wider band (inner radius 0.098), polished bevelled edges around a satin-finished centre.
RM = 0.098
his = rig("his", 0.17, -10)
put(band("hisBand", RM, 0.05, 0.02, GOLD), his, (0, 0, RM))
put(band("hisSatin", RM + 0.0015, 0.03, 0.0195, GOLD_SATIN), his, (0, 0, RM))
SINK = 0.085  # how deep the rings sit in the slit


# ---------------------------------------------------------------- lights and camera: bright, soft, sparkling
def area(name, loc, size, energy, color, target):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = srgb(color)[:3]
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


ROOM = [area("key", (-2.2, -2.4, 3.0), 3.0, 430, "#FFF6EC", (0, 0, 0.3)),
area("fill", (2.6, -2.0, 1.6), 3.0, 170, "#FFF9F4", (0, 0, 0.3)),
area("window", (0.6, 2.6, 2.8), 4.0, 240, "#FFF3E2", (0, 0, 0.4)),
area("wallWash", (0, 1.4, 0.4), 6.0, 480, "#FFF4E8", (0, 4.6, 2.2)),
area("top", (0, -0.6, 2.4), 1.6, 120, "#FFFFFF", (0, 0, BH))]  # opens up the inside of the box
ROOM_E = [o.data.energy for o in ROOM]
for loc in ((-1.0, -1.8, 1.4), (1.2, -1.4, 1.9), (0.2, -0.9, 1.2), (-0.5, -1.2, 2.0)):  # tiny sources: the diamond's fire
    sp = bpy.data.lights.new("spark", "POINT")
    sp.energy = 20
    sp.shadow_soft_size = 0.01
    sp.color = srgb("#FFFFFF")[:3]
    link(bpy.data.objects.new("spark", sp)).location = loc
# the light from inside the box: a warm source hidden between the pillows, under the rim, pouring up and out
inner = bpy.data.lights.new("inner", "AREA")
inner.shape = "RECTANGLE"
inner.size, inner.size_y = BW - 0.16, 0.12
inner.color = srgb("#FFCB80")[:3]
io = link(bpy.data.objects.new("inner", inner))
io.location = (0, 0, BH - 0.03)
io.rotation_euler = (math.radians(180), 0, 0)  # area lights shine down -Z: turn it to shine up
halo = bpy.data.lights.new("halo", "POINT")
halo.color = srgb("#FFE2B4")[:3]
halo.shadow_soft_size = 0.25
link(bpy.data.objects.new("halo", halo)).location = (0, 0.02, BH + 0.2)
glow = bpy.data.lights.new("glow", "POINT")
glow.color = srgb("#FFE8C8")[:3]
glow.shadow_soft_size = 0.15
link(bpy.data.objects.new("glow", glow)).location = (0, -0.35, BH + 0.55)

cd = bpy.data.cameras.new("cam")
cd.lens = 40
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24 * 1688 / 780 * 0.5
cd.dof.use_dof = True
cd.dof.aperture_fstop = 1.8
cam = link(bpy.data.objects.new("cam", cd))
sc.camera = cam
CAM0, AIM0 = Vector((0, -4.6, 1.45)), Vector((0, 0.05, 0.42))
CAM1, AIM1 = Vector((0, -2.05, 1.78)), Vector((0, 0.02, BH + 0.08))


def frame_state(f):
    """Lid angle, rings, glow and camera for frame f (0..11 = the closed box, the cover)."""
    t_open = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    hinge.rotation_euler = (LID_OPEN * t_open, 0, 0)
    # the light: swells as the lid parts, peaks as it stands open, then settles to a warm glow
    up = ease((f - OPEN_A) / 60)
    down = ease((f - OPEN_B + 10) / 60)
    light = up * (1 - 0.55 * down)
    inner.energy = 340 * light
    halo.energy = 45 * light
    SATIN_GLOW.default_value = 0.9 * light
    for o, e in zip(ROOM, ROOM_E):  # the room dims a little so the box glows
        o.data.energy = e * (1 - 0.45 * light)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.55 * (1 - 0.45 * light)
    t_ring = ease_io((f - OPEN_A - 40) / 70)  # once the lid is up, the pair lifts a little out of the slit
    for r, turn in ((hers, 10), (his, -10)):
        r.location.z = PZ - SINK - 0.05 * (1 - t_ring)
        r.rotation_euler = (0, 0, math.radians(turn * (0.6 + 0.4 * t_ring)))
    glow.energy = 12 * ease((f - OPEN_A - 10) / 80)
    t_move = ease_io((f - MOVE_A) / (MOVE_B - MOVE_A))
    pos = CAM0.lerp(CAM1, t_move)
    aim = AIM0.lerp(AIM1, t_move)
    cam.location = pos
    cam.rotation_euler = (aim - pos).to_track_quat("-Z", "Y").to_euler()
    cd.dof.focus_distance = (aim - pos).length


# a soft bloom so the light from the box glows like a real lens sees it (numpy on the saved frame: the
# Blender compositor needs a GPU context that the render machines don't have)
import numpy as np


def _box(a, r, axis):
    c = np.cumsum(np.pad(a, [(r + 1, r) if i == axis else (0, 0) for i in range(a.ndim)], mode="edge"), axis=axis)
    hi = np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis)
    lo = np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)
    return (hi - lo) / (2 * r + 1)


def bloom(path, threshold=0.9, strength=0.9, radius=12):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    rgb = px[..., :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    k = np.clip((lum - threshold) / (1 - threshold), 0, 1)[..., None] * rgb
    d = 4
    hh, ww = h // d * d, w // d * d
    small = k[:hh, :ww].reshape(hh // d, d, ww // d, d, 3).mean(axis=(1, 3))
    for _ in range(3):
        small = _box(_box(small, radius, 0), radius, 1)
    big = np.repeat(np.repeat(small, d, axis=0), d, axis=1)
    big = _box(_box(big, 3, 0), 3, 1)
    glow = np.zeros_like(rgb)
    glow[:hh, :ww] = big * strength
    px[..., :3] = 1 - (1 - rgb) * (1 - np.clip(glow, 0, 1))  # screen blend
    img.pixels[:] = px.ravel()
    img.save()
    bpy.data.images.remove(img)


if cover:
    frame_state(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
    bloom(sc.render.filepath)
else:
    for f in range(first, last + 1):
        frame_state(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        bloom(sc.render.filepath)
