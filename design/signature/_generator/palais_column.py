"""Palais (SG13): an ivory Corinthian column, rendered face-on with a transparent background, for the page edges.

Run: python3 palais_column.py <out.png> [scale]   (env SAMPLES, default 64)
Fluted shaft with entasis, Attic base on a plinth, a capital of two rows of acanthus leaves, corner volutes and
a concave abacus. Warm ivory marble, soft light from the upper left, like the stone of the Palais hall.
"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/column.png"
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = int(os.environ.get("SAMPLES", 64))
sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
W, H = 0.74, 3.3
sc.render.resolution_x, sc.render.resolution_y = int(380 * SCALE), int(380 * SCALE * H / W)
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F4F1EA")
world.node_tree.nodes["Background"].inputs[1].default_value = 0.35


def link(o):
    bpy.context.collection.objects.link(o)
    return o


m = bpy.data.materials.new("marble")
m.use_nodes = True
nt = m.node_tree
b = nt.nodes["Principled BSDF"]
b.inputs["Roughness"].default_value = 0.32
b.inputs["Subsurface Weight"].default_value = 0.15
b.inputs["Subsurface Radius"].default_value = (0.05, 0.04, 0.03)
noise = nt.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 3.0
noise.inputs["Detail"].default_value = 8
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = srgb("#DCCFB8")
ramp.color_ramp.elements[1].color = srgb("#F1EADC")
nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])


def lathe(name, prof, seg=96, flutes=0, fz=(0, 0)):
    """prof = [(z, r)]; flutes carve concave channels between fz[0] and fz[1]."""
    bm = bmesh.new()
    rings = []
    for z, r in prof:
        ring = []
        for i in range(seg):
            t = 2 * math.pi * i / seg
            rr = r
            if flutes and fz[0] <= z <= fz[1]:
                rr = r * (1 - 0.055 * max(0.0, math.cos(flutes * t)) ** 0.6)
            ring.append(bm.verts.new((rr * math.cos(t), rr * math.sin(t), z)))
        rings.append(ring)
    for a, c in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((a[i], a[(i + 1) % seg], c[(i + 1) % seg], c[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(m)
    return o


def box(loc, size, bevel=0.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    md = o.modifiers.new("b", "BEVEL")
    md.width = bevel
    md.segments = 3
    o.data.materials.append(m)
    return o


# plinth and Attic base (torus, scotia, torus)
box((0, 0, 0.06), (0.5, 0.5, 0.12))
base = [(0.12, 0.2), (0.125, 0.225), (0.15, 0.235), (0.18, 0.225), (0.19, 0.2), (0.205, 0.195), (0.23, 0.185),
        (0.25, 0.19), (0.265, 0.2), (0.285, 0.198), (0.3, 0.185), (0.31, 0.172), (0.32, 0.168)]
lathe("base", base, seg=96)
# fluted shaft with a gentle entasis, a fillet at each end
shaft = []
z0, z1 = 0.32, 2.62
for k in range(61):
    z = z0 + (z1 - z0) * k / 60
    t = (z - z0) / (z1 - z0)
    shaft.append((z, 0.16 * (1 - 0.13 * t ** 1.6) + 0.006 * math.sin(math.pi * min(1, t * 2))))
shaft = [(0.32, 0.172), (0.34, 0.165)] + shaft[1:-1] + [(2.6, 0.142), (2.62, 0.15), (2.64, 0.15)]
lathe("shaft", shaft, seg=192, flutes=24, fz=(0.36, 2.58))
# capital bell
bell = [(2.64, 0.142), (2.72, 0.15), (2.84, 0.17), (2.94, 0.2), (3.0, 0.215)]
lathe("bell", bell, seg=96)


def leaf(angle, z_base, height, width, lean):
    """An acanthus leaf: a ribbed, lobed blade that rises against the bell and folds its tip outward and down."""
    bm = bmesh.new()
    rows, cols = 22, 10
    grid = []
    for i in range(rows + 1):
        u = i / rows
        row = []
        for j in range(cols + 1):
            v = j / cols * 2 - 1
            env = math.sin(math.pi * min(1.0, 0.08 + u * 0.98)) ** 0.7 * (1 - 0.25 * u)
            lob = 1 + 0.22 * max(0.0, math.sin(u * math.pi * 7)) * abs(v) ** 2
            x = v * width * env * lob
            rib = 0.012 * (1 - abs(v)) ** 2
            fold = max(0.0, u - 0.7) / 0.3
            r = 0.172 + 0.03 * u ** 2 + rib - 0.01 * abs(v) + lean * fold ** 1.6
            z = z_base + height * u - height * 0.22 * fold ** 2
            row.append(bm.verts.new((x, -r, z)))
        grid.append(row)
    for i in range(rows):
        for j in range(cols):
            bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    me = bpy.data.meshes.new("leaf")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new("leaf", me))
    sol = o.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.01
    o.modifiers.new("s", "SUBSURF").levels = 1
    o.data.materials.append(m)
    o.rotation_euler = (0, 0, angle)
    return o


for k in range(8):  # lower row
    leaf(2 * math.pi * k / 8, 2.63, 0.17, 0.08, 0.045)
for k in range(8):  # upper row, between
    leaf(2 * math.pi * (k + 0.5) / 8, 2.68, 0.25, 0.075, 0.05)


def volute(angle):
    pts = []
    for i in range(40):
        t = i / 39
        a = 4.2 * math.pi * t
        r = 0.06 * (1 - 0.8 * t)
        pts.append((0.0 + r * math.cos(a), -0.3 - 0.01 * t, 2.93 + r * math.sin(a)))
    cu = bpy.data.curves.new("vol", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.011
    cu.bevel_resolution = 4
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    o = link(bpy.data.objects.new("vol", cu))
    o.data.materials.append(m)
    o.location = (0, 0, 0)
    o.rotation_euler = (0, 0, angle)


for k in range(4):
    volute(math.pi / 4 + k * math.pi / 2)
# concave abacus
bm = bmesh.new()
n = 64
for zz in (3.0, 3.07):
    pass
verts_b, verts_t = [], []
for i in range(n):
    t = 2 * math.pi * i / n
    # square with concave sides: superellipse pulled in at the middle of each side
    c, s_ = math.cos(t), math.sin(t)
    r = 0.255 / max(abs(c), abs(s_)) * (1 - 0.09 * (1 - abs(math.sin(2 * t))))
    verts_b.append(bm.verts.new((r * c, r * s_, 3.0)))
    verts_t.append(bm.verts.new((r * c, r * s_, 3.08)))
for i in range(n):
    bm.faces.new((verts_b[i], verts_b[(i + 1) % n], verts_t[(i + 1) % n], verts_t[i]))
bm.faces.new(list(reversed(verts_b)))
bm.faces.new(verts_t)
me = bpy.data.meshes.new("abacus")
bm.to_mesh(me)
bm.free()
ab = link(bpy.data.objects.new("abacus", me))
ab.data.materials.append(m)
ab.modifiers.new("b", "BEVEL").width = 0.008
# a rosette at the middle of the abacus
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(0, -0.24, 3.04))
bpy.context.object.data.materials.append(m)


def area(loc, size, energy, color="#FFF6EA"):
    l = bpy.data.lights.new("a", "AREA")
    l.size = size
    l.energy = energy
    l.color = srgb(color)[:3]
    o = link(bpy.data.objects.new("a", l))
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


area((-4.5, -2.2, 3.4), 2.5, 1100)
area((3.0, -3.0, 1.5), 4.0, 110, "#EEF2F6")

cd = bpy.data.cameras.new("cam")
cd.type = "ORTHO"
cd.ortho_scale = H
cam = link(bpy.data.objects.new("cam", cd))
cam.location = (0, -8, H / 2 - 0.08)
cam.rotation_euler = (math.radians(90), 0, 0)
sc.camera = cam
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
