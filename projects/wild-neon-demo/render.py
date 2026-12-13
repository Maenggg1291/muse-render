#!/usr/bin/env python3
"""
Wild & Curious — Longform Wildlife Opening (63.0s, 1280x720, 24fps)
Pure local Python 3 + Pillow + ffmpeg subprocess renderer.
Style: Polished flat 2.5D "Tall Tale / Deep Dive" golden-hour savanna animation.
"""

import argparse
import math
import multiprocessing as mp
import os
import random
import subprocess
from typing import Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

# ---------------------------------------------------------------------------
# Constants & Palette
# ---------------------------------------------------------------------------
WIDTH = 1280
HEIGHT = 720
FPS = 24
DURATION = 63.0
TOTAL_FRAMES = int(round(DURATION * FPS))  # 1512 exact frames
MASTER_SEED = 20261213

# Golden-hour savanna palette
SKY_STOPS = [
    (0.00, (28, 18, 46)),
    (0.20, (84, 32, 58)),
    (0.44, (176, 66, 38)),
    (0.68, (232, 128, 44)),
    (0.86, (249, 194, 86)),
    (1.00, (253, 222, 134)),
]

# Leopard colors
LEO_BASE = (218, 148, 54, 255)
LEO_LIGHT = (244, 190, 96, 255)
LEO_RIM = (255, 224, 140, 255)
LEO_DARK = (160, 96, 32, 255)
LEO_FAR = (142, 84, 28, 255)
LEO_BELLY = (244, 226, 190, 255)
LEO_SPOT = (36, 20, 10, 255)
LEO_SPOT_CORE = (172, 102, 32, 255)
LEO_NOSE = (182, 96, 86, 255)
LEO_EYE = (122, 220, 74, 255)
LEO_EYE_BRIGHT = (184, 246, 118, 255)
LEO_MOUTH = (102, 24, 32, 255)
LEO_TONGUE = (196, 84, 92, 255)
LEO_FANG = (250, 246, 236, 255)

# Honey Badger colors
HB_BLACK = (26, 26, 32, 255)
HB_BLACK_HI = (48, 49, 60, 255)
HB_BLACK_DEEP = (13, 13, 17, 255)
HB_MANTLE = (212, 217, 224, 255)
HB_MANTLE_HI = (240, 243, 248, 255)
HB_MANTLE_EDGE = (247, 249, 252, 255)
HB_MANTLE_SHADE = (150, 158, 170, 255)
HB_FOLD_DARK = (86, 94, 106, 255)
HB_CLAW = (238, 228, 204, 255)
HB_CLAW_BASE = (192, 178, 152, 255)
HB_MOUTH = (108, 24, 34, 255)
HB_TONGUE = (198, 86, 96, 255)
HB_FANG = (252, 248, 240, 255)


# ---------------------------------------------------------------------------
# Math & Easing Helpers
# ---------------------------------------------------------------------------
def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 0.0 if x < edge0 else 1.0
    t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smootherstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 0.0 if x < edge0 else 1.0
    t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def ease_out_cubic(t: float) -> float:
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(t: float) -> float:
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


def lerp_color(c0: Sequence[int], c1: Sequence[int], t: float) -> Tuple[int, ...]:
    t = clamp(t)
    return tuple(int(round(a + (b - a) * t)) for a, b in zip(c0, c1))


def quad_bezier(
    p0: Tuple[float, float],
    p1: Tuple[float, float],
    p2: Tuple[float, float],
    steps: int = 12,
) -> List[Tuple[float, float]]:
    pts = []
    for i in range(steps + 1):
        u = i / steps
        inv = 1.0 - u
        x = inv * inv * p0[0] + 2.0 * inv * u * p1[0] + u * u * p2[0]
        y = inv * inv * p0[1] + 2.0 * inv * u * p1[1] + u * u * p2[1]
        pts.append((x, y))
    return pts


def catmull_rom_chain(
    points: Sequence[Tuple[float, float]],
    steps_per_seg: int = 8,
    closed: bool = False,
) -> List[Tuple[float, float]]:
    n = len(points)
    if n < 3:
        return list(points)
    out: List[Tuple[float, float]] = []
    if closed:
        pts = list(points)
        seg_count = n
    else:
        pts = [points[0]] + list(points) + [points[-1]]
        seg_count = n - 1
    for i in range(seg_count):
        if closed:
            p0 = pts[(i - 1) % n]
            p1 = pts[i % n]
            p2 = pts[(i + 1) % n]
            p3 = pts[(i + 2) % n]
        else:
            p0, p1, p2, p3 = pts[i], pts[i + 1], pts[i + 2], pts[i + 3]
        for s in range(steps_per_seg):
            t = s / steps_per_seg
            t2 = t * t
            t3 = t2 * t
            x = 0.5 * (
                (2 * p1[0])
                + (-p0[0] + p2[0]) * t
                + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
            )
            y = 0.5 * (
                (2 * p1[1])
                + (-p0[1] + p2[1]) * t
                + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
            )
            out.append((x, y))
    if not closed:
        out.append(points[-1])
    return out


def thick_ribbon(
    spine: Sequence[Tuple[float, float]],
    widths: Sequence[float],
) -> List[Tuple[float, float]]:
    """Build a closed polygon around a polyline with per-point half-widths."""
    n = len(spine)
    left: List[Tuple[float, float]] = []
    right: List[Tuple[float, float]] = []
    for i in range(n):
        if i == 0:
            dx = spine[1][0] - spine[0][0]
            dy = spine[1][1] - spine[0][1]
        elif i == n - 1:
            dx = spine[-1][0] - spine[-2][0]
            dy = spine[-1][1] - spine[-2][1]
        else:
            dx = spine[i + 1][0] - spine[i - 1][0]
            dy = spine[i + 1][1] - spine[i - 1][1]
        length = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / length, dx / length
        w = widths[i]
        left.append((spine[i][0] + nx * w, spine[i][1] + ny * w))
        right.append((spine[i][0] - nx * w, spine[i][1] - ny * w))
    return left + list(reversed(right))


