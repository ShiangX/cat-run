#!/usr/bin/env python3
"""Cut every sprite in art/ out of art/source/mockup.png, and recolour the hero into each cat.

    python3 -m venv /tmp/fhvenv && /tmp/fhvenv/bin/pip install pillow numpy scipy
    /tmp/fhvenv/bin/python tools/build-art.py

Everything in the picture is drawn with a closed dark outline. So the cut is a flood
fill: start outside, stop at the outline, keep whatever the flood could not reach.
"""
import pathlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
SRC = Image.open(ART / 'source' / 'mockup.png').convert('RGB')
UP = 2          # sprites are saved at twice the picture's size, for retina screens
DARK = 95       # brighter than this is not outline

LUMA = np.array([0.299, 0.587, 0.114])


def grab(box):
    im = SRC.crop(box)
    return np.asarray(im.resize((im.width * UP, im.height * UP), Image.LANCZOS)).astype(float)


def polygon(shape, box, points):
    """A mask from a polygon given in the original picture's pixels."""
    im = Image.new('1', (shape[1], shape[0]))
    ImageDraw.Draw(im).polygon([((x - box[0]) * UP, (y - box[1]) * UP) for x, y in points], fill=1)
    return np.asarray(im)


def largest(mask):
    lab, n = ndimage.label(mask)
    if n < 2:
        return mask
    return lab == 1 + np.argmax(ndimage.sum(mask, lab, range(1, n + 1)))


def outside(rgb, keep=None):
    """Everything a flood from the border can reach without crossing an outline."""
    open_ = rgb @ LUMA > DARK
    seed = np.zeros(open_.shape, bool)
    seed[[0, -1], :] = seed[:, [0, -1]] = True
    if keep is not None:
        seed |= ~keep
        open_ |= ~keep
    return ndimage.binary_propagation(seed & open_, mask=open_)


def finish(rgb, mask):
    """RGBA with a soft edge, and no background colour left bleeding into the rim."""
    core = ndimage.binary_erosion(mask, iterations=3)
    near = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    clean = rgb[near[0], near[1]]
    alpha = np.clip(ndimage.gaussian_filter(mask.astype(float), 1.0) * 1.6 - 0.45, 0, 1)
    return np.dstack([np.where(core[..., None], rgb, clean), alpha * 255])


def save(rgba, name, trim=True):
    im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA')
    if trim:
        im = im.crop(im.getchannel('A').getbbox())
    path = ART / f'{name}.png'
    if 'disco' not in name:     # a rainbow turns to stripes in 256 colours
        im = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(path, optimize=True)
    print(f'{name:22} {im.width}x{im.height}  {path.stat().st_size // 1024} KB')


def sticker(name, box, keep=None, tidy=0):
    """`tidy` rubs out loose bits of a neighbour's outline up to that many pixels thick."""
    rgb = grab(box)
    mask = ~outside(rgb, polygon(rgb.shape, box, keep) if keep else None)
    if tidy:
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        mask &= ~ndimage.binary_opening((b > g - 25) & (b > r + 40) & (g > 120), iterations=2)
        y, x = np.ogrid[-tidy:tidy + 1, -tidy:tidy + 1]
        mask = ndimage.binary_opening(largest(mask), structure=x * x + y * y <= tidy * tidy)
    save(finish(rgb, largest(mask)), name)


def by_colour(name, box, test):
    """For the duck, whose bottom edge is foam and not outline."""
    rgb = grab(box)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mask = ndimage.binary_opening(test(r, g, b) | (rgb @ LUMA < DARK), iterations=2)
    save(finish(rgb, ndimage.binary_fill_holes(largest(mask))), name)


def mirrored(name, box, middle):
    """For the towels, whose left half is hidden behind a plant: use the right half twice."""
    rgb = grab(box)
    half = finish(rgb, largest(~outside(rgb)))[:, (middle - box[0]) * UP:]
    save(np.concatenate([half[:, ::-1], half], axis=1), name)


# ---------------------------------------------------------------- the hero, and every recolour

def ramp(luma, stops):
    at = [s[0] for s in stops]
    return np.dstack([np.interp(luma, at, [s[1][c] for s in stops]) for c in range(3)])


