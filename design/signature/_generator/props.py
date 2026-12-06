"""Signature collection props rendered in Blender (free): wax seal, satin ribbon, cotton paper.

Run: python3 props.py <out_dir> [seal_hex] [ribbon_hex] [paper_hex]
Outputs transparent PNGs (with a soft shadow) that the guest page layers in CSS.
"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector

out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/sig"
SEAL = sys.argv[2] if len(sys.argv) > 2 else "#C9A56A"
RIBBON = sys.argv[3] if len(sys.argv) > 3 else "#EFE3D3"
PAPER = sys.argv[4] if len(sys.argv) > 4 else "#F7F1E6"
os.makedirs(out, exist_ok=True)


def srgb(h, a=1.0):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def reset(w, h, samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (1, 0.98, 0.95, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    return sc


def cam_top(ortho):
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = ortho
    o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o)
    o.location = (0, 0, 10); bpy.context.scene.camera = o
    return o


def area(loc, size, energy, rot=None):
    l = bpy.data.lights.new("l", "AREA"); l.size = size; l.energy = energy; l.color = (1, 0.97, 0.92)
    o = bpy.data.objects.new("l", l); bpy.context.collection.objects.link(o); o.location = loc
    d = Vector((0, 0, 0)) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o


def catcher(size=20):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0))
    p = bpy.context.object; p.is_shadow_catcher = True
    return p


def principled(name, color, rough, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color); b.inputs["Roughness"].default_value = rough
    for k, v in kw.items():
        b.inputs[k].default_value = v
    return m, b


def noise_bump(m, b, scale, strength, detail=8):
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail
    bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = strength
    nt.links.new(n.outputs["Fac"], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])


# ---------- 1. Wax seal ----------
def seal():
    sc = reset(1024, 1024, 128)
    cam_top(2.9)
    catcher()
    bm = bmesh.new()
    # irregular poured edge: radius modulated by low-frequency waves
    import random
    random.seed(7)
    N = 256
    waves = [(random.uniform(0.012, 0.035), random.randint(3, 9), random.uniform(0, 6.28)) for _ in range(5)]
    def r_at(a):
        return 1.0 + sum(amp * math.sin(k * a + ph) for amp, k, ph in waves)
    rings = [  # (radius factor, height)
        (0.0, 0.16), (0.56, 0.16), (0.60, 0.205), (0.66, 0.215), (0.70, 0.20), (0.74, 0.17),
        (0.86, 0.165), (0.94, 0.14), (0.985, 0.09), (1.0, 0.03), (1.02, 0.0),
    ]
    verts = []
    for rf, hz in rings:
        row = []
        for i in range(N):
            a = 2 * math.pi * i / N
            rr = rf * (r_at(a) if rf > 0.8 else 1.0)
            row.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), hz)))
        verts.append(row)
    for j in range(len(rings) - 1):
        for i in range(N):
            a, b_ = verts[j][i], verts[j][(i + 1) % N]
            c, d = verts[j + 1][(i + 1) % N], verts[j + 1][i]
            if j == 0:
                bm.faces.new((a, c, d)) if False else None
            try:
                bm.faces.new((a, b_, c, d))
            except ValueError:
                pass
    me = bpy.data.meshes.new("seal"); bm.to_mesh(me)
    o = bpy.data.objects.new("seal", me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.remove_doubles(threshold=0.001); bpy.ops.object.mode_set(mode="OBJECT")
    sub = o.modifiers.new("s", "SUBSURF"); sub.levels = 2; sub.render_levels = 2
    bpy.ops.object.shade_smooth()
    m, b = principled("wax", SEAL, 0.26, **{"Metallic": 0.55, "Coat Weight": 0.5, "Coat Roughness": 0.12})
    noise_bump(m, b, 7, 0.18, 5)
    o.data.materials.append(m)
    # beaded ring like a real seal stamp
    for i in range(44):
        a = 2 * math.pi * i / 44
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(0.80 * math.cos(a), 0.80 * math.sin(a), 0.165), segments=16, ring_count=8)
        s_ = bpy.context.object; s_.scale.z = 0.6; s_.data.materials.append(m); bpy.ops.object.shade_smooth()
    # studio reflections: gradient world
    wn = bpy.context.scene.world.node_tree
    g = wn.nodes.new("ShaderNodeTexGradient"); g.gradient_type = "SPHERICAL"
    tc = wn.nodes.new("ShaderNodeTexCoord"); wn.links.new(tc.outputs["Generated"], g.inputs["Vector"])
    ramp = wn.nodes.new("ShaderNodeValToRGB"); wn.links.new(g.outputs["Fac"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].color = (0.25, 0.22, 0.2, 1); ramp.color_ramp.elements[1].color = (1.6, 1.5, 1.35, 1)
    wn.links.new(ramp.outputs["Color"], wn.nodes["Background"].inputs[0])
    wn.nodes["Background"].inputs[1].default_value = 0.6
    area((-2.5, 2.5, 2.6), 2.2, 650)
    area((3, -2, 4), 4, 160)
    area((0, 0, 7), 5, 250)
    sc.render.filepath = os.path.join(out, "seal.png")
    bpy.ops.render.render(write_still=True)


# ---------- 2. Satin ribbon (horizontal band) ----------
def ribbon():
    sc = reset(2400, 400, 96)
    cam_top(6.0)
    catcher(30)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=600, y_subdivisions=60, size=1, location=(0, 0, 0.04))
    o = bpy.context.object; o.scale = (7.0, 0.62, 1)
    bpy.ops.object.transform_apply(scale=True)
    import random
    random.seed(3)
    folds = [(random.uniform(0.03, 0.06), random.uniform(2.5, 7.0), random.uniform(0, 6.28)) for _ in range(6)]
    for v in o.data.vertices:
        x, y = v.co.x, v.co.y
        z = sum(a * math.sin(f * x + p + 3.5 * y) for a, f, p in folds)
        z += 0.01 * (1 - (y / 0.31) ** 2)  # rounded across the width
        v.co.z += z
    bpy.ops.object.shade_smooth()
    m, b = principled("satin", RIBBON, 0.12, **{"Anisotropic": 0.85, "Sheen Weight": 0.6, "Specular IOR Level": 0.6})
    b.inputs["Sheen Tint"].default_value = (1, 1, 1, 1)
    nt = m.node_tree
    # fine weave
    w = nt.nodes.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 900; w.bands_direction = "Y"
    bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.04
    nt.links.new(w.outputs["Fac"], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    t = nt.nodes.new("ShaderNodeTangent"); t.direction_type = "UV_MAP" if o.data.uv_layers else "RADIAL"
    o.data.materials.append(m)
    area((-5, 1.5, 1.6), 3, 900)
    area((4, -1, 2.0), 3, 380)
    area((0, 0, 6), 6, 220)
    sc.render.filepath = os.path.join(out, "ribbon.png")
    bpy.ops.render.render(write_still=True)


# ---------- 3. Cotton paper (opaque) ----------
def paper():
    sc = reset(1200, 2600, 48)
    sc.render.film_transparent = False
    cam_top(2.6 * 1.0); bpy.context.scene.camera.data.ortho_scale = 2.6
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0))
    o = bpy.context.object
    m, b = principled("paper", PAPER, 0.9)
    nt = m.node_tree
    n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 420; n1.inputs["Detail"].default_value = 6
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 40; n2.inputs["Detail"].default_value = 3
    mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "ADD"
    nt.links.new(n1.outputs["Fac"], mx.inputs[0]); nt.links.new(n2.outputs["Fac"], mx.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.08
    nt.links.new(mx.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    o.data.materials.append(m)
    area((-6, 2, 1.2), 6, 2600)  # grazing light shows the grain
    area((0, 0, 6), 6, 650)
    sc.render.filepath = os.path.join(out, "paper.png")
    bpy.ops.render.render(write_still=True)


which = os.environ.get("ONLY", "seal,ribbon,paper").split(",")
for name in which:
    globals()[name]()