def draw_ellipse_rot(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    angle_deg: float,
    fill: Tuple[int, ...],
    outline: Optional[Tuple[int, ...]] = None,
    width: int = 1,
    steps: int = 24,
) -> None:
    rad = math.radians(angle_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    pts = []
    for i in range(steps):
        a = (2.0 * math.pi * i) / steps
        lx = math.cos(a) * rx
        ly = math.sin(a) * ry
        pts.append((cx + lx * ca - ly * sa, cy + lx * sa + ly * ca))
    draw.polygon(pts, fill=fill, outline=outline)
    if outline and width > 1:
        draw.line(pts + [pts[0]], fill=outline, width=width)


def draw_soft_shadow(
    canvas: Image.Image,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    alpha: int = 120,
) -> None:
    """Alpha-composite a soft layered ground shadow without corrupting canvas alpha."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    rx = (x1 - x0) * 0.5
    ry = (y1 - y0) * 0.5
    # Concentric soft falloff rings
    for scale, frac in [(1.12, 0.25), (1.0, 0.45), (0.82, 0.72), (0.60, 1.0)]:
        a = int(alpha * frac)
        od.ellipse((cx - rx * scale, cy - ry * scale, cx + rx * scale, cy + ry * scale), fill=(22, 10, 8, a))
    canvas.alpha_composite(ov)


# ---------------------------------------------------------------------------
# Font Discovery & Cached Assets (per process)
# ---------------------------------------------------------------------------
_CACHE: Dict[str, object] = {}


def find_bold_font_path() -> Optional[str]:
    if "font_path" in _CACHE:
        return _CACHE["font_path"]  # type: ignore[return-value]

    candidates: List[str] = []
    try:
        res = subprocess.run(
            ["fc-match", "-f", "%{file}", "sans:bold"],
            capture_output=True,
            text=True,
            timeout=2.0,
            check=False,
        )
        p = res.stdout.strip()
        if p and os.path.isfile(p):
            candidates.append(p)
    except Exception:
        pass

    candidates.extend(
        [
            "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
            "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/opentype/noto/NotoSans-Bold.ttf",
        ]
    )

    found = None
    for path in candidates:
        if os.path.isfile(path):
            try:
                ImageFont.truetype(path, 24)
                found = path
                break
            except Exception:
                continue

    _CACHE["font_path"] = found
    return found


def get_font(size: int) -> Optional[ImageFont.FreeTypeFont]:
    key = f"font_{size}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]
    path = find_bold_font_path()
    if not path:
        _CACHE[key] = None
        return None
    try:
        f = ImageFont.truetype(path, size)
    except Exception:
        f = None
    _CACHE[key] = f
    return f


# ---------------------------------------------------------------------------
# Precomputed Environment Layers (Sky, Sun, Vignette, Film Grain, Acacia)
# ---------------------------------------------------------------------------
def get_sky_image(dramatic: bool = False) -> Image.Image:
    key = "sky_dramatic" if dramatic else "sky_std"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    stops = (
        [
            (0.00, (18, 10, 32)),
            (0.22, (76, 20, 44)),
            (0.46, (182, 50, 26)),
            (0.70, (240, 122, 34)),
            (0.88, (254, 194, 74)),
            (1.00, (255, 224, 124)),
        ]
        if dramatic
        else SKY_STOPS
    )

    strip = Image.new("RGBA", (1, HEIGHT))
    px = strip.load()
    for y in range(HEIGHT):
        u = y / (HEIGHT - 1)
        c = stops[-1][1]
        for idx in range(len(stops) - 1):
            u0, c0 = stops[idx]
            u1, c1 = stops[idx + 1]
            if u0 <= u <= u1:
                c = lerp_color(c0, c1, (u - u0) / (u1 - u0))
                break
        px[0, y] = (c[0], c[1], c[2], 255)
    img = strip.resize((WIDTH, HEIGHT), Image.Resampling.BILINEAR)
    _CACHE[key] = img
    return img


def get_sun_sprite(radius: int = 130, dramatic: bool = False) -> Image.Image:
    key = f"sun_{radius}_{dramatic}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    size = radius * 6
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx = cy = size // 2

    halo_layers = [
        (radius * 2.8, (248, 120, 34, 24)),
        (radius * 2.2, (252, 150, 44, 38)),
        (radius * 1.7, (255, 184, 68, 56)),
        (radius * 1.32, (255, 212, 104, 86)),
        (radius * 1.12, (255, 232, 146, 130)),
    ]
    if dramatic:
        halo_layers = [
            (radius * 2.9, (255, 100, 26, 36)),
            (radius * 2.3, (255, 144, 40, 52)),
            (radius * 1.75, (255, 186, 66, 72)),
            (radius * 1.35, (255, 218, 108, 106)),
            (radius * 1.12, (255, 238, 156, 150)),
        ]
    for r, col in halo_layers:
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)

    img = img.filter(ImageFilter.GaussianBlur(radius=max(10, radius // 6)))

    # Smooth softly-glowing sun disc (no harsh outline ring)
    disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    dd = ImageDraw.Draw(disc)
    dd.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(255, 236, 166, 240))
    ir = int(radius * 0.84)
    dd.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=(255, 247, 208, 220))
    disc = disc.filter(ImageFilter.GaussianBlur(radius=3.5))
    img.alpha_composite(disc)

    _CACHE[key] = img
    return img


def get_vignette() -> Image.Image:
    if "vignette" in _CACHE:
        return _CACHE["vignette"]  # type: ignore[return-value]

    vw, vh = WIDTH // 4, HEIGHT // 4
    vig = Image.new("RGBA", (vw, vh), (0, 0, 0, 0))
    px = vig.load()
    cx, cy = vw * 0.5, vh * 0.48
    for y in range(vh):
        dy = (y - cy) / (vh * 0.56)
        for x in range(vw):
            dx = (x - cx) / (vw * 0.58)
            d = math.hypot(dx, dy)
            a = smoothstep(0.70, 1.42, d)
            alpha = int(clamp(a * 138.0, 0, 155))
            px[x, y] = (14, 7, 12, alpha)
    vig = vig.resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC)
    _CACHE["vignette"] = vig
    return vig


def get_grain_bank() -> List[Image.Image]:
    if "grain_bank" in _CACHE:
        return _CACHE["grain_bank"]  # type: ignore[return-value]

    # Fine 1x1 pixel film grain generated on a 256x256 tile and tiled cleanly to 1280x720
    bank: List[Image.Image] = []
    tw, th = 256, 256
    for k in range(6):
        rng = random.Random(MASTER_SEED + 700 + k * 37)
        vals = bytearray(tw * th * 4)
        idx = 0
        for _ in range(tw * th):
            v = rng.randint(0, 255)
            if v > 152:
                vals[idx] = 255
                vals[idx + 1] = 242
                vals[idx + 2] = 220
                vals[idx + 3] = 7
            elif v < 104:
                vals[idx] = 16
                vals[idx + 1] = 10
                vals[idx + 2] = 8
                vals[idx + 3] = 7
            else:
                vals[idx + 3] = 0
            idx += 4
        tile = Image.frombytes("RGBA", (tw, th), bytes(vals))
        full = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        for ty in range(0, HEIGHT, th):
            for tx in range(0, WIDTH, tw):
                full.paste(tile, (tx, ty))
        bank.append(full)

    _CACHE["grain_bank"] = bank
    return bank


def get_acacia_sprite(scale: float = 1.0, flip: bool = False) -> Image.Image:
    key = f"acacia_{round(scale, 3)}_{flip}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    bw, bh = int(round(520 * scale)), int(round(440 * scale))
    ss = 2
    img = Image.new("RGBA", (bw * ss, bh * ss), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = scale * ss

    def p(x: float, y: float) -> Tuple[float, float]:
        return (x * s, y * s)

    dark = (26, 13, 11, 255)
    rim = (218, 122, 44, 185)

    trunk_spine = catmull_rom_chain(
        [p(255, 435), p(252, 370), p(262, 295), p(252, 225), p(246, 178)], 6
    )
    trunk_w = [
        lerp(24 * s, 9 * s, i / max(1, len(trunk_spine) - 1))
        for i in range(len(trunk_spine))
    ]
    trunk_poly = thick_ribbon(trunk_spine, trunk_w)
    draw.polygon([(x - 2 * s, y) for x, y in trunk_poly], fill=rim)
    draw.polygon(trunk_poly, fill=dark)
    draw.polygon([p(222, 438), p(240, 412), p(270, 410), p(296, 438)], fill=dark)

    branches = [
        ([p(254, 240), p(205, 198), p(145, 165), p(98, 152)], 8.5, 3.0),
        ([p(256, 222), p(225, 172), p(190, 145)], 7.0, 2.8),
        ([p(252, 212), p(286, 174), p(345, 144), p(406, 134)], 8.5, 3.0),
        ([p(258, 248), p(318, 214), p(385, 188), p(438, 182)], 6.5, 2.5),
        ([p(248, 185), p(265, 138), p(288, 114)], 6.0, 2.5),
        ([p(178, 184), p(154, 152), p(135, 138)], 4.5, 2.0),
        ([p(330, 152), p(352, 126), p(372, 116)], 4.5, 2.0),
    ]
    for pts, w0, w1 in branches:
        ch = catmull_rom_chain(pts, 6)
        ws = [lerp(w0 * s, w1 * s, i / max(1, len(ch) - 1)) for i in range(len(ch))]
        poly = thick_ribbon(ch, ws)
        draw.polygon([(x - 1.5 * s, y - 1.0 * s) for x, y in poly], fill=rim)
        draw.polygon(poly, fill=dark)

    pads = [
        (260, 112, 150, 28),
        (132, 148, 108, 24),
        (378, 132, 118, 24),
        (428, 178, 72, 18),
        (210, 136, 94, 22),
        (312, 118, 92, 20),
        (82, 156, 56, 15),
    ]
    for cx, cy, rx, ry in pads:
        draw.ellipse(
            ((cx - rx) * s, (cy - ry + 2.5) * s, (cx + rx) * s, (cy + ry + 3.5) * s),
            fill=(196, 104, 38, 120),
        )
    rng = random.Random(MASTER_SEED + 42)
    for cx, cy, rx, ry in pads:
        draw.ellipse(
            ((cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry * 0.82) * s),
            fill=dark,
        )
        for _ in range(18):
            ang = rng.uniform(0, math.tau)
            dist = rng.uniform(0.35, 0.98)
            tx = cx + math.cos(ang) * rx * dist
            ty = cy + math.sin(ang) * ry * 0.72 * dist
            tr = rng.uniform(8, 20)
            draw.ellipse(
                ((tx - tr) * s, (ty - tr * 0.55) * s, (tx + tr) * s, (ty + tr * 0.55) * s),
                fill=dark,
            )

    out = img.resize((bw, bh), Image.Resampling.LANCZOS)
    if flip:
        out = out.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    _CACHE[key] = out
    return out


# ---------------------------------------------------------------------------
# Savanna Background & Parallax Layers (Strictly Opaque Canvas + Proper Alpha Blend)
# ---------------------------------------------------------------------------
def draw_savanna_backdrop(
    canvas: Image.Image,
    cam_pan_x: float = 0.0,
    horizon_y: float = 470.0,
    sun_pos: Tuple[float, float] = (640.0, 395.0),
    sun_radius: int = 126,
    dramatic: bool = False,
    acacia_specs: Optional[List[Tuple[float, float, float, bool]]] = None,
) -> None:
    """Compose golden-hour sky, sun, layered hills, acacia trees, and savanna ground."""
    sky = get_sky_image(dramatic=dramatic)
    canvas.paste(sky, (0, 0))

    sun = get_sun_sprite(radius=sun_radius, dramatic=dramatic)
    sx = int(round(sun_pos[0] - cam_pan_x * 0.05 - sun.width / 2))
    sy = int(round(sun_pos[1] - sun.height / 2))
    canvas.alpha_composite(sun, (sx, sy))

    # Draw translucent horizon haze via RGBA overlay (never corrupts canvas alpha!)
    haze = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(haze)
    for i in range(6):
        alpha = 20 - i * 3
        y0 = int(horizon_y - 44 + i * 9)
        hdraw.rectangle((0, y0, WIDTH, y0 + 24), fill=(255, 206, 118, alpha))
    canvas.alpha_composite(haze)

    # Hills overlay (opaque fills + translucent sunlit ridge rims)
    hills = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(hills)

    # Layer 1: Distant purple-terracotta mountain ridge (0.12x parallax)
    px1 = -cam_pan_x * 0.12
    far_pts = [
        (-160 + px1, horizon_y + 12),
        (-60 + px1, horizon_y - 44),
        (110 + px1, horizon_y - 68),
        (260 + px1, horizon_y - 38),
        (430 + px1, horizon_y - 78),
        (610 + px1, horizon_y - 54),
        (780 + px1, horizon_y - 84),
        (960 + px1, horizon_y - 46),
        (1150 + px1, horizon_y - 74),
        (1380 + px1, horizon_y - 42),
        (1520 + px1, horizon_y + 12),
    ]
    far_curve = catmull_rom_chain(far_pts, 6)
    draw.polygon([(-200, HEIGHT)] + far_curve + [(WIDTH + 200, HEIGHT)], fill=(116, 52, 54, 255))
    draw.line(far_curve, fill=(218, 122, 68, 150), width=2)

    # Layer 2: Mid savanna rolling hills (0.26x parallax)
    px2 = -cam_pan_x * 0.26
    mid_pts = [
        (-180 + px2, horizon_y + 18),
        (-20 + px2, horizon_y - 26),
        (170 + px2, horizon_y - 42),
        (310 + px2, horizon_y - 18),
        (500 + px2, horizon_y - 30),
        (680 + px2, horizon_y - 12),
        (860 + px2, horizon_y - 36),
        (1020 + px2, horizon_y - 40),
        (1160 + px2, horizon_y - 22),
        (1460 + px2, horizon_y + 16),
    ]
    mid_curve = catmull_rom_chain(mid_pts, 6)
    draw.polygon([(-200, HEIGHT)] + mid_curve + [(WIDTH + 200, HEIGHT)], fill=(84, 38, 34, 255))
    draw.line(mid_curve, fill=(182, 96, 48, 160), width=2)

    # Layer 3: Near dark scrub ridge right at horizon (0.42x parallax)
    px3 = -cam_pan_x * 0.42
    near_pts = [
        (-180 + px3, horizon_y + 22),
        (80 + px3, horizon_y - 4),
        (340 + px3, horizon_y + 6),
        (640 + px3, horizon_y - 6),
        (940 + px3, horizon_y + 5),
        (1240 + px3, horizon_y - 8),
        (1500 + px3, horizon_y + 18),
    ]
    near_curve = catmull_rom_chain(near_pts, 5)
    draw.polygon([(-200, HEIGHT)] + near_curve + [(WIDTH + 200, HEIGHT)], fill=(58, 28, 22, 255))
    canvas.alpha_composite(hills)

    # Acacia silhouettes
    if acacia_specs is None:
        acacia_specs = [(170, horizon_y - 115, 0.56, False), (1035, horizon_y - 135, 0.68, True)]
    for ax, ay, ascale, aflip in acacia_specs:
        tree = get_acacia_sprite(scale=ascale, flip=aflip)
        tx = int(round(ax - cam_pan_x * (0.48 if ascale < 0.8 else 0.78) - tree.width / 2))
        ty = int(round(ay))
        canvas.alpha_composite(tree, (tx, ty))

    # Savanna ground plane with warm golden-hour depth gradient
    gy0 = int(horizon_y + 6)
    ground_h = HEIGHT - gy0
    if ground_h > 0:
        gstrip = Image.new("RGBA", (1, ground_h))
        gpx = gstrip.load()
        for y in range(ground_h):
            u = y / max(1, ground_h - 1)
            if u < 0.35:
                c = lerp_color((122, 68, 30), (92, 50, 22), u / 0.35)
            elif u < 0.75:
                c = lerp_color((92, 50, 22), (56, 28, 14), (u - 0.35) / 0.40)
            else:
                c = lerp_color((56, 28, 14), (30, 15, 9), (u - 0.75) / 0.25)
            gpx[0, y] = (c[0], c[1], c[2], 255)
        gimg = gstrip.resize((WIDTH, ground_h), Image.Resampling.BILINEAR)
        canvas.alpha_composite(gimg, (0, gy0))

        # Subtle sunlit golden savanna ground patches properly alpha-composited on tight ground crop!
        patches = Image.new("RGBA", (WIDTH, ground_h), (0, 0, 0, 0))
        pdraw = ImageDraw.Draw(patches)
        pxg = -cam_pan_x * 0.85
        for idx, (rx, ry, rw, rh, alpha) in enumerate(
            [
                (280, 28, 340, 18, 42),
                (790, 46, 440, 22, 46),
                (540, 92, 560, 26, 36),
                (190, 135, 380, 22, 26),
                (970, 128, 390, 24, 28),
            ]
        ):
            ox = rx + pxg * (0.65 + idx * 0.08)
            pdraw.ellipse((ox - rw, ry - rh, ox + rw, ry + rh), fill=(232, 152, 64, alpha))
        patches = patches.filter(ImageFilter.GaussianBlur(radius=5))
        canvas.alpha_composite(patches, (0, gy0))


def draw_grass_layer(
    canvas: Image.Image,
    t: float,
    cam_pan_x: float = 0.0,
    layer: str = "foreground",
    shake_intensity: float = 0.0,
    center_gap: bool = False,
) -> None:
    """Swaying savanna tall grass blades with parallax and backlit golden rims."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    if layer == "midground":
        rng = random.Random(MASTER_SEED + 101)
        count = 56
        parallax = 0.72
        base_y_range = (485, 540)
        h_range = (28, 62)
        col_main = (94, 52, 22, 215)
        col_rim = (206, 134, 50, 165)
    else:
        rng = random.Random(MASTER_SEED + 202)
        count = 76
        parallax = 1.32
        base_y_range = (698, 742)
        h_range = (58, 140)
        col_main = (20, 10, 8, 246)
        col_rim = (218, 132, 44, 175)

    for i in range(count):
        bx = rng.uniform(-120, WIDTH + 120) - cam_pan_x * parallax
        if center_gap and 280 < bx < WIDTH - 280:
            if i % 2 == 0:
                continue
            h_scale = 0.54
        else:
            h_scale = 1.0

        by = rng.uniform(*base_y_range)
        bh = rng.uniform(*h_range) * h_scale
        lean = rng.uniform(-22, 22)
        bw = rng.uniform(3.2, 6.8) if layer == "foreground" else rng.uniform(2.0, 4.0)
        freq = rng.uniform(1.2, 2.5)
        phase = rng.uniform(0, math.tau)
        sway = math.sin(t * freq + phase) * (9.0 + shake_intensity * 18.0)
        if shake_intensity > 0.05:
            sway += math.sin(t * 17.0 + phase * 3.1) * shake_intensity * 11.0

        tip_x = bx + lean + sway
        tip_y = by - bh
        mid_x = bx + (lean + sway) * 0.42
        mid_y = by - bh * 0.52

        blade = [
            (bx - bw, by),
            (mid_x - bw * 0.48, mid_y),
            (tip_x, tip_y),
            (mid_x + bw * 0.48, mid_y),
            (bx + bw, by),
        ]
        if i % 5 in (0, 2):
            draw.polygon([(x - 1.6, y) for x, y in blade], fill=col_rim)
        draw.polygon(blade, fill=col_main)

    canvas.alpha_composite(ov)


def draw_dust_particles(
    canvas: Image.Image,
    t: float,
    cam_pan_x: float = 0.0,
    density: int = 44,
    drift_speed: float = 1.0,
    golden_boost: float = 1.0,
    avoid_zones: Optional[List[Tuple[float, float, float, float]]] = None,
) -> None:
    """Fine sunlit atmospheric dust motes, properly alpha-composited."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + 303)
    for _ in range(density):
        x0 = rng.uniform(0, WIDTH)
        y0 = rng.uniform(70, HEIGHT - 50)
        vx = rng.uniform(-24, -6) * drift_speed
        vy = rng.uniform(-10, 4) * drift_speed
        r = rng.uniform(1.1, 2.7)
        phase = rng.uniform(0, math.tau)
        depth = rng.uniform(0.4, 1.3)

        x = (x0 + vx * t - cam_pan_x * depth) % (WIDTH + 60) - 30
        y = (y0 + vy * t + math.sin(t * 1.4 + phase) * 9.0) % (HEIGHT - 40) + 20

        if avoid_zones:
            skip = False
            for ax0, ay0, ax1, ay1 in avoid_zones:
                if ax0 <= x <= ax1 and ay0 <= y <= ay1:
                    skip = True
                    break
            if skip:
                continue

        twinkle = 0.50 + 0.50 * math.sin(t * 2.2 + phase)
        alpha = int(clamp((48 + 105 * twinkle) * golden_boost, 16, 195))

        # Soft halo + fine golden pinpoint core
        draw.ellipse(
            (x - r * 2.4, y - r * 2.4, x + r * 2.4, y + r * 2.4),
            fill=(255, 200, 96, alpha // 4),
        )
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 232, 160, alpha))

    canvas.alpha_composite(ov)


def draw_dust_puff_cloud(
    canvas: Image.Image,
    cx: float,
    cy: float,
    t_local: float,
    seed: int = 1,
    scale: float = 1.0,
    intensity: float = 1.0,
) -> None:
    """Soft, sunlit billowing savanna dust puffs properly alpha-composited & softly blurred."""
    if intensity <= 0.01:
        return
    # Draw onto a tight bounding box so Gaussian blur is blazing fast!
    pad = int(210 * scale)
    x0 = max(0, int(cx - pad))
    y0 = max(0, int(cy - pad))
    x1 = min(WIDTH, int(cx + pad))
    y1 = min(HEIGHT, int(cy + pad * 0.7))
    bw, bh = x1 - x0, y1 - y0
    if bw <= 4 or bh <= 4:
        return

    ov = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + 500 + seed * 17)
    for _ in range(18):
        ang = rng.uniform(-math.pi * 0.92, -math.pi * 0.08)
        spd = rng.uniform(24, 118) * scale
        life_off = rng.uniform(0.0, 1.5)
        age = (t_local + life_off) % 1.65
        u = age / 1.65
        px = (cx - x0) + math.cos(ang) * spd * ease_out_cubic(u) + rng.uniform(-34, 34) * scale
        py = (cy - y0) + math.sin(ang) * spd * 0.52 * ease_out_cubic(u) + rng.uniform(-10, 14) * scale
        rad = lerp(14, 52, u) * scale * rng.uniform(0.65, 1.25)
        alpha = int(clamp(math.sin(u * math.pi) * 105 * intensity, 0, 145))
        col = lerp_color((248, 194, 112), (176, 108, 52), u)
        draw.ellipse((px - rad, py - rad * 0.74, px + rad, py + rad * 0.74), fill=(col[0], col[1], col[2], alpha))

    ov = ov.filter(ImageFilter.GaussianBlur(radius=5))
    canvas.alpha_composite(ov, (x0, y0))


# ---------------------------------------------------------------------------
# 3x Supersampled Vector Animal Sprites: LEOPARD
# ---------------------------------------------------------------------------
def _draw_rosettes_clipped(
    base_img: Image.Image,
    mask_img: Image.Image,
    spots_canvas_px: Sequence[Tuple[float, float, float, bool]],
    seed: int,
) -> None:
    """Draw authentic leopard rosettes (already in pixel coords) clipped cleanly to mask_img."""
    spot_layer = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(spot_layer)
    rng = random.Random(MASTER_SEED + 900 + seed)

    for x, y, r, is_rosette in spots_canvas_px:
        if not is_rosette:
            rx = r * rng.uniform(0.85, 1.18)
            ry = r * rng.uniform(0.75, 1.05)
            draw_ellipse_rot(sdraw, x, y, rx, ry, rng.uniform(-35, 35), LEO_SPOT, steps=14)
        else:
            # Authentic leopard rosette: warm tawny center surrounded by 3-4 dark crescent petals
            draw_ellipse_rot(
                sdraw, x, y, r * 0.62, r * 0.54, rng.uniform(-30, 30), LEO_SPOT_CORE, steps=12
            )
            petals = rng.choice([3, 4])
            base_ang = rng.uniform(0, math.tau)
            for p_idx in range(petals):
                a = base_ang + p_idx * (math.tau / petals) + rng.uniform(-0.24, 0.24)
                px = x + math.cos(a) * r * 0.72
                py = y + math.sin(a) * r * 0.64
                prx = r * rng.uniform(0.44, 0.58)
                pry = r * rng.uniform(0.25, 0.35)
                draw_ellipse_rot(
                    sdraw,
                    px,
                    py,
                    prx,
                    pry,
                    math.degrees(a) + 90.0,
                    LEO_SPOT,
                    steps=12,
                )

    r_ch, g_ch, b_ch, a_ch = spot_layer.split()
    clipped_a = ImageChops.multiply(a_ch, mask_img)
    spot_layer = Image.merge("RGBA", (r_ch, g_ch, b_ch, clipped_a))
    base_img.alpha_composite(spot_layer)


def _draw_leopard_head_detail(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    s: float,
    facing_left: bool = True,
    jaw_open: float = 0.0,
    head_rot: float = 0.0,
    snarl: float = 0.0,
    ear_back: float = 0.0,
    glint_shift: float = 0.0,
) -> None:
    """Detailed vector leopard head with rounded ears, green slit eye, nose, whiskers, fangs."""
    fx = -1.0 if facing_left else 1.0
    rad = math.radians(head_rot)
    ca, sa = math.cos(rad), math.sin(rad)

    def pt(lx: float, ly: float) -> Tuple[float, float]:
        x = lx * fx
        y = ly
        rx = x * ca - y * sa
        ry = x * sa + y * ca
        return (cx + rx * s, cy + ry * s)

    def poly(coords: Sequence[Tuple[float, float]], fill: Tuple[int, ...]) -> None:
        draw.polygon([pt(x, y) for x, y in coords], fill=fill)

    eb = ear_back * 10.0
    # Far ear
    poly(
        catmull_rom_chain(
            [(-10 - eb, -28), (-22 - eb, -48), (-8 - eb, -54), (6 - eb, -38)], 5, closed=True
        ),
        LEO_DARK,
    )

    # Lower jaw
    j_drop = jaw_open * 24.0
    if jaw_open > 0.05:
        poly(
            [(10, 4), (44, 2), (52, 10 + j_drop * 0.35), (38, 22 + j_drop), (6, 18 + j_drop * 0.55)],
            LEO_MOUTH,
        )
        poly(
            catmull_rom_chain(
                [(14, 15 + j_drop * 0.4), (30, 12 + j_drop * 0.5), (42, 16 + j_drop * 0.72), (24, 21 + j_drop * 0.65)],
                4,
                closed=True,
            ),
            LEO_TONGUE,
        )

    jaw_pts = catmull_rom_chain(
        [
            (-8, 12),
            (10, 22 + j_drop * 0.35),
            (36, 22 + j_drop),
            (46, 15 + j_drop * 0.92),
            (34, 11 + j_drop * 0.78),
            (8, 10 + j_drop * 0.2),
        ],
        5,
        closed=True,
    )
    poly(jaw_pts, LEO_BELLY)
    poly([(26, 13 + j_drop * 0.78), (45, 14 + j_drop * 0.92), (42, 18 + j_drop * 0.95), (24, 17 + j_drop * 0.76)], LEO_SPOT)

    # Main skull & sculpted feline muzzle
    skull = catmull_rom_chain(
        [
            (-36, -12),
            (-26, -34),
            (-2, -36),
            (22, -25),
            (42, -14 - snarl * 2.5),
            (54, -4 - snarl * 2.0),
            (53, 8 - snarl * 1.5),
            (36, 11 - snarl * 2.0),
            (16, 12),
            (-16, 18),
            (-34, 8),
        ],
        6,
        closed=True,
    )
    poly(skull, LEO_BASE)

    # Sunlit golden rim
    poly(
        catmull_rom_chain(
            [(-24, -33), (-2, -35), (22, -24), (42, -13), (50, -5), (40, -9), (18, -19), (-6, -27)],
            5,
            closed=True,
        ),
        LEO_LIGHT,
    )

    # Cream whisker pad & cheek ruff
    poly(catmull_rom_chain([(18, 2), (44, 0), (50, 8), (34, 12), (14, 11)], 4, closed=True), LEO_BELLY)
    poly(catmull_rom_chain([(-16, 4), (4, 10), (0, 20), (-22, 16), (-28, 8)], 4, closed=True), LEO_BELLY)

    # Sharp curved white canine fangs
    if jaw_open > 0.08 or snarl > 0.25:
        f_len = max(jaw_open, snarl * 0.7)
        poly([(42, 7), (46.5, 7), (43.5, 19 + f_len * 5.0)], LEO_FANG)
        poly([(33, 8), (37, 8), (34.5, 16 + f_len * 3.5)], LEO_FANG)
        for ix in (48, 50.5):
            poly([(ix - 1.1, 6), (ix + 1.1, 6), (ix, 10.5 + f_len * 1.8)], LEO_FANG)
        if jaw_open > 0.12:
            poly([(38, 15 + j_drop * 0.85), (42.5, 15 + j_drop * 0.88), (40.5, 5 + j_drop * 0.72)], LEO_FANG)
            poly([(28, 15 + j_drop * 0.72), (32.5, 15 + j_drop * 0.75), (30.5, 8 + j_drop * 0.62)], LEO_FANG)

    if snarl > 0.15:
        for wy in (-8, -4, 0):
            draw.line([pt(26, wy - 2), pt(38, wy - 4)], fill=LEO_DARK, width=max(1, int(2.0 * s)))

    # Pink-brown nose
    poly([(48, -6), (55, -5), (55, 2), (49, 4), (45, -1)], LEO_NOSE)
    poly([(52, -3), (55, -2), (54, 2), (51, 2)], LEO_SPOT)

    # Near rounded ear (black back + pale inner tuft)
    poly(catmull_rom_chain([(-26 - eb, -20), (-36 - eb, -42), (-18 - eb, -48), (-8 - eb, -30)], 5, closed=True), LEO_SPOT)
    poly(catmull_rom_chain([(-24 - eb, -22), (-30 - eb, -38), (-18 - eb, -42), (-12 - eb, -28)], 5, closed=True), LEO_BELLY)

    # Forehead & cheek spots
    for spx, spy, spr in [
        (-16, -24, 3.0),
        (-4, -26, 2.7),
        (8, -21, 2.4),
        (-22, -10, 3.1),
        (-10, -12, 2.5),
        (-18, 2, 2.8),
        (-6, 4, 2.3),
        (2, -15, 2.1),
    ]:
        px, py = pt(spx, spy)
        draw.ellipse((px - spr * s, py - spr * s, px + spr * s, py + spr * s), fill=LEO_SPOT)

    # Piercing emerald-green eye
    poly([(6, -11), (15, -17), (24, -12), (16, -5)], LEO_SPOT)
    poly([(9, -11), (15, -15.5), (21.5, -11.5), (15.5, -6.5)], LEO_EYE)
    poly([(14.2, -15), (16.4, -15), (16.0, -7.0), (14.4, -7.0)], (12, 18, 10, 255))
    gx, gy = pt(17.5 + glint_shift, -13.2)
    gr = 1.9 * s
    draw.ellipse((gx - gr, gy - gr, gx + gr, gy + gr), fill=(255, 255, 255, 245))
    poly([(5, -16), (25, -14 - snarl * 1.5), (23, -17.5 - snarl * 1.5), (7, -20)], LEO_DARK)

    # Dark whisker dots + sweeping cream whiskers
    for wdx, wdy in [(36, 4), (40, 6), (44, 4), (38, 8)]:
        wx, wy = pt(wdx, wdy)
        r = 1.2 * s
        draw.ellipse((wx - r, wy - r, wx + r, wy + r), fill=LEO_SPOT)
    for (x0, y0, x1, y1) in [(38, 4, 15, 11), (41, 6, 17, 16), (43, 8, 21, 20)]:
        draw.line([pt(x0, y0), pt(x1, y1)], fill=(250, 242, 224, 215), width=max(1, int(1.2 * s)))


def render_leopard_sprite(
    pose: str = "standing",
    width_px: int = 560,
    facing_left: bool = True,
    anim_phase: float = 0.0,
    jaw_open: float = 0.0,
    snarl: float = 0.0,
) -> Image.Image:
    """
    Build a 3x supersampled leopard sprite with properly mapped mask-clipped rosettes:
    - 'standing': proud side profile (Scene 2, Scene 4 background)
    - 'lunge': fierce attacking lunge clamping downward (Scene 1)
    - 'rearing': rearing high up toward acacia tree, claws swiping (Scene 5)
    """
    aspect = 0.72 if pose == "standing" else (0.64 if pose == "lunge" else 0.96)
    h_px = int(round(width_px * aspect))
    ss = 3
    W, H = width_px * ss, h_px * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mask = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(img)
    mdraw = ImageDraw.Draw(mask)

    s = W / 420.0
    ox = W * 0.50
    oy = H * 0.54
    fx = -1.0 if facing_left else 1.0

    def T(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(ox + x * fx * s, oy + y * s) for x, y in pts]

    def map_spots(local_spots: Sequence[Tuple[float, float, float, bool]]) -> List[Tuple[float, float, float, bool]]:
        return [(ox + sx * fx * s, oy + sy * s, sr * s, is_r) for sx, sy, sr, is_r in local_spots]

    def fill_part(pts: Sequence[Tuple[float, float]], col: Tuple[int, ...], add_mask: bool = True) -> None:
        tp = T(pts)
        draw.polygon(tp, fill=col)
        if add_mask:
            mdraw.polygon(tp, fill=255)

    def draw_paw(px: float, py: float, ang: float = 0.0, claws: bool = False, col: Tuple[int, ...] = LEO_BASE) -> None:
        rad = math.radians(ang)
        ca, sa = math.cos(rad), math.sin(rad)

        def lp(x: float, y: float) -> Tuple[float, float]:
            return (px + x * ca - y * sa, py + x * sa + y * ca)

        paw_poly = catmull_rom_chain(
            [lp(-14, -7), lp(14, -8), lp(24, 2), lp(16, 11), lp(-12, 10)], 4, closed=True
        )
        fill_part(paw_poly, col, add_mask=False)
        for tx in (6, 14):
            draw.line(T([lp(tx, -2), lp(tx + 4, 8)]), fill=LEO_DARK, width=max(1, int(1.6 * s)))
        if claws:
            for cx0, cy0 in [(17, -4), (21, 1), (19, 6)]:
                claw = [lp(cx0, cy0 - 2.0), lp(cx0 + 13, cy0 + 2.4), lp(cx0 + 1, cy0 + 2.4)]
                draw.polygon(T(claw), fill=LEO_FANG)

    breath = math.sin(anim_phase * 2.1) * 2.2
    tail_wave = math.sin(anim_phase * 1.9) * 14.0

    if pose == "standing":
        # Long graceful spotted tail with upward S-curl
        tail_spine = catmull_rom_chain(
            [
                (-102, -16),
                (-145, 22),
                (-178, 56 + tail_wave * 0.4),
                (-198, 22 + tail_wave * 0.7),
                (-186, -16 + tail_wave),
            ],
            7,
        )
        tw = [lerp(10.5, 5.8, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)
        tip_pts = tail_spine[-6:]
        fill_part(thick_ribbon(tip_pts, [5.5] * len(tip_pts)), LEO_BELLY, add_mask=False)

        # Far hind leg with realistic big-cat hock bend
        far_hind = catmull_rom_chain(
            [(-76, -8), (-96, 36), (-102, 74), (-80, 114), (-62, 114), (-78, 72), (-62, 34), (-46, -4)],
            5,
            closed=True,
        )
        fill_part(far_hind, LEO_FAR, add_mask=True)
        draw_paw(-68, 114, col=LEO_FAR)

        # Far muscular foreleg
        far_fore = catmull_rom_chain(
            [(64, 0), (74, 54), (80, 112), (96, 114), (94, 52), (88, -4)],
            5,
            closed=True,
        )
        fill_part(far_fore, LEO_FAR, add_mask=True)
        draw_paw(94, 114, col=LEO_FAR)

        # Sleek muscular torso with deep feline chest & athletic tucked waist
        torso = catmull_rom_chain(
            [
                (-108, -18),
                (-74, -46),
                (-12, -43 + breath * 0.4),
                (54, -49 + breath * 0.5),
                (94, -56),
                (118, -74),
                (128, -44),
                (108, 10),
                (64, 28 + breath),
                (0, 16 + breath),
                (-64, 12),
                (-104, 2),
            ],
            7,
            closed=True,
        )
        fill_part(torso, LEO_BASE, add_mask=True)
        fill_part(
            catmull_rom_chain(
                [(-98, -28), (-68, -45), (-12, -42), (54, -48), (104, -64), (96, -50), (48, -36), (-18, -33), (-74, -34)],
                5,
                closed=True,
            ),
            LEO_LIGHT,
            add_mask=True,
        )
        fill_part(
            catmull_rom_chain([(116, -34), (94, 14), (56, 27 + breath), (-6, 16 + breath), (-62, 10), (-14, 4), (54, 10), (96, -12)], 5, closed=True),
            LEO_BELLY,
            add_mask=False,
        )

        # Near muscular hind leg with sculpted haunch & angled hock
        near_hind = catmull_rom_chain(
            [(-98, -14), (-112, 34), (-118, 76), (-98, 120), (-80, 120), (-92, 74), (-70, 34), (-56, -10)],
            5,
            closed=True,
        )
        fill_part(near_hind, LEO_BASE, add_mask=True)
        draw_paw(-86, 120, col=LEO_BASE)

        # Near muscular foreleg
        near_fore = catmull_rom_chain(
            [(46, -14), (54, 48), (62, 118), (80, 118), (80, 46), (84, -14)],
            5,
            closed=True,
        )
        fill_part(near_fore, LEO_BASE, add_mask=True)
        draw_paw(76, 118, col=LEO_BASE)

        spots = [
            # Dense authentic rosettes across torso & shoulders
            (-80, -24, 10.5, True), (-52, -28, 11.5, True), (-22, -24, 11.5, True), (10, -26, 11.5, True), (42, -28, 11.0, True), (72, -32, 9.5, True),
            (-68, -4, 10.5, True), (-36, -4, 11.0, True), (-4, -6, 11.0, True), (28, -6, 10.5, True), (58, -10, 10.0, True),
            (-48, 8, 8.5, True), (-16, 6, 8.5, True), (18, 8, 8.5, True), (48, 8, 8.0, True),
            # Neck spots
            (92, -46, 6.2, False), (104, -54, 5.5, False), (86, -24, 6.2, False), (100, -28, 5.2, False), (96, -38, 5.0, False),
            # Hind leg spots
            (-88, 16, 8.0, True), (-100, 44, 6.5, False), (-106, 72, 5.5, False), (-94, 96, 4.8, False),
            (-76, 42, 5.8, False), (-84, 74, 4.8, False),
            # Foreleg spots
            (66, 16, 7.8, True), (66, 46, 6.2, False), (68, 74, 5.2, False), (70, 96, 4.5, False),
            (84, 46, 5.2, False), (86, 80, 4.4, False),
            # Tail spots
            (-124, 4, 6.2, False), (-148, 28, 5.8, False), (-170, 50, 5.2, False), (-192, 34, 5.0, False), (-194, 4, 4.8, False),
        ]
        _draw_rosettes_clipped(img, mask, map_spots(spots), seed=11)

        hx, hy = ox + 126 * fx * s, oy - 68 * s
        _draw_leopard_head_detail(
            draw, hx, hy, s * 1.02, facing_left=facing_left, jaw_open=jaw_open, head_rot=-12.0 if facing_left else 12.0, snarl=snarl
        )

    elif pose == "lunge":
        tail_spine = catmull_rom_chain(
            [(-118, -20), (-162, -46), (-194, -22 + tail_wave * 0.6), (-186, 18 + tail_wave)], 7
        )
        tw = [lerp(10.0, 5.5, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)

        fill_part(
            catmull_rom_chain([(-88, -12), (-126, 26), (-154, 78), (-138, 86), (-106, 42), (-68, 2)], 5, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(-142, 84, ang=18, claws=True, col=LEO_FAR)

        fill_part(
            catmull_rom_chain([(62, -8), (112, 16), (154, 48), (144, 64), (96, 36), (52, 12)], 5, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(152, 58, ang=22, claws=True, col=LEO_FAR)

        torso = catmull_rom_chain(
            [
                (-124, -20),
                (-74, -44),
                (-4, -36 + breath * 0.4),
                (66, -34),
                (112, -26),
                (118, 6),
                (76, 24),
                (2, 18),
                (-70, 12),
                (-116, 4),
            ],
            7,
            closed=True,
        )
        fill_part(torso, LEO_BASE, add_mask=True)
        fill_part(
            catmull_rom_chain(
                [(-108, -28), (-66, -42), (0, -34), (66, -32), (104, -22), (82, -16), (2, -22), (-72, -28)],
                5,
                closed=True,
            ),
            LEO_LIGHT,
            add_mask=True,
        )
        fill_part(
            catmull_rom_chain([(94, 8), (64, 24), (0, 18), (-68, 10), (-16, 4), (62, 8)], 5, closed=True),
            LEO_BELLY,
            add_mask=False,
        )

        fill_part(
            catmull_rom_chain([(-106, -16), (-138, 30), (-168, 86), (-148, 94), (-112, 46), (-74, -6)], 5, closed=True),
            LEO_BASE,
            add_mask=True,
        )
        draw_paw(-154, 92, ang=20, claws=True, col=LEO_BASE)

        fill_part(
            catmull_rom_chain([(48, -14), (98, 22), (138, 66), (124, 80), (80, 44), (36, 10)], 5, closed=True),
            LEO_BASE,
            add_mask=True,
        )
        draw_paw(136, 74, ang=28, claws=True, col=LEO_BASE)

        spots = [
            (-90, -24, 10.5, True), (-56, -24, 11.5, True), (-22, -20, 11.5, True), (14, -18, 11.5, True), (50, -18, 10.5, True), (84, -14, 9.0, True),
            (-74, -4, 10.0, True), (-38, -2, 10.5, True), (0, 0, 10.5, True), (36, 2, 10.0, True), (72, 4, 8.5, True),
            (-116, 16, 8.0, True), (-136, 48, 6.2, False), (-150, 74, 5.0, False),
            (76, 18, 7.8, True), (102, 42, 6.2, False), (122, 62, 5.2, False),
            (-146, -34, 5.8, False), (-178, -36, 5.4, False), (-190, -8, 4.8, False),
        ]
        _draw_rosettes_clipped(img, mask, map_spots(spots), seed=22)

        hx, hy = ox + 132 * fx * s, oy - 8 * s
        _draw_leopard_head_detail(
            draw,
            hx,
            hy,
            s * 1.0,
            facing_left=facing_left,
            jaw_open=max(0.72, jaw_open),
            head_rot=-22.0 if facing_left else 22.0,
            snarl=0.90,
            ear_back=0.85,
        )

    else:  # 'rearing' — athletic rearing/climbing pose toward acacia (Scene 5)
        oy = H * 0.56
        swipe = math.sin(anim_phase * 5.2) * 14.0

        tail_spine = catmull_rom_chain(
            [(-78, 86), (-128, 128), (-168, 112 + tail_wave * 0.4), (-178, 66 + tail_wave * 0.8)], 7
        )
        tw = [lerp(10.0, 5.5, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)

        # Far hind leg crouched & driving upward
        fill_part(
            catmull_rom_chain([(-54, 72), (-74, 126), (-56, 174), (-38, 174), (-52, 124), (-26, 74)], 5, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(-46, 174, col=LEO_FAR)

        # Far foreleg reaching up toward the acacia tree branch!
        fill_part(
            catmull_rom_chain([(12, -72), (-26, -110), (-64, -138), (-50, -148), (-12, -118), (24, -56)], 5, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(-62, -144, ang=-130, claws=True, col=LEO_FAR)

        torso = catmull_rom_chain(
            [
                (-82, 86),
                (-66, 26),
                (-36, -34),
                (2, -88),
                (44, -106),
                (64, -76),
                (46, -12),
                (16, 52),
                (-22, 98),
                (-64, 102),
            ],
            7,
            closed=True,
        )
        fill_part(torso, LEO_BASE, add_mask=True)
        fill_part(
            catmull_rom_chain([(52, -74), (40, -10), (12, 52), (-20, 88), (-10, 44), (22, -16), (34, -68)], 5, closed=True),
            LEO_BELLY,
            add_mask=False,
        )
        fill_part(
            catmull_rom_chain([(-74, 76), (-60, 22), (-32, -36), (4, -86), (20, -76), (-18, -24), (-46, 28)], 5, closed=True),
            LEO_LIGHT,
            add_mask=True,
        )

        near_hind = catmull_rom_chain(
            [(-78, 72), (-102, 124), (-86, 178), (-66, 178), (-76, 122), (-48, 76)], 5, closed=True
        )
        fill_part(near_hind, LEO_BASE, add_mask=True)
        draw_paw(-74, 178, col=LEO_BASE)

        # Near foreleg swiping downward defensively with claws extended
        fill_part(
            catmull_rom_chain(
                [(30, -64), (78, -42 + swipe * 0.5), (124, -12 + swipe), (112, 8 + swipe), (66, -18 + swipe * 0.5), (22, -38)],
                5,
                closed=True,
            ),
            LEO_BASE,
            add_mask=True,
        )
        draw_paw(124, 2 + swipe, ang=34, claws=True, col=LEO_BASE)

        spots = [
            (-52, 62, 10.5, True), (-34, 24, 11.5, True), (-14, -14, 11.5, True), (10, -52, 10.5, True), (32, -76, 9.0, True),
            (-18, 48, 9.5, True), (4, 10, 10.5, True), (24, -28, 9.5, True),
            (-80, 108, 7.8, True), (-88, 144, 5.8, False),
            (64, -36 + swipe * 0.4, 7.2, True), (94, -18 + swipe * 0.7, 5.8, False),
            (-26, -78, 6.0, False), (-58, -76, 5.2, False),
            (-114, 116, 5.8, False), (-154, 114, 5.2, False), (-172, 86, 4.8, False),
        ]
        _draw_rosettes_clipped(img, mask, map_spots(spots), seed=33)

        hx, hy = ox + 58 * fx * s, oy - 108 * s
        _draw_leopard_head_detail(
            draw,
            hx,
            hy,
            s * 1.0,
            facing_left=facing_left,
            jaw_open=0.88,
            head_rot=-34.0 if facing_left else 34.0,
            snarl=1.0,
            ear_back=1.0,
        )

    return img.resize((width_px, h_px), Image.Resampling.LANCZOS)


# ---------------------------------------------------------------------------
# 3x Supersampled Vector Animal Sprites: HONEY BADGER
# ---------------------------------------------------------------------------
def _draw_badger_claws(
    draw: ImageDraw.ImageDraw,
    pts_transform,
    px: float,
    py: float,
    angle_deg: float = 0.0,
    scale_len: float = 1.0,
) -> None:
    """Signature long pale curved digging claws of the honey badger."""
    rad = math.radians(angle_deg)
    ca, sa = math.cos(rad), math.sin(rad)

    def lp(x: float, y: float) -> Tuple[float, float]:
        return (px + x * ca - y * sa, py + x * sa + y * ca)

    for ox, oy, ln in [(2, -5, 19), (7, -1, 23), (5, 4, 21), (0, 8, 17)]:
        L = ln * scale_len
        claw = [
            lp(ox, oy - 2.4),
            lp(ox + L * 0.58, oy - 2.2),
            lp(ox + L, oy + 2.8),
            lp(ox + L * 0.52, oy + 2.6),
            lp(ox - 1, oy + 2.2),
        ]
        draw.polygon(pts_transform(claw), fill=HB_CLAW)
        base = [lp(ox, oy - 2.2), lp(ox + L * 0.28, oy - 1.8), lp(ox + L * 0.24, oy + 2.0), lp(ox - 1, oy + 2.0)]
        draw.polygon(pts_transform(base), fill=HB_CLAW_BASE)


def render_badger_sprite(
    pose: str = "standing",
    width_px: int = 340,
    facing_right: bool = True,
    anim_phase: float = 0.0,
    head_tilt_deg: float = 0.0,
    jaw_open: float = 0.0,
) -> Image.Image:
    """
    Build a 3x supersampled honey badger sprite:
    - 'standing': stocky side profile, broad silver mantle, long front claws (Scene 2)
    - 'braced': low wide defensive stance dug into dirt (Scene 1)
    - 'proud': proud center-frame 3/4 armor stance (Scene 4)
    - 'charge': explosive upward-lunging counterattack with snapping jaws & claws (Scene 5)
    """
    aspect = 0.62 if pose in ("standing", "braced") else (0.72 if pose == "proud" else 0.72)
    h_px = int(round(width_px * aspect))
    ss = 3
    W, H = width_px * ss, h_px * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    s = W / 320.0
    ox = W * (0.48 if facing_right else 0.52)
    oy = H * (0.60 if pose == "proud" else 0.56)
    fx = 1.0 if facing_right else -1.0

    def T(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(ox + x * fx * s, oy + y * s) for x, y in pts]

    breath = math.sin(anim_phase * 2.4) * 1.8
    tail_bob = math.sin(anim_phase * 3.0) * 6.0

    if pose in ("standing", "braced", "proud"):
        low = 12.0 if pose == "braced" else 0.0
        proud_lift = -8.0 if pose == "proud" else 0.0

        t_up = -34.0 if pose in ("standing", "proud") else -12.0
        tail = catmull_rom_chain(
            [
                (-104, -14 + low * 0.5),
                (-132, -24 + t_up * 0.5 + tail_bob * 0.4),
                (-146, -22 + t_up + tail_bob),
                (-132, -2 + t_up * 0.5 + tail_bob * 0.4),
                (-106, 6 + low * 0.5),
            ],
            5,
            closed=True,
        )
        draw.polygon(T(tail), fill=HB_BLACK)
        draw.polygon(
            T([(-108, -14 + low * 0.5), (-132, -22 + t_up * 0.5), (-124, -14 + t_up * 0.4), (-106, -8 + low * 0.5)]),
            fill=HB_MANTLE_SHADE,
        )

        # Far short powerful legs
        draw.polygon(T(catmull_rom_chain([(-62, 16), (-68, 56), (-50, 62), (-42, 54), (-40, 18)], 4, closed=True)), fill=HB_BLACK_DEEP)
        draw.polygon(T(catmull_rom_chain([(44, 14), (54, 56), (76, 62), (82, 50), (68, 12)], 4, closed=True)), fill=HB_BLACK_DEEP)
        _draw_badger_claws(draw, T, 76, 56, angle_deg=6, scale_len=0.88)

        # Stocky muscular black torso
        body = catmull_rom_chain(
            [
                (-112, -4 + low),
                (-92, -38 + low + breath * 0.4),
                (-30, -48 + low + breath * 0.5),
                (38, -46 + low + proud_lift * 0.5),
                (82, -32 + low + proud_lift),
                (94, 4 + low + proud_lift * 0.4),
                (66, 36 + low * 0.3),
                (-2, 42 + low * 0.3),
                (-74, 36 + low * 0.3),
                (-108, 16 + low * 0.6),
            ],
            7,
            closed=True,
        )
        draw.polygon(T(body), fill=HB_BLACK)
        draw.polygon(
            T(catmull_rom_chain([(12, 0 + low), (64, -4 + low), (76, 20 + low * 0.5), (26, 26 + low * 0.5)], 4, closed=True)),
            fill=HB_BLACK_HI,
        )
        draw.polygon(
            T(catmull_rom_chain([(-84, 4 + low), (-46, 2 + low), (-42, 26 + low * 0.5), (-82, 24 + low * 0.5)], 4, closed=True)),
            fill=HB_BLACK_HI,
        )

        # Broad silver-grey mantle over entire back & shoulders
        if pose == "proud":
            mantle = catmull_rom_chain(
                [
                    (-112, -10),
                    (-88, -40 + breath * 0.4),
                    (-28, -50 + breath * 0.5),
                    (36, -50 + proud_lift * 0.6),
                    (74, -62 + proud_lift * 0.8),
                    (96, -68 + proud_lift * 0.7),
                    (92, -46 + proud_lift * 0.6),
                    (62, -26 + proud_lift * 0.3),
                    (34, -10),
                    (-34, -6),
                    (-96, -2),
                ],
                7,
                closed=True,
            )
            draw.polygon(T(mantle), fill=HB_MANTLE)
            mantle_top = catmull_rom_chain(
                [
                    (-98, -28),
                    (-46, -46),
                    (28, -47 + proud_lift * 0.5),
                    (74, -59 + proud_lift * 0.8),
                    (90, -64 + proud_lift * 0.7),
                    (82, -52 + proud_lift * 0.6),
                    (24, -36),
                    (-46, -34),
                ],
                5,
                closed=True,
            )
            draw.polygon(T(mantle_top), fill=HB_MANTLE_HI)
            stripe = catmull_rom_chain(
                [(-106, -4), (-44, -8), (34, -10), (66, -26 + proud_lift * 0.3), (92, -46 + proud_lift * 0.6)],
                6,
            )
            draw.line(T(stripe), fill=HB_MANTLE_EDGE, width=max(2, int(4.2 * s)))
        else:
            front_lift = low * 0.45 if pose == "braced" else low + proud_lift
            mantle = catmull_rom_chain(
                [
                    (-112, -10 + low),
                    (-88, -40 + low + breath * 0.4),
                    (-28, -50 + low + breath * 0.5),
                    (40, -48 + low * (0.72 if pose == "braced" else 1.0) + proud_lift * 0.6),
                    (88, -36 + front_lift),
                    (84, -12 + front_lift * 0.8),
                    (34, -8 + low * 0.9),
                    (-34, -6 + low * 0.9),
                    (-96, -2 + low),
                ],
                7,
                closed=True,
            )
            draw.polygon(T(mantle), fill=HB_MANTLE)
            mantle_top = catmull_rom_chain(
                [
                    (-98, -28 + low),
                    (-46, -46 + low),
                    (28, -46 + low * (0.72 if pose == "braced" else 1.0) + proud_lift * 0.5),
                    (80, -34 + front_lift),
                    (68, -26 + front_lift),
                    (18, -34 + low * (0.8 if pose == "braced" else 1.0)),
                    (-46, -34 + low),
                ],
                5,
                closed=True,
            )
            draw.polygon(T(mantle_top), fill=HB_MANTLE_HI)
            stripe = catmull_rom_chain(
                [(-106, -4 + low), (-44, -8 + low * 0.9), (34, -10 + low * 0.9), (86, -15 + front_lift * 0.8)],
                6,
            )
            draw.line(T(stripe), fill=HB_MANTLE_EDGE, width=max(2, int(4.2 * s)))
        for fx0, fy0 in [(-64, -26), (-22, -30), (20, -28), (52, -24)]:
            draw.line(T([(fx0, fy0 + low), (fx0 + 18, fy0 + 4 + low)]), fill=HB_MANTLE_SHADE, width=max(1, int(2.0 * s)))

        # Near legs + long pale claws
        draw.polygon(
            T(catmull_rom_chain([(-94, 8 + low * 0.4), (-98, 56), (-74, 64), (-64, 56), (-62, 12 + low * 0.4)], 4, closed=True)),
            fill=HB_BLACK,
        )
        _draw_badger_claws(draw, T, -68, 58, angle_deg=8, scale_len=0.65)

        draw.polygon(
            T(catmull_rom_chain([(28, 8 + low * 0.4), (36, 56), (62, 64), (72, 52), (62, 8 + low * 0.4)], 4, closed=True)),
            fill=HB_BLACK,
        )
        draw.polygon(T([(36, 18 + low * 0.4), (56, 16 + low * 0.4), (58, 46), (40, 48)]), fill=HB_BLACK_HI)
        _draw_badger_claws(draw, T, 64, 56, angle_deg=4 if pose != "braced" else 16, scale_len=1.08)

        # Articulated head
        if pose == "proud":
            # Strong upright muscular black neck lifting head proudly above shoulders
            neck_poly = catmull_rom_chain(
                [
                    (52, -38 + proud_lift * 0.5),
                    (78, -56 + proud_lift * 0.7),
                    (104, -56 + proud_lift * 0.6),
                    (112, -22 + proud_lift * 0.4),
                    (92, 12),
                    (56, 14),
                ],
                5,
                closed=True,
            )
            draw.polygon(T(neck_poly), fill=HB_BLACK)
            # Subtle sunlit golden rim along front throat/chest edge so dark neck separates cleanly
            throat_rim = catmull_rom_chain([(106, -30 + proud_lift * 0.5), (104, -8), (92, 14), (76, 28)], 5)
            draw.line(T(throat_rim), fill=(248, 198, 118, 175), width=max(2, int(2.6 * s)))
            # Smooth continuation of silver mantle along nape right into head crown (zero gap!)
            nape_mantle = catmull_rom_chain(
                [
                    (40, -49 + proud_lift * 0.6),
                    (74, -62 + proud_lift * 0.8),
                    (100, -68 + proud_lift * 0.6),
                    (96, -46 + proud_lift * 0.5),
                    (64, -26 + proud_lift * 0.3),
                    (36, -12),
                ],
                5,
                closed=True,
            )
            draw.polygon(T(nape_mantle), fill=HB_MANTLE)
            nape_hi = catmull_rom_chain(
                [(48, -47 + proud_lift * 0.6), (76, -59 + proud_lift * 0.8), (96, -64 + proud_lift * 0.6), (86, -52 + proud_lift * 0.5), (56, -38 + proud_lift * 0.4)],
                4,
                closed=True,
            )
            draw.polygon(T(nape_hi), fill=HB_MANTLE_HI)
            hx_base, hy_base = 100.0, -52.0 + proud_lift * 0.5
        elif pose == "braced":
            # Slightly raised braced head so face & snapping snout read cleanly above dark savanna ground
            hx_base, hy_base = 94.0, -20.0 + low * 0.28
        else:
            hx_base, hy_base = 92.0, -20.0 + low + proud_lift

        rad = math.radians(head_tilt_deg)
        ca, sa = math.cos(rad), math.sin(rad)

        def hp(lx: float, ly: float) -> Tuple[float, float]:
            return (hx_base + lx * ca - ly * sa, hy_base + lx * sa + ly * ca)

        def hpoly(coords: Sequence[Tuple[float, float]], col: Tuple[int, ...]) -> None:
            draw.polygon(T([hp(x, y) for x, y in coords]), fill=col)

        j = jaw_open * 16.0
        if jaw_open > 0.08:
            hpoly([(10, 6), (42, 4), (48, 12 + j * 0.4), (34, 22 + j), (8, 18 + j * 0.5)], HB_MOUTH)
            hpoly([(14, 14 + j * 0.4), (36, 15 + j * 0.7), (26, 20 + j * 0.7)], HB_TONGUE)
            hpoly([(4, 14), (24, 24 + j * 0.75), (44, 18 + j), (38, 12 + j * 0.8), (12, 11)], HB_BLACK)
        else:
            hpoly([(0, 12), (26, 20), (46, 12), (38, 6), (8, 8)], HB_BLACK)

        if pose == "proud":
            # Proud, sculpted black wedge face (slightly larger & crisper silhouette)
            hpoly(
                catmull_rom_chain(
                    [(-24, -14), (-8, -26), (18, -21), (50, -8), (56, 3), (46, 13), (20, 16), (-14, 18), (-28, 4)],
                    5,
                    closed=True,
                ),
                HB_BLACK,
            )
            # Subtle cheek plane highlight so black head has 2.5D volume
            hpoly(catmull_rom_chain([(-8, 1), (18, 2), (24, 11), (-4, 13)], 4, closed=True), HB_BLACK_HI)
            # Warm golden-hour rim light along snout bridge, nose & lower jaw
            draw.line(
                T([hp(12, -20), hp(34, -14), hp(51, -7), hp(55, 2)]),
                fill=(255, 214, 134, 205),
                width=max(2, int(2.6 * s)),
            )
            draw.line(
                T([hp(44, 13), hp(22, 16), hp(2, 17)]),
                fill=(230, 176, 102, 145),
                width=max(1, int(2.0 * s)),
            )
            # Silver mantle flows seamlessly from nape onto crown and stops cleanly BEFORE the eye & face!
            hpoly(
                catmull_rom_chain([(-30, -14), (-14, -24), (8, -22), (14, -15), (2, -10), (-16, -7), (-28, -2)], 5, closed=True),
                HB_MANTLE,
            )
            hpoly(catmull_rom_chain([(-24, -20), (4, -21), (10, -16), (-4, -15), (-20, -14)], 4, closed=True), HB_MANTLE_HI)
            draw.line(T([hp(-28, -2), hp(-8, -8), hp(13, -15)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.2 * s)))
            # Crisp visible small rounded badger ear behind the cheek
            hpoly(catmull_rom_chain([(-12, -4), (-22, 0), (-20, 11), (-8, 10)], 4, closed=True), HB_BLACK_HI)
            draw.line(T([hp(-11, -4), hp(-21, 0), hp(-20, 8)]), fill=(180, 162, 140, 185), width=max(1, int(1.8 * s)))
            hpoly(catmull_rom_chain([(-13, -1), (-18, 2), (-16, 8), (-10, 7)], 3, closed=True), HB_BLACK_DEEP)
            # Subtle determined mouth line when jaw closed
            if jaw_open <= 0.08:
                draw.line(T([hp(24, 11), hp(44, 9)]), fill=(84, 86, 98, 215), width=max(1, int(1.8 * s)))
        else:
            hpoly(
                catmull_rom_chain(
                    [(-24, -12), (-10, -24), (22, -18), (50, -6), (54, 4), (44, 11), (18, 14), (-16, 16), (-28, 4)],
                    5,
                    closed=True,
                ),
                HB_BLACK,
            )
            if pose == "braced":
                # Subtle golden-hour rim light & cheek lift so face pops cleanly against dark savanna ground
                hpoly(catmull_rom_chain([(-6, 2), (18, 2), (24, 10), (-4, 11)], 4, closed=True), HB_BLACK_HI)
                draw.line(
                    T([hp(18, -18), hp(36, -12), hp(50, -6), hp(54, 3)]),
                    fill=(255, 212, 128, 195),
                    width=max(2, int(2.6 * s)),
                )
                draw.line(
                    T([hp(42, 18 + j), hp(22, 23 + j * 0.75), hp(4, 16)]),
                    fill=(228, 166, 94, 150),
                    width=max(1, int(2.0 * s)),
                )
                # Silver mantle stops right above the brow so black face & eye read clearly
                hpoly(
                    catmull_rom_chain([(-28, -14), (-10, -26), (14, -22), (24, -15), (12, -10), (-10, -8), (-26, -4)], 5, closed=True),
                    HB_MANTLE,
                )
                hpoly(catmull_rom_chain([(-20, -21), (10, -21), (20, -15), (8, -14), (-16, -15)], 4, closed=True), HB_MANTLE_HI)
                draw.line(T([hp(-24, -4), hp(2, -8), hp(23, -14)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.2 * s)))
            else:
                hpoly(
                    catmull_rom_chain([(-28, -14), (-10, -26), (22, -21), (36, -13), (22, -8), (-8, -8), (-26, -4)], 5, closed=True),
                    HB_MANTLE,
                )
                hpoly(catmull_rom_chain([(-20, -21), (16, -20), (30, -14), (14, -14), (-16, -15)], 4, closed=True), HB_MANTLE_HI)
                draw.line(T([hp(-24, -4), hp(6, -7), hp(34, -11)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.2 * s)))

            hpoly(catmull_rom_chain([(-10, -2), (-18, 2), (-16, 10), (-6, 8)], 4, closed=True), HB_BLACK_HI)
            hpoly(catmull_rom_chain([(-11, 0), (-15, 3), (-13, 7), (-8, 6)], 3, closed=True), HB_BLACK_DEEP)

        if jaw_open > 0.12:
            hpoly([(36, 7), (41, 7), (38.5, 17 + j * 0.3)], HB_FANG)
            hpoly([(28, 8), (33, 8), (30.5, 15 + j * 0.25)], HB_FANG)
            hpoly([(34, 16 + j * 0.85), (39, 16 + j * 0.88), (37, 8 + j * 0.65)], HB_FANG)

        hpoly([(48, -6), (55, -4), (55, 4), (49, 6)], HB_BLACK_DEEP)
        nx, ny = T([hp(52, -2)])[0]
        draw.ellipse((nx - 2.4 * s, ny - 1.5 * s, nx + 2.4 * s, ny + 1.5 * s), fill=(175, 168, 165, 200))

        ex, ey = T([hp(21 if pose == "proud" else 18, -4 if pose == "proud" else -3)])[0]
        er = (5.0 if pose == "proud" else (4.6 if pose == "braced" else 4.2)) * s
        draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=(8, 8, 12, 255))
        ring_col = (158, 164, 182, 235) if pose in ("proud", "braced") else (92, 96, 112, 200)
        draw.ellipse((ex - er * 0.88, ey - er * 0.88, ex + er * 0.88, ey + er * 0.88), outline=ring_col, width=max(1, int(1.5 * s)))
        gr = (2.0 if pose == "proud" else (1.8 if pose == "braced" else 1.6)) * s
        draw.ellipse((ex + 1.2 * fx * s - gr, ey - 1.4 * s - gr, ex + 1.2 * fx * s + gr, ey - 1.4 * s + gr), fill=(255, 255, 255, 252))
        draw.line(T([hp(11, -9), hp(27, -7)]), fill=HB_BLACK_HI, width=max(2, int(2.6 * s)))

    else:  # 'charge' — explosive leaping counterattack (Scene 5)
        lunge_bob = math.sin(anim_phase * 7.0) * 6.0
        draw.polygon(T(catmull_rom_chain([(-108, 32), (-144, 38), (-150, 52), (-106, 52)], 4, closed=True)), fill=HB_BLACK)
        draw.polygon(T(catmull_rom_chain([(-74, 34), (-110, 74), (-124, 92), (-104, 96), (-74, 62), (-52, 38)], 4, closed=True)), fill=HB_BLACK_DEEP)
        draw.polygon(T(catmull_rom_chain([(-90, 28), (-124, 72), (-136, 94), (-114, 98), (-82, 60), (-64, 30)], 4, closed=True)), fill=HB_BLACK)

        body = catmull_rom_chain(
            [
                (-112, 28),
                (-74, -8),
                (-6, -34 + lunge_bob * 0.4),
                (64, -46 + lunge_bob * 0.5),
                (92, -16 + lunge_bob * 0.5),
                (64, 24 + lunge_bob * 0.3),
                (-14, 44),
                (-84, 54),
            ],
            7,
            closed=True,
        )
        draw.polygon(T(body), fill=HB_BLACK)
        mantle = catmull_rom_chain(
            [
                (-110, 24),
                (-74, -12),
                (-6, -38 + lunge_bob * 0.4),
                (68, -50 + lunge_bob * 0.5),
                (84, -28 + lunge_bob * 0.5),
                (16, -8 + lunge_bob * 0.3),
                (-64, 18),
                (-104, 34),
            ],
            7,
            closed=True,
        )
        draw.polygon(T(mantle), fill=HB_MANTLE)
        draw.line(
            T(catmull_rom_chain([(-102, 32), (-52, 14), (24, -10 + lunge_bob * 0.3), (82, -28 + lunge_bob * 0.5)], 5)),
            fill=HB_MANTLE_EDGE,
            width=max(2, int(4.0 * s)),
        )

        # Slashing front paws with huge pale digging claws
        draw.polygon(
            T(catmull_rom_chain([(42, -4), (92, -16 + lunge_bob), (124, -22 + lunge_bob), (120, -4 + lunge_bob), (78, 10), (36, 16)], 4, closed=True)),
            fill=HB_BLACK,
        )
        _draw_badger_claws(draw, T, 120, -14 + lunge_bob, angle_deg=-22, scale_len=1.22)
        draw.polygon(
            T(catmull_rom_chain([(28, 12), (76, 14 + lunge_bob * 0.7), (108, 12 + lunge_bob * 0.7), (102, 28 + lunge_bob * 0.7), (62, 32), (24, 28)], 4, closed=True)),
            fill=HB_BLACK_DEEP,
        )
        _draw_badger_claws(draw, T, 104, 18 + lunge_bob * 0.7, angle_deg=-8, scale_len=1.08)

        hx_base, hy_base = 88.0, -46.0 + lunge_bob * 0.6
        rad = math.radians(-28.0)
        ca, sa = math.cos(rad), math.sin(rad)

        def hp(lx: float, ly: float) -> Tuple[float, float]:
            return (hx_base + lx * ca - ly * sa, hy_base + lx * sa + ly * ca)

        def hpoly(coords: Sequence[Tuple[float, float]], col: Tuple[int, ...]) -> None:
            draw.polygon(T([hp(x, y) for x, y in coords]), fill=col)

        hpoly([(10, 4), (48, 2), (52, 16), (34, 30), (6, 24)], HB_MOUTH)
        hpoly([(14, 16), (38, 18), (28, 26)], HB_TONGUE)
        hpoly([(2, 16), (26, 34), (48, 26), (42, 18), (12, 14)], HB_BLACK)
        hpoly(
            catmull_rom_chain([(-24, -12), (-8, -24), (24, -18), (52, -6), (56, 4), (44, 11), (14, 14), (-20, 14)], 5, closed=True),
            HB_BLACK,
        )
        hpoly(catmull_rom_chain([(-28, -14), (-8, -26), (24, -20), (38, -12), (22, -7), (-18, -5)], 5, closed=True), HB_MANTLE)
        hpoly([(40, 7), (45, 7), (42.5, 21)], HB_FANG)
        hpoly([(31, 8), (35.5, 8), (33, 18)], HB_FANG)
        hpoly([(36, 26), (41, 26), (38.5, 13)], HB_FANG)
        hpoly([(27, 25), (31.5, 25), (29, 16)], HB_FANG)
        ex, ey = T([hp(18, -3)])[0]
        er = 4.4 * s
        draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=(8, 8, 12, 255))
        draw.ellipse((ex + 1.2 * s - 1.7 * s, ey - 1.4 * s - 1.7 * s, ex + 1.2 * s + 1.7 * s, ey - 1.4 * s + 1.7 * s), fill=(255, 255, 255, 250))

    return img.resize((width_px, h_px), Image.Resampling.LANCZOS)


# ---------------------------------------------------------------------------
# HERO MECHANIC SPRITE: Scene 3 "THE TWIST" Close-Up (2x Supersampled Full Canvas)
# ---------------------------------------------------------------------------
def render_twist_hero_layer(twist: float, snap: float, t_local: float) -> Image.Image:
    """
    Close-up hero mechanic (19-33s):
    - Sleek muscular spotted leopard shoulder & foreleg reach diagonally down to pin
      the honey badger's loose silver-grey mantle.
    - Bold organic skin tension folds/wrinkles stretch from beneath the pinning paw.
    - Inside that loose skin sleeve, the honey badger's muscular neck & head rotate around
      to face right/up-right toward the leopard's recoiling face, snapping with clear gap!
    """
    ss = 2
    W, H = WIDTH * ss, HEIGHT * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = float(ss)

    def P(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(x * s, y * s) for x, y in pts]

    # Soft layered ground shadow under badger (fast concentric falloff, no 2560x1440 blur!)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    for sc_s, fr_s in [(1.14, 0.22), (1.0, 0.44), (0.82, 0.72), (0.60, 1.0)]:
        rx_s, ry_s = 335 * sc_s * s, 45 * sc_s * s
        sd.ellipse((485 * s - rx_s, 553 * s - ry_s, 485 * s + rx_s, 553 * s + ry_s), fill=(22, 10, 8, int(115 * fr_s)))
    img.alpha_composite(sh)

    # --- 1. COMPACT CROUCHED LEOPARD NECK / SHOULDER / PINNING FORELEG ON RIGHT ---
    flinch = smoothstep(0.55, 1.0, twist) * 24.0 + snap * 11.0
    leo_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    leo_mask = Image.new("L", (W, H), 0)
    ldraw = ImageDraw.Draw(leo_layer)
    lmdraw = ImageDraw.Draw(leo_mask)

    # Short, thick muscular feline neck flowing naturally into hunched crouched shoulder mass
    shoulder_poly = P(
        catmull_rom_chain(
            [
                (1038 + flinch * 0.65, 176 - flinch * 0.28),
                (1148 + flinch * 0.35, 146 - flinch * 0.12),
                (1320, 162),
                (1320, 542),
                (1176, 532),
                (1078 + flinch * 0.30, 444),
                (1018 + flinch * 0.55, 326 - flinch * 0.22),
            ],
            6,
            closed=True,
        )
    )
    ldraw.polygon(shoulder_poly, fill=LEO_BASE)
    lmdraw.polygon(shoulder_poly, fill=255)
    # Sunlit golden-hour rim along top of hunched shoulder ridge
    ldraw.polygon(
        P(
            catmull_rom_chain(
                [
                    (1048 + flinch * 0.60, 178 - flinch * 0.25),
                    (1152 + flinch * 0.32, 150 - flinch * 0.12),
                    (1316, 166),
                    (1316, 198),
                    (1164 + flinch * 0.30, 184),
                    (1062 + flinch * 0.55, 206),
                ],
                5,
                closed=True,
            )
        ),
        fill=LEO_LIGHT,
    )
    # Compact cream throat/chest curve tucked cleanly inside the shoulder silhouette
    ldraw.polygon(
        P(
            catmull_rom_chain(
                [
                    (1026 + flinch * 0.55, 326 - flinch * 0.20),
                    (1070 + flinch * 0.34, 386),
                    (1152, 488),
                    (1174, 528),
                    (1134, 496),
                    (1078 + flinch * 0.30, 442),
                    (1018 + flinch * 0.55, 336),
                ],
                4,
                closed=True,
            )
        ),
        fill=LEO_BELLY,
    )

    # Muscular spotted pinning foreleg emerging naturally from the lower/front shoulder onto badger's back
    paw_cx = 446.0 + flinch * 0.18
    paw_cy = 344.0 - flinch * 0.12
    leg_poly = P(
        catmull_rom_chain(
            [
                (1082 + flinch * 0.30, 294),
                (924 + flinch * 0.20, 314),
                (734, 292),
                (576, 282),
                (paw_cx + 30, paw_cy - 34),
                (paw_cx - 32, paw_cy + 10),
                (paw_cx + 28, paw_cy + 44),
                (602, 356),
                (762, 372),
                (944 + flinch * 0.20, 404),
                (1126 + flinch * 0.20, 412),
            ],
            6,
            closed=True,
        )
    )
    ldraw.polygon(leg_poly, fill=LEO_BASE)
    lmdraw.polygon(leg_poly, fill=255)
    # Sunlit golden rim on top edge of pinning foreleg
    ldraw.polygon(
        P(
            catmull_rom_chain(
                [
                    (1046 + flinch * 0.28, 300),
                    (904 + flinch * 0.18, 320),
                    (734, 298),
                    (578, 288),
                    (486, 316),
                    (512, 330),
                    (594, 308),
                    (742, 318),
                    (912 + flinch * 0.18, 338),
                ],
                5,
                closed=True,
            )
        ),
        fill=LEO_LIGHT,
    )

    leo_spots = [
        ((1140) * s, 210 * s, 25 * s, True),
        ((1242) * s, 212 * s, 27 * s, True),
        ((1192) * s, 296 * s, 27 * s, True),
        ((1118) * s, 344 * s, 24 * s, True),
        ((1244) * s, 384 * s, 28 * s, True),
        ((1156) * s, 438 * s, 25 * s, True),
        ((1252) * s, 480 * s, 27 * s, True),
        ((982) * s, 352 * s, 21 * s, True),
        ((874) * s, 356 * s, 19 * s, True),
        ((768) * s, 332 * s, 17 * s, True),
        ((646) * s, 314 * s, 15 * s, False),
        ((556) * s, 318 * s, 13 * s, False),
        ((702) * s, 346 * s, 14 * s, False),
        ((600) * s, 334 * s, 12 * s, False),
    ]
    _draw_rosettes_clipped(leo_layer, leo_mask, leo_spots, seed=55)
    img.alpha_composite(leo_layer)

    # Leopard head nestled naturally into thick shoulder/neck mass, recoiling with dramatic gap from badger's fangs!
    _draw_leopard_head_detail(
        draw,
        cx=(1004.0 + flinch * 0.90) * s,
        cy=(246.0 - flinch * 0.45) * s,
        s=2.72 * s,
        facing_left=True,
        jaw_open=0.38 + 0.52 * smoothstep(0.4, 0.95, twist),
        head_rot=-20.0 + flinch * 0.25,
        snarl=0.60 + 0.40 * twist,
        ear_back=0.45 + 0.55 * twist,
    )

    # --- 2. HONEY BADGER PINNED BODY & STRETCHED LOOSE SKIN SLEEVE ---
    body_black = P(
        catmull_rom_chain(
            [
                (148, 442),
                (212, 352),
                (422, 328),
                (612, 362),
                (668, 446),
                (630, 536),
                (440, 560),
                (224, 548),
                (146, 502),
            ],
            7,
            closed=True,
        )
    )
    draw.polygon(body_black, fill=HB_BLACK)
    draw.polygon(P(catmull_rom_chain([(188, 466), (170, 562), (244, 576), (272, 546), (274, 468)], 4, closed=True)), fill=HB_BLACK)
    draw.polygon(P(catmull_rom_chain([(470, 462), (508, 558), (596, 566), (614, 526), (562, 456)], 4, closed=True)), fill=HB_BLACK)
    draw.polygon(P([(494, 476), (548, 474), (574, 536), (520, 542)]), fill=HB_BLACK_HI)
    _draw_badger_claws(draw, P, 598, 544, angle_deg=6, scale_len=2.1)

    # Loose silver-grey mantle anchored under leopard paw & stretching tautly toward twisting neck!
    stretch_x = twist * 84.0
    stretch_y = twist * 34.0
    mantle_outer = P(
        catmull_rom_chain(
            [
                (154, 434),
                (210, 344),
                (342, 316),
                (paw_cx, paw_cy + 14),  # Pinned dimple under paw
                (538 + stretch_x * 0.45, 326 - stretch_y * 0.32),
                (622 + stretch_x * 0.68, 354 - stretch_y * 0.62),
                (638 + stretch_x * 0.48, 418 - stretch_y * 0.34),
                (522 + stretch_x * 0.24, 444),
                (346, 452),
                (192, 462),
            ],
            7,
            closed=True,
        )
    )
    draw.polygon(mantle_outer, fill=HB_MANTLE)
    draw.polygon(
        P(catmull_rom_chain([(190, 386), (256, 336), (350, 322), (412, 342), (336, 356), (238, 376)], 5, closed=True)),
        fill=HB_MANTLE_HI,
    )
    draw.line(
        P(catmull_rom_chain([(164, 448), (312, 446), (492 + stretch_x * 0.22, 438), (622 + stretch_x * 0.46, 414 - stretch_y * 0.30)], 7)),
        fill=HB_MANTLE_EDGE,
        width=int(7 * s),
    )

    # Organic layered skin tension wrinkle folds radiating from under the pinning paw!
    fold_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fdraw = ImageDraw.Draw(fold_ov)
    fold_strength = 0.35 + 0.65 * twist
    fold_specs = [
        ((paw_cx + 10, paw_cy + 16), (518 + stretch_x * 0.32, 350 - stretch_y * 0.24), (602 + stretch_x * 0.54, 360 - stretch_y * 0.52), 5.2),
        ((paw_cx + 2, paw_cy + 28), (508 + stretch_x * 0.28, 374 - stretch_y * 0.16), (608 + stretch_x * 0.52, 386 - stretch_y * 0.40), 5.8),
        ((paw_cx - 10, paw_cy + 36), (488 + stretch_x * 0.24, 404 - stretch_y * 0.10), (600 + stretch_x * 0.46, 412 - stretch_y * 0.26), 5.2),
        ((paw_cx - 28, paw_cy + 34), (452 + stretch_x * 0.18, 428), (562 + stretch_x * 0.34, 432 - stretch_y * 0.14), 4.5),
        ((paw_cx - 38, paw_cy + 14), (350, 346), (294, 394), 4.8),
        ((paw_cx - 52, paw_cy + 24), (326, 374), (264, 424), 4.4),
        ((paw_cx - 64, paw_cy + 34), (296, 396), (232, 444), 3.8),
    ]
    for p0, p1, p2, w in fold_specs:
        curve = quad_bezier(p0, p1, p2, steps=16)
        ridge = [(x, y - 4.0) for x, y in curve]
        crease = [(x, y + 2.4) for x, y in curve]
        fdraw.line(P(ridge), fill=(246, 249, 253, int(230 * fold_strength)), width=max(2, int((w + 1.4) * s)))
        fdraw.line(P(curve), fill=(104, 112, 126, int(242 * fold_strength)), width=max(2, int(w * s)))
        fdraw.line(P(crease), fill=(58, 64, 76, int(185 * fold_strength)), width=max(1, int((w * 0.55) * s)))
    img.alpha_composite(fold_ov)

    # Dark collar pocket & rolled loose-hide cuff showing inner body rotating inside skin!
    collar_x = 592.0 + stretch_x * 0.50
    collar_y = 390.0 - stretch_y * 0.46
    if twist > 0.15:
        co = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        cd = ImageDraw.Draw(co)
        cd.ellipse(
            ((collar_x - 40) * s, (collar_y - 44) * s, (collar_x + 42) * s, (collar_y + 44) * s),
            fill=(14, 14, 20, int(220 * smoothstep(0.15, 0.55, twist))),
        )
        cuff = catmull_rom_chain(
            [
                (collar_x - 14, collar_y - 46),
                (collar_x - 40, collar_y - 16),
                (collar_x - 34, collar_y + 28),
                (collar_x - 6, collar_y + 46),
                (collar_x - 18, collar_y + 20),
                (collar_x - 20, collar_y - 18),
            ],
            5,
            closed=True,
        )
        cd.polygon(P(cuff), fill=HB_MANTLE_HI)
        cd.line(P(cuff[:14]), fill=HB_FOLD_DARK, width=int(3.8 * s))
        img.alpha_composite(co)

    # --- 3. SCULPTED FELINE LEOPARD PINNING PAW ON TOP OF THE MANTLE ---
    paw_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pdraw = ImageDraw.Draw(paw_ov)
    paw_body = P(
        catmull_rom_chain(
            [
                (paw_cx - 58, paw_cy - 2),
                (paw_cx - 26, paw_cy - 34),
                (paw_cx + 38, paw_cy - 38),
                (paw_cx + 70, paw_cy - 6),
                (paw_cx + 50, paw_cy + 28),
                (paw_cx - 38, paw_cy + 30),
                (paw_cx - 64, paw_cy + 14),
            ],
            5,
            closed=True,
        )
    )
    # Soft shadow under paw on badger's silver back
    pdraw.polygon([(x - 3 * s, y + 9 * s) for x, y in paw_body], fill=(38, 42, 52, 135))
    pdraw.polygon(paw_body, fill=LEO_BASE)
    pdraw.polygon(
        P(catmull_rom_chain([(paw_cx - 22, paw_cy - 31), (paw_cx + 34, paw_cy - 34), (paw_cx + 52, paw_cy - 18), (paw_cx - 8, paw_cy - 16)], 4, closed=True)),
        fill=LEO_LIGHT,
    )
    # Sculpted feline toes with curved ivory claws gripping skin
    for kx, ky, rx, ry in [
        (paw_cx - 46, paw_cy + 12, 15, 13),
        (paw_cx - 18, paw_cy + 18, 16, 14),
        (paw_cx + 14, paw_cy + 18, 16, 14),
        (paw_cx + 42, paw_cy + 11, 14, 12),
    ]:
        pdraw.ellipse(((kx - rx) * s, (ky - ry) * s, (kx + rx) * s, (ky + ry) * s), fill=LEO_BASE, outline=LEO_DARK, width=int(2.4 * s))
        pdraw.ellipse(((kx - rx * 0.55) * s, (ky - ry * 0.65) * s, (kx + rx * 0.55) * s, (ky + ry * 0.1) * s), fill=LEO_LIGHT)
        claw = P([(kx - 3.5, ky + 8), (kx + 4.5, ky + 8), (kx - 3.5, ky + 28), (kx - 8.5, ky + 17)])
        pdraw.polygon(claw, fill=LEO_FANG)
    for sx, sy, sr in [(paw_cx - 14, paw_cy - 18, 7.0), (paw_cx + 18, paw_cy - 16, 6.8), (paw_cx + 2, paw_cy - 2, 5.8)]:
        pdraw.ellipse(((sx - sr) * s, (sy - sr) * s, (sx + sr) * s, (sy + sr) * s), fill=LEO_SPOT)
    img.alpha_composite(paw_ov)

    # --- 4. TWISTING HONEY BADGER HEAD WHIPPING AROUND TO BITE BACK! ---
    hx = lerp(618.0, 668.0, twist) + snap * 18.0
    hy = lerp(420.0, 326.0, twist) - snap * 16.0
    head_ang = lerp(22.0, -40.0, twist) - snap * 6.0
    jaw = lerp(0.22, 0.96, smoothstep(0.25, 0.85, twist)) + snap * 0.12

    rad = math.radians(head_ang)
    ca, sa = math.cos(rad), math.sin(rad)
    hs = 2.28

    def hp(lx: float, ly: float) -> Tuple[float, float]:
        rx = lx * ca - ly * sa
        ry = lx * sa + ly * ca
        return ((hx + rx * hs) * s, (hy + ry * hs) * s)

    def hpoly(coords: Sequence[Tuple[float, float]], col: Tuple[int, ...]) -> None:
        draw.polygon([hp(x, y) for x, y in coords], fill=col)

    draw.polygon(
        P(catmull_rom_chain([(collar_x - 10, collar_y - 32), (hx - 24, hy - 34), (hx + 16, hy + 18), (collar_x + 10, collar_y + 32)], 5, closed=True)),
        fill=HB_BLACK,
    )

    j = jaw * 21.0
    hpoly([(8, 4), (48, 0), (55, 12 + j * 0.4), (36, 26 + j), (4, 22 + j * 0.5)], HB_MOUTH)
    hpoly([(14, 15 + j * 0.4), (40, 16 + j * 0.7), (26, 24 + j * 0.7)], HB_TONGUE)
    hpoly([(-4, 14), (24, 28 + j * 0.8), (52, 20 + j), (44, 12 + j * 0.8), (10, 10)], HB_BLACK)

    hpoly(
        catmull_rom_chain([(-30, -14), (-12, -26), (26, -20), (56, -7), (60, 4), (46, 12), (16, 14), (-22, 16), (-34, 2)], 5, closed=True),
        HB_BLACK,
    )
    hpoly(catmull_rom_chain([(-32, -16), (-10, -28), (26, -22), (40, -13), (22, -7), (-22, -4)], 5, closed=True), HB_MANTLE)
    hpoly(catmull_rom_chain([(-24, -22), (18, -22), (34, -14), (14, -14), (-18, -16)], 4, closed=True), HB_MANTLE_HI)
    draw.line([hp(-28, -5), hp(10, -8), hp(36, -12)], fill=HB_MANTLE_EDGE, width=int(5.2 * s))
    hpoly(catmull_rom_chain([(-10, -2), (-20, 2), (-17, 11), (-6, 9)], 4, closed=True), HB_BLACK_HI)

    # Curved sharp snapping fangs
    hpoly([(41, 7), (46.5, 7), (43.0, 22 + j * 0.25)], HB_FANG)
    hpoly([(31, 8), (35.5, 8), (33.0, 18 + j * 0.2)], HB_FANG)
    for ix in (48.5, 52):
        hpoly([(ix - 1.5, 6), (ix + 1.5, 6), (ix, 11.5 + j * 0.1)], HB_FANG)
    hpoly([(38, 19 + j * 0.88), (44, 19 + j * 0.9), (41.0, 6 + j * 0.65)], HB_FANG)
    hpoly([(28, 19 + j * 0.78), (33.5, 19 + j * 0.8), (30.8, 9 + j * 0.6)], HB_FANG)

    ex, ey = hp(19, -3)
    er = 9.0 * s
    draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=(8, 8, 12, 255))
    draw.ellipse((ex - er * 0.85, ey - er * 0.85, ex + er * 0.85, ey + er * 0.85), outline=(105, 110, 126, 210), width=int(2 * s))
    gx, gy = hp(21, -5)
    draw.ellipse((gx - 3.3 * s, gy - 3.3 * s, gx + 3.3 * s, gy + 3.3 * s), fill=(255, 255, 255, 250))

    # Crisp directional rotational motion arc + snap impact sparks in the gap!
    if twist > 0.35:
        mo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        md = ImageDraw.Draw(mo)
        arc_alpha = int(clamp(smoothstep(0.35, 0.75, twist) * 185.0, 0, 190))
        arc1 = quad_bezier((540, 488), (632, 472), (702, 412), steps=16)
        md.line(P(arc1), fill=(255, 224, 148, arc_alpha), width=int(3.6 * s))
        md.polygon(P([(706, 408), (686, 412), (699, 427)]), fill=(255, 224, 148, arc_alpha))

        if twist > 0.62:
            sa_alpha = int(clamp((0.60 + 0.40 * math.sin(t_local * 9.0)) * 225, 75, 235))
            sx0, sy0 = 816.0 + snap * 10.0, 276.0 - snap * 8.0
            for dx, dy in [(-18, -24), (8, -32), (28, -14), (24, 14)]:
                md.line(
                    P([(sx0 + dx * 0.42, sy0 + dy * 0.42), (sx0 + dx * 1.12, sy0 + dy * 1.12)]),
                    fill=(255, 238, 176, sa_alpha),
                    width=int(3.4 * s),
                )
        img.alpha_composite(mo)

    return img.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


# ---------------------------------------------------------------------------
# EXTREME FACE-TO-FACE CLOSE-UP HEADS (Scene 6 Cliffhanger & Thumbnail)
# ---------------------------------------------------------------------------
def _get_cached_faceoff_base(thumbnail_mode: bool = False) -> Image.Image:
    key = "faceoff_base_thumb" if thumbnail_mode else "faceoff_base_scene6"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]
    base = _render_closeup_faceoff_base(thumbnail_mode=thumbnail_mode)
    _CACHE[key] = base
    return base


def render_closeup_faceoff_layer(
    glint_phase: float = 0.0,
    micro_tension: float = 0.0,
    thumbnail_mode: bool = False,
) -> Image.Image:
    """
    Fast cached 2x-supersampled extreme face-to-face close-up with live animated eye glint.
    """
    base = _get_cached_faceoff_base(thumbnail_mode=thumbnail_mode).copy()
    draw = ImageDraw.Draw(base, "RGBA")

    y_shift = 22.0 if thumbnail_mode else -26.0
    sc = 1.08 if thumbnail_mode else 0.96
    gap = 28.0 if thumbnail_mode else 24.0
    hb_ox = 278.0 - gap * 0.5
    hb_oy = 344.0 + y_shift
    hs = 4.60 * sc
    leo_ox = 1006.0 + gap * 0.5
    leo_oy = 340.0 + y_shift
    ls = 5.00 * sc

    glint_scale = 0.86 + 0.30 * math.sin(glint_phase * 2.6)
    ov = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)

    # Honey badger animated specular glint
    gx = hb_ox + 28.2 * hs
    gy = hb_oy - 8.0 * hs
    gr = 2.0 * hs * glint_scale
    od.ellipse((gx - gr, gy - gr, gx + gr, gy + gr), fill=(255, 252, 236, 252))
    if glint_scale > 0.96:
        sp = gr * 2.3
        od.line([(gx - sp, gy), (gx + sp, gy)], fill=(255, 245, 200, 178), width=2)
        od.line([(gx, gy - sp), (gx, gy + sp)], fill=(255, 245, 200, 178), width=2)

    # Leopard animated specular glint
    lgx = leo_ox - 23.2 * ls
    lgy = leo_oy - 17.8 * ls
    lgr = 1.9 * ls * glint_scale
    od.ellipse((lgx - lgr, lgy - lgr, lgx + lgr, lgy + lgr), fill=(255, 255, 255, 252))
    if glint_scale > 0.96:
        sp = lgr * 2.3
        od.line([(lgx - sp, lgy), (lgx + sp, lgy)], fill=(255, 248, 210, 178), width=2)
        od.line([(lgx, lgy - sp), (lgx, lgy + sp)], fill=(255, 248, 210, 178), width=2)

    base.alpha_composite(ov)
    return base


def _render_closeup_faceoff_base(thumbnail_mode: bool = False) -> Image.Image:
    """
    2x-supersampled extreme face-to-face close-up base (cached once per worker!):
    - Honey badger fierce head filling left half (facing right)
    - Leopard fierce head filling right half (facing left)
    - Noses almost touching near center with crisp backlit golden tension gap.
    """
    ss = 2
    W, H = WIDTH * ss, HEIGHT * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = float(ss)

    y_shift = 22.0 if thumbnail_mode else -26.0
    sc = 1.08 if thumbnail_mode else 0.96
    gap = 28.0 if thumbnail_mode else 24.0
    micro_tension = 0.0

    # =========================================================================
    # LEFT SIDE: HONEY BADGER EXTREME CLOSE-UP (facing right)
    # =========================================================================
    hb_ox = (278.0 - gap * 0.5) * s
    hb_oy = (344.0 + y_shift + micro_tension * 2.2) * s
    hs = 4.60 * sc * s

    def HP(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(hb_ox + x * hs, hb_oy + y * hs) for x, y in pts]

    draw.polygon(
        HP(catmull_rom_chain([(-78, -54), (-22, -52), (16, -34), (24, 52), (-78, 66)], 5, closed=True)),
        fill=HB_BLACK,
    )

    # Open snarling mouth + tongue
    draw.polygon(HP([(18, 6), (62, 2), (68, 18), (52, 34), (16, 30)]), fill=HB_MOUTH)
    draw.polygon(HP(catmull_rom_chain([(20, 20), (48, 17), (58, 24), (42, 32), (18, 28)], 4, closed=True)), fill=HB_TONGUE)

    # Lower jaw
    draw.polygon(
        HP(catmull_rom_chain([(-10, 22), (24, 42), (64, 34), (66, 22), (48, 24), (16, 20)], 5, closed=True)),
        fill=HB_BLACK,
    )
    draw.polygon(HP(catmull_rom_chain([(22, 38), (58, 32), (62, 28), (28, 33)], 4, closed=True)), fill=HB_BLACK_HI)

    # Main black wedge face & snout
    draw.polygon(
        HP(
            catmull_rom_chain(
                [
                    (-76, -36),
                    (-22, -46),
                    (28, -32),
                    (58, -14),
                    (73, -4),
                    (73, 8),
                    (58, 14),
                    (24, 15),
                    (-18, 26),
                    (-76, 42),
                ],
                6,
                closed=True,
            )
        ),
        fill=HB_BLACK,
    )
    draw.polygon(HP(catmull_rom_chain([(-36, 4), (16, 2), (24, 16), (-26, 24)], 4, closed=True)), fill=HB_BLACK_HI)

    # Broad silver-white mantle sweeping boldly across crown & forehead
    draw.polygon(
        HP(catmull_rom_chain([(-78, -56), (-18, -56), (34, -36), (52, -20), (30, -14), (-16, -16), (-78, -10)], 6, closed=True)),
        fill=HB_MANTLE,
    )
    # Warm golden-sunset rim light along upper silver crown
    draw.polygon(
        HP(catmull_rom_chain([(-74, -55), (-18, -55), (32, -36), (50, -20), (42, -19), (22, -31), (-24, -47), (-74, -46)], 5, closed=True)),
        fill=(255, 222, 154, 220),
    )
    draw.line(HP(catmull_rom_chain([(-76, -10), (-18, -15), (30, -14), (50, -19)], 6)), fill=HB_MANTLE_EDGE, width=int(7.5 * s))

    for fx0, fy0 in [(-54, -36), (-24, -40), (4, -34), (-38, -24), (-4, -24)]:
        draw.line(HP([(fx0, fy0), (fx0 + 18, fy0 + 4)]), fill=HB_MANTLE_SHADE, width=int(3.0 * s))

    # Tiny tucked black ear
    draw.polygon(HP(catmull_rom_chain([(-22, -6), (-36, 0), (-32, 14), (-16, 11)], 4, closed=True)), fill=HB_BLACK_HI)
    draw.polygon(HP(catmull_rom_chain([(-23, -2), (-32, 2), (-29, 9), (-19, 8)], 4, closed=True)), fill=HB_BLACK_DEEP)

    # Snarl snout wrinkles & leathery black nose
    for wy in (-10, -5):
        draw.line(HP([(42, wy), (56, wy - 2)]), fill=HB_BLACK_HI, width=int(3.0 * s))
    draw.polygon(HP([(64, -8), (74, -5), (74, 4), (65, 7), (60, 0)]), fill=HB_BLACK_DEEP)
    draw.polygon(HP([(67, -6), (73, -4), (72, -1), (66, -2)]), fill=(255, 206, 128, 150))

    # Razor-sharp interlocking curved honey badger canines & incisors
    draw.polygon(HP([(54.5, 9.5), (60.5, 9.0), (59.5, 17.5), (56.8, 24.5), (55.2, 17.5)]), fill=HB_FANG)
    draw.polygon(HP([(42.5, 10.5), (47.2, 10.5), (46.0, 15.5), (44.3, 20.5), (43.0, 15.5)]), fill=HB_FANG)
    for ix in (63, 66.5):
        draw.polygon(HP([(ix - 1.4, 9.5), (ix + 1.4, 9.5), (ix, 15.0)]), fill=HB_FANG)
    draw.polygon(HP([(47.5, 28.0), (53.0, 28.0), (52.0, 20.5), (49.8, 14.5), (48.2, 20.5)]), fill=HB_FANG)
    draw.polygon(HP([(36.0, 27.0), (40.5, 27.0), (39.5, 22.0), (37.8, 17.5), (36.8, 22.0)]), fill=HB_FANG)

    # Intense locked honey badger eye + animated glint
    ex, ey = HP([(26, -6)])[0]
    er = 6.0 * hs
    draw.ellipse((ex - er * 1.15, ey - er * 0.9, ex + er * 1.15, ey + er * 0.9), fill=(6, 6, 10, 255))
    draw.ellipse((ex - er, ey - er * 0.8, ex + er, ey + er * 0.8), outline=(126, 130, 146, 215), width=int(2.4 * s))
    draw.ellipse((ex - er * 0.55, ey - er * 0.45, ex + er * 0.65, ey + er * 0.5), fill=(48, 30, 18, 180))
    draw.ellipse((ex - er * 0.38, ey - er * 0.35, ex + er * 0.38, ey + er * 0.35), fill=(4, 4, 6, 255))
    draw.polygon(HP([(12, -14), (40, -10), (36, -15), (14, -19)]), fill=HB_BLACK)

    # =========================================================================
    # RIGHT SIDE: LEOPARD EXTREME CLOSE-UP (facing left)
    # =========================================================================
    leo_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    leo_mask = Image.new("L", (W, H), 0)
    ldraw = ImageDraw.Draw(leo_layer)
    lmdraw = ImageDraw.Draw(leo_mask)

    leo_ox = (1006.0 + gap * 0.5) * s
    leo_oy = (340.0 + y_shift - micro_tension * 2.2) * s
    ls = 5.00 * sc * s

    def LP(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(leo_ox - x * ls, leo_oy + y * ls) for x, y in pts]

    neck_p = LP(catmull_rom_chain([(-74, -58), (-16, -48), (12, 52), (-74, 68)], 5, closed=True))
    ldraw.polygon(neck_p, fill=LEO_BASE)
    lmdraw.polygon(neck_p, fill=255)

    # Pinned-back far ear
    ldraw.polygon(LP(catmull_rom_chain([(-16, -38), (-32, -62), (-10, -68), (2, -44)], 5, closed=True)), fill=LEO_DARK)

    # Open snarling mouth + tongue
    ldraw.polygon(LP([(14, 6), (56, 2), (62, 18), (44, 38), (10, 32)]), fill=LEO_MOUTH)
    ldraw.polygon(LP(catmull_rom_chain([(16, 20), (40, 18), (50, 26), (34, 34), (16, 30)], 4, closed=True)), fill=LEO_TONGUE)

    # Lower jaw & cream chin
    ldraw.polygon(
        LP(catmull_rom_chain([(-12, 22), (18, 44), (56, 36), (58, 24), (40, 26), (12, 20)], 5, closed=True)),
        fill=LEO_BELLY,
    )
    ldraw.polygon(LP([(32, 25), (57, 24), (54, 30), (30, 30)]), fill=LEO_SPOT)

    # Main leopard skull & snarling muzzle
    skull_p = LP(
        catmull_rom_chain(
            [
                (-74, -40),
                (-28, -50),
                (14, -40),
                (44, -22),
                (65, -12),
                (66, 6),
                (48, 12),
                (18, 14),
                (-22, 28),
                (-74, 42),
            ],
            6,
            closed=True,
        )
    )
    ldraw.polygon(skull_p, fill=LEO_BASE)
    lmdraw.polygon(skull_p, fill=255)

    # Warm golden-hour rim light
    ldraw.polygon(
        LP(
            catmull_rom_chain(
                [(-54, -46), (-18, -48), (18, -38), (46, -21), (63, -12), (54, -10), (32, -22), (4, -34), (-32, -40)],
                5,
                closed=True,
            )
        ),
        fill=(255, 224, 148, 225),
    )

    ldraw.polygon(LP(catmull_rom_chain([(22, 1), (55, -2), (61, 9), (42, 14), (18, 12)], 4, closed=True)), fill=LEO_BELLY)
    ldraw.polygon(LP(catmull_rom_chain([(-24, 6), (6, 12), (0, 28), (-34, 24), (-44, 12)], 4, closed=True)), fill=LEO_BELLY)

    # Clipped rosettes & forehead spots
    c_spots = [
        (-46, -28, 7.5, True), (-22, -34, 5.8, False), (-4, -32, 4.6, False), (12, -26, 3.8, False),
        (-52, -4, 8.5, True), (-32, -16, 5.2, False), (-14, -18, 4.4, False), (-40, 18, 7.5, True),
        (-22, 10, 4.6, False), (-4, 4, 3.8, False), (-56, 36, 8.5, True),
    ]
    mapped_spots = [(leo_ox - x * ls, leo_oy + y * ls, r * ls, is_r) for x, y, r, is_r in c_spots]
    _draw_rosettes_clipped(leo_layer, leo_mask, mapped_spots, seed=77)
    img.alpha_composite(leo_layer)

    # Near rounded ear
    draw.polygon(LP(catmull_rom_chain([(-32, -32), (-50, -56), (-26, -64), (-12, -40)], 5, closed=True)), fill=LEO_SPOT)
    draw.polygon(LP(catmull_rom_chain([(-30, -34), (-42, -52), (-25, -56), (-17, -38)], 5, closed=True)), fill=LEO_BELLY)

    # Snarl nose wrinkles
    for wy in (-12, -7, -2):
        draw.line(LP([(32, wy), (48, wy - 3)]), fill=LEO_DARK, width=int(3.6 * s))

    # Pink-brown nose
    draw.polygon(LP([(57, -10), (67, -8), (67, 2), (58, 5), (53, -2)]), fill=LEO_NOSE)
    draw.polygon(LP([(61, -6), (66, -5), (65, 1), (60, 1)]), fill=LEO_SPOT)

    # Razor-sharp interlocking curved leopard canines & incisors
    draw.polygon(LP([(48.5, 8.5), (54.5, 8.0), (53.5, 17.0), (50.8, 25.5), (49.2, 17.0)]), fill=LEO_FANG)
    draw.polygon(LP([(36.5, 9.5), (41.5, 9.5), (40.3, 15.5), (38.5, 21.0), (37.0, 15.5)]), fill=LEO_FANG)
    for ix in (57, 60.5):
        draw.polygon(LP([(ix - 1.3, 8.5), (ix + 1.3, 8.5), (ix, 14.2)]), fill=LEO_FANG)
    draw.polygon(LP([(41.5, 29.0), (47.2, 29.0), (46.2, 21.0), (44.0, 14.5), (42.3, 21.0)]), fill=LEO_FANG)
    draw.polygon(LP([(30.8, 28.0), (35.5, 28.0), (34.4, 22.5), (32.6, 17.5), (31.5, 22.5)]), fill=LEO_FANG)

    # Blazing emerald-green eye with vertical slit pupil & animated glint
    draw.polygon(LP([(6, -15), (20, -23), (33, -15), (21, -6)]), fill=LEO_SPOT)
    draw.polygon(LP([(10, -15), (20, -21), (29, -15), (20, -8)]), fill=LEO_EYE)
    draw.polygon(LP([(13, -15), (20, -19.5), (26, -15), (20, -10)]), fill=LEO_EYE_BRIGHT)
    draw.polygon(LP([(18.8, -20.5), (21.6, -20.5), (21.2, -8.5), (19.0, -8.5)]), fill=(10, 16, 8, 255))
    draw.polygon(LP([(4, -21), (34, -17), (31, -22), (7, -27)]), fill=LEO_DARK)

    # Dark whisker dots & sleek curved sweeping cream whiskers
    for wdx, wdy in [(42, 4), (48, 6), (53, 4), (46, 9)]:
        wx, wy = LP([(wdx, wdy)])[0]
        r = 1.5 * ls
        draw.ellipse((wx - r, wy - r, wx + r, wy + r), fill=LEO_SPOT)
    for w_pts in [
        [(44, 4), (26, 9), (10, 16)],
        [(48, 6), (30, 13), (12, 23)],
        [(52, 8), (34, 18), (18, 30)],
    ]:
        draw.line(LP(quad_bezier(w_pts[0], w_pts[1], w_pts[2], 10)), fill=(252, 244, 226, 220), width=int(2.6 * s))

    return img.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


# ---------------------------------------------------------------------------
# Scene 4 Armor Hazards (Bees, Porcupine Quills, Bite Marks, Impact Rings)
# ---------------------------------------------------------------------------
def draw_impact_ring(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    progress: float,
    max_r: float = 42.0,
    color: Tuple[int, int, int] = (255, 232, 136),
) -> None:
    if not (0.0 < progress < 1.0):
        return
    u = ease_out_cubic(progress)
    r = lerp(6.0, max_r, u)
    alpha = int(clamp((1.0 - progress) * 245.0, 0, 245))
    w = max(2, int(round(lerp(5.0, 1.8, u))))
    # Subtle dark outer halo so rings pop vividly even against bright sunset sky!
    draw.ellipse((cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1), outline=(36, 18, 12, int(alpha * 0.65)), width=w + 2)
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(color[0], color[1], color[2], alpha), width=w)
    if progress < 0.58:
        s_alpha = int(clamp((1.0 - progress / 0.58) * 235, 0, 235))
        for k in range(6):
            ang = k * (math.tau / 6.0) + 0.35
            x0 = cx + math.cos(ang) * (r * 0.45)
            y0 = cy + math.sin(ang) * (r * 0.45)
            x1 = cx + math.cos(ang) * (r * 1.22)
            y1 = cy + math.sin(ang) * (r * 1.22)
            draw.line([(x0, y0), (x1, y1)], fill=(255, 248, 210, s_alpha), width=2)


def draw_bee(draw: ImageDraw.ImageDraw, x: float, y: float, angle_deg: float, flap: float, scale: float = 1.38) -> None:
    rad = math.radians(angle_deg)
    ca, sa = math.cos(rad), math.sin(rad)

    def p(lx: float, ly: float) -> Tuple[float, float]:
        sx, sy = lx * scale, ly * scale
        return (x + sx * ca - sy * sa, y + sx * sa + sy * ca)

    wy = -10.5 - math.sin(flap * 38.0) * 5.8
    draw.polygon([p(-2, -3), p(-11, wy), p(4, wy - 2), p(6, -3)], fill=(238, 248, 255, 205))
    draw.polygon([p(-6, -2), p(-15, wy + 2), p(-3, wy + 1), p(0, -2)], fill=(224, 240, 255, 175))
    draw_ellipse_rot(draw, x, y, 13.0 * scale, 8.2 * scale, angle_deg, (248, 200, 38, 255), outline=(26, 18, 12, 255), width=max(2, int(round(2 * scale))))
    for sx in (-4, 2):
        draw.line([p(sx, -7.2), p(sx, 7.2)], fill=(24, 18, 14, 255), width=max(3, int(round(3.2 * scale))))
    draw.polygon([p(-12, -2.4), p(-23, 0), p(-12, 2.4)], fill=(28, 22, 20, 255))
    hx, hy = p(11, 0)
    hr = 5.0 * scale
    draw.ellipse((hx - hr, hy - hr, hx + hr, hy + hr), fill=(24, 18, 14, 255))


def draw_porcupine_quill(draw: ImageDraw.ImageDraw, x: float, y: float, angle_deg: float, length: float = 86.0) -> None:
    rad = math.radians(angle_deg)
    ca, sa = math.cos(rad), math.sin(rad)

    def p(lx: float, ly: float) -> Tuple[float, float]:
        return (x + lx * ca - ly * sa, y + lx * sa + ly * ca)

    half = length * 0.5
    hw = max(3.6, length * 0.064)
    draw.polygon(
        [p(-half, 0), p(-half * 0.4, -hw), p(half * 0.5, -hw * 0.78), p(half, 0), p(half * 0.5, hw * 0.78), p(-half * 0.4, hw)],
        fill=(248, 244, 232, 255),
        outline=(30, 22, 18, 235),
    )
    for b0, b1 in [(-0.42, -0.18), (0.04, 0.28), (0.48, 0.72)]:
        draw.polygon([p(half * b0, -hw * 0.84), p(half * b1, -hw * 0.78), p(half * b1, hw * 0.78), p(half * b0, hw * 0.84)], fill=(28, 22, 20, 255))


def draw_bite_mark_strike(draw: ImageDraw.ImageDraw, cx: float, cy: float, bounce_u: float) -> None:
    """Stylized predator fang-bite arcs clamping and rebounding off the thick neck."""
    if not (0.0 < bounce_u < 1.0):
        return
    if bounce_u < 0.35:
        sep = lerp(34.0, 6.0, smoothstep(0.0, 0.35, bounce_u))
        alpha = int(lerp(90, 240, bounce_u / 0.35))
    else:
        u = (bounce_u - 0.35) / 0.65
        sep = lerp(6.0, 48.0, ease_out_cubic(u))
        alpha = int(clamp((1.0 - u) * 240, 0, 240))

    col = (255, 244, 212, alpha)
    rim = (182, 54, 28, int(alpha * 0.85))
    upper = quad_bezier((cx - 32, cy - sep - 6), (cx, cy - sep - 24), (cx + 32, cy - sep - 6), 12)
    draw.line(upper, fill=rim, width=5)
    for fx in (-22, -8, 8, 22):
        fy = cy - sep - (14 if abs(fx) < 12 else 10)
        h = 14 if abs(fx) > 15 else 9
        draw.polygon([(cx + fx - 4, fy), (cx + fx + 4, fy), (cx + fx, fy + h)], fill=col, outline=(48, 22, 14, int(alpha * 0.8)))

    lower = quad_bezier((cx - 30, cy + sep + 6), (cx, cy + sep + 22), (cx + 30, cy + sep + 6), 12)
    draw.line(lower, fill=rim, width=5)
    for fx in (-20, -6, 6, 20):
        fy = cy + sep + (13 if abs(fx) < 12 else 9)
        h = 13 if abs(fx) > 14 else 8
        draw.polygon([(cx + fx - 4, fy), (cx + fx + 4, fy), (cx + fx, fy - h)], fill=col, outline=(48, 22, 14, int(alpha * 0.8)))


# ---------------------------------------------------------------------------
# Editorial Labels & Scale Bars (Gracefully skips text if no system font)
# ---------------------------------------------------------------------------
def draw_label_pill(
    canvas: Image.Image,
    text: str,
    cx: float,
    cy: float,
    alpha_f: float = 1.0,
    font_size: int = 28,
) -> None:
    if alpha_f <= 0.02:
        return
    font = get_font(font_size)
    if font is None:
        return

    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    bbox = odraw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    pad_x, pad_y = 18, 9
    x0 = int(round(cx - tw / 2 - pad_x))
    y0 = int(round(cy - th / 2 - pad_y))
    x1 = int(round(cx + tw / 2 + pad_x))
    y1 = int(round(cy + th / 2 + pad_y))

    bg_a = int(clamp(alpha_f * 195, 0, 200))
    bd_a = int(clamp(alpha_f * 230, 0, 235))
    tx_a = int(clamp(alpha_f * 252, 0, 255))

    odraw.rounded_rectangle(
        (x0, y0, x1, y1),
        radius=12,
        fill=(22, 12, 15, bg_a),
        outline=(248, 198, 98, bd_a),
        width=2,
    )
    odraw.text((cx - tw / 2 - bbox[0], cy - th / 2 - bbox[1]), text, font=font, fill=(255, 246, 224, tx_a))
    canvas.alpha_composite(overlay)


def draw_scale_bar(
    canvas: Image.Image,
    x0: float,
    x1: float,
    y: float,
    progress: float = 1.0,
    alpha_f: float = 1.0,
) -> None:
    if alpha_f <= 0.02 or progress <= 0.02:
        return
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    mid = (x0 + x1) * 0.5
    half = (x1 - x0) * 0.5 * ease_out_cubic(progress)
    ax0, ax1 = mid - half, mid + half
    a = int(clamp(alpha_f * 238, 0, 240))
    col = (255, 234, 172, a)
    shadow = (22, 12, 10, int(a * 0.7))
    draw.line([(ax0, y + 2), (ax1, y + 2)], fill=shadow, width=4)
    draw.line([(ax0, y), (ax1, y)], fill=col, width=3)
    draw.line([(ax0, y - 8), (ax0, y + 8)], fill=col, width=3)
    draw.line([(ax1, y - 8), (ax1, y + 8)], fill=col, width=3)
    canvas.alpha_composite(ov)


# ---------------------------------------------------------------------------
# Camera Crop+Resize & Post-Processing (Vignette + Film Grain)
# ---------------------------------------------------------------------------
def apply_camera_transform(
    img: Image.Image,
    zoom: float = 1.0,
    pan_x: float = 0.0,
    pan_y: float = 0.0,
    shake_x: float = 0.0,
    shake_y: float = 0.0,
) -> Image.Image:
    zoom = max(1.0, zoom)
    if abs(zoom - 1.0) < 1e-4 and abs(pan_x) < 0.05 and abs(pan_y) < 0.05 and abs(shake_x) < 0.05 and abs(shake_y) < 0.05:
        return img

    cw = WIDTH / zoom
    ch = HEIGHT / zoom
    cx = WIDTH * 0.5 + pan_x + shake_x
    cy = HEIGHT * 0.5 + pan_y + shake_y
    x0 = clamp(cx - cw * 0.5, 0.0, WIDTH - cw)
    y0 = clamp(cy - ch * 0.5, 0.0, HEIGHT - ch)
    return img.resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))


def apply_film_finish(img: Image.Image, frame_idx: int) -> Image.Image:
    img.alpha_composite(get_vignette())
    grain_bank = get_grain_bank()
    img.alpha_composite(grain_bank[frame_idx % len(grain_bank)])
    return img


# ---------------------------------------------------------------------------
# 6 SCENES (0-9s, 9-19s, 19-33s, 33-45s, 45-55s, 55-63s)
# ---------------------------------------------------------------------------
def render_scene_1_crisis(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """0-9s CRISIS: Leopard lunges from right, jaws clamped near badger's neck/shoulder; badger low & braced."""
    u = clamp(t / 9.0)
    cam_pan = lerp(-18.0, 22.0, smootherstep(0.0, 1.0, u))

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=cam_pan,
        horizon_y=452.0,
        sun_pos=(560.0, 385.0),
        sun_radius=128,
        acacia_specs=[(165, 325, 0.54, False), (1085, 290, 0.72, True)],
    )
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="midground", shake_intensity=0.45)

    lunge_u = ease_out_cubic(clamp(t / 1.65))
    struggle = math.sin(t * 6.5) * 4.5 * smoothstep(1.2, 2.5, t)

    # Soft ground shadows
    draw_soft_shadow(canvas, 225, 522, 600, 578, alpha=118)
    draw_soft_shadow(canvas, 530, 512, 1110, 576, alpha=118)

    # Back dust burst rising behind their clash so jaws & neck stay 100% crisp & readable!
    burst_int = 0.72 + 0.35 * (1.0 - smoothstep(0.0, 3.5, t))
    draw_dust_puff_cloud(canvas, 515, 530, t, seed=1, scale=1.18, intensity=burst_int)

    # Honey badger low and braced left-of-center
    hb = render_badger_sprite(
        pose="braced",
        width_px=345,
        facing_right=True,
        anim_phase=t,
        head_tilt_deg=-18.0 + math.sin(t * 5.0) * 3.5,
        jaw_open=0.72,
    )
    hb_x = int(round(214 - lunge_u * 18 + struggle * 0.6))
    hb_y = int(round(366 + abs(struggle) * 0.4))
    canvas.alpha_composite(hb, (hb_x, hb_y))

    # Leopard lunging explosively from right, jaws clamped right near badger's neck/shoulder
    leo = render_leopard_sprite(
        pose="lunge",
        width_px=650,
        facing_left=True,
        anim_phase=t,
        jaw_open=0.80 + 0.12 * math.sin(t * 5.8),
        snarl=0.95,
    )
    leo_x = int(round(lerp(680, 492, lunge_u) + struggle))
    leo_y = int(round(lerp(212, 250, lunge_u) + math.sin(t * 6.5) * 2.5))
    canvas.alpha_composite(leo, (leo_x, leo_y))

    # Low ground-level dust puffs kicked up under paws (never blocking jaws/faces!)
    draw_dust_puff_cloud(canvas, 475, 560, t * 1.1, seed=11, scale=0.88, intensity=0.82)
    draw_dust_puff_cloud(canvas, 920, 548, t * 1.15, seed=2, scale=0.95, intensity=0.85)

    draw_dust_particles(canvas, t, cam_pan_x=cam_pan, density=46, drift_speed=1.35)
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="foreground", shake_intensity=0.82, center_gap=True)

    zoom = lerp(1.00, 1.095, smootherstep(0.0, 1.0, u))
    impact_shake = math.exp(-max(0.0, t - 1.1) * 2.6) * smoothstep(0.8, 1.25, t) * 5.0
    sx = math.sin(t * 42.0) * impact_shake
    sy = math.cos(t * 37.0) * impact_shake * 0.7
    return canvas, zoom, lerp(-8.0, -24.0, u), lerp(0.0, -8.0, u), sx, sy


