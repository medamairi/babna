"""Sidi Bou Saïd studded door (v2, Dec 12 2026, after Mohamed's reference): drawn as SVG, rendered to stills.

A blue arched double door studded with black nails in stars, cusped niches and lanterns, set in a carved
sandstone arch on a whitewashed wall, with jasmine falling on the left and bougainvillea on the right.
Writes /tmp/sbs2/<layer>.svg for the layers the portal opening needs:
  facade  wall, sandstone arch and threshold, with the doorway cut out (the view shows through it)
  door-l  left leaf      door-r  right leaf (with the knocker)
  front   jasmine, bougainvillea and the arch imposts, drawn over the leaves
Render with sbs_door_render.js (Playwright) at 780x1688, then cwebp.
Everything here is Babna's own drawing (no photo, no third-party art).
"""

import math
import os
import random

W, H = 390, 844
CX = 195.0
DX0, DX1 = 58.0, 332.0  # doorway sides
HALF = (DX1 - DX0) / 2  # 137
SPRING = 312.0  # where the arch starts
DTOP = SPRING - HALF  # 175
DBOT = 790.0
STONE = 27.0  # width of the sandstone surround

OUT = "/tmp/sbs2"


def resample(pts, step, closed=False):
    """Points evenly spaced by `step` along a polyline."""
    if closed:
        pts = pts + [pts[0]]
    out = [pts[0]]
    carry = 0.0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        seg = math.hypot(x1 - x0, y1 - y0)
        d = step - carry
        while d <= seg:
            t = d / seg
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
            d += step
        carry = seg - (d - step)
    if closed and math.hypot(out[-1][0] - out[0][0], out[-1][1] - out[0][1]) < step * 0.6:
        out.pop()
    return out


def arc(cx, cy, r, a0, a1, n=80):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def star(cx, cy, ro, ri, k=8, rot=-90):
    pts = []
    for i in range(2 * k):
        r = ro if i % 2 == 0 else ri
        a = math.radians(rot + i * 180 / k)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def circle(cx, cy, r, n=90):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def leaf_outline(side, inset):
    """Outline of one leaf (left: side=-1, right: +1), `inset` px inside its edges."""
    if side < 0:
        x_out, x_in = DX0 + inset, CX - inset
        a = arc(CX, SPRING, HALF - inset, 180, 270)
        pts = [(x_out, DBOT - inset)] + a + [(x_in, DTOP + inset + 2), (x_in, DBOT - inset)]
    else:
        x_out, x_in = DX1 - inset, CX + inset
        a = arc(CX, SPRING, HALF - inset, 270, 360)
        pts = [(x_in, DBOT - inset), (x_in, DTOP + inset + 2)] + a + [(x_out, DBOT - inset)]
    # the arc runs through the seam's x only at the top; clamp the points of the arc to the leaf
    pts = [(min(max(x, min(x_out, x_in)), max(x_out, x_in)), y) for x, y in pts]
    return pts


def horseshoe_niche(cx, top, bot, w):
    """A niche with a horseshoe head, like the doorway itself."""
    hw = w / 2
    r = hw * 1.06
    cy = top + r
    a0 = math.degrees(math.acos(-hw / r))  # where the circle meets the sides
    pts = [(cx - hw, bot), (cx - hw, cy + r * math.sin(math.radians(a0)))]
    pts += arc(cx, cy, r, a0, 540 - a0, 90)
    pts += [(cx + hw, bot)]
    return pts


def lancet(cx, top, bot, w):
    """A pointed arch (two arcs meeting at the top)."""
    hw = w / 2
    c = hw * 0.55
    R = hw + c
    h = math.sqrt(R * R - c * c)
    base = top + h
    pts = [(cx - hw, bot), (cx - hw, base)]
    a_end = math.degrees(math.atan2(-h, -c))  # from (cx + c, base) to the apex
    pts += arc(cx + c, base, R, -180, a_end, 30)
    a_start = math.degrees(math.atan2(-h, c))
    pts += arc(cx - c, base, R, a_start, 0, 30)
    pts += [(cx + hw, bot)]
    return pts


