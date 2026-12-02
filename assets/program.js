/* דף הפרוגרמה (program.html): טופס "רוצה להציץ קודם?" + פס רכישה צמוד בנייד.
   שליחת הטופס: כרגע אין יעד — בשלב Lovable יוגדר window.CT_FORM_ENDPOINT (POST של JSON).
   עד אז מוצגת הודעת תודה, והנתונים נשמרים ב-window.CT_LAST_PEEK לבדיקה. */
(function () {
  /* ---------- טופס הצצה ---------- */
  var form = document.querySelector('.ct-pg-form');
  if (form) {
    var err = form.querySelector('.ct-pg-form__err');
    var done = document.querySelector('.ct-pg-form__done');
    var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    var rules = {
      name: function (v) { return v.length > 1; },
      phone: function (v) { return /^[0-9+\-\s()]{9,16}$/.test(v) && v.replace(/\D/g, '').length >= 9; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    };
    var check = function () {
      var bad = [];
      Object.keys(rules).forEach(function (n) {
        var ok = rules[n](val(n));
        form.querySelector('[name="' + n + '"]').closest('.ct-pg-form__f').classList.toggle('is-error', !ok);
        if (!ok) bad.push(n);
      });
      return bad;
    };
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.ct-pg-form__f');
      if (f && f.classList.contains('is-error') && rules[e.target.name] && rules[e.target.name](e.target.value.trim())) f.classList.remove('is-error');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = check();
      err.hidden = !bad.length;
      if (bad.length) { form.querySelector('[name="' + bad[0] + '"]').focus(); return; }
      var payload = { form: 'הצצה לפרוגרמה', submittedAt: new Date().toISOString(), name: val('name'), phone: val('phone'), email: val('email'), question: val('question') };
      window.CT_LAST_PEEK = payload;
      var btn = form.querySelector('button[type="submit"]');
      var finish = function () { form.hidden = true; done.hidden = false; };
      if (window.CT_FORM_ENDPOINT) {
        btn.classList.add('is-loading');
        fetch(window.CT_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
          .catch(function () { btn.classList.remove('is-loading'); alert('משהו השתבש בשליחה. נסי שוב, או כתבי לנו בוואטסאפ.'); });
      } else {
        finish();
      }
    });
  }

  /* ---------- קישורי עוגן (#price, #peek) דרך Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      var y = t.getBoundingClientRect().top + scrollY - 90;
      if (window.__ctLenis) window.__ctLenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  /* ---------- פס רכישה בנייד: מופיע אחרי הפתיחה, נעלם ליד אזור המחיר ובסגירה ---------- */
  var bar = document.querySelector('.ct-pg-bar');
  var hero = document.querySelector('.ct-pg-hero');
  var hideNear = [document.querySelector('.ct-pg-price'), document.querySelector('.ct-pg-close')].filter(Boolean);
  if (bar && hero) {
    var onScroll = function () {
      var past = hero.getBoundingClientRect().bottom < 0;
      var near = hideNear.some(function (el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
      bar.classList.toggle('is-on', past && !near);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
