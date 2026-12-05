"""Babna HQ template backgrounds, rendered with Blender Cycles (free).

Usage: python scripts/blender/backgrounds.py CODE PALETTE(1-3) OUT.png [WIDTH HEIGHT SAMPLES]
Default 1170 x 2532 (phone portrait at 3x), 64 samples with denoising. Then import into the app with
`node scripts/import-hq.mjs <folder>` (files named CODE_PALETTE.png).

Every scene keeps the top and the middle calm and light: the names sit over it.
"""
import math
import random
import sys

import bpy  # noqa: I001 (bpy must load before bmesh)
import bmesh

sys.path.insert(0, __import__("os").path.dirname(__file__))
from lib import (arch_points, area, box, camera, cyl, emissive, flat_world, foliage, join, mat, mix_hex,  # noqa: E402
                 palette, point, put, render, reset, sheer, sky_world, sphere, srgb, sun, wall_with_opening)

CODE, PAL = sys.argv[1], int(sys.argv[2]) - 1
OUT = sys.argv[3]
W, H, SAMPLES = (int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1170, 2532, 64)
P = palette(CODE, PAL)


# ---------------------------------------------------------------- shared pieces
def sea(color="#9DB4B8", z=-6, rough=0.09):
    bpy.ops.mesh.primitive_plane_add(size=6000, location=(0, 3000, z))
    o = bpy.context.object
    m = bpy.data.materials.new("sea")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.5
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.08, 0.6, 1)
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = 1.6
    wv.inputs["Distortion"].default_value = 6
    wv.inputs["Detail"].default_value = 6
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3
    nz.inputs["Detail"].default_value = 10
    ad = nt.nodes.new("ShaderNodeMath")
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.25
    bp.inputs["Distance"].default_value = 0.2
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(wv.outputs["Fac"], ad.inputs[0])
    nt.links.new(nz.outputs["Fac"], ad.inputs[1])
    nt.links.new(ad.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return put(o, m)


def stone_floor(color_a, color_b, tile=0.45, gloss=0.16):
    m = mat("floor", color_a, gloss)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 3
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(color_a)
    ramp.color_ramp.elements[1].color = srgb(color_b)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = tile
    br.inputs["Mortar Size"].default_value = 0.004
    br.inputs["Brick Width"].default_value = 1.0
    br.inputs["Row Height"].default_value = 1.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.invert = True
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def plaster(color, bump=0.08):
    return mat("plaster", color, 0.85, bump=bump, scale=60)


def gold():
    return mat("gold", P["accent"] if CODE.startswith("W") else mix_hex(P["accent"], "#D9B56A", 0.5), 0.22, 1.0)


def olive_tree(x, y, z0=0.0, scale=1.0, seed=3, pot=True):
    objs = []
    if pot:
        objs.append(cyl((x, y, z0 + 0.3 * scale), 0.32 * scale, 0.6 * scale, plaster(P["light"]), bevel=0.03))
    objs.append(cyl((x, y, z0 + 1.3 * scale), 0.035 * scale, 1.6 * scale, mat("trunk", "#8B7B66", 0.8), verts=12))
    objs += foliage((x, y, z0 + 2.15 * scale), 0.6 * scale, 0.8 * scale, 120, mat("leaf", "#9AAA8A", 0.6), seed, leaf=0.09 * scale)
    return objs


def curtain(x, y, z, w, h, color, waves=22):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    c = bpy.context.object
    c.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True, rotation=False)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=60)
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in c.data.vertices:
        v.co.z += 0.06 * math.sin(v.co.x * waves) + 0.03 * math.sin(v.co.x * 9 + v.co.y * 1.5)
    md = c.modifiers.new("s", "SUBSURF")
    md.levels = 1
    md.render_levels = 2
    return put(c, sheer("voile", color))


def lantern(x, y, z, g, color="#FFC98A", top=None):
    objs = []
    if top:
        objs.append(cyl((x, y, (z + top) / 2), 0.006, top - z, g, verts=8))
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.16, depth=0.42, location=(x, y, z))
    lan = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(lan.data)
    for v in bm.verts:
        k = 1 - 0.25 * (2 * abs(v.co.z) / 0.42) ** 2
        v.co.x *= k
        v.co.y *= k
    bm.to_mesh(lan.data)
    bm.free()
    wire = lan.modifiers.new("w", "WIREFRAME")
    wire.thickness = 0.012
    put(lan, g)
    sphere((x, y, z), 0.07, emissive("glow", color, 18), seg=16)
    point((x, y, z), 25, color, 0.06)
    return objs


