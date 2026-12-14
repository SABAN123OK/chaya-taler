/* הפרוגרמה הקטנה שבתוך הטאבלט (program.html): בחירת תשובות, מעבר בין פרקים, ומסך סיכום.
   התוכן נבנה ב-build/program-page.js מתוך demo שב-build/program-data.js. שום דבר לא נשמר ולא נשלח.
   בטאבלט של הפתיחה הפרקים מתחלפים לבד עד שהגולשת נוגעת בו (לא כשהתנועה כבויה). */
(function () {
  /* אייפד הפתיחה: מלביש את המסך (480x360) על ארבע הפינות של המסך בצילום images/program/ipad.webp.
     הפינות במידות הצילום המקורי (רוחב 2480): שמאל-עליון, ימין-עליון, ימין-תחתון, שמאל-תחתון */
  var pad = document.querySelector('.ct-pg-ipad');
  if (pad) {
    var scr = pad.querySelector('.ct-pg-tab'), Q = [[100, 61], [1096, 77], [1591, 1106], [646, 1260]], SW = 480, SH = 360;
    var fit = function () {
      var k = pad.offsetWidth / 2480; if (!k) return;
      var q = Q.map(function (c) { return [c[0] * k, c[1] * k]; });
      var sx = q[0][0] - q[1][0] + q[2][0] - q[3][0], sy = q[0][1] - q[1][1] + q[2][1] - q[3][1];
      var dx1 = q[1][0] - q[2][0], dx2 = q[3][0] - q[2][0], dy1 = q[1][1] - q[2][1], dy2 = q[3][1] - q[2][1], d = dx1 * dy2 - dx2 * dy1;
      var g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
      scr.style.transform = 'matrix3d(' + [(q[1][0] - q[0][0] + g * q[1][0]) / SW, (q[1][1] - q[0][1] + g * q[1][1]) / SW, 0, g / SW,
        (q[3][0] - q[0][0] + h * q[3][0]) / SH, (q[3][1] - q[0][1] + h * q[3][1]) / SH, 0, h / SH, 0, 0, 1, 0, q[0][0], q[0][1], 0, 1].join(',') + ')';
      scr.style.visibility = 'visible';
    };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(pad); else window.addEventListener('resize', fit);
  }

  var motion = document.documentElement.classList.contains('ct-motion');
  [].forEach.call(document.querySelectorAll('[data-demo]'), function (tab) {
    var steps = [].slice.call(tab.querySelectorAll('.pd-step'));
    var dots = [].slice.call(tab.querySelectorAll('.pd-nav button'));
    var next = tab.querySelector('.pd-next'), back = tab.querySelector('.pd-back');
    var last = steps.length - 1; // מסך הסיכום
    var cur = +tab.getAttribute('data-demo'), timer = null;

    var summary = function () {
      var rows = steps[last].querySelectorAll('dd');
      for (var i = 0; i < last; i++) {
        var on = [].map.call(steps[i].querySelectorAll('[aria-pressed="true"] span'), function (s) { return s.textContent.split(' — ')[0]; });
        rows[i].textContent = on.length ? on.join(', ') : 'לא סומן';
      }
    };
    var show = function (i) {
      cur = i;
      if (i === last) summary();
      steps.forEach(function (s, k) { s.hidden = k !== i; });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-done', k < i);
        if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      next.textContent = i === last ? 'להתחיל מחדש' : i === last - 1 ? 'סיום' : 'הבא';
      back.style.visibility = i === 0 ? 'hidden' : '';
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };

    tab.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      stop();
      if (b === next) show(cur === last ? 0 : cur + 1);
      else if (b === back) show(cur - 1);
      else if (b.hasAttribute('data-go')) show(+b.getAttribute('data-go'));
      else if (b.classList.contains('pd-opt')) {
        var on = b.getAttribute('aria-pressed') === 'true';
        var step = b.closest('.pd-step');
        if (step.hasAttribute('data-one')) [].forEach.call(step.querySelectorAll('.pd-opt'), function (o) { o.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', on ? 'false' : 'true');
      }
    });
    show(cur);

    if (motion && tab.classList.contains('ct-pg-tab--hero')) {
      ['pointerenter', 'pointerdown', 'focusin'].forEach(function (ev) { tab.addEventListener(ev, stop); });
      setTimeout(function () {
        timer = setInterval(function () {
          if (document.hidden || tab.getBoundingClientRect().bottom < 0) return;
          show((cur + 1) % last);
        }, 3800);
      }, 3500);
    }
  });
})();
