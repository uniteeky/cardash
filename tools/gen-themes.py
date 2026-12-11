#!/usr/bin/env python3
"""Generate the CarDash frame themes (original artwork, drawn with cairo) and pack them as .cardashtheme files.

usage: gen-themes.py [out_dir]     (default: ../themes)
Needs: pip install cairocffi pillow numpy opencv-python-headless
The car picture comes from tools/car-hq.webp (cut from the owner's own design render).
"""
import json, math, os, subprocess, sys, zipfile, shutil, tempfile
import cairocffi as cairo, numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'themes')
W, H = 2560, 1440
rnd = np.random.RandomState(7)


def hexc(h, a=1.0):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(ch * 2 for ch in h)
    if len(h) == 8: a = int(h[6:8], 16) / 255; h = h[:6]
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def rr(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2); c.close_path()


def vgrad(c, y0, y1, stops):
    g = cairo.LinearGradient(0, y0, 0, y1)
    for o, col in stops: g.add_color_stop_rgba(o, *hexc(col))
    return g


def glow(c, path_fn, color, w, passes=7, a=0.55):
    for i in range(passes, 0, -1):
        path_fn(); c.set_source_rgba(*hexc(color, a * (1 - i / (passes + 1)) ** 2 * 0.9)); c.set_line_width(w + i * 7); c.set_line_cap(cairo.LINE_CAP_ROUND); c.stroke()
    path_fn(); c.set_source_rgba(*hexc(color, 1)); c.set_line_width(w); c.stroke()


def carbon(c, x, y, w, h, base='#0c0d10', hi='#17191f', tile=14):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, tile * 2, tile * 2); k = cairo.Context(s)
    k.set_source_rgba(*hexc(base)); k.paint()
    for (px, py, v) in ((0, 0, 1), (tile, tile, 1), (tile, 0, 0), (0, tile, 0)):
        g = cairo.LinearGradient(px, py, px + tile, py + tile) if v else cairo.LinearGradient(px + tile, py, px, py + tile)
        g.add_color_stop_rgba(0, *hexc(hi, .9)); g.add_color_stop_rgba(1, *hexc(base, .9))
        k.rectangle(px + 1, py + 1, tile - 2, tile - 2); k.set_source(g); k.fill()
    p = cairo.SurfacePattern(s); p.set_extend(cairo.EXTEND_REPEAT)
    c.save(); c.rectangle(x, y, w, h); c.set_source(p); c.fill(); c.restore()


def chrome_ring(c, cx, cy, r0, r1):
    N = 360
    for i in range(N):
        a0 = i / N * 2 * math.pi; a1 = (i + 1.6) / N * 2 * math.pi
        t = (math.sin(a0 * 2 + .6) * .5 + .5) * .55 + (math.sin(a0 * 5) * .5 + .5) * .15 + (1 if abs(math.cos(a0 - 2.3)) > .93 else 0) * .3
        v = int(70 + 170 * min(1, t))
        c.new_path(); c.arc(cx, cy, r1, a0, a1); c.arc_negative(cx, cy, r0, a1, a0); c.close_path()
        c.set_source_rgba(v / 255, v / 255, (v + 6) / 255, 1); c.fill()
    for rad, al in ((r1, .8), (r0, .7)):
        c.arc(cx, cy, rad, 0, 2 * math.pi); c.set_source_rgba(0, 0, 0, al); c.set_line_width(3); c.stroke()


def finish(surf, path, grain=3.0):
    buf = surf.get_data(); a = np.frombuffer(buf, np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]].astype(np.float32)
    a += rnd.normal(0, grain, (H, W, 1)); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(path)


def tile_plate(c, x, y, w, h, r, line, fill=None):
    rr(c, x, y, w, h, r); c.set_source_rgba(*hexc(fill or '#000000', .35 if not fill else 1)); c.fill_preserve(); c.set_source_rgba(*hexc(line, .5)); c.set_line_width(3); c.stroke()


# ---------------------------------------------------------------- theme definitions
def dial(key, cx, cy, r, **kw):
    d = dict(key=key, cx=cx, cy=cy, r=r, vy=cy + 25, vsize=round(r * .5), uy=cy + round(r * .39), usize=44)
    if key == 'speed': d.update(max=240, step=20, start=225, end=495, red=160, pad=3, unit='km/h')
    else: d.update(vsize=round(r * .4), max=8000, step=1000, div=1000, start=235, end=485, unit='RPM', sub='x1000', suby=cy + round(r * .77))
    d.update(kw); return d


