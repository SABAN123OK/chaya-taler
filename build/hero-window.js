// סקיצה למסך הפתיחה: צילום אחד מקצה לקצה. הכול מטושטש, ורק בתוך המסגרת הלבנה הוא בפוקוס (אותה תמונה, אותו מיקום בדיוק).
// לוקח את index.html הבנוי ומחליף רק את אזור הפתיחה. הרצה: node build/hero-window.js  → hero-window.html
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const a = src.indexOf('<section class="ct-hero"'), b = src.indexOf('</section>', a) + 10;
if (a < 0 || b < 10) throw new Error('hero not found');

const pic = alt => `<img src="images/hero/room-2400.webp" srcset="images/hero/room-1400.webp 1400w, images/hero/room-2400.webp 2400w" sizes="(max-width:1099px) 220vw, 100vw" alt="${alt}" fetchpriority="high">`;
const ic = d => `<svg viewBox="0 0 56 56" aria-hidden="true">${d}</svg>`;
const LINKS = [
  ['projects.html', 'הפרויקטים', 'בתים ומשרדים שתכננו ועיצבנו', ic('<path d="M7 27 28 9l21 18M12 23v25h32V23M23 48V34h10v14"/>')],
  ['about.html', 'נעים להכיר', 'חיה טאלר והדרך שלה', ic('<path d="M10 46 38 18l6 6-28 28H10zM33 23l6 6M8 30V8h22M14 8v5M20 8v5M8 14h5M8 20h5"/>')],
  ['testimonials.html', 'לקוחות מספרים', 'במילים שלהם', ic('<path d="M8 10h40v28H27l-10 9v-9H8zM17 20h22M17 28h14"/>')],
  ['questionnaire.html', 'שאלון התאמה', 'כמה שאלות קצרות על הבית שלכם', ic('<path d="M13 10h30v39H13zM22 6h12v8H22zM19 24l3 3 5-6M31 25h7M19 36l3 3 5-6M31 37h7"/>')],
  ['contact.html', 'רוצים לדבר?', 'המשרד של חיה<br>טלפון: <bdi>052-763-2772</bdi>', ic('<path d="M10 32V27a18 18 0 0 1 36 0v5M10 30h6v13h-6zM40 30h6v13h-6zM43 43c0 5-5 7-11 7"/>')],
];

const hero = `<section class="hx" id="top" aria-label="פתיחה">
    <div class="hx-bg" aria-hidden="true"><div class="hx-pic">${pic('')}</div></div>
    <div class="hx-frame" aria-hidden="true"></div>
    <div class="hx-pic hx-sharp">${pic('סלון עם חלון קשת, כורסה ירוקה ושולחן עץ בעיצוב חיה טאלר')}</div>
    <div class="hx-panel">
      <p class="hx-kick">להתפנק כל יום מחדש</p>
      <h1 class="hx-title">בבית עוצר נשימה</h1>
      <p>הגעתם הביתה מעוד יום עבודה?</p>
      <p>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
      <a class="hx-btn" href="projects.html">בתים עוצרים נשימה</a>
    </div>
  </section>
  <nav class="hx-links" aria-label="קיצורי דרך"><ul>${LINKS.map(l => `<li><a href="${l[0]}">${l[3]}<b>${l[1]}</b><span>${l[2]}</span></a></li>`).join('')}</ul></nav>`;