def bokeh(n, seed, center, spread, color, strength=8, size=(0.02, 0.06)):
    rnd = random.Random(seed)
    m = emissive("bokeh", color, strength)
    for _ in range(n):
        sphere((center[0] + rnd.uniform(-spread[0], spread[0]), center[1] + rnd.uniform(-spread[1], spread[1]),
                center[2] + rnd.uniform(-spread[2], spread[2])), rnd.uniform(*size), m, seg=12)


def cyclorama(color, depth=12, width=30, height=14, radius=3.0):
    """A seamless photo-studio backdrop (floor curving up into the wall)."""
    verts, faces = [], []
    prof = [(y, 0.0) for y in (-6.0, depth - radius)]
    for i in range(1, 12):
        a = math.pi / 2 * i / 12
        prof.append((depth - radius + radius * math.sin(a), radius - radius * math.cos(a)))
    prof.append((depth, height))
    for y, z in prof:
        verts += [(-width / 2, y, z), (width / 2, y, z)]
    for i in range(len(prof) - 1):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2))
    me = bpy.data.meshes.new("cyc")
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("cyc", me)
    bpy.context.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    return put(o, mat("cyc", color, 0.65))


def balloon(loc, r, color, rnd, string=True, gloss=0.08):
    m = mat("balloon", color, gloss, coat=0.6)
    b = sphere(loc, r, m, scale=(1, 1, 1.12))
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r * 0.12, radius2=0.0, depth=r * 0.18,
                                    location=(loc[0], loc[1], loc[2] - r * 1.14), rotation=(math.pi, 0, 0))
    put(bpy.context.object, m)
    if string:
        cyl((loc[0], loc[1], loc[2] - r * 1.2 - 1.2), 0.0035, 2.4, mat("string", "#FFFFFF", 0.5), verts=6)
    return b


# ---------------------------------------------------------------- weddings
def scene_W1():
    bpy.context.scene.view_settings.exposure = -1.0
    """Champagne: an ivory salon with tall arched windows, a champagne tower and golden bokeh."""
    g = gold()
    floor = box((0, 2, -0.05), (20, 20, 0.1), stone_floor(P["light"], P["sky"], 0.3, 0.12))
    for x in (-3.2, 0, 3.2):
        w = wall_with_opening("w", 3.2, 7, arch_points(1.6, 3.2), 0.4, 6.0, plaster(P["light"]))
        w.location.x = x
    for s_ in (-1, 1):
        box((s_ * 7.5, 6.2, 3.5), (5.4, 0.4, 7), plaster(P["light"]))
    # back windows: three arches (centre plus two) by placing extra slabs; fill outside with a soft garden
    for x in (-3.2, 0, 3.2):
        curtain(x - 0.95, 5.9, 2.2, 0.55, 4.2, P["light"])
        curtain(x + 0.95, 5.9, 2.2, 0.55, 4.2, P["light"])
        for s in (-1, 1):
            box((x + s * 0.86, 5.97, 1.6), (0.03, 0.03, 3.2), g)
    for gx in (-4.5, -1.5, 1.5, 4.5):
        foliage((gx, 12, 2.0), 1.8, 3.2, 160, mat("garden", mix_hex("#A9BC98", P["light"], 0.45), 0.7), 11 + int(gx), leaf=0.35, spread_y=0.5)
    # table with a long cloth and a champagne coupe tower
    cyl((0, 1.9, 0.38), 0.55, 0.76, mat("cloth", P["light"], 0.9, bump=0.05, scale=12), verts=96)
    glass = mat("glass", "#FFFFFF", 0.02, transmission=1.0)
    champ = mat("champ", mix_hex(P["accent"], "#F6E2B0", 0.5), 0.05, transmission=0.85)
    lvls = [(0.36, 7), (0.25, 5), (0.13, 3), (0.0, 1)]
    for li, (rad, n) in enumerate(lvls):
        z = 0.78 + li * 0.13
        cnt = max(1, int(2 * math.pi * rad / 0.11)) if rad else 1
        for k in range(cnt):
            a = 2 * math.pi * k / cnt + li * 0.3
            x, y = rad * math.cos(a), 1.9 + rad * math.sin(a)
            cyl((x, y, z + 0.05), 0.05, 0.03, glass, verts=24)
            cyl((x, y, z + 0.058), 0.045, 0.018, champ, verts=24)
            cyl((x, y, z + 0.02), 0.006, 0.05, glass, verts=8)
    # golden bokeh fairy lights in the air
    bokeh(160, 4, (0, 4.5, 3.2), (4, 1.6, 1.6), mix_hex(P["accent"], "#FFE2A8", 0.5), 10)
    sky_world(P["light"], P["sky"], "#FFE0B5", sun_dir=(0.3, 1, 0.25), strength=2.2)
    sun((70, 0, 160), 5.0, "#FFE2BC", 4)
    area((0, -8, 3), (75, 0, 0), 140, 9, "#FFF1DD")
    camera((0, -1.9, 1.45), (88, 0, 0), lens=24, focus=3.6, fstop=2.8)


