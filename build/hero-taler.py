# עמוד ניסיון: hero-taler.html, מסך הפתיחה לפי פיגמה (node 109:2). הרצה אחרי build-site.js: python build/hero-taler.py
# הטקסטים הם קווי מתאר מפיגמה (פונט Discovery, רישיון דסקטופ בלבד, ולכן קובץ הפונט לא עולה לאתר).
import re, json, time
h = open('index.html', encoding='utf-8').read(); t = json.load(open('build/hero-taler-text.json')); v = format(int(time.time()), 'x')
css = '''<meta name="robots" content="noindex">
<style>
.ct-loader{display:none!important}
.ct-head{--on-photo:#fff;--drawer-bg:rgba(246,248,247,.84)}
html:has(.ct-head.is-open){--sbw:0px!important}
/* הדר שקוף מעל התמונה בראש העמוד; מתמלא בלבן בגלילה (is-solid מ-nav.js) או כשהתפריט פתוח. שאר העמודים: ct-head--solid, תמיד לבן */
html body .ct-head:not(.is-solid):not(.is-open){background:transparent;box-shadow:none}
html body .ct-head.is-solid{background:#fff}
@media (min-width:1100px){html body .ct-head:not(.is-solid) .ct-head__nav a{color:var(--on-photo)}
html body .ct-head:not(.is-solid) .ct-head__nav a[aria-current="page"],html body .ct-head:not(.is-solid) .ct-head__nav a:hover{color:var(--on-photo);text-decoration:underline;text-decoration-color:#e2c27f;text-decoration-thickness:2px;text-underline-offset:8px}}
html body .ct-head:not(.is-solid):not(.is-open) .ct-head__toggle{color:var(--on-photo)}
html body .ct-head:not(.is-solid):not(.is-open) .ct-head__logo img{filter:brightness(0) invert(1)}
.th::after{content:"";position:absolute;inset:0 0 auto;height:calc(var(--head-h)*1.9);background:linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.22) 45%,transparent);pointer-events:none}
.th{position:relative;margin-top:0;margin-inline:calc(50% - (100vw - var(--sbw,0px))/2);height:100svh;overflow:hidden;background:#24241f;color:#fff;container-type:size;touch-action:pan-y;isolation:isolate}
.th__in{--s:min(calc(100cqw/2188),calc((100cqh - var(--head-h))/1060));position:absolute;left:50%;top:calc(50% + var(--head-h)/2);width:calc(2188*var(--s));height:calc(1263*var(--s));transform:translate(-50%,-50.5%)}
.th__bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.36) contrast(1.15)}
/* מצב חלק: רקע ירוק כהה, התמונה רק באותיות ובבועה. לחזרה לתמונה ברקע: להסיר data-bg="green" (או לפתוח עם ?bg=photo) */
.th[data-bg="green"]{background:#4f6a64}.th[data-bg="green"] .th__bg{display:none}.th[data-bg="green"]::after{display:none}
.th canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .8s}
.th.is-gl canvas{opacity:1}
.th svg,.th__word,.th__title{position:absolute;display:block;pointer-events:none}
.th__word{left:calc(48*var(--s));top:calc(408*var(--s));width:calc(2091.34*var(--s));height:calc(479*var(--s));background:url(images/hero/taler/stairs.webp) 50% 50%/cover;filter:brightness(1.25);-webkit-mask:url(images/hero/taler/taler.svg) 0 0/100% 100%;mask:url(images/hero/taler/taler.svg) 0 0/100% 100%}
.th.is-gl .th__word{opacity:0;transition:opacity .01s .8s}
.th__kicker{left:calc(675.2*var(--s));top:calc(203.4*var(--s));width:calc(840*var(--s))}
.th__title{left:calc(1096*var(--s));top:calc(318*var(--s));transform:translate(-50%,-50%);font:400 calc(103*var(--s))/1 Axioma,sans-serif;white-space:nowrap;color:#fff}
.th__lead{left:calc(778.2*var(--s));top:calc(1000*var(--s));width:calc(656*var(--s))}
.th__p{display:none}
.th__seal{--d:clamp(112px,21cqh,178px);position:absolute;left:2.5cqw;bottom:clamp(12px,2.4cqh,24px);width:var(--d);height:var(--d);color:#fff;pointer-events:none;z-index:2}
.th .th__seal .ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;animation:th-turn 48s linear infinite}
.th__seal text{font:500 14px var(--font);fill:currentColor}
.th__seal circle{fill:#e2c27f}
.th .th__in svg path{fill:#fff}
.th__seal.is-off .ring{animation-play-state:paused}
@keyframes th-turn{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.th .th__seal .ring{animation:none}}
.th__pause{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;padding:8px;pointer-events:auto;transition:background .3s}
.th__home{position:absolute;right:2.5cqw;bottom:calc(clamp(12px,2.4cqh,24px) + clamp(112px,21cqh,178px)/2);transform:translateY(50%);direction:ltr;white-space:nowrap;font:500 20px/1 var(--font);letter-spacing:.34em;margin-right:-.34em;color:#fff;pointer-events:none;z-index:2}
.th__pause[hidden]{display:none}
.th .th__pause svg{position:static;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.th__pause .b,.th__pause.is-off .a{display:none}.th__pause.is-off .b{display:block}
.th__pause:hover{background:rgba(255,255,255,.2)}.th__pause:focus-visible{outline:2px solid #fff;outline-offset:3px}
.ct-wide .ct-wide__gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.ct-wide.is-gl .ct-wide__glass,.ct-wide.is-gl .ct-wide__img{visibility:hidden}
.ct-wide{touch-action:pan-y}
html body .ct-page:has(:is(.ct-projs .ct-proj__img,.ct-cta2__block):hover) :is(.ct-cursor-ring,.ct-cursor){opacity:0}
.ct-cta2__block > .ct-bubble{z-index:1}
.ct-bubble{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
@media (hover:hover){html body .ct-page .ct-projs .ct-proj:hover .ct-proj__img::before{background:none}}
@media (max-width:1099.98px){
 .th__home{font-size:14px;right:6cqw}
 .th__in{inset:var(--head-h) 0 0;width:auto;height:auto;transform:none;display:flex;flex-direction:column;align-items:center;justify-content:center}
 .th .th__in > *{position:relative;left:auto;top:auto}
 .th__kicker{width:78cqw}.th__title{transform:none;font-size:11.2cqw;margin-top:3cqw}
 .th__word{width:95.6cqw;height:21.9cqw;margin:11cqw 0}
 .th .th__lead{display:none}.th__p{display:block;width:88cqw;text-align:center;font-size:20px;line-height:1.3;color:#fff;pointer-events:none}
}
</style>
</head>'''
ph = lambda m: ' '.join(f'images/hero/taler/{n}{m}.webp?v={v}' for n in ('stairs', 'salon'))   # סדר התמונות במצגת
sec = f'''<section class="th" id="top" aria-label="פתיחה" data-bg="green" data-photos="{ph("")}" data-photos-m="{ph("-m")}">
    <picture><source media="(min-width:800px)" srcset="{ph("").split()[0]}"><img class="th__bg" src="{ph("-m").split()[0]}" alt=""></picture>
    <script>if(/bg=photo/.test(location.search))document.querySelector('.th').removeAttribute('data-bg')</script>
    <canvas aria-hidden="true"></canvas>
    <div class="th__in">
      {t['kicker']}
      <div class="th__title" aria-hidden="true">בבית עוצר נשימה</div>
      <div class="th__word" aria-hidden="true"></div>
      {t['lead']}
      <p class="th__p" aria-hidden="true">הגעתם הביתה מעוד יום עבודה?<br>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
    </div>
    <div class="th__home" lang="en">WELCOME HOME</div>
    <div class="th__seal" lang="en">
      <svg class="ring" viewBox="0 0 160 160" role="img" aria-label="Architecture and Design by Chaya Taler"><path id="th-ring" d="M80 80m-66 0a66 66 0 1 1 132 0a66 66 0 1 1-132 0" fill="none"/>
        <text direction="ltr" textLength="219" lengthAdjust="spacing"><textPath href="#th-ring" startOffset="10" textLength="219" lengthAdjust="spacing">ARCHITECTURE AND DESIGN</textPath></text>
        <text direction="ltr" textLength="145" lengthAdjust="spacing"><textPath href="#th-ring" startOffset="255" textLength="145" lengthAdjust="spacing">BY CHAYA TALER</textPath></text>
        <circle cx="141.0" cy="115.3" r="2.6"/><circle cx="9.5" cy="82.5" r="2.6"/></svg>
    <button class="th__pause" type="button" hidden aria-label="עצירת התמונות המתחלפות"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M9 7v10M15 7v10"/><path class="b" d="M9 6.5v11l8.5-5.5z"/></svg></button>
    </div>
    <h1 class="ct-vh">להתפנק כל יום מחדש בבית עוצר נשימה. TALER</h1>
    <p class="ct-vh">הגעתם הביתה מעוד יום עבודה? מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
  </section>'''
h = h.replace('</head>', css, 1)
h, n = re.subn(r'<section class="ct-hero"[\s\S]*?</section>', lambda m: sec, h, count=1); assert n == 1
h = h.replace('</body>', f'<script src="assets/hero-taler-field.js?v={v}"></script>\n<script src="assets/hero-taler.js?v={v}"></script>\n<script src="assets/glass-panel.js?v={v}"></script>\n<script src="assets/glass-bubble.js?v={v}"></script>\n</body>', 1)
open('hero-taler.html', 'w', encoding='utf-8', newline='').write(h)
