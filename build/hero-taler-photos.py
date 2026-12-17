# תמונות המצגת של עמוד הניסיון: חיתוך כך שהחלק העשיר יושב מאחורי TALER, והכהיה (חלונות לבנים מעלימים אותיות).
# python build/hero-taler-photos.py <תיקייה עם living.jpg wood.webp blue.jpg kitchen2.jpg>
import sys
from PIL import Image, ImageFilter
S, OUT = sys.argv[1], 'images/hero/taler/'
# שם: קובץ, רוחב שלפיו נמדדו הקואורדינטות, חיתוך למחשב, חיתוך לטלפון, גמא, תקרת הבהירות
P = {
 'living':  ('living.jpg',   2000, (0, 110, 1290, 723),    (240, 0, 800, 1030), 1.25, .86),
 'wood':    ('wood.webp',    1000, (140, 50, 1000, 460),   (345, 0, 645, 545),  1.25, .88),
 'bluebed': ('blue.jpg',     2000, (497, 105, 1556, 609),  (530, 0, 944, 760),  1.45, .84),
 'kitchen': ('kitchen2.jpg', 1536, (0, 0, 1536, 730),      (765, 0, 1185, 766), 1.75, .86),
}
for n, (f, ref, d, m, g, cap) in P.items():
    im = Image.open(f'{S}/{f}').convert('RGB'); k = im.width / ref
    for box, suf, w in ((d, '', 2000), (m, '-m', 900)):
        c = im.crop([round(v * k) for v in box])
        t = min(w, max(c.width, round(w * .8)))
        if t != c.width:
            up = t > c.width; c = c.resize((t, round(c.height * t / c.width)), Image.LANCZOS)
            if up: c = c.filter(ImageFilter.UnsharpMask(1.6, 60, 2))
        c.point(lambda v: round(255 * cap * (v / 255) ** g)).save(f'{OUT}{n}{suf}.webp', quality=82, method=6); print(n + suf, c.size)
