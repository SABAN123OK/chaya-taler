# עמוד ניסיון רביעי: hero-words.html. רקע לבן, "בבית עוצר נשימה" בענק (70% מרוחב המסך) ובועת זכוכית שפועלת כל הזמן.
# נבנה מתוך hero-taler.html. הרצה: python build/hero-taler.py ואז python build/hero-words.py
import re, json, time
h = open('hero-taler.html', encoding='utf-8').read(); t = json.load(open('build/hero-taler-text.json')); v = format(int(time.time()), 'x')
css = '''<style>
/* מסך הפתיחה ננעץ בזמן שהבועות נפתחות, ואז העמוד ממשיך */
html body .ct-page{overflow:clip}
.th-pin.is-live{height:340svh}
.th-pin.is-live .th{position:sticky;top:0;height:100lvh}
/* בטלפון: התמונות ממלאות גם כששורת הכתובת נעלמת, והכיתובים נשארים במרכז המסך הנראה */
.th-pin.is-live .th .th__in{bottom:auto;height:100svh}
.th-pin.is-live .th .th__pause{bottom:calc(20px + 100lvh - 100svh)}
@media (max-width:1099.98px){.th-pin.is-live{height:290svh}}
.ct-head{transition:background-color .4s ease,box-shadow .4s ease,padding .4s ease,translate .5s cubic-bezier(.3,.7,.2,1)!important}
html.is-homes .ct-head:not(.is-open):not(:focus-within){translate:0 -110%}
.th__pause.is-away{opacity:0;pointer-events:none}
@media (min-width:1921px){html body{overflow-x:clip}html body .ct-page{overflow:visible}}
.ct-head{--on-photo:#3e3e3e}
html body .ct-head:not(.is-solid):not(.is-open) .ct-head__logo img{filter:none}
html body .ct-head:not(.is-solid) .ct-head__nav a[aria-current="page"],html body .ct-head:not(.is-solid) .ct-head__nav a:hover{text-decoration-color:#b8913f}
/* רקע לבן, טקסטים באפור כהה, ו"להתפנק" בירוק המותג */
.th{background:#fff;color:#3e3e3e;--fs:min(9.11cqw,25cqh)}
.th::after{display:none}
/* שלושת הכיתובים כקבוצה אחת, במרכז גובה המסך */
.th .th__in{inset:0;width:auto;height:auto;transform:none;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.th canvas{transition:none}
.th .th__in > *{position:static;transform:none;transition:opacity .9s ease,translate 1.1s cubic-bezier(.2,.7,.2,1)}
/* רגע הפתיחה: הכיתובים מחכים שהתמונה תתכווץ לבועה */
.th .th__title{transition-delay:.12s}.th .th__p{transition-delay:.26s}
.th.is-intro .th__in > *{opacity:0;translate:0 18px;transition:none}
.th__pause{transition:opacity .6s}.th.is-intro .th__pause{opacity:0}
.th .th__kicker{width:calc(var(--fs)*4.3);height:auto;color:#4f6a64}
.th .th__in svg path{fill:currentColor}
.th .th__title{font:400 var(--fs)/.98 Axioma,sans-serif;font-synthesis:none;color:#3e3e3e;text-align:center;margin:calc(var(--fs)*.02) 0 calc(var(--fs)*.06)}
html body .ct-page .th .th__p{display:block;width:max-content;max-width:88cqw;margin:0;font:400 var(--fs-4)/1.35 var(--font);text-align:center;color:#3e3e3e}
.th .th__pause{left:2.5cqw;top:auto;bottom:20px;margin:0;color:#3e3e3e;z-index:2}
.th .th__pause:focus-visible{outline-color:#3e3e3e}
@media (max-width:1099.98px) and (orientation:portrait){
 .th{--fs:min(18.4cqw,15cqh)}
 .th .th__title span{display:block}
 .th .th__kicker{width:78cqw}
 .th .th__title{margin:calc(var(--fs)*.12) 0 calc(var(--fs)*.14)}
 .th__p .d{display:none}
}
</style>
</head>'''
sec = f'''<div class="th-pin">
  <section class="th" id="top" aria-label="פתיחה" data-photo="images/hero/taler/house.webp?v={v}" data-photo-m="images/hero/taler/house-m.webp?v={v}" {' '.join(f'data-home{i}="images/hero/taler/home-{i}.webp?v={v}"' for i in range(1,5))}>
    <script>(function(){{var h=document.querySelector('.th'),n=performance.getEntriesByType('navigation')[0]||{{}},r=document.referrer;
      if(matchMedia('(prefers-reduced-motion:reduce)').matches||!window.WebGL2RenderingContext)return; h.parentNode.classList.add('is-live');
      if(scrollY>40||location.hash||n.type==='back_forward'||(n.type!=='reload'&&r&&r.indexOf(location.origin)===0))return;
      h.classList.add('is-intro');setTimeout(function(){{h.classList.remove('is-intro')}},5000)}})()</script>
    <canvas aria-hidden="true"></canvas>
    <div class="th__in">
      {t['kicker']}
      <div class="th__title" aria-hidden="true"><span>בבית עוצר</span> <span>נשימה</span></div>
      <p class="th__p">הגעתם הביתה מעוד יום עבודה?<br>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים <br class="d">בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
    </div>
    <button class="th__pause" type="button" hidden aria-label="עצירת תנועת הבועה"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M9 7v10M15 7v10"/><path class="b" d="M9 6.5v11l8.5-5.5z"/></svg></button>
    <h1 class="ct-vh">להתפנק כל יום מחדש בבית עוצר נשימה. TALER</h1>
  </section>
  </div>'''
pre = ''.join(f'<link rel="preload" as="image" fetchpriority="high" href="images/hero/taler/house{x}.webp?v={v}" media="({m})">\n' for x, m in (('', 'min-width:800px'), ('-m', 'max-width:799.98px')))
h = h.replace('</head>', pre + css, 1)
h, n = re.subn(r'<section class="th"[\s\S]*?</section>', lambda m: sec, h, count=1); assert n == 1
h, n = re.subn(r'<script src="assets/hero-taler-field\.js\?v=\w+"></script>\n', '', h); assert n == 1
h, n = re.subn(r'assets/hero-taler\.js\?v=\w+', f'assets/hero-words.js?v={v}', h); assert n == 1
open('hero-words.html', 'w', encoding='utf-8', newline='').write(h)
