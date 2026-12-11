"""Diamond sprays for the Sendouk page (SG19), Dec 10 2026. Mohamed: "replace the flowers by diamonds and other rare
diamonds". Instead of watercolour roses at the edges, jewelled sprays: a curved gold stem set with a large diamond and
rubies, emeralds, sapphires, pink and yellow diamonds, each in a gold collet; and a loose scatter of stones. Rendered
in Blender (free, pip bpy) on a transparent background, then saved as flora cut-outs.

Run: python3 gem_flora.py <out_dir>   ->  gems-spray.png, gems-scatter.png (then cwebp/PIL to public/signature/flora)
"""

import math
import os
import random
import sys

import bpy

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else sys.argv[1]
random.seed(7)


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def principled(name, color, rough, metallic=0.0, trans=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["IOR"].default_value = ior
    return m




def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.cycles.transmission_bounces = 10
    sc.cycles.max_bounces = 12
    sc.render.film_transparent = True
    sc.render.resolution_x = 900
    sc.render.resolution_y = 900
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    # a studio world with hard bright strips over a dark ground, for sharp facet reflections
    tc = w.node_tree.nodes.new("ShaderNodeTexCoord")
    wave = w.node_tree.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 2.2
    w.node_tree.links.new(tc.outputs["Generated"], wave.inputs["Vector"])
    ramp = w.node_tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#0B0806")
    ramp.color_ramp.elements[0].position = 0.55
    ramp.color_ramp.elements[1].color = srgb("#FFF6E6")
    ramp.color_ramp.elements[1].position = 0.7
    w.node_tree.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    w.node_tree.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.6
    for loc, e in (((-2, -3, 4), 900), ((3, -2, 3), 500), ((0, 2, 5), 400)):
        l = bpy.data.lights.new("l", "POINT")
        l.energy = e
        l.shadow_soft_size = 0.05
        o = bpy.data.objects.new("l", l)
        sc.collection.objects.link(o)
        o.location = loc
    cd = bpy.data.cameras.new("c")
    cd.type = "ORTHO"
    cd.ortho_scale = 2.2
    cam = bpy.data.objects.new("c", cd)
    sc.collection.objects.link(cam)
    cam.location = (0, -3.2, 5.1)
    cam.rotation_euler = (math.radians(32), 0, 0)
    sc.camera = cam
    materials()
    return sc


def materials():
    """Made after each factory reset (the reset removes them)."""
    global GOLD, DIAMOND, RUBY, EMERALD, SAPPHIRE, PINK, CANARY, RARE
    GOLD = principled("gold", "#E8C277", 0.15, metallic=1.0)
    # On a transparent film, glass stones turn see-through and dull: the stones are opaque mirrors here, so each facet
    # catches either the bright sky or the dark ground of the world, which reads as the fire of a cut stone.
    DIAMOND = principled("diamond", "#DDE6EE", 0.0, metallic=0.85)
    RUBY = principled("ruby", "#C0102C", 0.0, metallic=0.75)
    EMERALD = principled("emerald", "#0E8A52", 0.0, metallic=0.75)
    SAPPHIRE = principled("sapphire", "#1F4ED0", 0.0, metallic=0.75)
    PINK = principled("pink", "#F3A0BE", 0.0, metallic=0.75)
    CANARY = principled("canary", "#F7CF45", 0.0, metallic=0.75)
    RARE = (RUBY, EMERALD, SAPPHIRE, PINK, CANARY)


def gem(r, loc, m, tilt=0.0, collet=True):
    x, y, z = loc
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r, radius2=0, depth=r * 0.86, location=(0, 0, -r * 0.43))
    pav = bpy.context.object
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r, radius2=r * 0.56, depth=r * 0.32, location=(0, 0, r * 0.16))
    crown = bpy.context.object
    pav.select_set(True)
    crown.select_set(True)
    bpy.context.view_layer.objects.active = crown
    bpy.ops.object.join()
    o = bpy.context.object
    o.data.materials.append(m)
    o.location = (x, y, z)
    o.rotation_euler = (tilt + math.radians(10), random.uniform(-0.2, 0.2), random.uniform(0, 1))
    if collet:
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.04, minor_radius=r * 0.12, location=(x, y, z))
        t = bpy.context.object
        t.rotation_euler = o.rotation_euler
        t.data.materials.append(GOLD)
        for k in range(6):  # claws
            a = k * math.pi / 3
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 0.13, location=(x + r * math.cos(a), y + r * math.sin(a), z + r * 0.12))
            bpy.context.object.data.materials.append(GOLD)
    return o


def stem(pts, r):
    cu = bpy.data.curves.new("stem", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.points, pts):
        p.co = (x, y, z, 1)
    o = bpy.data.objects.new("stem", cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(GOLD)


def render(name):
    bpy.context.scene.render.filepath = os.path.join(out, name)
    bpy.ops.render.render(write_still=True)


# 1. the spray: a curved gold stem from the lower left, leaves of small stones, a large diamond at the head
reset()
curve = [(-0.95 + 1.6 * t, -0.85 + 1.5 * t - 0.55 * t * t, 0) for t in [i / 40 for i in range(41)]]
stem(curve, 0.012)
for i in range(4, 38, 3):
    x, y, _ = curve[i]
    side = 1 if i % 2 else -1
    tx, ty = curve[i + 1][0] - x, curve[i + 1][1] - y
    n = math.hypot(tx, ty)
    nx, ny = -ty / n * side, tx / n * side
    # a little leaf branch with two stones
    stem([(x, y, 0), (x + nx * 0.11, y + ny * 0.11, 0.01)], 0.006)
    gem(0.05 - i * 0.0006, (x + nx * 0.12, y + ny * 0.12, 0.03), RARE[i % 5] if i % 3 else DIAMOND)
    gem(0.03, (x + nx * 0.06 + tx / n * 0.03, y + ny * 0.06 + ty / n * 0.03, 0.03), DIAMOND)
hx, hy, _ = curve[-1]
gem(0.17, (hx, hy, 0.08), DIAMOND)
for k in range(10):
    a = k * 2 * math.pi / 10
    gem(0.045, (hx + 0.24 * math.cos(a), hy + 0.24 * math.sin(a), 0.05), RARE[k % 5] if k % 2 else PINK)
render("gems-spray.png")

# 2. a loose scatter of stones
reset()
for i in range(26):
    a = random.uniform(0, 2 * math.pi)
    rr = 0.9 * math.sqrt(random.random())
    gem(random.uniform(0.04, 0.11), (rr * math.cos(a), rr * math.sin(a) * 0.7, 0), DIAMOND if i % 3 else RARE[i % 5], tilt=random.uniform(-0.5, 0.5), collet=False)
render("gems-scatter.png")
