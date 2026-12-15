"""A gold cord simulated like a real one (position-based dynamics, numpy only), for the Fil d'or envelope film.

The cord is wound once round the envelope and tied in a bow on top. From the frame the opening starts, one tail
is pulled away: the bow's loops are drawn through the knot and collapse, the loose cord slides along the
envelope, drops off its end onto the cloth and is drawn out of the frame. Collisions: the envelope (a box held
just above the table, so the cord can pass under it) and the table. Deterministic: every render chunk runs it.
"""
import math

import numpy as np

# envelope box and the cord (same units as envelope_film.py)
EW, EH = 1.3, 0.88  # landscape (Dec 15), same as envelope_film.py
R = 0.0042                 # cord radius
ZB = 2.6 * R               # underside of the envelope (it rests on the cord's thickness at the band)
ZT = 0.0229               # top of the front of the envelope (its folded flaps), see envelope_film.py
BAND_Y = -0.02             # across the tip of the flap: the cord is what keeps the envelope closed (Mohamed, Dec 14); landscape Dec 15
SEG = 0.011
FPS = 30
SUB = 10
ITER = 90
G = 26.0


def resample(pts, seg):
    pts = np.asarray(pts, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    n = int(d[-1] / seg)
    s = np.linspace(0, d[-1], n + 1)
    return np.stack([np.interp(s, d, pts[:, k]) for k in range(3)], axis=1)


def ellipse(cx, cy, rx, ry, z, a0, a1, n=24):
    return [(cx + rx * math.cos(a), cy + ry * math.sin(a), z) for a in np.linspace(a0, a1, n)]


def rest_path():
    """Tail A, left loop, the band round the envelope, right loop, tail B (one continuous cord)."""
    y, zt = BAND_Y, ZT + R
    zk = zt + 1.6 * R
    hx = EW / 2 + R
    p = []
    # tail A comes up from the cloth side to the knot
    p += [(-0.075, y - 0.19, zt), (-0.06, y - 0.12, zt), (-0.035, y - 0.06, zt + 0.3 * R), (-0.012, y - 0.015, zk)]
    p += [(0.0, y, zk)]
    # left loop
    p += ellipse(-0.082, y + 0.018, 0.078, 0.04, zk + 0.8 * R, -0.25, 2 * math.pi - 0.45)
    p += [(-0.004, y + 0.006, zk)]
    # the band: off to the right along the top, down the side, under, up the left side, back to the knot
    p += [(0.03, y - 0.004, zt), (hx - 0.012, y - 0.004, zt), (hx, y - 0.004, zt - 0.004), (hx + 0.002, y - 0.004, ZB * 0.5)]
    p += [(hx - 0.012, y - 0.002, R), (-hx + 0.012, y + 0.002, R), (-hx - 0.002, y + 0.004, ZB * 0.5)]
    p += [(-hx, y + 0.004, zt - 0.004), (-hx + 0.012, y + 0.004, zt), (-0.03, y + 0.004, zt), (0.0, y + 0.002, zk)]
    # right loop
    p += ellipse(0.082, y + 0.018, 0.078, 0.04, zk + 0.8 * R, math.pi + 0.25, math.pi - 2 * math.pi + 0.45)
    p += [(0.004, y + 0.006, zk)]
    # tail B
    p += [(0.012, y - 0.015, zk), (0.035, y - 0.06, zt + 0.3 * R), (0.06, y - 0.12, zt), (0.085, y - 0.2, zt)]
    return resample(p, SEG)


def hand(f, p0, a, b):
    """Where the pulled tail is at frame f: first a short lift that draws the loop through the knot, then a long
    draw toward the bottom of the frame that takes the loose cord off the envelope."""
    t = (f - a) / (b - a)
    if t <= 0:
        return p0
    t1 = min(1.0, t / 0.4)
    s1 = t1 * t1 * (3 - 2 * t1)
    t2 = max(0.0, (t - 0.4) / 0.6)
    s2 = t2 * t2 if t2 < 1 else 1 + 2 * (t2 - 1)
    return p0 + np.array([0.02 * s1, -0.22 * s1 - 2.6 * s2, 0.1 * s1 + 0.1 * min(1.0, t2)])


def collide(x, prev, friction=True):
    """Push out of the envelope box and the table; friction on contact."""
    hx, hy = EW / 2 + R, EH / 2 + R
    z0, z1 = ZB - R, ZT + R
    inside = (np.abs(x[:, 0]) < hx) & (np.abs(x[:, 1]) < hy) & (x[:, 2] > z0) & (x[:, 2] < z1)
    contact = np.zeros(len(x), bool)
    if inside.any():
        xi = x[inside]
        pen = np.stack([hx - xi[:, 0], xi[:, 0] + hx, hy - xi[:, 1], xi[:, 1] + hy, z1 - xi[:, 2], xi[:, 2] - z0], 1)
        k = np.argmin(pen, 1)
        d = pen[np.arange(len(xi)), k]
        ax = k // 2
        sign = np.where(k % 2 == 0, 1.0, -1.0)
        xi[np.arange(len(xi)), ax] += sign * d
        x[inside] = xi
        contact[inside] = True
    low = x[:, 2] < R
    x[low, 2] = R
    contact |= low
    # resting on the top face counts as contact too
    on_top = (np.abs(x[:, 0]) < hx) & (np.abs(x[:, 1]) < hy) & (np.abs(x[:, 2] - z1) < 0.4 * R)
    contact |= on_top
    if friction and contact.any():
        v = x[contact] - prev[contact]
        v[:, :2] *= 0.75  # paper and linen hold the cord: it slides, it does not skate
        x[contact] = prev[contact] + v
    return x


def follow(x, rest):
    """Follow the leader from the pulled end: the cord does not stretch, the pull reaches all of it."""
    xs = x.tolist()
    for i in range(1, len(xs)):
        ax, ay, az = xs[i - 1]
        bx, by, bz = xs[i]
        dx, dy, dz = bx - ax, by - ay, bz - az
        ln = math.sqrt(dx * dx + dy * dy + dz * dz) or 1e-9
        k = rest[i - 1] / ln
        xs[i] = [ax + dx * k, ay + dy * k, az + dz * k]
    # keep every second neighbour from folding back sharply (a cord has some stiffness)
    return np.array(xs)


def simulate(frames, pull_a=14, pull_b=66):
    """Cord positions for frames 0..frames (list of (n, 3) arrays). Frames before pull_a are the bow at rest."""
    x0 = rest_path()
    n = len(x0)
    rest = np.linalg.norm(np.diff(x0, axis=0), axis=1)
    rest2 = np.linalg.norm(x0[2:] - x0[:-2], axis=1)
    x = x0.copy()
    prev = x.copy()
    out = []
    dt = 1.0 / FPS / SUB
    p0 = x0[0].copy()
    for f in range(frames + 1):
        if f > pull_a:
            for sub in range(SUB):
                ff = f - 1 + (sub + 1) / SUB
                v = (x - prev) * 0.985
                prev = x.copy()
                x = x + v
                x[:, 2] -= G * dt * dt
                x[0] = hand(ff, p0, pull_a, pull_b)
                for it in range(ITER):
                    for par in (0, 1):
                        i = np.arange(par, n - 1, 2)
                        dvec = x[i + 1] - x[i]
                        ln = np.linalg.norm(dvec, axis=1) + 1e-9
                        corr = (dvec.T * ((ln - rest[i]) / ln)).T
                        w = np.where(i == 0, 0.0, 0.5)
                        x[i] += corr * w[:, None]
                        x[i + 1] -= corr * (1 - w)[:, None]
                    if it % 6 == 5:
                        for par in (0, 1):
                            i = np.arange(par, n - 2, 2)
                            dvec = x[i + 2] - x[i]
                            ln = np.linalg.norm(dvec, axis=1) + 1e-9
                            m = ln < rest2[i] * 0.9
                            if m.any():
                                ii = i[m]
                                corr = (dvec[m].T * ((ln[m] - rest2[ii] * 0.9) / ln[m])).T * 0.3
                                x[ii] += corr * (ii != 0)[:, None]
                                x[ii + 2] -= corr
                        x = collide(x, prev, False)
                    x[0] = hand(ff, p0, pull_a, pull_b)
                x = collide(x, prev)
                x[0] = hand(ff, p0, pull_a, pull_b)
        out.append(x.copy())
    return out


if __name__ == "__main__":
    import sys
    import time

    t = time.time()
    fr = simulate(120)
    print(len(fr[0]), "points", round(time.time() - t, 1), "s")
    np.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rope.npy", np.array(fr))
