# תמונות המצגת של עמוד הניסיון: חיתוך כך שהחלק הכהה יושב מאחורי TALER, והכהיה עדינה.
# python build/hero-taler-photos.py <תיקייה עם המקורות o-<id>>
import sys
from PIL import Image, ImageOps
S, OUT = sys.argv[1], 'images/hero/taler/'
def load(i): return Image.open(f'{S}/o-{i}').convert('RGB')
def up(im, n):                       # הארכה כלפי מעלה במראה (ראש המיטה הוא פסים אנכיים, אז לא רואים חיבור)
    o = Image.new('RGB', (im.width, im.height + n)); o.paste(ImageOps.flip(im.crop((0, 0, im.width, n))), (0, 0)); o.paste(im, (0, n)); return o
def save(im, name, w, gamma):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.point(lambda v: round(255 * (v / 255) ** gamma)).save(OUT + name + '.webp', quality=82, method=6); print(name, im.size)
bath, bed, blue, bathm = load('863b8dff90'), up(load('4451a971c5').crop((0, 25, 2000, 1333)), 160), load('f0ecb82458'), load('0627007575')
save(bath.crop((0, 130, 2000, 1230)), 'bath', 2000, 1.05)
save(bed.crop((0, 0, 2000, 1050)), 'bed', 2000, 1.2)
save(blue.crop((915, 490, 2190, 1130)), 'blue', 1275, 1.15)
save(bathm.crop((200, 250, 1133, 1950)), 'bath-m', 900, 1.05)
save(bed.crop((600, 0, 1190, 1060)), 'bed-m', 900, 1.2)
save(blue.crop((1180, 400, 1680, 1260)), 'blue-m', 900, 1.15)