def render_scene_2_size_gap(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """9-19s SIZE GAP: Both animals side profile facing each other, leopard towering, '60+ kg' & '12 kg' + scale bars."""
    tl = t - 9.0
    u = clamp(tl / 10.0)
    cam_pan = lerp(-16.0, 16.0, smootherstep(0.0, 1.0, u))

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=cam_pan,
        horizon_y=458.0,
        sun_pos=(635.0, 392.0),
        sun_radius=134,
        acacia_specs=[(138, 326, 0.56, False), (1145, 305, 0.64, True)],
    )
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="midground", shake_intensity=0.08)

    draw_soft_shadow(canvas, 238, 522, 512, 560, alpha=115)
    draw_soft_shadow(canvas, 635, 518, 1082, 564, alpha=120)

    look_up = lerp(-14.0, -28.0, smootherstep(0.8, 3.8, tl))
    hb = render_badger_sprite(
        pose="standing",
        width_px=278,
        facing_right=True,
        anim_phase=t,
        head_tilt_deg=look_up,
        jaw_open=0.0,
    )
    canvas.alpha_composite(hb, (240, 382))

    leo = render_leopard_sprite(
        pose="standing",
        width_px=605,
        facing_left=True,
        anim_phase=t,
        jaw_open=0.0,
        snarl=0.12,
    )
    canvas.alpha_composite(leo, (562, 148))

    # Thin scale bars directly under each animal (above bottom 120px captions zone)
    bar_prog = smoothstep(0.8, 2.2, tl)
    bar_alpha = smoothstep(0.7, 1.5, tl) * (1.0 - smoothstep(9.2, 10.0, tl))
    draw_scale_bar(canvas, 252, 488, 574, progress=bar_prog, alpha_f=bar_alpha)
    draw_scale_bar(canvas, 636, 1068, 574, progress=bar_prog, alpha_f=bar_alpha)

    # Small clean editorial labels + leader ticks
    leo_lbl_a = smoothstep(1.0, 2.0, tl) * (1.0 - smoothstep(9.2, 10.0, tl))
    hb_lbl_a = smoothstep(2.2, 3.2, tl) * (1.0 - smoothstep(9.2, 10.0, tl))
    draw_label_pill(canvas, "60+ kg", 832, 134, alpha_f=leo_lbl_a, font_size=28)
    draw_label_pill(canvas, "12 kg", 376, 326, alpha_f=hb_lbl_a, font_size=28)

    ticks = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    tdraw = ImageDraw.Draw(ticks)
    if leo_lbl_a > 0.05:
        tdraw.line([(832, 162), (832, 184)], fill=(255, 224, 146, int(185 * leo_lbl_a)), width=2)
    if hb_lbl_a > 0.05:
        tdraw.line([(376, 354), (376, 376)], fill=(255, 224, 146, int(185 * hb_lbl_a)), width=2)
    canvas.alpha_composite(ticks)

    draw_dust_particles(canvas, t, cam_pan_x=cam_pan, density=32, drift_speed=0.75, avoid_zones=[(750, 95, 920, 175), (300, 290, 455, 365)])
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="foreground", shake_intensity=0.06, center_gap=True)

    zoom = lerp(1.00, 1.055, smootherstep(0.0, 1.0, u))
    return canvas, zoom, lerp(-12.0, 10.0, u), lerp(0.0, -6.0, u), 0.0, 0.0


