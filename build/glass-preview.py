# עמוד ניסיון זמני: hero-glass.html. מסך הפתיחה עם שלוש זכוכיות לבחירה.
# הרצה: python build/glass-preview.py (אחרי build-site.js). אחרי הבחירה מוחקים את הקובץ, את העמוד ואת images/hero/glass שלא בשימוש.
import os, re
import numpy as np
from PIL import Image, ImageFilter

SRC = ['hero-1.webp', 'hero-2.jpg', 'hero-3.webp', 'hero-5.webp', 'hero-6.jpg']
OUT = 'images/hero/glass'
W = 1920
os.makedirs(OUT, exist_ok=True)

def tone(a, mix=.42):
    a = np.clip(((a - .5) * .55 + .5) * 1.25, 0, 1)
    return a * (1 - mix) + np.array([1, .996, .984]) * mix

def flute(im, ribs, k, soft, depth):
    """כל חריץ הוא עדשה: רואה פרוסה רחבה פי k מרוחבו, דחוסה לתוכו."""
    S = 2                                   # דגימה כפולה, כדי שהקצוות יהיו חלקים
    im = im.resize((W * S, im.height * S), Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft * S))
    a = np.asarray(im, float) / 255
    w = W * S / ribs
    x = np.arange(W * S) + .5
    c = (np.floor(x / w) + .5) * w
    t = (x - c) / (w / 2)                   # -1..1 לרוחב החריץ
    sx = c + np.sin(t * np.pi / 2) * w / 2 * k
    sx = np.abs(sx); sx = np.where(sx > W * S - 1, 2 * (W * S - 1) - sx, sx)
    i = np.floor(sx).astype(int).clip(0, W * S - 2); f = (sx - i)[None, :, None]
    a = a[:, i] * (1 - f) + a[:, i + 1] * f
    a = tone(a)
    light = np.exp(-((t + .62) / .22) ** 2) * depth          # פס אור דק בצד אחד של החריץ
    dark = np.clip((np.abs(t) - .8) / .2, 0, 1) ** 2 * depth * .75   # צל דק במפגש בין החריצים
    a = a + (1 - a) * light[None, :, None]
    a = a * (1 - dark[None, :, None])
    return Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).resize((W, im.height // S), Image.LANCZOS)

for n, f in enumerate(SRC, 1):
    im = Image.open('images/hero/' + f).convert('RGB')
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    clear = np.asarray(im.filter(ImageFilter.GaussianBlur(9)), float) / 255
    Image.fromarray((tone(clear).clip(0, 1) * 255).astype('uint8')).save(f'{OUT}/clear-{n}.webp', quality=82)
    flute(im, 84, 3.2, 5, .34).save(f'{OUT}/thin-{n}.webp', quality=80)
    flute(im, 34, 1.9, 4, .30).save(f'{OUT}/wide-{n}.webp', quality=80)

h = open('index.html', encoding='utf-8').read()
P = 'html body .ct-page .ct-hero '
css = f'''<meta name="robots" content="noindex">
<style>
{P}.ct-grain{{display:none}}
{P}.ct-hero__glass{{background:none;-webkit-backdrop-filter:none;backdrop-filter:none}}
{P}.ct-slides--blur{{display:block;z-index:0;filter:none;transform:none}}
{P}.ct-slides--blur .ct-slide{{transform:none;transition:opacity 1.8s ease}}
{P}.ct-kicker{{color:#4f6a64}}
{P}.ct-title,{P}.ct-hero__lead,{P}.ct-hero__lead p,{P}.ct-hero__btn,{P}.ct-hero__btn *{{color:#2c2c2a}}
{P}.ct-hero__btn{{border-color:#2c2c2a;background:transparent}}
{P}.ct-credit{{text-shadow:none}}
@media (min-width:1100px){{{P}.ct-slides--sharp{{z-index:1;clip-path:inset(calc(50% - 463.5 * var(--u)) calc(50% - 818 * var(--u)) calc(50% - 409.5 * var(--u)) calc(50% + 64 * var(--u)))}}}}
.gp{{position:fixed;z-index:9999;bottom:18px;left:50%;transform:translateX(-50%);display:flex;gap:6px;padding:8px;background:#262924;box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:"Plinko FS",sans-serif;direction:rtl;max-width:calc(100vw - 24px)}}
.gp button{{font:inherit;font-size:18px;line-height:1.2;color:#fff;background:none;border:0;padding:11px 18px;cursor:pointer}}
.gp button[aria-pressed=true]{{background:#fff;color:#262924}}
.gp button:focus-visible{{outline:2px solid #c9a352;outline-offset:2px}}
@media (max-width:700px){{.gp button{{padding:10px 10px}}}}
</style>
</head>'''
h = h.replace('</head>', css, 1)
def layer(m):
    k = [0]
    def img(t):
        k[0] += 1
        s = re.sub(r' (srcset|sizes|loading)="[^"]*"', '', t.group(0))
        return re.sub(r'src="[^"]*"', f'src="{OUT}/clear-{k[0]}.webp" data-n="{k[0]}"', s)
    return re.sub(r'<img [^>]*>', img, m.group(0))
h, c = re.subn(r'<div class="ct-slides ct-slides--blur"[\s\S]*?</div>', layer, h, count=1)
assert c == 1
bar = f'''<div class="gp" role="group" aria-label="בחירת זכוכית"><button data-g="clear">שקופה</button><button data-g="thin">מחורצת עדינה</button><button data-g="wide">מחורצת רחבה</button></div>
<script>(function(){{var B=[].slice.call(document.querySelectorAll('.gp button')),I=[].slice.call(document.querySelectorAll('.ct-slides--blur img'));
function set(g){{I.forEach(function(i){{i.src='{OUT}/'+g+'-'+i.dataset.n+'.webp'}});B.forEach(function(b){{b.setAttribute('aria-pressed',b.dataset.g===g)}});try{{history.replaceState(null,'','#'+g)}}catch(e){{}}}}
B.forEach(function(b){{b.onclick=function(){{set(b.dataset.g)}}}});var g=location.hash.slice(1);set(/^(clear|thin|wide)$/.test(g)?g:'thin');
addEventListener('load',function(){{['clear','thin','wide'].forEach(function(g){{I.forEach(function(i){{new Image().src='{OUT}/'+g+'-'+i.dataset.n+'.webp'}})}})}})}})()</script>
</body>'''
h = h.replace('</body>', bar, 1)
open('hero-glass.html', 'w', encoding='utf-8', newline='').write(h)
