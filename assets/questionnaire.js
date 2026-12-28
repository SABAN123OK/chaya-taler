/* שאלון ההתאמה: 4 מסכים (שלבים), בדיקת שדות חובה, פס התקדמות, חישוב ניקוד (לחיה בלבד) ושליחה.
   שלבים: 1 = "קצת עליכם" + "על הפרויקט", 2 = אופי התהליך והעיצוב, 3 = קבלת החלטות, 4 = דיוק הצרכים + שליחה.
   בלי JavaScript כל השאלון מוצג בעמוד אחד (הקוד הזה הוא שמחלק אותו).
   שליחה: כרגע אין יעד - בשלב Lovable יוגדר window.CT_FORM_ENDPOINT (או קוד שליחה משלו).
   עד אז הטופס מציג הודעת תודה בלבד, והנתונים נשמרים ב-window.CT_LAST_SUBMISSION לבדיקה.
   שמירה אוטומטית: localStorage (מפתח ct-questionnaire-v1), בלי פרטי הקשר - נמחק אחרי שליחה או ב"להתחיל מחדש". */
(function () {
  var form = document.querySelector('.ct-q__form');
  if (!form) return;
  var done = document.querySelector('.ct-q__done');
  var bar = document.querySelector('.ct-q__progress span');
  var items = [].slice.call(form.querySelectorAll('.ct-q__item'));
  var reqItems = items.filter(function (el) { return el.hasAttribute('data-req'); });
  var submitBox = form.querySelector('.ct-q__submit');
  var ARROW = '<svg class="ct-btn__arrow" viewBox="0 0 40 16" aria-hidden="true"><path d="M40 8H2M9 1L2 8l7 7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  /* ---------- תשובות ובדיקה ---------- */
  var valueOf = function (item) {
    var name = item.getAttribute('data-q');
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    if (checked) {
      if (checked.value === '__other') {
        var t = form.querySelector('input[name="' + name + '__other"]');
        return t && t.value.trim() ? 'אחר: ' + t.value.trim() : '';
      }
      return checked.value;
    }
    var el = form.querySelector('[name="' + name + '"]:not([type="radio"])');
    return el ? el.value.trim() : '';
  };
  var isValid = function (item) {
    var v = valueOf(item);
    var name = item.getAttribute('data-q');
    if (!v) return !item.hasAttribute('data-req');
    if (name === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (name === 'phone') return /^[0-9+\-\s()]{9,16}$/.test(v) && v.replace(/\D/g, '').length >= 9;
    return true;
  };
  var check = function (list) {
    return list.filter(function (item) { var ok = isValid(item); item.classList.toggle('is-error', !ok); mark(item, !ok); return !ok; });
  };
  // לקוראי מסך: השדה מסומן כשגוי ומחובר להודעת השגיאה שלו
  var mark = function (item, bad) {
    [].forEach.call(item.querySelectorAll('input:not(.ct-q__othertext),textarea'), function (el) {
      if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'err-' + item.getAttribute('data-q')); }
      else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    });
  };
  // גלילה: דרך Lenis (הגלילה החלקה של האתר) אם קיים - אחרת הוא "מחזיר" את הדף למקום הקודם
  var stickyOffset = function () {
    var head = document.querySelector('.ct-head'), st = document.querySelector('.ct-q__stepper');
    return (head ? head.getBoundingClientRect().height : 0) + (st ? st.getBoundingClientRect().height : 0) + 24;
  };
  var goTo = function (y, instant) {
    y = Math.max(0, y);
    if (window.__ctLenis) window.__ctLenis.scrollTo(y, instant ? { immediate: true } : { duration: 0.7 });
    else scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  };
  var focusItem = function (item) {
    goTo(item.getBoundingClientRect().top + scrollY - stickyOffset());
    var f = item.querySelector('input:not([type="radio"]),textarea') || item.querySelector('input');
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 400);
  };
  var progress = function () {
    var ok = reqItems.filter(isValid).length;
    if (bar) bar.style.transform = 'scaleX(' + (reqItems.length ? ok / reqItems.length : 0) + ')';
  };

  /* ---------- חלוקה ל-4 מסכים ---------- */
  var parts = [].slice.call(form.querySelectorAll('.ct-q__part'));
  var groups = parts.length >= 5 ? [[0, 1], [2], [3], [4]] : parts.map(function (p, i) { return [i]; });
  var names = ['על הפרויקט', 'התהליך והעיצוב', 'קבלת החלטות', 'דיוק הצרכים'];
  var steps = groups.map(function (g, i) {
    var step = document.createElement('div');
    step.className = 'ct-q__step';
    step.setAttribute('data-step', i + 1);
    form.insertBefore(step, parts[g[0]]);
    g.forEach(function (pi) { step.appendChild(parts[pi]); });
    // ניווט בתחתית המסך
    var nav = document.createElement('div');
    nav.className = 'ct-q__nav';
    nav.innerHTML = (i < groups.length - 1 ? '<button type="button" class="ct-btn ct-btn--solid ct-q__next"><span class="ct-btn__label">הבא</span>' + ARROW + '</button>' : '')
      + (i > 0 ? '<button type="button" class="ct-q__back">חזרה לשלב הקודם</button>' : '');
    step.appendChild(nav);
    return step;
  });
  form.appendChild(submitBox);
  // מחוון שלבים בראש הטופס
  var stepper = document.createElement('ol');
  stepper.className = 'ct-q__stepper';
  stepper.setAttribute('aria-label', 'שלבי השאלון');
  stepper.innerHTML = steps.map(function (s, i) {
    return '<li><span class="ct-q__stepper-no">0' + (i + 1) + '</span><span class="ct-q__stepper-name">' + (names[i] || '') + '</span></li>';
  }).join('');
  form.insertBefore(stepper, steps[0]);
  form.classList.add('is-stepped');

  var current = 0;
  var show = function (i, scroll) {
    current = i;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    submitBox.hidden = i !== steps.length - 1;
    [].forEach.call(stepper.children, function (li, k) {
      li.classList.toggle('is-current', k === i);
      li.classList.toggle('is-done', k < i);
      if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    save();
    // מעבר שלב: קופצים לתחילת המסך החדש (מתחת למחוון הצמוד)
    if (scroll) goTo(steps[i].getBoundingClientRect().top + scrollY - stickyOffset(), true);
    if (scroll) focusOn(steps[i].querySelector('.ct-q__part-title'));
  };
  // הפוקוס עובר לכותרת, כדי שמי שגולש במקלדת או בקורא מסך ימשיך מהמקום הנכון
  var focusOn = function (el) { if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } };
  var stepItems = function (i) { return [].slice.call(steps[i].querySelectorAll('.ct-q__item')); };

  form.addEventListener('click', function (e) {
    if (e.target.closest('.ct-q__next')) {
      var bad = check(stepItems(current));
      if (bad.length) { focusItem(bad[0]); return; }
      show(current + 1, true);
    } else if (e.target.closest('.ct-q__back')) {
      show(current - 1, true);
    }
  });
  /* ---------- שמירה אוטומטית (בדפדפן של הגולש בלבד) ----------
     כל תשובה והשלב הנוכחי נשמרים תוך כדי מילוי; בחזרה לעמוד השאלון ממשיך מאותה נקודה. נמחק אחרי שליחה. */
  var KEY = 'ct-questionnaire-v1', restoring = false, NO_SAVE = { family: 1, phone: 1, email: 1 };
  var save = function () {
    if (restoring) return;
    try {
      var data = { step: current, v: {} };
      [].forEach.call(form.elements, function (el) {
        if (!el.name || el.name === 'ct_extra' || NO_SAVE[el.name]) return; // פרטי קשר לא נשמרים בדפדפן (פרטיות)
        if (el.type === 'radio') { if (el.checked) data.v[el.name] = el.value; }
        else if (el.value) data.v[el.name] = el.value;
      });
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (err) { /* פרטי/חסום - ממשיכים בלי שמירה */ }
  };
  var restore = function () {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (err) {}
    if (!data || !data.v) return 0;
    restoring = true;
    Object.keys(data.v).forEach(function (name) {
      var val = data.v[name];
      var radios = form.querySelectorAll('input[type="radio"][name="' + name + '"]');
      if (radios.length) { [].forEach.call(radios, function (r) { r.checked = r.value === val; }); return; }
      var el = form.querySelector('[name="' + name + '"]');
      if (el) el.value = val;
    });
    restoring = false;
    return Math.min(Math.max(+data.step || 0, 0), steps.length - 1);
  };
  var hadSaved = false;
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); hadSaved = !!sv && (+sv.step > 0 || Object.keys(sv.v || {}).length > 0); } catch (err) {}
  show(restore(), false);
  if (hadSaved) {
    var note = document.createElement('p');
    note.className = 'ct-q__restored';
    note.innerHTML = 'המשכנו מהמקום שבו עצרתם - התשובות שלכם נשמרו. את פרטי הקשר בשלב הראשון צריך למלא שוב, כי מטעמי פרטיות הם לא נשמרים. <button type="button" class="ct-q__reset">להתחיל מחדש</button>';
    form.insertBefore(note, steps[0]);
    note.querySelector('.ct-q__reset').addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (err) {}
      form.reset(); items.forEach(function (it) { it.classList.remove('is-error'); mark(it, false); });
      note.remove(); show(0, true); progress();
    });
  }

  /* ---------- "אחר", התקדמות ---------- */
  form.querySelectorAll('.ct-q__othertext').forEach(function (t) {
    t.addEventListener('input', function () { var r = t.parentNode.querySelector('input[type="radio"]'); if (r) r.checked = true; });
  });
  form.addEventListener('input', function (e) {
    var item = e.target.closest('.ct-q__item');
    if (item && item.classList.contains('is-error') && isValid(item)) { item.classList.remove('is-error'); mark(item, false); }
    progress(); save();
  });
  form.addEventListener('change', function (e) {
    var item = e.target.closest('.ct-q__item');
    if (item && item.classList.contains('is-error') && isValid(item)) { item.classList.remove('is-error'); mark(item, false); }
    progress(); save();
  });
  // Enter בשדה טקסט לא שולח את הטופס באמצע - עובר לשלב הבא
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches('input:not([type="radio"])') && current < steps.length - 1) {
      e.preventDefault();
      steps[current].querySelector('.ct-q__next').click();
    }
  });
  progress();

  /* ---------- שליחה ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = check(items);
    if (bad.length) {
      var si = steps.findIndex(function (s) { return s.contains(bad[0]); });
      if (si !== current) show(si, false);
      focusItem(bad[0]);
      return;
    }
    // תשובות + ניקוד להערכת מחיר (נשלח לחיה בלבד)
    var answers = [], points = 0;
    items.forEach(function (item) {
      var label = item.querySelector('.ct-q__label');
      answers.push({ q: label ? label.textContent.replace('*', '').trim() : item.getAttribute('data-q'), a: valueOf(item) || '-' });
      var c = form.querySelector('input[name="' + item.getAttribute('data-q') + '"]:checked');
      if (c && c.dataset.p) points += +c.dataset.p;
    });
    var payload = { form: 'שאלון התאמה', submittedAt: new Date().toISOString(), points: points, answers: answers,
      email: valueOf(form.querySelector('[data-q="email"]')), phone: valueOf(form.querySelector('[data-q="phone"]')),
      family: valueOf(form.querySelector('[data-q="family"]')),
      extra: form.querySelector('[name="ct_extra"]').value, ms: Math.round(performance.now()) };
    window.CT_LAST_SUBMISSION = payload;

    var btn = submitBox.querySelector('button[type="submit"]');
    var finish = function () {
      try { localStorage.removeItem(KEY); } catch (err) {}
      form.hidden = true; done.hidden = false;
      if (bar) bar.style.transform = 'scaleX(1)';
      goTo(done.getBoundingClientRect().top + scrollY - 160, true);
      focusOn(done.querySelector('.ct-q__done-title'));
    };
    var errBox = submitBox.querySelector('.ct-form__err-msg');
    if (errBox) errBox.hidden = true;
    if (window.CT_FORM_ENDPOINT) {
      if (btn.disabled) return;
      btn.classList.add('is-loading'); btn.disabled = true;
      fetch(window.CT_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
        .catch(function () { btn.classList.remove('is-loading'); btn.disabled = false; if (errBox) { errBox.textContent = 'השליחה לא הצליחה. נסו שוב בעוד רגע, או פנו אלינו ישירות בטלפון או במייל.'; errBox.hidden = false; errBox.scrollIntoView({ block: 'center' }); } });
    } else {
      finish();
    }
  });
})();