def spiral(cx, cy, r0, turns, sign):
    pts = []
    n = int(60 * turns)
    for i in range(n + 1):
        t = i / n
        a = sign * (t * turns * 2 * math.pi)
        r = r0 * (1 - 0.82 * t)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def leaf_studs(side):
    """Nail positions for one leaf."""
    lx = (DX0 + CX) / 2 if side < 0 else (CX + DX1) / 2
    studs = []
    S = 4.3
    studs += resample(leaf_outline(side, 6.5), S)
    studs += resample(leaf_outline(side, 12.5), 7.5)
    # crown motif in the arch: a small star and a fan of rays
    studs += resample(star(lx + side * 6, 258, 24, 16), 4.0, closed=True)
    studs.append((lx + side * 6, 258))
    # bands
    for y in (300, 392, 548, 640):
        x0, x1 = (DX0 + 14, CX - 14) if side < 0 else (CX + 14, DX1 - 14)
        studs += resample([(x0, y), (x1, y)], S)
    # big rosette
    studs += resample(star(lx, 346, 40, 28), S, closed=True)
    studs += resample(circle(lx, 346, 13), 4.2, closed=True)
    studs += resample(circle(lx, 346, 20), 4.4, closed=True)
    studs.append((lx, 346))
    # cusped niche with two curls
    studs += resample(horseshoe_niche(lx, 404, 538, 80), S)
    studs += resample(spiral(lx - 15, 470, 15, 1.4, 1), 4.6)
    studs += resample(spiral(lx + 15, 470, 15, 1.4, -1), 4.6)
    studs += resample([(lx, 500), (lx, 528)], 5)
    # lantern
    studs += resample(lancet(lx, 556, 632, 62), S)
    for dx in (-14, 0, 14):
        studs += resample([(lx + dx, 592 - (10 if dx == 0 else 0)), (lx + dx, 624)], 4.4)
    # lower rosette
    studs += resample(star(lx, 712, 40, 28), S, closed=True)
    studs += resample(circle(lx, 712, 13), 4.2, closed=True)
    studs += resample(circle(lx, 712, 20), 4.4, closed=True)
    studs.append((lx, 712))
    if side > 0:  # keep the knocker plate clear
        studs = [(x, y) for x, y in studs if math.hypot(x - (CX + 34), y - 486) > 18]
    return studs


def door_shape_path():
    return (
        f"M{DX0},{DBOT} L{DX0},{SPRING} A{HALF},{HALF} 0 0 1 {DX1},{SPRING} L{DX1},{DBOT} Z"
    )


def leaf_path(side):
    if side < 0:
        return f"M{DX0},{DBOT} L{DX0},{SPRING} A{HALF},{HALF} 0 0 1 {CX},{DTOP} L{CX},{DBOT} Z"
    return f"M{CX},{DBOT} L{CX},{DTOP} A{HALF},{HALF} 0 0 1 {DX1},{SPRING} L{DX1},{DBOT} Z"


DEFS = """
<defs>
  <radialGradient id="stud" cx="36%" cy="32%" r="70%">
    <stop offset="0" stop-color="#9fb2c4"/><stop offset=".28" stop-color="#3a4856"/>
    <stop offset=".7" stop-color="#10171f"/><stop offset="1" stop-color="#05080b"/>
  </radialGradient>
  <symbol id="nail" overflow="visible">
    <circle cx=".5" cy=".7" r="1.75" fill="#0b2a46" opacity=".35"/>
    <circle r="1.45" fill="url(#stud)"/>
  </symbol>
  <filter id="paint" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency=".9 .045" numOctaves="3" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .05  0 0 0 0 .2  0 0 0 0 .35  0 0 0 .55 -.18" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
  </filter>
  <filter id="wash" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .52  0 0 0 0 .48  0 0 0 .22 -.06" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
  </filter>
  <filter id="stone" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .7 -.22" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
  </filter>
  <filter id="drop" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="2.2" dy="3.2" stdDeviation="2.2" flood-color="#2a3340" flood-opacity=".3"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
  <linearGradient id="stoneG" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e6cfa4"/><stop offset=".55" stop-color="#d6b582"/><stop offset="1" stop-color="#c39d68"/>
  </linearGradient>
  <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fbfaf7"/><stop offset="1" stop-color="#eeebe4"/>
  </linearGradient>
  <linearGradient id="blueL" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#1d6fb0"/><stop offset=".25" stop-color="#2788cc"/><stop offset=".85" stop-color="#2a8fd3"/><stop offset="1" stop-color="#1e74b6"/>
  </linearGradient>
  <linearGradient id="blueR" x1="1" y1="0" x2="0" y2="0">
    <stop offset="0" stop-color="#1b69a8"/><stop offset=".25" stop-color="#2584c8"/><stop offset=".85" stop-color="#2a8fd3"/><stop offset="1" stop-color="#1e74b6"/>
  </linearGradient>
  <linearGradient id="recess" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0a2a48" stop-opacity=".42"/><stop offset=".22" stop-color="#0a2a48" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="iron" cx="40%" cy="35%" r="70%">
    <stop offset="0" stop-color="#7d7a72"/><stop offset=".5" stop-color="#2b2a27"/><stop offset="1" stop-color="#0d0d0c"/>
  </radialGradient>
</defs>
"""


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{DEFS}{body}</svg>'


