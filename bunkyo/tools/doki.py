# このファイルは、三番窓口「弥生コンパス」の土器の絵（apps/doki.png）を作る道具です。
# 写真や外の素材、絵を作るサービスは使っていません。つぼの形を数式で決め、光の当たり方と土の肌を計算して描いています（自作）。
# 使い方：python3 bunkyo/tools/doki.py 出力先.png
import sys, numpy as np
from PIL import Image, ImageFilter
N = 960; rng = np.random.default_rng(709)
y, x = np.mgrid[0:N, 0:N].astype(np.float64); u = (x - N / 2) / (N / 2); v = (y - N / 2) / (N / 2)   # -1〜1
def noise(scale, seed):  # なめらかな乱れ
    r = np.random.default_rng(seed).random((scale + 3, scale + 3))
    return np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), dtype=np.float64) / 255
def fbm(seed, scales=(4, 9, 19, 41, 83)): return sum(noise(s, seed + i) / (i + 1.4) for i, s in enumerate(scales)) / 2.2
# つぼの輪郭（高さ t=0 口 〜 1 底 での半径）
def radius(t):
    t = np.clip(t, 0, 1)
    lip = 0.30 + 0.05 * np.exp(-((t - 0.0) / 0.035) ** 2)
    neck = 0.22 + 0.08 * np.exp(-((t - 0.0) / 0.10) ** 2)
    body = 0.62 * np.sin(np.pi * np.clip((t - 0.16) / 0.875, 0, 1)) ** 0.62
    w = 1 / (1 + np.exp(-(t - 0.24) / 0.03))
    r = np.maximum(neck, lip) * (1 - w) + np.maximum(body, 0.17) * w
    return r
top, bot = -0.80, 0.84; t = (v - top) / (bot - top)
wob = 1 + 0.035 * (fbm(11, (3, 6)) - 0.5)          # 手づくりのゆがみ
r = radius(t) * wob; s = u / np.maximum(r, 1e-6); inside = (np.abs(s) < 1) & (t >= 0) & (t <= 1 + 0.035 * np.sqrt(np.clip(1 - s * s, 0, 1)))
dr = (radius(t + 0.004) - radius(t - 0.004)) / (0.008 * (bot - top))
nz = np.sqrt(np.clip(1 - s * s, 0, 1)); n = np.stack([s, -dr * 0.9 * np.ones_like(s), nz + 1e-3], -1)
bump = fbm(3, (60, 120, 240)); gy, gx = np.gradient(bump); n[..., 0] += gx * 9; n[..., 1] += gy * 9
n /= np.linalg.norm(n, axis=-1, keepdims=True)
def lit(L): L = np.array(L, float); L /= np.linalg.norm(L); return np.clip(n @ L, 0, 1)
key = lit([-0.55, -0.5, 0.67]); rim = lit([0.9, -0.15, 0.25]) ** 3; top_l = lit([0, -1, 0.15]) ** 2
# 土の肌：赤みのある素焼き、すす、まだら、櫛の線、ひび
base = np.array([0.66, 0.40, 0.25]); mott = fbm(21); soot = np.clip((fbm(33, (3, 7, 15)) - 0.52) * 4, 0, 1)
col = base[None, None] * (0.72 + 0.5 * mott)[..., None]
col = col * (1 - 0.7 * soot[..., None]) + np.array([0.10, 0.08, 0.08]) * 0.7 * soot[..., None]
comb = sum(np.exp(-((t - c) / 0.004) ** 2) for c in (0.335, 0.35, 0.365, 0.38, 0.47, 0.485, 0.50)) * (0.6 + 0.4 * noise(90, 5))
col *= (1 - 0.38 * np.clip(comb, 0, 1))[..., None]
ck = np.abs(fbm(55, (5, 11, 23, 47)) - 0.5); crack = np.clip(1 - ck / 0.012, 0, 1) * (noise(6, 8) > 0.45); col *= (1 - 0.8 * crack)[..., None]
col *= (0.93 + 0.14 * rng.random((N, N)))[..., None]
ao = np.clip(nz, 0, 1) ** 0.35 * (0.55 + 0.45 * np.clip(1 - (t - 0.55) * 1.1, 0, 1))
img = col * (0.05 + 1.15 * key[..., None] ** 1.3) * ao[..., None]
img += np.array([0.35, 0.62, 1.0]) * (0.75 * rim + 0.55 * top_l * np.clip(1 - t * 2.2, 0, 1))[..., None]      # あやしい青白い光
spec = lit([-0.4, -0.45, 0.8]) ** 40; img += 0.10 * spec[..., None]
a = inside.astype(float)
# 口：楕円の穴の奥から光
ey = (v - (top + 0.012)) / 0.055; ex = u / 0.335; e = ex * ex + ey * ey
rimring = np.exp(-((np.sqrt(e) - 1) / 0.10) ** 2)
hole = e < 0.72; glow = np.clip(1 - e / 0.72, 0, 1)
img = np.where(hole[..., None], np.array([0.25, 0.6, 1.0]) * (0.35 + 1.4 * glow[..., None]) + glow[..., None] ** 3, img)
img += np.array([0.5, 0.75, 1.0]) * 0.35 * (rimring * (e < 1.25))[..., None]; a = np.maximum(a, (e < 1.0).astype(float))
# 胴の割れ目からも、光がもれる
leak = np.clip(1 - ck / 0.006, 0, 1) * (noise(6, 8) > 0.6) * inside * (t > 0.28) * (t < 0.85)
leak = np.asarray(Image.fromarray((leak * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), float) / 255 * 2.2 + leak
img += np.array([0.45, 0.8, 1.0]) * 1.3 * leak[..., None]
rgb = np.clip(img, 0, 1) ** (1 / 1.9)
out = Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), 'RGBA')
# まわりの青い霧と、下の影
halo = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(38))
h = np.asarray(halo, float) / 255; bg = np.zeros((N, N, 4)); bg[..., :3] = [0.30, 0.62, 1.0]; bg[..., 3] = np.clip(h * 0.75, 0, 1) * (1 - a * 0)
canvas = Image.alpha_composite(Image.fromarray((bg * 255).astype(np.uint8), 'RGBA'), out)
canvas.resize((480, 480), Image.LANCZOS).save(sys.argv[1], optimize=True)
