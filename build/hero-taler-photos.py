# תמונות המצגת של עמוד הניסיון: רזולוציה מקורית, בלי הגדלה ובלי הכהיה, רק חיתוך קל ודחיסה ל-WebP.
# python build/hero-taler-photos.py <תיקייה עם stairs.jpg salon.jpg>
import os, sys
from PIL import Image
S, OUT = sys.argv[1], 'images/hero/taler/'
P = {  # חיתוך למחשב (המרכז יושב מאחורי המילה), חיתוך לטלפון
 'stairs': ((0, 60, 2000, 1506), (560, 0, 1390, 1506)),
 'salon':  ((0, 43, 2000, 1121), (430, 0, 1047, 1121)),
}
for n, boxes in P.items():
    im = Image.open(f'{S}/{n}.jpg').convert('RGB')
    for box, suf in zip(boxes, ('', '-m')):
        c = im.crop(box); f = f'{OUT}{n}{suf}.webp'
        c.save(f, quality=84, method=6); print(n + suf, c.size, os.path.getsize(f) // 1024, 'KB')