def facade():
    o = []
    # whitewashed wall with the doorway cut out
    hole = door_shape_path()
    o.append(
        f'<path fill-rule="evenodd" d="M0,0 H{W} V{H} H0 Z {hole}" fill="url(#wallG)" filter="url(#wash)"/>'
    )
    # soft sun shadow cast by the flowers at the top of the wall
    o.append('<ellipse cx="80" cy="90" rx="150" ry="70" fill="#8d8a84" opacity=".16" filter="url(#soft)"/>')
    o.append('<ellipse cx="350" cy="70" rx="110" ry="60" fill="#8d8a84" opacity=".14" filter="url(#soft)"/>')
    # sandstone surround
    R = HALF + STONE
    surround = (
        f"M{DX0 - STONE},{DBOT} L{DX0 - STONE},{SPRING} A{R},{R} 0 0 1 {DX1 + STONE},{SPRING} L{DX1 + STONE},{DBOT} Z "
        + hole
    )
    o.append(f'<path d="{surround}" fill-rule="evenodd" fill="#9b8160" opacity=".35" transform="translate(2.5,3.5)" filter="url(#soft)"/>')
    o.append(f'<path d="{surround}" fill-rule="evenodd" fill="url(#stoneG)" filter="url(#stone)"/>')
    # joints: voussoirs on the arch, courses on the jambs
    j = []
    for i in range(1, 15):
        a = math.radians(180 + i * 180 / 15)
        x0, y0 = CX + HALF * math.cos(a), SPRING + HALF * math.sin(a)
        x1, y1 = CX + R * math.cos(a), SPRING + R * math.sin(a)
        j.append(f"M{x0:.1f},{y0:.1f} L{x1:.1f},{y1:.1f}")
    for k, y in enumerate(range(int(SPRING) + 40, int(DBOT), 40)):
        j.append(f"M{DX0 - STONE},{y} H{DX0}")
        j.append(f"M{DX1},{y + (20 if k % 2 else 0)} H{DX1 + STONE}")
    o.append(f'<path d="{" ".join(j)}" stroke="#8a6a43" stroke-width=".9" opacity=".55" fill="none"/>')
    # carved bead along the inner edge, light on top-left, shade bottom-right
    o.append(f'<path d="M{DX0 - 4},{DBOT} L{DX0 - 4},{SPRING} A{HALF + 4},{HALF + 4} 0 0 1 {DX1 + 4},{SPRING} L{DX1 + 4},{DBOT}" fill="none" stroke="#f1e0bd" stroke-width="1.6" opacity=".8"/>')
    o.append(f'<path d="M{DX0 - 1},{DBOT} L{DX0 - 1},{SPRING} A{HALF + 1},{HALF + 1} 0 0 1 {DX1 + 1},{SPRING} L{DX1 + 1},{DBOT}" fill="none" stroke="#7b5c37" stroke-width="1.3" opacity=".7"/>')
    o.append(f'<path d="M{DX0 - STONE + 3},{DBOT} L{DX0 - STONE + 3},{SPRING} A{R - 3},{R - 3} 0 0 1 {DX1 + STONE - 3},{SPRING} L{DX1 + STONE - 3},{DBOT}" fill="none" stroke="#a88457" stroke-width="1" opacity=".6"/>')
    # threshold step and pavement
    o.append(f'<rect x="{DX0 - STONE - 8}" y="{DBOT}" width="{DX1 - DX0 + 2 * STONE + 16}" height="16" fill="#d9c7a6" filter="url(#stone)"/>')
    o.append(f'<rect x="{DX0 - STONE - 8}" y="{DBOT}" width="{DX1 - DX0 + 2 * STONE + 16}" height="2.5" fill="#f4e8cf"/>')
    o.append(f'<rect x="0" y="{DBOT + 16}" width="{W}" height="{H - DBOT - 16}" fill="#e7e1d6" filter="url(#wash)"/>')
    o.append(f'<rect x="0" y="{DBOT + 16}" width="{W}" height="4" fill="#9c9488" opacity=".35" filter="url(#soft)"/>')
    return svg("".join(o))


