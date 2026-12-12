"""Hammam de la mariée (SG23) opening film, Dec 12 2026. After the Far7a analysis (their hammam model is an AI video);
Babna's own version is modelled here: a white marble hammam under a dome pierced with star-shaped skylights.
Shafts of light fall through soft steam onto an octagonal marble basin strewn with rose petals, a hammered copper
tassa and folded striped foutas beside it. The camera starts under the entrance arch and walks in slowly through
the steam from the first frame, while the steam thins and the light warms.

Run: python3 hammam_film.py <out_dir> <scale> <first> <last> [cover]
  Same calling convention as palais_film.py, so .github/workflows/render-palais.yml renders it
  (request: "script": "hammam_film.py", "dest": "hammam").
Scale 1.0 = 780 x 1688. Blender Z is up; the basin stands at the origin, the camera comes from -Y.
"""
import math, os, random, sys

import bpy, bmesh
from mathutils import Vector

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
os.makedirs(out, exist_ok=True)
random.seed(23)

FPS = 30
MOVE_A, MOVE_B = 12, 120
R = 3.2  # room radius (an octagon)
WALL_H = 3.0
DOME_R = R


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


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = int(os.environ.get("SAMPLES", 64))
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.cycles.volume_bounces = 1
sc.cycles.volume_step_rate = 8.0
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Base Contrast"
sc.view_settings.exposure = float(os.environ.get("EXPOSURE", -0.4))
sc.render.resolution_x, sc.render.resolution_y = int(780 * scale), int(1688 * scale)
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.fps = FPS
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#FFF4E6")
world.node_tree.nodes["Background"].inputs[1].default_value = 0.15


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
        b.inputs["Coat Roughness"].default_value = 0.1
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    return m


