# עמוד ניסיון: hero-open.html, מסך פתיחה לפי פיגמה (node 122:75): רקע לבן, התמונה נפתחת מתוך TALER ועד תחתית המסך.
# נבנה מתוך hero-taler.html (אותו דף, רק מסך הפתיחה שונה). הרצה: python build/hero-taler.py ואז python build/hero-open.py
import re, json, time
h = open('hero-taler.html', encoding='utf-8').read(); t = json.load(open('build/hero-taler-text.json')); v = format(int(time.time()), 'x')
css = '''<style>
.ct-head{--on-photo:#252923}
html body .ct-head:not(.is-solid):not(.is-open) .ct-head__logo img{filter:none}
html body .ct-head:not(.is-solid) .ct-head__nav a[aria-current="page"],html body .ct-head:not(.is-solid) .ct-head__nav a:hover{text-decoration-color:#b8913f}
/* --s: קנה המידה של פיגמה (רוחב 2188). --line: הקו שבו התמונה נפתחת לכל הרוחב. --pw: רוחב התמונה */
@media (min-width:1921px){html body{overflow-x:clip}html body .ct-page{overflow:visible}}
.th{background:#fff;color:#252923;
 --s:min(calc(100cqw/2188),calc((100cqh - var(--head-h))/940));
 --line:max(min(calc(830*var(--s)),calc(100cqh - 260*var(--s))),calc(var(--head-h) + 690*var(--s)));
 --ww:calc(2091.34*var(--s));--pw:max(100cqw,calc((100cqh - var(--line))*1.81))}
.th::after{display:none}
.th__in,.th__open{position:absolute;inset:0;width:auto;height:auto;transform:none}
.th__open{-webkit-mask:url(images/hero/taler/taler.svg) calc(50cqw - var(--ww)/2) calc(var(--line) - 416*var(--s))/var(--ww) calc(479*var(--s)) no-repeat,linear-gradient(transparent var(--line),#000 var(--line));mask:url(images/hero/taler/taler.svg) calc(50cqw - var(--ww)/2) calc(var(--line) - 416*var(--s))/var(--ww) calc(479*var(--s)) no-repeat,linear-gradient(transparent var(--line),#000 var(--line))}
.th .th__pic{position:absolute;left:50%;top:calc(var(--line) - var(--pw)*.5607);width:var(--pw);max-width:none;height:calc(var(--pw)*1.1137);transform:translateX(-50%)}
.th__line{position:absolute;left:0;top:var(--line);width:1px;height:1px}
.th.is-gl .th__open{opacity:0;transition:opacity .01s .8s}
.th .th__word{left:calc(50cqw - var(--ww)/2);top:calc(var(--line) - 416*var(--s));width:var(--ww);height:calc(479*var(--s));background:none;-webkit-mask:none;mask:none;filter:none}
.th .th__in > svg{left:50%;transform:translateX(-50%)}
.th .th__kicker{top:calc(var(--line) - 670*var(--s));width:calc(845*var(--s))}
.th .th__title{left:50%;top:calc(var(--line) - 549*var(--s));transform:translate(-50%,-50%);font:400 calc(110*var(--s))/1 Axioma,sans-serif;font-synthesis:none;color:#535353}
.th .th__in svg.th__kicker path{fill:#252923}
/* הטקסט הרץ: אותו פונט וגודל כמו בשאר האתר (--fs-4) */
html body .ct-page .th .th__p{display:block;position:absolute;left:50%;top:calc(var(--line) + (100cqh - var(--line))*.51);transform:translate(-50%,-50%);width:max-content;max-width:88cqw;margin:0;font:400 var(--fs-4)/1.35 var(--font);text-align:center;color:#fff;pointer-events:none}
/* הצללה רכה על הרצפה, רק מאחורי הטקסט הלבן */
.th__shade{position:absolute;left:0;right:0;top:var(--line);bottom:0;background:radial-gradient(ellipse max(calc(560*var(--s)),440px) 62% at 50% 54%,rgba(38,32,26,.62),rgba(38,32,26,.5) 45%,rgba(38,32,26,.2) 75%,transparent);-webkit-mask:linear-gradient(transparent,#000 36%);mask:linear-gradient(transparent,#000 36%);pointer-events:none}
@media (max-width:1099.98px) and (orientation:portrait){
 .th{--s:calc(95.6cqw/2091.34);--line:max(41cqh,calc(var(--head-h) + 56cqw))}
 .th .th__in > *{position:absolute}
 .th .th__word{margin:0}
 .th .th__kicker{width:78cqw;top:calc(var(--line) - 416*var(--s) - 27cqw)}
 .th .th__title{margin:0;font-size:10.9cqw;top:calc(var(--line) - 416*var(--s) - 14.6cqw)}
 html body .ct-page .th .th__p{top:calc(var(--line) + (100cqh - var(--line))*.52)}
 .th__p .d{display:none}
 .th__shade{background:linear-gradient(transparent 12%,rgba(38,32,26,.56) 40%,rgba(38,32,26,.56) 66%,rgba(38,32,26,.3))}
}
</style>
</head>'''
sec = f'''<section class="th" id="top" aria-label="פתיחה">
    <div class="th__open" aria-hidden="true"><picture><source media="(min-width:700px)" srcset="images/hero/taler/open.webp?v={v}"><img class="th__pic" src="images/hero/taler/open-m.webp?v={v}" alt="" fetchpriority="high"></picture></div>
    <canvas aria-hidden="true"></canvas><i class="th__line" aria-hidden="true"></i>
    <div class="th__shade" aria-hidden="true"></div>
    <div class="th__in">
      {t['kicker']}
      <div class="th__title" aria-hidden="true">בבית עוצר נשימה</div>
      <div class="th__word" aria-hidden="true"></div>
      <p class="th__p">הגעתם הביתה מעוד יום עבודה?<br>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים <br class="d">בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
    </div>
    <h1 class="ct-vh">להתפנק כל יום מחדש בבית עוצר נשימה. TALER</h1>
  </section>'''
h = h.replace('</head>', css, 1)
h, n = re.subn(r'<section class="th"[\s\S]*?</section>', lambda m: sec, h, count=1); assert n == 1
h, n = re.subn(r'assets/hero-taler\.js\?v=\w+', f'assets/hero-open.js?v={v}', h); assert n == 1
open('hero-open.html', 'w', encoding='utf-8', newline='').write(h)