def rgb_of(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# fur: stripe, base, shine.  scarf: shadow, base, shine.  paws: what the white bits become.
CATS = {
    'biscuit':      None,
    'mochi':        dict(fur='6f7787 a3abb9 c9d0da', scarf='1f6fc4 3f97ee 84c0ff'),
    'midnight':     dict(fur='27252f 45424f 67637a', scarf='d99a00 ffc62e ffe07a'),
    'marshmallow':  dict(fur='e3d5cf fff6ee ffffff', scarf='e0578f ff86b4 ffb6d2'),
    'bubbles':      dict(fur='3f8fd6 74bdf5 a9dafc', scarf='e07f00 ffa726 ffcc80'),
    'toast':        dict(fur='b98045 e2b278 f3cfa0', scarf='2e9d57 4cc777 8fe3aa'),
    'soggy':        dict(fur='5f3f2c 8d6243 ad8160', scarf='1d8f8a 35c0b9 82e2dc'),
    'toots':        dict(fur='9a78d6 c3a5f3 dfcbff', scarf='d99a00 ffc62e ffe07a'),
    'meatball':     dict(fur='d9a86a fbdcae fff0d6', scarf='c62f2f ee4b45 ff8f86'),
    'fluffington':  dict(fur='3f4a63 63708f 8d9aba', scarf='7c2352 b0387a dc72a8'),
    'sprinkles':    dict(fur='f06aa7 ff9fcb ffcbe3', scarf='6a4bd0 9374f5 c0aaff'),
    'disco':        'rainbow',
}


def recolour(rgb, recipe):
    if recipe is None:
        return rgb
    luma = rgb @ LUMA
    hsv = np.asarray(Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).convert('HSV')).astype(float)
    hue, sat = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
    fur = ((hue > 14) & (hue < 60)) * np.clip((sat - 0.18) / 0.4, 0, 1)
    scarf = ((hue <= 14) | (hue > 340)) * np.clip((sat - 0.35) / 0.25, 0, 1) * (luma > 38)
    if recipe == 'rainbow':
        h, w = luma.shape
        y, x = np.mgrid[:h, :w]
        spin = ((x * 0.9 + y * 0.6) / (w * 1.05) * 255) % 255
        flat = np.dstack([spin, np.full((h, w), 135), np.full((h, w), 255)]).astype(np.uint8)
        bow = np.asarray(Image.fromarray(flat, 'HSV').convert('RGB')).astype(float)
        shade = np.interp(luma, [28, 135, 176, 215], [0.12, 0.8, 1.0, 1.08])[..., None]
        furred = (bow * shade).clip(0, 255)
        cloth = rgb @ LUMA
        scarfed = ramp(cloth, [(28, (43, 18, 40)), (70, rgb_of('3b3550')), (110, rgb_of('5a5275')), (160, rgb_of('8d86ad'))])
    else:
        dark = (43, 18, 40)
        a, b, c = (rgb_of(h) for h in recipe['fur'].split())
        furred = ramp(luma, [(28, dark), (128, a), (140, a), (172, b), (180, b), (212, c), (245, (255, 255, 255))])
        a, b, c = (rgb_of(h) for h in recipe['scarf'].split())
        scarfed = ramp(luma, [(28, dark), (60, a), (100, b), (112, b), (165, c)])
    out = rgb * (1 - fur[..., None]) + furred * fur[..., None]
    return out * (1 - scarf[..., None]) + scarfed * scarf[..., None]