const css = `<style>
/* --h גובה הבאנר, --d כמה התמונה החדה יורדת מתחתיו, --wt/--wl/--wr מיקום החלון, --b עובי המסגרת */
.hx,.hx-links{margin-inline:calc(50% - (100vw - var(--sbw,0px))/2)}
.hx{--h:clamp(500px,71svh,820px);--d:clamp(38px,2.6vw,60px);--hd:calc(max(48px,3vw) + 10px);--wt:calc(var(--hd) + 26px);--wl:53.5%;--wr:28.5%;--b:max(8px,.55vw);position:relative;direction:ltr;height:calc(var(--h) + var(--d))}
.hx-bg{position:absolute;inset:0 0 auto;height:var(--h);overflow:hidden;background:#5d5a4c}
.hx-pic{position:absolute;inset:0 0 auto;height:calc(var(--h) + var(--d))}
.hx-pic img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.hx-bg img{filter:blur(8px) brightness(.88)}
.hx-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(30,33,29,.5),rgba(30,33,29,0) 24%)}
.hx-sharp{clip-path:inset(var(--wt) var(--wr) 0 var(--wl))}
.hx-frame{position:absolute;top:calc(var(--wt) - var(--b));bottom:0;left:calc(var(--wl) - var(--b));right:calc(var(--wr) - var(--b));background:#fff}
.hx-panel{position:absolute;direction:rtl;left:11%;width:clamp(390px,28vw,560px);top:calc((var(--hd) + var(--h))/2);transform:translateY(-50%);box-sizing:border-box;padding:clamp(24px,2.1vw,42px) clamp(26px,2.2vw,44px) clamp(28px,2.4vw,46px);border-radius:5px;
  background:rgba(238,243,241,.76);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2);color:#262924}
.hx-panel p{margin:0;font-size:20px;line-height:1.32}
.hx-panel .hx-kick{font-family:"Axioma","Plinko FS",sans-serif;font-size:clamp(20px,1.6vw,30px);color:#3f5750}
.ct-page .hx-title{margin:.1em 0 .32em;font-family:"Axioma","Plinko FS",sans-serif;font-synthesis:none;font-weight:400;font-size:clamp(50px,4.5vw,88px);line-height:.96;color:#262924}
.hx-btn{display:inline-block;margin-top:clamp(18px,1.6vw,30px);padding:13px 30px 14px;border-radius:3px;background:#4f6a64;color:#fff;font-size:20px;font-weight:700;line-height:1.2;text-decoration:none;transition:background-color .3s}
.hx-btn:hover{background:#262924}
.hx-links{padding:clamp(18px,1.6vw,32px) 11% 0;margin-bottom:clamp(60px,6vw,120px);background:#fff}
.hx-links ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,1fr);gap:0}
.hx-links a{display:block;box-sizing:border-box;height:100%;padding:16px 12px 22px;text-align:center;text-decoration:none;color:#5b5b5b;font-size:20px;line-height:1.25;transition:background-color .3s}
.hx-links a:hover{background:#f3f5f4}
.hx-links li:last-child a{background:#eef3f0}
.hx-links svg{display:block;width:clamp(48px,3.4vw,64px);margin:0 auto 12px;fill:none;stroke:#79938d;stroke-width:1.2;stroke-linejoin:round;stroke-linecap:round}
.hx-links b{display:block;font-weight:700;color:#262924;margin-bottom:4px}
.hx-links span{display:block;text-wrap:balance}
/* התפריט יושב על התמונה, ובגלילה חוזר לפס הלבן הרגיל */
html body:not(.hx-down) .ct-head:not(.is-open){background:transparent;box-shadow:none;border-color:transparent}
body:not(.hx-down) .ct-head .ct-head__logo img{filter:brightness(0) invert(1)}
@media(min-width:1100px){html body:not(.hx-down) .ct-head .ct-head__nav a,html body:not(.hx-down) .ct-head .ct-head__nav a[aria-current="page"]{color:#fff!important}}
.ct-head{transition:background-color .3s}
.ct-motion .hx-sharp,.ct-motion .hx-frame,.ct-motion .hx-panel{opacity:0;transition:opacity 1.2s ease .7s}
.ct-motion .hx-panel{transition-delay:1.1s}
.ct-motion .is-loaded .hx-sharp,.ct-motion .is-loaded .hx-frame,.ct-motion .is-loaded .hx-panel{opacity:1}
@media(max-width:1099px){
  .hx{--h:clamp(400px,58svh,540px);--d:0px;--hd:66px;--wt:88px;--wl:11%;--wr:11%;--b:8px;height:auto;padding-top:calc(var(--h) - 76px)}
  .hx-pic img{object-position:72% 50%}
  .hx-frame{bottom:auto;height:calc(var(--h) - var(--wt) + var(--b))}
  .hx-panel{position:relative;left:auto;top:auto;transform:none;width:auto;margin:0 16px;padding:22px 22px 26px;background:rgba(238,243,241,.84)}
  .ct-page .hx-title{font-size:clamp(44px,13vw,64px)}
  .hx-links{padding-inline:16px}.hx-links ul{grid-template-columns:1fr 1fr;gap:6px}.hx-links li:last-child{grid-column:1/-1}
  body:not(.hx-down) .ct-head:not(.is-open) .ct-head__toggle span{background:#fff}
}
</style>`;
const js = `<script>
(function(){var f=function(){document.body.classList.toggle('hx-down',scrollY>40)};addEventListener('scroll',f,{passive:true});f()})();
</script>`;
let out = src.slice(0, a) + hero + src.slice(b);
out = out.replace('</head>', css + '\n</head>').replace('</body>', js + '\n</body>');
if (!/name="robots" content="noindex/.test(out)) out = out.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">');
fs.writeFileSync(path.join(ROOT, 'hero-window.html'), out);
console.log('hero-window.html');