STD_TILES = lambda acc, y=1000: [
    dict(key='coolant', x=524, y=y, w=366, h=170, r=24, icon='temp', accent=acc[0]),
    dict(key='fuel', x=910, y=y, w=360, h=170, r=24, icon='fuel', accent=acc[1]),
    dict(key='voltage', x=1290, y=y, w=354, h=170, r=24, icon='batt', accent=acc[0]),
    dict(key='trip', x=1670, y=y, w=364, h=170, r=24, icon='road', accent=acc[2])]


def std_nav(fill, line, acc):
    return {'main': dict(x=566, y=266, w=1220, h=76, r=26, fill=fill, line=line, accent=acc), 'side': dict(x=1800, y=268, w=492, h=72, r=26, fill=fill, line=line, accent=acc)}


STD_CLOCK = lambda fill: dict(x=1276, y=202, size=92, cover=dict(x=1016, y=128, w=520, h=128, r=34, fill=fill))
HOLES_STD = [dict(type='circle', cx=480, cy=660, r=301), dict(type='circle', cx=2086, cy=660, r=301), dict(type='rrect', x=770, y=400, w=1040, h=540, r=50)]


def bezel_A(c, acc='#2aa8ff', acc2='#1f7fe0', top='#37c4ff', hot='#ff3b5c', grid='#1d3a6b', stops=('#050a16', '#091226', '#04070f'), hexgrid=False):  # NEON: glass dark + glowing rings
    c.set_source(vgrad(c, 0, H, [(0, stops[0]), (.5, stops[1]), (1, stops[2])])); c.paint()
    c.set_line_width(1.5)
    if hexgrid:
        R = 70
        for row in range(-1, int(H / (R * 1.5)) + 2):
            for col in range(-1, int(W / (R * 1.732)) + 2):
                x = col * R * 1.732 + (R * .866 if row % 2 else 0); y = row * R * 1.5
                c.new_path()
                for k in range(6):
                    ang = math.radians(60 * k + 30); px, py = x + R * .96 * math.cos(ang), y + R * .96 * math.sin(ang)
                    c.line_to(px, py) if k else c.move_to(px, py)
                c.close_path(); c.set_source_rgba(*hexc(grid, .35)); c.stroke()
    else:
        for x in range(0, W, 64):
            c.move_to(x, 0); c.line_to(x, H); c.set_source_rgba(*hexc(grid, .12)); c.stroke()
        for y in range(0, H, 64):
            c.move_to(0, y); c.line_to(W, y); c.stroke()
    for cx in (480, 2086):
        c.arc(cx, 660, 372, 0, 6.3); c.set_source(vgrad(c, 290, 1030, [(0, '#0f1a30'), (1, '#050810')])); c.fill()
        glow(c, lambda cx=cx: c.arc(cx, 660, 328, 0, 6.3) or None, acc, 5)
        c.arc(cx, 660, 314, 0, 6.3); c.set_source_rgba(*hexc('#000', .8)); c.set_line_width(24); c.stroke()
    for (x, y, w, h) in ((740, 370, 1100, 600),):
        glow(c, lambda: rr(c, x, y, w, h, 64), acc2, 3, 5, .4)
    glow(c, lambda: (c.move_to(700, 1262), c.curve_to(1000, 1336, 1560, 1336, 1860, 1262)), acc, 5)
    tile_plate(c, 500, 980, 1560, 214, 36, acc2, '#060c18')
    cluster_extras(c, dict(acc=acc, hot=hot))
    return HOLES_STD


bezel_E = lambda c: bezel_A(c, acc='#19e6ff', acc2='#0aa5c2', hot='#ff9a3a', grid='#19e6ff', stops=('#02080d', '#041722', '#02070b'), hexgrid=True)
bezel_F = lambda c: bezel_A(c, acc='#b44cff', acc2='#7a2fd0', hot='#ff3fa4', grid='#5a2a9a', stops=('#0a0614', '#140a26', '#06030d'))


def bezel_B(c):  # CHROME ANALOG: carbon + brushed chrome rings
    carbon(c, 0, 0, W, H)
    c.set_source(vgrad(c, 0, H, [(0, '#000000'), (.3, '#00000000'), (.7, '#00000000'), (1, '#000000')])); c.paint()
    rr(c, 760, 390, 1060, 560, 60); c.set_source_rgba(*hexc('#000', .55)); c.fill()
    for cx in (480, 2086):
        c.arc(cx, 660, 352, 0, 6.3); c.set_source_rgba(0, 0, 0, .65); c.fill()
        chrome_ring(c, cx, 660, 301, 342)
        c.arc(cx, 660, 301, 0, 6.3); c.set_source_rgba(0, 0, 0, .9); c.set_line_width(10); c.stroke()
    rr(c, 750, 380, 1080, 580, 64); c.set_source_rgba(*hexc('#9aa3ad', .8)); c.set_line_width(7); c.stroke()
    rr(c, 758, 388, 1064, 564, 58); c.set_source_rgba(0, 0, 0, .9); c.set_line_width(6); c.stroke()
    for (x, y) in ((70, 70), (2490, 70), (70, 1370), (2490, 1370)):  # screws
        c.arc(x, y, 18, 0, 6.3); c.set_source(vgrad(c, y - 18, y + 18, [(0, '#c9ced4'), (1, '#4a5058')])); c.fill()
        c.move_to(x - 11, y - 3); c.line_to(x + 11, y + 3); c.set_source_rgba(0, 0, 0, .8); c.set_line_width(4); c.stroke()
    c.move_to(660, 1300); c.line_to(1900, 1300); c.set_source_rgba(*hexc('#e23a2f', .9)); c.set_line_width(6); c.stroke()
    tile_plate(c, 500, 980, 1560, 214, 36, '#9aa3ad', '#0a0b0e')
    cluster_extras(c, dict(acc='#c9d0d9', hot='#ff3a2d'), arcs=())
    return HOLES_STD


