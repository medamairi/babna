"""Chebbek (SG24) opening film, Dec 12 2026. After the Far7a analysis (their "Fenêtre de la médina" is an AI
watercolour video); Babna's own version is modelled here: a whitewashed wall seen from inside a room, a deep arched
window with two blue panelled shutters closed. The shutters swing open inward on the morning: the sea, the sky and
the white houses of the village below. The camera moves to the window from the first frame and leans out over the
sill until the view fills the screen.

Run: python3 chebbek_film.py <out_dir> <scale> <first> <last> [cover]
  Same calling convention as palais_film.py, so .github/workflows/render-palais.yml renders it
  (request: "script": "chebbek_film.py", "dest": "chebbek").
Scale 1.0 = 780 x 1688. Blender Z is up; the window is in the wall plane y = 0, the room is on -Y, the sea on +Y.
"""
import math, os, random, sys

import bpy, bmesh
from mathutils import Vector

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
os.makedirs(out, exist_ok=True)
random.seed(24)

FPS = 30
OPEN_A, OPEN_B, MOVE_A, MOVE_B = 14, 72, 12, 120
WW, WH, SILL = 1.1, 1.55, 0.9  # window opening width, height to the springing of the arch, sill height
WALL_T = 0.45
OPEN = math.radians(112)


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
sc.cycles.max_bounces = 8
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Base Contrast"
sc.view_settings.exposure = float(os.environ.get("EXPOSURE", 0.3))
sc.render.resolution_x, sc.render.resolution_y = int(780 * scale), int(1688 * scale)
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.fps = FPS

# a real morning sky (physical sky model), the sun low over the sea on the right
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
nt = world.node_tree
bg = nt.nodes["Background"]
sky = nt.nodes.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(16)
sky.sun_rotation = math.radians(70)
sky.sun_disc = False
sky.air_density = 1.0
sky.aerosol_density = 0.6
nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.7


def link(o):
    sc.collection.objects.link(o)
    return o


