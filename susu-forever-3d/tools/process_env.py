#!/usr/bin/env python3
"""수수 포에버 3D — 배경/환경 텍스처 후처리
env_*.png  : 마젠타 배경 제거 → 투명 PNG(빌보드/교차 카드용)
tex_*.png  : 이음새 없는 바닥 텍스처 → 밉맵용 JPG
"""
import os, sys
from PIL import Image, ImageFilter
import numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, 'raw')
OUT = os.path.join(BASE, 'sprites')


def chroma_key(img, lo=88.0, span=62.0):
    arr = np.array(img.convert('RGBA')).astype(np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    d = np.sqrt((r - 255.0) ** 2 + g ** 2 + (b - 255.0) ** 2)
    a = np.clip((d - lo) / span, 0.0, 1.0)
    aa = np.maximum(a, 0.02)[..., None]
    rgb = (arr[..., :3] - (1.0 - a[..., None]) * np.array([255.0, 0.0, 255.0])) / aa
    arr[..., :3] = np.clip(rgb, 0, 255)
    arr[..., 3] = a * 255.0
    alpha_img = Image.fromarray((a * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(3))
    a2 = np.array(alpha_img).astype(np.float32) / 255.0
    aa2 = np.maximum(a2, 0.02)[..., None]
    rgb2 = (arr[..., :3] - (1.0 - a2[..., None]) * np.array([255.0, 0.0, 255.0])) / aa2
    arr[..., :3] = np.clip(rgb2, 0, 255)
    arr[..., 3] = a2 * 255.0
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA')


def content_bbox(img, thresh=24):
    a = np.array(img)[..., 3]
    ys, xs = np.where(a > thresh)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def trim(img):
    bb = content_bbox(img)
    return img.crop(bb) if bb else None


def drop_specks(img, min_px=120):
    try:
        from scipy import ndimage
    except Exception:
        return img
    a = np.array(img)[..., 3]
    lab, n = ndimage.label(a > 24)
    if n <= 1:
        return img
    sizes = ndimage.sum(a > 24, lab, range(1, n + 1))
    keep = np.zeros_like(a, dtype=bool)
    for i, s in enumerate(sizes, start=1):
        if s >= min_px:
            keep |= (lab == i)
    out = np.array(img)
    out[..., 3] = np.where(keep, out[..., 3], 0)
    return Image.fromarray(out, 'RGBA')


def env(name, max_h=720, max_w=1400):
    src = os.path.join(RAW, name + '.png')
    img = Image.open(src).convert('RGBA')
    keyed = drop_specks(trim(chroma_key(img)))
    if keyed is None:
        print('EMPTY', name); return
    s = min(max_h / keyed.height, max_w / keyed.width, 1.0)
    if s < 1.0:
        keyed = keyed.resize((max(1, int(keyed.width * s)), max(1, int(keyed.height * s))), Image.LANCZOS)
    keyed = keyed.quantize(colors=256, method=Image.FASTOCTREE)
    keyed.save(os.path.join(OUT, name + '.png'), optimize=True)
    print('env', name, keyed.size)


def tex(name, size=768, quality=88):
    src = os.path.join(RAW, name + '.png')
    img = Image.open(src).convert('RGB')
    # 정사각 크롭 후 리사이즈 (타일링 시 종횡비 일치)
    w, h = img.size
    side = min(w, h)
    img = img.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
    img = img.resize((size, size), Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.jpg'), quality=quality, optimize=True)
    print('tex', name, img.size)


def sheet():
    """검증용 한 장 미리보기"""
    names = ['env_pine', 'env_maple', 'env_broadleaf', 'env_fern', 'env_grass']
    ims = [Image.open(os.path.join(OUT, n + '.png')) for n in names]
    H = 520
    scaled = [im.resize((max(1, int(im.width * H / im.height)), H), Image.LANCZOS) for im in ims]
    W = sum(i.width for i in scaled) + 10 * (len(scaled) + 1)
    out = Image.new('RGBA', (W, H + 20), (40, 48, 36, 255))
    x = 10
    for i in scaled:
        out.alpha_composite(i, (x, 10)); x += i.width + 10
    out.convert('RGB').save(os.path.join(OUT, 'preview_env.jpg'), quality=88)
    print('preview', out.size)


if __name__ == '__main__':
    for n in ('env_pine', 'env_maple', 'env_broadleaf', 'env_fern', 'env_grass'):
        env(n)
    env('env_mountains', max_h=330, max_w=1400)
    for n in ('tex_grass', 'tex_dirt', 'tex_rock'):
        tex(n)
    sheet()
