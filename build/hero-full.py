# עמוד ניסיון: hero-full.html, כמו hero-open.html אבל בלי המילה TALER: התמונה על כל המסך, הכיתובים מעליה ובועת הזכוכית (glass-bubble.js).
# הרצה: אחרי build/hero-open.py, python build/hero-full.py
import re
h = open('hero-open.html', encoding='utf-8').read()
def sub(a, b, n=1):
    global h
    h, k = re.subn(a, lambda m: b, h); assert k == n, (a, k)
css = '''<style>
.th__full{position:absolute;inset:0;overflow:hidden;z-index:0;isolation:isolate}.th__shade,.th .th__in{z-index:1}
.th .th__full .ct-bubble{z-index:1;opacity:1;transition:none}
/* שכבת אור רכה בראש התמונה, כדי שהכיתובים הכהים יישארו קריאים */
.th__veil{position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.72),rgba(255,255,255,.62) calc(var(--line) - 480*var(--s)),transparent calc(var(--line) - 250*var(--s)));pointer-events:none}
.th .th__title{color:#252923}
@media (max-width:1099.98px) and (orientation:portrait){.th__veil{background:linear-gradient(rgba(255,255,255,.72),rgba(255,255,255,.62) calc(var(--line) - 416*var(--s) - 10cqw),transparent calc(var(--line) - 100*var(--s)))}}
</style>
</head>'''
h = h.replace('</head>', css, 1)
sub(r'class="th__open" aria-hidden="true"', 'class="th__full" aria-hidden="true"')
sub(r'(?<=</picture>)(?=</div>\n    <canvas)', '<div class="th__veil"></div>')
sub(r'\n    <canvas aria-hidden="true"></canvas><i class="th__line" aria-hidden="true"></i>', '')
sub(r'\n      <div class="th__word" aria-hidden="true"></div>', '')
sub(r'<script src="assets/hero-(?:taler-field|open)\.js\?v=\w+"></script>\n', '', 2)
open('hero-full.html', 'w', encoding='utf-8', newline='').write(h)