def principled(name, color, rough, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    return m


def bumped(m, scale_, strength):
    nt_ = m.node_tree
    b = nt_.nodes["Principled BSDF"]
    nz = nt_.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale_
    nz.inputs["Detail"].default_value = 10
    bu = nt_.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = strength
    nt_.links.new(nz.outputs["Fac"], bu.inputs["Height"])
    nt_.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


LIME = bumped(principled("lime", "#F6F3EE", 0.92), 8, 0.12)
BLUE = bumped(principled("blue", "#2F6FA8", 0.45, coat=0.2), 30, 0.03)
BLUE_DK = principled("blueDark", "#245A8C", 0.5)
IRON = principled("iron", "#1E2630", 0.5, metallic=0.8)
STONE = bumped(principled("stone", "#E6D7BE", 0.8), 14, 0.15)
SEA = principled("sea", "#1F6F98", 0.1)
bumped(SEA, 40, 0.06)
HOUSE = principled("house", "#F7F5F0", 0.85)
TILE = principled("tile", "#E9E0D2", 0.9)
GREEN = principled("green", "#5F7D4E", 0.8)


def box(name, size, loc, mat, bevel=0.01, rot=(0, 0, 0)):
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


def arch_prism(name, w, h, y0, depth, z0, mat):
    """A prism with an arched-top outline (rectangle + half circle) in the XZ plane, from y0 to y0 + depth."""
    bm = bmesh.new()
    r = w / 2
    pts = [(-r, 0), (r, 0), (r, h)]
    for k in range(1, 24):
        t = math.pi * k / 24
        pts.append((r * math.cos(t), h + r * math.sin(t)))
    pts.append((-r, h))
    vs = [bm.verts.new((x, y0, z0 + z)) for x, z in pts]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(mat)
    return o


# ---------------------------------------------------------------- the wall, pierced by the arched window
wall = box("wall", (8.0, WALL_T, 7.0), (0, WALL_T / 2, 2.6), LIME, bevel=0)
cut = arch_prism("cut", WW, WH, -0.5, WALL_T + 1.0, SILL, LIME)
cut.hide_render = True
cut.hide_viewport = True
bo = wall.modifiers.new("win", "BOOLEAN")
bo.object = cut
bo.operation = "DIFFERENCE"
box("floor", (8, 6, 0.1), (0, -3, -0.05), STONE, bevel=0)
box("sill", (WW + 0.2, WALL_T + 0.16, 0.06), (0, WALL_T / 2 - 0.06, SILL - 0.03), STONE, bevel=0.012)
# blue jambs on the inner face of the opening
for sx in (-1, 1):
    box(f"jamb{sx}", (0.05, 0.06, WH), (sx * (WW / 2 + 0.02), -0.03, SILL + WH / 2), BLUE_DK, bevel=0.006)


# ---------------------------------------------------------------- two blue panelled shutters, hinged at the jambs
def shutter(side):
    """side -1 = left leaf, +1 = right. Hinged on the inner face at x = side * WW/2; swings into the room."""
    bpy.ops.object.empty_add(location=(side * (WW / 2 - 0.02), -0.04, SILL))
    hinge = bpy.context.object
    lw = WW / 2 - 0.02
    cx = side * (WW / 2 - 0.02) - side * lw / 2
    parts = []
    # the leaf: a slab cut to the arch by intersection with the window outline
    slab = box(f"leaf{side}", (lw, 0.05, WH + WW / 2), (cx, -0.065, SILL + (WH + WW / 2) / 2), BLUE, bevel=0.006)
    clip = arch_prism(f"clip{side}", WW - 0.05, WH, -0.2, 0.3, SILL, BLUE)
    clip.hide_render = True
    clip.hide_viewport = True
    bi = slab.modifiers.new("clip", "BOOLEAN")
    bi.object = clip
    bi.operation = "INTERSECT"
    parts.append(slab)
    # raised panels on the room side
    for k, (z0, ph) in enumerate(((0.12, 0.55), (0.78, 0.6))):
        parts.append(box(f"panel{side}{k}", (lw * 0.66, 0.025, ph), (cx, -0.1, SILL + z0 + ph / 2), BLUE_DK, bevel=0.01))
    # louvres in the top panel
    for k in range(5):
        parts.append(box(f"louvre{side}{k}", (lw * 0.6, 0.012, 0.03), (cx, -0.112, SILL + 0.86 + k * 0.1), BLUE, bevel=0.004))
    # a black iron handle and two hinges
    parts.append(box(f"handle{side}", (0.018, 0.03, 0.16), (side * 0.06, -0.11, SILL + 0.72), IRON, bevel=0.006))
    for zz in (0.25, 1.35):
        parts.append(box(f"hinge{side}{zz}", (0.14, 0.012, 0.03), (side * (WW / 2 - 0.09), -0.098, SILL + zz), IRON, bevel=0.004))
    for p in parts:
        p.parent = hinge
        p.matrix_parent_inverse = hinge.matrix_world.inverted()
    return hinge


L, Rr = shutter(-1), shutter(1)

# ---------------------------------------------------------------- outside: a terrace parapet, the village, the sea
box("parapet", (5.0, 0.25, 0.7), (0, 1.4, 0.35), LIME, bevel=0.03)
box("terrace", (5.0, 1.5, 0.1), (0, 0.9, 0.0), TILE, bevel=0)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 200, -14))
sea = bpy.context.object
sea.data.materials.append(SEA)
# a small white sailboat far out in the bay (Mohamed's rule: no heavy decor, the sea and the light carry it)
SAIL = principled("sail", "#FBF8F2", 0.7)
bpy.ops.mesh.primitive_cube_add(size=1, location=(-9, 70, -13.75))
hull = bpy.context.object
hull.scale = (2.2, 0.6, 0.35)
hull.data.materials.append(HOUSE)
bm = bmesh.new()
vs = [bm.verts.new(v) for v in ((-9.9, 70, -13.5), (-8.0, 70, -13.5), (-9.4, 70, -10.2))]
bm.faces.new(vs)
me = bpy.data.meshes.new("sail")
bm.to_mesh(me)
bm.free()
so_ = link(bpy.data.objects.new("sail", me))
so_.data.materials.append(SAIL)
so_.modifiers.new("t", "SOLIDIFY").thickness = 0.05


# ---------------------------------------------------------------- light: morning sun from the sea side, a soft room
sun = bpy.data.lights.new("sun", "SUN")
sun.energy = 3.2
sun.angle = math.radians(3)
sun.color = srgb("#FFF0DC")[:3]
so = link(bpy.data.objects.new("sun", sun))
so.rotation_euler = (math.radians(74), 0, math.radians(160))
room = bpy.data.lights.new("room", "AREA")
room.size = 3
room.energy = 420
room.color = srgb("#FFF6EC")[:3]
ro = link(bpy.data.objects.new("room", room))
ro.location = (0, -3.4, 2.4)
ro.rotation_euler = (Vector((0, 0, 1.5)) - ro.location).to_track_quat("-Z", "Y").to_euler()

cd = bpy.data.cameras.new("cam")
cd.lens = 14
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24 * 1688 / 780 * 0.5
cam = link(bpy.data.objects.new("cam", cd))
sc.camera = cam
CAM0, AIM0 = Vector((0, -3.0, 1.75)), Vector((0, 0, 1.72))
CAM1, AIM1 = Vector((0, 0.55, 1.6)), Vector((0, 30, -2.0))


def frame_state(f):
    t = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    L.rotation_euler = (0, 0, -OPEN * t)
    Rr.rotation_euler = (0, 0, OPEN * t)
    m = ease_io((f - MOVE_A) / (MOVE_B - MOVE_A))
    pos = CAM0.lerp(CAM1, m)
    aim = AIM0.lerp(AIM1, ease_io((f - 40) / 80))
    cam.location = pos
    cam.rotation_euler = (aim - pos).to_track_quat("-Z", "Y").to_euler()


if cover:
    frame_state(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        frame_state(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