def render_scene_3_twist(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """19-33s THE TWIST: Close-up hero mechanic — paw pins badger; loose skin stretches/wrinkles as badger rotates inside to snap back."""
    tl = t - 19.0
    u = clamp(tl / 14.0)
    cam_pan = lerp(-10.0, 18.0, smootherstep(0.0, 1.0, u))

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=cam_pan,
        horizon_y=420.0,
        sun_pos=(315.0, 305.0),
        sun_radius=152,
        dramatic=True,
        acacia_specs=[(160, 278, 0.64, False)],
    )
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="midground", shake_intensity=0.25)

    twist = smootherstep(1.2, 6.8, tl)
    snap = smoothstep(5.8, 7.2, tl) * (0.55 + 0.45 * math.sin((tl - 5.8) * 5.5))

    hero = render_twist_hero_layer(twist=twist, snap=snap, t_local=tl)
    canvas.alpha_composite(hero)

    draw_dust_puff_cloud(canvas, 590, 575, tl, seed=3, scale=0.82, intensity=0.52 + 0.30 * twist)
    draw_dust_particles(canvas, t, cam_pan_x=cam_pan, density=42, drift_speed=1.1, golden_boost=1.15)
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="foreground", shake_intensity=0.35 * twist, center_gap=True)

    zoom = lerp(1.00, 1.075, smootherstep(0.0, 1.0, u))
    sx = math.sin(tl * 28.0) * snap * 2.2
    sy = math.cos(tl * 23.0) * snap * 1.6
    return canvas, zoom, lerp(-14.0, 22.0, u), lerp(4.0, -14.0, u), sx, sy