def scene_W2():
    """Arche ivoire: the Babna arch on a terrace above a pale sea, a lantern and an olive tree."""
    g = gold()
    box((0, -2, -0.05), (30, 18, 0.1), stone_floor(P["light"], P["sky"]))
    box((0, 7.0, -0.5), (30, 0.12, 1.0), plaster(P["light"]))
    sea()
    sphere((-700, 2400, -6), 1, mat("hill", P["mid"], 0.9), scale=(520, 80, 40))
    ah, aw = 4.1, 2.6
    wall_with_opening("arch", 12, 6.4, arch_points(aw, ah - aw / 2, 96), 0.6, 0.9, plaster(P["light"]))
    bpy.ops.mesh.primitive_torus_add(major_radius=aw / 2 + 0.06, minor_radius=0.018, major_segments=160, minor_segments=12,
                                     location=(0, 0.89, ah - aw / 2), rotation=(math.pi / 2, 0, 0))
    ring = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(ring.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.001], context="VERTS")
    bm.to_mesh(ring.data)
    bm.free()
    put(ring, g)
    for s in (-1, 1):
        box((s * (aw / 2 + 0.06), 0.89, (ah - aw / 2) / 2), (0.036, 0.036, ah - aw / 2), g)
    curtain(-1.05, 1.62, 1.9, 0.7, 3.8, P["light"])
    lantern(0, 1.2, ah - 1.05, g, top=ah - 0.05)
    olive_tree(1.75, 3.2)
    sky_world(P["light"], P["sky"], "#FFC793", low="#F3C4A2")
    sun((84, 0, 184), 6.0, "#FFD9A8", 3)
    area((0, -9, 3), (70, 0, 0), 90, 8, "#FFE6C4")
    camera((0, -4.6, 1.25), (97, 0, 0), lens=26, focus=6, fstop=5.6)


def scene_W3():
    """Lune dorée: a big golden moon rising over a calm pale sea, seen from a terrace with candles."""
    g = gold()
    box((0, -2, -0.05), (30, 16, 0.1), stone_floor(P["light"], P["sky"]))
    # low balustrade with round columns
    box((0, 5.6, 0.95), (30, 0.3, 0.08), plaster(P["light"]), bevel=0.02)
    box((0, 5.6, 0.06), (30, 0.3, 0.12), plaster(P["light"]))
    for i in range(-20, 21):
        cyl((i * 0.32, 5.6, 0.5), 0.055, 0.8, plaster(P["light"]), verts=24)
    sea(mix_hex(P["mid"], "#9FB3BA", 0.5), rough=0.05)
    # moon: emissive disc low over the horizon, a big glow behind it
    moon_c = mix_hex(P["accent"], "#FFE7B0", 0.35)
    sphere((150, 2000, 200), 150, emissive("moon", moon_c, 9), seg=64)
    for x in (-0.9, 0.7, 1.15):
        h = 0.25 if x > 0 else 0.4
        cyl((x, 4.9, h / 2 + 0.02), 0.06, h, mat("candle", P["light"], 0.6), verts=24)
        sphere((x, 4.9, h + 0.07), 0.018, emissive("flame", "#FFC26E", 40), scale=(1, 1, 1.8), seg=12)
        point((x, 4.9, h + 0.1), 3, "#FFC26E", 0.02)
    sky_world(mix_hex(P["light"], P["sky"], 0.3), P["sky"], moon_c, sun_dir=(0.07, 1.0, 0.07), strength=1.9, sun_disk=0, warm=0.7,
              low=mix_hex(P["sky"], P["mid"], 0.4))
    sun((86, 0, 176), 3.0, moon_c, 2)
    area((0, -8, 3), (72, 0, 0), 110, 9, "#FFF1E0")
    camera((0, -3.2, 1.45), (95, 0, 0), lens=24, focus=8, fstop=4)


