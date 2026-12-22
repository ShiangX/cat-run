#!/usr/bin/env python3
"""Cut every sprite in art/ out of art/source/mockup.png.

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


def save(rgba, name):
    im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    path = ART / f'{name}.png'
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
    for name, hue in dict(lime=95, cyan=190, gold=45, orange=24, red=2, blue=216, violet=276).items():
        save(finish(glasses(rgb, hue), mask), f'driver-{name}')


sticker('toilet', (85, 272, 345, 528), keep=[
    (85, 272), (292, 272), (300, 305), (345, 325), (345, 528), (85, 528)])
drivers()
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
