"""The embroidery machine of Point de coeur (SG43): needle bar, clamp, needle and presser arm in steel, our own model.

  python design/signature/_generator/stitch/machine.py [out folder] [samples] [scale]      (needs Blender: pip install bpy)

Writes three pictures of one camera, all seen from the angle at which the opening tilts the cloth:
  needle.png   what goes up and down: needle bar, clamp, needle, thread
  arm.png      what stays: presser bar and its arm
               (both tall: the opening starts from further away, where more of the machine shows)
  shade.png    the shadow of it all on the cloth
and prints where the needle's point falls, in parts of the picture.
"""
import math
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/st/mm"
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 64
SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 1
ONLY = sys.argv[4].split(",") if len(sys.argv) > 4 else ["needle", "arm", "shade"]
TILT = 46  # the same angle as TILT in StitchedGate.tsx

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.render.film_transparent = True
TALL, SHORT = (1.2, 2200), (1, 1400)  # width in units of 1000, height in pixels: the machine, its shadow
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = 0.35


def steel(name, color, rough, brushed=(1, 1, 30), bump=0.06):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = 1
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = brushed
    fine = n.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 9
    fine.inputs["Detail"].default_value = 6
    worn = n.new("ShaderNodeTexNoise")
    worn.inputs["Scale"].default_value = 1.7
    worn.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Object"], mp.inputs[0])
    l.new(mp.outputs[0], fine.inputs["Vector"])
    l.new(tc.outputs["Object"], worn.inputs["Vector"])
    r = n.new("ShaderNodeMapRange")
    r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.35, 0.7
    r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = rough * 0.75, rough * 1.5
    l.new(worn.outputs[0], r.inputs["Value"])
    l.new(r.outputs[0], b.inputs["Roughness"])
    bp = n.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    bp.inputs["Distance"].default_value = 0.02
    l.new(fine.outputs[0], bp.inputs["Height"])
    l.new(bp.outputs[0], b.inputs["Normal"])
    return m


BAR = steel("bar", (0.60, 0.565, 0.52), 0.2, (1, 1, 22))
CAST = steel("cast", (0.44, 0.41, 0.375), 0.3, (14, 14, 1), 0.1)
BRIGHT = steel("bright", (0.74, 0.71, 0.67), 0.13, (1, 1, 1), 0.02)
NEEDLE = steel("needle", (0.50, 0.47, 0.43), 0.2, (1, 1, 8), 0.02)
BRASS = steel("brass", (0.80, 0.55, 0.22), 0.22, (1, 1, 20), 0.04)
DARK = bpy.data.materials.new("dark")
DARK.use_nodes = True
DARK.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.012, 0.01, 0.009, 1)
DARK.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
SILK = bpy.data.materials.new("silk")
SILK.use_nodes = True
SILK.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.62, 0.38, 0.1, 1)
SILK.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.35
SILK.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.5

moving, still = [], []


def put(o, mat, group, bevel=0.0, smooth=True):
    o.data.materials.clear()
    o.data.materials.append(mat)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, 4, "ANGLE", math.radians(35)
        b.harden_normals = False
    if smooth:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        o.select_set(False)
    group.append(o)
    return o


def cyl(r, a, b, mat, group, bevel=0.0, verts=96, r2=None):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat("Z", "Y").to_euler())
    return put(bpy.context.object, mat, group, bevel)


def box(size, at, mat, group, bevel=0.06, turn=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, turn))
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return put(o, mat, group, bevel)


def plate(outline, thick, at, mat, group, turn=0.0, bevel=0.06):
    """A flat part cut from sheet: outline in x, z."""
    me = bpy.data.meshes.new("plate")
    n = len(outline)
    me.from_pydata([(x, s * thick / 2, z) for s in (-1, 1) for x, z in outline], [], [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)])
    me.update()
    o = bpy.data.objects.new("plate", me)
    o.location, o.rotation_euler = at, (0, 0, turn)
    sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False)
    return put(o, mat, group, bevel)


def cut(o, tool):
    m = o.modifiers.new("cut", "BOOLEAN")
    m.object, m.operation, m.solver = tool, "DIFFERENCE", "EXACT"
    # cut before the edges are rounded
    with bpy.context.temp_override(object=o, active_object=o):
        bpy.ops.object.modifier_move_to_index(modifier="cut", index=0)
    tool.hide_render = True
    tool.hide_viewport = True
    for g in (moving, still):
        if tool in g:
            g.remove(tool)


