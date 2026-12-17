# תמונות המצגת של עמוד הניסיון, מהקבצים המקוריים הגדולים: חיתוך קל, הקטנה איכותית, חידוד עדין ודחיסה ל-WebP.
# python build/hero-taler-photos.py <תיקייה עם stairs.jpg salon.jpg במקור>
import os, sys
from PIL import Image, ImageFilter
S, OUT = sys.argv[1], 'images/hero/taler/'
P = {  # חיתוך למחשב (המרכז יושב מאחורי המילה) וחיתוך לטלפון, ביחידות של רוחב 2000
 'stairs': ((0, 60, 2000, 1506), (560, 0, 1390, 1506)),
 'salon':  ((0, 43, 2000, 1120), (430, 0, 1047, 1120)),
}
for n, boxes in P.items():
    im = Image.open(f'{S}/{n}.jpg').convert('RGB'); k = im.width / 2000
    for box, suf, w in zip(boxes, ('', '-m'), (2560, 1000)):
        b = [v * k for v in box]; b[3] = min(b[3], im.height); c = im.crop([round(v) for v in b])
        w = min(w, c.width); c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 55, 2))
        f = f'{OUT}{n}{suf}.webp'; c.save(f, quality=80, method=6, use_sharp_yuv=True); print(n + suf, c.size, os.path.getsize(f) // 1024, 'KB')
