/* =====================================================================
   דף הפרוגרמה — שכבת אנימציות (רק כשהתנועה מופעלת: html.ct-motion — לא ב-?static ולא ב"הפחתת תנועה").
   בלי ספריות: חשיפה בגלילה, פיצול מילים, מונים, פרלקסה, הטיה בעכבר, בועות צ'אט עם "מקלידה...",
   ציטוט שנדלק מילה-מילה לפי הגלילה, מסגרת שמצטיירת סביב המחיר, זרקור שעוקב אחרי העכבר בסגירה.
   ===================================================================== */
(function () {
  var root = document.documentElement;
  var page = document.querySelector('.ct-pg');
  if (!page || !root.classList.contains('ct-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('pg-anim');
  var fine = matchMedia('(pointer:fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  /* ---------- פיצול טקסט למילים (שומר <br>, <strong> וכו') ---------- */
  var split = function (el, startDelay, step) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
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
    el.classList.add('pg-split');
    return i;
  };

  /* ---------- חשיפה בגלילה ---------- */
  var reveal = function (el) { el.classList.add('is-in'); if (el._onIn) { var f = el._onIn; el._onIn = null; f(); } };
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }) : null;
  var watch = function (el, onIn) { if (!el) return; if (onIn) el._onIn = onIn; if (io) io.observe(el); else reveal(el); };
  // השהיה מדורגת לקבוצות (כרטיסים, רשימות)
  [['.ct-pg-ben__card', 0.12], ['.ct-pg-after__list li', 0.18], ['.ct-pg-rev__card', 0.1]].forEach(function (g) {
    $$(g[0]).forEach(function (el, i) { el.style.setProperty('--sd', (i % 3) * g[1] + 's'); });
  });

  /* ---------- בועות צ'אט: "מקלידה..." ואז הבועה, אחת אחרי השנייה ---------- */
  var bubbles = $$('.ct-pg-bubble');
  var ors = $$('.ct-pg-quotes__or');
  bubbles.forEach(function (b) {
    var t = document.createElement('div'); t.className = 'pg-typing'; t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<i></i><i></i><i></i>';
    b.parentNode.insertBefore(t, b);
    t.style.alignSelf = getComputedStyle(b).alignSelf;
    b._typing = t;
    b.removeAttribute('data-a');
  });
  watch($('.ct-pg-quotes__list'), function () {
    bubbles.forEach(function (b, i) {
      var at = i * 1500;
      setTimeout(function () { if (ors[i - 1]) ors[i - 1].classList.add('is-in'); b._typing.classList.add('is-on'); }, at);
      setTimeout(function () { b._typing.classList.remove('is-on'); b._typing.classList.add('is-gone'); b.classList.add('is-in'); }, at + 900);
    });
  });

  $$('[data-a]').forEach(function (el) { watch(el); });

  /* ---------- פתיחה: מילים עולות, המכשיר נכנס בתלת-ממד ומגיב לעכבר ---------- */
  var heroTitle = $('.ct-pg-hero__title');
  if (heroTitle) split(heroTitle, 0.25, 0.06);
  var heroEl = $('.ct-pg-hero');
  setTimeout(function () { if (heroEl) heroEl.classList.add('is-on'); }, 80);
  var device = $('.ct-pg-hero .ct-pg-device');
  // אחרי הכניסה — מעבר מהיר, כדי שההטיה תגיב לעכבר מיד
  if (device) setTimeout(function () { device.classList.add('is-settled'); }, 2600);
  if (device && heroEl && fine) {
    heroEl.addEventListener('mousemove', function (e) {
      var r = heroEl.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      device.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      device.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    });
    heroEl.addEventListener('mouseleave', function () { device.style.setProperty('--rx', '0deg'); device.style.setProperty('--ry', '0deg'); });
  }

  /* ---------- מונים: 80% ו-500 ₪ ---------- */
  var countUp = function (el, to, dur) {
    var t0 = null;
    var step = function (t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  var statNum = $('.ct-pg-stat__num');
  if (statNum) {
    statNum.innerHTML = '<span class="pg-n">80</span><span class="pg-pct">%</span>';
    watch(statNum, function () { countUp($('.pg-n', statNum), 80, 1800); });
  }
  var priceNum = $('.ct-pg-price__num'), priceSpan = $('.ct-pg-price__num span');
  if (priceSpan) watch(priceNum, function () { countUp(priceSpan, parseInt(priceSpan.textContent, 10) || 500, 1600); });

  /* ---------- הציטוט הגדול: נדלק מילה-מילה לפי הגלילה ---------- */
  var big = $('.ct-pg-big__t'), bigP = $('.ct-pg-big__p');
  var scrubWords = [];
  [big, bigP].forEach(function (el) { if (el) { split(el, 0, 0); scrubWords = scrubWords.concat($$('.pg-w > span', el)); el.classList.add('pg-scrub'); } });

  /* ---------- סגירה: מילים עולות + זרקור שעוקב אחרי העכבר ---------- */
  var close = $('.ct-pg-close');
  $$('.ct-pg-close__q, .ct-pg-close__punch').forEach(function (el, i) { split(el, 0.15 + i * 0.3, 0.045); });
  if (close && fine) {
    close.addEventListener('mousemove', function (e) {
      var r = close.getBoundingClientRect();
      close.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      close.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  }

  /* ---------- פס התקדמות + הסתרת ההדר בגלילה למטה ---------- */
  var prog = document.createElement('div'); prog.className = 'pg-progress'; prog.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prog);
  var head = $('.ct-pg-head'), lastY = scrollY;

  /* ---------- לולאת גלילה אחת: פרלקסה, ציטוט, התקדמות, הדר ---------- */
  var plxImgs = $$('.ct-pg-top__img img, .ct-pg-sol__img img');
  var shots = $('.ct-pg-shots');
  var ticking = false;
  var frame = function () {
    ticking = false;
    var vh = innerHeight, y = scrollY;
    var max = document.documentElement.scrollHeight - vh;
    prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    if (head) {
      if (y > 300 && y > lastY + 2) head.classList.add('is-hidden');
      else if (y < lastY - 2 || y <= 300) head.classList.remove('is-hidden');
    }
    lastY = y;
    plxImgs.forEach(function (img) {
      var r = img.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.transform = 'translate3d(0,' + (p * -38).toFixed(1) + 'px,0) scale(1.14)';
    });
    if (shots) {
      var sr = shots.getBoundingClientRect();
      var sp = Math.max(0, Math.min(1, 1.15 - (sr.top + sr.height / 2) / vh));
      shots.style.setProperty('--sp', sp.toFixed(3));
    }
    if (scrubWords.length && big) {
      var br = big.closest('.ct-pg-big').getBoundingClientRect();
      var q = Math.max(0, Math.min(1, (vh * 0.7 - br.top) / (br.height + vh * 0.25)));
      var lit = Math.round(q * scrubWords.length);
      for (var k = 0; k < scrubWords.length; k++) scrubWords[k].classList.toggle('is-lit', k < lit);
    }
  };
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* ---------- רשת ביטחון: מה שבמסך ולא נחשף תוך 2.5 שניות — נחשף ---------- */
  setTimeout(function () {
    $$('[data-a]:not(.is-in)').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) reveal(el); });
  }, 2500);
})();
