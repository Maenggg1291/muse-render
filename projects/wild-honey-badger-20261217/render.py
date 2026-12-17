#!/usr/bin/env python3
"""
Wild & Curious — Full Longform Wildlife Renderer (42 Scenes, 1280x720, 24fps)
"This Leopard Grabbed the Wrong Honey Badger"
Pure local Python 3 + Pillow + ffmpeg subprocess renderer.
Style: Polished flat 2.5D "Tall Tale / Deep Dive" golden-hour savanna animation.
Reads timing.json from the same directory for exact scene timings & total duration.
"""

import argparse
import json
import math
import multiprocessing as mp
import os
import random
import subprocess
from typing import Callable, Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

# ---------------------------------------------------------------------------
# Constants, Timing Loader & Palette
# ---------------------------------------------------------------------------
WIDTH = 1280
HEIGHT = 720
MASTER_SEED = 20261213
XFADE_SEC = 0.25

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
TIMING_PATH = os.path.join(SCRIPT_DIR, "timing.json")


def _load_timing(path: str = TIMING_PATH) -> Tuple[List[Dict[str, float]], float, int]:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    fps = int(data.get("fps", 24))
    total_sec = float(data["totalSec"])
    scenes: List[Dict[str, float]] = []
    for raw in data["scenes"]:
        st = float(raw["startSec"])
        dur = float(raw["durSec"])
        scenes.append(
            {
                "id": str(raw["id"]),
                "startSec": st,
                "durSec": dur,
                "endSec": st + dur,
                "audioSec": float(raw.get("audioSec", dur)),
            }
        )
    return scenes, total_sec, fps


SCENES, DURATION, FPS = _load_timing()
TOTAL_FRAMES = int(round(DURATION * FPS))
SCENE_BOUNDARIES: List[Tuple[float, int, int]] = [
    (SCENES[i + 1]["startSec"], i, i + 1) for i in range(len(SCENES) - 1)
]

# Sky palettes by mood
SKY_PALETTES: Dict[str, List[Tuple[float, Tuple[int, int, int]]]] = {
    "golden": [
        (0.00, (28, 18, 46)),
        (0.20, (84, 32, 58)),
        (0.44, (176, 66, 38)),
        (0.68, (232, 128, 44)),
        (0.86, (249, 194, 86)),
        (1.00, (253, 222, 134)),
    ],
    "dramatic": [
        (0.00, (18, 10, 32)),
        (0.22, (76, 20, 44)),
        (0.46, (182, 50, 26)),
        (0.70, (240, 122, 34)),
        (0.88, (254, 194, 74)),
        (1.00, (255, 224, 124)),
    ],
    "dusk": [
        (0.00, (22, 18, 52)),
        (0.26, (66, 34, 78)),
        (0.52, (148, 62, 72)),
        (0.76, (218, 118, 64)),
        (0.92, (246, 178, 92)),
        (1.00, (252, 208, 126)),
    ],
    "night": [
        (0.00, (8, 12, 30)),
        (0.28, (14, 24, 54)),
        (0.56, (22, 38, 76)),
        (0.80, (32, 54, 96)),
        (1.00, (46, 72, 112)),
    ],
    "somber": [
        (0.00, (26, 22, 34)),
        (0.28, (54, 40, 48)),
        (0.58, (96, 64, 56)),
        (0.82, (134, 92, 68)),
        (1.00, (162, 116, 82)),
    ],
    "dawn": [
        (0.00, (36, 24, 62)),
        (0.24, (112, 48, 78)),
        (0.50, (206, 98, 78)),
        (0.74, (248, 166, 92)),
        (0.90, (255, 218, 134)),
        (1.00, (255, 240, 182)),
    ],
    "sunset_deep": [
        (0.00, (18, 10, 34)),
        (0.25, (64, 18, 48)),
        (0.52, (152, 40, 38)),
        (0.76, (224, 94, 38)),
        (0.92, (248, 162, 64)),
        (1.00, (255, 204, 106)),
    ],
    "card": [
        (0.00, (18, 12, 26)),
        (0.35, (42, 22, 34)),
        (0.70, (74, 36, 28)),
        (1.00, (46, 22, 18)),
    ],
}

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
INK_OUTLINE = (22, 14, 14, 255)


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
    steps_per_seg: int = 7,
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
    steps: int = 20,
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
    color: Tuple[int, int, int] = (22, 10, 8),
) -> None:
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    rx = (x1 - x0) * 0.5
    ry = (y1 - y0) * 0.5
    for scale, frac in [(1.12, 0.25), (1.0, 0.45), (0.82, 0.72), (0.60, 1.0)]:
        a = int(alpha * frac)
        od.ellipse(
            (cx - rx * scale, cy - ry * scale, cx + rx * scale, cy + ry * scale),
            fill=(color[0], color[1], color[2], a),
        )
    canvas.alpha_composite(ov)


def tint_sprite(sprite: Image.Image, color: Tuple[int, int, int], strength: int) -> Image.Image:
    """Apply subtle atmospheric haze/tint onto sprite preserving its alpha mask."""
    if strength <= 0:
        return sprite
    haze = Image.new("RGBA", sprite.size, (color[0], color[1], color[2], strength))
    _, _, _, a_c = sprite.split()
    haze_a = ImageChops.multiply(haze.split()[3], a_c)
    return Image.alpha_composite(
        sprite, Image.merge("RGBA", (haze.split()[0], haze.split()[1], haze.split()[2], haze_a))
    )


def fade_sprite(sprite: Image.Image, opacity: float) -> Image.Image:
    opacity = clamp(opacity)
    if opacity >= 0.999:
        return sprite
    r, g, b, a = sprite.split()
    a = a.point(lambda p: int(p * opacity))
    return Image.merge("RGBA", (r, g, b, a))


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
# Precomputed Environment Layers (Sky, Sun/Moon, Ground, Vignette, Grain, Acacia)
# ---------------------------------------------------------------------------
def get_sky_image(mood: str = "golden") -> Image.Image:
    key = f"sky_{mood}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    stops = SKY_PALETTES.get(mood, SKY_PALETTES["golden"])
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


