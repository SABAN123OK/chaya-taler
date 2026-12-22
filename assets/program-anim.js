/* =====================================================================
   דף הפרוגרמה - שכבת אנימציות (רק כשהתנועה מופעלת: html.ct-motion - לא ב-?static ולא ב"הפחתת תנועה").
   בלי ספריות: חשיפה בגלילה, מילים שעולות, מונים, פרלקסה בתמונות, משפטים שנדלקים מילה-מילה,
   ומשפטי אנגלית ענקיים שמחליקים לצדדים עם הגלילה.
   ===================================================================== */
(function () {
  var root = document.documentElement;
  var page = document.querySelector('.ct-pg');
  if (!page || !root.classList.contains('ct-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('pg-anim');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  /* ---------- פיצול טקסט למילים (שומר <br> וכו') ---------- */
  var split = function (el, startDelay, step) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'pg-w';
            var inner = document.createElement('span'); inner.textContent = p;
            inner.style.setProperty('--d', (startDelay + i * step).toFixed(3) + 's');
            w.appendChild(inner); frag.appendChild(w); i++;
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
  };

  /* ---------- חשיפה בגלילה ---------- */
  var reveal = function (el) { el.classList.add('is-in'); if (el._onIn) { var f = el._onIn; el._onIn = null; f(); } };
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }) : null;
  var watch = function (el, onIn) { if (!el) return; if (onIn) el._onIn = onIn; if (io) io.observe(el); else reveal(el); };
  $$('.ct-pg-stat__pics [data-img]').forEach(function (el, i) { el.style.setProperty('--sd', i * 0.14 + 's'); });
  $$('.ct-pg-rev__card').forEach(function (el, i) { el.style.setProperty('--sd', (i % 3) * 0.1 + 's'); });
  $$('[data-a],[data-img]').forEach(function (el) { watch(el); });
  // הציטוטים מתחילים רק כשהאזור שלהם כבר באמצע המסך, אחרת מפספסים את הכניסה
  var quotes = $('.ct-pg-story__quotes');
  if (quotes) {
    if (io) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { reveal(quotes); o.disconnect(); } }, { rootMargin: '0px 0px -38% 0px' }).observe(quotes);
    else reveal(quotes);
  }

  /* ---------- פתיחה ---------- */
  var hero = $('.ct-pg-hero');
  if (hero) {
    split($('.ct-pg-hero__title'), 0.7, 0.055);
    $$('.ct-pg-hero__word span').forEach(function (s, i) { s.style.setProperty('--i', i); });
    setTimeout(function () { hero.classList.add('is-on'); }, 80);
  }

  /* ---------- מונים: 80% ו-497 ₪ ---------- */
  var countUp = function (el, to, suffix) {
    var t0 = null;
    var step = function (t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1600, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var stat = $('.ct-pg-stat__num'), price = $('.ct-pg-price__num span');
  if (stat) watch(stat, function () { countUp(stat, parseInt(stat.textContent, 10), '%'); });
  if (price) watch(price, function () { countUp(price, parseInt(price.textContent, 10), ''); });

  /* ---------- משפטים גדולים: נדלקים מילה-מילה ---------- */
  var scrubs = $$('[data-scrub]').map(function (el) { split(el, 0, 0); el.classList.add('pg-scrub'); var key = el.querySelector('.ct-pg-key'); return { el: el, w: $$('.pg-w > span', el), key: key, keyEnd: key && $$('.pg-w > span', key).pop() }; });

  /* ---------- מצגת התמונות הגדולה: מתחלפת רק כשהיא על המסך ---------- */
  var show = $('.ct-pg-show');
  if (show) {
    var slides = $$('.ct-pg-show__s'), at = 0;
    setInterval(function () {
      var r = show.parentNode.getBoundingClientRect(), nx = (at + 1) % slides.length;
      if (document.hidden || r.bottom < 0 || r.top > innerHeight || !slides[nx].complete || !slides[nx].naturalWidth) return;
      slides.forEach(function (s, i) { s.classList.toggle('was-on', i === at); s.classList.toggle('is-on', i === nx); });
      at = nx;
    }, 4200);
  }

  /* ---------- האזור הנצמד: המשפט במרכז, עולה ונצמד למעלה, ואז הטקסט נחשף לאט ---------- */
  var pin = $('.ct-pg-pin'), pinBig = $('.ct-pg-pin__big'), pinHit = $('.ct-pg-pin__hit'), pinWords = [];
  if (pin) { split($('.ct-pg-pin__text'), 0, 0); pinWords = $$('.ct-pg-pin__text .pg-w > span');
    var pinText = $('.ct-pg-pin__text');
    var half = function () { pinBig.style.setProperty('--half', (pinText.offsetHeight + parseFloat(getComputedStyle(pinText).marginTop)) / 2 + 'px'); };
    half(); window.addEventListener('resize', half); if (document.fonts) document.fonts.ready.then(half);
  }

  /* ---------- חלוקת הקלפים: הכול נגזר ממיקום הגלילה, כך שגלילה לאחור אוספת אותם בחזרה ---------- */
  var deal = $('.ct-pg-deal'), dealLis = $$('.ct-pg-deal__list li'), dealWord = $('.ct-pg-deal__word');
  // איך כל קלף נוחת על הערימה: [סיבוב, הזזה לצד, הזזה לגובה] - קצת עקום, כמו ביד
  var LAND = [[-5, -1.2, .6], [4, 1.5, -.8], [-2.5, .5, 1.1], [6.5, -1, -.4], [-4, 1.1, .5], [2, -.3, -.6]];
  var clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
  var dealFrame = function (vh, vw) {
    var r = deal.getBoundingClientRect();
    if (r.top > vh || r.bottom < 0) return;
    var t = -r.top / (r.height - vh), n = dealLis.length, cw = dealLis[0].offsetWidth, wide = vw >= 1100;
    var f = clamp01((t - 0.76) / 0.16); f = f * f * (3 - 2 * f);
    dealLis.forEach(function (li, i) {
      var p = clamp01((t + 0.06 - i * 0.122) / 0.13), e = 1 - Math.pow(1 - p, 3), L = LAND[i % LAND.length], side = i % 2 ? 1 : -1;
      var x = (1 - e) * side * vw * 0.16 + L[1] / 100 * cw, y = (1 - e) * vh * 1.15 + L[2] / 100 * cw, a = L[0] + (1 - e) * side * 26;
      // המקום במניפה: הקלף הראשון בצד ימין, שם מתחילים לקרוא
      var k, fx, fy, fa, fs;
      if (wide) { k = (n - 1) / 2 - i; fx = k * vw * 0.142; fy = k * k * vw * 0.0052 - vw * 0.012; fa = k * 3.6; fs = vw * 0.16 / cw; }
      else { // בנייד מניפה של שישה לא קריאה, ולכן שתי מניפות של שלושה
        k = 1 - i % 3; fs = Math.min(vw * 0.335, vh * 0.2) / cw; fx = k * cw * fs * 0.84; fa = k * 5;
        fy = (i < 3 ? -1 : 1) * cw * fs * 0.79 + k * k * cw * fs * 0.06;
      }
      li.style.transform = 'translate3d(' + (x + (fx - x) * f).toFixed(1) + 'px,' + (y + (fy - y) * f).toFixed(1) + 'px,0) rotate(' + (a + (fa - a) * f).toFixed(2) + 'deg) scale(' + (1 + (fs - 1) * f).toFixed(4) + ')';
    });
    deal.classList.toggle('is-open', f > 0.98);
    var w = clamp01((t - 0.06) / 0.62);
    dealWord.style.opacity = (1 - w).toFixed(3);
    dealWord.style.transform = 'scale(' + (1 + w * 0.12).toFixed(4) + ')';
  };

  /* ---------- סגירה: המילים עולות ---------- */
  $$('.ct-pg-close__q, .ct-pg-close__punch').forEach(function (el, i) { split(el, 0.1 + i * 0.28, 0.04); });

  /* ---------- לולאת גלילה אחת ---------- */
  var prog = document.createElement('div'); prog.className = 'pg-progress'; prog.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prog);
  var head = $('.ct-pg-head'), lastY = scrollY, ticking = false;
  var pics = $$('[data-img]'), ghosts = $$('.ct-pg-ghost'), heroBg = $('.ct-pg-hero__bg');
  var cards = $$('.ct-pg-top__card'), cardLis = $$('.ct-pg-top__item');
  var frame = function () {
    ticking = false;
    var vh = innerHeight, vw = innerWidth, y = scrollY, max = root.scrollHeight - vh;
    prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    if (head) {
      if (y > 300 && y > lastY + 2) head.classList.add('is-hidden');
      else if (y < lastY - 2 || y <= 300) head.classList.remove('is-hidden');
    }
    lastY = y;
    if (heroBg && y < vh * 1.2) heroBg.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)';
    pics.forEach(function (fig) {
      var r = fig.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      fig.firstElementChild.style.transform = 'translate3d(0,' + (p * r.height * -0.065).toFixed(1) + 'px,0) scale(1.14)';
    });
    ghosts.forEach(function (g) {
      var r = g.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      g.style.setProperty('--gx', (((r.top + r.height / 2 - vh / 2) / vh) * vw * 0.09).toFixed(1) + 'px');
    });
    // כרטיסיות: ככל שהבאה מכסה אותה, הכרטיסייה נסוגה מעט לאחור
    for (var c = 0, back; c < cards.length; c++) {
      back = 0;
      for (var k = c + 1; k < cards.length; k++) {
        var lr = cardLis[c].getBoundingClientRect();
        back += Math.max(0, Math.min(1, 1 - (cardLis[k].getBoundingClientRect().top - lr.top - 16 * (k - c)) / lr.height));
      }
      cards[c].style.setProperty('--back', back.toFixed(3));
    }
    if (pin) {
      var pr = pin.getBoundingClientRect();
      var t = Math.max(0, Math.min(1, -pr.top / (pr.height - vh))); // 0..1 לאורך ההצמדה
      var up = Math.max(0, Math.min(1, (t - 0.16) / 0.24)); // המתנה במרכז, ואז עלייה
      pinBig.style.setProperty('--pl', (up * up * (3 - 2 * up)).toFixed(4));
      if (pinHit) pinHit.classList.toggle('is-drawn', t > 0.03); // הקו הזהוב נמתח כשהמשפט במרכז המסך
      var n = Math.round(Math.max(0, Math.min(1, (t - 0.42) / 0.42)) * pinWords.length);
      for (var w = 0; w < pinWords.length; w++) pinWords[w].classList.toggle('is-lit', w < n);
    }
    if (deal) dealFrame(vh, vw);
    scrubs.forEach(function (s) {
      var r = s.el.getBoundingClientRect();
      var q = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (r.height + vh * 0.28)));
      var lit = Math.round(q * s.w.length);
      for (var k = 0; k < s.w.length; k++) s.w[k].classList.toggle('is-lit', k < lit);
      if (s.key) s.key.classList.toggle('is-drawn', s.keyEnd.classList.contains('is-lit'));
    });
  };
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* ---------- רשת ביטחון: מה שבמסך ולא נחשף תוך 2.5 שניות - נחשף ---------- */
  setTimeout(function () {
    $$('[data-a]:not(.is-in),[data-img]:not(.is-in)').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) reveal(el); });
  }, 2500);
})();