def bezel_C(c):  # ECO MINIMAL: calm deep blue, soft glass
    c.set_source(vgrad(c, 0, H, [(0, '#0a1424'), (1, '#060c18')])); c.paint()
    g = cairo.RadialGradient(1280, 760, 100, 1280, 760, 1400); g.add_color_stop_rgba(0, *hexc('#16365e', .55)); g.add_color_stop_rgba(1, *hexc('#16365e', 0)); c.set_source(g); c.paint()
    for cx in (480, 2086):
        rr(c, cx - 380, 280, 760, 730, 110); c.set_source_rgba(*hexc('#0e1b32', .9)); c.fill_preserve(); c.set_source_rgba(*hexc('#244a7e', .8)); c.set_line_width(4); c.stroke()
        c.arc(cx, 660, 326, 0, 6.3); c.set_source_rgba(*hexc('#07101e')); c.set_line_width(30); c.stroke()
    glow(c, lambda: (c.move_to(980, 1270), c.curve_to(1160, 1320, 1400, 1320, 1580, 1270)), '#4be0c0', 4, 5, .5)
    rr(c, 800, 380, 960, 580, 80); c.set_source_rgba(*hexc('#244a7e', .45)); c.set_line_width(3); c.stroke()
    tile_plate(c, 500, 980, 1560, 214, 40, '#244a7e', '#08111f')
    cluster_extras(c, dict(acc='#4be0c0', hot='#ff8a7a'))
    return HOLES_STD


def bezel_D(c):  # SPORT RED: single hero ring, side panels
    c.set_source(vgrad(c, 0, H, [(0, '#0d0709'), (1, '#050204')])); c.paint()
    g = cairo.RadialGradient(1280, 640, 60, 1280, 640, 900); g.add_color_stop_rgba(0, *hexc('#40101a', .75)); g.add_color_stop_rgba(1, *hexc('#40101a', 0)); c.set_source(g); c.paint()
    for x in (100, 1920):
        rr(c, x, 290, 540, 840, 48); c.set_source_rgba(*hexc('#12090c', .95)); c.fill_preserve(); c.set_source_rgba(*hexc('#4a1620', .9)); c.set_line_width(4); c.stroke()
    c.arc(1280, 640, 452, 0, 6.3); c.set_source(vgrad(c, 190, 1090, [(0, '#1a0c10'), (1, '#050204')])); c.fill()
    glow(c, lambda: c.arc(1280, 640, 442, 0, 6.3) or None, '#ff2a4a', 6, 8, .5)
    c.arc(1280, 640, 430, 0, 6.3); c.set_source_rgba(0, 0, 0, .85); c.set_line_width(16); c.stroke()
    rr(c, 880, 1035, 800, 378, 70); c.set_source_rgba(*hexc('#0a0507', .9)); c.fill_preserve(); c.set_source_rgba(*hexc('#4a1620', .8)); c.set_line_width(3); c.stroke()
    c.arc(2180, 360, 190, 0, 6.3); c.set_source_rgba(0, 0, 0, .7); c.fill()
    glow(c, lambda: c.arc(2180, 360, 182, 0, 6.3) or None, '#ff2a4a', 4, 6, .45)
    cluster_extras(c, dict(acc='#ff2a4a', hot='#ff2a4a'), vy=1190, plate_text=False, arcs=((1280, 640, 470),))
    return [dict(type='circle', cx=1280, cy=640, r=421), dict(type='circle', cx=2180, cy=360, r=171), dict(type='rrect', x=900, y=1055, w=760, h=338, r=56)]



# ---------------------------------------------------------------- shared cluster components (frame, crown, light lines, LED vents, plate, logos, arcs)
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'


