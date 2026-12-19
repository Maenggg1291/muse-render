#!/usr/bin/env python3
"""
Wild & Curious — Full Longform Wildlife Renderer (42 Scenes, 1280x720, 24fps)
"One Tiny Mongoose Outsmarts a King Cobra"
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
INK = (22, 14, 14, 255)
CREAM = (255, 246, 224, 255)
AMBER = (245, 185, 33, 255)
RED = (225, 75, 50, 255)
TEAL = (14, 124, 134, 255)
DARKPILL = (20, 28, 38, 235)

_SPRITE_CACHE: Dict[tuple, Image.Image] = {}


def _q(v: float, step: float) -> float:
    return round(round(v / step) * step, 4)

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


def label_pill(canvas, text, x=105, y=52, u=1.0, bg=AMBER, fg=INK, size=30, anchor_left=True):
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
        sx = int((w2 - WIDTH) / 2 + (math.sin(t * 13) * shake * 4 if shake else 0))
        sy = int((h2 - HEIGHT) / 2 + (math.cos(t * 11) * shake * 3 if shake else 0))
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



# --- Sprite mongoose + king cobra (Muse, 19 Des 2026; Neon/Hydrogen kuota habis) ---
def draw_mongoose(c, cx, ground, t, s=1.0, facing=1, pose="stand", jaw=0.0, alpha=255):
    """Indian grey mongoose: bulu grizzled abu-cokelat, ekor lebat ujung gelap,
    telinga kecil membulat, moncong runcing, kaki pendek. facing 1=kanan,-1=kiri."""
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = facing
    bob = math.sin(t * 7) * 3 * s if pose in ("dance", "run") else math.sin(t * 2.4) * 2 * s
    crouch = 14 * s if pose == "crouch" else 0
    by = ground - 82 * s + bob + crouch  # pusat badan
    # ekor lebat melengkung ke belakang-atas
    tail_pts = []
    for i in range(13):
        fr = i / 12
        x = cx - f * (95 + 120 * fr) * s
        y = by + 6 * s - math.sin(fr * 2.2) * 58 * s + math.sin(t * 3 + fr * 4) * 4 * s
        tail_pts.append((x, y))
    for i, (x, y) in enumerate(tail_pts):
        r = (17 - abs(i - 6) * 0.9) * s
        col = (52, 44, 38, alpha) if i > 9 else (112, 98, 82, alpha)
        d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    # kaki pendek
    leg_phase = math.sin(t * 11) * 16 * s if pose in ("dance", "run") else 0
    for i, dx in enumerate((-62, -34, 44, 70)):
        sw = leg_phase if i % 2 == 0 else -leg_phase
        x = cx + f * dx * s
        d.line((x, by + 26 * s, x + f * sw * 0.6, ground - 4 * s),
               fill=(88, 76, 62, alpha), width=max(3, int(17 * s)))
        d.ellipse((x + f * sw * 0.6 - 13 * s, ground - 10 * s,
                   x + f * sw * 0.6 + 15 * s, ground + 2 * s),
                  fill=(70, 60, 48, alpha), outline=INK, width=2)
    # badan
    d.ellipse((cx - 108 * s, by - 42 * s, cx + 108 * s, by + 42 * s),
              fill=(128, 114, 94, alpha), outline=INK, width=max(2, int(4 * s)))
    d.ellipse((cx - 96 * s, by - 40 * s, cx + 70 * s, by + 6 * s),
              fill=(152, 138, 112, alpha))
    # grizzle: bintik terang/gelap deterministik
    rng = random.Random(4242)
    for _ in range(130):
        x = cx + rng.uniform(-100, 100) * s
        y = by + rng.uniform(-36, 34) * s
        if ((x - cx) / (108 * s)) ** 2 + ((y - by) / (42 * s)) ** 2 < 0.92:
            col = (196, 184, 156, alpha) if rng.random() < 0.55 else (74, 64, 50, alpha)
            d.line((x, y, x + f * 9 * s, y + 3 * s), fill=col, width=max(1, int(2.4 * s)))
    # kepala runcing
    hx = cx + f * 118 * s; hy = by - 22 * s + (10 * s if pose == "crouch" else 0)
    d.ellipse((hx - 44 * s, hy - 34 * s, hx + 44 * s, hy + 34 * s),
              fill=(136, 122, 100, alpha), outline=INK, width=max(2, int(4 * s)))
    # moncong
    d.polygon([(hx + f * 26 * s, hy - 16 * s), (hx + f * 78 * s, hy + 2 * s),
               (hx + f * 26 * s, hy + 20 * s)], fill=(146, 130, 106, alpha), outline=INK)
    d.ellipse((hx + f * 70 * s - 8 * s, hy - 6 * s, hx + f * 70 * s + 8 * s, hy + 8 * s),
              fill=(40, 30, 26, alpha))
    if jaw > 0.15:  # rahang terbuka + gigi
        d.polygon([(hx + f * 30 * s, hy + 14 * s), (hx + f * 74 * s, hy + 6 * s),
                   (hx + f * 62 * s, hy + (22 + 26 * jaw) * s), (hx + f * 28 * s, hy + 30 * s)],
                  fill=(108, 24, 34, alpha), outline=INK)
        for i in range(4):
            tx = hx + f * (40 + i * 9) * s
            d.polygon([(tx - 4 * s, hy + 12 * s), (tx + 4 * s, hy + 12 * s),
                       (tx, hy + 24 * s)], fill=(252, 248, 240, alpha))
    # telinga kecil membulat
    d.ellipse((hx - f * 26 * s - 15 * s, hy - 42 * s, hx - f * 26 * s + 15 * s, hy - 14 * s),
              fill=(104, 92, 74, alpha), outline=INK, width=3)
    d.ellipse((hx - f * 26 * s - 7 * s, hy - 34 * s, hx - f * 26 * s + 7 * s, hy - 20 * s),
              fill=(176, 140, 124, alpha))
    # mata
    ex = hx + f * 18 * s
    d.ellipse((ex - 9 * s, hy - 18 * s, ex + 9 * s, hy + 0 * s), fill=(24, 18, 12, alpha))
    d.ellipse((ex - 3 * s, hy - 15 * s, ex + 3 * s, hy - 9 * s), fill=(255, 224, 150, alpha))
    c.alpha_composite(ov)


def draw_king_cobra(c, cx, ground, t, s=1.0, mode="rear", facing=-1, alpha=255):
    """King cobra: hood lebar, sisik olive, tenggorokan pucat. mode rear/strike/low/still."""
    ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = facing
    sway = math.sin(t * 2.0) * 12 * s if mode == "rear" else math.sin(t * 1.2) * 5 * s
    # gulungan badan di tanah
    for i, (w, yy) in enumerate([(330, 0), (268, -34), (200, -62)]):
        d.ellipse((cx - w * s / 2, ground + yy * s - 46 * s, cx + w * s / 2,
                   ground + yy * s + 10 * s), fill=(92, 98, 56, alpha), outline=INK, width=4)
        for k in range(7):
            bx = cx + (k - 3) * w * 0.13 * s
            d.arc((bx - 22 * s, ground + yy * s - 42 * s, bx + 22 * s, ground + yy * s + 4 * s),
                  195, 345, fill=(56, 62, 34, alpha), width=4)
    # ekor menjulur
    d.line([(cx - f * 150 * s, ground - 14 * s), (cx - f * 250 * s, ground - 6 * s),
            (cx - f * 330 * s, ground - 16 * s)], fill=(92, 98, 56, alpha),
           width=max(4, int(20 * s)), joint="curve")
    if mode == "still":  # rebah, hood kuncup
        hx, hy = cx + f * 120 * s, ground - 66 * s
        d.polygon([(cx - 60 * s, ground - 70 * s), (hx - f * 70 * s, hy - 34 * s),
                   (hx + f * 30 * s, hy - 6 * s), (cx + 40 * s, ground - 30 * s)],
                  fill=(104, 110, 64, alpha), outline=INK, width=4)
        d.ellipse((hx - 46 * s, hy - 26 * s, hx + 46 * s, hy + 24 * s),
                  fill=(92, 98, 56, alpha), outline=INK, width=4)
        d.line((hx + f * 6 * s, hy - 6 * s, hx + f * 26 * s, hy - 6 * s), fill=INK, width=4)
        c.alpha_composite(ov); return
    if mode == "low":
        hx, hy = cx + f * 60 * s + sway, ground - 190 * s
    elif mode == "strike":
        hx, hy = cx + f * 215 * s, ground - 205 * s
    else:
        hx, hy = cx + sway, ground - 330 * s
    # leher/hood
    neck = [(cx - 44 * s, ground - 56 * s), (hx - 108 * s, hy + 118 * s),
            (hx - 96 * s, hy + 30 * s), (hx - 52 * s, hy - 6 * s),
            (hx + 52 * s, hy - 6 * s), (hx + 96 * s, hy + 30 * s),
            (hx + 108 * s, hy + 118 * s), (cx + 44 * s, ground - 56 * s)]
    d.polygon(neck, fill=(108, 114, 66, alpha), outline=INK, width=4)
    # sisik hood
    rng = random.Random(777)
    for _ in range(46):
        x = hx + rng.uniform(-72, 72) * s; y = hy + rng.uniform(6, 104) * s
        d.arc((x - 15 * s, y - 11 * s, x + 15 * s, y + 11 * s), 15, 165,
              fill=(70, 76, 42, alpha), width=3)
    # tenggorokan pucat bergaris
    d.ellipse((hx - 42 * s, hy + 12 * s, hx + 42 * s, hy + 118 * s),
              fill=(206, 198, 152, alpha), outline=INK, width=3)
    for fr in (0.28, 0.5, 0.72, 0.9):
        yy = hy + 118 * s * fr
        d.arc((hx - 38 * s, yy - 15 * s, hx + 38 * s, yy + 15 * s), 15, 165,
              fill=(128, 120, 84, alpha), width=4)
    # kepala
    d.ellipse((hx - 48 * s, hy - 44 * s, hx + 48 * s, hy + 22 * s),
              fill=(96, 102, 60, alpha), outline=INK, width=4)
    d.ellipse((hx - 34 * s, hy - 44 * s, hx + 34 * s, hy - 8 * s),
              fill=(122, 128, 80, alpha))
    for dx in (-20, 20):
        d.ellipse((hx + dx * s - 9 * s, hy - 26 * s, hx + dx * s + 9 * s, hy - 8 * s),
                  fill=(16, 14, 10, alpha))
        d.ellipse((hx + dx * s - 3 * s, hy - 23 * s, hx + dx * s + 3 * s, hy - 17 * s),
                  fill=(255, 220, 120, alpha))
    if mode == "strike":  # mulut terbuka + taring
        d.polygon([(hx - 34 * s, hy + 8 * s), (hx + 34 * s, hy + 8 * s),
                   (hx + f * 10 * s, hy + 74 * s)], fill=(108, 24, 34, alpha), outline=INK)
        for dx in (-22, 22):
            d.polygon([(hx + dx * s - 6 * s, hy + 10 * s), (hx + dx * s + 6 * s, hy + 10 * s),
                       (hx + dx * s, hy + 40 * s)], fill=(252, 248, 240, alpha), outline=INK)
    else:
        flick = 1 if (t * 1.3) % 1.0 < 0.4 else 0
        if flick:
            d.line((hx, hy + 18 * s, hx, hy + 48 * s), fill=(205, 50, 60, alpha), width=max(2, int(5 * s)))
            d.line((hx, hy + 48 * s, hx - 13 * s, hy + 64 * s), fill=(205, 50, 60, alpha), width=max(2, int(4 * s)))
            d.line((hx, hy + 48 * s, hx + 13 * s, hy + 64 * s), fill=(205, 50, 60, alpha), width=max(2, int(4 * s)))
    c.alpha_composite(ov)


def whip(u, direction=1):
    """Whip-pan: geser cepat di awal adegan lalu menetap (pola kamera run ini)."""
    return direction * lerp(95, 0, ease_out_cubic(clamp(u / 0.22)))


def scene(t, u, label="", mood="golden", mg=None, cb=None, zoom=None, shake=0.0,
          sun=(640, 360), dust_burst=0, extra=None, whip_dir=1, horizon=470.0):
    c, pan = base(t, u, mood=mood, sun=sun, pan=whip(u, whip_dir), horizon=horizon)
    if cb:
        draw_king_cobra(c, cb.get("x", 880), cb.get("g", 600), t, s=cb.get("s", 1.05),
                        mode=cb.get("mode", "rear"), facing=cb.get("f", -1),
                        alpha=cb.get("a", 255))
    if mg:
        draw_mongoose(c, mg.get("x", 380), mg.get("g", 600), t, s=mg.get("s", 1.0),
                      facing=mg.get("f", 1), pose=mg.get("pose", "stand"),
                      jaw=mg.get("jaw", 0.0), alpha=mg.get("a", 255))
    if extra:
        extra(c)
    if dust_burst:
        dirt_burst(c, 640, 596, t, n=dust_burst, seed=11)
        draw_dust_puff_cloud(c, 640, 566, t, seed=3, scale=1.0, intensity=0.8)
    if zoom is None:  # crane vertikal: zoom naik perlahan mengikuti hood
        zoom = lerp(1.0, 1.07, smootherstep(0, 1, u))
    return finish(c, t, u, mood=mood, label=label, pan=pan, zoom=zoom, shake=shake)


def dance_x(t, cx=400, amp=95):
    return cx + math.sin(t * 2.6) * amp


# --- 42 adegan: mongoose vs king cobra ---
def sc_n01(t, u, d):
    return scene(t, u, mg={"x": 380, "s": 1.05, "pose": "crouch"},
                 cb={"x": 880, "s": 1.18}, zoom=lerp(1.0, 1.14, smootherstep(0, 1, u)))
def sc_n02(t, u, d):
    return scene(t, u, label="HE DANCES", mg={"x": dance_x(t), "pose": "dance"},
                 cb={"x": 880, "s": 1.12}, whip_dir=-1)
def sc_n03(t, u, d):
    return scene(t, u, label="THE MONGOOSE", mood="dawn",
                 mg={"x": lerp(300, 560, smootherstep(0, 1, u)), "pose": "run", "s": 1.1},
                 sun=(640, 330))
def sc_n04(t, u, d):
    return scene(t, u, label="ABOUT ONE KILO", mg={"x": 560, "s": 1.25, "pose": "stand"},
                 extra=lambda c: center_text(c, "1 kg", 560, 250, size=64, fg=CREAM,
                                             bg=(24, 30, 42, 220)))
def sc_n05(t, u, d):
    return scene(t, u, label="A JACKET OF FUR", mg={"x": 600, "s": 1.55, "pose": "crouch"},
                 whip_dir=-1)
def sc_n06(t, u, d):
    def ex(c):
        for i, k in enumerate(["scorpion", "egg", "jaw"]):
            icon(c, k, 330 + i * 310, 215 + math.sin(t * 2 + i) * 10, s=1.15, t=t)
    return scene(t, u, label="SNAKES ON THE MENU", mg={"x": 640, "s": 1.05}, extra=ex)
def sc_n07(t, u, d):
    return scene(t, u, label="THE KING COBRA", cb={"x": 700, "s": 1.25, "mode": "low"},
                 mood="dusk", whip_dir=-1)
def sc_n08(t, u, d):
    return scene(t, u, label="THE SNAKE THAT EATS SNAKES",
                 cb={"x": 640, "s": 1.3, "mode": "low"}, mood="dusk")
def sc_n09(t, u, d):
    return scene(t, u, label="HE REARS UP", cb={"x": 640, "s": 1.32},
                 zoom=lerp(1.12, 1.0, smootherstep(0, 1, u)), horizon=500.0)
def sc_n10(t, u, d):
    return scene(t, u, label="HE TURNS TOWARD IT",
                 mg={"x": lerp(330, 470, smootherstep(0, 1, u)), "pose": "crouch"},
                 cb={"x": 960, "s": 1.0, "mode": "low", "a": 215})
def sc_n11(t, u, d):
    return scene(t, u, label="5 METERS vs 1 KILO", mg={"x": 360, "pose": "crouch"},
                 cb={"x": 880, "s": 1.22}, whip_dir=-1)
def sc_n12(t, u, d):
    return scene(t, u, label="MISSED!", mg={"x": 430, "pose": "dance", "s": 1.05},
                 cb={"x": 880, "s": 1.15, "mode": "strike"}, dust_burst=26, shake=0.7)
def sc_n13(t, u, d):
    return scene(t, u, label="EXHAUST THE KING", mg={"x": dance_x(t, 420, 110), "pose": "dance"},
                 cb={"x": 890, "s": 1.12})
def sc_n14(t, u, d):
    return scene(t, u, label="IN. OUT. LEFT. RIGHT.",
                 mg={"x": dance_x(t, 450, 130), "pose": "dance", "s": 1.05},
                 cb={"x": 900, "s": 1.15, "mode": "strike" if (t % 2.4) < 0.7 else "rear"},
                 whip_dir=-1)
def sc_n15(t, u, d):
    return scene(t, u, label="WHY FIGHT A KING?", mg={"x": 480, "s": 1.2, "pose": "crouch"},
                 cb={"x": 980, "s": 1.05, "a": 200})
def sc_n16(t, u, d):
    def ex(c):
        card(c, 390, 120, 500, 250, "THE LOCK", title_size=42)
        icon(c, "brain", 640, 285, s=1.5, t=t)
    return scene(t, u, label="NEUROTOXIC VENOM", mg={"x": 640, "s": 0.95}, extra=ex)
def sc_n17(t, u, d):
    def ex(c):
        card(c, 340, 110, 600, 260, "A DIFFERENT KEYHOLE", title_size=40)
        center_text(c, "PARTIAL RESISTANCE", 640, 265, size=44, fg=AMBER)
        center_text(c, "NOT IMMUNITY", 640, 322, size=36, fg=CREAM)
    return scene(t, u, mg={"x": 640, "s": 1.0, "pose": "crouch"}, extra=ex, whip_dir=-1)
def sc_n18(t, u, d):  # CTA biner 42,8%
    def ex(c):
        card(c, 90, 150, 470, 300, "TEAM MONGOOSE", title_size=40)
        card(c, 720, 150, 470, 300, "TEAM COBRA", accent=RED, title_size=40)
        center_text(c, "VS", 640, 300, size=64, fg=AMBER)
        ribbon(c, "SUBSCRIBE", cy=545)
    c, pan = base(t, u, mood="dramatic", sun=(640, 330), pan=whip(u, 1))
    ex(c)
    draw_mongoose(c, 325, 505, t, s=0.9, pose="dance")
    draw_king_cobra(c, 955, 510, t, s=0.62)
    return finish(c, t, u, mood="dramatic", pan=pan,
                  zoom=lerp(1.0, 1.08, smootherstep(0, 1, u)))
def sc_n19(t, u, d):
    return scene(t, u, label="FOUR STRIKES. FOUR MISSES.",
                 mg={"x": dance_x(t, 420, 100), "pose": "dance"},
                 cb={"x": 890, "s": 1.08, "mode": "low"})
def sc_n20(t, u, d):
    return scene(t, u, label="SPEND HIS STRENGTH",
                 mg={"x": lerp(360, 620, smootherstep(0, 1, u)), "pose": "run"},
                 cb={"x": 920, "s": 1.1}, whip_dir=-1)
def sc_n21(t, u, d):
    return scene(t, u, label="THE FANGS CONNECT!", mg={"x": 500, "pose": "crouch", "s": 1.05},
                 cb={"x": 900, "s": 1.18, "mode": "strike"}, dust_burst=30, shake=1.0)
def sc_n22(t, u, d):
    return scene(t, u, label="STILL ALIVE", mg={"x": 470, "s": 1.15, "pose": "crouch", "jaw": 0.7},
                 cb={"x": 900, "s": 1.1})
def sc_n23(t, u, d):
    return scene(t, u, label="TARGET: THE HEAD", mg={"x": 430, "pose": "crouch"},
                 cb={"x": 890, "s": 1.15, "mode": "low"},
                 extra=lambda c: impact_ring(c, 890 - 60, 600 - 190, t))
def sc_n24(t, u, d):
    return scene(t, u, label="HE CLAMPS ON!", mg={"x": 640, "g": 430, "s": 1.05, "jaw": 1.0, "pose": "crouch"},
                 cb={"x": 900, "s": 1.18, "mode": "strike"}, dust_burst=24, shake=0.8, whip_dir=-1)
def sc_n25(t, u, d):
    return scene(t, u, mg={"x": 660 + math.sin(t * 6) * 14, "g": 440, "s": 1.05, "jaw": 1.0, "pose": "crouch"},
                 cb={"x": 900, "s": 1.18, "mode": "strike"}, dust_burst=34, shake=1.0)
def sc_n26(t, u, d):
    return scene(t, u, label="NO DISTANCE. NO STRIKE.",
                 mg={"x": 660, "g": 450, "s": 1.0, "jaw": 0.9, "pose": "crouch"},
                 cb={"x": 900, "s": 1.12, "mode": "low"})
def sc_n27(t, u, d):
    return scene(t, u, label="THE KING TIRES", mg={"x": 640, "g": 480, "s": 1.0, "jaw": 0.8, "pose": "crouch"},
                 cb={"x": 880, "s": 1.1, "mode": "still"}, mood="dusk")
def sc_n28(t, u, d):
    return scene(t, u, label="NOT INVINCIBLE", mood="somber",
                 mg={"x": 480, "s": 1.1, "pose": "crouch"},
                 cb={"x": 940, "s": 1.2, "a": 190})
def sc_n29(t, u, d):
    def ex(c):
        draw_burrow(c, 980, 600, s=0.9)
    return scene(t, u, label="SPEED. FUR. CHEMISTRY. NERVE.",
                 mg={"x": 520, "s": 1.15}, extra=ex, whip_dir=-1)
def sc_n30(t, u, d):
    def ex(c):
        card(c, 365, 115, 550, 255, "THE ARMS RACE", title_size=42)
        icon(c, "brain", 640, 282, s=1.45, t=t)
    return scene(t, u, mg={"x": 640, "s": 0.95}, extra=ex)
def sc_n31(t, u, d):
    def ex(c):
        for i in range(5):
            icon(c, "egg", 880 + (i % 3) * 72, 560 - (i // 3) * 58, s=0.62, t=t)
    return scene(t, u, label="A GUARDIAN, TOO", cb={"x": 560, "s": 1.15, "mode": "low"},
                 extra=ex, mood="dawn")
def sc_n32(t, u, d):
    return scene(t, u, label="HE CHECKS THE FIRE", mg={"x": lerp(420, 560, smootherstep(0, 1, u)), "pose": "crouch"},
                 cb={"x": 900, "s": 1.1, "mode": "still"})
def sc_n33(t, u, d):
    return scene(t, u, label="THE FOREST RESETS", mood="dawn", sun=(640, 320),
                 mg={"x": lerp(380, 700, smootherstep(0, 1, u)), "pose": "run", "s": 1.05})
def sc_n34(t, u, d):
    def ex(c):
        card(c, 315, 105, 650, 300, "THE ODDS", title_size=44)
        center_text(c, "5 METERS vs 1 KILO", 640, 225, size=46, fg=CREAM)
        center_text(c, "VENOM vs CHEMISTRY", 640, 288, size=40, fg=AMBER)
        center_text(c, "POWER vs SPEED", 640, 348, size=40, fg=CREAM)
    return scene(t, u, mg={"x": 640, "s": 0.9, "pose": "crouch"}, extra=ex, whip_dir=-1)
def sc_n35(t, u, d):
    def ex(c):
        for i, (k, lab) in enumerate([("paw", "SPEED"), ("brain", "CHEMISTRY"), ("heart", "NERVE")]):
            card(c, 120 + i * 380, 130, 330, 250, lab, title_size=38)
            icon(c, k, 285 + i * 380, 292, s=1.25, t=t)
    return scene(t, u, mg={"x": 640, "s": 0.95}, extra=ex)
def sc_n36(t, u, d):
    return scene(t, u, label="THE LEGEND", mg={"x": 560, "s": 1.3, "pose": "stand"},
                 sun=(640, 340), mood="dawn")
def sc_n37(t, u, d):
    def ex(c):
        ribbon(c, "TEAM MONGOOSE OR TEAM COBRA?", cy=545, size=38)
    return scene(t, u, mg={"x": 380, "pose": "dance"}, cb={"x": 900, "s": 1.12}, extra=ex)
def sc_n38(t, u, d):
    return scene(t, u, label="THE REMATCH", mood="dusk",
                 mg={"x": dance_x(t, 400, 85), "pose": "dance"},
                 cb={"x": 890, "s": 1.05, "mode": "low"}, whip_dir=-1)
def sc_n39(t, u, d):
    return scene(t, u, label="THE CHALLENGER", mg={"x": 480, "s": 1.2, "pose": "crouch"},
                 cb={"x": 980, "s": 1.15, "a": 175})
def sc_n40(t, u, d):
    return scene(t, u, label="DODGE. LEARN. WAIT.", mg={"x": dance_x(t, 430, 105), "pose": "dance", "s": 1.08},
                 cb={"x": 900, "s": 1.18})
def sc_n41(t, u, d):
    return scene(t, u, mood="dawn", sun=(640, 310),
                 mg={"x": lerp(420, 760, smootherstep(0, 1, u)), "pose": "run", "s": 1.1},
                 zoom=lerp(1.1, 1.0, smootherstep(0, 1, u)))
def sc_n42(t, u, d):
    def ex(c):
        ribbon(c, "SUBSCRIBE", cy=545)
    return scene(t, u, mg={"x": 400, "pose": "dance", "s": 1.05},
                 cb={"x": 900, "s": 1.1}, extra=ex, mood="sunset_deep")

SCENE_FUNCS = {f"n{i:02d}": globals()[f"sc_n{i:02d}"] for i in range(1, 43)}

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
