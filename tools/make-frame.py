#!/usr/bin/env python3
"""Make the bezel ("frame") layer of a CarDash frame theme from a design image.

usage: make-frame.py design.png holes.json out.webp [--width 1920]

holes.json (coordinates in the design image's own pixels):
  { "feather": 10,
    "holes": [ {"type":"circle","cx":480,"cy":720,"r":308},
               {"type":"rrect","x":770,"y":420,"w":1040,"h":520,"r":40} ] }

Everything inside a hole becomes transparent (soft edge), so the live gauges drawn underneath show through.
The outside (the bezel, light pipes, LED vents, logos) stays exactly as designed.
"""
import json, sys
import cv2, numpy as np
from PIL import Image

def main():
    src, cfg_path, out = sys.argv[1:4]
    width = 1920
    if '--width' in sys.argv: width = int(sys.argv[sys.argv.index('--width') + 1])
    cfg = json.load(open(cfg_path))
    im = np.array(Image.open(src).convert('RGB'))
    h, w = im.shape[:2]
    hole = np.zeros((h, w), np.uint8)
    for s in cfg['holes']:
        if s['type'] == 'circle':
            cv2.circle(hole, (int(s['cx']), int(s['cy'])), int(s['r']), 255, -1, cv2.LINE_AA)
        elif s['type'] == 'rrect':
            x, y, ww, hh, r = [int(s[k]) for k in ('x', 'y', 'w', 'h', 'r')]
            cv2.rectangle(hole, (x + r, y), (x + ww - r, y + hh), 255, -1)
            cv2.rectangle(hole, (x, y + r), (x + ww, y + hh - r), 255, -1)
            for cx, cy in ((x + r, y + r), (x + ww - r, y + r), (x + r, y + hh - r), (x + ww - r, y + hh - r)):
                cv2.circle(hole, (cx, cy), r, 255, -1, cv2.LINE_AA)
        elif s['type'] == 'poly':
            cv2.fillPoly(hole, [np.array(s['points'], np.int32)], 255, cv2.LINE_AA)
    f = int(cfg.get('feather', 10))
    if f > 0:
        k = f * 2 + 1
        hole = cv2.GaussianBlur(hole, (k, k), f / 2)
    alpha = 255 - hole
    rgba = np.dstack([im, alpha])
    img = Image.fromarray(rgba, 'RGBA')
    if width and width != w:
        img = img.resize((width, round(h * width / w)), Image.LANCZOS)
    img.save(out, 'WEBP', quality=90, method=6)
    print('wrote', out, img.size)

if __name__ == '__main__':
    main()
