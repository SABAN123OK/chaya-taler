# תמונות המצגת של עמוד הניסיון, מקבצי המקור הגדולים: התמונה המלאה, בלי חיתוך ובלי עיבוד, רק הקטנה איכותית ל-WebP.
# python build/hero-taler-photos.py <תיקייה עם lounge.jpg walnut.jpg במקור>
import os, sys
from PIL import Image
S, OUT = sys.argv[1], 'images/hero/taler/'
for n in ('lounge', 'walnut'):
    im = Image.open(f'{S}/{n}.jpg').convert('RGB')
    for suf, w in (('', 2560), ('-m', 1400)):
        c = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        f = f'{OUT}{n}{suf}.webp'; c.save(f, quality=86, method=6, use_sharp_yuv=True); print(n + suf, c.size, os.path.getsize(f) // 1024, 'KB')
