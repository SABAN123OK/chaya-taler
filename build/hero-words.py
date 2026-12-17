# עמוד ניסיון רביעי: hero-words.html. רקע ירוק חלק, "בבית עוצר נשימה" בענק (70% מרוחב המסך) ובועת זכוכית שפועלת כל הזמן.
# נבנה מתוך hero-taler.html. הרצה: python build/hero-taler.py ואז python build/hero-words.py
import re, json, time
h = open('hero-taler.html', encoding='utf-8').read(); t = json.load(open('build/hero-taler-text.json')); v = format(int(time.time()), 'x')
css = '''<style>
@media (min-width:1921px){html body{overflow-x:clip}html body .ct-page{overflow:visible}}
.th{background:#4f6a64;color:#fff;--fs:min(9.11cqw,25cqh);--mid:49cqh}
.th::after{display:none}
.th .th__in{inset:0;width:auto;height:auto;transform:none;display:block;pointer-events:none}
.th canvas{transition:none}
.th.is-gl .th__in{opacity:0}
.th .th__in > *{position:absolute;left:50%;top:auto;margin:0}
.th .th__title{top:var(--mid);transform:translate(-50%,-50%);font:400 var(--fs)/1 Axioma,sans-serif;font-synthesis:none;color:#fff;text-align:center}
.th .th__kicker{width:calc(var(--fs)*4.3);top:calc(var(--mid) - var(--fs)*1.03);transform:translateX(-50%)}
html body .ct-page .th .th__p{display:block;top:81cqh;transform:translate(-50%,-50%);width:max-content;max-width:88cqw;font:400 var(--fs-4)/1.35 var(--font);text-align:center;color:#fff}
.th .th__pause{left:2.5cqw;top:auto;bottom:20px;margin:0;color:#fff;z-index:2}
@media (max-width:1099.98px) and (orientation:portrait){
 .th{--fs:min(18.4cqw,15cqh);--mid:45cqh}
 .th .th__title span{display:block}
 .th .th__title{line-height:.98}
 .th .th__kicker{width:78cqw;top:calc(var(--mid) - var(--fs)*1.02 - 10cqw)}
 html body .ct-page .th .th__p{top:76cqh}
 .th__p .d{display:none}
}
</style>
</head>'''
sec = f'''<section class="th" id="top" aria-label="פתיחה" data-photo="images/hero/taler/house.webp?v={v}" data-photo-m="images/hero/taler/house-m.webp?v={v}">
    <canvas aria-hidden="true"></canvas>
    <div class="th__in">
      {t['kicker']}
      <div class="th__title" aria-hidden="true"><span>בבית עוצר</span> <span>נשימה</span></div>
      <p class="th__p">הגעתם הביתה מעוד יום עבודה?<br>מגיע לכם להרגיש מה קורה כשטעם ועיצוב מהפנט נפגשים <br class="d">בתכנון ארכיטקטוני מדויק ופיקוח בשטח.</p>
    </div>
    <button class="th__pause" type="button" hidden aria-label="עצירת תנועת הבועה"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M9 7v10M15 7v10"/><path class="b" d="M9 6.5v11l8.5-5.5z"/></svg></button>
    <h1 class="ct-vh">להתפנק כל יום מחדש בבית עוצר נשימה. TALER</h1>
  </section>'''
h = h.replace('</head>', css, 1)
h, n = re.subn(r'<section class="th"[\s\S]*?</section>', lambda m: sec, h, count=1); assert n == 1
h, n = re.subn(r'<script src="assets/hero-taler-field\.js\?v=\w+"></script>\n', '', h); assert n == 1
h, n = re.subn(r'assets/hero-taler\.js\?v=\w+', f'assets/hero-words.js?v={v}', h); assert n == 1
open('hero-words.html', 'w', encoding='utf-8', newline='').write(h)