def vent_bars(c, x, y, mirror, pal, n=5):
    for i in range(n):
        last = i == n - 1
        col = pal['hot'] if last else pal['acc']
        w = 300 - i * 14 - (0 if not last else 40)
        by = y + i * 42; sk = 56
        c.new_path()
        if not mirror:
            c.move_to(x + 40 * i * 0.4, by); c.line_to(x + w + sk, by); c.line_to(x + w, by + 24); c.line_to(x + 40 * i * 0.4 - sk * .0, by + 24)
        else:
            X = 2560 - x
            c.move_to(X - 40 * i * 0.4, by); c.line_to(X - w - sk, by); c.line_to(X - w, by + 24); c.line_to(X - 40 * i * 0.4, by + 24)
        c.close_path(); c.set_source_rgba(*hexc(col, .30)); c.set_line_width(14); c.stroke_preserve()
        g = cairo.LinearGradient(x, by, x + w, by); g.add_color_stop_rgba(0, *hexc(col, .95)); g.add_color_stop_rgba(1, *hexc(col, .55)); c.set_source(g); c.fill()


def cluster_extras(c, pal, vy=1085, with_vents=True, plate_text=True, arcs=((480, 660, 330), (2086, 660, 330))):
    acc, hot, metal = pal['acc'], pal['hot'], pal.get('metal', '#2a2f37')
    # black metal frame wrapping everything
    g = cairo.LinearGradient(0, 0, 0, H); g.add_color_stop_rgba(0, *hexc('#3a404a')); g.add_color_stop_rgba(.5, *hexc('#14171c')); g.add_color_stop_rgba(1, *hexc('#2a2f37'))
    rr(c, 26, 56, W - 52, H - 112, 210); c.set_source(g); c.set_line_width(46); c.stroke()
    rr(c, 50, 80, W - 100, H - 160, 190); c.set_source_rgba(0, 0, 0, .75); c.set_line_width(5); c.stroke()
    rr(c, 8, 38, W - 16, H - 76, 225); c.set_source_rgba(*hexc('#9aa3ae', .35)); c.set_line_width(3); c.stroke()
    # crown (top housing) with accent edge
    c.new_path(); c.move_to(760, 40); c.curve_to(860, 40, 880, 120, 960, 120); c.line_to(1600, 120); c.curve_to(1680, 120, 1700, 40, 1800, 40); c.line_to(1800, 0); c.line_to(760, 0); c.close_path()
    c.set_source_rgba(*hexc('#0b0d11')); c.fill()
    glow(c, lambda: (c.move_to(870, 78), c.curve_to(900, 118, 940, 134, 1010, 134), c.line_to(1550, 134), c.curve_to(1620, 134, 1660, 118, 1690, 78)), acc, 4, 5, .5)
    rr(c, 990, 110, 580, 160, 54); c.set_source_rgba(*hexc('#07090c')); c.fill_preserve(); c.set_source_rgba(*hexc('#3b424d', .9)); c.set_line_width(4); c.stroke()
    # light lines in the top corners + around the bottom plate
    glow(c, lambda: (c.move_to(110, 214), c.line_to(580, 156)), hot, 7, 6, .55)
    glow(c, lambda: (c.move_to(W - 110, 214), c.line_to(W - 580, 156)), hot, 7, 6, .55)
    # bottom plate
    c.new_path(); c.move_to(760, H - 8); c.line_to(900, H - 96); c.line_to(1660, H - 96); c.line_to(1800, H - 8); c.close_path()
    c.set_source(vgrad(c, H - 96, H, [(0, '#23282f'), (1, '#0b0d11')])); c.fill()
    glow(c, lambda: (c.move_to(880, H - 92), c.line_to(1000, H - 92)), hot, 5, 5, .6)
    glow(c, lambda: (c.move_to(1560, H - 92), c.line_to(1680, H - 92)), hot, 5, 5, .6)
    c.select_font_face('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    try:
        ft = cairo.ToyFontFace('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    except Exception:
        ft = None
    c.set_font_size(44); txt = 'C A R D A S H'; ext = c.text_extents(txt)
    if plate_text: c.move_to(1280 - ext[2] / 2, H - 38); c.set_source_rgba(*hexc('#c9d0d9', .95)); c.show_text(txt)
    # logos (original): left emblem, right word mark
    for k in range(2):
        c.new_path(); c.move_to(130, 128 + k * 26); c.line_to(190, 84 + k * 26); c.line_to(250, 128 + k * 26)
        c.set_source_rgba(*hexc(hot, .95 - k * .35)); c.set_line_width(12 - k * 4); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
    c.set_font_size(38); c.move_to(W - 420, 108); c.set_source_rgba(*hexc('#d5dbe3', .9)); c.show_text('CARDASH')
    c.set_font_size(26); c.move_to(W - 372, 146); c.set_source_rgba(*hexc(hot, 1)); c.show_text('//  S P O R T')
    # LED vents
    if with_vents:
        vent_bars(c, 100, vy, False, pal); vent_bars(c, 100, vy, True, pal)
    # accent brackets (arcs) over each dial
    for (cx, cy, r) in arcs:
        glow(c, lambda cx=cx, cy=cy, r=r: c.arc(cx, cy, r, math.radians(205), math.radians(335)) or None, acc, 8, 7, .6)


HOLES_G = [dict(type='circle', cx=560, cy=700, r=351), dict(type='circle', cx=2000, cy=700, r=351), dict(type='circle', cx=700, cy=520, r=121), dict(type='rrect', x=930, y=330, w=700, h=900, r=60)]


def backdrop_G(c):
    c.set_source(vgrad(c, 0, H, [(0, '#050607'), (1, '#0b0c0e')])); c.paint()
    # road in perspective
    c.new_path(); c.move_to(1280 - 70, 340); c.line_to(1280 + 70, 340); c.line_to(1280 + 620, 1260); c.line_to(1280 - 620, 1260); c.close_path()
    c.set_source(vgrad(c, 340, 1260, [(0, '#16181c'), (1, '#2a2d33')])); c.fill()
    for sgn in (-1, 1):
        c.move_to(1280 + sgn * 70, 340); c.line_to(1280 + sgn * 620, 1260); c.set_source_rgba(*hexc('#c9d0d9', .55)); c.set_line_width(5); c.stroke()
    for k in range(9):  # lane dashes
        t0, t1 = (k / 9) ** 1.7, ((k + .55) / 9) ** 1.7
        y0, y1 = 340 + 920 * t0, 340 + 920 * t1; w0, w1 = 3 + 14 * t0, 3 + 14 * t1
        c.new_path(); c.move_to(1280 - w0, y0); c.line_to(1280 + w0, y0); c.line_to(1280 + w1, y1); c.line_to(1280 - w1, y1); c.close_path(); c.set_source_rgba(*hexc('#f1f3f5', .55 + .4 * t0)); c.fill()
    g = cairo.RadialGradient(1280, 360, 10, 1280, 360, 360); g.add_color_stop_rgba(0, *hexc('#ffffff', .22)); g.add_color_stop_rgba(1, *hexc('#ffffff', 0)); c.set_source(g); c.paint()
    return


def wing(c, x0, mirror):
    cols = ['#f4d21a', '#c2dd22', '#7fd02a', '#3fc47a', '#1fb9a8', '#16a3b8']
    for i, col in enumerate(cols):
        y = 1205 + i * 36; w0 = 520 - i * 18
        for k in range(8):
            a = x0 + k * (w0 / 8); b = a + w0 / 8 - 8
            if mirror: a, b = W - b, W - a
            c.new_path(); c.move_to(a, y); c.line_to(b, y); c.line_to(b + (-10 if mirror else 10), y + 26); c.line_to(a + (-10 if mirror else 10), y + 26); c.close_path()
            c.set_source_rgba(*hexc(col, .92 - k * .05)); c.fill()


def bezel_G(c):
    c.set_source(vgrad(c, 0, H, [(0, '#0a0b0d'), (1, '#050506')])); c.paint()
    carbon(c, 0, 0, W, H, base='#08090b', hi='#101216')
    # curved outer housings, left and right (brushed steel rims)
    for mirror in (False, True):
        c.save()
        if mirror: c.translate(W, 0); c.scale(-1, 1)
        c.new_path(); c.move_to(40, 160); c.curve_to(40, 60, 200, 40, 360, 56); c.line_to(900, 120); c.line_to(900, 1300); c.curve_to(560, 1330, 160, 1300, 60, 1180); c.close_path()
        c.set_source(vgrad(c, 40, 1300, [(0, '#c9ced4'), (.05, '#5a6068'), (.5, '#1a1d22'), (1, '#6a7078')])); c.set_line_width(26); c.stroke_preserve(); c.set_source_rgba(0, 0, 0, .0); c.fill()
        for k in range(12):  # rim ribs
            c.move_to(70 + k * 8, 160 + k * 30); c.curve_to(110, 110 + k * 20, 330, 90 + k * 14, 620 + k * 10, 150 + k * 18); c.set_source_rgba(*hexc('#8a9199', .22)); c.set_line_width(2); c.stroke()
        # side button pad
        rr(c, 40, 590, 150, 220, 22); c.set_source(vgrad(c, 590, 810, [(0, '#2a2e34'), (1, '#16181c')])); c.fill_preserve(); c.set_source_rgba(*hexc('#8a9199', .6)); c.set_line_width(4); c.stroke()
        c.arc(115, 700, 36, 0.4, 5.8); c.set_source_rgba(*hexc('#d0d6dc', .85)); c.set_line_width(7); c.stroke()
        c.restore()
    # dial rings
    for cx, cy, r in ((560, 700, 351), (2000, 700, 351)):
        c.arc(cx, cy, r + 30, 0, 6.3); c.set_source(vgrad(c, cy - r, cy + r, [(0, '#0e1013'), (1, '#050607')])); c.fill()
        c.arc(cx, cy, r + 3, 0, 6.3); c.set_source_rgba(*hexc('#9aa2ab', .65)); c.set_line_width(5); c.stroke()
    c.arc(700, 520, 121 + 14, 0, 6.3); c.set_source_rgba(*hexc('#0a0b0d')); c.fill(); c.arc(700, 520, 124, 0, 6.3); c.set_source_rgba(*hexc('#9aa2ab', .6)); c.set_line_width(4); c.stroke()
    # crown (clock + week) and road window frame
    c.new_path(); c.move_to(600, 0); c.curve_to(760, 6, 820, 180, 960, 230); c.line_to(1600, 230); c.curve_to(1740, 180, 1800, 6, 1960, 0); c.close_path()
    c.set_source(vgrad(c, 0, 240, [(0, '#0d0e11'), (1, '#050506')])); c.fill_preserve(); c.set_source_rgba(*hexc('#c9ced4', .75)); c.set_line_width(7); c.stroke()
    rr(c, 910, 320, 740, 920, 70); c.set_source_rgba(*hexc('#c9ced4', .55)); c.set_line_width(5); c.stroke()
    # bottom: control bar + LED wings
    c.new_path(); c.move_to(900, 1230); c.line_to(1660, 1230); c.line_to(1700, 1440); c.line_to(860, 1440); c.close_path(); c.set_source(vgrad(c, 1230, 1440, [(0, '#16181c'), (1, '#07080a')])); c.fill()
    wing(c, 90, False); wing(c, 90, True)
    tile_plate(c, 360, 1065, 400, 130, 24, '#6a7078', '#0b0c0f')
    tile_plate(c, 1800, 1065, 400, 130, 24, '#6a7078', '#0b0c0f')
    return HOLES_G


THEMES = [
    dict(id='camaro-ss-frame', name='Camaro SS · Cluster Frame', nameAr='كامارو SS · كلستر بالإطار', ver='1.1.0', design='ref'),
    dict(id='neon-blue-frame', name='Neon Blue · Twin Gauges', nameAr='أزرق نيون · عدادان', ver='1.0.0', bezel=bezel_A, fill='#0a1530', line='#1f5fb0', acc='#37c4ff',
         dials=[dial('speed', 480, 660, 280, c1='#1d6bff', c2='#55e0ff', cred='#ff3b5c'), dial('rpm', 2086, 660, 280, c1='#1d6bff', c2='#55e0ff', cred='#ff3b5c')],
         car=dict(x=1250, y=670, w=1000, ratio=.519, glow='#2aa8ff'), tiles=STD_TILES(('#ff6a5a', '#55e0ff', '#ffd24a')), nav=std_nav('#08101f', '#1f5fb0', '#37c4ff'), clock=STD_CLOCK('#060c18'), bg='#050a16'),
    dict(id='chrome-analog-frame', name='Chrome Analog · Needles', nameAr='كروم تناظري · إبر', ver='1.0.0', bezel=bezel_B,
         dials=[dial('speed', 480, 660, 280, style='needle', arc=False, face1='#1a1c20', face2='#08090b', tick='#f4f6f8', numc='#f1f3f5', vy=818, vsize=70, uy=872, usize=32, needlec='#ff3a2d', unitc='#ff5a4a'),
                dial('rpm', 2086, 660, 280, style='needle', arc=False, face1='#1a1c20', face2='#08090b', tick='#f4f6f8', numc='#f1f3f5', vy=818, vsize=70, uy=872, usize=32, needlec='#ff3a2d', unitc='#ff5a4a', suby=925)],
         car=dict(x=1290, y=670, w=1000, ratio=.519, glow='#ff6a2a'), tiles=STD_TILES(('#ff5a4a', '#cfd6de', '#ff5a4a')), nav=std_nav('#0a0b0e', '#4a5058', '#ff3a2d'), clock=STD_CLOCK('#08090b'), bg='#07080a'),
    dict(id='eco-minimal-frame', name='Eco Minimal · Calm', nameAr='إيكو بسيط · هادئ', ver='1.0.0', bezel=bezel_C,
         dials=[dial('speed', 480, 660, 280, ticks=False, nums=False, vsize=180, vy=715, uy=815, c1='#2aa8ff', c2='#4be0c0', cred='#ff6a5a', face1='#0a1730', face2='#06101f', track='#10223d', thick=26, valc='#f4f9ff', unitc='#4be0c0'),
                dial('rpm', 2086, 660, 280, ticks=False, nums=False, vsize=165, vy=712, uy=806, c1='#2aa8ff', c2='#4be0c0', cred='#ff6a5a', face1='#0a1730', face2='#06101f', track='#10223d', thick=26, valc='#f4f9ff', unitc='#4be0c0', suby=885)],
         car=dict(x=1290, y=670, w=1000, ratio=.519, glow='#4be0c0'), tiles=STD_TILES(('#ff8a7a', '#4be0c0', '#ffd24a')), nav=std_nav('#08111f', '#244a7e', '#4be0c0'), clock=STD_CLOCK('#07101e'), bg='#08101c'),
    dict(id='hex-cyan-frame', name='Hex Cyan · Twin Gauges', nameAr='سداسي سيان · عدادان', ver='1.0.0', bezel=bezel_E,
         dials=[dial('speed', 480, 660, 280, c1='#0aa5c2', c2='#7dffee', cred='#ff9a3a'), dial('rpm', 2086, 660, 280, c1='#0aa5c2', c2='#7dffee', cred='#ff9a3a')],
         car=dict(x=1250, y=670, w=1000, ratio=.519, glow='#19e6ff'), tiles=STD_TILES(('#ff9a3a', '#7dffee', '#ffd24a')), nav=std_nav('#04121a', '#0aa5c2', '#19e6ff'), clock=STD_CLOCK('#03090d'), bg='#02080d'),
    dict(id='violet-pulse-frame', name='Violet Pulse · Twin Gauges', nameAr='بنفسجي نابض · عدادان', ver='1.0.0', bezel=bezel_F,
         dials=[dial('speed', 480, 660, 280, c1='#7a2fd0', c2='#e08cff', cred='#ff3fa4'), dial('rpm', 2086, 660, 280, c1='#7a2fd0', c2='#e08cff', cred='#ff3fa4')],
         car=dict(x=1250, y=670, w=1000, ratio=.519, glow='#b44cff'), tiles=STD_TILES(('#ff3fa4', '#e08cff', '#ffd24a')), nav=std_nav('#0d0818', '#7a2fd0', '#b44cff'), clock=STD_CLOCK('#080410'), bg='#0a0614'),
    dict(id='road-analog-frame', name='Road Analog · Clock', nameAr='طريق تناظري · ساعة', ver='1.0.0', bezel=bezel_G, backdrop=backdrop_G, bg='#050506',
         dials=[dial('speed', 560, 700, 330, style='needle', arc=False, needlec='#ff2a1f', face1='#101216', face2='#040405', tick='#f4f6f8', numc='#f1f3f5', nsize=42, vy=1005, vsize=104, uy=925, usize=34, pad=3, unitc='#c9d0d9', valc='#ffffff', max=240, step=20, start=225, end=495, red=None,
                     bands=[dict(**{'from': 0, 'to': 100, 'color': '#2a7bff'}), dict(**{'from': 100, 'to': 160, 'color': '#2fbf3a'}), dict(**{'from': 160, 'to': 240, 'color': '#e53935'})]),
                dict(key='rpm', cx=700, cy=520, r=110, max=8000, step=2000, div=1000, start=225, end=495, vy=520, vsize=30, uy=560, usize=20, unit='', style='needle', arc=False, nums=True, nsize=26, face1='#101216', face2='#040405', needlec='#ffb21a', noval=True)],
         aclock=dict(cx=2000, cy=700, r=330), week=dict(x=1280, y=292, w=780, size=27, txt='#9aa5b1', on='#ffffff', onTxt='#000000'),
         signals=dict(size=70, color='#25e07a', off='#14281e', left=dict(x=1010, y=420), right=dict(x=1550, y=420)),
         media=dict(x=1280, y=1338, gap=150, size=56),
         car=dict(x=1280, y=1000, w=760, ratio=.519, glow='#ffffff'),
         tiles=[dict(key='trip', x=360, y=1065, w=400, h=130, r=24, icon='none', accent='#ffb21a', fill='#0b0c0f', line='#6a7078'),
                dict(key='coolant', x=1800, y=1065, w=400, h=130, r=24, icon='none', accent='#ffb21a', fill='#0b0c0f', line='#6a7078')],
         nav={'main': dict(x=300, y=34, w=1330, h=66, r=24, fill='#0a0b0d', line='#6a7078', accent='#ffb21a'), 'side': dict(x=1680, y=34, w=520, h=66, r=24, fill='#0a0b0d', line='#6a7078', accent='#ffb21a')},
         clock=dict(x=1280, y=168, size=120, cover=dict(x=980, y=60, w=600, h=140, r=30, fill='#050506'))),
    dict(id='sport-red-frame', name='Sport Red · Hero Ring', nameAr='رياضي أحمر · عداد واحد كبير', ver='1.0.0', bezel=bezel_D,
         dials=[dial('speed', 1280, 640, 400, c1='#ff2a4a', c2='#ff9a3a', cred='#ffffff', vy=700, vsize=250, uy=800, usize=56, tick='#ffe9ec', max=240, step=20, nsize=40, valc='#ffffff', numc='#ffd5db', unitc='#ff7a8c', pad=3),
                dial('rpm', 2180, 360, 150, vsize=70, vy=380, uy=435, usize=26, c1='#ff2a4a', c2='#ff9a3a', cred='#ff2a4a', nums=False, ticks=False, thick=16, valc='#ffffff', suby=470, sub='', face1='#12090c', face2='#070304', unitc='#ff7a8c')],
         car=dict(x=1280, y=1224, w=680, ratio=.519, glow='#ff2a4a'),
         tiles=[dict(key=k, x=120, y=330 + i * 200, w=500, h=170, r=24, icon=ic, accent='#ff4a64', fill='#12090c', line='#4a1620') for i, (k, ic) in enumerate([('coolant', 'temp'), ('fuel', 'fuel'), ('voltage', 'batt'), ('ambient', 'air')])] +
               [dict(key=k, x=1940, y=560 + i * 190, w=500, h=170, r=24, icon=ic, accent='#ff4a64', fill='#12090c', line='#4a1620') for i, (k, ic) in enumerate([('trip', 'road'), ('avgcons', 'fuel'), ('range', 'road')])],
         nav={'main': dict(x=120, y=48, w=1010, h=72, r=26, fill='#0d0709', line='#4a1620', accent='#ff2a4a'), 'side': dict(x=1500, y=48, w=492, h=72, r=26, fill='#0d0709', line='#4a1620', accent='#ff2a4a')},
         clock=dict(x=1316, y=114, size=70, cover=dict(x=1150, y=44, w=330, h=84, r=26, fill='#0a0507')), bg='#060304'),
]


def car_asset():
    p = os.path.join(HERE, 'car-hq.webp')
    if not os.path.exists(p):
        src = sys.argv[2] if len(sys.argv) > 2 else None
        raise SystemExit('missing tools/car-hq.webp')
    return p


def build(t, work):
    os.makedirs(os.path.join(work, 'assets'), exist_ok=True)
    shutil.copy(car_asset(), os.path.join(work, 'assets', 'car.webp'))
    if t.get('design') == 'ref':
        z = zipfile.ZipFile(os.path.join(HERE, 'camaro-ss-frame-base.cardashtheme')); z.extract('assets/frame.webp', work)
        m = json.loads(z.read('theme.json'))
        m['version'] = t['ver']; m['frame']['car'].update(x=1250, y=690, w=1000, ratio=.519)
    else:
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(surf)
        holes = t['bezel'](c)
        png = os.path.join(work, 'design.png'); finish(surf, png)
        hj = os.path.join(work, 'holes.json'); json.dump({'feather': 9, 'holes': holes}, open(hj, 'w'))
        subprocess.check_call([sys.executable, os.path.join(HERE, 'make-frame.py'), png, hj, os.path.join(work, 'assets', 'frame.webp'), '--width', '1920'])
        os.remove(png); os.remove(hj)
        if t.get('backdrop'):
            sb = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); t['backdrop'](cairo.Context(sb)); bp = os.path.join(work, 'bd.png'); finish(sb, bp, 2.0)
            Image.open(bp).convert('RGB').resize((1920, 1080)).save(os.path.join(work, 'assets', 'backdrop.webp'), 'WEBP', quality=88); os.remove(bp)
        m = {'schema': 2, 'id': t['id'], 'name': t['name'], 'nameAr': t['nameAr'], 'version': t['ver'], 'layout': 'frame', 'carImage': 'assets/car.webp',
             'frame': {'image': 'assets/frame.webp', 'width': W, 'height': H, 'bg': t['bg'], 'dials': t['dials'], 'car': t['car'], 'clock': t['clock'], 'tiles': t['tiles'], 'nav': t['nav']}}
        for k in ('aclock', 'week', 'signals', 'media'):
            if t.get(k): m['frame'][k] = t[k]
        if t.get('backdrop'): m['frame']['backdrop'] = 'assets/backdrop.webp'
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, t['id'] + '.cardashtheme')
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('theme.json', json.dumps(m, ensure_ascii=False, indent=1))
        for f in ('assets/frame.webp', 'assets/car.webp') + (('assets/backdrop.webp',) if t.get('backdrop') else ()): z.write(os.path.join(work, f), f)
    print('wrote', dst, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    only = os.environ.get('ONLY')
    for t in THEMES:
        if only and t['id'] not in only.split(','): continue
        with tempfile.TemporaryDirectory() as w: build(t, w)