def leaf(side):
    o = []
    cid = f"clip{side}"
    o.append(f'<clipPath id="{cid}"><path d="{leaf_path(side)}"/></clipPath>')
    o.append(f'<g clip-path="url(#{cid})">')
    o.append(f'<path d="{leaf_path(side)}" fill="url(#{"blueL" if side < 0 else "blueR"})" filter="url(#paint)"/>')
    # planks
    xs = range(int(DX0) + 23, int(CX), 23) if side < 0 else range(int(CX) + 23, int(DX1), 23)
    o.append("".join(f'<path d="M{x},{DTOP} V{DBOT}" stroke="#0f4f86" stroke-width=".7" opacity=".35"/>' for x in xs))
    # raised rim along the edges
    rim = leaf_outline(side, 3.2)
    o.append('<path d="M' + " L".join(f"{x:.1f},{y:.1f}" for x, y in rim) + 'Z" fill="none" stroke="#5fb0e6" stroke-width="1" opacity=".55"/>')
    # recess shade under the arch and along the seam
    o.append(f'<rect x="0" y="{DTOP}" width="{W}" height="{DBOT - DTOP}" fill="url(#recess)"/>')
    seam_x = CX - 3 if side < 0 else CX
    o.append(f'<rect x="{seam_x}" y="{DTOP}" width="3" height="{DBOT - DTOP}" fill="#0b3a63" opacity=".55"/>')
    o.append("</g>")
    # nails
    o.append("".join(f'<use href="#nail" x="{x:.2f}" y="{y:.2f}"/>' for x, y in leaf_studs(side)))
    if side > 0:
        kx, ky = CX + 34, 486
        o.append(f'<circle cx="{kx + 1}" cy="{ky + 2}" r="9" fill="#06223c" opacity=".35"/>')
        o.append(f'<circle cx="{kx}" cy="{ky}" r="8" fill="url(#iron)"/>')
        o.append(f'<circle cx="{kx}" cy="{ky}" r="3.4" fill="#1a1a18"/>')
        # ring hanging from the boss
        o.append(f'<ellipse cx="{kx + 1.4}" cy="{ky + 19}" rx="15" ry="16" fill="none" stroke="#06223c" stroke-width="4.6" opacity=".3"/>')
        o.append(f'<ellipse cx="{kx}" cy="{ky + 17}" rx="15" ry="16" fill="none" stroke="#1a1916" stroke-width="4.4"/>')
        o.append(f'<path d="M{kx - 12},{ky + 9} A15,16 0 0 1 {kx + 6},{ky + 1.6}" fill="none" stroke="#8b877d" stroke-width="1.3" opacity=".8"/>')
        # keyhole plate
        o.append(f'<ellipse cx="{kx}" cy="{ky + 62}" rx="5.5" ry="8" fill="url(#iron)"/>')
        o.append(f'<path d="M{kx},{ky + 57} a2,2 0 1 1 0.01,0 M{kx - 1},{ky + 59} h2 l1,6 h-4 z" fill="#0a0a0a"/>')
    return svg("".join(o))


# ---------------------------------------------------------------- flowers

def bezier(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        d = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def poly_d(pts):
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)


GREENS = ["#3d6b2c", "#4f7f35", "#5f913f", "#2f5a25", "#6e9c46"]