def scene_W4():
    """Sidi Bou Saïd doré: white walls, a painted arched door, bougainvillea, sea at golden hour."""
    door_c, flower = P["deep"], P["accent"]
    white = plaster("#FFFFFF" if PAL != 0 else P["light"])
    box((0, -2.3, -0.05), (20, 15.3, 0.1), stone_floor(P["light"], mix_hex(P["light"], P["sky"], 0.6), 0.6, 0.4))
    # left house with an arched door and a window grille
    box((-2.6, 2.5, 2.2), (2.6, 5, 4.4), white, bevel=0.06)
    wall_rel = -2.6 + 1.3 + 0.001
    pts = arch_points(1.0, 1.7, 32)
    bm = bmesh.new()
    vs = [bm.verts.new((wall_rel, 1.2 + x, z)) for x, z in pts]
    bm.faces.new(vs)
    me = bpy.data.meshes.new("door")
    bm.to_mesh(me)
    bm.free()
    d = bpy.data.objects.new("door", me)
    bpy.context.collection.objects.link(d)
    put(d, mat("door", door_c, 0.45))
    studs = mat("stud", "#2E3A44" if PAL == 0 else P["ink"], 0.4, 0.6)
    for k in range(9):
        for j in range(5):
            sphere((wall_rel + 0.01, 0.85 + j * 0.175, 0.25 + k * 0.17), 0.014, studs, seg=8)
    # window grille (moucharabieh) on the right house
    box((2.6, 2.8, 2.2), (2.6, 5.6, 4.4), white, bevel=0.06)
    grille = mat("grille", door_c, 0.5)
    for k in range(7):
        box((1.29, 1.6, 1.5 + k * 0.16), (0.04, 0.9, 0.025), grille)
    for k in range(6):
        box((1.29, 1.2 + k * 0.16, 1.98), (0.04, 0.025, 1.0), grille)
    # bougainvillea cascading over both walls
    fl = mat("bougainvillea", flower, 0.55)
    lv = mat("bleaf", "#7FA06E", 0.6)
    for k, (x, y, z, r) in enumerate(((-1.25, 1.2, 4.2, 0.7), (-1.25, 2.4, 3.9, 0.8), (-1.25, 3.4, 4.3, 0.6), (1.25, 3.2, 3.7, 0.8), (1.25, 4.2, 4.2, 0.6))):
        foliage((x, y, z), r, 1.0, 420, fl, 21 + k, leaf=0.045, squash=(1, 0.6, 0.8), spread_y=1.0)
        foliage((x, y, z - 0.1), r, 1.0, 160, lv, 41 + k, leaf=0.05, spread_y=1.0)
    # steps going down to the sea between the houses
    for i in range(6):
        box((0, 5.6 + i * 0.5, -0.1 - i * 0.16), (2.6, 0.5, 0.2), white, bevel=0.02)
    sea(mix_hex(P["mid"], "#A7C8D0", 0.4), rough=0.06)
    sky_world(mix_hex(P["light"], P["mid"], 0.2), P["sky"], "#FFCC9A", sun_dir=(0.05, 1.0, 0.08), strength=2.4, low=mix_hex(P["sky"], "#F6C7A6", 0.5))
    sun((80, 0, 200), 6.5, "#FFD7A2", 3)
    area((0, -8, 3), (72, 0, 0), 110, 9, "#FFF0DE")
    camera((-0.25, -1.4, 1.4), (95, 0, -4), lens=22, focus=5, fstop=5.6)