def render_scene_4_armor(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """33-45s ARMOR: Badger center proud stance; bees/quills/bite marks bounce off with impact rings; '6 mm skin'; hesitant circling leopard."""
    tl = t - 33.0
    u = clamp(tl / 12.0)
    cam_pan = lerp(-18.0, 18.0, smootherstep(0.0, 1.0, u))

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    # Position sun slightly off-center-left so the center armor impact rings & '6 mm skin' pop crisply against warm amber sky!
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=cam_pan,
        horizon_y=446.0,
        sun_pos=(375.0, 378.0),
        sun_radius=128,
        acacia_specs=[(185, 310, 0.56, False), (1095, 298, 0.66, True)],
    )
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="midground", shake_intensity=0.1)

    # Hesitant leopard circling warily in midground background (clear separation from badger's left-facing snout)
    leo_bg_x = int(round(lerp(840, 185, smootherstep(0.0, 0.72, u)) + math.sin(tl * 1.1) * 16))
    leo_facing_left = u < 0.78
    leo_bg = render_leopard_sprite(
        pose="standing",
        width_px=274,
        facing_left=leo_facing_left,
        anim_phase=t * 1.15,
        jaw_open=0.0,
        snarl=0.28,
    )
    bg_haze = Image.new("RGBA", leo_bg.size, (196, 118, 62, 52))
    _, _, _, a_c = leo_bg.split()
    haze_a = ImageChops.multiply(bg_haze.split()[3], a_c)
    leo_bg = Image.alpha_composite(leo_bg, Image.merge("RGBA", (bg_haze.split()[0], bg_haze.split()[1], bg_haze.split()[2], haze_a)))

    draw_soft_shadow(canvas, leo_bg_x + 42, 468, leo_bg_x + 240, 490, alpha=78)
    canvas.alpha_composite(leo_bg, (leo_bg_x, 300))

    # Center-frame hero honey badger in proud, unshakeable stance facing left toward the circling leopard
    draw_soft_shadow(canvas, 488, 524, 902, 578, alpha=130)
    hb = render_badger_sprite(
        pose="proud",
        width_px=420,
        facing_right=False,
        anim_phase=t,
        head_tilt_deg=-11.0 + math.sin(t * 1.8) * 2.5,
        jaw_open=0.15 if tl > 8.5 else 0.0,
    )
    canvas.alpha_composite(hb, (486, 276))

    # Draw all animated armor hazards & impact rings onto a crisp RGBA overlay
    haz_ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(haz_ov)

    # 1. Bees buzzing in and bouncing off the thick silver mantle (impact rings touch the badger's back!)
    bee_events = [
        (0.5, 515, 225, 668, 392, 530, 268),
        (2.4, 610, 195, 730, 390, 625, 240),
        (5.0, 540, 220, 678, 392, 558, 260),  # Active impact & bounce right at tl=6.0 (t=39)!
        (7.4, 635, 195, 755, 392, 660, 240),
        (9.6, 535, 215, 676, 392, 552, 258),
    ]
    for t0, sx0, sy0, ix, iy, ex, ey in bee_events:
        age = tl - t0
        if 0.0 <= age <= 2.3:
            if age < 0.72:
                p = smootherstep(0.0, 0.72, age)
                bx = lerp(sx0, ix, p)
                by = lerp(sy0, iy, p) + math.sin(age * 16.0) * 5.0
                ang = math.degrees(math.atan2(iy - sy0, ix - sx0))
                draw_bee(hdraw, bx, by, ang, t, scale=1.38)
            else:
                p = ease_out_cubic((age - 0.72) / 1.58)
                bx = lerp(ix, ex, p)
                by = lerp(iy, ey, p) - math.sin(p * math.pi) * 38.0
                ang = math.degrees(math.atan2(ey - iy, ex - ix)) + p * 160.0
                draw_bee(hdraw, bx, by, ang, t, scale=1.38)
                draw_impact_ring(hdraw, ix, iy, (age - 0.72) / 0.85, max_r=44.0)

    # 2. Porcupine quills flying in and glancing cleanly off his back (bigger & touching mantle!)
    quill_events = [
        (1.4, 980, 195, 780, 394, 910, 210),
        (3.8, 435, 220, 646, 394, 468, 238),
        (5.25, 975, 205, 772, 393, 905, 215),  # Active impact & bounce right at tl=6.0 (t=39)!
        (8.0, 445, 210, 656, 393, 478, 226),
        (10.0, 975, 200, 778, 394, 905, 212),
    ]
    for t0, sx0, sy0, ix, iy, ex, ey in quill_events:
        age = tl - t0
        if 0.0 <= age <= 2.2:
            if age < 0.55:
                p = ease_out_cubic(age / 0.55)
                qx = lerp(sx0, ix, p)
                qy = lerp(sy0, iy, p)
                ang = math.degrees(math.atan2(iy - sy0, ix - sx0))
                draw_porcupine_quill(hdraw, qx, qy, ang, length=86.0)
            else:
                p = ease_out_cubic((age - 0.55) / 1.65)
                qx = lerp(ix, ex, p)
                qy = lerp(iy, ey, p) - math.sin(p * math.pi) * 48.0
                ang = math.degrees(math.atan2(ey - iy, ex - ix)) + p * 210.0
                draw_porcupine_quill(hdraw, qx, qy, ang, length=86.0)
                draw_impact_ring(hdraw, ix, iy, (age - 0.55) / 0.85, max_r=50.0, color=(255, 246, 196))

    # 3. Stylized predator bite-mark arcs clamping & rebounding off thick shoulder mantle (behind ear so head stays unobstructed)
    for t0, bx, by in [(2.6, 672, 404), (5.52, 670, 404), (8.6, 672, 404)]:
        age = tl - t0
        if 0.0 <= age <= 1.65:
            bu = age / 1.65
            draw_bite_mark_strike(hdraw, bx, by, bu)
            if bu > 0.34:
                draw_impact_ring(hdraw, bx, by, (bu - 0.34) / 0.58, max_r=54.0, color=(255, 216, 128))

    # Leader line from "6 mm skin" callout directly down onto the thick silver back mantle
    lbl_a = smoothstep(0.6, 1.5, tl) * (1.0 - smoothstep(11.1, 12.0, tl))
    if lbl_a > 0.05:
        la = int(clamp(lbl_a * 238, 0, 240))
        hdraw.line([(724, 242), (724, 390)], fill=(30, 14, 10, int(la * 0.65)), width=5)
        hdraw.line([(724, 242), (724, 390)], fill=(255, 232, 156, la), width=2)
        hdraw.ellipse((717, 384, 731, 398), fill=(255, 240, 178, la), outline=(28, 16, 12, la), width=2)
    canvas.alpha_composite(haz_ov)

    draw_label_pill(canvas, "6 mm skin", 724, 212, alpha_f=lbl_a, font_size=28)

    draw_dust_particles(canvas, t, cam_pan_x=cam_pan, density=36, drift_speed=0.85)
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="foreground", shake_intensity=0.14, center_gap=True)

    zoom = lerp(1.00, 1.06, smootherstep(0.0, 1.0, u))
    return canvas, zoom, lerp(-8.0, 8.0, u), lerp(0.0, -8.0, u), 0.0, 0.0