def wire(pts, r, mat, group):
    c = bpy.data.curves.new("w", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", r, 6
    s = c.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_endpoint_u, s.order_u = True, min(4, len(pts))
    o = bpy.data.objects.new("w", c)
    sc.collection.objects.link(o)
    c.materials.append(mat)
    group.append(o)
    return o


# ---------- the needle and what holds it (point of the needle at 0, 0, 0; -y is towards the guest)
L = 3.2
needle = cyl(0.078, (0, 0, 0.5), (0, 0, L - 0.75), NEEDLE, moving, verts=48)
cyl(0.004, (0, 0, 0), (0, 0, 0.5), NEEDLE, moving, verts=48, r2=0.078)
cyl(0.078, (0, 0, L - 0.75), (0, 0, L - 0.55), NEEDLE, moving, verts=48, r2=0.105)
cyl(0.105, (0, 0, L - 0.55), (0, 0, L + 0.2), NEEDLE, moving, verts=48)
# its eye, and the groove the thread runs in
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, -0.045, 0.56))
bpy.context.object.scale = (0.026, 0.03, 0.1)
put(bpy.context.object, DARK, moving)
box((0.022, 0.03, 1.2), (0, -0.056, 1.3), DARK, moving, 0.008)

turn = math.radians(-24)
block = box((0.98, 0.86, 0.84), (0, 0.02, L + 0.5), CAST, moving, 0.07, turn)
lip = box((0.8, 0.7, 0.16), (0, 0.02, L + 0.06), BRIGHT, moving, 0.04, turn)
rot = lambda x, y, z: (x * math.cos(turn) - y * math.sin(turn), 0.02 + x * math.sin(turn) + y * math.cos(turn), z)
for x in (-0.2, 0.22):
    cyl(0.06, rot(x, -0.30, L + 0.5), rot(x, -0.437, L + 0.5), DARK, moving, verts=32)
# knurled brass screw on the right
cyl(0.1, rot(0.45, 0, L + 0.5), rot(0.62, 0, L + 0.5), BRIGHT, moving, verts=40)
knob = cyl(0.27, rot(0.6, 0, L + 0.5), rot(0.9, 0, L + 0.5), BRASS, moving, 0.03)
for i in range(36):
    a = i * math.tau / 36
    dy, dz = math.cos(a) * 0.268, math.sin(a) * 0.268
    cyl(0.016, rot(0.64, dy, L + 0.5 + dz), rot(0.86, dy, L + 0.5 + dz), BRASS, moving, verts=8)
cyl(0.1, rot(0.88, 0, L + 0.5), rot(0.93, 0, L + 0.5), BRASS, moving, 0.02, 40)
# the bar, with its slot
bar = cyl(0.36, (0, 0.02, L + 0.9), (0, 0.02, 20), BAR, moving)
cyl(0.43, (0, 0.02, L + 0.88), (0, 0.02, L + 1.06), BRIGHT, moving, 0.03)
slot = box((0.15, 0.4, 0.95), (0.13, -0.3, L + 1.95), DARK, moving, 0.05)
cut(bar, slot)
# thread guide under the clamp, and the thread: down from the tension arm, through the guide, into the eye
wire([(0.0, -0.3, L + 0.05), (0.02, -0.42, L - 0.02), (0.1, -0.46, L - 0.12), (0.16, -0.38, L - 0.16), (0.12, -0.3, L - 0.08)], 0.022, BRIGHT, moving)
wire([(4.0, 0.0, 20), (2.3, -0.2, 13), (1.5, -0.34, 9), (0.82, -0.52, L + 1.2), (0.5, -0.56, L + 0.2), (0.2, -0.3, 1.5), (0.0, -0.07, 0.58)], 0.017, SILK, moving)
wire([(0.0, 0.02, 0.58), (-0.1, -0.02, 1.1), (-0.17, -0.1, 1.9), (-0.2, -0.16, L)], 0.015, SILK, moving)