# ---------------------------------------------------------------- engagements
def scene_J1():
    """Lagune: a white jetty over a shallow turquoise lagoon with sand bars, seen from above."""
    sand = mat("sand", mix_hex(P["light"], "#F3E6CC", 0.6), 0.9, bump=0.15, scale=8)
    box((0, 0, -1.2), (400, 400, 0.1), sand)
    # sand bars
    rnd = random.Random(5)
    for _ in range(9):
        sphere((rnd.uniform(-30, 30), rnd.uniform(10, 120), -1.15), 1, sand, scale=(rnd.uniform(6, 18), rnd.uniform(3, 9), 0.6), seg=32)
    water = mat("water", mix_hex(P["mid"], P["sky"], 0.5), 0.04, transmission=0.9)
    water.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.33
    nt = water.node_tree
    wv = nt.nodes.new("ShaderNodeTexNoise")
    wv.inputs["Scale"].default_value = 2.5
    wv.inputs["Detail"].default_value = 6
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.12
    nt.links.new(wv.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.5))
    put(bpy.context.object, water)
    wood = mat("wood", "#FFFFFF" if PAL != 1 else P["light"], 0.6, bump=0.05, scale=40)
    for i in range(40):
        box((0, -2 + i * 0.32, 0), (1.6, 0.26, 0.06), wood)
    for i in range(0, 40, 5):
        for s in (-1, 1):
            cyl((s * 0.72, -2 + i * 0.32, -0.6), 0.06, 1.2, wood, verts=16)
    # parasol and two loungers at the end
    cyl((0.5, 10.5, 1.1), 0.025, 2.2, wood, verts=12)
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=1.3, depth=0.4, location=(0.5, 10.5, 2.2))
    put(bpy.context.object, mat("parasol", P["accent"], 0.7), smooth=True)
    for s in (-1, 1):
        box((s * 0.45, 9.7, 0.2), (0.6, 1.6, 0.08), mat("cushion", P["light"], 0.8), bevel=0.03)
    sky_world(P["light"], P["sky"], "#FFF2D8", sun_dir=(0.4, 1, 0.5), strength=2.6, warm=0.4, low=mix_hex(P["sky"], "#FFFFFF", 0.4))
    sun((45, 0, 150), 6.0, "#FFF3DE", 2)
    camera((0.6, 2.0, 3.4), (66, 0, 8), lens=26, focus=8, fstop=8)


def scene_J2():
    bpy.context.scene.view_settings.exposure = -0.55
    """Olivier: a sage studio wall, a sculpted plinth and a big olive branch in a ceramic vase."""
    cyclorama(P["sky"], depth=6, radius=1.5)
    box((0, 4.5, 0.45), (1.2, 0.8, 0.9), plaster(P["light"]), bevel=0.02)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.28, location=(0, 4.5, 1.2))
    v = bpy.context.object
    v.scale = (1, 1, 1.25)
    put(v, mat("vase", mix_hex(P["light"], "#FFFFFF", 0.5), 0.25, coat=0.4), smooth=True)
    # olive branches: a few long stems with paired leaves, arcing out of the vase
    leaf = mat("oleaf", P["mid"], 0.55)
    leaf2 = mat("oleaf2", mix_hex(P["mid"], P["light"], 0.35), 0.55)
    stem = mat("stem", mix_hex(P["deep"], "#8B7B66", 0.5), 0.7)
    rnd = random.Random(8)
    for b in range(7):
        ang = math.radians(-60 + b * 20 + rnd.uniform(-6, 6))
        L = rnd.uniform(1.2, 2.1)
        pts = []
        for k in range(24):
            t = k / 23
            x = math.sin(ang) * L * t + 0.25 * math.sin(ang) * t * t
            z = 1.4 + math.cos(ang) * L * t * 0.9 - 0.35 * t * t * abs(math.sin(ang))
            pts.append((x, 4.5 + rnd.uniform(-0.05, 0.05) * t, z))
        for k in range(23):
            (x1, y1, z1), (x2, y2, z2) = pts[k], pts[k + 1]
            cyl(((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), 0.008 * (1 - k / 30), math.dist(pts[k], pts[k + 1]), stem, verts=6,
                rot=(0, math.atan2(x2 - x1, z2 - z1), 0))
            if k > 2 and k % 2 == 0:
                for s in (-1, 1):
                    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=0.1, location=(x1, y1, z1))
                    lf = bpy.context.object
                    lf.scale = (0.18, 0.06, 1.0)
                    lf.rotation_euler = (rnd.uniform(-0.4, 0.4), math.atan2(x2 - x1, z2 - z1) + s * rnd.uniform(0.5, 0.9), 0)
                    lf.location.x += s * 0.05
                    put(lf, leaf if rnd.random() > 0.35 else leaf2, smooth=True)
    flat_world(P["light"], 0.8)
    sun((55, 0, 210), 4.0, "#FFF4E2", 2.5)
    area((-3, -2, 4), (60, 0, -40), 220, 4, "#FFFFFF")
    camera((0, -1.2, 1.55), (93, 0, 0), lens=30, focus=5.7, fstop=4)


