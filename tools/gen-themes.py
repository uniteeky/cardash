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


def bezel_A(c):  # NEON BLUE: glass dark navy + glowing cyan rings
    c.set_source(vgrad(c, 0, H, [(0, '#050a16'), (.5, '#091226'), (1, '#04070f')])); c.paint()
    c.set_line_width(1)
    for x in range(0, W, 64):  # faint grid
        c.move_to(x, 0); c.line_to(x, H); c.set_source_rgba(*hexc('#1d3a6b', .12)); c.stroke()
    for y in range(0, H, 64):
        c.move_to(0, y); c.line_to(W, y); c.stroke()
    for cx in (480, 2086):
        c.arc(cx, 660, 372, 0, 6.3); c.set_source(vgrad(c, 290, 1030, [(0, '#0f1a30'), (1, '#050810')])); c.fill()
        glow(c, lambda cx=cx: c.arc(cx, 660, 328, 0, 6.3) or None, '#2aa8ff', 5)
        c.arc(cx, 660, 314, 0, 6.3); c.set_source_rgba(*hexc('#000', .8)); c.set_line_width(24); c.stroke()
    for (x, y, w, h) in ((740, 370, 1100, 600),):
        glow(c, lambda: rr(c, x, y, w, h, 64), '#1f7fe0', 3, 5, .4)
    glow(c, lambda: (c.move_to(1020, 112), c.curve_to(1160, 60, 1400, 60, 1540, 112)), '#37c4ff', 5)
    glow(c, lambda: (c.move_to(700, 1262), c.curve_to(1000, 1336, 1560, 1336, 1860, 1262)), '#2aa8ff', 5)
    for k in range(7):  # base light pips
        c.arc(1100 + k * 60, 1380, 7, 0, 6.3); c.set_source_rgba(*hexc('#37c4ff', .25 + .1 * k)); c.fill()
    tile_plate(c, 500, 980, 1560, 214, 36, '#2a7fd0', '#060c18')
    return HOLES_STD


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
    glow(c, lambda: (c.move_to(120, 1220), c.line_to(560, 1220)), '#ff2a4a', 4, 5, .45)
    glow(c, lambda: (c.move_to(2000, 1220), c.line_to(2440, 1220)), '#ff2a4a', 4, 5, .45)
    return [dict(type='circle', cx=1280, cy=640, r=421), dict(type='circle', cx=2180, cy=360, r=171), dict(type='rrect', x=900, y=1055, w=760, h=338, r=56)]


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
        m = {'schema': 2, 'id': t['id'], 'name': t['name'], 'nameAr': t['nameAr'], 'version': t['ver'], 'layout': 'frame', 'carImage': 'assets/car.webp',
             'frame': {'image': 'assets/frame.webp', 'width': W, 'height': H, 'bg': t['bg'], 'dials': t['dials'], 'car': t['car'], 'clock': t['clock'], 'tiles': t['tiles'], 'nav': t['nav']}}
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, t['id'] + '.cardashtheme')
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('theme.json', json.dumps(m, ensure_ascii=False, indent=1))
        for f in ('assets/frame.webp', 'assets/car.webp'): z.write(os.path.join(work, f), f)
    print('wrote', dst, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    only = os.environ.get('ONLY')
    for t in THEMES:
        if only and t['id'] not in only.split(','): continue
        with tempfile.TemporaryDirectory() as w: build(t, w)
