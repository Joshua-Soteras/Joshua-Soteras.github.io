"""Generates the night-sky textures in public/assets/images/sky/ (all original, procedural art).

    pip install numpy pillow
    python scripts/make_sky.py

Clouds are fractal noise built with an FFT, so each texture tiles seamlessly left to right and can
drift forever (see .cloud-layer in app/globals.css). Change a seed for a different sky.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'images' / 'sky'


def fractal(h, w, beta, seed, sx=1.0, sy=1.0):
    """Periodic fractal noise (mean 0, std 1). Higher beta = softer; sx > sy stretches it sideways."""
    spectrum = np.fft.fft2(np.random.default_rng(seed).standard_normal((h, w)))
    fx = np.fft.fftfreq(w)[None, :] * w * sx
    fy = np.fft.fftfreq(h)[:, None] * w * sy
    f = np.hypot(fx, fy)
    f[0, 0] = 1
    spectrum *= f ** (-beta / 2) * (f / (f + 2.0))  # the second term keeps one blob from taking over
    spectrum[0, 0] = 0
    noise = np.fft.ifft2(spectrum).real
    return (noise - noise.mean()) / noise.std()


def sample(img, x, y):
    """Bilinear lookup that wraps around, so warped noise still tiles."""
    h, w = img.shape
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - x0, y - y0
    x0, y0 = x0 % w, y0 % h
    x1, y1 = (x0 + 1) % w, (y0 + 1) % h
    top = img[y0, x0] * (1 - tx) + img[y0, x1] * tx
    bottom = img[y1, x0] * (1 - tx) + img[y1, x1] * tx
    return top * (1 - ty) + bottom * ty


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, rgb, alpha, quality=82):
    rgba = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    path = OUT / f'{name}.webp'
    Image.fromarray(rgba, 'RGBA').save(path, 'WEBP', quality=quality, alpha_quality=80, method=6)
    print(f'{path.name}: {path.stat().st_size // 1024} KB')


def cloud(name, size, seed, envelope, lo, hi, dark, light, opacity, stretch=(1.0, 1.0), warp=20):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    u, v = xx / w, yy / h
    wx = fractal(h, w, 3.6, seed + 1)
    wy = fractal(h, w, 3.6, seed + 2)
    at = (xx + warp * wx, yy + warp * wy)
    body = sample(fractal(h, w, 3.7, seed, *stretch), *at)
    # rounded lumps with soft creases between them: the cotton in a cloud
    billow = np.abs(sample(fractal(h, w, 3.0, seed + 5, *stretch), *at)) - 0.8
    detail = sample(fractal(h, w, 2.6, seed + 3, *stretch), *at)
    density = smoothstep(lo, hi, body + 0.42 * billow + 0.20 * detail + envelope(u, v))

    # light from the upper left: edges that face it are a little brighter
    lit = np.clip(density - sample(density, xx - 22, np.maximum(yy - 34, 0)), 0, 1)  # no wrap at the top
    tone = sample(fractal(h, w, 2.9, seed + 4), *at)
    k = np.clip(0.34 + 0.75 * lit + 0.20 * tone + 0.05 * billow, 0, 1)[..., None]
    rgb = np.array(dark) * (1 - k) + np.array(light) * k
    soft = Image.fromarray((np.clip(density ** 1.15, 0, 1) * 255).astype(np.uint8))
    soft = np.asarray(soft.filter(ImageFilter.GaussianBlur(2.5)), dtype=float) / 255
    save(name, rgb, soft * opacity)


def clouds():
    # thin high haze over the whole sky
    cloud('cloud-veil', (1024, 576), 31, lambda u, v: -0.15 - 0.5 * smoothstep(0.6, 1.0, v) + 0 * u,
          -0.4, 2.7, (40, 56, 62), (76, 93, 99), 0.40, stretch=(1.5, 1.0), warp=14)

    # the big bank: heavy on the right, clear sky on the left, fading out below the middle
    def bank(u, v):
        across = 0.5 + 0.5 * np.cos(2 * np.pi * (u - 0.76))
        down = smoothstep(0.82, 0.28, v)
        return -1.75 + 2.3 * across * down + 0.55 * down

    cloud('cloud-bank', (2048, 1152), 7, bank, -0.55, 2.0, (38, 49, 53), (96, 108, 111), 0.82)

    # small flat puffs low in the sky
    def puffs(u, v):
        band = np.exp(-(((v - 0.86) / 0.085) ** 2))
        clumps = 0.5 + 0.5 * np.cos(4 * np.pi * (u - 0.2))
        return -2.5 + 2.4 * band + 0.55 * clumps * band

    cloud('cloud-puffs', (2048, 1152), 58, puffs, 0.0, 1.5, (40, 51, 55), (90, 103, 107), 0.86,
          stretch=(2.0, 1.0), warp=14)


def stars():
    size = 2048  # shown at 1024px, so the dots stay crisp on retina screens
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = np.random.default_rng(15)
    tints = [(223, 234, 255), (200, 232, 236), (255, 244, 228)]
    for _ in range(1100):
        x, y = rng.uniform(4, size - 4, 2)
        r = 0.7 + 1.5 * rng.random() ** 4
        alpha = int(40 + 170 * rng.random() ** 2.2)
        tint = tints[int(rng.choice(3, p=[0.7, 0.2, 0.1]))]
        draw.ellipse([x - r, y - r, x + r, y + r], fill=(*tint, alpha))
    path = OUT / 'stars.webp'
    img.save(path, 'WEBP', quality=80, alpha_quality=70, method=6)
    print(f'{path.name}: {path.stat().st_size // 1024} KB')


def moon():
    n = 640
    yy, xx = (np.mgrid[0:n, 0:n].astype(float) + 0.5) / (n / 2) - 1  # -1..1 across the disc
    r = np.hypot(xx, yy)
    wx, wy = fractal(n, n, 3.0, 101), fractal(n, n, 3.0, 102)
    fine, mottle = fractal(n, n, 1.7, 103), fractal(n, n, 2.8, 104)
    X, Y = xx + 0.055 * wx, yy + 0.055 * wy  # warped, so the seas have ragged shores

    seas = np.zeros((n, n))
    for cx, cy, rx, ry, k in [
        (-0.24, -0.46, 0.30, 0.26, 1.0), (-0.56, -0.12, 0.28, 0.44, 0.9), (0.17, -0.42, 0.19, 0.18, 1.0),
        (0.34, -0.17, 0.23, 0.20, 1.0), (0.70, -0.28, 0.11, 0.13, 1.0), (0.58, 0.07, 0.15, 0.20, 0.85),
        (0.37, 0.21, 0.11, 0.11, 0.7), (-0.21, 0.32, 0.22, 0.17, 0.75), (-0.49, 0.38, 0.13, 0.12, 0.8),
        (-0.06, -0.75, 0.42, 0.07, 0.6), (0.03, -0.17, 0.10, 0.09, 0.7), (-0.36, 0.14, 0.15, 0.12, 0.65),
    ]:
        d = np.hypot((X - cx) / rx, (Y - cy) / ry)
        seas = np.maximum(seas, k * smoothstep(1.22, 0.55, d))

    albedo = 0.93 + 0.028 * fine + 0.022 * mottle - seas * (0.25 + 0.05 * mottle)

    rng = np.random.default_rng(9)
    for _ in range(520):  # craters: many small, a few large
        a, q = rng.uniform(0, 2 * np.pi), np.sqrt(rng.uniform(0, 0.96))
        cx, cy = q * np.cos(a), q * np.sin(a)
        size = 0.007 + 0.055 * rng.random() ** 5
        d = np.hypot(xx - cx, yy - cy) / size
        albedo += 0.070 * np.exp(-(((d - 1) / 0.28) ** 2)) - 0.040 * smoothstep(0.95, 0.35, d)

    angle_noise = fractal(n, n, 2.0, 105)
    for cx, cy, size, reach, rays, k in [  # young, bright craters with rays
        (-0.12, 0.70, 0.045, 0.85, 17, 1.0), (-0.34, -0.11, 0.050, 0.30, 13, 0.8),
        (-0.60, -0.06, 0.030, 0.20, 11, 0.7), (-0.66, -0.37, 0.032, 0.10, 9, 1.1),
    ]:
        dx, dy = xx - cx, yy - cy
        d, th = np.hypot(dx, dy), np.arctan2(dy, dx)
        spokes = np.clip(np.sin(th * rays + 2.0 * np.sin(th * 3) + 0.6 * angle_noise), 0, 1) ** 3
        albedo += k * (0.20 * np.exp(-((d / size) ** 2)) + 0.085 * spokes * np.exp(-d / (reach * 0.55)))

    albedo *= 0.80 + 0.20 * np.sqrt(np.clip(1 - r ** 2, 0, 1))  # darker toward the rim
    greyness = np.clip(seas, 0, 1)[..., None]
    tint = np.array((232, 238, 220)) * (1 - greyness) + np.array((214, 226, 220)) * greyness
    save('moon', tint * np.clip(albedo, 0, 1.06)[..., None], np.clip((1 - r) * (n / 2), 0, 1), quality=88)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    clouds()
    stars()
    moon()
