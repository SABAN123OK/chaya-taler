# מפיק את תמונות החתימה למייל (images/signature/<תיקייה>) מקובץ ה-SVG של החתימה.
# הרצה: python build/signature-gifs.py "<נתיב ל-SVG>" <תיקייה>   (חיה: v4, המעצבת: designer-v1. דורש playwright + Pillow + Chrome)
import io, os, re, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'images', 'signature', sys.argv[2])   # חתימה חדשה = תיקייה חדשה, כי מיילים שנשלחו ממשיכים לטעון את הישנה
svg = open(sys.argv[1], encoding='utf-8').read()
svg = svg[svg.index('<svg'):]
W, H, D = 564, 94, 2                       # גודל תצוגה, ופי כמה מצלמים (מסכים חדים)
CUTS = {                                   # x0, y0, x1, y1 בפיקסלים של תצוגה
  'logo': (0, 0, 236, 94), 'name': (236, 0, 564, 22), 'role': (236, 22, 564, 45),
  'mail': (236, 45, 449, 69), 'phone': (449, 45, 564, 69),
  'gift': (236, 69, 408, 94), 'projects': (408, 69, 481, 94), 'site': (481, 69, 564, 94)}
JS = r'''
const svg=document.querySelector('svg'),NS='http://www.w3.org/2000/svg';
svg.setAttribute('viewBox','50 78 909.68 151.61');svg.setAttribute('width',564);svg.setAttribute('height',94);svg.style.display='block';
const G=[...svg.children].filter(e=>e.tagName==='g'),L=[...G[0].children],defs=svg.querySelector('defs');
const tag=L[0],rest=L.slice(1),arc1=rest.find(e=>e.classList.contains('cls-1')),arc2=rest[rest.length-1];
const letters=rest.filter(e=>e!==arc1&&e!==arc2);
const wrap=(els,i)=>{const c=document.createElementNS(NS,'clipPath'),r=document.createElementNS(NS,'rect'),g=document.createElementNS(NS,'g');c.id='c'+i;c.append(r);defs.append(c);els[0].before(g);g.append(...els);g.setAttribute('clip-path','url(#c'+i+')');
  return (x,y,w,h)=>{r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width',Math.max(0,w));r.setAttribute('height',Math.max(0,h))}};
const cols=[[50,125],[108,181],[186,248],[249,309],[316,395]];
const byCol=cols.map(()=>[]);letters.forEach(e=>{const b=e.getBBox(),x=b.x+b.width/2;let k=0,m=1e9;cols.forEach((c,i)=>{const d=Math.abs(x-(c[0]+c[1])/2);if(d<m){m=d;k=i}});byCol[k].push(e)});
const clips=byCol.map((e,i)=>wrap(e,i)),clipArc=wrap([arc2],9),len=arc1.getTotalLength();
const rows=[[],[],[],[],[],[],[]];
const put=(e)=>{const b=e.getBBox(),x=b.x+b.width/2,y=b.y+b.height/2;const k=y<114?0:y<150?1:y<190?(x>778?2:3):(x>824?4:x>706?5:6);rows[k].push(e)};
[...svg.querySelectorAll('path,polygon,polyline,line,rect')].filter(e=>!G[0].contains(e)&&!defs.contains(e)).forEach(put);
const groups=rows.map(r=>{const g=document.createElementNS(NS,'g');r[0].before(g);g.append(...r);return g});
const cl=x=>Math.min(1,Math.max(0,x)),ez=x=>1-Math.pow(1-cl(x),3),io=x=>{x=cl(x);return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2};
// כל השורות נצמדות בדיוק לאותו קו מימין
const RIGHT=951.5,edge=ks=>Math.max(...ks.map(k=>{const b=groups[k].getBBox();return b.x+b.width}));
[[0],[1],[2,3],[4,5,6]].forEach(ks=>{const d=RIGHT-edge(ks);ks.forEach(k=>groups[k].setAttribute('transform','translate('+d+' 0)'))});
window.counts=[byCol.map(b=>b.length),rows.map(r=>r.length)];
window.setT=t=>{
  clips.forEach((f,i)=>{const p=ez((t-.05-i*.13)/.75);f(40,193-105*p,360,105*p+3)});   // כל אות נבנית שלמה מלמטה למעלה
  arc1.style.strokeDasharray=len;arc1.style.strokeDashoffset=len*(1-io((t-.85)/.6));arc1.style.opacity=t<.85?0:1;
  clipArc(255,130,135*io((t-.8)/.65),65);
  tag.style.opacity=ez((t-1.75)/.5);
  [.75,.95,1.15,1.25,1.45,1.6,1.75].forEach((s,i)=>{const p=ez((t-s)/.55);groups[i].style.opacity=p});
};'''
FPS, DUR = 25, 2.4
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg.set_content('<body style="margin:0;background:#fff">' + svg + '</body>')
    pg.evaluate(JS + ';0'); print(pg.evaluate('counts'))
    def shot(t):
        pg.evaluate('t=>setT(t)', t); return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    frames = [shot(i / FPS) for i in range(int(DUR * FPS) + 1)]
    b.close()
full = frames[-1]
os.makedirs(OUT, exist_ok=True)
for name, box in CUTS.items():
    c = tuple(v * D for v in box)
    seq = [full] + frames                  # הפריים הראשון שלם: תוכנות שלא מריצות GIF מציגות אותו
    parts = [f.crop(c) for f in seq]
    # התאמת צבע מדויקת: צבע 0 הוא לבן מלא, אחרת הרקע יוצא אפרפר
    q = parts[0].quantize(63, method=Image.Quantize.MEDIANCUT, dither=0)
    pal = np.array([255] * 3 + q.getpalette()[:63 * 3]).reshape(-1, 3)
    def exact(im):
        a = np.asarray(im).astype(int); u, inv = np.unique(a.reshape(-1, 3), axis=0, return_inverse=True)
        k = ((u[:, None] - pal[None]) ** 2).sum(-1).argmin(1); k[u.min(1) >= 250] = 0
        o = Image.fromarray(k[inv.reshape(-1)].reshape(a.shape[:2]).astype('uint8'), 'P'); o.putpalette(pal.reshape(-1).tolist()); return o
    parts = [exact(x) for x in parts]
    dur = [20] + [int(1000 / FPS)] * (len(frames) - 1) + [6000]
    kw = {'loop': 2} if name == 'logo' else {}   # הלוגו מתנגן 3 פעמים, הפרטים פעם אחת ונשארים
    parts[0].save(os.path.join(OUT, name + '.gif'), save_all=True, append_images=parts[1:], duration=dur, disposal=1, optimize=False, **kw)
    im = Image.open(os.path.join(OUT, name + '.gif')); print(name, im.size, im.n_frames, os.path.getsize(os.path.join(OUT, name + '.gif')) // 1024, 'KB')
S = os.environ.get('SHEET')
if S:
    pick = [0, 8, 14, 20, 26, 32, 38, 44, 60]; sh = Image.new('RGB', (W * 3 + 40, (H + 20) * 3), '#ddd')
    for n, i in enumerate(pick): sh.paste(frames[i].resize((W, H)), ((n % 3) * (W + 20), (n // 3) * (H + 20)))
    sh.save(S); full.save(S.replace('sheet', 'full'))
