"""Palais v4: the opening as a short film. The carved door opens and the camera walks through the doorway into a
bright ivory palace hall modelled in Blender (palais_hall.py): grand staircase, chandeliers, polished marble.
(v3, the patio of Dar Ben Abdallah, is kept as dar_film.py for the Dar template.)

Run: python3 palais_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as PNG; "cover" renders frame 0 alone at full quality.
The camera starts so that the plane z = 0 fills the 390 x 844 phone frame exactly, as the CSS overlays
(bow, plaque text) expect; the camera ends inside the hall, looking up the staircase.
"""
import math, os, sys
os.environ["ONLY"] = ""
out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
sys.argv = [sys.argv[0], out, str(scale)]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import palais as P  # noqa: E402
import palais_hall as HALL  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
TAN = float(os.environ.get("TAN", "0.62"))  # half the vertical field of view, as a tangent
D0 = (P.H / 2) / TAN          # camera distance at the start: the plane z = 0 fills the frame
HALL_SCALE = float(os.environ.get("HALL_SCALE", "0.8"))
Y_END, Z_END = float(os.environ.get("Y_END", "-0.1")), float(os.environ.get("Z_END", "-0.6"))
TILT_END = math.radians(float(os.environ.get("TILT_END", "9")))
# Dec 12 2026, Mohamed: the camera starts walking in on the very frame the door starts to open (was frame 26)
HOLD, OPEN_A, OPEN_B, MOVE_A, MOVE_B = 12, 12, 66, 12, 120


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def walk(t, m0=0.6):
    """Camera path: already moving at the start (slope m0), easing out at the end (cubic Hermite)."""
    t = min(1.0, max(0.0, t))
    return (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def gold_v2():
    """Pale champagne gilding (colder than v2's gold): low roughness with gentle variation, so the carving catches light."""
    m = P.mat("gold2", "#DDD0B2", 0.2, metallic=1.0, aniso=0.2)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 90
    r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value = 0.14
    r.inputs["To Max"].default_value = 0.3
    nt.links.new(n.outputs["Fac"], r.inputs["Value"])
    nt.links.new(r.outputs["Result"], b.inputs["Roughness"])
    return m


def build():
    sc = P.reset(390 * 2, 844 * 2, int(os.environ.get("FSAMPLES", "64")), False)
    # AgX keeps the bright hall, its windows and candles from clipping to flat yellow
    sc.view_settings.view_transform = os.environ.get("VIEW", "AgX")
    sc.view_settings.look = os.environ.get("LOOK", "AgX - Medium High Contrast")
    sc.view_settings.exposure = float(os.environ.get("EXPOSURE", "0.15"))
    sc.render.fps = FPS
    sc.cycles.max_bounces = 8
    sc.render.use_motion_blur = not cover
    sc.render.motion_blur_shutter = 0.4
    w = sc.world.node_tree
    w.nodes["Background"].inputs[0].default_value = P.srgb("#F4F2EE")
    w.nodes["Background"].inputs[1].default_value = 0.1
    P.gold = gold_v2
    # wall, casing, garland, floor
    P.build_frame()
    # the two leaves on hinges
    leaves = []
    for side in (-1, 1):
        before = set(bpy.data.objects)
        P.build_leaf(side)
        new = [o for o in bpy.data.objects if o not in before]
        hinge = bpy.data.objects.new(f"hinge{side}", None)
        P.link(hinge)
        hinge.location = (side * P.DOOR_W / 2, 0, 0)
        bpy.context.view_layer.update()
        for o in new:
            o.parent = hinge
            o.matrix_parent_inverse = hinge.matrix_world.inverted()
        leaves.append((side, hinge))
    # the palace hall behind the door
    HALL.build_hall(HALL_SCALE, front=False)
    # cool daylight from the patio onto the threshold and the leaves' inner faces
    P.area("key", (-3.2, 3.4, 2.2), 1.6, 300, "#F4F7FF")
    P.area("fill", (2.6, 0.5, 4.0), 4.0, 50, "#EEF3FF")
    P.area("rim", (0.5, 4.0, 1.0), 2.0, 60, "#F2F5FF")
    # camera
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24
    cd.lens = 12 / TAN
    cd.clip_start = 0.05
    cd.clip_end = 100
    cam = P.link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    return sc, leaves, cam


def pose(f, leaves, cam):
    o = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    for side, hinge in leaves:
        hinge.rotation_euler = (0, -side * math.radians(104) * o, 0)
    t = walk((f - MOVE_A) / (MOVE_B - MOVE_A))
    cam.location = (0, Y_END * t, D0 + (Z_END - D0) * t)
    cam.rotation_euler = (TILT_END * ease((f - 66) / (MOVE_B - 66)), 0, 0)


sc, leaves, cam = build()
# keyframe every frame so Cycles motion blur sees the movement
for f in range(0, MOVE_B + 1):
    pose(f, leaves, cam)
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
    for _, h in leaves:
        h.keyframe_insert("rotation_euler", frame=f)
if cover:
    sc.cycles.samples = int(os.environ.get("SAMPLES", 128))
    sc.frame_set(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