def leaf_shape(rng, x, y, ang, size, heart=False):
    c = rng.choice(GREENS)
    L, Wd = size, size * (0.55 if heart else 0.42)
    d = (
        f"M0,0 C{L * 0.25},{-Wd} {L * 0.75},{-Wd * 0.9} {L},0 C{L * 0.75},{Wd * 0.9} {L * 0.25},{Wd} 0,0 Z"
    )
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.0f})">'
        f'<path d="{d}" fill="{c}"/>'
        f'<path d="M0,0 C{L * 0.3},{-Wd * 0.5} {L * 0.6},{-Wd * 0.55} {L},0 C{L * 0.6},{-Wd * 0.2} {L * 0.3},{-Wd * 0.1} 0,0Z" fill="#ffffff" opacity=".12"/>'
        f'<path d="M{L * 0.05},0 L{L * 0.9},0" stroke="#24451b" stroke-width=".45" opacity=".6"/></g>'
    )


def jasmine(rng, x, y, s):
    rot = rng.uniform(0, 72)
    petals = "".join(
        f'<ellipse cx="0" cy="{-s * 0.55:.2f}" rx="{s * 0.26:.2f}" ry="{s * 0.55:.2f}" transform="rotate({rot + i * 72:.0f})" fill="url(#jas)"/>'
        for i in range(5)
    )
    return (
        f'<g transform="translate({x:.1f},{y:.1f})">{petals}'
        f'<circle r="{s * 0.16:.2f}" fill="#e9d98a"/><circle r="{s * 0.07:.2f}" fill="#b49a3c"/></g>'
    )


def jas_bud(rng, x, y, ang, s):
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.0f})">'
        f'<ellipse cx="{s * 0.6:.1f}" cy="0" rx="{s * 0.6:.1f}" ry="{s * 0.2:.1f}" fill="#f2dfe4"/>'
        f'<ellipse cx="{s * 0.9:.1f}" cy="0" rx="{s * 0.3:.1f}" ry="{s * 0.22:.1f}" fill="#e7bcc8"/></g>'
    )


PINKS = ["#d81b71", "#e0378a", "#c7165f", "#ea5a9e", "#b8125a"]


def bougain(rng, x, y, s):
    """One bougainvillea flower: three papery bracts with a tiny cream floret."""
    out = [f'<g transform="translate({x:.1f},{y:.1f}) rotate({rng.uniform(0, 120):.0f})">']
    for i in range(3):
        c = rng.choice(PINKS)
        out.append(
            f'<path transform="rotate({i * 120})" d="M0,0 C{-s * 0.55},{-s * 0.25} {-s * 0.6},{-s * 0.95} 0,{-s * 1.05} C{s * 0.6},{-s * 0.95} {s * 0.55},{-s * 0.25} 0,0Z" fill="{c}"/>'
            f'<path transform="rotate({i * 120})" d="M0,{-s * 0.1} Q{-s * 0.05},{-s * 0.5} 0,{-s * 0.9}" stroke="#f7a6c9" stroke-width=".4" fill="none" opacity=".8"/>'
        )
    out.append(f'<circle r="{s * 0.14:.2f}" fill="#f5ecd0"/></g>')
    return "".join(out)


def vine(rng, pts, kind, density):
    """Stem along `pts` with leaves and flowers."""
    o = [f'<path d="{poly_d(pts)}" stroke="#5b4a33" stroke-width="1.1" fill="none" stroke-linecap="round"/>']
    flowers = []
    for i in range(2, len(pts) - 1):
        x, y = pts[i]
        px, py = pts[i - 1]
        a = math.degrees(math.atan2(y - py, x - px))
        if rng.random() < density:
            o.append(leaf_shape(rng, x, y, a + rng.choice([-1, 1]) * rng.uniform(35, 80), rng.uniform(7, 11), kind == "b"))
        if rng.random() < density * (0.55 if kind == "j" else 0.38):
            # a cluster on a short spur
            sa = math.radians(a + rng.choice([-1, 1]) * rng.uniform(30, 90))
            cxp, cyp = x + 5 * math.cos(sa), y + 5 * math.sin(sa)
            n = rng.randint(2, 5) if kind == "j" else rng.randint(3, 6)
            for _ in range(n):
                fx, fy = cxp + rng.gauss(0, 4.5), cyp + rng.gauss(0, 4.5)
                if kind == "j":
                    if rng.random() < 0.25:
                        flowers.append(jas_bud(rng, fx, fy, rng.uniform(0, 360), rng.uniform(4, 6)))
                    else:
                        flowers.append(jasmine(rng, fx, fy, rng.uniform(3.6, 5.2)))
                else:
                    flowers.append(bougain(rng, fx, fy, rng.uniform(5.2, 7.2)))
    return "".join(o), flowers