def render_scene_5_counterattack(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """45-55s COUNTERATTACK: Badger charges & bites at leopard's face/paw; leopard rears up toward acacia tree; fastest motion + micro camera shake."""
    tl = t - 45.0
    u = clamp(tl / 10.0)
    cam_pan = lerp(-24.0, 32.0, ease_in_out_cubic(u))

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=cam_pan,
        horizon_y=462.0,
        sun_pos=(460.0, 385.0),
        sun_radius=140,
        dramatic=True,
        acacia_specs=[(150, 328, 0.50, False), (1055, 118, 1.24, True)],
    )
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="midground", shake_intensity=0.95)

    charge_u = ease_out_cubic(clamp(tl / 4.2))
    clash_pulse = math.sin(tl * 8.2) * 12.0 * smoothstep(2.0, 3.8, tl)

    draw_soft_shadow(canvas, 240 + charge_u * 185, 535, 560 + charge_u * 185, 582, alpha=120)
    draw_soft_shadow(canvas, 690, 524, 1030, 578, alpha=126)

    # Background billowing golden dust behind the charge so both silhouettes pop vividly!
    draw_dust_puff_cloud(canvas, 390 + charge_u * 65, 525, tl * 1.55, seed=5, scale=1.22, intensity=0.95)
    draw_dust_puff_cloud(canvas, 825, 535, tl * 1.45, seed=6, scale=1.18, intensity=0.90)

    # Leopard rearing up toward the acacia tree on the right, claws swiping downward
    leo = render_leopard_sprite(
        pose="rearing",
        width_px=520,
        facing_left=True,
        anim_phase=t * 1.45,
        jaw_open=0.92,
        snarl=1.0,
    )
    leo_x = int(round(lerp(565, 622, charge_u) + clash_pulse * 0.5))
    leo_y = int(round(lerp(132, 92, ease_out_cubic(clamp(tl / 5.5))) - abs(clash_pulse) * 0.3))
    canvas.alpha_composite(leo, (leo_x, leo_y))

    # Honey badger charging explosively from left & leaping upward to bite at leopard's face/paw!
    hb = render_badger_sprite(
        pose="charge",
        width_px=375,
        facing_right=True,
        anim_phase=t * 1.6,
        jaw_open=1.0,
    )
    hb_x = int(round(lerp(115, 368, charge_u) + clash_pulse))
    hb_y = int(round(lerp(335, 272, charge_u) - abs(math.sin(tl * 6.0)) * 18.0))
    canvas.alpha_composite(hb, (hb_x, hb_y))

    # Sleek tapered translucent claw-rake arcs in the clash zone!
    slash_ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(slash_ov)
    streak_a = int(clamp((0.55 + 0.45 * math.sin(tl * 11.0)) * 200, 70, 210))
    for k in range(3):
        off = k * 15
        arc = quad_bezier((740 - off, 278 + off), (682 - off, 322 + off), (624 - off, 386 + off), 14)
        ws = [math.sin((i / max(1, len(arc) - 1)) * math.pi) * (3.2 - k * 0.5) for i in range(len(arc))]
        sdraw.polygon(thick_ribbon(arc, ws), fill=(255, 236, 178, streak_a))
    for k in range(3):
        off = k * 12
        arc2 = quad_bezier((606 + off, 392 + off), (650 + off, 342 + off), (692 + off, 294 + off), 12)
        ws2 = [math.sin((i / max(1, len(arc2) - 1)) * math.pi) * (2.8 - k * 0.4) for i in range(len(arc2))]
        sdraw.polygon(thick_ribbon(arc2, ws2), fill=(246, 250, 255, int(streak_a * 0.85)))
    canvas.alpha_composite(slash_ov)

    # Low foreground dust puffs kicked up right along the savanna floor
    draw_dust_puff_cloud(canvas, 505 + charge_u * 60, 582, tl * 1.65, seed=15, scale=0.92, intensity=0.82)
    draw_dust_puff_cloud(canvas, 775, 580, tl * 1.5, seed=16, scale=0.88, intensity=0.78)

    draw_dust_particles(canvas, t, cam_pan_x=cam_pan, density=58, drift_speed=2.1, golden_boost=1.2)
    draw_grass_layer(canvas, t, cam_pan_x=cam_pan, layer="foreground", shake_intensity=1.05, center_gap=True)

    zoom = lerp(1.02, 1.11, smootherstep(0.0, 1.0, u))
    shake_mag = 4.2 * (0.65 + 0.35 * math.sin(tl * 4.5))
    sx = math.sin(tl * 39.0) * shake_mag + math.cos(tl * 61.0) * shake_mag * 0.45
    sy = math.cos(tl * 47.0) * shake_mag * 0.8
    return canvas, zoom, lerp(-10.0, 18.0, u), lerp(4.0, -14.0, u), sx, sy


