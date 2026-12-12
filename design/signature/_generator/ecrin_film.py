"""L'écrin (SG22) opening film, Dec 12 2026. After the Far7a analysis (their "L'écrin" is an AI video of a velvet
box); Babna's own version is modelled here: a blush velvet ring box with a gold rim stands on an ivory marble
table in a bright, soft room. The lid lifts on its back hinge, a gold solitaire set with a brilliant-cut diamond
rises out of its cream satin cushion, catches the light, and the camera pushes in from the first frame.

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
HOLD, OPEN_A, OPEN_B, MOVE_A, MOVE_B = 12, 16, 70, 12, 120
BW, BD, BH, LH = 0.62, 0.56, 0.30, 0.20  # box width, depth, body height, lid height (decimetres, i.e. a 6 cm box)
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
sc.view_settings.exposure = float(os.environ.get("EXPOSURE", 0.2))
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


VELVET = principled("velvet", "#D9A79C", 0.92, sheen=1.0, sheen_tint="#FBE3DA")  # blush velvet
VELVET_IN = principled("velvetIn", "#C99083", 0.95, sheen=0.8, sheen_tint="#F6D7CC")
SATIN = principled("satin", "#F6EDE2", 0.32, sheen=0.6)  # cream satin cushion and lid lining
GOLD = principled("gold", "#E9C47C", 0.14, metallic=1.0)
GOLD_SOFT = principled("goldSoft", "#E2BD7A", 0.3, metallic=1.0)
PLAT = principled("platinum", "#ECEAE6", 0.08, metallic=1.0)
DIAMOND = principled("diamond", "#FFFFFF", 0.0, trans=1.0, ior=2.42)
MARBLE = marble("marble")
LINEN = principled("linen", "#F8EFE4", 0.85, sheen=0.3)
PEARL = principled("pearl", "#FBF6EE", 0.1, coat=1.0, sheen=0.5)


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
rbox("table", (6.0, 3.6, 0.12), (0, 0.6, -0.06), MARBLE, bevel=0.03)
wall = rbox("wall", (12.0, 0.1, 8.0), (0, 4.2, 3.0), LINEN, bevel=0.0, seg=1)
# a few loose pearls on the marble catch the light in front of the box
for i in range(7):
    a = random.uniform(-2.6, -0.5)
    rr = random.uniform(0.62, 1.15)
    sphere(random.uniform(0.024, 0.034), (rr * math.cos(a) * 1.1, -0.05 + rr * math.sin(a) * 0.55, 0.03), PEARL)

# ---------------------------------------------------------------- the box body
body = rbox("body", (BW, BD, BH), (0, 0, BH / 2), VELVET, bevel=0.05, seg=6)
# gold rim where the lid meets the body
rbox("rimBody", (BW + 0.012, BD + 0.012, 0.018), (0, 0, BH - 0.009), GOLD, bevel=0.006)
# the open well and the cream satin cushion with a slit for the ring
rbox("well", (BW - 0.07, BD - 0.07, 0.04), (0, 0, BH - 0.01), VELVET_IN, bevel=0.012)
cush = rbox("cushion", (BW - 0.09, BD - 0.09, 0.09), (0, 0, BH - 0.02), SATIN, bevel=0.04, seg=8)
cyl("slit", 0.012, BW - 0.2, (0, -0.02, BH + 0.025), VELVET_IN, rot=(0, math.radians(90), 0), verts=16)

# ---------------------------------------------------------------- the lid, hinged on the back top edge
hz = BH + 0.004
bpy.ops.object.empty_add(location=(0, BD / 2, hz))
hinge = bpy.context.object
lid = rbox("lid", (BW, BD, LH), (0, 0, hz + LH / 2), VELVET, bevel=0.07, seg=8)
parent_to(lid, hinge)
r2 = rbox("rimLid", (BW + 0.012, BD + 0.012, 0.018), (0, 0, hz + 0.009), GOLD, bevel=0.006)
parent_to(r2, hinge)
lin = rbox("lidLining", (BW - 0.035, BD - 0.035, 0.01), (0, 0, hz + 0.004), SATIN, bevel=0.004)
parent_to(lin, hinge)
# a small gold clasp on the front of the lid
cl = rbox("clasp", (0.07, 0.012, 0.035), (0, -BD / 2 - 0.006, hz + 0.02), GOLD, bevel=0.005)
parent_to(cl, hinge)
for x in (-BW * 0.32, BW * 0.32):  # brass hinges at the back
    cyl("hingePin", 0.012, 0.08, (x, BD / 2 + 0.008, hz), GOLD_SOFT, rot=(0, math.radians(90), 0), verts=16)


# ---------------------------------------------------------------- the ring: gold band, platinum head, brilliant cut
def brilliant(r, loc, mat):
    """A round brilliant: flat table, crown frustum and pointed pavilion, 16 facets, flat shaded."""
    bm = bmesh.new()
    n = 16
    tbl, crown_h, pav_h = r * 0.56, r * 0.32, r * 0.86
    rings = [(tbl, crown_h), (r, 0.0)]
    vs = []
    for rad, z in rings:
        ring = []
        for i in range(n):
            a = 2 * math.pi * (i + (0.5 if rad == tbl else 0)) / n
            ring.append(bm.verts.new((rad * math.cos(a), rad * math.sin(a), z)))
        vs.append(ring)
    top = bm.verts.new((0, 0, crown_h))
    tip = bm.verts.new((0, 0, -pav_h))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((top, vs[0][i], vs[0][j]))
        bm.faces.new((vs[0][i], vs[1][i], vs[1][j]))
        bm.faces.new((vs[0][i], vs[1][j], vs[0][j]))
        bm.faces.new((vs[1][j], vs[1][i], tip))
    me = bpy.data.meshes.new("diamond")
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new("diamond", me))
    o.location = loc
    o.data.materials.append(mat)
    return o


bpy.ops.object.empty_add(location=(0, -0.02, BH + 0.02))
ring_rig = bpy.context.object
RR = 0.105  # band radius
bpy.ops.mesh.primitive_torus_add(major_radius=RR, minor_radius=0.014, major_segments=96, minor_segments=24,
                                 location=(0, -0.02, BH + 0.02 + RR), rotation=(0, math.radians(90), 0))
band = bpy.context.object
band.scale = (1.0, 1.0, 0.72)  # a flat comfort-fit band
band.data.materials.append(GOLD)
bpy.ops.object.shade_smooth()
parent_to(band, ring_rig)
top_z = BH + 0.02 + 2 * RR
d = brilliant(0.05, (0, -0.02, top_z + 0.045), DIAMOND)
parent_to(d, ring_rig)
for i in range(4):  # four claw prongs
    a = math.radians(45 + 90 * i)
    p = cyl("prong", 0.0055, 0.07, (0.044 * math.cos(a), -0.02 + 0.044 * math.sin(a), top_z + 0.035), PLAT, verts=12)
    p.rotation_euler = (-0.25 * math.sin(a), 0.25 * math.cos(a), 0)
    parent_to(p, ring_rig)
    sphere(0.007, (0.05 * math.cos(a), -0.02 + 0.05 * math.sin(a), top_z + 0.07), PLAT, seg=12).parent = None
basket = cyl("basket", 0.03, 0.04, (0, -0.02, top_z + 0.012), PLAT, verts=24)
parent_to(basket, ring_rig)
for o in [o for o in sc.objects if o.name.startswith("Sphere") and o.location.z > top_z]:
    parent_to(o, ring_rig)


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


area("key", (-2.2, -2.4, 3.0), 3.0, 420, "#FFF6EC", (0, 0, 0.3))
area("fill", (2.6, -2.0, 1.6), 3.0, 160, "#FFF9F4", (0, 0, 0.3))
area("window", (0.6, 2.6, 2.8), 4.0, 260, "#FFF3E2", (0, 0, 0.4))
area("wallWash", (0, 1.2, 0.4), 6.0, 520, "#FFF4E8", (0, 4.2, 2.2))  # a bright warm wall behind
for loc in ((-1.0, -1.8, 1.4), (1.2, -1.4, 1.9), (0.2, -0.9, 1.2)):  # hard little sources for the diamond's fire
    sp = bpy.data.lights.new("spark", "POINT")
    sp.energy = 22
    sp.shadow_soft_size = 0.01
    sp.color = srgb("#FFFFFF")[:3]
    link(bpy.data.objects.new("spark", sp)).location = loc
glow = bpy.data.lights.new("glow", "POINT")
glow.color = srgb("#FFE8C8")[:3]
glow.shadow_soft_size = 0.1
link(bpy.data.objects.new("glow", glow)).location = (0, -0.25, BH + 0.5)

cd = bpy.data.cameras.new("cam")
cd.lens = 50
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24 * 1688 / 780 * 0.5
cd.dof.use_dof = True
cd.dof.aperture_fstop = 2.8
cam = link(bpy.data.objects.new("cam", cd))
sc.camera = cam
CAM0, AIM0 = Vector((0, -3.4, 1.35)), Vector((0, 0.05, 0.34))
CAM1, AIM1 = Vector((0, -1.15, 0.86)), Vector((0, -0.02, BH + 0.24))


def frame_state(f):
    """Lid angle, ring rise, glow and camera for frame f (0..11 = the closed box, the cover)."""
    t_open = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    hinge.rotation_euler = (LID_OPEN * t_open, 0, 0)
    t_ring = ease_io((f - OPEN_A - 26) / 40)
    ring_rig.location.z = BH + 0.02 - 0.16 * (1 - t_ring)  # the ring rises out of the cushion slit
    ring_rig.rotation_euler = (0, 0, math.radians(-38) - math.radians(14) * t_ring)
    glow.energy = 18 * ease((f - OPEN_A - 6) / 50)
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