def hero():
    box = (372, 1212, 600, 1488)
    rgb = grab(box)
    whole = largest(~outside(rgb))
    # the head comes off as its own piece so it can bob, tilt and wear hats
    inside = rgb @ LUMA > DARK
    seed = np.zeros(inside.shape, bool)
    seed[(1300 - box[1]) * UP, (490 - box[0]) * UP] = True
    skull = ndimage.binary_fill_holes(ndimage.binary_propagation(seed, mask=inside))
    head = whole & (ndimage.distance_transform_edt(~skull) <= 7.6 * UP)
    # a dark patch under the chin, so a bobbing head never shows a gap at the neck
    y, x = np.mgrid[:rgb.shape[0], :rgb.shape[1]] / UP + np.array([box[1], box[0]])[:, None, None]
    neck = head & (y > 1344) & (((x > 452) & (x < 534)) | (~skull & (x > 420) & (x < 545)))
    body = largest((whole & ~head) | neck)
    ys, xs = np.nonzero(whole)
    crop = np.s_[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]
    for cat, recipe in CATS.items():
        paint = recolour(rgb, recipe)
        rim = ndimage.gaussian_filter((head & ~skull).astype(float), 0.8)[..., None]
        ink = np.array([43., 18., 40.])
        # both halves keep the full frame, so the game can lay one straight over the other
        save(finish(paint * (1 - rim) + ink * rim, head)[crop], f'cats/{cat}-head', trim=False)
        save(finish(np.where(neck[..., None], ink, paint), body)[crop], f'cats/{cat}-body', trim=False)


# ---------------------------------------------------------------- everything else

def glasses(rgb, hue):
    """Turn the pink star glasses another colour. Leaves the mouth, ears and paws alone."""
    hsv = np.asarray(Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).convert('HSV')).astype(float)
    h, s = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
    pick = (h > 318) & (h < 348) & (s > 0.38) & (hsv[..., 2] > 135)
    hsv[..., 0] = np.where(pick, hue * 255 / 360, hsv[..., 0])
    return np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')).astype(float)


def drivers():
    """The black cat on its own, so it can drive something other than a toilet."""
    box = (170, 275, 345, 425)
    cat = [(214, 417), (212, 411), (197, 399), (180, 393), (177, 378), (184, 362), (196, 359),
           (187, 325), (190, 311), (203, 306), (222, 312), (238, 308), (250, 283), (262, 279),
           (275, 290), (282, 303), (298, 310), (301, 332), (303, 341), (322, 334), (339, 343),
           (337, 361), (318, 376), (290, 398), (292, 416), (270, 419), (240, 419)]
    rgb = grab(box)
    area = polygon(rgb.shape, box, cat)
    # white whiskers and the shine beside the arm touch the white lid, so claim them by hand
    shine = polygon(rgb.shape, box, [(206, 361), (214, 350), (250, 350), (262, 400), (243, 398), (225, 385)])
    mask = largest((~outside(rgb, area) & area) | shine)
    for name, hue in dict(lime=95, cyan=190, gold=45).items():
        save(finish(glasses(rgb, hue), mask), f'driver-{name}')


sticker('toilet', (85, 272, 345, 528), keep=[
    (85, 272), (292, 272), (300, 305), (345, 325), (345, 528), (85, 528)])
drivers()
hero()
by_colour('duck', (62, 552, 176, 650), lambda r, g, b: (r > 200) & (b < 120))
sticker('fish', (462, 247, 568, 318))
sticker('mat', (387, 322, 638, 432))
sticker('heart', (10, 10, 91, 80))
sticker('basket', (383, 30, 636, 236))
sticker('soap', (722, 106, 800, 244))
sticker('cup', (803, 164, 886, 292))
sticker('rail', (760, 10, 983, 165), keep=[
    (760, 10), (983, 10), (983, 66), (925, 70), (918, 165), (795, 165), (795, 75), (760, 70)])
sticker('plant', (0, 80, 195, 308), keep=[
    (2, 80), (172, 80), (172, 150), (192, 185), (192, 215), (180, 247), (150, 250), (150, 308), (2, 308)], tidy=8)
mirrored('towels', (165, 108, 316, 247), 250)


def icon():
    """The home screen icon: the toilet cat on bathroom tile."""
    im = Image.new('RGB', (512, 512), '#74dfdb')
    pen = ImageDraw.Draw(im)
    for at in (120, 376):
        pen.line([(at, 0), (at, 512)], fill='#b4f3ef', width=12)
        pen.line([(0, at), (512, at)], fill='#b4f3ef', width=12)
    cat = Image.open(ART / 'toilet.png').convert('RGBA')
    cat = cat.resize((452, round(452 * cat.height / cat.width)), Image.LANCZOS)
    im.paste(cat, (30, (512 - cat.height) // 2), cat)
    im.save(ART / 'icon.png', optimize=True)


icon()
