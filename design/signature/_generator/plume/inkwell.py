"""Crystal and brass inkwell seen from above (A la plume, SG44). Three pictures, put together by assets.py: the well on
real paper (so that the crystal shows it), its outline, and its shadow alone.
Usage: python inkwell.py out_folder [size] [samples]   (pip install bpy)"""
import math
import sys

import bpy

out = sys.argv[1]
size = int(sys.argv[2]) if len(sys.argv) > 2 else 700
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    for k, v in kw.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m


def lathe(name, profile, m, n=128):
    """Turns a profile [(radius, height)] around the vertical axis."""
    verts, faces = [], []
    for r, z in profile:
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(n):
            k = (i + 1) % n
            faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    return o


glass = mat("glass", Base_Color=(0.93, 0.97, 0.96, 1), Roughness=0.02, IOR=1.5, Transmission_Weight=1.0)
brass = mat("brass", Base_Color=(0.83, 0.58, 0.24, 1), Roughness=0.2, Metallic=1.0)
dark = mat("dark brass", Base_Color=(0.42, 0.26, 0.09, 1), Roughness=0.35, Metallic=1.0)
ink = mat("ink", Base_Color=(0.006, 0.005, 0.012, 1), Roughness=0.05, IOR=1.33)

# --- the body: a square block of crystal with cut corners, wide bevels like a cut stone
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=1.5, depth=1.0, location=(0, 0, 0.5), rotation=(0, 0, math.pi / 8))
body = bpy.context.object
body.data.materials.append(glass)
bv = body.modifiers.new("b", "BEVEL")
bv.width, bv.segments, bv.limit_method = 0.3, 1, "NONE"
# star cut under the block: it sparkles through the glass
for i in range(16):
    a = 2 * math.pi * i / 16
    bpy.ops.mesh.primitive_cube_add(size=1, location=(1.02 * math.cos(a), 1.02 * math.sin(a), 0.02), rotation=(math.pi / 4, 0, a))
    cut = bpy.context.object
    cut.scale = (0.75, 0.075, 0.075)
    cut.hide_render = True
    md = body.modifiers.new(f"c{i}", "BOOLEAN")
    md.operation, md.object, md.solver = "DIFFERENCE", cut, "EXACT"

# --- the ink in its round cup, the brass collar with a beaded edge
lathe("cup", [(0.0, 0.3), (0.5, 0.3), (0.62, 0.42), (0.66, 0.7), (0.76, 0.9), (0.78, 1.02)], ink)
lathe("ink", [(0.0, 0.9), (0.6, 0.9), (0.7, 0.93)], ink)
lathe(
    "collar",
    [(0.7, 0.86), (0.7, 1.2), (0.73, 1.26), (0.79, 1.28), (0.85, 1.25), (0.88, 1.18), (0.9, 1.1), (1.0, 1.07), (1.06, 1.02), (1.06, 0.98)],
    brass,
)
for i in range(60):
    a = 2 * math.pi * i / 60
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.043, location=(0.965 * math.cos(a), 0.965 * math.sin(a), 1.09))
    bpy.context.object.data.materials.append(brass)
    bpy.ops.object.shade_smooth()
lathe("groove", [(0.905, 1.095), (0.925, 1.085)], dark)

# --- ground that only keeps the shadow
bpy.ops.mesh.primitive_plane_add(size=40)
g = bpy.context.object
g.data.materials.append(mat("paper", Base_Color=(0.9, 0.86, 0.78, 1), Roughness=0.9))

# --- a window at the upper left, a pale room for the reflections
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
nt = w.node_tree
bg = nt.nodes["Background"]
ramp = nt.nodes.new("ShaderNodeValToRGB")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
tc = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tc.outputs["Generated"], sep.inputs[0])
nt.links.new(sep.outputs["Z"], ramp.inputs[0])
nt.links.new(ramp.outputs[0], bg.inputs[0])
ramp.color_ramp.elements[0].color = (0.62, 0.54, 0.43, 1)
ramp.color_ramp.elements[1].color = (0.3, 0.27, 0.24, 1)
e = ramp.color_ramp.elements.new(0.86)
e.color = (1, 0.96, 0.9, 1)
e = ramp.color_ramp.elements.new(0.45)
e.color = (0.2, 0.15, 0.1, 1)
bg.inputs[1].default_value = 0.75


def area(loc, size, power, colour):
    li = bpy.data.lights.new("a", "AREA")
    li.shape, li.size, li.size_y, li.energy, li.color = "RECTANGLE", size[0], size[1], power, colour
    o = bpy.data.objects.new("a", li)
    sc.collection.objects.link(o)
    o.location = loc
    from mathutils import Vector

    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


area((-4.5, 5, 6.5), (2.4, 3.2), 620, (1, 0.96, 0.88))
area((5, -3, 5), (1, 4), 90, (0.9, 0.95, 1))

cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
sc.collection.objects.link(co)
t = math.radians(16)
co.location = (0, -14 * math.sin(t), 14 * math.cos(t) + 0.4)
co.rotation_euler = (t, 0, 0)
cam.type, cam.ortho_scale = "ORTHO", 5.4
sc.camera = co

r = sc.render
r.engine = "CYCLES"
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.cycles.transmission_bounces = 12
r.resolution_x = r.resolution_y = size
sc.view_settings.view_transform = "Standard"
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"


def shoot(name):
    r.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)


# light reaches the paper through the crystal
body.visible_shadow = False
shoot("well-paper")
body.visible_shadow = True
r.film_transparent = True
g.is_shadow_catcher = True
shoot("well-shadow")
g.hide_render = True
sc.cycles.samples = 8
shoot("well-mask")
