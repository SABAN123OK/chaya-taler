/* סדרת הסרטונים (series.html): ניגון הקטעים, כפתור עצירה, קיר המסכים שנעצר, הפיד של שלושת הפרקים, והטפסים.
   האנימציות הכלליות (חשיפה, מילים שנדלקות, פס ההתקדמות) מגיעות מ-program-anim.js. */
(function () {
  var page = document.querySelector('.vs');
  if (!page) return;
  var root = document.documentElement, motion = root.classList.contains('pg-anim');
  var $ = function (s, c) { return (c || page).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || page).querySelectorAll(s)); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };

  /* ---------- הסרטונים: נטענים כשמתקרבים, רצים רק כשהם על המסך. בלי תנועה: תמונה קפואה עד שלוחצים ---------- */
  var vids = $$('.vs-v'), paused = !motion || !!(navigator.connection && navigator.connection.saveData);
  var sync = function (v) {
    if (v._on && !paused) {
      if (!v.src) v.src = v.getAttribute('data-src');
      var p = v.play(); if (p) p.catch(function () {});
    } else if (!v.paused) v.pause();
  };
  var toggle = $('.vs-toggle');
  var setPaused = function (p) {
    paused = p; page.classList.toggle('vs-paused', p);
    toggle.setAttribute('aria-label', p ? 'הפעלת הסרטונים בדף' : 'עצירת הסרטונים בדף');
    vids.forEach(sync);
  };
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._on = e.isIntersecting; sync(e.target); }); }, { rootMargin: '25% 0px' });
    vids.forEach(function (v) { io.observe(v); });
  } else vids.forEach(function (v) { v._on = true; });
  toggle.addEventListener('click', function () { setPaused(!paused); });
  setPaused(paused);

  /* סרגל הנגן בפתיחה, וקוד הזמן בעינית המצלמה */
  var main = $('.vs-v--main'), line = $('.vs-player__line i'), time = $('.vs-player__time'), rec = $('.vs-cam__rec b'), cam = $('.vs-cam .vs-v'), t0 = 0;
  var two = function (n) { return ('0' + Math.floor(n)).slice(-2); };
  var tick = function () {
    if (paused || document.hidden) return;
    if (main._on && main.duration) {
      line.style.transform = 'scaleX(' + (main.currentTime / main.duration).toFixed(4) + ')';
      time.textContent = '0:' + two(main.currentTime);
    }
    if (cam._on) { t0 += .1; rec.textContent = '00:' + two(t0 / 60) + ':' + two(t0 % 60); }
  };
  setInterval(tick, 100);

  /* ---------- גלילה ---------- */
  var stop = $('.vs-stop'), cols = $$('.vs-reels__col'), reels = $('.vs-reels');
  var feed = $('.vs-feed'), track = $('.vs-track'), chaps = $$('.vs-chap'), segs = $$('.vs-segs i'), nav = $$('.vs-nav button'), N = chaps.length;
  if (motion) feed.classList.add('is-feed'); else stop.classList.add('is-stop');
  var part = function (el, vh) { var r = el.getBoundingClientRect(); return -r.top / (r.height - vh); };
  var cur = 0;
  var frame = function () {
    ticking = false;
    var vh = innerHeight;
    stop.classList.toggle('is-stop', part(stop, vh) > .42);
    var r = reels.getBoundingClientRect();
    if (r.bottom > -50 && r.top < vh + 50) {
      var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      cols.forEach(function (c) { c.style.transform = 'translate3d(0,' + (p * +c.getAttribute('data-dir') * c.offsetHeight * .17).toFixed(1) + 'px,0)'; });
    }
    var t = clamp(part(feed, vh)) * N, i = Math.min(N - 1, Math.floor(t)), f = t - i;
    // כל פרק מחזיק רוב הזמן, ורק בסופו הסרטון מוחלף בהחלקה כמו בפיד
    var s = i < N - 1 ? clamp((f - .74) / .26) : 0; s = s * s * (3 - 2 * s);
    track.style.setProperty('--at', (i + s).toFixed(4));
    var now = Math.round(i + s);
    if (now !== cur) {
      cur = now;
      chaps.forEach(function (c, k) { c.classList.toggle('is-on', k === now); c.classList.toggle('is-past', k < now); });
      nav.forEach(function (b, k) { if (k === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    for (var k = 0; k < N; k++) {
      var fill = clamp(t - k).toFixed(4);
      segs[k].style.setProperty('--f', fill); nav[k].firstElementChild.style.setProperty('--f', fill);
    }
  };
  var ticking = false, onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  if (motion) { addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); frame(); }
  nav.forEach(function (b, k) {
    b.addEventListener('click', function () {
      var r = feed.getBoundingClientRect(), y = r.top + scrollY + (r.height - innerHeight) * (k + .12) / N;
      if (window.__ctLenis) window.__ctLenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  /* ---------- הטפסים: כרגע אין יעד. בשלב Lovable מגדירים window.CT_FORM_ENDPOINT (POST של JSON).
     עד אז מוצגת הודעת תודה בלבד, והנתונים נשמרים ב-window.CT_LAST_SERIES לבדיקה ---------- */
  var ok = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, to = $('.vs-inbox__to');
  $$('.vs-form').forEach(function (form) {
    var input = $('input[name="email"]', form), err = $('.vs-form__merr', form), btn = $('button', form);
    var mk = $('input[name="marketing"]', form), cerr = $('.vs-form__cerr', form);
    var nm = $('input[name="name"]', form), nerr = $('.vs-form__nerr', form);
    var markN = function (bad) { nerr.hidden = !bad; if (bad) nm.setAttribute('aria-invalid', 'true'); else nm.removeAttribute('aria-invalid'); };
    nm.addEventListener('input', function () { if (nm.value.trim()) markN(false); });
    // אישור הדיוור הוא שדה חובה: בלי הסימון הטופס לא נשלח
    var markC = function (bad) { cerr.hidden = !bad; if (bad) mk.setAttribute('aria-invalid', 'true'); else mk.removeAttribute('aria-invalid'); };
    mk.addEventListener('change', function () { if (mk.checked) markC(false); });
    var mark = function (bad) { err.hidden = !bad; if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
    input.addEventListener('input', function () {
      if (!err.hidden && ok(input.value.trim())) mark(false);
      if (form.getAttribute('data-form') === 'gift') to.textContent = input.value.trim(); // הכתובת מופיעה גם בתיבת הדואר שלצד הטופס
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var mail = input.value.trim(), name = nm.value.trim();
      markN(!name); mark(!ok(mail)); markC(!mk.checked);
      if (!name) { nm.focus(); return; }
      if (!ok(mail)) { input.focus(); return; }
      if (!mk.checked) { mk.focus(); return; }
      var data = { form: 'סדרת הסרטונים במתנה', submittedAt: new Date().toISOString(), name: name, email: mail, place: form.getAttribute('data-form'), marketing: mk.checked, extra: $('[name="ct_extra"]', form).value, ms: Math.round(performance.now()) };
      var errBox = $('.ct-form__err-msg', form); if (errBox) errBox.hidden = true;
      window.CT_LAST_SERIES = data;
      var finish = function () { $$('.vs-form').forEach(function (f) { f.hidden = true; f.nextElementSibling.hidden = false; }); form.nextElementSibling.focus({ preventScroll: true }); };
      if (!window.CT_FORM_ENDPOINT) { finish(); return; }
      if (btn.disabled) return;
      btn.disabled = true;
      fetch(window.CT_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
        .catch(function () { btn.disabled = false; if (errBox) { errBox.textContent = 'השליחה לא הצליחה. נסו שוב בעוד רגע, או כתבו לנו במייל.'; errBox.hidden = false; } });
    });
  });
})();
