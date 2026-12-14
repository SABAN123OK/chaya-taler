# מכין גרסאות קלות (WebP, בכמה רוחבים) לכל התמונות שהאתר מציג, ושומר אותן ב-images/opt.
# הרצה מתוך new-site, אחרי שמוסיפים תמונה חדשה:
#   python build/opt-images.py && node build/build-site.js
# התוצאה נרשמת ב-build/opt-images.json, ו-build-site.js מחליף לפיה את הכתובות בעמודים.
# תמונה שלא נרשמה (חדשה / נכשלה) פשוט נשארת עם הכתובת המקורית.
import glob, hashlib, io, json, os, re, subprocess, sys, tempfile, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
WIDTHS, QUALITY = [480, 960, 1440, 1920], 80
OUT, MAN = 'images/opt', 'build/opt-images.json'
CACHE = os.path.join(tempfile.gettempdir(), 'chaya-originals')
os.makedirs(OUT, exist_ok=True); os.makedirs(CACHE, exist_ok=True)
man = json.load(open(MAN, encoding='utf-8')) if os.path.exists(MAN) else {}

# בנייה זמנית עם הכתובות המקוריות, כדי לאסוף את כל התמונות
subprocess.run(['node', 'build/build-site.js'], env={**os.environ, 'RAW_IMAGES': '1'}, check=True)
srcs = set()
for f in glob.glob('*.html'):
    for s in re.findall(r'<img[^>]*?\ssrc="([^"]+)"', open(f, encoding='utf-8').read()):
        s = s.replace('&amp;', '&')
        if re.search(r'\.(jpe?g|png|webp)$', s, re.I) and not s.startswith(OUT) and 'logo' not in s and 'signature' not in s:
            srcs.add(s)

def load(s):
    if not s.startswith('http'): return open(s, 'rb').read()
    c = os.path.join(CACHE, hashlib.md5(s.encode()).hexdigest())
    if os.path.exists(c): return open(c, 'rb').read()
    for n in range(4):
        try:
            r = urllib.request.Request(urllib.parse.quote(s, safe=':/%'), headers={'User-Agent': 'Mozilla/5.0'})
            b = urllib.request.urlopen(r, timeout=60).read()
            if Image.open(io.BytesIO(b)).width < 20: raise ValueError('1px placeholder')
            open(c, 'wb').write(b); return b
        except Exception as e: err = e; time.sleep(2 * n + 1)
    raise err

def work(s):
    if s in man and all(os.path.exists(f'{OUT}/{man[s]["id"]}-{w}.webp') for w in man[s]['w']): return
    try:
        raw = load(s); im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
        prof = im.info.get('icc_profile')
        if prof:
            from PIL import ImageCms
            try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(prof)), ImageCms.createProfile('sRGB'), outputMode='RGB') if im.mode == 'RGB' else im
            except Exception: pass
        im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
        ws = [w for w in WIDTHS if w < im.width * .9] + ([im.width] if im.width <= WIDTHS[-1] else [])
        i = hashlib.md5(s.encode()).hexdigest()[:10]; kb = []
        for w in ws:
            p = f'{OUT}/{i}-{w}.webp'
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(p, 'WEBP', quality=QUALITY, method=6, icc_profile=None)
            kb.append(os.path.getsize(p) // 1024)
        man[s] = {'id': i, 'w': ws, 'size': [im.width, im.height], 'kb': kb, 'was': len(raw) // 1024}
    except Exception as e: print('נכשל', s, repr(e))
with ThreadPoolExecutor(4) as ex: list(ex.map(work, sorted(srcs)))
man = {k: man[k] for k in sorted(man) if k in srcs or os.path.exists(f'{OUT}/{man[k]["id"]}-{man[k]["w"][0]}.webp')}
json.dump(man, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(srcs), 'תמונות,', len(man), 'מוכנות. מקור', sum(m['was'] for m in man.values()) // 1024, 'MB')
for w in WIDTHS: print(w, sum(k for m in man.values() for x, k in zip(m['w'], m['kb']) if x == w) // 1024, 'MB')