def marble(name, base="#F2EEE8", vein="#CFC6BA", rough=0.22, scale_=0.7):
    m = principled(name, base, rough, coat=0.35)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 1.2
    nz.inputs["Detail"].default_value = 8
    nz.inputs["Distortion"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = scale_
    wv.inputs["Distortion"].default_value = 12
    wv.inputs["Detail"].default_value = 6
    nt.links.new(nz.outputs["Color"], wv.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(vein)
    ramp.color_ramp.elements[1].position = 0.07
    ramp.color_ramp.elements[1].color = srgb(base)
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = srgb(color)
    e.inputs["Strength"].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    return m


MARBLE = marble("marble", "#F1ECE5", "#E0D8CD")
FLOOR = marble("floor", "#ECE5DB", "#D8CEC1", 0.3, 1.1)
PLASTER = principled("plaster", "#F6F1EA", 0.9)
NICHE = principled("niche", "#E3D6C6", 0.8)
WATER = principled("water", "#DCEDE8", 0.02, trans=1.0, ior=1.33)
COPPER = principled("copper", "#C9774A", 0.28, metallic=1.0)
PETAL = principled("petal", "#E58C9A", 0.5, sheen=0.4)
PETAL2 = principled("petal2", "#F3C2C8", 0.5, sheen=0.4)
SKY = emission("sky", "#FFF6E4", 28.0)
FOUTA_A = principled("foutaA", "#F4EEE6", 0.85, sheen=0.4)
FOUTA_B = principled("foutaB", "#7FA9B2", 0.85, sheen=0.4)


def obj_from_bm(name, bm, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def arch_panel(name, w, h, centre, a, mat, depth=0.03):
    """A flat arched panel (rectangle with a half-round top), base on the floor, facing the room centre."""
    bm = bmesh.new()
    r = w / 2
    pts = [(-r, 0), (r, 0), (r, h - r)]
    for k in range(1, 24):
        t = math.pi * k / 24
        pts.append((r * math.cos(t), h - r + r * math.sin(t)))
    pts.append((-r, h - r))
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    o = obj_from_bm(name, bm, mat)
    o.location = (centre.x, centre.y, 0.45)
    o.rotation_euler = (0, 0, a + math.pi / 2)
    return o


def cyl(name, r, depth, loc, mat, verts=48, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, vertices=verts, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    return o


def rbox(name, size, loc, mat, bevel=0.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = 3
    o.data.materials.append(mat)
    return o


# ---------------------------------------------------------------- room: octagonal floor, walls with arched niches, dome
cyl("floor", R + 0.4, 0.1, (0, 0, -0.05), FLOOR, verts=8, rot=(0, 0, math.pi / 8))
for i in range(8):
    a = 2 * math.pi * i / 8
    if i == 6:  # the entrance side (-Y) stays open: the camera starts in its arch
        continue
    c = Vector((math.cos(a), math.sin(a), 0)) * (R * math.cos(math.pi / 8))
    side = 2 * R * math.sin(math.pi / 8)
    w = rbox(f"wall{i}", (side + 0.05, 0.25, WALL_H), (c.x, c.y, WALL_H / 2), MARBLE, bevel=0, rot=(0, 0, a + math.pi / 2))
    # an arched niche in each wall: a recessed warm panel with a round top
    arch_panel(f"niche{i}", side * 0.55, 2.0, c * ((R * math.cos(math.pi / 8) - 0.14) / (R * math.cos(math.pi / 8))), a, NICHE)
    # a marble bench along the wall
    rbox(f"bench{i}", (side * 0.9, 0.5, 0.42), (c.x * 0.86, c.y * 0.86, 0.21), MARBLE, bevel=0.03, rot=(0, 0, a + math.pi / 2))
# entrance arch frame on the -Y side, around the camera's start
a = 2 * math.pi * 6 / 8
c = Vector((math.cos(a), math.sin(a), 0)) * (R * math.cos(math.pi / 8))
side = 2 * R * math.sin(math.pi / 8)
for sx in (-1, 1):
    rbox(f"jamb{sx}", (side * 0.28, 0.4, WALL_H), (sx * side * 0.36, c.y, WALL_H / 2), MARBLE, bevel=0)
rbox("lintel", (side + 0.05, 0.4, 0.8), (0, c.y, WALL_H - 0.4), MARBLE, bevel=0)
# the dome: a hemisphere over the octagon, inside faces lit by the skylights
bpy.ops.mesh.primitive_uv_sphere_add(radius=DOME_R, location=(0, 0, WALL_H), segments=64, ring_count=32)
dome = bpy.context.object
bm = bmesh.new()
bm.from_mesh(dome.data)
for v in [v for v in bm.verts if v.co.z < -0.001]:
    bm.verts.remove(v)
bm.to_mesh(dome.data)
bm.free()
dome.data.materials.append(PLASTER)
bpy.ops.object.shade_smooth()
for p in dome.data.polygons:
    p.flip()


def star(name, r_out, r_in, n, loc, normal, mat):
    """A flat n-pointed star skylight, facing along `normal`."""
    bm = bmesh.new()
    vs = []
    for i in range(2 * n):
        rr = r_out if i % 2 == 0 else r_in
        ang = math.pi * i / n
        vs.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), 0)))
    bm.faces.new(vs)
    o = obj_from_bm(name, bm, mat)
    o.location = loc
    o.rotation_euler = Vector(normal).to_track_quat("Z", "Y").to_euler()
    return o


# rings of eight-pointed star skylights in the dome, and a big one at the crown
sky_spots = []
for ring, (elev, count, size) in enumerate(((52, 8, 0.15), (70, 6, 0.13))):
    for k in range(count):
        az = 2 * math.pi * (k + 0.5 * ring) / count
        el = math.radians(elev)
        d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        star(f"sky{ring}{k}", size, size * 0.55, 8, Vector((0, 0, WALL_H)) + d * (DOME_R - 0.01), -d, SKY)
        sky_spots.append(Vector((0, 0, WALL_H)) + d * (DOME_R - 0.12))
star("skyCrown", 0.3, 0.17, 8, (0, 0, WALL_H + DOME_R - 0.01), (0, 0, -1), SKY)
sky_spots.append(Vector((0, 0, WALL_H + DOME_R - 0.12)))

# ---------------------------------------------------------------- the basin, water and roses
cyl("basinOuter", 1.05, 0.55, (0, 0.2, 0.275), MARBLE, verts=8, rot=(0, 0, math.pi / 8))
lip = cyl("basinLip", 1.12, 0.08, (0, 0.2, 0.56), MARBLE, verts=8, rot=(0, 0, math.pi / 8))
hole = cyl("basinHole", 0.97, 0.4, (0, 0.2, 0.56), MARBLE, verts=8, rot=(0, 0, math.pi / 8))
hole.hide_render = True
hole.hide_viewport = True
bo = lip.modifiers.new("hole", "BOOLEAN")
bo.object = hole
bo.operation = "DIFFERENCE"
bo2 = sc.objects["basinOuter"].modifiers.new("hole", "BOOLEAN")
bo2.object = hole
bo2.operation = "DIFFERENCE"
cyl("basinFloor", 0.98, 0.04, (0, 0.2, 0.2), MARBLE, verts=8, rot=(0, 0, math.pi / 8))
water = cyl("water", 0.975, 0.3, (0, 0.2, 0.37), WATER, verts=8, rot=(0, 0, math.pi / 8))
# rose petals floating on the water and scattered on the marble
for i in range(70):
    on_water = i < 46
    if on_water:
        rr, aa = 0.9 * math.sqrt(random.random()), random.uniform(0, 2 * math.pi)
        loc = (rr * math.cos(aa), 0.2 + rr * math.sin(aa), 0.535)
    else:
        rr, aa = random.uniform(1.25, 2.2), random.uniform(math.radians(200), math.radians(340))
        loc = (rr * math.cos(aa), 0.2 + rr * math.sin(aa), 0.004)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=loc, segments=12, ring_count=6)
    p = bpy.context.object
    p.scale = (1.0, 0.75, 0.12)
    p.rotation_euler = (random.uniform(-0.3, 0.3), random.uniform(-0.3, 0.3), random.uniform(0, 3.14))
    p.data.materials.append(PETAL if i % 3 else PETAL2)
    bpy.ops.object.shade_smooth()

