"""Телефонға орнату: иконкаларды жасау және kk-беттерге manifest пен app.js қосу (қайталап орындауға болады).
Қолдану: python tools/pwa.py, содан кейін python tools/make_lang.py"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from make_lang import BUILT

def mark():
    """Негізгі логотип (img/logo-src.jpg): шеңбер сыртындағы ақ фон мөлдір болады, төртбұрышқа келтіріледі."""
    im = Image.open(ROOT / "img" / "logo-src.jpg").convert("RGBA")
    w, h = im.size
    for xy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=40)
    im = im.crop(im.getchannel("A").getbbox())
    s = max(im.size)
    sq = Image.new("RGBA", (s, s), (255, 255, 255, 0))
    sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    return sq

LOGO = mark()

def icon(name, size, scale):
    # ақ фон: iOS мөлдір жерді қара етіп көрсетеді; maskable: шеті қиылады, сондықтан кішірек
    im = Image.new("RGB", (size, size), "#ffffff")
    m = LOGO.resize((int(size * scale),) * 2, Image.LANCZOS)
    im.paste(m, ((size - m.width) // 2,) * 2, m)
    im.save(ROOT / "img" / "pwa" / name, optimize=True)

(ROOT / "img" / "pwa").mkdir(parents=True, exist_ok=True)
LOGO.resize((128, 128), Image.LANCZOS).save(ROOT / "img" / "logo.png", optimize=True)  # бет басындағы белгі
icon("icon-192.png", 192, 0.96)
icon("icon-512.png", 512, 0.96)
icon("icon-maskable-512.png", 512, 0.78)

HEAD = ('<link rel="manifest" href="manifest.webmanifest">\n'
        '<link rel="icon" type="image/png" href="img/pwa/icon-192.png">\n'
        '<link rel="apple-touch-icon" href="img/pwa/icon-192.png">\n')
for page in BUILT:
    f = ROOT / (page + ".html")
    s = f.read_text(encoding="utf-8")
    if 'rel="manifest"' in s:
        continue
    assert s.count("</head>") == 1 and "</body>" in s, page
    s = s.replace("</head>", HEAD + "</head>", 1)
    i = s.rindex("</body>")
    s = s[:i] + '<script src="app.js"></script>\n' + s[i:]
    f.write_text(s, encoding="utf-8")
    print("ok", page)
