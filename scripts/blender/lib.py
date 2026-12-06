"""Shared helpers for Babna's Blender scenes (free: Blender as a Python module, `pip install bpy`).

Colours come from the template catalogue (src/lib/templates/catalogue.ts), so every render follows
the palette the host picked. All scenes stay light (ivory, pastel, sky): see docs/decisions.md.
"""
import json
import math
import os
import random

import bpy  # noqa: I001 (bpy must load before bmesh)
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def palette(code, index):
    src = open(os.path.join(ROOT, "src/lib/templates/catalogue.ts"), encoding="utf-8").read()
    data = json.loads(src[src.index("= [") + 2: src.index("\n];") + 2])
    t = next(t for t in data if t["code"] == code)
    return t["palettes"][index]


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def mix_hex(a, b, k):
    """Mixes two hex colours in sRGB (k = 0 gives a, 1 gives b)."""
    a, b = a.lstrip("#"), b.lstrip("#")
    ca = [int(a[i:i + 2], 16) for i in (0, 2, 4)]
    cb = [int(b[i:i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(x + (y - x) * k):02X}" for x, y in zip(ca, cb))


def reset(exposure=-1.3):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = exposure
    return sc


def mat(name, color, rough=0.5, metal=0.0, bump=0.0, scale=60, coat=0.0, transmission=0.0, emission=None):
    if isinstance(color, str):
        color = srgb(color)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    if transmission:
        b.inputs["Transmission Weight"].default_value = transmission
        b.inputs["IOR"].default_value = 1.45
    if emission:
        b.inputs["Emission Color"].default_value = srgb(emission[0])
        b.inputs["Emission Strength"].default_value = emission[1]
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 8
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def emissive(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = srgb(color)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def sheer(name, color, alpha=0.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
    tr.inputs["Color"].default_value = srgb(color)
    tp = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.inputs["Fac"].default_value = alpha
    nt.links.new(tp.outputs[0], mx.inputs[1])
    nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs[0])
    return m


def put(o, material, smooth=False):
    o.data.materials.append(material)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def box(loc, size, material, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 3
        md.limit_method = "ANGLE"
    return put(o, material)


def cyl(loc, r, depth, material, verts=48, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    if bevel:
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 3
    return put(o, material, smooth=True)


def sphere(loc, r, material, scale=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object
    o.scale = scale
    return put(o, material, smooth=True)


def arch_points(w, spring, n=64):
    """Arch-topped opening outline in the XZ plane, from the bottom left, over the top, to the bottom right."""
    r = w / 2
    pts = [(-r, 0.0), (-r, spring)]
    for i in range(1, n):
        a = math.pi - math.pi * i / n
        pts.append((r * math.cos(a), spring + r * math.sin(a)))
    pts += [(r, spring), (r, 0.0)]
    return pts


def rect_points(w, h, n=8):
    r = w / 2
    pts = [(-r, 0.0), (-r, h)]
    for i in range(1, n):
        pts.append((-r + w * i / n, h))
    pts += [(r, h), (r, 0.0)]
    return pts


def wall_with_opening(name, total_w, total_h, inner, t, y0, material):
    """A wall slab with a hole (inner outline, open at the bottom), built directly without booleans."""
    bm = bmesh.new()
    cx = 0.0
    cz = max(z for _, z in inner) * 0.55

    def outer_of(x, z):
        dx, dz = x - cx, z - cz
        if z <= 1e-6:
            return (math.copysign(total_w / 2, x), 0.0)
        kx = (total_w / 2) / abs(dx) if abs(dx) > 1e-6 else 1e9
        kz = (total_h - cz) / dz if dz > 1e-6 else ((cz) / -dz if dz < -1e-6 else 1e9)
        k = min(kx, kz)
        return (cx + dx * k, max(0.0, cz + dz * k))

    outer = [outer_of(x, z) for x, z in inner]
    outer[0] = (-total_w / 2, 0.0)
    outer[-1] = (total_w / 2, 0.0)

    def layer(y):
        return [bm.verts.new((x, y, z)) for x, z in inner], [bm.verts.new((x, y, z)) for x, z in outer]

    fi, fo = layer(y0)
    bi, bo = layer(y0 + t)
    soffit = []
    for i in range(len(inner) - 1):
        bm.faces.new((fi[i], fi[i + 1], fo[i + 1], fo[i]))
        bm.faces.new((bo[i], bo[i + 1], bi[i + 1], bi[i]))
        soffit.append(bm.faces.new((bi[i], bi[i + 1], fi[i + 1], fi[i])))
    # corners of the slab (top left / top right) so it stays a clean rectangle
    for side in (-1, 1):
        idx = min(range(len(outer)), key=lambda i: (outer[i][0] - side * total_w / 2) ** 2 + (outer[i][1] - total_h) ** 2)
        x, z = outer[idx]
        if abs(z - total_h) > 1e-3 or abs(abs(x) - total_w / 2) > 1e-3:
            pass
    bm.normal_update()
    for f in bm.faces:
        c = f.calc_center_median()
        if f in soffit:
            target = Vector((0, c.y, min(c.z, cz))) - c
        else:
            target = Vector((0, -1 if c.y < y0 + t / 2 else 1, 0))
        if f.normal.dot(target) < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return put(o, material)


def sky_world(top, horizon, glow="#FFC793", sun_dir=(-0.06, 1.0, 0.06), strength=2.4, sun_disk=30.0, warm=0.9, low=None):
    """Soft gradient sky with a warm glow and a small sun disk, always light."""
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputWorld")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    grad = nt.nodes.new("ShaderNodeValToRGB")
    cr = grad.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = srgb(low or horizon)
    cr.elements[1].position = 0.5
    cr.elements[1].color = srgb(top)
    e = cr.elements.new(0.1)
    e.color = srgb(horizon)
    nt.links.new(sep.outputs["Z"], grad.inputs["Fac"])
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = Vector(sun_dir).normalized()
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    nt.links.new(nrm.outputs[0], dot.inputs[0])
    mx = nt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    mx.inputs[1].default_value = 0
    nt.links.new(dot.outputs["Value"], mx.inputs[0])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 14
    nt.links.new(mx.outputs[0], pw.inputs[0])
    pw2 = nt.nodes.new("ShaderNodeMath")
    pw2.operation = "POWER"
    pw2.inputs[1].default_value = 3200
    nt.links.new(mx.outputs[0], pw2.inputs[0])
    g = nt.nodes.new("ShaderNodeMath")
    g.operation = "MULTIPLY_ADD"
    g.inputs[1].default_value = warm
    nt.links.new(pw.outputs[0], g.inputs[0])
    disk = nt.nodes.new("ShaderNodeMath")
    disk.operation = "MULTIPLY"
    disk.inputs[1].default_value = sun_disk
    nt.links.new(pw2.outputs[0], disk.inputs[0])
    nt.links.new(disk.outputs[0], g.inputs[2])
    add = nt.nodes.new("ShaderNodeMix")
    add.data_type = "RGBA"
    add.blend_type = "ADD"
    add.clamp_factor = False
    nt.links.new(g.outputs[0], add.inputs[0])
    nt.links.new(grad.outputs["Color"], add.inputs[6])
    add.inputs[7].default_value = srgb(glow)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    nt.links.new(add.outputs[2], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out_n.inputs["Surface"])
    return bg


def flat_world(color, strength=1.0):
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = srgb(color)
    bg.inputs["Strength"].default_value = strength
    return bg


def sun(rot_deg, energy, color="#FFD9A8", angle=3.0):
    bpy.ops.object.light_add(type="SUN", rotation=tuple(math.radians(a) for a in rot_deg))
    s = bpy.context.object
    s.data.energy = energy
    s.data.angle = math.radians(angle)
    s.data.color = srgb(color)[:3]
    return s


def area(loc, rot_deg, energy, size, color="#FFFFFF"):
    bpy.ops.object.light_add(type="AREA", location=loc)
    a = bpy.context.object
    a.rotation_euler = tuple(math.radians(x) for x in rot_deg)
    a.data.energy = energy
    a.data.size = size
    a.data.color = srgb(color)[:3]
    return a


def point(loc, energy, color, radius=0.05):
    bpy.ops.object.light_add(type="POINT", location=loc)
    p = bpy.context.object
    p.data.energy = energy
    p.data.color = srgb(color)[:3]
    p.data.shadow_soft_size = radius
    return p


def camera(loc, rot_deg, lens=26, focus=None, fstop=5.6):
    bpy.ops.object.camera_add(location=loc, rotation=tuple(math.radians(a) for a in rot_deg))
    cam = bpy.context.object
    cam.data.lens = lens
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 36
    cam.data.clip_end = 10000
    if focus:
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = focus
        cam.data.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam
    return cam


def render(out, w, h, samples):
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = False
    sc.render.filepath = out
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)
    print("done", out)


def scatter(n, seed, fn):
    rnd = random.Random(seed)
    return [fn(rnd, i) for i in range(n)]


def foliage(center, radius, height, count, material, seed, leaf=0.075, squash=(1, 0.35, 0.45), spread_y=0.6, lowpoly=False):
    """A rounded crown of small leaves (olive, boxwood, flowers) around a point, built as one mesh (fast)."""
    from mathutils import Euler, Matrix
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(count):
        a = rnd.uniform(0, 2 * math.pi)
        r = radius * math.sqrt(rnd.random())
        z = center[2] + rnd.uniform(-height / 2, height / 2) * (1 - 0.5 * (r / radius) ** 2)
        loc = Vector((center[0] + r * math.cos(a), center[1] + r * math.sin(a) * spread_y, z))
        size = rnd.uniform(leaf * 0.7, leaf * 1.15)
        rot = Euler((rnd.random() * 3, rnd.random() * 3, rnd.random() * 3)).to_matrix().to_4x4()
        sc_ = Matrix.Diagonal((size * squash[0], size * squash[1], size * squash[2], 1))
        m = Matrix.Translation(loc) @ rot @ sc_
        if lowpoly:  # one flat leaf card (4 vertices, drawn double-sided): light enough for the 3D entrance files
            vs = [bm.verts.new(m @ Vector(p)) for p in ((0.55, 0, 0), (0, 0, 1.6), (-0.55, 0, 0), (0, 0, -1.6))]
            bm.faces.new(vs)
        else:
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
    me = bpy.data.meshes.new("foliage")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("foliage", me)
    bpy.context.collection.objects.link(o)
    return [put(o, material)]


def join(objs, name):
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]
