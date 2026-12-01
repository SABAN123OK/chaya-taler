/* שאלון ההתאמה: בדיקת שדות חובה, פס התקדמות, חישוב ניקוד (לחיה בלבד) ושליחה.
   שליחה: כרגע אין יעד — בשלב Lovable יוגדר window.CT_FORM_ENDPOINT (או קוד שליחה משלו).
   עד אז הטופס מציג הודעת תודה בלבד, והנתונים נשמרים ב-window.CT_LAST_SUBMISSION לבדיקה. */
(function () {
  var form = document.querySelector('.ct-q__form');
  if (!form) return;
  var done = document.querySelector('.ct-q__done');
  var bar = document.querySelector('.ct-q__progress span');
  var items = [].slice.call(form.querySelectorAll('.ct-q__item'));
  var reqItems = items.filter(function (el) { return el.hasAttribute('data-req'); });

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
  var progress = function () {
    var ok = reqItems.filter(isValid).length;
    if (bar) bar.style.transform = 'scaleX(' + (reqItems.length ? ok / reqItems.length : 0) + ')';
  };

  // "אחר": הקלדה בשדה בוחרת אוטומטית את האפשרות
  form.querySelectorAll('.ct-q__othertext').forEach(function (t) {
    t.addEventListener('input', function () { var r = t.parentNode.querySelector('input[type="radio"]'); if (r) r.checked = true; });
  });
  form.addEventListener('input', function (e) {
    var item = e.target.closest('.ct-q__item');
    if (item && item.classList.contains('is-error') && isValid(item)) item.classList.remove('is-error');
    progress();
  });
  form.addEventListener('change', progress);
  progress();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = items.filter(function (item) { var ok = isValid(item); item.classList.toggle('is-error', !ok); return !ok; });
    if (bad.length) {
      var y = bad[0].getBoundingClientRect().top + scrollY - 120;
      scrollTo({ top: y, behavior: 'smooth' });
      var f = bad[0].querySelector('input:not([type="radio"]),textarea') || bad[0].querySelector('input');
      if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 400);
      return;
    }
    // תשובות + ניקוד להערכת מחיר (נשלח לחיה בלבד)
    var answers = [], points = 0;
    items.forEach(function (item) {
      var label = item.querySelector('.ct-q__label');
      answers.push({ q: label ? label.textContent.replace('*', '').trim() : item.getAttribute('data-q'), a: valueOf(item) || '—' });
      var c = form.querySelector('input[name="' + item.getAttribute('data-q') + '"]:checked');
      if (c && c.dataset.p) points += +c.dataset.p;
    });
    var payload = { form: 'שאלון התאמה', submittedAt: new Date().toISOString(), points: points, answers: answers,
      email: valueOf(form.querySelector('[data-q="email"]')), phone: valueOf(form.querySelector('[data-q="phone"]')),
      family: valueOf(form.querySelector('[data-q="family"]')) };
    window.CT_LAST_SUBMISSION = payload;

    var btn = form.querySelector('button[type="submit"]');
    var finish = function () {
      form.hidden = true; done.hidden = false;
      if (bar) bar.style.transform = 'scaleX(1)';
      scrollTo({ top: done.getBoundingClientRect().top + scrollY - 160, behavior: 'smooth' });
    };
    if (window.CT_FORM_ENDPOINT) {
      btn.classList.add('is-loading');
      fetch(window.CT_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
        .catch(function () { btn.classList.remove('is-loading'); alert('משהו השתבש בשליחה. נסו שוב, או התקשרו אלינו.'); });
    } else {
      finish();
    }
  });
})();