def scene_J7():
    bpy.context.scene.view_settings.exposure = -1.0
    """Semaine de fête: a bright patio with arcades, a fountain and lanterns, one arch for each day."""
    g = gold()
    white = plaster(P["light"])
    tile = stone_floor(P["light"], P["sky"], 0.9, 0.2)
    box((0, 3, -0.05), (20, 20, 0.1), tile)
    for side in (-1, 1):
        for k in range(4):
            col_y = 1 + k * 2.0
            cyl((side * 2.4, col_y, 1.4), 0.12, 2.8, white, verts=32)
        box((side * 2.6, 4, 3.15), (0.8, 9, 0.7), white)
        box((side * 3.2, 4, 2.0), (0.2, 9, 4.0), white)
    back = wall_with_opening("back", 6, 6, arch_points(1.8, 2.2), 0.4, 8.0, white)
    # tiled band in palette colours (simple plain tiles, no heritage pattern)
    for k in range(-10, 11):
        box((k * 0.28, 7.98, 0.4), (0.26, 0.02, 0.26), mat("tile%d" % (k % 3), [P["mid"], P["accent"], P["sky"]][k % 3], 0.2))
    # fountain
    cyl((0, 4.3, 0.18), 0.9, 0.36, white, verts=96, bevel=0.03)
    cyl((0, 4.3, 0.362), 0.8, 0.006, mat("pool", mix_hex(P["mid"], "#FFFFFF", 0.5), 0.35), verts=96)
    cyl((0, 4.3, 0.7), 0.08, 0.8, white, verts=24)
    cyl((0, 4.3, 1.1), 0.3, 0.08, white, verts=48)
    for side in (-1, 1):
        for k in range(3):
            lantern(side * 1.7, 1.6 + k * 2.0, 2.4, g, top=3.3)
    foliage((0, 10.5, 1.5), 1.6, 2.2, 200, mat("palm", "#8FB08A", 0.6), 31, leaf=0.16, spread_y=0.4)
    sky_world(P["light"], P["sky"], "#FFE6C2", sun_dir=(0.2, 1, 0.5), strength=2.4, warm=0.5)
    sun((60, 0, 160), 5.0, "#FFF0DA", 3)
    camera((0, -1.6, 1.4), (94, 0, 0), lens=22, focus=6, fstop=6)