def render_scene_6_cliffhanger(t: float) -> Tuple[Image.Image, float, float, float, float, float]:
    """55-63s CLIFFHANGER FREEZE: Extreme face-to-face, noses almost touching, both snarling, eyes locked, motion nearly frozen. NO text."""
    tl = t - 55.0
    u = clamp(tl / 8.0)

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=lerp(-4.0, 4.0, u),
        horizon_y=486.0,
        sun_pos=(640.0, 320.0),
        sun_radius=178,
        dramatic=True,
        acacia_specs=[(640, 342, 0.46, False)],
    )

    if "s6_beam" not in _CACHE:
        beam = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        bdraw = ImageDraw.Draw(beam)
        bdraw.ellipse((520, 140, 760, 520), fill=(255, 206, 102, 64))
        _CACHE["s6_beam"] = beam.filter(ImageFilter.GaussianBlur(radius=32))
    canvas.alpha_composite(_CACHE["s6_beam"])  # type: ignore[arg-type]

    micro_tension = math.sin(tl * 0.9) * 0.35 * (1.0 - smoothstep(4.0, 7.5, tl))
    faceoff = render_closeup_faceoff_layer(
        glint_phase=tl,
        micro_tension=micro_tension,
        thumbnail_mode=False,
    )
    canvas.alpha_composite(faceoff)

    # Fine golden dust motes hanging in the light (keep eyes clear!)
    draw_dust_particles(
        canvas,
        t * 0.38,
        cam_pan_x=0.0,
        density=46,
        drift_speed=0.45,
        golden_boost=1.30,
        avoid_zones=[(310, 220, 460, 360), (820, 180, 990, 330)],
    )
    draw_grass_layer(canvas, t * 0.45, cam_pan_x=0.0, layer="foreground", shake_intensity=0.02, center_gap=True)

    zoom = lerp(1.00, 1.048, smootherstep(0.0, 0.88, u))
    return canvas, zoom, 0.0, lerp(0.0, -10.0, u), 0.0, 0.0