def wander(rng, start, direction, length, step=4.0, curl=0.06, gravity=0.0):
    x, y = start
    a = math.radians(direction)
    pts = [(x, y)]
    da = 0.0
    for _ in range(int(length / step)):
        da = da * 0.85 + rng.gauss(0, curl)
        a += da
        # pull the heading toward straight down
        a += gravity * math.sin(math.pi / 2 - a)
        x += step * math.cos(a)
        y += step * math.sin(a)
        pts.append((x, y))
    return pts


def front():
    rng = random.Random(1212)
    stems, flowers, leaves_bg = [], [], []
    o = [
        '<defs><radialGradient id="jas" cx="50%" cy="85%" r="80%">'
        '<stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#ece8ec"/></radialGradient></defs>'
    ]
    # imposts: the little carved blocks where the arch starts (in front of the leaves)
    for x in (DX0 - STONE, DX1 - 4):
        o.append(f'<rect x="{x}" y="{SPRING - 7}" width="{STONE + 4}" height="14" fill="url(#stoneG)" filter="url(#stone)"/>')
        o.append(f'<rect x="{x}" y="{SPRING - 7}" width="{STONE + 4}" height="2" fill="#f3e2c0"/>')
        o.append(f'<rect x="{x}" y="{SPRING + 5}" width="{STONE + 4}" height="2" fill="#8a6a43" opacity=".6"/>')

    # jasmine: from the top-left corner, over the arch and down the left jamb
    J = []
    J.append(bezier((-10, 40), (60, 60), (120, 110), (175, 150), 60))
    J.append(bezier((-10, 90), (40, 120), (70, 170), (60, 260), 60))
    J.append(bezier((-5, 150), (30, 210), (20, 300), (45, 430), 70))
    J.append(bezier((20, 60), (70, 140), (95, 175), (120, 230), 50))
    J.append(bezier((-10, 250), (25, 300), (10, 380), (30, 470), 60))
    J.append(bezier((60, 0), (100, 40), (150, 70), (205, 95), 50))
    for i in range(10):
        p = rng.choice(J[:6])
        k = rng.randint(5, len(p) - 10)
        J.append(wander(rng, p[k], rng.uniform(40, 110), rng.uniform(40, 90), 4, 0.08, 0.05))
    for p in J:
        s, f = vine(rng, p, "j", 0.5)
        stems.append(s)
        flowers += f

    # bougainvillea: from the top-right corner, over the right of the arch and down the right jamb
    B = []
    B.append(bezier((400, 20), (340, 50), (300, 80), (250, 130), 55))
    B.append(bezier((400, 70), (360, 120), (370, 180), (352, 260), 55))
    B.append(bezier((395, 150), (372, 220), (390, 290), (365, 370), 55))
    B.append(bezier((330, 0), (300, 40), (270, 60), (230, 70), 40))
    for i in range(9):
        p = rng.choice(B[:4])
        k = rng.randint(5, len(p) - 8)
        B.append(wander(rng, p[k], rng.uniform(70, 160), rng.uniform(30, 70), 4, 0.08, 0.05))
    for p in B:
        s, f = vine(rng, p, "b", 0.75)
        stems.append(s)
        flowers += f

    o.append('<g filter="url(#drop)">' + "".join(stems) + "".join(flowers) + "</g>")
    return svg("".join(o))


def main():
    os.makedirs(OUT, exist_ok=True)
    layers = {"facade": facade(), "door-l": leaf(-1), "door-r": leaf(1), "front": front()}
    for k, v in layers.items():
        with open(f"{OUT}/{k}.svg", "w") as fh:
            fh.write(v)
    # a preview with everything stacked
    stack = "".join(
        v.replace(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">', "<g>").replace("</svg>", "</g>")
        for v in layers.values()
    )
    with open(f"{OUT}/all.svg", "w") as fh:
        fh.write(svg(stack))
    print("door: left", DX0 / W, "top", DTOP / H, "width", (DX1 - DX0) / W, "height", (DBOT - DTOP) / H)


if __name__ == "__main__":
    main()