# ---------- the presser bar behind, its collar, and the arm with the big screw
cyl(0.3, (-1.35, 0.75, 4.0), (-1.35, 0.75, 20), BAR, still)
box((0.95, 0.85, 1.25), (-1.35, 0.72, 3.95), CAST, still, 0.08, math.radians(-10))
cyl(0.15, (-1.75, 0.3, 4.9), (-1.05, 0.05, 4.9), BRIGHT, still, 0.03)
cyl(0.24, (-1.72, 0.5, 5.9), (-2.2, 0.28, 5.9), BRIGHT, still, 0.04)
arm = plate(
    [(-0.62, 20), (-0.62, 4.6), (-0.5, 3.9), (-0.1, 3.0), (0.12, 2.72), (0.95, 2.72), (1.12, 2.88), (1.12, 3.2), (0.98, 3.32), (0.66, 3.3), (0.52, 3.5), (0.5, 4.2), (0.5, 20)],
    0.42, (-2.35, 0.1, 0), CAST, still, math.radians(24), 0.07,
)
t2 = math.radians(24)
on = lambda x, y, z: (-2.35 + x * math.cos(t2) - y * math.sin(t2), 0.1 + x * math.sin(t2) + y * math.cos(t2), z)
well = cyl(0.4, on(-0.06, -0.5, 4.95), on(-0.06, -0.07, 4.95), DARK, still)
cut(arm, well)
cyl(0.345, on(-0.06, -0.06, 4.95), on(-0.06, -0.17, 4.95), BRASS, still, 0.04)
s = box((0.62, 0.1, 0.085), on(-0.06, -0.165, 4.95), DARK, still, 0.01, t2)
s.rotation_euler = (0, math.radians(32), t2)
cyl(0.41, on(-0.06, -0.205, 4.95), on(-0.06, -0.23, 4.95), BRIGHT, still, 0.01)
cut(still[-1], cyl(0.365, on(-0.06, -0.1, 4.95), on(-0.06, -0.4, 4.95), DARK, still))

# ---------- light: a window at the upper left, a thin one behind, the cream cloth below
def area(at, size, power, color, to=(0, 0, 4)):
    d = bpy.data.lights.new("a", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", *size, power, color
    o = bpy.data.objects.new("a", d)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)


area((-9, -6, 13), (5, 8), 1500, (1, 0.93, 0.82))
area((8, -3, 8), (1.2, 9), 260, (1, 0.9, 0.78))
area((3, 9, 9), (7, 3), 420, (1, 0.94, 0.86))
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.30, 0.255, 0.205, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.55

bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
cloth = bpy.context.object
m = bpy.data.materials.new("cloth")
m.use_nodes = True
m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.82, 0.74, 0.6, 1)
m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1
cloth.data.materials.append(m)

# ---------- camera: TILT away from looking straight down, the needle's point low in the picture
cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
sc.collection.objects.link(co)
sc.camera = co
far = 19
el = math.radians(90 - TILT)
co.location = (0, -far * math.cos(el), far * math.sin(el))
co.rotation_euler = (math.radians(TILT), 0, 0)
cam.lens, cam.sensor_width, cam.sensor_fit = 70, 36, "HORIZONTAL"
cam.dof.use_dof = True
cam.dof.focus_distance = far - 0.8
cam.dof.aperture_fstop = 0.16


def frame(size):
    """The needle's point stays 0.14 of the width above the bottom, whatever the size of the picture."""
    wide, height = size
    sc.render.resolution_x, sc.render.resolution_y = int(1000 * wide * SCALE), int(height * SCALE)
    cam.sensor_width = 36 * wide
    cam.shift_x, cam.shift_y = -0.06 / wide, (height / 2000 - 0.14) / wide
    bpy.context.view_layer.update()


frame(TALL)
p = world_to_camera_view(sc, co, Vector((0, 0, 0)))
q = world_to_camera_view(sc, co, Vector((0, 0, 1)))
print("POINT", round(p.x, 4), round(1 - p.y, 4), "one unit up", round(q.y - p.y, 4))

for name in ONLY:
    frame(SHORT if name == "shade" else TALL)
    for o in moving:
        o.visible_camera = name == "needle"
    for o in still:
        o.visible_camera = name == "arm"
    cloth.visible_camera = name == "shade"
    cloth.is_shadow_catcher = name == "shade"
    sc.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)

# ---------- the pictures of the page; the shadow fades out before the edges of its picture
if len(ONLY) == 3:
    import subprocess
    subprocess.run(["python3", __file__.replace("machine.py", "machine_webp.py"), OUT], check=True)
