#!/usr/bin/env python3
"""수수 포에버 3D — 스프라이트 시트 후처리
마젠타 배경 제거 → 프레임 분리 → 크기/베이스라인 정규화 → 4프레임 아틀라스 생성
"""
import os
from PIL import Image, ImageFilter, ImageDraw
import numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, 'sprites', 'raw')
OUT = os.path.join(BASE, 'sprites')

def chroma_key(img):
    arr = np.array(img.convert('RGBA')).astype(np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    # 순수 마젠타(#FF00FF)로부터의 거리
    d = np.sqrt((r - 255.0) ** 2 + g ** 2 + (b - 255.0) ** 2)
    a = np.clip((d - 88.0) / 62.0, 0.0, 1.0)
    # 마젠타 스필 제거 (부분 알파 픽셀 언프리멀티플라이)
    aa = np.maximum(a, 0.02)[..., None]
    rgb = (arr[..., :3] - (1.0 - a[..., None]) * np.array([255.0, 0.0, 255.0])) / aa
    arr[..., :3] = np.clip(rgb, 0, 255)
    arr[..., 3] = a * 255.0
    # 테두리 마젠타 헤일로 제거: 알파 1px 침식
    alpha_img = Image.fromarray((a * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(3))
    a2 = np.array(alpha_img).astype(np.float32) / 255.0
    aa2 = np.maximum(a2, 0.02)[..., None]
    rgb2 = (arr[..., :3] - (1.0 - a2[..., None]) * np.array([255.0, 0.0, 255.0])) / aa2
    arr[..., :3] = np.clip(rgb2, 0, 255)
    arr[..., 3] = a2 * 255.0
    out = Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA')
    return out

def content_bbox(img, thresh=24):
    a = np.array(img)[..., 3]
    ys, xs = np.where(a > thresh)
    if len(xs) == 0:
        return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def clean_speckles(img, min_px=40):
    """아주 작은 고립 조각(모델이 남긴 먼지) 제거 — 알파 성분 라벨링"""
    a = np.array(img)[..., 3]
    from scipy import ndimage  # 없으면 건너뜀
    lab, n = ndimage.label(a > 20)
    if n <= 1:
        return img
    sizes = ndimage.sum(a > 20, lab, range(1, n + 1))
    keep = np.zeros_like(a, dtype=bool)
    for i, s in enumerate(sizes, start=1):
        if s >= min_px:
            keep |= (lab == i)
    out = np.array(img)
    out[..., 3] = np.where(keep, out[..., 3], 0)
    return Image.fromarray(out, 'RGBA')

def trim(img):
    bb = content_bbox(img)
    if not bb:
        return None
    return img.crop(bb)

def quadrants(img):
    w, h = img.size
    return [
        img.crop((0, 0, w // 2, h // 2)),
        img.crop((w // 2, 0, w, h // 2)),
        img.crop((0, h // 2, w // 2, h)),
        img.crop((w // 2, h // 2, w, h)),
    ]

def normalize(frames, cell_w, cell_h, target_h, pad_bottom=8):
    """모든 프레임을 같은 키·같은 발 위치로 정규화"""
    out = []
    for f in frames:
        bb = content_bbox(f)
        if not bb:
            out.append(None)
            continue
        c = f.crop(bb)
        s = target_h / c.height
        if c.width * s > cell_w - 16:
            s = (cell_w - 16) / c.width
        nw, nh = max(1, int(round(c.width * s))), max(1, int(round(c.height * s)))
        c = c.resize((nw, nh), Image.LANCZOS)
        cell = Image.new('RGBA', (cell_w, cell_h), (0, 0, 0, 0))
        x = (cell_w - nw) // 2
        y = cell_h - pad_bottom - nh
        cell.alpha_composite(c, (x, y))
        out.append(cell)
    return out

def make_atlas(name, sheet_path, kind='char'):
    img = Image.open(sheet_path).convert('RGBA')
    keyed = chroma_key(img)
    frames = [trim(q) for q in quadrants(keyed)]
    # 프레임 크기 계산
    heights = [f.height for f in frames if f]
    target_h = int(np.median(heights) * 1.02) if heights else 400
    if kind == 'char':
        cell_h = 520
        target_h = 452
        cell_w = 384
    else:
        cell_h = 460
        target_h = 400
        cell_w = 440
    # 공격 프레임이 넓으면 셀 폭 확장
    maxw = 0
    for f in frames:
        if not f: continue
        s = min(target_h / f.height, (cell_w - 16) / f.width)
        maxw = max(maxw, int(f.width * s))
    cell_w = max(cell_w, maxw + 24)
    norm = normalize(frames, cell_w, cell_h, target_h)
    atlas = Image.new('RGBA', (cell_w * 4, cell_h), (0, 0, 0, 0))
    for i, f in enumerate(norm):
        if f:
            atlas.alpha_composite(f, (i * cell_w, 0))
    atlas.save(os.path.join(OUT, name + '.png'))
    # 검증용 다크 배경 미리보기
    prev = Image.new('RGBA', (atlas.width, atlas.height), (26, 24, 22, 255))
    prev.alpha_composite(atlas)
    prev.convert('RGB').save(os.path.join(OUT, 'preview_' + name + '.jpg'), quality=88)
    # 개별 프레임 + 얼굴 크롭
    for i, f in enumerate(norm):
        if f:
            f.save(os.path.join(OUT, f'{name}_{i}.png'))
    bb = content_bbox(norm[0]) if norm[0] else None
    if bb:
        x0, y0, x1, y1 = bb
        hh = y1 - y0
        top = int(hh * (0.40 if kind != 'char' else 0.235))
        side = int(max(x1 - x0, hh * 0.34) * (0.62 if kind == 'char' else 0.8))
        cx = (x0 + x1) // 2
        fy1 = y0 + top
        fy0 = max(0, y0 - int(hh * 0.02))
        box = (max(0, cx - side // 2), fy0, min(cell_w, cx + side // 2), min(cell_h, fy1))
        face = norm[0].crop(box).resize((160, 160), Image.LANCZOS)
        face.save(os.path.join(OUT, name + '_face.png'))
    print('atlas', name, atlas.size)

def make_front(name, sheet_path):
    img = Image.open(sheet_path).convert('RGBA')
    keyed = chroma_key(img)
    c = trim(keyed)
    if not c:
        print('EMPTY', name); return
    # 세로로 긴 원본 → 높이 900 기준
    target_h = 900
    s = target_h / c.height
    c = c.resize((int(c.width * s), target_h), Image.LANCZOS)
    canvas = Image.new('RGBA', (c.width + 40, target_h + 20), (0, 0, 0, 0))
    canvas.alpha_composite(c, (20, 10))
    canvas.save(os.path.join(OUT, name + '.png'))
    prev = Image.new('RGBA', canvas.size, (26, 24, 22, 255))
    prev.alpha_composite(canvas)
    prev.convert('RGB').save(os.path.join(OUT, 'preview_' + name + '.jpg'), quality=88)
    bb = content_bbox(canvas)
    x0, y0, x1, y1 = bb
    hh = y1 - y0
    side = int(hh * 0.30)
    cx = (x0 + x1) // 2
    face = canvas.crop((cx - side // 2, y0 + int(hh * 0.01), cx + side // 2, y0 + int(hh * 0.01) + side)).resize((160, 160), Image.LANCZOS)
    face.save(os.path.join(OUT, name + '_face.png'))
    print('front', name, canvas.size)

def make_shadow():
    S = 256
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(60, 0, -1):
        a = int(120 * (1 - i / 60) ** 1.6)
        w = int(S * i / 70)
        d.ellipse([(S - w) // 2, (S - w * 0.42) // 2, (S + w) // 2, (S + w * 0.42) // 2], fill=(0, 0, 0, a))
    img = img.filter(ImageFilter.GaussianBlur(6))
    img.save(os.path.join(OUT, 'shadow.png'))

def make_pillar():
    W, H = 128, 256
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = img.load()
    for y in range(H):
        ty = y / (H - 1)
        for x in range(W):
            dx = abs(x - W / 2) / (W / 2)
            a = max(0.0, (1 - dx ** 1.8)) * (0.55 * (1 - ty) ** 1.4)
            px[x, y] = (255, 240, 200, int(a * 255))
    img = img.filter(ImageFilter.GaussianBlur(3))
    img.save(os.path.join(OUT, 'pillar.png'))

def make_ring():
    S = 256
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for r, w, a in ((104, 8, 90), (88, 3, 70), (120, 2, 40)):
        d.ellipse([S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r], outline=(255, 225, 160, a), width=w)
    img = img.filter(ImageFilter.GaussianBlur(2))
    img.save(os.path.join(OUT, 'ring.png'))

if __name__ == '__main__':
    for cls in ('warrior', 'mage', 'hunter'):
        make_atlas(cls + '_back', os.path.join(RAW, cls + '_back.png'), 'char')
        make_front(cls + '_front', os.path.join(RAW, cls + '_front.png'))
    for mob in ('wolf', 'skeleton', 'wraith', 'elemental', 'boss'):
        make_atlas(mob, os.path.join(RAW, mob + '.png'), 'mob')
    make_shadow(); make_pillar(); make_ring()
    print('done')
