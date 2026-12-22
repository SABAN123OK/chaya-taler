/* דף הפרוגרמה (program.html): טופס "רוצה להציץ קודם?" + פס רכישה צמוד בנייד.
   שליחת הטופס: כרגע אין יעד - בשלב Lovable יוגדר window.CT_FORM_ENDPOINT (POST של JSON).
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
      var errBox = form.querySelector('.ct-form__err-msg');
      if (errBox) errBox.hidden = true;
      if (window.CT_FORM_ENDPOINT) {
        if (btn.disabled) return;
        btn.classList.add('is-loading'); btn.disabled = true;
        fetch(window.CT_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
          .catch(function () { btn.classList.remove('is-loading'); btn.disabled = false; if (errBox) { errBox.textContent = 'השליחה לא הצליחה. נסי שוב בעוד רגע, או כתבי לנו בוואטסאפ.'; errBox.hidden = false; } });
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
  var hideNear = [document.querySelector('.ct-pg-price'), document.querySelector('.ct-pg-close')].concat([].slice.call(document.querySelectorAll('[data-bar-hide]'))).filter(Boolean);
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

/* "מה יוצא לך": השורה שהעכבר עליה מתמלאת באפור בהיר, המספר והטקסט זזים, ותמונה נשלפת ועוקבת בעדינות אחרי העכבר.
   במסך מגע אין עכבר, ולכן נדלקת השורה שנמצאת באמצע המסך בזמן הגלילה. */
(function () {
  var rows = [].slice.call(document.querySelectorAll('.ct-pg-ben__row'));
  if (!rows.length) return;
  if (window.matchMedia('(hover:hover)').matches) {
    rows.forEach(function (row) {
      var side = function (e) { var r = row.getBoundingClientRect(); row.style.setProperty('--from', e.clientY < r.top + r.height / 2 ? '0%' : '100%'); };
      row.addEventListener('mouseenter', function (e) { side(e); row.classList.add('is-hot'); });
      row.addEventListener('mouseleave', function (e) { side(e); row.classList.remove('is-hot'); });
      row.addEventListener('mousemove', function (e) {
        var r = row.getBoundingClientRect();
        row.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 14).toFixed(1) + 'px');
        row.style.setProperty('--my', (((e.clientY - r.top) / r.height - .5) * 34).toFixed(1) + 'px');
      });
    });
  } else if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('is-hot', e.isIntersecting); }); }, { rootMargin: '-46% 0px -53% 0px' });
    rows.forEach(function (row) { io.observe(row); });
  }
})();

/* שאלות ותשובות: ערימת כרטיסים. מעיפים את העליון בגרירה לצד, או עוברים עם החץ. */
(function () {
  var deck = document.querySelector('.ct-pg-faq__deck');
  if (!deck) return;
  var order = [].slice.call(deck.children), nav = document.querySelector('.ct-pg-faq__nav');
  var peek = nav.querySelector('.ct-pg-faq__peek'), calm = !document.documentElement.classList.contains('ct-motion'), busy = false;
  deck.classList.add('is-deck'); nav.hidden = false;
  var lay = function () {
    order.forEach(function (c, i) {
      c.style.setProperty('--p', Math.min(i, 4));
      c.style.zIndex = 20 - i;
      c.toggleAttribute('data-top', i === 0); c.toggleAttribute('data-far', i > 3);
      if (i) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
    });
    peek.textContent = order[1].querySelector('h3').textContent;
  };
  var away = function (dir) { return 'translate3d(' + dir * Math.max(deck.offsetWidth * 1.05, 320) + 'px,-40px,0) rotate(' + dir * 16 + 'deg)'; };
  // מעיף את העליון לצד (dir: ‎-1 שמאלה, 1 ימינה) ומכניס אותו לתחתית הערימה
  var next = function (dir) {
    if (busy) return;
    var c = order.shift(); order.push(c);
    if (calm) { c.style.transform = ''; lay(); return; }
    busy = true;
    c.style.transition = 'transform .5s cubic-bezier(.4,0,.7,.4),opacity .2s ease .32s';
    c.style.transform = away(dir); c.style.opacity = 0;
    setTimeout(function () {
      lay(); c.style.transition = 'none'; c.style.transform = ''; c.style.opacity = '';
      c.offsetWidth; c.style.transition = ''; busy = false;
    }, 360);
  };
  var prev = function () {
    if (busy) return;
    var c = order.pop(); order.unshift(c);
    if (calm) { lay(); return; }
    c.style.transition = 'none'; c.style.transform = away(-1); lay(); c.offsetWidth;
    c.style.transition = ''; c.style.transform = '';
  };
  nav.querySelector('.ct-pg-faq__next').addEventListener('click', function () { next(-1); });
  nav.querySelector('.ct-pg-faq__back').addEventListener('click', prev);

  var x0 = 0, dx = 0, card = null;
  deck.addEventListener('pointerdown', function (e) {
    if (busy || e.button || !(card = e.target.closest('[data-top]'))) return;
    x0 = e.clientX; dx = 0; deck.classList.add('is-drag'); deck.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', function (e) {
    if (!card) return;
    dx = e.clientX - x0;
    card.style.transform = 'translate3d(' + dx + 'px,0,0) rotate(' + dx * 0.025 + 'deg)';
  });
  var drop = function () {
    if (!card) return;
    var c = card; card = null; deck.classList.remove('is-drag');
    if (Math.abs(dx) > 80) { c.offsetWidth; next(dx < 0 ? -1 : 1); } else c.style.transform = '';
  };
  deck.addEventListener('pointerup', drop);
  deck.addEventListener('pointercancel', function () { dx = 0; drop(); });
  lay();

  if (!calm && window.IntersectionObserver) {
    deck.classList.add('is-wait');
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      order.forEach(function (c, i) { c.style.transitionDelay = (Math.min(4, order.length) - 1 - Math.min(i, 3)) * 0.22 + 's'; });
      deck.offsetWidth; deck.classList.remove('is-wait');
      setTimeout(function () { order.forEach(function (c) { c.style.transitionDelay = ''; }); }, 1500);
    }, { threshold: 0.35 }).observe(deck);
  }
})();

/* אחרי שהפתיחה נטענה מתחילים להוריד ברקע את שאר תמונות הדף (כ-600KB), כדי שיהיו מוכנות כשמגיעים אליהן בגלילה */
(function () {
  var go = function () {
    if (navigator.connection && navigator.connection.saveData) return;
    [].forEach.call(document.querySelectorAll('img[loading="lazy"]'), function (i) { i.loading = 'eager'; });
  };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