# ---------------------------------------------------------------------------
# Frame Router & Thumbnail Renderer
# ---------------------------------------------------------------------------
def _render_single_scene_frame(t: float) -> Image.Image:
    if t < 9.0:
        canvas, z, px, py, sx, sy = render_scene_1_crisis(t)
    elif t < 19.0:
        canvas, z, px, py, sx, sy = render_scene_2_size_gap(t)
    elif t < 33.0:
        canvas, z, px, py, sx, sy = render_scene_3_twist(t)
    elif t < 45.0:
        canvas, z, px, py, sx, sy = render_scene_4_armor(t)
    elif t < 55.0:
        canvas, z, px, py, sx, sy = render_scene_5_counterattack(t)
    else:
        canvas, z, px, py, sx, sy = render_scene_6_cliffhanger(t)
    return apply_camera_transform(canvas, zoom=z, pan_x=px, pan_y=py, shake_x=sx, shake_y=sy)


def render_frame(t: float, frame_idx: Optional[int] = None) -> Image.Image:
    """Render deterministic 1280x720 RGB frame at timestamp t (0.0 .. 63.0s)."""
    t = clamp(t, 0.0, DURATION)
    if frame_idx is None:
        frame_idx = int(round(t * FPS))

    boundaries = (9.0, 19.0, 33.0, 45.0, 55.0)
    xfade = 0.25
    img = _render_single_scene_frame(t)
    for b in boundaries:
        if b - xfade * 0.5 < t < b + xfade * 0.5:
            alpha = smoothstep(b - xfade * 0.5, b + xfade * 0.5, t)
            img_a = _render_single_scene_frame(b - 0.001)
            img_b = _render_single_scene_frame(b + 0.001)
            img = Image.blend(img_a, img_b, alpha)
            break

    if t < 0.45:
        fade = smoothstep(0.0, 0.45, t)
        dark = Image.new("RGBA", (WIDTH, HEIGHT), (16, 8, 12, 255))
        img = Image.blend(dark, img, fade)

    img = apply_film_finish(img, frame_idx)
    return img.convert("RGB")


def render_thumbnail() -> Image.Image:
    """
    1280x720 dramatic sunset savanna thumbnail:
    Leopard and honey badger face-to-face filling the whole frame, absolutely NO text.
    """
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(
        canvas,
        cam_pan_x=0.0,
        horizon_y=512.0,
        sun_pos=(640.0, 355.0),
        sun_radius=205,
        dramatic=True,
        acacia_specs=[(640, 360, 0.52, False)],
    )

    blaze = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(blaze)
    bdraw.ellipse((460, 105, 820, 610), fill=(255, 192, 72, 92))
    blaze = blaze.filter(ImageFilter.GaussianBlur(radius=36))
    canvas.alpha_composite(blaze)

    faceoff = render_closeup_faceoff_layer(
        glint_phase=0.58,
        micro_tension=0.0,
        thumbnail_mode=True,
    )
    canvas.alpha_composite(faceoff)

    draw_dust_particles(
        canvas,
        12.5,
        cam_pan_x=0.0,
        density=58,
        drift_speed=0.6,
        golden_boost=1.40,
        avoid_zones=[(310, 240, 480, 420), (800, 190, 990, 360)],
    )
    draw_grass_layer(canvas, 3.2, cam_pan_x=0.0, layer="foreground", shake_intensity=0.04, center_gap=True)

    canvas = apply_camera_transform(canvas, zoom=1.03, pan_x=0.0, pan_y=-4.0)
    canvas = apply_film_finish(canvas, frame_idx=0)
    return canvas.convert("RGB")


# ---------------------------------------------------------------------------
# Parallel Video Rendering Pipeline (Piped Directly to ffmpeg)
# ---------------------------------------------------------------------------
def _worker_render_rgb_bytes(frame_idx: int) -> bytes:
    t = frame_idx / FPS
    img = render_frame(t, frame_idx=frame_idx)
    return img.tobytes()


def render_video(out_path: str, workers: Optional[int] = None) -> None:
    if workers is None:
        workers = min(4, max(1, os.cpu_count() or 1))

    cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-r", str(FPS),
        "-i", "-",
        "-an",
        "-c:v", "libx264",
        "-crf", "18",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        out_path,
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    try:
        if workers <= 1:
            for i in range(TOTAL_FRAMES):
                proc.stdin.write(_worker_render_rgb_bytes(i))
        else:
            batch_size = workers * 6
            with mp.Pool(processes=workers) as pool:
                for start in range(0, TOTAL_FRAMES, batch_size):
                    end = min(TOTAL_FRAMES, start + batch_size)
                    frames_bytes = pool.map(_worker_render_rgb_bytes, range(start, end))
                    for raw in frames_bytes:
                        proc.stdin.write(raw)
        proc.stdin.close()
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"ffmpeg exited with status {ret}")
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass
        raise


# ---------------------------------------------------------------------------
# CLI Entrypoint
# ---------------------------------------------------------------------------
def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Render 63s golden-hour wildlife demo (Leopard vs Honey Badger)."
    )
    parser.add_argument("--out", metavar="VIDEO_MP4", help="Render full 63.0s 1280x720@24fps H.264 video.")
    parser.add_argument(
        "--still",
        nargs=2,
        metavar=("SECONDS", "OUT_PNG"),
        help="Render a single frame at the given timestamp in seconds.",
    )
    parser.add_argument("--thumb", metavar="OUT_PNG", help="Render 1280x720 face-to-face thumbnail (no text).")
    args = parser.parse_args(argv)

    if not (args.out or args.still or args.thumb):
        parser.print_help()
        return 1

    if args.still:
        sec = float(args.still[0])
        out_png = args.still[1]
        img = render_frame(sec)
        img.save(out_png, "PNG")

    if args.thumb:
        img = render_thumbnail()
        img.save(args.thumb, "PNG")

    if args.out:
        render_video(args.out)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