# ---------------------------------------------------------------- parties
def scene_P1():
    bpy.context.scene.view_settings.exposure = -0.35
    """Confetti: a pastel studio with confetti frozen mid-air and soft colour clouds."""
    cyclorama(P["light"], depth=14, radius=3.0)
    colors = [P["accent"], P["mid"], P["deep"], P["sky"], "#FFFFFF"]
    mats = [mat("conf%d" % i, c, 0.35, coat=0.3) for i, c in enumerate(colors)]
    rnd = random.Random(12)
    for i in range(420):
        x, y, z = rnd.uniform(-3.2, 3.2), rnd.uniform(1.0, 7.5), rnd.uniform(0.2, 6.5)
        if abs(x) < 1.2 and 2.2 < z < 4.6 and rnd.random() < 0.75:
            continue  # keep the middle calm for the names
        if rnd.random() < 0.5:
            bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.04, depth=0.004, location=(x, y, z))
        else:
            bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
            bpy.context.object.scale = (0.025, 0.06, 0.002)
        o = bpy.context.object
        o.rotation_euler = (rnd.random() * 6, rnd.random() * 6, rnd.random() * 6)
        put(o, mats[i % len(mats)])
    for c, loc, s in ((P["sky"], (-2.5, 7.8, 4.5), 2.4), (P["mid"], (2.8, 7.8, 2.0), 2.2), (P["accent"], (2.2, 7.9, 6.0), 1.4)):
        sphere((loc[0], 11, loc[2]), s, mat("cloud", mix_hex(c, "#FFFFFF", 0.45), 0.4), seg=48)
    flat_world(P["light"], 1.0)
    area((0, -4, 6), (50, 0, 0), 600, 8, "#FFFFFF")
    area((-5, 2, 3), (90, 0, -90), 200, 5, mix_hex(P["sky"], "#FFFFFF", 0.4))
    camera((0, -2.2, 3.2), (92, 0, 0), lens=26, focus=5, fstop=2.4)


def scene_P2():
    bpy.context.scene.view_settings.exposure = -0.35
    """Ballons: glossy balloon clusters floating in a light studio."""
    cyclorama(mix_hex(P["light"], P["sky"], 0.25), depth=8, radius=2.5)
    rnd = random.Random(2)
    colors = [P["sky"], P["mid"], P["accent"], P["deep"], "#FFFFFF"]
    for cluster, (cx, cz, n) in enumerate(((-1.6, 5.4, 9), (1.7, 5.8, 10), (-2.0, 1.4, 6), (2.1, 1.7, 6))):
        for k in range(n):
            loc = (cx + rnd.uniform(-0.6, 0.6), 4.2 + rnd.uniform(-0.8, 1.0), cz + rnd.uniform(-0.6, 0.7))
            balloon(loc, rnd.uniform(0.28, 0.42), colors[(k + cluster) % len(colors)], rnd, string=cz > 3)
    flat_world(P["light"], 1.0)
    area((0, -4, 6), (50, 0, 0), 650, 8, "#FFFFFF")
    area((5, 2, 3), (90, 0, 90), 220, 5, mix_hex(P["accent"], "#FFFFFF", 0.5))
    camera((0, -2.6, 3.4), (90, 0, 0), lens=26, focus=6.8, fstop=4)


# ---------------------------------------------------------------- conferences
def scene_C1():
    bpy.context.scene.view_settings.exposure = -0.5
    """Agora: a bright auditorium, blocks of colour on the walls, a stage and rows of seats."""
    white = plaster(P["light"], 0.02)
    box((0, 4, -0.05), (20, 20, 0.1), mat("floor", mix_hex(P["light"], P["sky"], 0.5), 0.3))
    box((0, 10, 4.5), (16, 0.2, 9), white)
    box((0, 4, 7.0), (16, 14, 0.2), white)
    box((0, 9.2, 0.3), (7, 1.6, 0.6), white, bevel=0.02)  # stage
    box((0, 9.85, 3.2), (5.2, 0.05, 2.9), emissive("screen", mix_hex(P["sky"], "#FFFFFF", 0.4), 2.2))
    for i, (c, x, z, w, h) in enumerate(((P["deep"], -5.5, 3.5, 2.5, 4), (P["mid"], 5.2, 4.2, 2.0, 2.6), (P["accent"], 5.9, 2.2, 1.2, 1.2),
                                         (P["sky"], -4.0, 5.4, 1.2, 1.2))):
        box((x, 9.88, z), (w, 0.06, h), mat("block%d" % i, c, 0.5))
    seat = mat("seat", mix_hex(P["deep"], "#FFFFFF", 0.45), 0.6)
    for r in range(5):
        for k in range(-6, 7):
            if k == 0:
                continue
            x, y = k * 0.62, 1.5 + r * 1.1
            box((x, y, 0.45), (0.5, 0.5, 0.12), seat, bevel=0.03)
            box((x, y + 0.24, 0.8), (0.5, 0.08, 0.6), seat, bevel=0.03)
    for side in (-1, 1):
        box((side * 7.5, 4, 3), (0.2, 14, 6), white)
        for k in range(5):
            box((side * 7.35, k * 2.2, 3.8), (0.05, 0.6, 3.4), emissive("strip", "#FFFFFF", 3))
    flat_world(P["light"], 1.2)
    area((0, 4, 6.5), (0, 0, 0), 900, 10, "#FFFFFF")
    area((0, -6, 4), (70, 0, 0), 200, 8, "#FFFFFF")
    camera((0, -2.2, 1.9), (90, 0, 0), lens=22, focus=8, fstop=8)


