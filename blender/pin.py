"""The glass over a photo avatar: `python pin.py SIZE SAMPLES`. Renders the avatar flower in black (only its shine shows)
and in white (only its shading shows), then joins them into one see-through picture, src/charms/pin.webp."""
import sys
from kit import *
from charms import person, PEOPLE
import numpy as np
from PIL import Image
def dome(name, color, res, sm):
    PEOPLE['x'] = (color, color); start(res, res, 2.36, sm); person('x')(empty((0, 0, -.05))); shoot(name)
    return np.asarray(Image.open(OUT + name + '.png').convert('RGBA')).astype(float) / 255
if __name__ == '__main__':
    res, sm = int(sys.argv[1]), int(sys.argv[2])
    black, white = dome('pin-black', '000000', res, sm), dome('pin-white', 'b8b8b8', res, sm)
    shine = np.clip((black[..., :3].max(2) - .2) / .62, 0, 1) ** 1.1 * .92
    body = white[..., :3].mean(2); mid = np.median(body[white[..., 3] > .99])
    shade = np.clip((mid - body) / mid * 1.5, 0, .5) * (1 - shine)
    a = 1 - (1 - shine) * (1 - shade)
    rgb_ = (shine[..., None] * np.array([1, 1, 1]) + ((1 - shine) * shade)[..., None] * np.array([.28, .09, .6])) / np.maximum(a, 1e-4)[..., None]
    out = np.dstack([np.clip(rgb_, 0, 1), a * white[..., 3]])
    Image.fromarray((out * 255).round().astype('uint8'), 'RGBA').save('../src/charms/pin.webp', quality=90, method=6)
