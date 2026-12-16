# עמוד ניסיון זמני: hero-glass.html. מסך הפתיחה עם זכוכית מחורצת (assets/ribbed-glass.js, מהסקיל ribbed-glass) לבחירה.
# הרצה: python build/glass-preview.py (אחרי build-site.js). אחרי הבחירה מוחקים את הקובץ ואת העמוד.
import re
h = open('index.html', encoding='utf-8').read()
FILES = ['hero-1.webp', 'hero-2.jpg', 'hero-3.webp', 'hero-5.webp', 'hero-6.jpg']
P = 'html body .ct-page .ct-hero '
css = f'''<meta name="robots" content="noindex">
<style>
{P}.ct-grain{{display:none}}
{P}.ct-slides--blur{{display:block;z-index:0;filter:none;transform:none}}
/* התמונה לא זזה: הזכוכית והחלק החד חייבים להמשיך זה את זה ברצף (הסקיל מגדיל את התמונה ב-8%) */
{P}:is(.ct-slides--blur,.ct-slides--sharp) .ct-slide{{transform:scale(1.08)!important;transition:opacity 1.8s ease}}
{P}.ct-slides--blur > .ribbed{{opacity:0;transition:opacity 1.8s ease}}
{P}.ct-slides--blur > .ribbed.is-active{{opacity:1}}
{P}.ct-slides--blur .ribbed .ct-slide{{opacity:1;transition:none}}
/* הילה בהירה רק מאחורי הטקסט; שאר הזכוכית נשארת צבעונית */
{P}.ct-hero__glass{{-webkit-backdrop-filter:none;backdrop-filter:none;background:var(--gp-veil)!important}}
html{{--gp-veil:radial-gradient(ellipse 27% 62% at 28.5% 53%,rgba(250,248,244,.78) 35%,rgba(250,248,244,.55) 64%,rgba(250,248,244,0))}}
html.g-clear{{--gp-veil:rgba(255,254,251,.42)}}
html.g-clear .ct-hero .ct-slides--blur .ct-slide{{filter:blur(9px) contrast(.55) brightness(1.25)}}
@media (max-width:1099.98px){{html:not(.g-clear){{--gp-veil:linear-gradient(rgba(250,248,244,.72),rgba(250,248,244,.72) 52%,rgba(250,248,244,.1) 72%)}}}}
@media (min-width:1100px){{{P}.ct-credit{{color:#262924;text-shadow:0 0 6px #faf8f4,0 0 12px #faf8f4,0 0 20px #faf8f4}}}}
{P}.ct-kicker{{color:#3f5a54}}
{P}.ct-title,{P}.ct-hero__lead,{P}.ct-hero__lead p,{P}.ct-hero__btn,{P}.ct-hero__btn *{{color:#262924}}
{P}.ct-hero__btn{{border-color:#262924;background:transparent}}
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
    k = [-1]
    def img(t):
        k[0] += 1
        s = re.sub(r' (srcset|sizes|loading)="[^"]*"', '', t.group(0))
        return re.sub(r'src="[^"]*"', f'src="images/hero/{FILES[k[0]]}"', s)
    return re.sub(r'<img [^>]*>', img, m.group(0))
for n in ('blur', 'sharp'):
    h, c = re.subn(r'<div class="ct-slides ct-slides--' + n + r'"[\s\S]*?</div>', layer, h, count=1)
    assert c == 1
bar = '''<div class="gp" role="group" aria-label="בחירת זכוכית"><button data-g="wide">חריצים רחבים</button><button data-g="thin">חריצים צרים</button><button data-g="clear">שקופה</button></div>
<script src="assets/ribbed-glass.js"></script>
<script>(function(){
var B=[].slice.call(document.querySelectorAll('.gp button')),I=[].slice.call(document.querySelectorAll('.ct-slides--blur img'));
/* rib = רוחב חריץ בפיקסלים [מחשב, טלפון] */
var G={wide:{rib:[46,26],strength:1.25,frost:.06},thin:{rib:[28,17],strength:1.25,frost:.06}},on=false,now;
function set(g){now=g;var act=on?I.map(function(i){return i.closest('.ribbed').classList.contains('is-active')}):I.map(function(i){return i.classList.contains('is-active')});
 if(on)I.forEach(function(i){RibbedGlass.remove(i)});on=false;
 document.documentElement.classList.toggle('g-clear',g==='clear');
 I.forEach(function(i,k){if(g!=='clear'){var W=i.parentElement.clientWidth,o=G[g],b=RibbedGlass.apply(i,{cover:100,hover:'none',ribs:Math.round(W/o.rib[W<1000?1:0]),strength:o.strength,frost:o.frost});b.classList.toggle('is-active',act[k])}i.classList.toggle('is-active',act[k])});
 on=g!=='clear';
 B.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.g===g)});try{history.replaceState(null,'','#'+g)}catch(e){}}
B.forEach(function(b){b.onclick=function(){set(b.dataset.g)}});var h=location.hash.slice(1);set(/^(wide|thin|clear)$/.test(h)?h:'wide');
var w=innerWidth,t;addEventListener('resize',function(){if(innerWidth===w)return;w=innerWidth;clearTimeout(t);t=setTimeout(function(){set(now)},250)});
})()</script>
</body>'''
h = h.replace('</body>', bar, 1)
open('hero-glass.html', 'w', encoding='utf-8', newline='').write(h)
