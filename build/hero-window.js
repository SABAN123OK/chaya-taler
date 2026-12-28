// סקיצה למסך הפתיחה: רקע מטושטש, לוח זכוכית עם הטקסט, ותמונה חדה במסגרת לבנה שבולטת מתחת לבאנר.
// לוקח את index.html הבנוי ומחליף רק את אזור הפתיחה. הרצה: node build/hero-window.js  → hero-window.html
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const a = src.indexOf('<section class="ct-hero"'), b = src.indexOf('</section>', a) + 10;
if (a < 0 || b < 10) throw new Error('hero not found');

// תמונה, מיקום ברקע, מיקום בחלון החד
const SLIDES = [
  ['images/hero/hero-2.jpg', '50% 60%', '92% 50%', 'סלון ופינת אוכל עם כורסה ירוקה בעיצוב חיה טאלר'],
  ['images/hero/hero-1.webp', '50% 60%', '79% 50%', ''],
  ['images/hero/hero-3.webp', '50% 60%', '56% 50%', ''],
];
const imgs = k => SLIDES.map((s, i) => `<img class="hw-s${i ? '' : ' is-on'}" src="${s[0]}" alt="${k === 2 ? s[3] : ''}" style="object-position:${s[k]}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('');

const hero = `<section class="hw" id="top" aria-label="פתיחה">
    <div class="hw-bg" aria-hidden="true">${imgs(1)}</div>
    <div class="hw-grid">
      <figure class="hw-win" data-intro style="--d:.9s"><div class="hw-win__in">${imgs(2)}</div></figure>
      <div class="hw-panel" data-intro style="--d:1.15s">
        <p class="hw-kick">להתפנק כל יום מחדש</p>
        <h1 class="hw-title">בבית עוצר נשימה</h1>
        <div class="hw-lead">
          <p>הגעתם הביתה מעוד יום עבודה?</p>
          <p>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
        </div>
        <a class="ct-btn ct-btn--solid" href="projects.html"><span class="ct-btn__label">בתים עוצרים נשימה</span><svg class="ct-btn__arrow" viewBox="0 0 40 16" aria-hidden="true"><path d="M40 8H2M9 1L2 8l7 7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></a>
      </div>
      <p class="hw-credit" dir="ltr">Architecture and Design by Chaya Taler</p>
    </div>
  </section>`;

const css = `<style>
.hw{--full:calc(50% - (100vw - var(--sbw,0px))/2);--drop:clamp(64px,7vw,130px);--hd:calc(max(48px,3vw) + 10px);--h:clamp(500px,calc(100svh - var(--hd) - var(--drop) - 34px),900px);position:relative;margin-top:var(--hd);margin-inline:var(--full);margin-bottom:clamp(40px,4vw,80px)}
.hw-bg{position:absolute;inset:0 0 auto;height:var(--h);overflow:hidden;background:#b9b2a8}
.hw-bg img{position:absolute;inset:-5%;width:110%;height:110%;object-fit:cover;filter:blur(6px) brightness(.86) saturate(1.15)}
.hw-s{opacity:0;transition:opacity 1.6s ease}.hw-s.is-on{opacity:1}
.hw-grid{position:relative;display:grid;grid-template-columns:minmax(0,37fr) minmax(0,46fr);justify-content:center;column-gap:7vw;padding-inline:8vw;grid-template-rows:var(--h) var(--drop)}
.hw-win{grid-column:1;grid-row:1/3;margin:clamp(28px,3.2vw,60px) 0 0;background:#fff;padding:clamp(8px,.75vw,14px);box-shadow:0 26px 60px -18px rgba(38,41,36,.45);width:min(100%,calc((var(--h) + var(--drop)) * .72));justify-self:end}
.hw-win__in{position:relative;height:100%;overflow:hidden}
.hw-win img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hw-panel{grid-column:2;grid-row:1;align-self:center;box-sizing:border-box;padding:clamp(28px,3vw,58px) clamp(26px,3.2vw,62px);color:#262924;
  background:linear-gradient(135deg,rgba(255,255,255,.66),rgba(255,255,255,.42));backdrop-filter:blur(16px) saturate(1.35);-webkit-backdrop-filter:blur(16px) saturate(1.35);
  border:1px solid rgba(255,255,255,.65);box-shadow:0 24px 60px -24px rgba(38,41,36,.4),inset 0 1px 0 rgba(255,255,255,.8)}
.hw-panel p{margin:0}
.hw .ct-btn{padding-block:15px;min-height:0;height:auto}
.hw .hw-kick{font-family:"Axioma","Plinko FS",sans-serif;font-size:clamp(20px,1.9vw,36px);line-height:1.2;color:#48605a}
.hw .hw-title{margin:.12em 0 .3em;font-family:"Axioma","Plinko FS",sans-serif;font-synthesis:none;font-weight:400;font-size:clamp(46px,6vw,116px);line-height:.94;color:#262924;text-wrap:balance}
.hw-lead{font-size:20px;line-height:1.35;max-width:27em;margin-bottom:clamp(22px,2vw,36px)}
.hw-credit{grid-column:2;grid-row:2;align-self:center;margin:0;text-align:right;font-family:var(--font);font-size:20px;letter-spacing:.1em;color:#5b5b5b}
@media(max-width:1099px){
  .hw{--hd:66px;--h:clamp(430px,62svh,600px)}
  .hw-grid{display:block;padding:20px 20px 0}
  .hw-win{width:auto;justify-self:stretch;margin:0 6vw;height:calc(var(--h) - 90px)}
  .hw-panel{position:relative;margin-top:-90px;padding:26px 22px 28px;background:linear-gradient(135deg,rgba(255,255,255,.82),rgba(255,255,255,.66))}
  .hw-credit{text-align:center;font-size:16px;letter-spacing:.06em;margin-top:22px}
}
@media(prefers-reduced-motion:reduce){.hw-s{transition:none}}
</style>`;
const js = `<script>
(function(){ // חילוף תמונות: הרקע והחלון מתחלפים יחד
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]static\\b/.test(location.search))return;
  var g=[].map.call(document.querySelectorAll('.hw-bg,.hw-win__in'),function(e){return e.children}),i=0,n=g[0].length;
  setInterval(function(){if(document.hidden)return;g.forEach(function(c){c[i].classList.remove('is-on');c[(i+1)%n].classList.add('is-on')});i=(i+1)%n},6500);
})();
</script>`;
let out = src.slice(0, a) + hero + src.slice(b);
out = out.replace('</head>', css + '\n</head>').replace('</body>', js + '\n</body>');
if (!/name="robots" content="noindex/.test(out)) out = out.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">');
fs.writeFileSync(path.join(ROOT, 'hero-window.html'), out);
console.log('hero-window.html');