def get_sun_sprite(radius: int = 130, mood: str = "golden") -> Image.Image:
    key = f"sun_{radius}_{mood}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    size = radius * 6
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx = cy = size // 2

    if mood == "night":
        # Pale silver-blue crescent moon with soft halo
        for r, col in [
            (radius * 2.5, (110, 156, 224, 24)),
            (radius * 1.7, (150, 194, 245, 42)),
            (radius * 1.2, (196, 224, 255, 78)),
        ]:
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)
        img = img.filter(ImageFilter.GaussianBlur(radius=max(8, radius // 6)))
        moon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        md = ImageDraw.Draw(moon)
        md.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(234, 244, 255, 246))
        # Crescent cutout
        co = radius * 0.42
        md.ellipse(
            (cx - radius * 0.92 + co, cy - radius * 0.96 - co * 0.3, cx + radius * 0.92 + co, cy + radius * 0.88 - co * 0.3),
            fill=(0, 0, 0, 0),
        )
        img.alpha_composite(moon)
        _CACHE[key] = img
        return img

    if mood == "dawn":
        halo_layers = [
            (radius * 3.0, (255, 134, 92, 34)),
            (radius * 2.3, (255, 172, 102, 52)),
            (radius * 1.75, (255, 208, 124, 78)),
            (radius * 1.35, (255, 232, 160, 114)),
            (radius * 1.12, (255, 246, 198, 160)),
        ]
    elif mood in ("dramatic", "sunset_deep"):
        halo_layers = [
            (radius * 2.9, (255, 100, 26, 36)),
            (radius * 2.3, (255, 144, 40, 52)),
            (radius * 1.75, (255, 186, 66, 72)),
            (radius * 1.35, (255, 218, 108, 106)),
            (radius * 1.12, (255, 238, 156, 150)),
        ]
    elif mood == "somber":
        halo_layers = [
            (radius * 2.4, (196, 142, 92, 22)),
            (radius * 1.7, (218, 168, 114, 34)),
            (radius * 1.25, (232, 192, 144, 54)),
        ]
    else:
        halo_layers = [
            (radius * 2.8, (248, 120, 34, 24)),
            (radius * 2.2, (252, 150, 44, 38)),
            (radius * 1.7, (255, 184, 68, 56)),
            (radius * 1.32, (255, 212, 104, 86)),
            (radius * 1.12, (255, 232, 146, 130)),
        ]

    for r, col in halo_layers:
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)

    img = img.filter(ImageFilter.GaussianBlur(radius=max(10, radius // 6)))

    disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    dd = ImageDraw.Draw(disc)
    disc_col = (242, 214, 168, 185) if mood == "somber" else (255, 236, 166, 240)
    inner_col = (252, 236, 206, 175) if mood == "somber" else (255, 247, 208, 225)
    dd.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=disc_col)
    ir = int(radius * 0.84)
    dd.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=inner_col)
    disc = disc.filter(ImageFilter.GaussianBlur(radius=3.5))
    img.alpha_composite(disc)

    _CACHE[key] = img
    return img


def get_ground_image(ground_h: int, mood: str = "golden") -> Image.Image:
    key = f"ground_{ground_h}_{mood}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    if mood == "night":
        c0, c1, c2, c3 = (38, 52, 78), (28, 38, 60), (18, 24, 40), (10, 14, 26)
    elif mood == "somber":
        c0, c1, c2, c3 = (86, 62, 48), (64, 46, 36), (42, 30, 24), (24, 18, 16)
    elif mood == "dawn":
        c0, c1, c2, c3 = (138, 78, 42), (104, 58, 30), (66, 34, 20), (36, 18, 14)
    elif mood == "dusk":
        c0, c1, c2, c3 = (108, 58, 34), (82, 42, 26), (48, 24, 18), (26, 14, 12)
    else:
        c0, c1, c2, c3 = (122, 68, 30), (92, 50, 22), (56, 28, 14), (30, 15, 9)

    gstrip = Image.new("RGBA", (1, ground_h))
    gpx = gstrip.load()
    for y in range(ground_h):
        u = y / max(1, ground_h - 1)
        if u < 0.35:
            c = lerp_color(c0, c1, u / 0.35)
        elif u < 0.75:
            c = lerp_color(c1, c2, (u - 0.35) / 0.40)
        else:
            c = lerp_color(c2, c3, (u - 0.75) / 0.25)
        gpx[0, y] = (c[0], c[1], c[2], 255)
    gimg = gstrip.resize((WIDTH, ground_h), Image.Resampling.BILINEAR)
    _CACHE[key] = gimg
    return gimg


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


def get_acacia_sprite(scale: float = 1.0, flip: bool = False, night: bool = False) -> Image.Image:
    key = f"acacia_{round(scale, 3)}_{flip}_{night}"
    if key in _CACHE:
        return _CACHE[key]  # type: ignore[return-value]

    bw, bh = int(round(520 * scale)), int(round(440 * scale))
    ss = 2
    img = Image.new("RGBA", (bw * ss, bh * ss), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = scale * ss

    def p(x: float, y: float) -> Tuple[float, float]:
        return (x * s, y * s)

    dark = (12, 16, 28, 255) if night else (26, 13, 11, 255)
    rim = (118, 152, 206, 150) if night else (218, 122, 44, 185)
    pad_rim = (94, 130, 182, 95) if night else (196, 104, 38, 120)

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
            fill=pad_rim,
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
# Savanna Background, Night Stars, Grass & Dust
# ---------------------------------------------------------------------------
def draw_stars(canvas: Image.Image, t: float, cam_pan_x: float = 0.0, horizon_y: float = 460.0) -> None:
    """Continuous smoothly twinkling starfield (zero flicker)."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + 888)
    for _ in range(72):
        sx = (rng.uniform(0, WIDTH) - cam_pan_x * 0.04) % WIDTH
        sy = rng.uniform(16, max(120.0, horizon_y - 60.0))
        r = rng.uniform(1.0, 2.6)
        phase = rng.uniform(0, math.tau)
        freq = rng.uniform(0.9, 2.2)
        tw = 0.58 + 0.42 * math.sin(t * freq + phase)
        alpha = int(clamp(tw * 230, 60, 240))
        draw.ellipse((sx - r * 2.0, sy - r * 2.0, sx + r * 2.0, sy + r * 2.0), fill=(160, 200, 255, alpha // 4))
        draw.ellipse((sx - r, sy - r, sx + r, sy + r), fill=(238, 246, 255, alpha))
    canvas.alpha_composite(ov)


def draw_savanna_backdrop(
    canvas: Image.Image,
    cam_pan_x: float = 0.0,
    horizon_y: float = 470.0,
    sun_pos: Tuple[float, float] = (640.0, 395.0),
    sun_radius: int = 126,
    dramatic: bool = False,
    mood: Optional[str] = None,
    acacia_specs: Optional[List[Tuple[float, float, float, bool]]] = None,
    t: float = 0.0,
    show_sun: bool = True,
) -> None:
    """Compose sky, sun/moon, layered hills, acacia silhouettes, and savanna ground."""
    if mood is None:
        mood = "dramatic" if dramatic else "golden"

    sky = get_sky_image(mood=mood)
    canvas.paste(sky, (0, 0))

    if mood == "night":
        draw_stars(canvas, t, cam_pan_x=cam_pan_x, horizon_y=horizon_y)

    if show_sun:
        sun = get_sun_sprite(radius=sun_radius, mood=mood)
        sx = int(round(sun_pos[0] - cam_pan_x * 0.05 - sun.width / 2))
        sy = int(round(sun_pos[1] - sun.height / 2))
        canvas.alpha_composite(sun, (sx, sy))

    # Horizon haze
    haze = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(haze)
    haze_col = (94, 134, 192) if mood == "night" else ((188, 146, 112) if mood == "somber" else (255, 206, 118))
    for i in range(6):
        alpha = 18 - i * 2
        y0 = int(horizon_y - 44 + i * 9)
        hdraw.rectangle((0, y0, WIDTH, y0 + 24), fill=(haze_col[0], haze_col[1], haze_col[2], alpha))
    canvas.alpha_composite(haze)

    # Hills
    hills = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(hills)

    if mood == "night":
        c_far, r_far = (24, 38, 68, 255), (104, 146, 204, 120)
        c_mid, r_mid = (18, 28, 52, 255), (82, 118, 172, 120)
        c_near = (12, 18, 34, 255)
    elif mood == "somber":
        c_far, r_far = (76, 56, 56, 255), (144, 108, 86, 110)
        c_mid, r_mid = (56, 40, 38, 255), (118, 86, 68, 110)
        c_near = (38, 28, 24, 255)
    elif mood == "dusk":
        c_far, r_far = (92, 46, 62, 255), (204, 114, 78, 140)
        c_mid, r_mid = (66, 32, 42, 255), (168, 86, 56, 145)
        c_near = (44, 22, 24, 255)
    else:
        c_far, r_far = (116, 52, 54, 255), (218, 122, 68, 150)
        c_mid, r_mid = (84, 38, 34, 255), (182, 96, 48, 160)
        c_near = (58, 28, 22, 255)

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
    far_curve = catmull_rom_chain(far_pts, 5)
    draw.polygon([(-200, HEIGHT)] + far_curve + [(WIDTH + 200, HEIGHT)], fill=c_far)
    draw.line(far_curve, fill=r_far, width=2)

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
    mid_curve = catmull_rom_chain(mid_pts, 5)
    draw.polygon([(-200, HEIGHT)] + mid_curve + [(WIDTH + 200, HEIGHT)], fill=c_mid)
    draw.line(mid_curve, fill=r_mid, width=2)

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
    near_curve = catmull_rom_chain(near_pts, 4)
    draw.polygon([(-200, HEIGHT)] + near_curve + [(WIDTH + 200, HEIGHT)], fill=c_near)
    canvas.alpha_composite(hills)

    # Acacia silhouettes
    if acacia_specs is None:
        acacia_specs = [(170, horizon_y - 115, 0.56, False), (1035, horizon_y - 135, 0.68, True)]
    is_night = mood == "night"
    for ax, ay, ascale, aflip in acacia_specs:
        tree = get_acacia_sprite(scale=ascale, flip=aflip, night=is_night)
        tx = int(round(ax - cam_pan_x * (0.48 if ascale < 0.8 else 0.78) - tree.width / 2))
        ty = int(round(ay))
        canvas.alpha_composite(tree, (tx, ty))

    # Ground plane (cached gradient + soft patches)
    gy0 = int(horizon_y + 6)
    ground_h = HEIGHT - gy0
    if ground_h > 0:
        gimg = get_ground_image(ground_h, mood=mood)
        canvas.alpha_composite(gimg, (0, gy0))

        patches = Image.new("RGBA", (WIDTH, ground_h), (0, 0, 0, 0))
        pdraw = ImageDraw.Draw(patches)
        pxg = -cam_pan_x * 0.85
        patch_col = (108, 148, 206) if is_night else ((172, 128, 86) if mood == "somber" else (232, 152, 64))
        for idx, (rx, ry, rw, rh, alpha) in enumerate(
            [
                (280, 28, 340, 18, 34 if is_night else 42),
                (790, 46, 440, 22, 34 if is_night else 46),
                (540, 92, 560, 26, 26 if is_night else 36),
                (190, 135, 380, 22, 20 if is_night else 26),
                (970, 128, 390, 24, 22 if is_night else 28),
            ]
        ):
            ox = rx + pxg * (0.65 + idx * 0.08)
            pdraw.ellipse((ox - rw, ry - rh, ox + rw, ry + rh), fill=(patch_col[0], patch_col[1], patch_col[2], alpha))
        canvas.alpha_composite(patches, (0, gy0))


def draw_grass_layer(
    canvas: Image.Image,
    t: float,
    cam_pan_x: float = 0.0,
    layer: str = "foreground",
    shake_intensity: float = 0.0,
    center_gap: bool = False,
    mood: str = "golden",
    density_scale: float = 1.0,
    height_mult: float = 1.0,
) -> None:
    """Swaying savanna tall grass blades with parallax and backlit rims."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    is_night = mood == "night"
    is_somber = mood == "somber"
    if layer == "midground":
        rng = random.Random(MASTER_SEED + 101)
        count = int(56 * density_scale)
        parallax = 0.72
        base_y_range = (485, 540)
        h_range = (28 * height_mult, 62 * height_mult)
        col_main = (26, 38, 58, 215) if is_night else ((68, 48, 34, 215) if is_somber else (94, 52, 22, 215))
        col_rim = (108, 146, 198, 150) if is_night else ((154, 118, 78, 140) if is_somber else (206, 134, 50, 165))
    else:
        rng = random.Random(MASTER_SEED + 202)
        count = int(76 * density_scale)
        parallax = 1.32
        base_y_range = (698, 742)
        h_range = (58 * height_mult, 140 * height_mult)
        col_main = (10, 14, 26, 246) if is_night else (20, 10, 8, 246)
        col_rim = (102, 142, 196, 155) if is_night else ((154, 116, 74, 145) if is_somber else (218, 132, 44, 175))

    for i in range(count):
        bx = rng.uniform(-160, WIDTH + 160) - cam_pan_x * parallax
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
    mood: str = "golden",
) -> None:
    """Fine sunlit/moonlit atmospheric dust motes, properly alpha-composited."""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + 303)
    is_night = mood == "night"
    c_halo = (146, 190, 245) if is_night else (255, 200, 96)
    c_core = (220, 238, 255) if is_night else (255, 232, 160)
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

        draw.ellipse(
            (x - r * 2.4, y - r * 2.4, x + r * 2.4, y + r * 2.4),
            fill=(c_halo[0], c_halo[1], c_halo[2], alpha // 4),
        )
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(c_core[0], c_core[1], c_core[2], alpha))

    canvas.alpha_composite(ov)


def draw_dust_puff_cloud(
    canvas: Image.Image,
    cx: float,
    cy: float,
    t_local: float,
    seed: int = 1,
    scale: float = 1.0,
    intensity: float = 1.0,
    tint_from: Tuple[int, int, int] = (248, 194, 112),
    tint_to: Tuple[int, int, int] = (176, 108, 52),
) -> None:
    """Soft billowing savanna dust/musk puffs alpha-composited & blurred on tight bbox."""
    if intensity <= 0.01:
        return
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
        col = lerp_color(tint_from, tint_to, u)
        draw.ellipse((px - rad, py - rad * 0.74, px + rad, py + rad * 0.74), fill=(col[0], col[1], col[2], alpha))

    ov = ov.filter(ImageFilter.GaussianBlur(radius=5))
    canvas.alpha_composite(ov, (x0, y0))


# ---------------------------------------------------------------------------
# 2x Supersampled Vector Animal Sprites: LEOPARD
# ---------------------------------------------------------------------------
def _draw_rosettes_clipped(
    base_img: Image.Image,
    mask_img: Image.Image,
    spots_canvas_px: Sequence[Tuple[float, float, float, bool]],
    seed: int,
) -> None:
    spot_layer = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(spot_layer)
    rng = random.Random(MASTER_SEED + 900 + seed)

    for x, y, r, is_rosette in spots_canvas_px:
        if not is_rosette:
            rx = r * rng.uniform(0.85, 1.18)
            ry = r * rng.uniform(0.75, 1.05)
            draw_ellipse_rot(sdraw, x, y, rx, ry, rng.uniform(-35, 35), LEO_SPOT, steps=12)
        else:
            draw_ellipse_rot(
                sdraw, x, y, r * 0.62, r * 0.54, rng.uniform(-30, 30), LEO_SPOT_CORE, steps=10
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
                    steps=10,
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
    squint: float = 0.0,
) -> None:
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
    poly(
        catmull_rom_chain(
            [(-10 - eb, -28), (-22 - eb, -48), (-8 - eb, -54), (6 - eb, -38)], 5, closed=True
        ),
        LEO_DARK,
    )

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
        5,
        closed=True,
    )
    poly(skull, LEO_BASE)
    poly(
        catmull_rom_chain(
            [(-24, -33), (-2, -35), (22, -24), (42, -13), (50, -5), (40, -9), (18, -19), (-6, -27)],
            5,
            closed=True,
        ),
        LEO_LIGHT,
    )

    poly(catmull_rom_chain([(18, 2), (44, 0), (50, 8), (34, 12), (14, 11)], 4, closed=True), LEO_BELLY)
    poly(catmull_rom_chain([(-16, 4), (4, 10), (0, 20), (-22, 16), (-28, 8)], 4, closed=True), LEO_BELLY)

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

    poly([(48, -6), (55, -5), (55, 2), (49, 4), (45, -1)], LEO_NOSE)
    poly([(52, -3), (55, -2), (54, 2), (51, 2)], LEO_SPOT)

    poly(catmull_rom_chain([(-26 - eb, -20), (-36 - eb, -42), (-18 - eb, -48), (-8 - eb, -30)], 5, closed=True), LEO_SPOT)
    poly(catmull_rom_chain([(-24 - eb, -22), (-30 - eb, -38), (-18 - eb, -42), (-12 - eb, -28)], 5, closed=True), LEO_BELLY)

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

    if squint > 0.6:
        draw.line([pt(8, -12), pt(16, -9), pt(23, -12)], fill=LEO_SPOT, width=max(2, int(2.8 * s)))
    else:
        poly([(6, -11), (15, -17), (24, -12), (16, -5)], LEO_SPOT)
        poly([(9, -11), (15, -15.5), (21.5, -11.5), (15.5, -6.5)], LEO_EYE)
        poly([(14.2, -15), (16.4, -15), (16.0, -7.0), (14.4, -7.0)], (12, 18, 10, 255))
        gx, gy = pt(17.5 + glint_shift, -13.2)
        gr = 1.9 * s
        draw.ellipse((gx - gr, gy - gr, gx + gr, gy + gr), fill=(255, 255, 255, 245))
    poly([(5, -16), (25, -14 - snarl * 1.5), (23, -17.5 - snarl * 1.5), (7, -20)], LEO_DARK)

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
    limp: bool = False,
    lick_paw: bool = False,
    head_away: bool = False,
    walk_speed: float = 0.0,
) -> Image.Image:
    """
    2x supersampled leopard sprite with mask-clipped rosettes.
    Poses: 'standing', 'lunge', 'rearing', 'stalk', 'walk'.
    """
    aspect_map = {
        "standing": 0.72,
        "walk": 0.72,
        "lunge": 0.64,
        "stalk": 0.56,
        "rearing": 0.96,
    }
    aspect = aspect_map.get(pose, 0.72)
    h_px = int(round(width_px * aspect))
    ss = 2
    W, H = width_px * ss, h_px * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mask = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(img)
    mdraw = ImageDraw.Draw(mask)

    s = W / 420.0
    ox = W * 0.50
    oy = H * (0.58 if pose == "stalk" else 0.54)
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

    if pose in ("standing", "walk"):
        step = math.sin(anim_phase * (3.6 if walk_speed == 0 else walk_speed)) * (22.0 if pose == "walk" else 0.0)
        step_b = -step
        bob = abs(math.sin(anim_phase * (3.6 if walk_speed == 0 else walk_speed))) * (5.5 if pose == "walk" else 0.0)
        if limp:
            bob += math.sin(anim_phase * 3.0) * 6.0

        tail_spine = catmull_rom_chain(
            [
                (-102, -16 + bob * 0.4),
                (-145, 22),
                (-178, 56 + tail_wave * 0.4),
                (-198, 22 + tail_wave * 0.7),
                (-186, -16 + tail_wave),
            ],
            6,
        )
        tw = [lerp(10.5, 5.8, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)
        tip_pts = tail_spine[-6:]
        fill_part(thick_ribbon(tip_pts, [5.5] * len(tip_pts)), LEO_BELLY, add_mask=False)

        # Far hind leg
        far_hind = catmull_rom_chain(
            [(-76, -8), (-96 + step_b * 0.5, 36), (-102 + step_b, 74), (-80 + step_b, 114), (-62 + step_b, 114), (-78 + step_b * 0.8, 72), (-62 + step_b * 0.3, 34), (-46, -4)],
            5,
            closed=True,
        )
        fill_part(far_hind, LEO_FAR, add_mask=True)
        draw_paw(-68 + step_b, 114, col=LEO_FAR)

        # Far foreleg
        far_fore = catmull_rom_chain(
            [(64, 0), (74 + step * 0.5, 54), (80 + step, 112), (96 + step, 114), (94 + step * 0.6, 52), (88, -4)],
            5,
            closed=True,
        )
        fill_part(far_fore, LEO_FAR, add_mask=True)
        draw_paw(94 + step, 114, col=LEO_FAR)

        # Torso
        torso = catmull_rom_chain(
            [
                (-108, -18 + bob * 0.3),
                (-74, -46 + bob * 0.3),
                (-12, -43 + breath * 0.4 + bob * 0.3),
                (54, -49 + breath * 0.5 + bob * 0.4),
                (94, -56 + bob * 0.5),
                (118, -74 + bob * 0.5),
                (128, -44 + bob * 0.4),
                (108, 10 + bob * 0.4),
                (64, 28 + breath + bob * 0.3),
                (0, 16 + breath + bob * 0.3),
                (-64, 12 + bob * 0.2),
                (-104, 2 + bob * 0.2),
            ],
            6,
            closed=True,
        )
        fill_part(torso, LEO_BASE, add_mask=True)
        fill_part(
            catmull_rom_chain(
                [(-98, -28 + bob * 0.3), (-68, -45 + bob * 0.3), (-12, -42 + bob * 0.3), (54, -48 + bob * 0.4), (104, -64 + bob * 0.5), (96, -50 + bob * 0.4), (48, -36 + bob * 0.3), (-18, -33 + bob * 0.3), (-74, -34 + bob * 0.3)],
                5,
                closed=True,
            ),
            LEO_LIGHT,
            add_mask=True,
        )
        fill_part(
            catmull_rom_chain([(116, -34 + bob * 0.4), (94, 14 + bob * 0.3), (56, 27 + breath), (-6, 16 + breath), (-62, 10), (-14, 4), (54, 10), (96, -12)], 5, closed=True),
            LEO_BELLY,
            add_mask=False,
        )

        # Near hind leg
        near_hind = catmull_rom_chain(
            [(-98, -14), (-112 + step * 0.5, 34), (-118 + step, 76), (-98 + step, 120), (-80 + step, 120), (-92 + step * 0.7, 74), (-70 + step * 0.3, 34), (-56, -10)],
            5,
            closed=True,
        )
        fill_part(near_hind, LEO_BASE, add_mask=True)
        draw_paw(-86 + step, 120, col=LEO_BASE)

        # Near foreleg (optionally raised limping or licking paw!)
        if lick_paw:
            lick_bob = math.sin(anim_phase * 4.2) * 5.0
            near_fore = catmull_rom_chain(
                [(48, -12), (62, 34), (94, 34 + lick_bob), (124, 10 + lick_bob), (118, -6 + lick_bob), (82, 16), (78, -14)],
                5,
                closed=True,
            )
            fill_part(near_fore, LEO_BASE, add_mask=True)
            draw_paw(126, 2 + lick_bob, ang=-24, col=LEO_BASE)
        elif limp:
            lift = 28.0 + math.sin(anim_phase * 3.0) * 8.0
            near_fore = catmull_rom_chain(
                [(46, -14), (56, 36), (86, 86 - lift), (102, 82 - lift), (76, 34), (84, -14)],
                5,
                closed=True,
            )
            fill_part(near_fore, LEO_BASE, add_mask=True)
            draw_paw(96, 84 - lift, ang=22, col=LEO_BASE)
        else:
            near_fore = catmull_rom_chain(
                [(46, -14), (54 + step_b * 0.5, 48), (62 + step_b, 118), (80 + step_b, 118), (80 + step_b * 0.5, 46), (84, -14)],
                5,
                closed=True,
            )
            fill_part(near_fore, LEO_BASE, add_mask=True)
            draw_paw(76 + step_b, 118, col=LEO_BASE)

        spots = [
            (-80, -24, 10.5, True), (-52, -28, 11.5, True), (-22, -24, 11.5, True), (10, -26, 11.5, True), (42, -28, 11.0, True), (72, -32, 9.5, True),
            (-68, -4, 10.5, True), (-36, -4, 11.0, True), (-4, -6, 11.0, True), (28, -6, 10.5, True), (58, -10, 10.0, True),
            (-48, 8, 8.5, True), (-16, 6, 8.5, True), (18, 8, 8.5, True), (48, 8, 8.0, True),
            (92, -46, 6.2, False), (104, -54, 5.5, False), (86, -24, 6.2, False), (100, -28, 5.2, False), (96, -38, 5.0, False),
            (-88, 16, 8.0, True), (-100 + step * 0.5, 44, 6.5, False), (-106 + step * 0.8, 72, 5.5, False), (-94 + step, 96, 4.8, False),
            (-76 + step_b * 0.5, 42, 5.8, False), (-84 + step_b * 0.8, 74, 4.8, False),
            (66, 16, 7.8, True), (66 + step_b * 0.5, 46, 6.2, False), (68 + step_b * 0.8, 74, 5.2, False),
            (84 + step * 0.5, 46, 5.2, False), (86 + step * 0.8, 80, 4.4, False),
            (-124, 4, 6.2, False), (-148, 28, 5.8, False), (-170, 50, 5.2, False), (-192, 34, 5.0, False), (-194, 4, 4.8, False),
        ]
        _draw_rosettes_clipped(img, mask, map_spots(spots), seed=11)

        if lick_paw:
            hx, hy = ox + 128 * fx * s, oy - 36 * s
            hrot = -42.0 if facing_left else 42.0
            _draw_leopard_head_detail(
                draw, hx, hy, s * 1.02, facing_left=facing_left, jaw_open=0.35, head_rot=hrot, snarl=0.1, ear_back=0.3, squint=0.3
            )
        elif head_away:
            hx, hy = ox + 114 * fx * s, oy - 72 * s
            hrot = 26.0 if facing_left else -26.0
            _draw_leopard_head_detail(
                draw, hx, hy, s * 1.0, facing_left=not facing_left, jaw_open=0.32, head_rot=hrot, snarl=0.8, ear_back=1.0, squint=0.9
            )
        else:
            hx, hy = ox + 126 * fx * s, oy + (-68 + bob * 0.6) * s
            hrot = (-12.0 if facing_left else 12.0) + (6.0 if limp else 0.0)
            _draw_leopard_head_detail(
                draw, hx, hy, s * 1.02, facing_left=facing_left, jaw_open=jaw_open, head_rot=hrot, snarl=snarl, ear_back=0.5 if limp else 0.0
            )

    elif pose == "stalk":
        # Low crouched stalking profile gliding through tall savanna grass
        stride = math.sin(anim_phase * 2.4) * 20.0
        tail_spine = catmull_rom_chain(
            [(-118, 2), (-158, 18), (-192, 24 + tail_wave * 0.4), (-206, 8 + tail_wave * 0.8)], 6
        )
        tw = [lerp(9.5, 5.2, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)

        # Far legs crouched low
        fill_part(
            catmull_rom_chain([(-82, 6), (-106 - stride * 0.5, 34), (-92 - stride, 62), (-74 - stride, 64), (-82 - stride * 0.5, 36), (-54, 10)], 4, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(-78 - stride, 64, col=LEO_FAR)
        fill_part(
            catmull_rom_chain([(64, 8), (88 + stride * 0.6, 36), (112 + stride, 62), (128 + stride, 62), (104 + stride * 0.6, 32), (88, 4)], 4, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(124 + stride, 62, col=LEO_FAR)

        # Long low sleek stalking torso (shoulders high, belly skimming grass)
        torso = catmull_rom_chain(
            [
                (-122, -4),
                (-76, -26),
                (-6, -20 + breath * 0.4),
                (64, -34 + breath * 0.5),
                (108, -22),
                (122, 6),
                (76, 26 + breath),
                (0, 22 + breath),
                (-78, 20),
                (-118, 12),
            ],
            6,
            closed=True,
        )
        fill_part(torso, LEO_BASE, add_mask=True)
        fill_part(
            catmull_rom_chain([(-108, -12), (-68, -25), (0, -19), (66, -32), (104, -20), (88, -12), (2, -10), (-74, -14)], 5, closed=True),
            LEO_LIGHT,
            add_mask=True,
        )
        fill_part(
            catmull_rom_chain([(102, 14), (66, 26), (-4, 22), (-74, 18), (-18, 12), (62, 14)], 4, closed=True),
            LEO_BELLY,
            add_mask=False,
        )

        # Near crouched muscular legs
        fill_part(
            catmull_rom_chain([(-102, 2), (-124 + stride * 0.5, 36), (-106 + stride, 68), (-86 + stride, 68), (-98 + stride * 0.5, 38), (-66, 6)], 4, closed=True),
            LEO_BASE,
            add_mask=True,
        )
        draw_paw(-90 + stride, 68, col=LEO_BASE)
        fill_part(
            catmull_rom_chain([(48, -2), (72 - stride * 0.6, 36), (92 - stride, 68), (110 - stride, 68), (92 - stride * 0.5, 32), (80, -4)], 4, closed=True),
            LEO_BASE,
            add_mask=True,
        )
        draw_paw(106 - stride, 68, col=LEO_BASE)

        spots = [
            (-92, -8, 10.0, True), (-58, -12, 11.0, True), (-22, -8, 11.0, True), (16, -12, 11.0, True), (54, -18, 10.5, True), (88, -12, 9.0, True),
            (-72, 10, 9.5, True), (-36, 10, 10.0, True), (2, 10, 10.0, True), (40, 8, 9.5, True), (76, 6, 8.5, True),
            (-104, 34, 6.2, False), (74, 34, 6.2, False), (-148, 14, 5.5, False), (-182, 20, 5.0, False),
        ]
        _draw_rosettes_clipped(img, mask, map_spots(spots), seed=19)

        hx, hy = ox + 138 * fx * s, oy - 4 * s
        _draw_leopard_head_detail(
            draw, hx, hy, s * 1.0, facing_left=facing_left, jaw_open=jaw_open, head_rot=-4.0 if facing_left else 4.0, snarl=0.25, ear_back=0.65
        )

    elif pose == "lunge":
        tail_spine = catmull_rom_chain(
            [(-118, -20), (-162, -46), (-194, -22 + tail_wave * 0.6), (-186, 18 + tail_wave)], 6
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
            6,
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

    else:  # 'rearing'
        oy = H * 0.56
        swipe = math.sin(anim_phase * 5.2) * 14.0

        tail_spine = catmull_rom_chain(
            [(-78, 86), (-128, 128), (-168, 112 + tail_wave * 0.4), (-178, 66 + tail_wave * 0.8)], 6
        )
        tw = [lerp(10.0, 5.5, i / max(1, len(tail_spine) - 1)) for i in range(len(tail_spine))]
        fill_part(thick_ribbon(tail_spine, tw), LEO_BASE, add_mask=True)

        fill_part(
            catmull_rom_chain([(-54, 72), (-74, 126), (-56, 174), (-38, 174), (-52, 124), (-26, 74)], 5, closed=True),
            LEO_FAR,
            add_mask=True,
        )
        draw_paw(-46, 174, col=LEO_FAR)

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
            6,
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
# 2x Supersampled Vector Animal Sprites: HONEY BADGER
# ---------------------------------------------------------------------------
def _draw_badger_claws(
    draw: ImageDraw.ImageDraw,
    pts_transform,
    px: float,
    py: float,
    angle_deg: float = 0.0,
    scale_len: float = 1.0,
) -> None:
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
    tail_up: bool = False,
    shimmer: float = 0.0,
) -> Image.Image:
    """
    2x supersampled honey badger sprite (distinct silver mantle, black face/belly, pale digging claws).
    Poses: 'standing', 'braced', 'proud', 'charge', 'digging', 'sniff', 'sleep', 'climbing_hive', 'front_rattle'.
    """
    aspect_map = {
        "standing": 0.62,
        "braced": 0.62,
        "sniff": 0.60,
        "digging": 0.66,
        "sleep": 0.52,
        "proud": 0.72,
        "charge": 0.72,
        "climbing_hive": 0.88,
        "front_rattle": 0.86,
    }
    aspect = aspect_map.get(pose, 0.62)
    h_px = int(round(width_px * aspect))
    ss = 2
    W, H = width_px * ss, h_px * ss
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    s = W / 320.0
    ox = W * (0.48 if facing_right else 0.52)
    oy = H * (0.60 if pose in ("proud", "climbing_hive") else 0.56)
    fx = 1.0 if facing_right else -1.0

    def T(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
        return [(ox + x * fx * s, oy + y * s) for x, y in pts]

    breath = math.sin(anim_phase * 2.4) * 1.8
    tail_bob = math.sin(anim_phase * 3.0) * 6.0

    if pose == "sleep":
        # Curled sleeping honey badger (for n18 panel 2)
        b_y = math.sin(anim_phase * 1.8) * 2.5
        body = catmull_rom_chain(
            [(-102, 16), (-86, -24 + b_y), (-18, -36 + b_y), (58, -28 + b_y), (104, 10), (84, 42), (-2, 46), (-86, 40)],
            6,
            closed=True,
        )
        draw.polygon(T(body), fill=HB_BLACK)
        mantle = catmull_rom_chain(
            [(-98, 10), (-82, -26 + b_y), (-18, -38 + b_y), (56, -30 + b_y), (94, -4 + b_y), (66, 8), (-16, 4), (-84, 14)],
            6,
            closed=True,
        )
        draw.polygon(T(mantle), fill=HB_MANTLE)
        draw.polygon(
            T(catmull_rom_chain([(-74, -18 + b_y), (-16, -34 + b_y), (48, -27 + b_y), (32, -16 + b_y), (-24, -18 + b_y)], 4, closed=True)),
            fill=HB_MANTLE_HI,
        )
        draw.line(T([(-90, 12), (-16, 4), (66, 8), (92, -4 + b_y)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.8 * s)))
        # Tucked resting head + closed peaceful eye
        draw.polygon(T(catmull_rom_chain([(52, 8), (82, 4), (110, 18), (106, 36), (72, 44), (42, 34)], 5, closed=True)), fill=HB_BLACK)
        draw.polygon(T(catmull_rom_chain([(54, 6), (82, 4), (96, 12), (76, 16), (52, 14)], 4, closed=True)), fill=HB_MANTLE)
        draw.line(T([(78, 22), (88, 26), (96, 22)]), fill=(180, 186, 198, 220), width=max(2, int(2.6 * s)))
        _draw_badger_claws(draw, T, 34, 42, angle_deg=12, scale_len=0.75)
        return img.resize((width_px, h_px), Image.Resampling.LANCZOS)

    if pose == "front_rattle":
        # Fierce front / 3-quarter rattling honey badger facing the camera (n40 POV)
        rattle = math.sin(anim_phase * 19.0) * 2.2
        oy = H * 0.56
        ox = W * 0.50

        def F(pts: Sequence[Tuple[float, float]]) -> List[Tuple[float, float]]:
            return [(ox + (x + rattle) * s, oy + y * s) for x, y in pts]

        # Wide muscular shoulders & silver-white mantle cape
        body = catmull_rom_chain(
            [(-108, 24), (-98, -42), (-48, -76 + breath), (0, -82 + breath), (48, -76 + breath), (98, -42), (108, 24), (82, 86), (-82, 86)],
            6,
            closed=True,
        )
        draw.polygon(F(body), fill=HB_BLACK)
        mantle = catmull_rom_chain(
            [(-102, -10), (-92, -52), (-46, -80 + breath), (0, -86 + breath), (46, -80 + breath), (92, -52), (102, -10), (74, -22), (0, -34), (-74, -22)],
            6,
            closed=True,
        )
        draw.polygon(F(mantle), fill=HB_MANTLE)
        draw.polygon(
            F(catmull_rom_chain([(-76, -54), (-34, -76 + breath), (34, -76 + breath), (76, -54), (48, -48), (-48, -48)], 5, closed=True)),
            fill=HB_MANTLE_HI,
        )
        draw.line(F([(-100, -12), (-62, -24), (0, -34), (62, -24), (100, -12)]), fill=HB_MANTLE_EDGE, width=max(2, int(4.0 * s)))

        # Wide planted muscular front legs & pale claws spread forward
        draw.polygon(F(catmull_rom_chain([(-94, 24), (-112, 86), (-74, 96), (-48, 84), (-52, 28)], 4, closed=True)), fill=HB_BLACK)
        draw.polygon(F(catmull_rom_chain([(94, 24), (112, 86), (74, 96), (48, 84), (52, 28)], 4, closed=True)), fill=HB_BLACK)
        # Forward-pointing pale claws on both paws
        for side in (-1, 1):
            for ci, cx0 in enumerate((-18, -6, 6, 18)):
                px0 = side * 80 + cx0 * 0.72
                py0 = 86 + abs(ci - 1.5) * 2
                draw.polygon(F([(px0 - 3, py0), (px0 + 3, py0), (px0 + side * 2, py0 + 24)]), fill=HB_CLAW)

        # Head facing camera, snarling wide
        head = catmull_rom_chain(
            [(-58, -16), (-46, -56), (0, -66), (46, -56), (58, -16), (44, 34), (0, 48), (-44, 34)],
            6,
            closed=True,
        )
        draw.polygon(F(head), fill=HB_BLACK)
        # Silver crown cap over forehead
        crown = catmull_rom_chain([(-52, -24), (-40, -58), (0, -68), (40, -58), (52, -24), (24, -30), (0, -32), (-24, -30)], 5, closed=True)
        draw.polygon(F(crown), fill=HB_MANTLE)
        draw.polygon(F(catmull_rom_chain([(-34, -52), (0, -64), (34, -52), (20, -46), (-20, -46)], 4, closed=True)), fill=HB_MANTLE_HI)
        draw.line(F([(-50, -24), (-22, -30), (0, -32), (22, -30), (50, -24)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.8 * s)))

        # Tiny tucked side ears
        for side in (-1, 1):
            draw.polygon(F([(side * 52, -22), (side * 66, -16), (side * 64, -2), (side * 50, -4)]), fill=HB_BLACK_HI)

        # Intense locked eyes
        for side in (-1, 1):
            ex, ey = F([(side * 24, -12)])[0]
            er = 6.2 * s
            draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=(6, 6, 10, 255), outline=(146, 154, 172, 235), width=max(1, int(1.6 * s)))
            draw.ellipse((ex - er * 0.2, ey - er * 0.5, ex + er * 0.45, ey + er * 0.15), fill=(255, 255, 255, 252))
            draw.line(F([(side * 12, -20), (side * 36, -16)]), fill=HB_BLACK_HI, width=max(2, int(2.6 * s)))

        # Snout & black nose
        draw.polygon(F([(-16, -2), (16, -2), (12, 12), (0, 16), (-12, 12)]), fill=HB_BLACK_DEEP)
        draw.ellipse((ox + (rattle - 6) * s, oy + 0 * s, ox + (rattle + 6) * s, oy + 5 * s), fill=(170, 165, 168, 180))

        # Wide open rattling mouth + tongue + fangs
        j = (0.72 + 0.25 * math.sin(anim_phase * 9.0)) * 22.0
        draw.polygon(F([(-32, 16), (32, 16), (26, 32 + j), (0, 40 + j), (-26, 32 + j)]), fill=HB_MOUTH)
        draw.polygon(F([(-18, 28 + j * 0.5), (18, 28 + j * 0.5), (12, 38 + j * 0.85), (-12, 38 + j * 0.85)]), fill=HB_TONGUE)
        # Upper & lower sharp canines
        for side in (-1, 1):
            draw.polygon(F([(side * 22 - 4, 16), (side * 22 + 4, 16), (side * 21, 31 + j * 0.2)]), fill=HB_FANG)
            draw.polygon(F([(side * 18 - 3.5, 32 + j * 0.85), (side * 18 + 3.5, 32 + j * 0.85), (side * 17, 20 + j * 0.55)]), fill=HB_FANG)
        for ix in (-10, -3, 3, 10):
            draw.polygon(F([(ix - 2.2, 16), (ix + 2.2, 16), (ix, 23)]), fill=HB_FANG)

        return img.resize((width_px, h_px), Image.Resampling.LANCZOS)

    if pose == "climbing_hive":
        # Badger reared up against acacia tree tearing into a beehive (n15)
        paw_dig = math.sin(anim_phase * 8.0) * 10.0
        tail = catmull_rom_chain([(-88, 66), (-124, 78), (-132, 92), (-90, 88)], 4, closed=True)
        draw.polygon(T(tail), fill=HB_BLACK)
        # Planted hind legs
        draw.polygon(T(catmull_rom_chain([(-74, 48), (-82, 102), (-54, 108), (-42, 96), (-42, 48)], 4, closed=True)), fill=HB_BLACK)
        # Upright arched torso
        body = catmull_rom_chain(
            [(-86, 56), (-74, 6), (-36, -48), (18, -74), (62, -60), (70, -14), (42, 46), (-22, 82), (-74, 82)],
            6,
            closed=True,
        )
        draw.polygon(T(body), fill=HB_BLACK)
        mantle = catmull_rom_chain(
            [(-86, 52), (-76, 4), (-38, -52), (18, -78), (54, -72), (34, -42), (-18, -14), (-64, 34)],
            6,
            closed=True,
        )
        draw.polygon(T(mantle), fill=HB_MANTLE)
        draw.line(T([(-80, 48), (-44, 16), (-12, -16), (34, -44), (52, -70)]), fill=HB_MANTLE_EDGE, width=max(2, int(4.0 * s)))
        # Reaching front paws clawing upward/right into honeycomb
        draw.polygon(T(catmull_rom_chain([(34, -36), (86, -54 + paw_dig), (112, -52 + paw_dig), (106, -34 + paw_dig), (64, -18)], 4, closed=True)), fill=HB_BLACK)
        _draw_badger_claws(draw, T, 108, -46 + paw_dig, angle_deg=-18, scale_len=1.18)
        draw.polygon(T(catmull_rom_chain([(28, -16), (82, -22 - paw_dig * 0.7), (108, -18 - paw_dig * 0.7), (100, -2 - paw_dig * 0.7), (56, 2)], 4, closed=True)), fill=HB_BLACK_DEEP)
        _draw_badger_claws(draw, T, 102, -10 - paw_dig * 0.7, angle_deg=-4, scale_len=1.08)
        # Head biting at hive
        hx_base, hy_base = 64.0, -76.0
        rad = math.radians(-18.0)
        ca, sa = math.cos(rad), math.sin(rad)

        def hp(lx: float, ly: float) -> Tuple[float, float]:
            return (hx_base + lx * ca - ly * sa, hy_base + lx * sa + ly * ca)

        draw.polygon(T([hp(-24, -12), hp(-6, -24), hp(24, -18), hp(50, -6), hp(52, 6), hp(40, 14), hp(12, 16), hp(-22, 12)]), fill=HB_BLACK)
        draw.polygon(T([hp(-26, -14), hp(-6, -26), hp(24, -20), hp(36, -12), hp(18, -7), hp(-20, -4)]), fill=HB_MANTLE)
        ex, ey = T([hp(20, -3)])[0]
        draw.ellipse((ex - 4.2 * s, ey - 4.2 * s, ex + 4.2 * s, ey + 4.2 * s), fill=(8, 8, 12, 255))
        draw.ellipse((ex + 1.0 * fx * s - 1.6 * s, ey - 1.4 * s - 1.6 * s, ex + 1.0 * fx * s + 1.6 * s, ey - 1.4 * s + 1.6 * s), fill=(255, 255, 255, 250))
        return img.resize((width_px, h_px), Image.Resampling.LANCZOS)

    if pose in ("standing", "braced", "proud", "digging", "sniff"):
        low = 12.0 if pose == "braced" else (8.0 if pose in ("digging", "sniff") else 0.0)
        proud_lift = -8.0 if pose == "proud" else 0.0
        dig_cycle = math.sin(anim_phase * 11.5) if pose == "digging" else 0.0
        walk_c = math.sin(anim_phase * 4.2) * (14.0 if pose == "sniff" else 0.0)

        t_up = -46.0 if tail_up else (-34.0 if pose in ("standing", "proud") else -12.0)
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

        # Far legs
        draw.polygon(T(catmull_rom_chain([(-62, 16), (-68 - walk_c, 56), (-50 - walk_c, 62), (-42 - walk_c, 54), (-40, 18)], 4, closed=True)), fill=HB_BLACK_DEEP)
        if pose == "digging":
            dx_f = 18.0 * dig_cycle
            dy_f = -10.0 * abs(dig_cycle)
            draw.polygon(T(catmull_rom_chain([(44, 14), (62 + dx_f * 0.5, 48 + dy_f * 0.5), (84 + dx_f, 62 + dy_f), (92 + dx_f, 48 + dy_f), (68, 12)], 4, closed=True)), fill=HB_BLACK_DEEP)
            _draw_badger_claws(draw, T, 86 + dx_f, 56 + dy_f, angle_deg=26 + dig_cycle * 24, scale_len=1.08)
        else:
            draw.polygon(T(catmull_rom_chain([(44, 14), (54 + walk_c, 56), (76 + walk_c, 62), (82 + walk_c, 50), (68, 12)], 4, closed=True)), fill=HB_BLACK_DEEP)
            _draw_badger_claws(draw, T, 76 + walk_c, 56, angle_deg=6, scale_len=0.88)

        # Muscular black torso (pitched down in front if digging or sniffing!)
        pitch_f = 16.0 if pose == "digging" else (12.0 if pose == "sniff" else 0.0)
        body = catmull_rom_chain(
            [
                (-112, -4 + low - pitch_f * 0.4),
                (-92, -38 + low + breath * 0.4 - pitch_f * 0.4),
                (-30, -48 + low + breath * 0.5 - pitch_f * 0.2),
                (38, -46 + low + proud_lift * 0.5 + pitch_f * 0.3),
                (82, -32 + low + proud_lift + pitch_f * 0.7),
                (94, 4 + low + proud_lift * 0.4 + pitch_f * 0.7),
                (66, 36 + low * 0.3 + pitch_f * 0.4),
                (-2, 42 + low * 0.3),
                (-74, 36 + low * 0.3),
                (-108, 16 + low * 0.6 - pitch_f * 0.3),
            ],
            6,
            closed=True,
        )
        draw.polygon(T(body), fill=HB_BLACK)
        draw.polygon(
            T(catmull_rom_chain([(12, 0 + low), (64, -4 + low + pitch_f * 0.4), (76, 20 + low * 0.5 + pitch_f * 0.4), (26, 26 + low * 0.5)], 4, closed=True)),
            fill=HB_BLACK_HI,
        )
        draw.polygon(
            T(catmull_rom_chain([(-84, 4 + low), (-46, 2 + low), (-42, 26 + low * 0.5), (-82, 24 + low * 0.5)], 4, closed=True)),
            fill=HB_BLACK_HI,
        )

        # Broad silver-grey mantle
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
                6,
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
            if shimmer > 0.05:
                sh_col = (255, 250, 232, int(clamp(shimmer * 210, 0, 220)))
                draw.line(T([(-86, -38), (-28, -49), (36, -49 + proud_lift * 0.6), (88, -64 + proud_lift * 0.7)]), fill=sh_col, width=max(2, int(5.0 * s)))
            stripe = catmull_rom_chain(
                [(-106, -4), (-44, -8), (34, -10), (66, -26 + proud_lift * 0.3), (92, -46 + proud_lift * 0.6)],
                5,
            )
            draw.line(T(stripe), fill=HB_MANTLE_EDGE, width=max(2, int(4.2 * s)))
        else:
            front_lift = (low * 0.45 if pose == "braced" else low + proud_lift) + pitch_f * 0.7
            mantle = catmull_rom_chain(
                [
                    (-112, -10 + low - pitch_f * 0.4),
                    (-88, -40 + low + breath * 0.4 - pitch_f * 0.4),
                    (-28, -50 + low + breath * 0.5 - pitch_f * 0.2),
                    (40, -48 + low * (0.72 if pose == "braced" else 1.0) + proud_lift * 0.6 + pitch_f * 0.3),
                    (88, -36 + front_lift),
                    (84, -12 + front_lift * 0.8),
                    (34, -8 + low * 0.9 + pitch_f * 0.3),
                    (-34, -6 + low * 0.9 - pitch_f * 0.1),
                    (-96, -2 + low - pitch_f * 0.3),
                ],
                6,
                closed=True,
            )
            draw.polygon(T(mantle), fill=HB_MANTLE)
            mantle_top = catmull_rom_chain(
                [
                    (-98, -28 + low - pitch_f * 0.3),
                    (-46, -46 + low - pitch_f * 0.2),
                    (28, -46 + low * (0.72 if pose == "braced" else 1.0) + proud_lift * 0.5 + pitch_f * 0.25),
                    (80, -34 + front_lift),
                    (68, -26 + front_lift),
                    (18, -34 + low * (0.8 if pose == "braced" else 1.0) + pitch_f * 0.2),
                    (-46, -34 + low - pitch_f * 0.2),
                ],
                5,
                closed=True,
            )
            draw.polygon(T(mantle_top), fill=HB_MANTLE_HI)
            stripe = catmull_rom_chain(
                [(-106, -4 + low - pitch_f * 0.3), (-44, -8 + low * 0.9 - pitch_f * 0.1), (34, -10 + low * 0.9 + pitch_f * 0.3), (86, -15 + front_lift * 0.8)],
                5,
            )
            draw.line(T(stripe), fill=HB_MANTLE_EDGE, width=max(2, int(4.2 * s)))

        for fx0, fy0 in [(-64, -26), (-22, -30), (20, -28), (52, -24)]:
            draw.line(T([(fx0, fy0 + low), (fx0 + 18, fy0 + 4 + low)]), fill=HB_MANTLE_SHADE, width=max(1, int(2.0 * s)))

        # Near legs + pale digging claws
        draw.polygon(
            T(catmull_rom_chain([(-94, 8 + low * 0.4), (-98 + walk_c, 56), (-74 + walk_c, 64), (-64 + walk_c, 56), (-62, 12 + low * 0.4)], 4, closed=True)),
            fill=HB_BLACK,
        )
        _draw_badger_claws(draw, T, -68 + walk_c, 58, angle_deg=8, scale_len=0.65)

        if pose == "digging":
            dx_n = -20.0 * dig_cycle
            dy_n = -12.0 * max(0.0, -dig_cycle)
            draw.polygon(
                T(catmull_rom_chain([(28, 12), (48 + dx_n * 0.5, 52 + dy_n * 0.5), (74 + dx_n, 64 + dy_n), (84 + dx_n, 50 + dy_n), (62, 12)], 4, closed=True)),
                fill=HB_BLACK,
            )
            _draw_badger_claws(draw, T, 76 + dx_n, 58 + dy_n, angle_deg=24 - dig_cycle * 28, scale_len=1.24)
        else:
            draw.polygon(
                T(catmull_rom_chain([(28, 8 + low * 0.4), (36 - walk_c, 56), (62 - walk_c, 64), (72 - walk_c, 52), (62, 8 + low * 0.4)], 4, closed=True)),
                fill=HB_BLACK,
            )
            draw.polygon(T([(36, 18 + low * 0.4), (56, 16 + low * 0.4), (58 - walk_c * 0.5, 46), (40 - walk_c * 0.5, 48)]), fill=HB_BLACK_HI)
            _draw_badger_claws(draw, T, 64 - walk_c, 56, angle_deg=4 if pose != "braced" else 16, scale_len=1.08)

        # Articulated head
        if pose == "proud":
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
            throat_rim = catmull_rom_chain([(106, -30 + proud_lift * 0.5), (104, -8), (92, 14), (76, 28)], 5)
            draw.line(T(throat_rim), fill=(248, 198, 118, 175), width=max(2, int(2.6 * s)))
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
            hx_base, hy_base = 94.0, -20.0 + low * 0.28
        elif pose == "digging":
            hx_base, hy_base = 94.0, 2.0 + math.sin(anim_phase * 11.5) * 3.0
            head_tilt_deg = 28.0 + head_tilt_deg
        elif pose == "sniff":
            hx_base, hy_base = 96.0, 14.0 + math.sin(anim_phase * 5.0) * 3.0
            head_tilt_deg = 24.0 + head_tilt_deg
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
            hpoly(
                catmull_rom_chain(
                    [(-24, -14), (-8, -26), (18, -21), (50, -8), (56, 3), (46, 13), (20, 16), (-14, 18), (-28, 4)],
                    5,
                    closed=True,
                ),
                HB_BLACK,
            )
            hpoly(catmull_rom_chain([(-8, 1), (18, 2), (24, 11), (-4, 13)], 4, closed=True), HB_BLACK_HI)
            draw.line(
                T([hp(12, -20), hp(34, -14), hp(51, -7), hp(55, 2)]),
                fill=(255, 214, 134, 205),
                width=max(2, int(2.6 * s)),
            )
            hpoly(
                catmull_rom_chain([(-30, -14), (-14, -24), (8, -22), (14, -15), (2, -10), (-16, -7), (-28, -2)], 5, closed=True),
                HB_MANTLE,
            )
            hpoly(catmull_rom_chain([(-24, -20), (4, -21), (10, -16), (-4, -15), (-20, -14)], 4, closed=True), HB_MANTLE_HI)
            draw.line(T([hp(-28, -2), hp(-8, -8), hp(13, -15)]), fill=HB_MANTLE_EDGE, width=max(2, int(3.2 * s)))
            hpoly(catmull_rom_chain([(-12, -4), (-22, 0), (-20, 11), (-8, 10)], 4, closed=True), HB_BLACK_HI)
            hpoly(catmull_rom_chain([(-13, -1), (-18, 2), (-16, 8), (-10, 7)], 3, closed=True), HB_BLACK_DEEP)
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
                hpoly(catmull_rom_chain([(-6, 2), (18, 2), (24, 10), (-4, 11)], 4, closed=True), HB_BLACK_HI)
                draw.line(
                    T([hp(18, -18), hp(36, -12), hp(50, -6), hp(54, 3)]),
                    fill=(255, 212, 128, 195),
                    width=max(2, int(2.6 * s)),
                )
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

    else:  # 'charge'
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
            6,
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
            6,
            closed=True,
        )
        draw.polygon(T(mantle), fill=HB_MANTLE)
        draw.line(
            T(catmull_rom_chain([(-102, 32), (-52, 14), (24, -10 + lunge_bob * 0.3), (82, -28 + lunge_bob * 0.5)], 5)),
            fill=HB_MANTLE_EDGE,
            width=max(2, int(4.0 * s)),
        )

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


# ===========================================================================
# SCENE LAYER (ditulis Muse 17 Des 2026 — Neon/Hydrogen quota habis di tengah
# penulisan; basis sprite/backdrop di atas hasil Neon, adegan di bawah ini)
# Pola kamera dominan: TRACKING DOLLY menyamping + PUSH-IN PUNCH.
# ===========================================================================

INK = (22, 14, 14, 255)
CREAM = (255, 246, 224, 255)
AMBER = (245, 185, 33, 255)
RED = (225, 75, 50, 255)
TEAL = (14, 124, 134, 255)
DARKPILL = (20, 28, 38, 235)

_SPRITE_CACHE: Dict[tuple, Image.Image] = {}


def _q(v: float, step: float) -> float:
    return round(round(v / step) * step, 4)


def leo(pose="standing", width=560, facing_left=True, t=0.0, jaw=0.0, snarl=0.0,
        limp=False, lick=False, away=False, walk=0.0) -> Image.Image:
    key = ("leo", pose, width, facing_left, _q(t, 1 / 12), _q(jaw, 0.1), _q(snarl, 0.1),
           limp, lick, away, _q(walk, 0.25))
    if key not in _SPRITE_CACHE:
        if len(_SPRITE_CACHE) > 900:
            _SPRITE_CACHE.clear()
        _SPRITE_CACHE[key] = render_leopard_sprite(
            pose=pose, width_px=width, facing_left=facing_left, anim_phase=key[4],
            jaw_open=key[5], snarl=key[6], limp=limp, lick_paw=lick,
            head_away=away, walk_speed=key[10])
    return _SPRITE_CACHE[key]


def hb(pose="standing", width=340, facing_right=True, t=0.0, tilt=0.0, jaw=0.0,
       tail=False, shimmer=0.0) -> Image.Image:
    key = ("hb", pose, width, facing_right, _q(t, 1 / 12), _q(tilt, 3), _q(jaw, 0.1),
           tail, _q(shimmer, 0.25))
    if key not in _SPRITE_CACHE:
        if len(_SPRITE_CACHE) > 900:
            _SPRITE_CACHE.clear()
        _SPRITE_CACHE[key] = render_badger_sprite(
            pose=pose, width_px=width, facing_right=facing_right, anim_phase=key[4],
            head_tilt_deg=key[5], jaw_open=key[6], tail_up=tail, shimmer=key[8])
    return _SPRITE_CACHE[key]


def paste_bottom(canvas, sprite, cx, ground_y, opacity=1.0, rotate=0.0):
    s = sprite
    if rotate:
        s = s.rotate(rotate, resample=Image.Resampling.BICUBIC, expand=True)
    if opacity < 1.0:
        s = fade_sprite(s, opacity)
    draw_soft_shadow(canvas, cx - s.width * 0.42, ground_y - 16, cx + s.width * 0.42,
                     ground_y + 14, alpha=int(110 * opacity))
    canvas.alpha_composite(s, (int(round(cx - s.width / 2)), int(round(ground_y - s.height))))


def _text_size(draw, text, font):
    b = draw.textbbox((0, 0), text, font=font)
    return b[2] - b[0], b[3] - b[1]


def label_pill(canvas, text, x=44, y=36, u=1.0, bg=AMBER, fg=INK, size=30, anchor_left=True):
    if not text:
        return
    pop = ease_out_cubic(clamp(u / 0.12)) if u < 0.12 else 1.0
    if pop <= 0.05:
        return
    font = get_font(size)
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    if font:
        tw, th = _text_size(d, text, font)
    else:
        tw, th = len(text) * size * 0.62, size
    pw, ph = tw + 44, th + 26
    px = x if anchor_left else x - pw
    py = y
    cx, cy = px + pw / 2, py + ph / 2
    w2, h2 = pw * pop / 2, ph * pop / 2
    d.rounded_rectangle((cx - w2, cy - h2 + 5, cx + w2, cy + h2 + 5), radius=h2,
                        fill=(0, 0, 0, 90))
    d.rounded_rectangle((cx - w2, cy - h2, cx + w2, cy + h2), radius=h2,
                        fill=bg, outline=INK, width=4)
    if font and pop > 0.6:
        d.text((cx - tw / 2, cy - th / 2 - 2), text, font=font, fill=fg)
    canvas.alpha_composite(ov)


def center_text(canvas, text, cx, cy, size=44, fg=CREAM, bg=None):
    font = get_font(size)
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    if font:
        tw, th = _text_size(d, text, font)
    else:
        tw, th = len(text) * size * 0.62, size
    if bg:
        d.rounded_rectangle((cx - tw / 2 - 26, cy - th / 2 - 14, cx + tw / 2 + 26,
                             cy + th / 2 + 14), radius=18, fill=bg, outline=INK, width=4)
    if font:
        d.text((cx - tw / 2 + 3, cy - th / 2 + 3), text, font=font, fill=(0, 0, 0, 160))
        d.text((cx - tw / 2, cy - th / 2), text, font=font, fill=fg)
    canvas.alpha_composite(ov)


def base(t, u, mood="golden", sun=(640, 395), sun_r=126, pan=None, horizon=470.0,
         acacia=None, show_sun=True):
    if pan is None:
        pan = lerp(-46, 46, smootherstep(0, 1, u))  # tracking dolly menyamping
    c = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 255))
    draw_savanna_backdrop(c, cam_pan_x=pan, horizon_y=horizon, sun_pos=sun,
                          sun_radius=sun_r, mood=mood, t=t, show_sun=show_sun,
                          acacia_specs=acacia or [(170, 330, 0.55, False),
                                                 (1090, 300, 0.75, True)])
    draw_grass_layer(c, t, cam_pan_x=pan, layer="midground", mood=mood)
    return c, pan


def finish(c, t, u, mood="golden", label="", pan=0.0, zoom=None, shake=0.0,
           label_bg=AMBER, label_fg=INK, fg_grass=True, dust=36):
    if dust:
        draw_dust_particles(c, t, cam_pan_x=pan, density=dust, mood=mood)
    if fg_grass:
        draw_grass_layer(c, t, cam_pan_x=pan, layer="foreground", mood=mood,
                         center_gap=True, shake_intensity=shake)
    if zoom is None:
        zoom = lerp(1.02, 1.10, smootherstep(0, 1, u))
    if zoom > 1.001 or shake > 0:
        w2, h2 = int(WIDTH * zoom), int(HEIGHT * zoom)
        big = c.resize((w2, h2), Image.Resampling.BILINEAR)
        sx = int((w2 - WIDTH) / 2 + (math.sin(t * 39) * shake * 7 if shake else 0))
        sy = int((h2 - HEIGHT) / 2 + (math.cos(t * 34) * shake * 5 if shake else 0))
        sx = max(0, min(w2 - WIDTH, sx)); sy = max(0, min(h2 - HEIGHT, sy))
        c = big.crop((sx, sy, sx + WIDTH, sy + HEIGHT))
    if label:
        label_pill(c, label, u=u, bg=label_bg, fg=label_fg)
    return c


def dirt_burst(c, cx, cy, t, n=26, spread=150, up=130, seed=7):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + seed)
    for i in range(n):
        ph = rng.uniform(0, 1)
        cyc = (t * rng.uniform(0.7, 1.3) + ph) % 1.0
        ang = rng.uniform(-2.6, -0.5)
        dist = cyc * spread * rng.uniform(0.5, 1.1)
        x = cx + math.cos(ang) * dist
        y = cy + math.sin(ang) * dist * (up / spread) + cyc * cyc * 90
        r = rng.uniform(2.5, 6.5) * (1 - cyc * 0.5)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(96, 58, 30, int(230 * (1 - cyc))))
    c.alpha_composite(ov)


def impact_ring(c, cx, cy, t, phase=0.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    cyc = (t * 0.9 + phase) % 1.0
    r = 18 + cyc * 74
    d.ellipse((cx - r, cy - r * 0.62, cx + r, cy + r * 0.62),
              outline=(255, 230, 150, int(220 * (1 - cyc))), width=6)
    c.alpha_composite(ov)


def draw_bee(c, x, y, t, s=1.0, seed=0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    flap = math.sin(t * 46 + seed * 2.1) * 7 * s
    d.ellipse((x - 16 * s, y - 20 * s - flap, x + 2 * s, y - 4 * s),
              fill=(235, 245, 255, 190), outline=INK, width=2)
    d.ellipse((x + 2 * s, y - 22 * s + flap, x + 20 * s, y - 5 * s),
              fill=(235, 245, 255, 170), outline=INK, width=2)
    d.ellipse((x - 20 * s, y - 11 * s, x + 20 * s, y + 11 * s),
              fill=(250, 196, 40, 255), outline=INK, width=3)
    for dx in (-8, 2, 11):
        d.line((x + dx * s, y - 10 * s, x + dx * s, y + 10 * s), fill=INK, width=int(5 * s))
    d.polygon([(x + 20 * s, y - 4 * s), (x + 32 * s, y), (x + 20 * s, y + 4 * s)], fill=INK)
    c.alpha_composite(ov)


def draw_quill(c, x, y, ang_deg, length=92):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    a = math.radians(ang_deg)
    x2, y2 = x + math.cos(a) * length, y + math.sin(a) * length
    d.line((x, y, x2, y2), fill=(240, 236, 220, 255), width=9)
    for f in (0.25, 0.5, 0.75):
        px, py = lerp(x, x2, f), lerp(y, y2, f)
        d.line((px, py, px + math.cos(a + 2.6) * 16, py + math.sin(a + 2.6) * 16),
               fill=INK, width=5)
    c.alpha_composite(ov)


def draw_cobra(c, cx, ground, t, s=1.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    sway = math.sin(t * 2.2) * 10 * s
    # coil
    for i, (w, yy) in enumerate([(210, 0), (170, -26), (128, -48)]):
        d.ellipse((cx - w * s / 2, ground + yy * s - 34 * s, cx + w * s / 2,
                   ground + yy * s + 8 * s), fill=(88, 96, 52, 255), outline=INK, width=4)
        for k in range(5):
            bx = cx + (k - 2) * w * 0.17 * s
            d.arc((bx - 16 * s, ground + yy * s - 30 * s, bx + 16 * s, ground + yy * s + 2 * s),
                  200, 340, fill=(52, 58, 30, 255), width=4)
    # raised body + hood
    hx, hy = cx + sway, ground - 238 * s
    body = [(cx - 26 * s, ground - 40 * s), (cx - 34 * s, ground - 130 * s),
            (hx - 58 * s, hy + 66 * s), (hx - 40 * s, hy - 6 * s),
            (hx + 40 * s, hy - 6 * s), (hx + 58 * s, hy + 66 * s),
            (cx + 34 * s, ground - 130 * s), (cx + 26 * s, ground - 40 * s)]
    d.polygon(body, fill=(104, 112, 60, 255), outline=INK, width=4)
    d.ellipse((hx - 40 * s, hy + 8 * s, hx + 40 * s, hy + 96 * s),
              fill=(196, 188, 140, 255), outline=INK, width=3)
    for f in (0.3, 0.55, 0.8):
        yy = hy + 96 * s * f
        d.arc((hx - 34 * s, yy - 14 * s, hx + 34 * s, yy + 14 * s), 15, 165,
              fill=(120, 112, 76, 255), width=4)
    # head
    d.ellipse((hx - 30 * s, hy - 30 * s, hx + 30 * s, hy + 16 * s),
              fill=(88, 96, 52, 255), outline=INK, width=4)
    for dx in (-14, 14):
        d.ellipse((hx + dx * s - 6 * s, hy - 16 * s, hx + dx * s + 6 * s, hy - 4 * s),
                  fill=(16, 14, 10, 255))
        d.ellipse((hx + dx * s - 2 * s, hy - 14 * s, hx + dx * s + 2 * s, hy - 10 * s),
                  fill=(255, 220, 120, 255))
    flick = 1 if (t * 1.4) % 1.0 < 0.35 else 0
    if flick:
        d.line((hx, hy + 12 * s, hx, hy + 34 * s), fill=(205, 50, 60, 255), width=int(4 * s))
        d.line((hx, hy + 34 * s, hx - 10 * s, hy + 46 * s), fill=(205, 50, 60, 255), width=int(3 * s))
        d.line((hx, hy + 34 * s, hx + 10 * s, hy + 46 * s), fill=(205, 50, 60, 255), width=int(3 * s))
    c.alpha_composite(ov)


def draw_tortoise(c, cx, ground, s=1.0, crack=0.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.ellipse((cx + 74 * s, ground - 44 * s, cx + 118 * s, ground - 12 * s),
              fill=(122, 128, 84, 255), outline=INK, width=3)
    for dx in (-58, 48):
        d.rounded_rectangle((cx + dx * s, ground - 26 * s, cx + (dx + 30) * s, ground),
                            radius=8 * s, fill=(104, 110, 70, 255), outline=INK, width=3)
    d.pieslice((cx - 96 * s, ground - 108 * s, cx + 96 * s, ground + 26 * s), 180, 360,
               fill=(110, 118, 66, 255), outline=INK, width=4)
    for dx, dy in [(-52, -66), (0, -84), (52, -66), (-26, -40), (28, -40)]:
        d.ellipse((cx + (dx - 24) * s, ground + (dy - 17) * s, cx + (dx + 24) * s,
                   ground + (dy + 17) * s), outline=(66, 72, 40, 255), width=4)
    if crack > 0:
        pts = [(cx - 8 * s, ground - 100 * s), (cx + 14 * s, ground - 74 * s),
               (cx - 6 * s, ground - 52 * s), (cx + 18 * s, ground - 30 * s)]
        d.line(pts[:2 + int(crack * 2)], fill=(30, 26, 18, 255), width=5)
        d.line([(cx + 14 * s, ground - 74 * s), (cx + 44 * s, ground - 62 * s)],
               fill=(30, 26, 18, 255), width=4)
    c.alpha_composite(ov)


def draw_hive(c, cx, cy, s=1.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for i, w in enumerate([64, 92, 108, 96, 70, 40]):
        yy = cy + i * 30 * s
        d.ellipse((cx - w * s / 2, yy - 22 * s, cx + w * s / 2, yy + 22 * s),
                  fill=(216, 158, 52, 255), outline=INK, width=3)
    d.ellipse((cx - 17 * s, cy + 128 * s, cx + 17 * s, cy + 156 * s), fill=(74, 46, 18, 255))
    c.alpha_composite(ov)


def draw_burrow(c, cx, ground, s=1.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.ellipse((cx - 150 * s, ground - 44 * s, cx + 150 * s, ground + 26 * s),
              fill=(112, 70, 38, 255), outline=INK, width=3)
    d.ellipse((cx - 74 * s, ground - 40 * s, cx + 74 * s, ground + 14 * s),
              fill=(26, 16, 10, 255))
    c.alpha_composite(ov)


def draw_bird(c, x, y, t, s=1.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    bob = math.sin(t * 5) * 3 * s
    d.polygon([(x - 34 * s, y + bob), (x - 78 * s, y + 26 * s + bob),
               (x - 30 * s, y + 30 * s + bob)], fill=(70, 60, 52, 255), outline=INK, width=3)
    d.ellipse((x - 42 * s, y - 26 * s + bob, x + 38 * s, y + 30 * s + bob),
              fill=(196, 178, 150, 255), outline=INK, width=3)
    d.ellipse((x - 30 * s, y - 16 * s + bob, x + 26 * s, y + 24 * s + bob),
              fill=(240, 232, 214, 255))
    d.ellipse((x + 18 * s, y - 44 * s + bob, x + 62 * s, y - 4 * s + bob),
              fill=(150, 128, 104, 255), outline=INK, width=3)
    d.polygon([(x + 58 * s, y - 28 * s + bob), (x + 88 * s, y - 20 * s + bob),
               (x + 58 * s, y - 12 * s + bob)], fill=(240, 170, 60, 255), outline=INK, width=2)
    d.ellipse((x + 40 * s, y - 32 * s + bob, x + 50 * s, y - 22 * s + bob), fill=INK)
    for r in (26, 44):
        a = 0.5 + 0.5 * math.sin(t * 5 - r * 0.05)
        if a > 0.35:
            d.arc((x + 84 * s - r, y - 22 * s + bob - r, x + 84 * s + r, y - 22 * s + bob + r),
                  -50, 50, fill=(255, 240, 200, int(200 * a)), width=4)
    c.alpha_composite(ov)


def silhouette(c, kind, cx, ground, s=1.0, alpha=200):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    col = (24, 16, 20, alpha)
    if kind == "lion":
        d.ellipse((cx - 120 * s, ground - 150 * s, cx + 70 * s, ground - 60 * s), fill=col)
        d.ellipse((cx + 30 * s, ground - 205 * s, cx + 150 * s, ground - 85 * s), fill=col)
        d.ellipse((cx + 62 * s, ground - 172 * s, cx + 128 * s, ground - 106 * s),
                  fill=(52, 34, 30, alpha))
        for dx in (-92, -40, 26, 58):
            d.rectangle((cx + dx * s, ground - 84 * s, cx + (dx + 26) * s, ground), fill=col)
        d.line((cx - 118 * s, ground - 140 * s, cx - 168 * s, ground - 70 * s), fill=col,
               width=int(13 * s))
    elif kind == "hyena":
        d.polygon([(cx - 120 * s, ground - 96 * s), (cx - 30 * s, ground - 150 * s),
                   (cx + 78 * s, ground - 138 * s), (cx + 96 * s, ground - 84 * s),
                   (cx + 60 * s, ground - 62 * s), (cx - 80 * s, ground - 58 * s)], fill=col)
        d.ellipse((cx + 62 * s, ground - 168 * s, cx + 140 * s, ground - 104 * s), fill=col)
        for dx in (-96, -52, 40, 72):
            d.rectangle((cx + dx * s, ground - 76 * s, cx + (dx + 22) * s, ground), fill=col)
    else:  # wild dog
        d.ellipse((cx - 104 * s, ground - 128 * s, cx + 76 * s, ground - 58 * s), fill=col)
        d.ellipse((cx + 52 * s, ground - 168 * s, cx + 128 * s, ground - 102 * s), fill=col)
        d.polygon([(cx + 66 * s, ground - 156 * s), (cx + 78 * s, ground - 196 * s),
                   (cx + 94 * s, ground - 158 * s)], fill=col)
        d.polygon([(cx + 94 * s, ground - 158 * s), (cx + 110 * s, ground - 194 * s),
                   (cx + 120 * s, ground - 154 * s)], fill=col)
        for dx in (-84, -38, 36, 64):
            d.rectangle((cx + dx * s, ground - 74 * s, cx + (dx + 20) * s, ground), fill=col)
        d.line((cx - 102 * s, ground - 116 * s, cx - 150 * s, ground - 58 * s), fill=col,
               width=int(11 * s))
    c.alpha_composite(ov)


def icon(c, kind, cx, cy, s=1.0, t=0.0):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    if kind == "scorpion":
        d.ellipse((cx - 44 * s, cy - 18 * s, cx + 34 * s, cy + 20 * s),
                  fill=(150, 84, 40, 255), outline=INK, width=3)
        pts = [(cx - 40 * s, cy), (cx - 74 * s, cy - 26 * s), (cx - 66 * s, cy - 62 * s),
               (cx - 34 * s, cy - 70 * s)]
        d.line(pts, fill=(150, 84, 40, 255), width=int(13 * s), joint="curve")
        d.polygon([(cx - 34 * s, cy - 70 * s), (cx - 12 * s, cy - 56 * s),
                   (cx - 36 * s, cy - 46 * s)], fill=INK)
        for dx, dy in [(44, -30), (52, 14)]:
            d.ellipse((cx + (dx - 20) * s, cy + (dy - 16) * s, cx + (dx + 20) * s,
                       cy + (dy + 16) * s), fill=(170, 100, 48, 255), outline=INK, width=3)
        for i in range(4):
            d.line((cx + (-24 + i * 16) * s, cy + 16 * s, cx + (-36 + i * 18) * s, cy + 40 * s),
                   fill=INK, width=int(5 * s))
    elif kind == "egg":
        d.ellipse((cx - 34 * s, cy - 48 * s, cx + 34 * s, cy + 44 * s),
                  fill=(250, 244, 228, 255), outline=INK, width=3)
        for dx, dy in [(-14, -18), (12, 2), (-6, 22)]:
            d.ellipse((cx + (dx - 6) * s, cy + (dy - 6) * s, cx + (dx + 6) * s,
                       cy + (dy + 6) * s), fill=(196, 164, 120, 255))
    elif kind == "fruit":
        d.ellipse((cx - 42 * s, cy - 30 * s, cx + 42 * s, cy + 50 * s),
                  fill=(196, 52, 44, 255), outline=INK, width=3)
        d.line((cx, cy - 30 * s, cx + 8 * s, cy - 56 * s), fill=(90, 58, 30, 255),
               width=int(7 * s))
        d.ellipse((cx + 6 * s, cy - 66 * s, cx + 52 * s, cy - 38 * s),
                  fill=(84, 150, 66, 255), outline=INK, width=3)
        d.ellipse((cx - 28 * s, cy - 16 * s, cx - 8 * s, cy + 12 * s),
                  fill=(255, 190, 170, 170))
    elif kind == "brain":
        for dx, dy, r in [(-30, 6, 30), (0, -18, 36), (32, 4, 30), (-14, 24, 28), (18, 24, 26)]:
            d.ellipse((cx + (dx - r) * s, cy + (dy - r) * s, cx + (dx + r) * s,
                       cy + (dy + r) * s), fill=(232, 150, 166, 255), outline=INK, width=3)
        d.arc((cx - 40 * s, cy - 30 * s, cx + 6 * s, cy + 16 * s), 200, 330,
              fill=(176, 92, 112, 255), width=4)
        d.arc((cx - 2 * s, cy - 6 * s, cx + 44 * s, cy + 38 * s), 160, 300,
              fill=(176, 92, 112, 255), width=4)
    elif kind == "claw":
        for i in range(4):
            x = cx + (i - 1.5) * 30 * s
            d.polygon([(x - 11 * s, cy - 44 * s), (x + 11 * s, cy - 44 * s),
                       (x + 4 * s, cy + 30 * s), (x - 8 * s, cy + 52 * s)],
                      fill=(238, 228, 204, 255), outline=INK, width=3)
    elif kind == "jaw":
        d.pieslice((cx - 58 * s, cy - 58 * s, cx + 58 * s, cy + 58 * s), 300, 120,
                   fill=(108, 24, 34, 255), outline=INK, width=3)
        for i in range(5):
            x = cx + (i - 2) * 24 * s
            d.polygon([(x - 9 * s, cy - 34 * s), (x + 9 * s, cy - 34 * s), (x, cy - 2 * s)],
                      fill=(252, 248, 240, 255), outline=INK, width=2)
            d.polygon([(x - 9 * s, cy + 40 * s), (x + 9 * s, cy + 40 * s), (x, cy + 10 * s)],
                      fill=(252, 248, 240, 255), outline=INK, width=2)
    elif kind == "skin":
        d.rounded_rectangle((cx - 62 * s, cy - 40 * s, cx + 62 * s, cy + 40 * s),
                            radius=34 * s, fill=(212, 217, 224, 255), outline=INK, width=3)
        d.rounded_rectangle((cx - 62 * s, cy + 6 * s, cx + 62 * s, cy + 40 * s),
                            radius=16 * s, fill=(26, 26, 32, 255))
        for dx in (-34, 0, 34):
            d.arc((cx + (dx - 18) * s, cy - 34 * s, cx + (dx + 18) * s, cy + 10 * s),
                  200, 340, fill=(134, 144, 158, 255), width=4)
    elif kind == "eye":
        d.ellipse((cx - 58 * s, cy - 32 * s, cx + 58 * s, cy + 32 * s),
                  fill=(250, 246, 236, 255), outline=INK, width=3)
        d.ellipse((cx - 24 * s, cy - 24 * s, cx + 24 * s, cy + 24 * s),
                  fill=(216, 150, 44, 255), outline=INK, width=3)
        d.ellipse((cx - 8 * s, cy - 16 * s, cx + 8 * s, cy + 16 * s), fill=INK)
    elif kind == "paw":
        d.ellipse((cx - 34 * s, cy - 6 * s, cx + 34 * s, cy + 48 * s),
                  fill=(120, 82, 52, 255), outline=INK, width=3)
        for dx, dy in [(-44, -26), (-16, -42), (16, -42), (44, -26)]:
            d.ellipse((cx + (dx - 15) * s, cy + (dy - 18) * s, cx + (dx + 15) * s,
                       cy + (dy + 18) * s), fill=(120, 82, 52, 255), outline=INK, width=3)
    elif kind == "heart":
        d.polygon([(cx, cy + 52 * s), (cx - 54 * s, cy - 6 * s), (cx - 30 * s, cy - 44 * s),
                   (cx, cy - 18 * s), (cx + 30 * s, cy - 44 * s), (cx + 54 * s, cy - 6 * s)],
                  fill=(225, 75, 50, 255), outline=INK, width=3)
    c.alpha_composite(ov)


def card(c, x, y, w, h, title, accent=AMBER, title_size=40):
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rounded_rectangle((x + 8, y + 10, x + w + 8, y + h + 10), radius=26, fill=(0, 0, 0, 100))
    d.rounded_rectangle((x, y, x + w, y + h), radius=26, fill=(24, 30, 42, 242),
                        outline=accent, width=6)
    c.alpha_composite(ov)
    center_text(c, title, x + w / 2, y + 52, size=title_size, fg=CREAM)


def ribbon(c, text, cy=600, bg=RED, size=40):
    center_text(c, text, WIDTH / 2, cy, size=size, fg=(255, 255, 255, 255), bg=bg)


def duel(t, u, leo_pose="lunge", hb_pose="braced", leo_cx=860, hb_cx=400, ground=596,
         leo_w=660, hb_w=370, label="", mood="golden", jaw_l=0.8, jaw_h=0.7, shake=0.0,
         zoom=None, dust_burst=0, leo_op=1.0, hb_op=1.0, tilt_h=-14, leo_away=False,
         leo_lick=False, leo_limp=False, hb_tail=False, hb_shimmer=0.0, sun=(640, 395),
         rot_h=0.0, bob=0.0):
    c, pan = base(t, u, mood=mood, sun=sun)
    struggle = math.sin(t * 6.2) * bob
    paste_bottom(c, hb(hb_pose, hb_w, True, t, tilt=tilt_h, jaw=jaw_h, tail=hb_tail,
                       shimmer=hb_shimmer), hb_cx + struggle, ground, opacity=hb_op,
                 rotate=rot_h)
    paste_bottom(c, leo(leo_pose, leo_w, True, t, jaw=jaw_l, snarl=0.9, away=leo_away,
                        lick=leo_lick, limp=leo_limp), leo_cx - struggle, ground,
                 opacity=leo_op)
    if dust_burst:
        dirt_burst(c, (leo_cx + hb_cx) / 2, ground - 8, t, n=dust_burst, seed=11)
        draw_dust_puff_cloud(c, (leo_cx + hb_cx) / 2, ground - 30, t, seed=3,
                             scale=1.0, intensity=0.8)
    return finish(c, t, u, mood=mood, label=label, pan=pan, zoom=zoom, shake=shake)


def faceoff(t, u, label="", leo_w=920, hb_w=540, ground=652, zoom=None, mood="golden"):
    c, pan = base(t, u, mood=mood, sun=(640, 360), sun_r=150)
    paste_bottom(c, leo("standing", leo_w, False, t, jaw=0.75, snarl=0.95), 430, ground)
    paste_bottom(c, hb("charge", hb_w, False, t, tilt=-10, jaw=0.85), 920, ground)
    if zoom is None:
        zoom = lerp(1.0, 1.07, smootherstep(0, 1, u))
    return finish(c, t, u, mood=mood, label=label, pan=pan, zoom=zoom, dust=22)


def solo_hb(t, u, pose="proud", cx=640, ground=596, w=430, label="", mood="golden",
            jaw=0.3, tilt=0.0, tail=False, shimmer=0.0, zoom=None, sun=(640, 395),
            facing=True):
    c, pan = base(t, u, mood=mood, sun=sun)
    paste_bottom(c, hb(pose, w, facing, t, tilt=tilt, jaw=jaw, tail=tail,
                       shimmer=shimmer), cx, ground)
    return c, pan


# --- 42 adegan -------------------------------------------------------------
def sc_n01(t, u, d):  # crisis grab
    return duel(t, u, label="", bob=5, dust_burst=22,
                zoom=lerp(1.0, 1.13, smootherstep(0, 1, u)))

def sc_n02(t, u, d):
    return faceoff(t, u, label="WHO LETS GO FIRST?")

def sc_n03(t, u, d):
    c, pan = solo_hb(t, u, pose="digging", cx=560, w=460, jaw=0.2)
    draw_burrow(c, 880, 600, 1.1)
    dirt_burst(c, 800, 580, t, n=34, seed=5)
    return finish(c, t, u, label="THE RATEL", pan=pan)

def sc_n04(t, u, d):
    c, pan = solo_hb(t, u, pose="proud", cx=600, w=500, jaw=0.15)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.line((920, 596, 920, 596 - 150), fill=CREAM, width=6)
    dr.line((884, 446, 956, 446), fill=CREAM, width=6)
    dr.line((884, 596, 956, 596), fill=CREAM, width=6)
    c.alpha_composite(ov)
    return finish(c, t, u, label="30 CM AT THE SHOULDER", pan=pan)

def sc_n05(t, u, d):
    c, pan = solo_hb(t, u, pose="digging", cx=520, w=640, jaw=0.25)
    draw_burrow(c, 940, 606, 1.35)
    dirt_burst(c, 880, 586, t, n=44, spread=190, seed=9)
    return finish(c, t, u, label="SHOVEL CLAWS", pan=pan,
                  zoom=lerp(1.04, 1.16, smootherstep(0, 1, u)))

def sc_n06(t, u, d):
    c, pan = solo_hb(t, u, pose="standing", cx=640, w=440, jaw=0.3, ground=610)
    for i, kind in enumerate(["scorpion", "egg", "fruit"]):
        x = [250, 780, 1030][i]
        bob = math.sin(t * 2.4 + i * 1.7) * 10
        icon(c, kind, x, 200 + bob, s=1.15, t=t)
    draw_tortoise(c, 510, 268 + math.sin(t * 2.4 + 5) * 8, s=0.85)
    return finish(c, t, u, label="60+ KINDS OF PREY", pan=pan)

def sc_n35(t, u, d):
    c, pan = solo_hb(t, u, pose="sniff", cx=560, w=470, mood="night", jaw=0.1,
                     sun=(1060, 130), ground=600)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    for i in range(14):
        ph = (t * 0.55 + i / 14) % 1.0
        x = 820 + ph * 330
        y = 560 - math.sin(ph * math.pi) * 120 - i * 2
        r = 4 + ph * 9
        dr.ellipse((x - r, y - r, x + r, y + r), outline=(170, 210, 255, int(190 * (1 - ph))),
                   width=3)
    c.alpha_composite(ov)
    draw_burrow(c, 1120, 604, 0.9)
    return finish(c, t, u, mood="night", label="HUNTS BY SMELL", pan=pan)

def sc_n07(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(300, 380))
    paste_bottom(c, leo("stalk", 880, True, t, jaw=0.25, snarl=0.5), 700, 610)
    draw_grass_layer(c, t, cam_pan_x=pan, layer="foreground", mood="dusk",
                     height_mult=2.3, density_scale=1.5)
    return finish(c, t, u, mood="dusk", label="THE LEOPARD WAITS", pan=pan,
                  zoom=lerp(1.06, 1.2, smootherstep(0, 1, u)), fg_grass=False)

def sc_n08(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(980, 380))
    cx = lerp(430, 760, smootherstep(0, 1, u))
    paste_bottom(c, leo("stalk", 760, False, t, jaw=0.3, snarl=0.6, walk=1.0), cx, 604)
    return finish(c, t, u, mood="dusk", label="AMBUSH, NOT CHASE", pan=pan)

def sc_n36(t, u, d):
    c, pan = base(t, u)
    paste_bottom(c, hb("proud", 360, True, t, jaw=0.4), 330, 596)
    paste_bottom(c, leo("standing", 700, True, t, jaw=0.35, snarl=0.6), 880, 596)
    label_pill(c, "12 KG", x=330, y=300, u=u, bg=TEAL, fg=(255, 255, 255, 255),
               anchor_left=False)
    label_pill(c, "60+ KG", x=880, y=120, u=u, bg=RED, fg=(255, 255, 255, 255),
               anchor_left=False)
    return finish(c, t, u, label="", pan=pan)

def sc_n09(t, u, d):
    jump = math.sin(clamp(u * 1.6) * math.pi) * 60
    c, pan = base(t, u, mood="dramatic", sun=(640, 380))
    paste_bottom(c, hb("braced", 380, True, t, tilt=-16, jaw=0.8), 400, 596)
    paste_bottom(c, leo("lunge", 700, True, t, jaw=0.95, snarl=1.0),
                 lerp(1010, 830, ease_out_cubic(clamp(u * 1.8))), 596 - jump)
    dirt_burst(c, 640, 592, t, n=40, spread=220, seed=13)
    draw_dust_puff_cloud(c, 640, 560, t, seed=6, scale=1.25, intensity=0.95)
    return finish(c, t, u, mood="dramatic", label="", pan=pan, shake=0.7,
                  zoom=lerp(1.02, 1.14, smootherstep(0, 1, u)))

def sc_n10(t, u, d):
    c = duel(t, u, label="LOOSE SKIN", bob=4, dust_burst=16,
             zoom=lerp(1.05, 1.18, smootherstep(0, 1, u)))
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    for r in (86, 118):
        dr.arc((470 - r, 430 - r * 0.7, 470 + r, 430 + r * 0.7), 300, 130,
               fill=(255, 230, 150, 230), width=7)
    c.alpha_composite(ov)
    return c

def sc_n11(t, u, d):
    return faceoff(t, u, label="HE TURNS INSIDE IT", leo_w=1020, hb_w=600,
                   zoom=lerp(1.06, 1.16, smootherstep(0, 1, u)))

def sc_n12(t, u, d):
    c, pan = base(t, u)
    paste_bottom(c, leo("standing", 520, True, t, jaw=0.3, snarl=0.5), 1020, 580,
                 opacity=0.75)
    paste_bottom(c, hb("proud", 470, True, t, jaw=0.55), 520, 600)
    for i in range(6):
        ang = t * 1.7 + i * 1.05
        draw_bee(c, 520 + math.cos(ang) * 250, 330 + math.sin(ang * 1.3) * 110, t,
                 s=0.95, seed=i)
    draw_quill(c, 760, 250, 155, 104); draw_quill(c, 300, 220, 25, 104)
    impact_ring(c, 520, 400, t, 0.0); impact_ring(c, 520, 400, t, 0.5)
    return finish(c, t, u, label="6 MM SKIN", pan=pan)

def sc_n13(t, u, d):
    c, pan = solo_hb(t, u, pose="proud", cx=560, w=720, jaw=0.35, ground=616)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.line((1030, 220, 862, 338), fill=AMBER, width=8)
    dr.polygon([(862, 338), (838, 306), (884, 300)], fill=AMBER)
    dr.ellipse((824, 312, 886, 374), outline=AMBER, width=6)
    c.alpha_composite(ov)
    return finish(c, t, u, label="NO HANDLES", pan=pan,
                  zoom=lerp(1.03, 1.13, smootherstep(0, 1, u)))

def sc_n37(t, u, d):
    c, pan = solo_hb(t, u, pose="standing", cx=470, w=520, jaw=0.8, tilt=8)
    draw_tortoise(c, 900, 602, s=1.25, crack=clamp(u * 1.6))
    if u > 0.45:
        impact_ring(c, 900, 520, t, 0.2)
    return finish(c, t, u, label="CRUSHING BITE", pan=pan)

def sc_n14(t, u, d):
    return duel(t, u, label="", bob=11, dust_burst=26, shake=0.45,
                zoom=lerp(1.04, 1.12, smootherstep(0, 1, u)))

def sc_n15(t, u, d):
    c, pan = base(t, u)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.polygon([(700, 620), (760, 620), (740, 180), (706, 180)], fill=(74, 48, 30, 255),
               outline=INK, width=4)
    dr.line((726, 220, 560, 130), fill=(74, 48, 30, 255), width=22)
    dr.line((730, 260, 920, 150), fill=(74, 48, 30, 255), width=18)
    c.alpha_composite(ov)
    draw_hive(c, 560, 120, 1.0)
    paste_bottom(c, hb("climbing_hive", 400, False, t, jaw=0.5), 705, 540)
    for i in range(9):
        ang = t * 2.6 + i * 0.7
        draw_bee(c, 560 + math.cos(ang) * (130 + 40 * math.sin(t + i)),
                 210 + math.sin(ang * 1.4) * 90, t, s=0.85, seed=i)
    return finish(c, t, u, label="FOR THE LARVAE", pan=pan)

def sc_n19(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 330), sun_r=110)
    card(c, 90, 120, 500, 380, "TEAM LEOPARD", accent=RED, title_size=38)
    card(c, 690, 120, 500, 380, "TEAM HONEY BADGER", accent=AMBER, title_size=34)
    paste_bottom(c, leo("standing", 430, False, t, jaw=0.6, snarl=0.8), 340, 486)
    paste_bottom(c, hb("proud", 330, False, t, jaw=0.6), 940, 486)
    center_text(c, "VS", 640, 310, size=64, fg=CREAM, bg=RED)
    ribbon(c, "SUBSCRIBE", cy=578)
    return finish(c, t, u, mood="dramatic", label="", pan=pan,
                  zoom=lerp(1.0, 1.06, smootherstep(0, 1, u)), fg_grass=False)

def sc_n16(t, u, d):
    c, pan = base(t, u)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.line((180, 300, 760, 210), fill=(74, 48, 30, 255), width=20)
    dr.line((760, 210, 1080, 260), fill=(74, 48, 30, 255), width=14)
    c.alpha_composite(ov)
    draw_bird(c, 430, 218, t, s=1.05)
    draw_hive(c, 900, 236, 0.95)
    paste_bottom(c, hb("standing", 430, True, t, tilt=-20, jaw=0.2), 520, 604)
    return finish(c, t, u, label="THE HONEYGUIDE", pan=pan)

def sc_n17(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(1060, 360))
    draw_cobra(c, 880, 604, t, s=1.12)
    paste_bottom(c, hb("braced", 420, True, t, tilt=-12, jaw=0.75), 420, 600)
    return finish(c, t, u, mood="dusk", label="COBRA ON THE MENU", pan=pan)

def sc_n18(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(640, 350))
    # tiga panel
    draw_cobra(c, 240, 600, t, s=0.92)
    paste_bottom(c, hb("sleep", 380, True, t, jaw=0.0), 640, 600)
    center_text(c, "Z z z", 700, 330 + math.sin(t * 2) * 8, size=52, fg=CREAM)
    paste_bottom(c, hb("digging", 380, True, t, jaw=0.3), 1050, 600)
    dirt_burst(c, 1180, 592, t, n=18, seed=21)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    for x in (427, 853):
        dr.line((x, 90, x, 600), fill=(255, 246, 224, 150), width=5)
    c.alpha_composite(ov)
    return finish(c, t, u, mood="dusk", label="PARTIAL RESISTANCE", pan=pan,
                  zoom=lerp(1.0, 1.05, smootherstep(0, 1, u)))

def sc_n38(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 340), sun_r=140)
    silhouette(c, "lion", 230, 552, s=1.2, alpha=235)
    silhouette(c, "hyena", 640, 540, s=1.1, alpha=225)
    silhouette(c, "dog", 1050, 552, s=1.15, alpha=235)
    paste_bottom(c, hb("front_rattle", 420, True, t, jaw=0.8), 640, 622)
    return finish(c, t, u, mood="dramatic", label="STANDS HIS GROUND", pan=pan)

def sc_n20(t, u, d):
    c, pan = base(t, u)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.polygon([(1020, 630), (1100, 630), (1062, 150), (1032, 150)],
               fill=(74, 48, 30, 255), outline=INK, width=4)
    dr.line((1050, 210, 860, 120), fill=(74, 48, 30, 255), width=20)
    dr.line((1056, 260, 1220, 170), fill=(74, 48, 30, 255), width=16)
    c.alpha_composite(ov)
    shift = lerp(-90, 90, smootherstep(0, 1, u))
    paste_bottom(c, hb("braced", 360, True, t, tilt=-16, jaw=0.8), 470 + shift, 596)
    paste_bottom(c, leo("standing", 680, False, t, jaw=0.85, snarl=0.9), 800 + shift, 596)
    dirt_burst(c, 620 + shift, 594, t, n=20, seed=17)
    return finish(c, t, u, label="MISTAKE #2: THE TREE", pan=pan)

def sc_n21(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(300, 360))
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.polygon([(560, 640), (700, 640), (820, 90), (730, 90)], fill=(74, 48, 30, 255),
               outline=INK, width=4)
    for i in range(5):
        yy = 160 + i * 96
        dr.line((700 + i * 8, yy, 790 + i * 8, yy - 30), fill=(52, 34, 20, 255), width=6)
    c.alpha_composite(ov)
    slide = smootherstep(0.25, 0.85, u)
    gy = lerp(360, 604, slide)
    paste_bottom(c, hb("charge", 360, True, t, jaw=0.85), lerp(760, 520, slide), gy,
                 rotate=lerp(0, -14, slide))
    paste_bottom(c, leo("rearing", 600, True, t, jaw=0.9, snarl=1.0),
                 lerp(1010, 920, slide), lerp(420, 604, slide))
    if u > 0.7:
        dirt_burst(c, 700, 600, t, n=36, spread=230, seed=23)
        draw_dust_puff_cloud(c, 700, 566, t, seed=8, scale=1.2, intensity=0.9)
    return finish(c, t, u, mood="dramatic", label="", pan=pan,
                  shake=0.6 if u > 0.75 else 0.0)

def sc_n22(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 370))
    lunge = math.sin(clamp(u * 2.2) * math.pi)
    paste_bottom(c, hb("charge", 460, True, t, jaw=0.9), 430 + lunge * 120, 600 - lunge * 46)
    paste_bottom(c, leo("standing", 700, True, t, jaw=0.9, snarl=1.0), 920, 604)
    dirt_burst(c, 640, 596, t, n=28, seed=27)
    return finish(c, t, u, mood="dramatic", label="HE CHARGES", pan=pan, shake=0.35,
                  zoom=lerp(1.03, 1.13, smootherstep(0, 1, u)))

def sc_n23(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(1080, 350))
    paste_bottom(c, hb("front_rattle", 430, True, t, jaw=0.85), 400, 614)
    paste_bottom(c, leo("standing", 640, True, t, jaw=0.5, snarl=0.7, away=True), 940, 600)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    rng = random.Random(MASTER_SEED + 41)
    for i in range(22):
        ph = (t * 0.8 + rng.uniform(0, 1)) % 1.0
        x = 560 + ph * 300
        y = 430 + math.sin(ph * 6 + i) * 60 * ph + rng.uniform(-30, 30)
        r = 16 + ph * 52
        dr.ellipse((x - r, y - r * 0.66, x + r, y + r * 0.66),
                   fill=(168, 196, 84, int(120 * (1 - ph))))
    for r in (70, 112, 154):
        a = 0.5 + 0.5 * math.sin(t * 6 - r * 0.04)
        dr.arc((400 - r, 440 - r, 400 + r, 440 + r), -46, 46,
               fill=(255, 240, 200, int(210 * a)), width=6)
    c.alpha_composite(ov)
    return finish(c, t, u, mood="dusk", label="STINK BOMB", pan=pan)

def sc_n24(t, u, d):
    c, pan = base(t, u, mood="somber", sun=(240, 340))
    cx = lerp(820, 560, smootherstep(0, 1, u))
    paste_bottom(c, leo("walk", 680, True, t, jaw=0.2, snarl=0.3, limp=True, walk=1.0),
                 cx, 600)
    icon(c, "eye", 950, 190, s=0.95, t=t)
    icon(c, "paw", 1120, 300, s=0.9, t=t)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.line((900, 140, 1000, 240), fill=RED, width=12)
    dr.line((1000, 140, 900, 240), fill=RED, width=12)
    c.alpha_composite(ov)
    return finish(c, t, u, mood="somber", label="ALONE = NO BACKUP", pan=pan)

def sc_n25(t, u, d):
    c, pan = base(t, u, sun=(640, 330), sun_r=150)
    silhouette(c, "lion", 170, 566, s=0.95, alpha=150)
    silhouette(c, "hyena", 1120, 566, s=0.9, alpha=150)
    paste_bottom(c, hb("proud", 500, True, t, jaw=0.5, shimmer=0.8), 640, 606)
    return finish(c, t, u, label="EXPENSIVE MEAL", pan=pan)

def sc_n39(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 320), sun_r=105)
    card(c, 240, 96, 800, 430, "THE ODDS", accent=AMBER, title_size=46)
    center_text(c, "60 KG  vs  12 KG", 640, 252, size=58, fg=CREAM)
    center_text(c, "6 MM SKIN", 640, 348, size=58, fg=AMBER)
    center_text(c, "60+ PREY  •  1 RULE: NO RUNNING", 640, 444, size=40, fg=CREAM)
    paste_bottom(c, hb("proud", 300, True, t, jaw=0.5), 150, 620)
    paste_bottom(c, leo("standing", 430, True, t, jaw=0.5, snarl=0.7), 1140, 620)
    return finish(c, t, u, mood="dramatic", label="", pan=pan, fg_grass=False,
                  zoom=lerp(1.0, 1.07, smootherstep(0, 1, u)))

def sc_n26(t, u, d):
    c, pan = base(t, u, mood="somber", sun=(1060, 330))
    shadow = leo("lunge", 980, True, t, jaw=0.9, snarl=1.0)
    paste_bottom(c, tint_sprite(shadow, (18, 12, 16), 235), 820, 616, opacity=0.92)
    paste_bottom(c, hb("braced", 330, True, t, tilt=-14, jaw=0.7), 360, 604)
    return finish(c, t, u, mood="somber", label="NOT INVINCIBLE", pan=pan)

def sc_n27(t, u, d):
    c, pan = solo_hb(t, u, pose="proud", cx=640, w=460, jaw=0.4, ground=618)
    for i, (kind, name) in enumerate([("skin", "SKIN"), ("claw", "CLAWS"),
                                      ("jaw", "JAWS"), ("brain", "BRAIN")]):
        x = 250 + i * 260
        bob = math.sin(t * 2.6 + i * 1.4) * 8
        icon(c, kind, x, 196 + bob, s=1.2, t=t)
        center_text(c, name, x, 300 + bob, size=30, fg=CREAM)
    return finish(c, t, u, label="ENGINEERING", pan=pan)

def sc_n40(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 350), sun_r=140)
    paste_bottom(c, hb("front_rattle", 520, True, t, jaw=0.9), 640, 634)
    draw_grass_layer(c, t, cam_pan_x=pan, layer="foreground", mood="dramatic",
                     height_mult=2.6, density_scale=1.7)
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    dr.rectangle((0, 0, 90, HEIGHT), fill=(10, 8, 10, 150))
    dr.rectangle((WIDTH - 90, 0, WIDTH, HEIGHT), fill=(10, 8, 10, 150))
    c.alpha_composite(ov)
    return finish(c, t, u, mood="dramatic", label="DINNER FIGHTS BACK", pan=pan,
                  fg_grass=False, zoom=lerp(1.03, 1.12, smootherstep(0, 1, u)))

def sc_n28(t, u, d):
    roll = math.sin(clamp(u * 1.7) * math.pi)
    return duel(t, u, hb_pose="charge", label="", bob=7, dust_burst=30, shake=0.5,
                rot_h=-20 * roll, leo_cx=820, hb_cx=460,
                zoom=lerp(1.05, 1.17, smootherstep(0, 1, u)))

def sc_n29(t, u, d):
    return duel(t, u, leo_pose="standing", hb_pose="braced", label="THE HUNT DIES",
                jaw_l=0.25, jaw_h=0.6, leo_lick=True, leo_cx=900, hb_cx=380, bob=2)

def sc_n30(t, u, d):
    c, pan = base(t, u, sun=(640, 380))
    paste_bottom(c, hb("proud", 470, True, t, jaw=0.65, tail=True), 470, 606)
    cx = lerp(900, 1180, smootherstep(0, 1, u))
    paste_bottom(c, leo("walk", 620, False, t, jaw=0.2, snarl=0.3, walk=1.0), cx, 600,
                 opacity=lerp(1.0, 0.45, u))
    draw_grass_layer(c, t, cam_pan_x=pan, layer="foreground", height_mult=1.7,
                     density_scale=1.3)
    return finish(c, t, u, label="HE HOLDS HIS GROUND", pan=pan, fg_grass=False)

def sc_n31(t, u, d):
    c, pan = solo_hb(t, u, pose="digging", cx=540, w=480, jaw=0.2)
    draw_burrow(c, 900, 602, 1.15)
    dirt_burst(c, 820, 584, t, n=36, seed=31)
    return finish(c, t, u, label="BACK TO WORK", pan=pan)

def sc_n41(t, u, d):
    c, pan = base(t, u, mood="night", sun=(180, 120), sun_r=62)
    paste_bottom(c, tint_sprite(leo("walk", 520, False, t, jaw=0.15, walk=1.0), (14, 18, 34), 225), 1060, 584, opacity=0.85)
    draw_burrow(c, 430, 606, 1.25)
    paste_bottom(c, hb("standing", 420, True, t, jaw=0.15, tail=True), 640, 604)
    return finish(c, t, u, mood="night", label="ONE MORE NIGHT", pan=pan)

def sc_n32(t, u, d):
    c, pan = solo_hb(t, u, pose="proud", cx=640, w=560, jaw=0.45, ground=616,
                     shimmer=0.7, sun=(640, 430))
    return finish(c, t, u, label="MOST FEARLESS", pan=pan,
                  zoom=lerp(1.02, 1.12, smootherstep(0, 1, u)))

def sc_n33(t, u, d):
    c, pan = base(t, u, sun=(640, 370), sun_r=145)
    paste_bottom(c, hb("proud", 440, True, t, jaw=0.55, tail=True), 400, 606)
    cx = lerp(880, 1120, smootherstep(0, 1, u))
    paste_bottom(c, leo("walk", 640, False, t, jaw=0.2, snarl=0.3, walk=1.0), cx, 600)
    return finish(c, t, u, label="WHO LET GO FIRST?", pan=pan)

def sc_n42(t, u, d):
    c, pan = base(t, u, mood="dramatic", sun=(640, 330), sun_r=110)
    for i, (kind, name) in enumerate([("skin", "SKIN"), ("jaw", "JAWS"),
                                      ("heart", "NERVE")]):
        x = 110 + i * 380
        card(c, x, 110, 330, 320, name, accent=[TEAL, RED, AMBER][i], title_size=44)
        icon(c, kind, x + 165, 300 + math.sin(t * 2.6 + i) * 7, s=1.25, t=t)
    paste_bottom(c, hb("proud", 380, True, t, jaw=0.55), 640, 640)
    return finish(c, t, u, mood="dramatic", label="", pan=pan, fg_grass=False,
                  zoom=lerp(1.0, 1.06, smootherstep(0, 1, u)))

def sc_n34(t, u, d):
    c, pan = base(t, u, mood="dusk", sun=(640, 430), sun_r=170)
    paste_bottom(c, tint_sprite(leo("standing", 640, False, t, jaw=0.4, snarl=0.6), (16, 12, 16), 205), 330, 606, opacity=0.96)
    paste_bottom(c, tint_sprite(hb("proud", 400, True, t, jaw=0.5, tail=True),
                                (16, 12, 16), 200), 960, 606, opacity=0.95)
    center_text(c, "TEAM LEOPARD OR TEAM BADGER?", 640, 150, size=48, fg=CREAM,
                bg=DARKPILL)
    ribbon(c, "SUBSCRIBE", cy=560)
    return finish(c, t, u, mood="dusk", label="", pan=pan,
                  zoom=lerp(1.1, 1.0, smootherstep(0, 1, u)))


SCENE_FUNCS = {
    "n01": sc_n01, "n02": sc_n02, "n03": sc_n03, "n04": sc_n04, "n05": sc_n05,
    "n06": sc_n06, "n35": sc_n35, "n07": sc_n07, "n08": sc_n08, "n36": sc_n36,
    "n09": sc_n09, "n10": sc_n10, "n11": sc_n11, "n12": sc_n12, "n13": sc_n13,
    "n37": sc_n37, "n14": sc_n14, "n15": sc_n15, "n19": sc_n19, "n16": sc_n16,
    "n17": sc_n17, "n18": sc_n18, "n38": sc_n38, "n20": sc_n20, "n21": sc_n21,
    "n22": sc_n22, "n23": sc_n23, "n24": sc_n24, "n25": sc_n25, "n39": sc_n39,
    "n26": sc_n26, "n27": sc_n27, "n40": sc_n40, "n28": sc_n28, "n29": sc_n29,
    "n30": sc_n30, "n31": sc_n31, "n41": sc_n41, "n32": sc_n32, "n33": sc_n33,
    "n42": sc_n42, "n34": sc_n34,
}


def _scene_at(t: float):
    for s in SCENES:
        if s["startSec"] <= t < s["endSec"]:
            return s
    return SCENES[-1] if t >= SCENES[-1]["endSec"] else SCENES[0]


def _render_scene(s, t: float) -> Image.Image:
    u = clamp((t - s["startSec"]) / max(0.001, s["durSec"]))
    fn = SCENE_FUNCS[s["id"]]
    return fn(t, u, s["durSec"]).convert("RGB")


def render_frame(t: float) -> Image.Image:
    t = clamp(t, 0.0, max(0.0, DURATION - 1.0 / FPS))
    s = _scene_at(t)
    img = _render_scene(s, t)
    # cross-dissolve 0,25 dtk di awal adegan (kecuali adegan pertama)
    idx = SCENES.index(s)
    if idx > 0 and t - s["startSec"] < XFADE_SEC:
        prev = SCENES[idx - 1]
        prev_img = _render_scene(prev, prev["endSec"] - 1.0 / FPS)
        a = (t - s["startSec"]) / XFADE_SEC
        img = Image.blend(prev_img, img, clamp(a))
    return img


def _worker(frame_idx: int) -> bytes:
    return render_frame(frame_idx / FPS).tobytes()


def render_video(out_path: str, start_sec: float = 0.0, end_sec: Optional[float] = None,
                 workers: Optional[int] = None) -> None:
    if end_sec is None:
        end_sec = DURATION
    f0 = int(round(start_sec * FPS))
    f1 = min(TOTAL_FRAMES, int(round(end_sec * FPS)))
    if workers is None:
        workers = min(4, max(1, os.cpu_count() or 1))
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-vcodec", "rawvideo",
           "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        if workers <= 1:
            for i in range(f0, f1):
                proc.stdin.write(_worker(i))
        else:
            batch = workers * 6
            with mp.Pool(processes=workers) as pool:
                for st in range(f0, f1, batch):
                    en = min(f1, st + batch)
                    for raw in pool.map(_worker, range(st, en)):
                        proc.stdin.write(raw)
                    if (st - f0) % (FPS * 30) < batch:
                        print(f"frame {st}/{f1} ({(st - f0) / max(1, f1 - f0) * 100:.0f}%)",
                              flush=True)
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


def render_sheet(out_path: str) -> None:
    cols, rows = 7, 6
    cw, chh = 366, 206
    sheet = Image.new("RGB", (cols * cw, rows * chh), (16, 16, 20))
    d = ImageDraw.Draw(sheet)
    font = get_font(22)
    for i, s in enumerate(SCENES[:cols * rows]):
        mid = s["startSec"] + s["durSec"] * 0.55
        img = _render_scene(s, mid).resize((cw, chh), Image.Resampling.BILINEAR)
        x, y = (i % cols) * cw, (i // cols) * chh
        sheet.paste(img, (x, y))
        d.rectangle((x, y, x + 86, y + 32), fill=(0, 0, 0))
        if font:
            d.text((x + 8, y + 4), s["id"], font=font, fill=(255, 220, 90))
    sheet.save(out_path, quality=86)


def render_thumbnail() -> Image.Image:
    s = SCENES[1]
    return _render_scene(s, s["startSec"] + s["durSec"] * 0.55)


def main(argv: Optional[Sequence[str]] = None) -> int:
    p = argparse.ArgumentParser(description="Wild & Curious longform renderer 42 adegan.")
    p.add_argument("--out", metavar="VIDEO_MP4")
    p.add_argument("--start", type=float, default=0.0)
    p.add_argument("--end", type=float, default=None)
    p.add_argument("--workers", type=int, default=None)
    p.add_argument("--still", nargs=2, metavar=("SECONDS", "OUT_PNG"))
    p.add_argument("--sheet", metavar="OUT_JPG")
    p.add_argument("--thumb", metavar="OUT_PNG")
    args = p.parse_args(argv)
    if not (args.out or args.still or args.sheet or args.thumb):
        p.print_help()
        return 1
    if args.still:
        render_frame(float(args.still[0])).save(args.still[1])
        print("still", args.still)
    if args.sheet:
        render_sheet(args.sheet)
        print("sheet", args.sheet)
    if args.thumb:
        render_thumbnail().save(args.thumb)
        print("thumb", args.thumb)
    if args.out:
        render_video(args.out, args.start, args.end, args.workers)
        print("video", args.out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
