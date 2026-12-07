"""Телефонға орнату: иконкаларды жасау және kk-беттерге manifest пен app.js қосу (қайталап орындауға болады).
Қолдану: python tools/pwa.py, содан кейін python tools/make_lang.py"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from make_lang import BUILT

def icon(name, size, scale):
    s = 1024
    im = Image.new("RGB", (s, s), "#0b4f7a")
    d = ImageDraw.Draw(im)
    # төңкерілген тамшы (картадағы белгі сияқты)
    r, cx, cy, tip = 330 * scale, s / 2, s / 2 - 70 * scale, s / 2 + 420 * scale
    k = r / (tip - cy)  # жанама нүктелер: шеті тегіс шығады
    tx, ty = r * (1 - k * k) ** .5, cy + r * k
    d.polygon([(cx - tx, ty), (cx, tip), (cx + tx, ty)], fill="#ffffff")
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill="#ffffff")
    font = ImageFont.truetype("arialbd.ttf", int(250 * scale))
    d.text((cx, cy), "ауа", font=font, fill="#0b4f7a", anchor="mm")
    im.resize((size, size), Image.LANCZOS).save(ROOT / "img" / "pwa" / name)

(ROOT / "img" / "pwa").mkdir(parents=True, exist_ok=True)
icon("icon-192.png", 192, 1.0)
icon("icon-512.png", 512, 1.0)
icon("icon-maskable-512.png", 512, 0.75)  # maskable: шеті қиылады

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