# a hammered copper tassa on the basin lip and a copper jug on the floor
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(0.72, -0.55, 0.62), segments=32, ring_count=16)
tassa = bpy.context.object
bm = bmesh.new()
bm.from_mesh(tassa.data)
for v in [v for v in bm.verts if v.co.z > 0.04]:
    bm.verts.remove(v)
bm.to_mesh(tassa.data)
bm.free()
sol = tassa.modifiers.new("s", "SOLIDIFY")
sol.thickness = 0.012
tassa.data.materials.append(COPPER)
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(-1.45, -0.9, 0.2), segments=32, ring_count=16)
jug = bpy.context.object
jug.scale = (1, 1, 1.15)
jug.data.materials.append(COPPER)
bpy.ops.object.shade_smooth()
cyl("jugNeck", 0.07, 0.22, (-1.45, -0.9, 0.48), COPPER, verts=24)

# folded foutas (white with turquoise stripes) stacked on the bench to the right
for k in range(3):
    z = 0.44 + k * 0.06
    rbox(f"fouta{k}", (0.55, 0.36, 0.055), (2.1, -0.7, z), FOUTA_A if k != 1 else FOUTA_B, bevel=0.02, rot=(0, 0, 0.5))

# ---------------------------------------------------------------- steam (a soft volume that thins as we walk in)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, WALL_H))
steam = bpy.context.object
steam.scale = (2 * R, 2 * R, 2 * WALL_H)
vm = bpy.data.materials.new("steam")
vm.use_nodes = True
nt = vm.node_tree
nt.nodes.clear()
vol = nt.nodes.new("ShaderNodeVolumeScatter")
vol.inputs["Color"].default_value = srgb("#FFFFFF")
vol.inputs["Anisotropy"].default_value = 0.35
nz = nt.nodes.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 0.9
nz.inputs["Detail"].default_value = 3
mr = nt.nodes.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = 0.3
mr.inputs["From Max"].default_value = 0.75
mr.inputs["To Max"].default_value = 1.0
dens = nt.nodes.new("ShaderNodeMath")
dens.operation = "MULTIPLY"
dens.inputs[1].default_value = 0.16
nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
nt.links.new(mr.outputs["Result"], dens.inputs[0])
nt.links.new(dens.outputs[0], vol.inputs["Density"])
o = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(vol.outputs[0], o.inputs["Volume"])
steam.data.materials.append(vm)
if os.environ.get("NOSTEAM"):
    steam.hide_render = True
steam_density = dens.inputs[1]

# ---------------------------------------------------------------- light: sun through the skylights, soft fill
for i, p in enumerate(sky_spots):
    s = bpy.data.lights.new(f"shaft{i}", "SPOT")
    s.energy = 4200 if i == len(sky_spots) - 1 else 1300
    s.spot_size = math.radians(10)
    s.spot_blend = 0.4
    s.shadow_soft_size = 0.05
    s.color = srgb("#FFDDB0")[:3]
    lo = link(bpy.data.objects.new(f"shaft{i}", s))
    lo.location = p
    lo.rotation_euler = (Vector((0, 0.2, 0.4)) - p).to_track_quat("-Z", "Y").to_euler()
fill = bpy.data.lights.new("fill", "AREA")
fill.size = 4
fill.energy = 110
fill.color = srgb("#FFF3E6")[:3]
fo = link(bpy.data.objects.new("fill", fill))
fo.location = (0, -2.0, 2.4)
fo.rotation_euler = (Vector((0, 0.5, 0.6)) - fo.location).to_track_quat("-Z", "Y").to_euler()
bounce = bpy.data.lights.new("bounce", "POINT")
bounce.energy = 90
bounce.shadow_soft_size = 1.0
bounce.color = srgb("#FFF1E2")[:3]
link(bpy.data.objects.new("bounce", bounce)).location = (0, 0.4, 1.8)

cd = bpy.data.cameras.new("cam")
cd.lens = 12.5
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24 * 1688 / 780 * 0.5
cam = link(bpy.data.objects.new("cam", cd))
sc.camera = cam
CAM0, AIM0 = Vector((0, -3.35, 1.55)), Vector((0, 0.4, 1.7))
CAM1, AIM1 = Vector((0, -2.05, 1.45)), Vector((0, 0.4, 0.85))


def frame_state(f):
    t = ease_io((f - MOVE_A) / (MOVE_B - MOVE_A))
    pos = CAM0.lerp(CAM1, t)
    aim = AIM0.lerp(AIM1, t)
    cam.location = pos
    cam.rotation_euler = (aim - pos).to_track_quat("-Z", "Y").to_euler()
    steam_density.default_value = 0.16 - 0.08 * ease((f - MOVE_A) / 90)


if cover:
    frame_state(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        frame_state(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