def scene_C2():
    bpy.context.scene.view_settings.exposure = -0.35
    """Summit: an airy white space with big soft glossy spheres and a glass floor reflection."""
    box((0, 4, -0.05), (40, 40, 0.1), mat("floor", "#FFFFFF", 0.12))
    flat_world(mix_hex(P["light"], P["sky"], 0.55), 1.4)
    rnd = random.Random(9)
    for i, (x, y, z, r) in enumerate(((-2.0, 7, 4.6, 1.3), (2.4, 9, 2.0, 1.8), (1.5, 5, 6.5, 0.7), (-2.6, 4.5, 1.0, 0.6),
                                      (2.9, 4.2, 4.8, 0.45), (-1.0, 11, 1.6, 1.2))):
        c = [P["mid"], P["deep"], P["accent"], P["sky"], P["mid"], P["accent"]][i]
        sphere((x, y, z), r, mat("orb%d" % i, mix_hex(c, "#FFFFFF", 0.15), 0.18, coat=0.8), seg=64)
    area((0, -4, 8), (40, 0, 0), 900, 10, "#FFFFFF")
    area((6, 4, 3), (90, 0, 90), 300, 6, mix_hex(P["sky"], "#FFFFFF", 0.3))
    camera((0, -4.2, 2.4), (92, 0, 0), lens=26, focus=9, fstop=4)


def scene_C3():
    bpy.context.scene.view_settings.exposure = -0.45
    """Corporate: a minimal white lobby with a reception desk, a plant and a large window."""
    white = plaster("#FFFFFF", 0.02)
    box((0, 4, -0.05), (20, 20, 0.1), mat("floor", mix_hex("#FFFFFF", P["sky"], 0.4), 0.15))
    box((0, 8, 4.5), (12, 0.2, 9), white)
    box((0, 3, 6.5), (12, 12, 0.2), white)
    box((0, 7.88, 3.5), (3.2, 0.04, 1.2), mat("logo", mix_hex(P["sky"], "#FFFFFF", 0.3), 0.4))  # blank logo wall
    box((0, 6.4, 0.55), (3.4, 0.7, 1.1), white, bevel=0.04)  # desk
    box((0, 6.04, 0.55), (3.4, 0.02, 0.08), mat("line", P["deep"], 0.4))
    # big window on the left with soft garden behind
    box((-4.0, 4, 4.5), (0.2, 14, 9), white)
    box((-3.89, 3.5, 2.6), (0.02, 4.0, 4.0), mat("glass", "#FFFFFF", 0.02, transmission=1.0))
    foliage((-6.5, 3.5, 2.4), 2.5, 3, 220, mat("garden", "#9FBF98", 0.7), 41, leaf=0.2, spread_y=1.2)
    for k in range(4):
        box((-3.88, 1.5 + k * 1.33, 2.6), (0.04, 0.04, 4.0), mat("mullion", P["ink"], 0.4, 0.5))
    # plant in a tall pot
    cyl((2.6, 5.6, 0.45), 0.3, 0.9, white, bevel=0.03)
    foliage((2.6, 5.6, 1.6), 0.6, 1.3, 160, mat("ficus", "#6F9A6A", 0.6), 43, leaf=0.1, spread_y=1)
    flat_world("#FFFFFF", 1.2)
    sun((60, 0, -60), 2.5, "#FFF6EA", 8)
    area((0, -6, 4), (70, 0, 0), 300, 8, "#FFFFFF")
    camera((0.3, -2.0, 1.6), (91, 0, 0), lens=24, focus=8, fstop=8)


reset()
globals()["scene_" + CODE]()
render(OUT, W, H, SAMPLES)
