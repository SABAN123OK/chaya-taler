# עמוד ניסיון: hero-taler.html, מסך הפתיחה לפי פיגמה (node 109:2). הרצה אחרי build-site.js: python build/hero-taler.py
# הטקסטים הם קווי מתאר מפיגמה (פונט Discovery, רישיון דסקטופ בלבד, ולכן קובץ הפונט לא עולה לאתר).
import re, json, time
h = open('index.html', encoding='utf-8').read(); t = json.load(open('build/hero-taler-text.json')); v = format(int(time.time()), 'x')
css = '''<meta name="robots" content="noindex">
<style>
.ct-loader{display:none!important}
.th{position:relative;margin-top:var(--head-h);margin-inline:calc(50% - (100vw - var(--sbw,0px))/2);height:calc(100svh - var(--head-h));overflow:hidden;background:#fff;container-type:size;touch-action:pan-y;isolation:isolate}
.th__in{--s:min(calc(100cqw/2188),calc(100cqh/1060));position:absolute;left:50%;top:50%;width:calc(2188*var(--s));height:calc(1263*var(--s));transform:translate(-50%,-50.5%)}
.th__bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.1}
.th canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .8s}
.th.is-gl canvas{opacity:1}
.th svg,.th__word,.th__title{position:absolute;display:block;pointer-events:none}
.th__word{left:calc(48*var(--s));top:calc(408*var(--s));width:calc(2091.34*var(--s));height:calc(479*var(--s));background:url(images/hero/taler/kitchen.webp) 50% 50%/cover;opacity:.7;-webkit-mask:url(images/hero/taler/taler.svg) 0 0/100% 100%;mask:url(images/hero/taler/taler.svg) 0 0/100% 100%}
.th.is-gl .th__word{opacity:0;transition:opacity .01s .8s}
.th__kicker{left:calc(675.2*var(--s));top:calc(203.4*var(--s));width:calc(840*var(--s))}
.th__title{left:calc(1096*var(--s));top:calc(318*var(--s));transform:translate(-50%,-50%);font:400 calc(103*var(--s))/1 Axioma,sans-serif;white-space:nowrap;color:#535353}
.th__lead{left:calc(778.2*var(--s));top:calc(1000*var(--s));width:calc(656*var(--s))}
.th__p{display:none}
@media (max-width:1099.98px){
 .th__in{inset:0;width:auto;height:auto;transform:none;display:flex;flex-direction:column;align-items:center;justify-content:center}
 .th .th__in > *{position:relative;left:auto;top:auto}
 .th__kicker{width:78cqw}.th__title{transform:none;font-size:11.2cqw;margin-top:3cqw}
 .th__word{width:95.6cqw;height:21.9cqw;margin:11cqw 0}
 .th .th__lead{display:none}.th__p{display:block;width:88cqw;text-align:center;font-size:20px;line-height:1.3;color:#252923;pointer-events:none}
}
</style>
</head>'''
sec = f'''<section class="th" id="top" aria-label="פתיחה" data-photo="images/hero/taler/kitchen.webp" data-photo-m="images/hero/taler/kitchen-m.webp">
    <img class="th__bg" src="images/hero/taler/kitchen-m.webp" alt="">
    <canvas aria-hidden="true"></canvas>
    <div class="th__in">
      {t['kicker']}
      <div class="th__title" aria-hidden="true">בבית עוצר נשימה</div>
      <div class="th__word" aria-hidden="true"></div>
      {t['lead']}
      <p class="th__p" aria-hidden="true">הגעתם הביתה מעוד יום עבודה?<br>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
    </div>
    <h1 class="ct-vh">להתפנק כל יום מחדש בבית עוצר נשימה. TALER</h1>
    <p class="ct-vh">הגעתם הביתה מעוד יום עבודה? מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
  </section>'''
h = h.replace('</head>', css, 1)
h, n = re.subn(r'<section class="ct-hero"[\s\S]*?</section>', lambda m: sec, h, count=1); assert n == 1
h = h.replace('</body>', f'<script src="assets/hero-taler-field.js?v={v}"></script>\n<script src="assets/hero-taler.js?v={v}"></script>\n</body>', 1)
open('hero-taler.html', 'w', encoding='utf-8', newline='').write(h)
