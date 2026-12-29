/* פאנל הניהול של האתר (taler-arc.com/admin).
   התוכן נשמר בקובצי data/*.json במאגר ב-GitHub, דרך השרת של הפאנל (functions/api/admin). כל שמירה בונה את האתר מחדש.
   הפניות והכניסות לאתר נשמרות במסד הנתונים של Cloudflare. אין בקובץ הזה שום מפתח או סיסמה.
   בדיקה במחשב: node build/admin-dev.js */
(function () {
'use strict';
var LIVE = '/', app = document.getElementById('app');
var D = {}, OPT = {}, BASE = {}, IDX = { pages: [], media: [] }, ME = { name: '' }, HOME = null, pending = new Map(), tab = 'home', dirty = false, waiting = 0;

/* ---------- עזרים ---------- */
function el(tag, p) {
  var e = document.createElement(tag), kids = [].slice.call(arguments, 2);
  if (p) Object.keys(p).forEach(function (k) {
    var v = p[k]; if (v == null || v === false) return;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && k !== 'type') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  });
  kids.flat(9).forEach(function (c) { if (c == null || c === false) return; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}
function rc(n) { n.replaceChildren.apply(n, [].slice.call(arguments, 1).flat(9).filter(function (c) { return c != null && c !== false; })); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function escH(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function toast(msg, kind, ms) {
  var t = el('div', { class: 'ad-toast' + (kind ? ' ad-toast--' + kind : ''), role: 'status', text: msg });
  document.body.appendChild(t); setTimeout(function () { t.remove(); }, ms || 4200);
}
function busy(msg) { var b = el('div', { class: 'ad-busy', role: 'status', text: msg || 'רגע…' }); document.body.appendChild(b); return function () { b.remove(); }; }
function ask(title, text, okLabel, danger) {
  return new Promise(function (ok) {
    var m = el('div', { class: 'ad-modal', role: 'dialog', 'aria-modal': 'true' },
      el('div', { class: 'ad-modal__box' }, el('h3', { text: title }), el('p', { text: text }),
        el('div', { class: 'ad-modal__acts' },
          el('button', { class: 'ad-btn ' + (danger ? 'ad-btn--danger' : 'ad-btn--solid'), type: 'button', text: okLabel || 'אישור', onclick: function () { m.remove(); ok(true); } }),
          el('button', { class: 'ad-btn ad-btn--ghost', type: 'button', text: 'ביטול', onclick: function () { m.remove(); ok(false); } }))));
    document.body.appendChild(m); m.querySelector('button').focus();
  });
}
function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fmtDate(d) { if (!d) return ''; var a = d.split('-'); return +a[2] + '.' + +a[1] + '.' + a[0]; }
function strip(h) { var t = document.createElement('div'); t.innerHTML = h || ''; return t.textContent.replace(/\s+/g, ' ').trim(); }

/* ---------- השרת של הפאנל ---------- */
async function api(path, opt) {
  opt = opt || {};
  var r = await fetch('/api/admin/' + path, { method: opt.method || 'GET', cache: 'no-store', credentials: 'same-origin', headers: opt.body ? { 'Content-Type': 'application/json' } : {}, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (!r.ok) { var e = new Error('api ' + r.status); e.status = r.status; try { e.code = (await r.json()).error; } catch (x) {} throw e; }
  return opt.text ? r.text() : r.json();
}
async function readJSON(path) {
  var t = await api('content/' + path, { text: true });
  if (path.indexOf('data/') === 0) BASE[path] = await gitSha(t); // כדי לא לדרוס שינוי שנשמר במקביל ממחשב אחר
  return JSON.parse(t);
}
async function gitSha(text) {
  var b = new TextEncoder().encode(text), h = new TextEncoder().encode('blob ' + b.length + '\0'), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length);
  return [].map.call(new Uint8Array(await crypto.subtle.digest('SHA-1', a)), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
}
/* עדכון אחד עם כמה קבצים. files: [{path, text} | {path, bytes(base64)}] */
async function commit(files, msg) {
  var list = [], base = {};
  for (var i = 0; i < files.length; i++) {
    var f = files[i], b = await api('blob', { method: 'POST', body: f.bytes ? { content: f.bytes, encoding: 'base64' } : { content: f.text, encoding: 'utf-8' } });
    list.push({ path: f.path, sha: b.sha }); if (BASE[f.path]) base[f.path] = BASE[f.path];
  }
  var r = await api('commit', { method: 'POST', body: { files: list, message: msg, base: base } });
  list.forEach(function (f) { if (BASE[f.path]) BASE[f.path] = f.sha; });
  return r.sha;
}

/* ---------- תמונות: הקטנה בדפדפן לכמה רוחבים (WebP), כמו שאר תמונות האתר ---------- */
function preview(src) {
  if (!src) return '';
  if (pending.has(src)) return pending.get(src).url;
  var o = OPT[src]; if (o) return 'images/opt/' + o.id + '-' + (o.w.indexOf(960) >= 0 ? 960 : o.w[o.w.length - 1]) + '.webp';
  return src;
}
async function makeImage(file) {
  var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), W = bmp.width, H = bmp.height;
  var ws = [480, 960, 1440, 1920].filter(function (w) { return w <= W; }); if (!ws.length || (W < 1920 && ws[ws.length - 1] < W * .9)) ws.push(Math.min(W, 1920));
  var id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), files = [], url = '';
  for (var i = 0; i < ws.length; i++) {
    var w = ws[i], h = Math.round(H * w / W), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
    var blob = await new Promise(function (ok) { cv.toBlob(ok, 'image/webp', .82); });
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', .85); });
    files.push({ path: 'images/opt/' + id + '-' + w + '.webp', bytes: b64(await blob.arrayBuffer()) });
    if (!url || w <= 960) url = URL.createObjectURL(blob);
  }
  var key = 'images/opt/' + id + '-' + ws[ws.length - 1] + '.webp', mw = ws[ws.length - 1];
  pending.set(key, { url: url, files: files, opt: { id: id, w: ws, size: [W, H] }, size: [mw, Math.round(H * mw / W)] });
  return key;
}
/* בחירת תמונה: מהמחשב, או מהמדיה שכבר באתר */
function pickFile(cb) {
  var i = el('input', { type: 'file', accept: 'image/*', style: 'position:fixed;left:-99px' });
  i.onchange = async function () { if (!i.files[0]) return i.remove(); var done = busy('מכינה את התמונה…'); try { cb(await makeImage(i.files[0])); } catch (e) { toast('לא הצלחתי לקרוא את התמונה', 'err'); } finally { done(); i.remove(); } };
  document.body.appendChild(i); i.click();
}
function pickMedia(cb) {
  var from = document.activeElement, q = el('input', { class: 'ad-in', type: 'search', placeholder: 'חיפוש לפי עמוד או שם קובץ', 'aria-label': 'חיפוש תמונה', oninput: draw }), grid = el('div', { class: 'ad-media ad-media--pick' });
  var close = function () { m.remove(); if (from && from.focus) from.focus(); };
  var m = el('div', { class: 'ad-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'בחירת תמונה מהמדיה', onkeydown: function (e) { if (e.key === 'Escape') close(); } },
    el('div', { class: 'ad-modal__box ad-modal__box--wide' }, el('div', { class: 'ad-modal__top' }, el('h3', { text: 'בחירה מהמדיה' }), el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'סגירה', text: '✕', onclick: close })), q, grid));
  function draw() {
    var items = IDX.media.filter(function (x) { return OPT[x.src] && mediaMatch(x, q.value); });
    rc(grid, items.length ? items.map(function (x) { return el('button', { class: 'ad-media__it', type: 'button', 'aria-label': 'בחירת התמונה ' + mediaName(x), onclick: function () { close(); cb(x.src); } }, el('img', { src: x.thumb, alt: '', loading: 'lazy' })); }) : el('p', { class: 'ad-hint', text: 'לא נמצאו תמונות' }));
  }
  draw(); document.body.appendChild(m); q.focus();
}

/* ---------- שמירה ---------- */
var FILES = { projects: 'data/projects.json', posts: 'data/posts.json', testimonials: 'data/testimonials.json', questionnaire: 'data/questionnaire.json' };
function saveError(e) {
  if (e.status === 401) return 'פג תוקף הכניסה. פתחו את הפאנל בלשונית נוספת, היכנסו, ואז חזרו לכאן ולחצו שוב על שמירה.';
  if (e.status === 409) return 'התוכן הזה עודכן בינתיים ממקום אחר. העתיקו את מה שכתבתם, רעננו את העמוד ונסו שוב.';
  if (e.code === 'github') return 'השמירה נכשלה: אין חיבור למאגר של האתר. ייתכן שמפתח הגישה פג תוקף.';
  return 'השמירה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.';
}
async function save(kind, msg) {
  var done = busy('שומרת ומפרסמת…');
  try {
    var text = JSON.stringify(D[kind], null, 1) + '\n', files = [{ path: FILES[kind], text: text }], used = [];
    pending.forEach(function (v, k) { if (text.indexOf(k) >= 0) used.push([k, v]); });
    if (used.length) {
      var opt = await readJSON('build/opt-images.json'), sz = await readJSON('build/img-sizes.json');
      used.forEach(function (u) { opt[u[0]] = u[1].opt; sz[u[0]] = u[1].size; files = files.concat(u[1].files); });
      files.push({ path: 'build/opt-images.json', text: JSON.stringify(opt, null, 1) }, { path: 'build/img-sizes.json', text: JSON.stringify(sz) });
    }
    var sha = await commit(files, msg);
    used.forEach(function (u) { OPT[u[0]] = u[1].opt; pending.delete(u[0]); });
    dirty = false; done(); watch(sha); return true;
  } catch (e) {
    done(); toast(saveError(e), 'err', 9000); console.error(e); return false;
  }
}
/* מעקב אחרי עליית השינוי לאתר */
function watch(sha) {
  var set = function (cls, t) { var box = document.getElementById('ad-status'); if (box) { rc(box, el('span', { class: 'ad-dot' + (cls ? ' ad-dot--' + cls : '') }), el('span', { text: t })); box.parentNode.parentNode.hidden = false; } };
  var n = 0; HOME = null; toast('נשמר בהצלחה', 'ok'); setTimeout(function () { set('', 'נשמר. האתר מתעדכן עכשיו (כדקה-שתיים)…'); });
  var iv = setInterval(async function () {
    if (++n > 40) { clearInterval(iv); return set('ok', 'נשמר. השינוי יופיע באתר בדקות הקרובות.'); }
    try {
      var s = (await api('deploy/' + sha)).state; if (s === 'building') return;
      clearInterval(iv); if (s === 'ok') set('ok', 'עודכן! השינוי באוויר.'); else set('err', 'בניית האתר נכשלה. התוכן נשמר, אבל לא פורסם. כדאי לפנות לתמיכה.');
    } catch (e) { clearInterval(iv); set('ok', 'נשמר. השינוי יופיע באתר בדקות הקרובות.'); }
  }, 8000);
}

/* ---------- רכיבי טופס ---------- */
function field(label, hint, input) { return el('div', { class: 'ad-field' }, label ? el('label', { text: label }) : null, hint ? el('p', { class: 'ad-hint', text: hint }) : null, input); }
function fText(label, o, k, x) {
  x = x || {};
  var i = el(x.multi ? 'textarea' : 'input', { class: 'ad-in' + (x.big ? ' ad-in--big' : ''), value: o[k] == null ? '' : o[k], type: x.type || 'text', placeholder: x.ph || '', dir: x.dir || null, rows: x.rows || null,
    oninput: function () { o[k] = x.type === 'number' ? (i.value === '' ? null : +i.value) : i.value; dirty = true; if (x.on) x.on(); } });
  if (x.multi) i.value = o[k] || '';
  var f = field(label, x.hint, i); i.id = 'f' + Math.random().toString(36).slice(2, 8); f.querySelector('label') && f.querySelector('label').setAttribute('for', i.id); return f;
}
function fCheck(label, o, k, on) {
  var i = el('input', { type: 'checkbox', checked: !!o[k], onchange: function () { o[k] = i.checked; dirty = true; if (on) on(); } });
  return el('div', { class: 'ad-field' }, el('label', { class: 'ad-check' }, i, el('span', { text: label })));
}
function fSeg(label, o, k, opts, on) {
  var name = 's' + Math.random().toString(36).slice(2, 8);
  return el('div', { class: 'ad-field', role: 'radiogroup', 'aria-label': label }, el('span', { class: 'ad-label', text: label }),
    el('div', { class: 'ad-seg' }, opts.map(function (op) {
      var i = el('input', { type: 'radio', name: name, checked: o[k] === op[0], onchange: function () { o[k] = op[0]; dirty = true; if (on) on(); } });
      return el('label', null, i, el('span', { text: op[1] }));
    })));
}
function fImage(label, o, k, hint) {
  var wrap = el('div', { class: 'ad-field' });
  function draw() {
    var src = o[k], pv = src ? el('img', { class: 'ad-img__pv', src: preview(src), alt: '' }) : el('div', { class: 'ad-img__pv ad-img__pv--none', text: 'אין תמונה' });
    rc(wrap, el('span', { class: 'ad-label', text: label }), hint ? el('p', { class: 'ad-hint', text: hint }) : null,
      el('div', { class: 'ad-img' }, pv, el('div', { class: 'ad-img__acts' },
        el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: src ? 'החלפת תמונה' : 'העלאת תמונה', onclick: function () { pickFile(function (key) { o[k] = key; dirty = true; draw(); }); } }),
        el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: 'בחירה מהמדיה', onclick: function () { pickMedia(function (key) { o[k] = key; dirty = true; draw(); }); } }),
        src ? el('button', { class: 'ad-btn ad-btn--sm ad-btn--danger', type: 'button', text: 'הסרה', onclick: function () { o[k] = ''; dirty = true; draw(); } }) : null)));
  }
  draw(); return wrap;
}
/* עורך טקסט פשוט: מודגש, כותרות, רשימות, קישור ותמונה */
function fRich(label, o, k, x) {
  x = x || {};
  var area = el('div', { class: 'ad-ed__area ct-body' + (x.tall ? ' ad-ed__area--tall' : ''), contentEditable: 'true', dir: 'rtl', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, 'data-ph': x.ph || 'כתבו כאן…' });
  var t = document.createElement('template'); t.innerHTML = o[k] || '';
  t.content.querySelectorAll('img').forEach(function (im) { var s = im.getAttribute('src'); im.setAttribute('data-src', s); im.setAttribute('src', preview(s)); im.removeAttribute('srcset'); });
  area.appendChild(t.content);
  var sync = function () {
    var c = area.cloneNode(true);
    c.querySelectorAll('img[data-src]').forEach(function (im) { im.setAttribute('src', im.getAttribute('data-src')); im.removeAttribute('data-src'); });
    c.querySelectorAll('[style]').forEach(function (n) { n.removeAttribute('style'); });
    c.querySelectorAll('p').forEach(function (n) { if (!n.textContent.trim() && !n.querySelector('img,br')) { if (n.nextSibling && n.nextSibling.nodeType === 3 && !n.nextSibling.textContent.trim()) n.nextSibling.remove(); n.remove(); } });
    var h = c.innerHTML.replace(/<p><br><\/p>\s*$/, '').trim(); o[k] = h === '<br>' ? '' : h; dirty = true;
  };
  area.addEventListener('input', sync);
  area.addEventListener('paste', function (e) {
    e.preventDefault(); var tx = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertHTML', false, tx.split(/\n\s*\n/).map(function (p) { return '<p>' + escH(p.trim()).replace(/\n/g, '<br>') + '</p>'; }).join(''));
  });
  var range = null;
  var keep = function () { var s = getSelection(); if (s.rangeCount && area.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
  area.addEventListener('keyup', keep); area.addEventListener('mouseup', keep); area.addEventListener('blur', keep);
  var cmd = function (c, v) { return function (e) { e.preventDefault(); area.focus(); if (range) { var s = getSelection(); s.removeAllRanges(); s.addRange(range); } document.execCommand(c, false, v); sync(); }; };
  var b = function (t, title, fn) { return el('button', { type: 'button', title: title, 'aria-label': title, html: t, onmousedown: fn }); };
  var bar = el('div', { class: 'ad-ed__bar', role: 'toolbar', 'aria-label': 'עיצוב טקסט' },
    b('<b>B</b>', 'מודגש', cmd('bold')), b('<i>I</i>', 'נטוי', cmd('italic')), el('span', { class: 'sep' }),
    x.headings !== false ? [b('כותרת', 'כותרת', cmd('formatBlock', 'h2')), b('כותרת משנה', 'כותרת משנה', cmd('formatBlock', 'h3'))] : null,
    b('פסקה', 'טקסט רגיל', cmd('formatBlock', 'p')), el('span', { class: 'sep' }),
    b('• רשימה', 'רשימת נקודות', cmd('insertUnorderedList')), b('1. רשימה', 'רשימה ממוספרת', cmd('insertOrderedList')), el('span', { class: 'sep' }),
    b('קישור', 'הוספת קישור', function (e) { e.preventDefault(); var u = prompt('כתובת הקישור (למשל https://...)'); if (u) cmd('createLink', u)(e); }),
    b('ביטול קישור', 'הסרת קישור', cmd('unlink')),
    x.images ? b('🖼 תמונה', 'הוספת תמונה', function (e) {
      e.preventDefault(); keep();
      pickFile(function (key) {
        area.focus(); if (range) { var s = getSelection(); s.removeAllRanges(); s.addRange(range); }
        document.execCommand('insertHTML', false, '<figure><img src="' + preview(key) + '" data-src="' + key + '" alt=""></figure><p><br></p>'); sync();
      });
    }) : null,
    el('span', { class: 'sep' }), b('ניקוי', 'ניקוי עיצוב', cmd('removeFormat')));
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}
  return el('div', { class: 'ad-field' }, el('span', { class: 'ad-label', text: label }), x.hint ? el('p', { class: 'ad-hint', text: x.hint }) : null, el('div', { class: 'ad-ed' }, bar, area));
}
/* רפיטר: רשימה של פריטים שאפשר להוסיף, למחוק ולסדר */
function repeater(arr, item, make, x) {
  x = x || {};
  var box = el('div', { class: 'ad-rep' + (x.inline ? ' ad-rep--inline' : '') });
  function draw() {
    rc(box);
    arr.forEach(function (it, i) {
      var head = el('div', { class: 'ad-rep__head' }, x.inline ? null : el('span', { class: 'ad-rep__n', text: (x.name || 'פריט') + ' ' + (i + 1) }),
        el('button', { class: 'ad-icon', type: 'button', title: 'למעלה', 'aria-label': 'הזזה למעלה', text: '↑', disabled: i === 0, onclick: function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); dirty = true; draw(); } }),
        el('button', { class: 'ad-icon', type: 'button', title: 'למטה', 'aria-label': 'הזזה למטה', text: '↓', disabled: i === arr.length - 1, onclick: function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); dirty = true; draw(); } }),
        el('button', { class: 'ad-icon ad-icon--danger', type: 'button', title: 'מחיקה', 'aria-label': 'מחיקה', text: '✕', onclick: async function () { if (x.inline || await ask('למחוק את ' + (x.name || 'הפריט') + ' ' + (i + 1) + '?', 'הוא יימחק רק אחרי "שמירה ופרסום".', 'מחיקה', true)) { arr.splice(i, 1); dirty = true; draw(); } } }));
      box.appendChild(x.inline ? el('div', { class: 'ad-rep__item' }, item(it, i), head) : el('div', { class: 'ad-rep__item' }, head, item(it, i)));
    });
    box.appendChild(el('button', { class: 'ad-btn ad-btn--sm ad-rep__add', type: 'button', text: '+ ' + (x.add || 'הוספה'), onclick: function () { arr.push(make()); dirty = true; draw(); var l = box.querySelectorAll('.ad-rep__item'); l[l.length - 1].querySelector('input,textarea,[contenteditable]') && l[l.length - 1].querySelector('input,textarea,[contenteditable]').focus(); } }));
  }
  draw(); return box;
}
function card(title) { return el('section', { class: 'ad-card' }, title ? el('h3', { text: title }) : null, [].slice.call(arguments, 1)); }

/* ---------- מסגרת ---------- */
var ICON = {
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', inbox: '<path d="M4 13 6 5h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
  pages: '<path d="M8 3h8l4 4v10H8z"/><path d="M8 7H4v14h12v-4"/>', projects: '<path d="M3 21h18M5 21V8l7-5 7 5v13M10 21v-6h4v6"/>', posts: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
  quote: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', form: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/>', media: '<path d="M4 5h16v14H4z"/><path d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1.2"/>',
  out: '<path d="M14 5h5v14h-5M10 8l-4 4 4 4M6 12h9"/>', ext: '<path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', plus: '<path d="M12 5v14M5 12h14"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
function ico(n) { return el('span', { class: 'ad-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[n] + '</svg>' }); }
var NAV = [['home', 'בית', 'home'], ['inquiries', 'פניות', 'inbox'], 'האתר', ['pages', 'עמודים', 'pages'], ['projects', 'פרויקטים', 'projects'], ['posts', 'בלוג', 'posts'], ['testimonials', 'המלצות', 'quote'], ['questionnaire', 'שאלון התאמה', 'form'], ['media', 'מדיה', 'media']];
async function leave() { if (dirty && !await ask('לצאת בלי לשמור?', 'השינויים שלא נשמרו יאבדו.', 'יציאה בלי שמירה', true)) return false; dirty = false; return true; }
async function go(t) { if (!await leave()) return false; tab = t; if (location.hash !== '#' + t) history.pushState(null, '', '#' + t); show(); return true; }
function show() { ({ home: viewHome, inquiries: viewInquiries, pages: viewPages, media: viewMedia }[tab] || list)(); }
addEventListener('popstate', async function () {
  if (!ME.name) return;
  var t = location.hash.slice(1); if (!NAV.some(function (n) { return n[0] === t; })) t = 'home';
  if (!await leave()) { history.pushState(null, '', '#' + tab); return; } tab = t; show();
});
function badge() { document.querySelectorAll('.ad-nav__n').forEach(function (b) { b.textContent = waiting; b.hidden = !waiting; }); }
function shell(content, bar) {
  document.querySelectorAll('.ad-modal').forEach(function (m) { m.remove(); });
  var side = el('aside', { class: 'ad-side', id: 'ad-side' },
    el('a', { class: 'ad-side__logo', href: LIVE, target: '_blank', rel: 'noopener' }, el('img', { src: 'images/logo-taler.png', alt: 'TALER, לאתר' })),
    el('nav', { 'aria-label': 'ניהול האתר' }, NAV.map(function (n) {
      if (typeof n === 'string') return el('p', { class: 'ad-nav__h', text: n });
      return el('button', { class: 'ad-nav', type: 'button', 'aria-current': tab === n[0] ? 'page' : null, onclick: function () { go(n[0]); } }, ico(n[2]), el('span', { text: n[1] }), n[0] === 'inquiries' ? el('span', { class: 'ad-nav__n', text: waiting, hidden: !waiting }) : null);
    })),
    el('div', { class: 'ad-side__foot' },
      el('a', { class: 'ad-btn ad-btn--wide', href: LIVE, target: '_blank', rel: 'noopener' }, 'לראות את האתר', ico('ext')),
      el('div', { class: 'ad-me' }, el('span', { class: 'ad-me__a', 'aria-hidden': 'true', text: ME.name.charAt(0) }), el('span', { text: ME.name }),
        el('button', { class: 'ad-me__out', type: 'button', title: 'יציאה', 'aria-label': 'יציאה מהפאנל', onclick: async function () { if (!await leave()) return; try { await api('logout', { method: 'POST' }); } catch (e) {} ME = { name: '' }; gate(); } }, ico('out')))));
  var menu = el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'תפריט', 'aria-expanded': 'false', 'aria-controls': 'ad-side', onclick: function () { var o = side.classList.toggle('is-open'); menu.setAttribute('aria-expanded', String(o)); } }, ico('menu'));
  var old = document.getElementById('ad-status'), keep = old && [].slice.call(old.childNodes);
  rc(app, el('div', { class: 'ad-app' },
    el('header', { class: 'ad-mob' }, el('img', { src: 'images/logo-taler.png', alt: 'TALER' }), menu), side,
    el('main', { class: 'ad-main', id: 'main' }, content)),
    el('div', { class: 'ad-bar', hidden: !bar && !(keep && keep.length) }, el('div', { class: 'ad-bar__in' }, el('div', { class: 'ad-bar__msg ad-status', id: 'ad-status', role: 'status' }, keep || null), bar || null)));
  scrollTo(0, 0);
}
addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
function head(title) { return el('div', { class: 'ad-head' }, el('h1', { text: title }), [].slice.call(arguments, 1)); }

/* ---------- בית ---------- */
var nf = new Intl.NumberFormat('he-IL');
function ago(t) {
  var m = Math.max(0, Math.round((Date.now() - t) / 6e4)), h = Math.round(m / 60), d = Math.round(h / 24);
  return m < 1 ? 'עכשיו' : m < 60 ? 'לפני ' + (m === 1 ? 'דקה' : m + ' דקות') : h < 24 ? 'לפני ' + (h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h + ' שעות') : d === 1 ? 'אתמול' : d === 2 ? 'לפני יומיים' : d < 30 ? 'לפני ' + d + ' ימים' : new Date(t).toLocaleDateString('he-IL');
}
function waitText(n) { return n === 0 ? 'אין פניות שמחכות לתשובה.' : n === 1 ? 'פנייה אחת מחכה לתשובה.' : nf.format(n) + ' פניות מחכות לתשובה.'; }
function pageTitle(path) { var s = path.replace(/^\//, ''), p = IDX.pages.find(function (x) { return x.slug === s; }); return p ? shortTitle(p) : path; }
var NAMES = { '': 'דף הבית', index: 'דף הבית', about: 'אודות', projects: 'פרויקטים', blog: 'בלוג', testimonials: 'לקוחות מספרים', questionnaire: 'שאלון התאמה', contact: 'יצירת קשר', series: 'סדרת הסרטונים', program: 'הפרוגרמה למעצבות', privacy: 'מדיניות פרטיות', terms: 'תקנון', accessibility: 'הצהרת נגישות' };
function itemOf(slug) { var m = slug.match(/^(project|post)-(\d+)$/); return m && (m[1] === 'project' ? D.projects : D.posts).find(function (x) { return x.id === +m[2]; }); }
function shortTitle(p) { var it = itemOf(p.slug); return NAMES[p.slug] || (it && it.title) || p.title.split(' | ')[0]; }
async function viewHome() {
  if (!HOME) {
    var done = busy('טוענת…');
    try { var r = await Promise.all([api('home'), api('last').catch(function () { return null; })]); HOME = r[0]; HOME.last = r[1]; waiting = HOME.waiting; }
    catch (e) { done(); return shell([head('בית'), el('p', { class: 'ad-empty', text: 'לא הצלחתי לטעון את הנתונים. רעננו את העמוד ונסו שוב.' })]); }
    done(); if (tab !== 'home') return;
  }
  var h = new Date().getHours(), hi = h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב', days = HOME.days, hid = D.projects.filter(function (p) { return p.hidden; }).length, pub = D.projects.length - hid;
  var stat = function (t, v, s) { return el('div', { class: 'ad-stat' }, el('p', { class: 'ad-stat__t', text: t }), el('p', { class: 'ad-stat__v', text: v }), el('p', { class: 'ad-stat__s', text: s })); };
  var top = HOME.pages.slice(0, 6), max = top.length ? top[0].views : 1;
  shell([
    el('section', { class: 'ad-hero' }, el('img', { src: preview('images/hero/hero-7.webp'), alt: '' }), el('div', { class: 'ad-hero__in' }, el('h1', { text: hi + ', ' + ME.name }), el('p', { text: waitText(waiting) }),
      el('div', { class: 'ad-hero__acts' }, el('button', { class: 'ad-btn ad-btn--dark', type: 'button', onclick: function () { go('pages'); } }, ico('edit'), 'לערוך את האתר'),
        el('button', { class: 'ad-btn', type: 'button', onclick: async function () { if (await go('projects')) editProject(null); } }, ico('plus'), 'פרויקט חדש')))),
    el('div', { class: 'ad-stats' },
      stat('נכנסו היום', nf.format(days[29].n), 'אתמול ' + nf.format(days[28].n)), stat('פניות ב-30 יום', nf.format(HOME.month), waiting ? nf.format(waiting) + ' מחכות לתשובה' : 'הכל טופל'),
      stat('פרויקטים באתר', nf.format(pub), hid ? (hid === 1 ? 'ועוד אחד מוסתר' : 'ועוד ' + hid + ' מוסתרים') : 'כולם מוצגים'), stat('מאמרים בבלוג', nf.format(D.posts.length), HOME.last && HOME.last.at ? 'התוכן עודכן ' + ago(HOME.last.at) : ' ')),
    el('div', { class: 'ad-cols' },
      el('section', { class: 'ad-card ad-card--wide' }, el('div', { class: 'ad-card__h' }, el('h2', { text: 'פניות שמחכות לתשובה' }), el('button', { class: 'ad-link', type: 'button', text: 'לכל הפניות', onclick: function () { go('inquiries'); } })),
        HOME.latest.length ? HOME.latest.map(function (q) { return inquiryRow(q, function () { HOME = null; viewHome(); }); }) : el('p', { class: 'ad-hint', text: 'אין כרגע פניות פתוחות. פנייה חדשה מהאתר תופיע כאן, וגם במייל.' })),
      el('div', { class: 'ad-col' }, chartCard(days),
        el('section', { class: 'ad-card' }, el('h2', { text: 'מה פותחים באתר' }), top.length ? el('ol', { class: 'ad-top' }, top.map(function (p) { return el('li', null, el('span', { text: pageTitle(p.path) }), el('b', { text: nf.format(p.views) }), el('i', { style: 'width:' + Math.round(p.views / max * 100) + '%', 'aria-hidden': 'true' })); })) : el('p', { class: 'ad-hint', text: 'הנתונים יופיעו אחרי הכניסות הראשונות.' })))) ]);
}
function chartCard(all) {
  var n = 30, box = el('div'), seg = el('div', { class: 'ad-pill', role: 'group', 'aria-label': 'טווח הימים' });
  var dt = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }); };
  function draw() {
    var d = all.slice(-n), sum = d.reduce(function (s, x) { return s + x.n; }, 0), top = Math.max.apply(null, d.map(function (x) { return x.n; }));
    var step = [4, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000].find(function (s) { return s >= top; }) || top;
    rc(seg, [7, 30].map(function (k) { return el('button', { type: 'button', 'aria-pressed': String(k === n), text: k + ' ימים', onclick: function () { n = k; draw(); seg.querySelector('[aria-pressed=true]').focus(); } }); }));
    rc(box, el('p', { class: 'ad-chart__sum' }, el('b', { text: nf.format(sum) }), ' כניסות של גולשים'),
      el('div', { class: 'ad-chart', role: 'img', 'aria-label': 'כניסות לאתר ב-' + n + ' הימים האחרונים: ' + nf.format(sum) + ', היום ' + d[d.length - 1].n },
        el('div', { class: 'ad-chart__y' }, [step, step / 2, 0].map(function (v) { return el('span', { text: nf.format(v) }); })),
        el('div', { class: 'ad-chart__b' }, d.map(function (x) { return el('span', { title: dt(x.day) + ': ' + x.n }, el('i', { style: 'height:' + (x.n / step * 100) + '%' })); }))),
      el('div', { class: 'ad-chart__x', 'aria-hidden': 'true' }, el('span', { text: dt(d[0].day) }), el('span', { text: dt(d[Math.floor(n / 2)].day) }), el('span', { text: 'היום' })));
  }
  draw(); return el('section', { class: 'ad-card' }, el('div', { class: 'ad-card__h' }, el('h2', { text: 'כניסות לאתר' }), seg), box);
}

/* ---------- פניות ---------- */
var SERIES = 'סדרת הסרטונים במתנה';
function waNumber(p) { var d = String(p || '').replace(/\D/g, ''); return d.indexOf('972') === 0 ? d : d.charAt(0) === '0' ? '972' + d.slice(1) : ''; }
function inquiryRow(q, changed) {
  var x = q.data || {}, name = q.name || q.email || q.phone || 'בלי שם', wa = waNumber(q.phone), series = q.form === SERIES;
  var more = [x.type ? ['סוג הפרויקט', x.type === 'business' ? 'עסקי' : 'פרטי'] : null, x.question ? ['שאלה', x.question] : null, typeof x.points === 'number' ? ['ניקוד התאמה', x.points] : null].filter(Boolean).concat((x.answers || []).map(function (a) { return [a.q, a.a]; }));
  var set = async function (st) { try { await api('inquiries/' + q.id, { method: 'PATCH', body: { status: st } }); waiting = Math.max(0, waiting + (st === 'new' ? 1 : -1)); q.status = st; badge(); HOME = null; toast(st === 'done' ? 'סומן כטופל' : 'הוחזר לממתינות', 'ok', 2500); changed(); } catch (e) { toast(saveError(e), 'err'); } };
  return el('article', { class: 'ad-inq' }, el('span', { class: 'ad-inq__a', 'aria-hidden': 'true', text: name.replace(/^[^א-תa-z0-9]+/i, '').charAt(0) || '?' }),
    el('div', { class: 'ad-inq__m' }, el('h3', null, name, el('small', { text: ago(q.at), title: new Date(q.at).toLocaleString('he-IL') })),
      el('p', { class: 'ad-inq__f' }, q.form, q.mailed ? null : el('span', { class: 'ad-tag ad-tag--off', text: 'לא נשלחה במייל' })), q.message ? el('p', { class: 'ad-inq__t', text: q.message }) : null,
      el('p', { class: 'ad-inq__c' }, q.phone ? el('a', { href: 'tel:' + q.phone.replace(/[^\d+]/g, ''), dir: 'ltr', text: q.phone }) : null, q.email ? el('a', { href: 'mailto:' + encodeURIComponent(q.email).replace(/%40/g, '@'), dir: 'ltr', text: q.email }) : null),
      more.length ? el('details', null, el('summary', { text: (x.answers || []).length ? 'כל התשובות' : 'פרטים נוספים' }), el('dl', null, more.map(function (r) { return [el('dt', { text: r[0] }), el('dd', { text: r[1] })]; }))) : null),
    el('div', { class: 'ad-inq__acts' }, wa ? el('a', { class: 'ad-btn ad-btn--sm ad-btn--wa', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener', text: 'וואטסאפ' }) : null,
      series ? null : q.status === 'new' ? el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: 'טיפלתי', onclick: function () { set('done'); } }) : el('button', { class: 'ad-btn ad-btn--sm ad-btn--ghost', type: 'button', text: 'להחזיר לממתינות', onclick: function () { set('new'); } }),
      tab === 'inquiries' ? el('button', { class: 'ad-icon ad-icon--danger', type: 'button', title: 'מחיקה', 'aria-label': 'מחיקת הפנייה של ' + name, text: '✕', onclick: async function () {
        if (!await ask('למחוק את הפנייה של ' + name + '?', 'היא תימחק מהפאנל ואי אפשר יהיה לשחזר אותה. המייל שנשלח נשאר.', 'מחיקה', true)) return;
        try { await api('inquiries/' + q.id, { method: 'DELETE' }); if (q.status === 'new') waiting = Math.max(0, waiting - 1); q.gone = true; badge(); HOME = null; changed(); } catch (e) { toast('המחיקה נכשלה. נסו שוב.', 'err'); }
      } }) : null));
}
async function viewInquiries() {
  var done = busy('טוענת…'), items;
  try { items = (await api('inquiries')).items; } catch (e) { done(); return shell([head('פניות'), el('p', { class: 'ad-empty', text: 'לא הצלחתי לטעון את הפניות. רעננו את העמוד ונסו שוב.' })]); }
  done(); if (tab !== 'inquiries') return;
  waiting = items.filter(function (q) { return q.status === 'new'; }).length;
  var f = 'new', q = '', box = el('div', { class: 'ad-card ad-card--list' }), F = [['new', 'מחכות לתשובה'], ['all', 'כל הפניות'], ['quest', 'שאלוני התאמה'], ['series', 'הרשמות לסדרה']];
  function draw() {
    items = items.filter(function (x) { return !x.gone; });
    var l = items.filter(function (x) { return (f === 'new' ? x.status === 'new' : f === 'quest' ? x.form === 'שאלון התאמה' : f === 'series' ? x.form === SERIES : x.form !== SERIES) && (!q || [x.name, x.phone, x.email, x.message].join(' ').toLowerCase().indexOf(q.toLowerCase()) >= 0); });
    rc(box, l.length ? l.map(function (x) { return inquiryRow(x, draw); }) : el('p', { class: 'ad-hint', text: q ? 'לא נמצאו פניות מתאימות' : f === 'new' ? 'אין פניות שמחכות לתשובה.' : 'עדיין אין כאן פניות.' }));
  }
  draw();
  shell([head('פניות'), el('p', { class: 'ad-help', text: 'כל מה שנשלח מהטפסים באתר. כל פנייה ממשיכה להגיע גם במייל.' }), tools(F, function (v) { f = v; draw(); }, 'חיפוש לפי שם, טלפון או מייל', function (v) { q = v.trim(); draw(); }), box]);
}
/* סינון וחיפוש מעל רשימה */
function tools(opts, onFilter, ph, onSearch) {
  var name = 'fl' + Math.random().toString(36).slice(2, 7);
  return el('div', { class: 'ad-tools' }, el('div', { class: 'ad-seg', role: 'radiogroup', 'aria-label': 'סינון' }, opts.map(function (o, i) { return el('label', null, el('input', { type: 'radio', name: name, checked: i === 0, onchange: function () { onFilter(o[0]); } }), el('span', { text: o[1] })); })),
    (function () { var i = el('input', { class: 'ad-in', type: 'search', placeholder: ph, 'aria-label': ph, oninput: function () { onSearch(i.value); } }); return i; })());
}

/* ---------- עמודים ---------- */
function editSlug(slug) {
  var it = itemOf(slug), t = /^project/.test(slug) ? 'projects' : 'posts';
  if (it) return async function () { if (await go(t)) (t === 'projects' ? editProject : editPost)(it); };
  var m = { projects: 'projects', blog: 'posts', testimonials: 'testimonials', questionnaire: 'questionnaire' }[slug]; return m ? function () { go(m); } : null;
}
function viewPages() {
  var q = '', box = el('div'), views = {}; ((HOME && HOME.pages) || []).forEach(function (p) { views[p.path.slice(1)] = p.views; });
  var ORDER = Object.keys(NAMES), rank = function (p) { var i = ORDER.indexOf(p.slug); return i < 0 ? 99 : i; };
  var pages = IDX.pages.slice().sort(function (a, b) { return rank(a) - rank(b); }).concat(D.projects.filter(function (p) { return p.hidden; }).map(function (p) { return { slug: 'project-' + p.id, title: p.title, hidden: true }; }));
  var G = [['עמודי האתר', function (s) { return !/^(project|post)-|^(series|program|privacy|terms|accessibility)$/.test(s); }], ['דפי נחיתה', function (s) { return /^(series|program)$/.test(s); }], ['פרויקטים', function (s) { return /^project-/.test(s); }], ['מאמרים', function (s) { return /^post-/.test(s); }], ['מידע משפטי', function (s) { return /^(privacy|terms|accessibility)$/.test(s); }]];
  function draw() {
    rc(box, G.map(function (g) {
      var l = pages.filter(function (p) { return g[1](p.slug) && (shortTitle(p) + ' ' + p.slug).toLowerCase().indexOf(q.toLowerCase()) >= 0; }); if (!l.length) return null;
      return el('section', { class: 'ad-card' }, el('h2', null, g[0], el('small', { text: l.length })), l.map(function (p) {
        var it = itemOf(p.slug), ed = editSlug(p.slug);
        return el('div', { class: 'ad-pg' }, it && it.cover ? el('img', { src: preview(it.cover), alt: '', loading: 'lazy' }) : el('span', { class: 'ad-pg__i' }, ico('pages')),
          el('div', { class: 'ad-pg__m' }, el('p', null, shortTitle(p), p.hidden ? el('span', { class: 'ad-tag ad-tag--off', text: 'מוסתר' }) : null), el('small', { dir: 'ltr', text: 'taler-arc.com/' + p.slug })),
          el('span', { class: 'ad-pg__v', text: views[p.slug] ? nf.format(views[p.slug]) + ' צפיות החודש' : '' }),
          el('div', { class: 'ad-row__acts' }, p.hidden ? null : el('a', { class: 'ad-btn ad-btn--sm ad-btn--ghost', href: LIVE + p.slug, target: '_blank', rel: 'noopener', text: 'צפייה', 'aria-label': 'צפייה בעמוד ' + shortTitle(p) }), ed ? el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: 'עריכה', 'aria-label': 'עריכת ' + shortTitle(p), onclick: ed }) : el('span', { class: 'ad-pg__fix', text: 'טקסט קבוע' })));
      }));
    }));
    if (!box.childNodes.length) rc(box, el('p', { class: 'ad-empty', text: 'לא נמצאו עמודים' }));
  }
  draw();
  var s = el('input', { class: 'ad-in ad-search', type: 'search', placeholder: 'חיפוש עמוד', 'aria-label': 'חיפוש עמוד', oninput: function () { q = s.value.trim(); draw(); } });
  shell([head('עמודים', s), el('p', { class: 'ad-help', text: 'כל העמודים שבאתר. "טקסט קבוע" הוא עמוד שהטקסטים שלו לא נערכים מהפאנל.' }), box]);
}

/* ---------- מדיה ---------- */
function mediaName(x) { try { return decodeURIComponent(x.src.split('/').pop()); } catch (e) { return x.src.split('/').pop(); } }
function mediaMatch(x, q) { q = q.trim().toLowerCase(); return !q || (mediaName(x) + ' ' + x.pages.map(function (s) { return pageTitle('/' + (s === 'index' ? '' : s)); }).join(' ')).toLowerCase().indexOf(q) >= 0; }
function viewMedia() {
  var f = 'all', q = '', shown = 60, grid = el('div', { class: 'ad-media' }), count = el('p', { class: 'ad-help', role: 'status' }), more = el('button', { class: 'ad-btn', type: 'button', text: 'להציג עוד', onclick: function () { shown += 60; draw(); } });
  function draw() {
    var l = IDX.media.filter(function (x) { var has = function (r) { return x.pages.some(function (p) { return r.test(p); }); }; return (f === 'all' || (f === 'video' ? x.video : f === 'projects' ? has(/^project-/) : f === 'posts' ? has(/^post-/) : has(/^(?!project-|post-)/))) && mediaMatch(x, q); });
    count.textContent = nf.format(l.length) + ' קבצים. לחצו על קובץ כדי לראות איפה הוא מופיע.';
    rc(grid, l.slice(0, shown).map(function (x) {
      return el('button', { class: 'ad-media__it', type: 'button', 'aria-label': (x.video ? 'סרטון ' : 'תמונה ') + mediaName(x), onclick: function () { mediaInfo(x); } }, x.video ? el('video', { src: x.file + '#t=0.5', muted: true, preload: 'metadata', tabIndex: -1 }) : el('img', { src: x.thumb, alt: '', loading: 'lazy' }), x.video ? el('span', { class: 'ad-media__v', text: 'סרטון' }) : null);
    })); more.hidden = l.length <= shown;
  }
  draw();
  shell([head('מדיה'), count, tools([['all', 'הכל'], ['projects', 'פרויקטים'], ['posts', 'בלוג'], ['site', 'שאר העמודים'], ['video', 'סרטונים']], function (v) { f = v; shown = 60; draw(); }, 'חיפוש לפי עמוד או שם קובץ', function (v) { q = v; shown = 60; draw(); }), grid, el('div', { class: 'ad-more' }, more)]);
}
function mediaInfo(x) {
  var from = document.activeElement, close = function () { m.remove(); if (from && from.isConnected) from.focus(); };
  var m = el('div', { class: 'ad-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': mediaName(x), onclick: function (e) { if (e.target === m) close(); }, onkeydown: function (e) { if (e.key === 'Escape') close(); } },
    el('div', { class: 'ad-modal__box ad-modal__box--wide' }, el('div', { class: 'ad-modal__top' }, el('h3', { dir: 'auto', text: mediaName(x) }), el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'סגירה', text: '✕', onclick: close })),
      x.video ? el('video', { class: 'ad-media__big', src: x.file, controls: true, muted: true }) : el('img', { class: 'ad-media__big', src: x.file, alt: '' }),
      el('p', { class: 'ad-hint' }, [x.size ? el('bdi', { dir: 'ltr', text: x.size[0] + '×' + x.size[1] }) : null, x.size ? ' · ' : null, nf.format(x.kb) + ' ק"ב']),
      el('h4', { text: 'איפה זה מופיע' }), x.pages.length ? el('ul', { class: 'ad-used' }, x.pages.map(function (s) { var sl = s === 'index' ? '' : s, ed = editSlug(sl); return el('li', null, el('span', { text: pageTitle('/' + sl) }), el('a', { class: 'ad-link', href: LIVE + sl, target: '_blank', rel: 'noopener', text: 'צפייה' }), ed ? el('button', { class: 'ad-link', type: 'button', text: 'עריכה', onclick: function () { m.remove(); ed(); } }) : null); })) : el('p', { class: 'ad-hint', text: 'חלק מהעיצוב של האתר' }),
      el('div', { class: 'ad-modal__acts' }, el('a', { class: 'ad-btn ad-btn--sm', href: x.file, download: '', text: 'הורדה' }))));
  document.body.appendChild(m); m.querySelector('button').focus();
}

/* ---------- רשימות ---------- */
function list() {
  if (tab === 'questionnaire') return editQuestionnaire();
  if (tab === 'testimonials') return listTestimonials();
  var arr = D[tab], isP = tab === 'projects', order = false;
  var saveOrder = el('button', { class: 'ad-btn ad-btn--gold', type: 'button', text: 'שמירת הסדר החדש', hidden: true, onclick: async function () { if (await save(tab, 'סידור מחדש של ' + (isP ? 'הפרויקטים' : 'המאמרים'))) { saveOrder.hidden = true; } } });
  var box = el('div', { class: 'ad-list' });
  function draw() {
    rc(box);
    if (!arr.length) box.appendChild(el('div', { class: 'ad-empty', text: 'עדיין אין כאן כלום. לחצו על "הוספה".' }));
    arr.forEach(function (it, i) {
      var url = LIVE + (isP ? 'project-' : 'post-') + it.id;
      box.appendChild(el('article', { class: 'ad-row' },
        it.cover ? el('img', { class: 'ad-row__img', src: preview(it.cover), alt: '', loading: 'lazy' }) : el('div', { class: 'ad-row__img' }),
        el('div', { class: 'ad-row__main' }, el('p', { class: 'ad-row__t' }, it.title || '(בלי כותרת)',
          isP && it.type === 'business' ? el('span', { class: 'ad-tag', text: 'עסקי' }) : null, it.hidden ? el('span', { class: 'ad-tag ad-tag--off', text: 'מוסתר' }) : null),
          el('p', { class: 'ad-row__m', text: isP ? (it.sections || []).length + ' חלקים · ' + (it.suppliers || []).length + ' ספקים' + (it.quote ? ' · יש המלצה' : '') : fmtDate(it.date) + ' · ' + (it.author || 'חיה טאלר') })),
        el('div', { class: 'ad-row__acts' },
          el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'הזזה למעלה', title: 'למעלה', text: '↑', disabled: i === 0, onclick: function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); saveOrder.hidden = false; dirty = true; draw(); } }),
          el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'הזזה למטה', title: 'למטה', text: '↓', disabled: i === arr.length - 1, onclick: function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); saveOrder.hidden = false; dirty = true; draw(); } }),
          it.hidden ? null : el('a', { class: 'ad-btn ad-btn--sm ad-btn--ghost', href: url, target: '_blank', rel: 'noopener', text: 'צפייה' }),
          el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: 'עריכה', onclick: function () { if (!saveOrder.hidden) return toast('קודם שמרו את הסדר החדש'); (isP ? editProject : editPost)(it); } }),
          el('button', { class: 'ad-icon ad-icon--danger', type: 'button', 'aria-label': 'מחיקה', title: 'מחיקה', text: '✕', onclick: async function () {
            if (!await ask('למחוק את "' + (it.title || '') + '"?', 'העמוד יוסר מהאתר. אי אפשר לבטל את זה מכאן.', 'מחיקה', true)) return;
            arr.splice(i, 1); if (await save(tab, 'מחיקה: ' + it.title)) draw(); else { arr.splice(i, 0, it); }
          } }))));
    });
  }
  draw();
  shell([el('div', { class: 'ad-head' }, el('h1', { text: isP ? 'פרויקטים' : 'בלוג' }),
      el('button', { class: 'ad-btn ad-btn--solid', type: 'button', text: isP ? '+ פרויקט חדש' : '+ מאמר חדש', onclick: function () { (isP ? editProject : editPost)(null); } })),
    el('p', { class: 'ad-help', text: isP ? 'הסדר כאן הוא הסדר באתר: ארבעת הראשונים מופיעים בדף הבית.' : 'הסדר כאן הוא הסדר באתר: שלושת הראשונים מופיעים בדף הבית.' }), box], saveOrder);
}
function nextId(arr) { return arr.reduce(function (m, x) { return Math.max(m, +x.id || 0); }, 0) + 1; }
function editorShell(title, form, onSave, onBack) {
  var back = async function () { if (dirty && !await ask('לצאת בלי לשמור?', 'השינויים שלא נשמרו יאבדו.', 'יציאה בלי שמירה', true)) return; dirty = false; (onBack || list)(); };
  shell([el('div', { class: 'ad-head' }, el('button', { class: 'ad-btn ad-btn--ghost', type: 'button', text: '→ חזרה לרשימה', onclick: back }), el('h1', { text: title })), form],
    [el('button', { class: 'ad-btn ad-btn--ghost', type: 'button', text: 'ביטול', onclick: back }), el('button', { class: 'ad-btn ad-btn--gold', type: 'button', text: 'שמירה ופרסום', onclick: onSave })]);
}

/* ---------- פרויקט ---------- */
function editProject(orig) {
  var p = orig ? clone(orig) : { id: nextId(D.projects), title: '', type: 'private', hidden: false, date: today(), categories: ['אדריכלות ועיצוב פנים'], cover: '', intro: '', sections: [{ image: '', text: '' }], suppliersTitle: 'קרדיטים לספקים', suppliers: [], quote: '' };
  dirty = false;
  var form = el('div', { class: 'ad-form' },
    card('פרטי הפרויקט',
      fText('כותרת ראשית', p, 'title', { big: true }),
      el('div', { class: 'ad-grid2' }, fSeg('סוג הפרויקט', p, 'type', [['private', 'פרטי'], ['business', 'עסקי']]), fCheck('להסתיר את הפרויקט מהאתר', p, 'hidden')),
      fImage('תמונה ראשית', p, 'cover', 'מופיעה בראש העמוד, ברשימת הפרויקטים ובדף הבית.'),
      fText('הקדמה', p, 'intro', { multi: true, rows: 8, hint: 'הטקסט שליד התמונה הראשית. כל שורה מופיעה כשורה נפרדת.' })),
    card('תוכן ותמונות', el('p', { class: 'ad-hint', text: 'כל חלק הוא תמונה וטקסט שמופיעים זה ליד זה. אפשר להשאיר רק תמונה או רק טקסט. שתי תמונות צרות ברצף יוצגו זו ליד זו במחשב.' }),
      repeater(p.sections, function (s) { return el('div', null, fImage('תמונה', s, 'image'), fRich('טקסט', s, 'text', { headings: false })); }, function () { return { image: '', text: '' }; }, { name: 'חלק', add: 'הוספת חלק (תמונה + טקסט)' })),
    card('ספקים', fText('כותרת האזור', p, 'suppliersTitle', { hint: 'למשל: קרדיטים לספקים' }),
      repeater(p.suppliers, function (s) { return el('div', { class: 'ad-grid2', style: 'flex:1' }, fText('תחום', s, 'role', { ph: 'למשל: מטבח' }), fText('שם הספק', s, 'name', { ph: 'למשל: טורסקי מטבחים' })); }, function () { return { role: '', name: '' }; }, { name: 'ספק', add: 'הוספת ספק' })),
    card('המלצת לקוח', fText('ההמלצה', p, 'quote', { multi: true, rows: 6, hint: 'מופיעה בסוף עמוד הפרויקט. אפשר להשאיר ריק.' })));
  editorShell(orig ? 'עריכת פרויקט' : 'פרויקט חדש', form, async function () {
    if (!p.title.trim()) return toast('חסרה כותרת', 'err');
    if (!p.cover) return toast('חסרה תמונה ראשית', 'err');
    var i = orig ? D.projects.indexOf(orig) : -1, old = D.projects.slice();
    if (i >= 0) D.projects[i] = p; else D.projects.unshift(p);
    if (await save('projects', (orig ? 'עריכת פרויקט: ' : 'פרויקט חדש: ') + p.title)) list(); else D.projects = old;
  });
}

/* ---------- מאמר ---------- */
function readMin(p) { var w = strip(p.title + ' ' + (p.body || '')).split(' ').filter(Boolean).length; return Math.max(1, Math.ceil(w / 180)); }
function editPost(orig) {
  var p = orig ? clone(orig) : { id: nextId(D.posts), title: '', date: today(), author: 'חיה טאלר', readMinutes: null, categories: ['אדריכלות ועיצוב פנים'], cover: '', excerpt: '', body: '' };
  dirty = false;
  var cats = { v: (p.categories || []).join(', ') }, auto = el('span');
  var upd = function () { auto.textContent = 'חישוב אוטומטי: ' + readMin(p) + ' דקות'; };
  var form = el('div', { class: 'ad-form' },
    card('פרטי המאמר',
      fText('כותרת', p, 'title', { big: true, on: upd }),
      fImage('תמונה ראשית', p, 'cover', 'מופיעה בראש המאמר וברשימת המאמרים.'),
      el('div', { class: 'ad-grid2' }, fText('מחבר', p, 'author'), fText('תאריך', p, 'date', { type: 'date', dir: 'ltr' })),
      el('div', { class: 'ad-grid2' }, fText('זמן קריאה (דקות)', p, 'readMinutes', { type: 'number', hint: 'להשאיר ריק לחישוב אוטומטי' }), el('div', { class: 'ad-field' }, el('span', { class: 'ad-label', text: ' ' }), el('p', { class: 'ad-hint' }, auto))),
      fText('קטגוריות', cats, 'v', { hint: 'מופרדות בפסיק. מאמרים עם קטגוריה משותפת מוצגים יחד בסוף המאמר.', on: function () { p.categories = cats.v.split(',').map(function (s) { return s.trim(); }).filter(Boolean); } }),
      fText('תקציר קצר', p, 'excerpt', { multi: true, rows: 3, hint: 'משפט-שניים לגוגל ולשיתוף ברשתות. לא מופיע במאמר עצמו.' })),
    card('תוכן המאמר', (function () { var r = fRich('', p, 'body', { images: true, tall: true, ph: 'כתבו את המאמר כאן. אפשר להוסיף כותרות, רשימות ותמונות.' }); r.addEventListener('input', upd); return r; })()));
  upd();
  editorShell(orig ? 'עריכת מאמר' : 'מאמר חדש', form, async function () {
    if (!p.title.trim()) return toast('חסרה כותרת', 'err');
    if (!p.cover) return toast('חסרה תמונה ראשית', 'err');
    var t = document.createElement('template'); t.innerHTML = p.body || '';
    var BLOCK = /^(P|H[1-6]|UL|OL|FIGURE|BLOCKQUOTE|DIV|TABLE|HR)$/, cur = null;
    [].slice.call(t.content.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && BLOCK.test(n.tagName)) { cur = null; return; }
      if (n.nodeType === 3 && !n.textContent.trim() && !cur) return;
      if (!cur) { cur = document.createElement('p'); t.content.insertBefore(cur, n); }
      cur.appendChild(n);
    });
    t.content.querySelectorAll('img').forEach(function (im) { if (!im.getAttribute('alt')) im.setAttribute('alt', 'תמונה להמחשה — ' + p.title); im.setAttribute('loading', 'lazy'); im.setAttribute('decoding', 'async'); });
    p.body = t.innerHTML;
    if (!p.excerpt) p.excerpt = strip(p.body).slice(0, 160);
    var i = orig ? D.posts.indexOf(orig) : -1, old = D.posts.slice();
    if (i >= 0) D.posts[i] = p; else D.posts.unshift(p);
    if (await save('posts', (orig ? 'עריכת מאמר: ' : 'מאמר חדש: ') + p.title)) list(); else D.posts = old;
  });
}

/* ---------- המלצות ---------- */
function listTestimonials() {
  var T = D.testimonials, projs = D.projects;
  var box = el('div', { class: 'ad-list' });
  var saveOrder = el('button', { class: 'ad-btn ad-btn--gold', type: 'button', text: 'שמירת הסדר החדש', hidden: true, onclick: async function () { if (await save('testimonials', 'סידור מחדש של ההמלצות')) saveOrder.hidden = true; } });
  function textOf(t) { if (t.fromProject) { var pr = projs.find(function (x) { return x.id === t.project; }); return pr ? pr.quote : ''; } return t.text; }
  function draw() {
    rc(box);
    T.items.forEach(function (t, i) {
      box.appendChild(el('article', { class: 'ad-row' },
        t.photo ? el('img', { class: 'ad-row__img', src: preview(t.photo), alt: '', loading: 'lazy' }) : null,
        el('div', { class: 'ad-row__main' }, el('p', { class: 'ad-row__t', text: t.title || t.name || t.who || '(בלי כותרת)' }),
          el('p', { class: 'ad-row__m', text: [t.who || t.name, t.fromProject ? 'הטקסט מעמוד הפרויקט' : '', strip(textOf(t)).slice(0, 90) + '…'].filter(Boolean).join(' · ') })),
        el('div', { class: 'ad-row__acts' },
          el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'הזזה למעלה', text: '↑', disabled: i === 0, onclick: function () { T.items.splice(i - 1, 0, T.items.splice(i, 1)[0]); saveOrder.hidden = false; dirty = true; draw(); } }),
          el('button', { class: 'ad-icon', type: 'button', 'aria-label': 'הזזה למטה', text: '↓', disabled: i === T.items.length - 1, onclick: function () { T.items.splice(i + 1, 0, T.items.splice(i, 1)[0]); saveOrder.hidden = false; dirty = true; draw(); } }),
          el('button', { class: 'ad-btn ad-btn--sm', type: 'button', text: 'עריכה', onclick: function () { if (!saveOrder.hidden) return toast('קודם שמרו את הסדר החדש'); editTestimonial(t); } }),
          el('button', { class: 'ad-icon ad-icon--danger', type: 'button', 'aria-label': 'מחיקה', text: '✕', onclick: async function () {
            if (!await ask('למחוק את ההמלצה?', 'היא תוסר מעמוד "לקוחות מספרים".', 'מחיקה', true)) return;
            T.items.splice(i, 1); if (await save('testimonials', 'מחיקת המלצה')) draw(); else T.items.splice(i, 0, t);
          } }))));
    });
  }
  draw();
  shell([el('div', { class: 'ad-head' }, el('h1', { text: 'המלצות' }),
      el('button', { class: 'ad-btn', type: 'button', text: 'ציטוטים בדף הבית', onclick: editHomeQuotes }),
      el('button', { class: 'ad-btn ad-btn--solid', type: 'button', text: '+ המלצה חדשה', onclick: function () { editTestimonial(null); } })),
    el('p', { class: 'ad-help', text: 'ההמלצות המלאות בעמוד "לקוחות מספרים", לפי הסדר כאן. הציטוטים הקצרים בסליידר של דף הבית נערכים בכפתור "ציטוטים בדף הבית".' }), box], saveOrder);
}
function editTestimonial(orig) {
  var t = orig ? clone(orig) : { id: 't' + Date.now().toString(36), name: '', who: '', title: '', project: null, fromProject: false, text: '', short: false };
  dirty = false;
  var sel = el('select', { class: 'ad-in', onchange: function () { t.project = sel.value ? +sel.value : null; dirty = true; drawText(); } },
    el('option', { value: '', text: 'בלי קישור לפרויקט' }), D.projects.map(function (p) { return el('option', { value: p.id, text: p.title + (p.hidden ? ' (מוסתר)' : ''), selected: p.id === t.project }); }));
  var textBox = el('div');
  function drawText() {
    var pr = D.projects.find(function (x) { return x.id === t.project; });
    rc(textBox, pr ? fCheck('להציג את ההמלצה שכתובה בעמוד הפרויקט', t, 'fromProject', drawText) : null,
      t.fromProject && pr ? el('div', { class: 'ad-field' }, el('span', { class: 'ad-label', text: 'הטקסט (נערך בעמוד הפרויקט)' }), el('p', { class: 'ad-hint', style: 'white-space:pre-line', text: pr.quote || '(אין המלצה בפרויקט)' }))
        : fText('נוסח ההמלצה', t, 'text', { multi: true, rows: 14, hint: 'כמו שנכתבה. שורה ריקה = פסקה חדשה.' }));
    if (!pr) t.fromProject = false;
  }
  drawText();
  var form = el('div', { class: 'ad-form' }, card('פרטי ההמלצה',
    fText('כותרת הכרטיס', t, 'title', { big: true, hint: 'משפט קצר מתוך ההמלצה' }),
    el('div', { class: 'ad-grid2' }, fText('שם הממליצים', t, 'who', { hint: 'למשל: משפחת לדרמן' }), field('פרויקט מקושר', 'מוסיף קישור לעמוד הפרויקט', sel)),
    fImage('תמונת הממליצים', t, 'photo', 'לא חובה. מופיעה בכרטיס במקום תמונת הפרויקט. בלי תמונה מוצגת תמונת הפרויקט.')), card('הטקסט', textBox));
  editorShell(orig ? 'עריכת המלצה' : 'המלצה חדשה', form, async function () {
    if (!t.fromProject && !String(t.text).trim()) return toast('חסר נוסח ההמלצה', 'err');
    if (!t.who && t.name) t.who = t.name;
    var i = orig ? D.testimonials.items.indexOf(orig) : -1, old = D.testimonials.items.slice();
    if (i >= 0) D.testimonials.items[i] = t; else D.testimonials.items.unshift(t);
    if (await save('testimonials', orig ? 'עריכת המלצה' : 'המלצה חדשה')) listTestimonials(); else D.testimonials.items = old;
  }, listTestimonials);
}
function editHomeQuotes() {
  var home = clone(D.testimonials.home || []); dirty = false;
  var form = el('div', { class: 'ad-form' }, card('ציטוטים קצרים בסליידר של דף הבית',
    el('p', { class: 'ad-hint', text: 'כל ציטוט הוא כרטיס אחד. כל שורה בציטוט מופיעה כשורה נפרדת בכרטיס.' }),
    repeater(home, function (q) { return el('div', null, fText('הציטוט', q, 'text', { multi: true, rows: 3 }), fText('שם', q, 'who')); }, function () { return { text: '', who: '' }; }, { name: 'ציטוט', add: 'הוספת ציטוט' })));
  editorShell('ציטוטים בדף הבית', form, async function () {
    var old = D.testimonials.home; D.testimonials.home = home.filter(function (q) { return q.text.trim(); });
    if (await save('testimonials', 'עריכת הציטוטים בדף הבית')) listTestimonials(); else D.testimonials.home = old;
  }, listTestimonials);
}

/* ---------- שאלון התאמה ---------- */
var QTYPES = [['text', 'תשובה קצרה'], ['textarea', 'תשובה ארוכה'], ['radio', 'בחירה מרשימה'], ['scale', 'סולם 1–5'], ['tel', 'טלפון'], ['email', 'אימייל']];
function editQuestionnaire() {
  var Q = clone(D.questionnaire), intro = { v: (Q.intro || []).join('\n') }; dirty = false;
  function qEditor(q) {
    var extra = el('div');
    function drawExtra() {
      if (q.type === 'radio') {
        var rows = (q.opts || []).map(function (o) { return Array.isArray(o) ? { t: o[0], p: o[1], arr: true } : { t: o, p: null }; });
        var syncOpts = function () { q.opts = rows.map(function (r) { return r.p != null && r.p !== '' ? [r.t, +r.p] : r.t; }); };
        rc(extra, el('span', { class: 'ad-label', text: 'אפשרויות' }), el('p', { class: 'ad-hint', text: 'ניקוד: מספר להערכת מחיר שנשלח רק לחיה. אפשר להשאיר ריק.' }),
          (function () { var r = repeater(rows, function (o) { return el('div', { class: 'ad-grid2', style: 'flex:1;grid-template-columns:1fr 130px' }, fText('', o, 't', { ph: 'נוסח האפשרות', on: syncOpts }), fText('', o, 'p', { type: 'number', ph: 'ניקוד', on: syncOpts })); }, function () { return { t: '', p: null }; }, { inline: true, add: 'הוספת אפשרות' });
            r.addEventListener('click', function () { setTimeout(syncOpts); }); return r; })(),
          fCheck('להוסיף אפשרות "אחר" עם שדה טקסט', q, 'other'));
      } else if (q.type === 'scale') {
        if (q.min == null) { q.min = 1; q.max = 5; q.lo = 'פחות חשוב'; q.hi = 'מאוד חשוב'; }
        rc(extra, el('div', { class: 'ad-grid2' }, fText('תווית בצד הנמוך', q, 'lo'), fText('תווית בצד הגבוה', q, 'hi')));
      } else rc(extra);
    }
    drawExtra();
    if (!q.name) q.name = 'q' + Date.now().toString(36);
    return el('div', null, fText('השאלה', q, 'label'), fText('הסבר קטן מתחת לשאלה', q, 'note', { hint: 'לא חובה' }),
      el('div', { class: 'ad-grid2' }, fSeg('סוג התשובה', q, 'type', QTYPES, drawExtra), fCheck('שאלת חובה', q, 'req')), extra);
  }
  var form = el('div', { class: 'ad-form' },
    card('פתיחה', fText('טקסט הפתיחה', intro, 'v', { multi: true, rows: 4, hint: 'כל שורה היא פסקה.', on: function () { Q.intro = intro.v.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); } })),
    card('חלקי השאלון', el('p', { class: 'ad-hint', text: 'השאלון מחולק לחלקים, וכל חלק הוא מסך. בתוך כל חלק אפשר להוסיף, למחוק ולסדר שאלות.' }),
      repeater(Q.parts, function (pt) {
        return el('div', null, el('div', { class: 'ad-grid2' }, fText('כותרת החלק', pt, 'title'), fText('תווית קטנה באנגלית', pt, 'label', { dir: 'ltr', ph: 'PART 01' })),
          fText('הסבר בראש החלק', pt, 'intro', { multi: true, rows: 2, hint: 'לא חובה' }),
          el('span', { class: 'ad-label', text: 'שאלות' }), repeater(pt.qs, qEditor, function () { return { name: '', label: '', type: 'text', req: false }; }, { name: 'שאלה', add: 'הוספת שאלה' }));
      }, function () { return { label: 'PART 0' + (Q.parts.length), title: '', intro: '', qs: [] }; }, { name: 'חלק', add: 'הוספת חלק' })));
  shell([el('div', { class: 'ad-head' }, el('h1', { text: 'שאלון התאמה' }), el('a', { class: 'ad-btn ad-btn--sm ad-btn--ghost', href: LIVE + 'questionnaire', target: '_blank', rel: 'noopener', text: 'צפייה בשאלון' })),
    el('p', { class: 'ad-help', text: 'שימו לב: שינוי של שאלה קיימת משנה גם את מה שנשלח לחיה בתשובות הבאות.' }), form],
    el('button', { class: 'ad-btn ad-btn--gold', type: 'button', text: 'שמירה ופרסום', onclick: async function () {
      var bad = Q.parts.some(function (pt) { return pt.qs.some(function (q) { return !String(q.label).trim() || (q.type === 'radio' && !(q.opts || []).length); }); });
      if (bad) return toast('יש שאלה בלי נוסח, או שאלת בחירה בלי אפשרויות', 'err');
      Q.parts.forEach(function (pt) { pt.qs.forEach(function (q) { ['note', 'autocomplete'].forEach(function (k) { if (q[k] === '') delete q[k]; }); if (q.type !== 'radio') { delete q.opts; delete q.other; } if (q.type !== 'scale') { delete q.min; delete q.max; delete q.lo; delete q.hi; } if (!q.req) delete q.req; }); if (!pt.intro) delete pt.intro; });
      var old = D.questionnaire; D.questionnaire = Q;
      if (!await save('questionnaire', 'עריכת שאלון ההתאמה')) D.questionnaire = old; else editQuestionnaire();
    } }));
}

/* ---------- כניסה ---------- */
async function loadAll() {
  var done = busy('טוענת את התוכן…');
  try {
    ME = await api('me');
    var r = await Promise.all([readJSON(FILES.projects), readJSON(FILES.posts), readJSON(FILES.testimonials), readJSON(FILES.questionnaire), readJSON('build/opt-images.json'), fetch('assets/admin-index.json', { cache: 'no-store' }).then(function (x) { return x.ok ? x.json() : IDX; }), api('home').catch(function () { return null; }), api('last').catch(function () { return null; })]);
    D = { projects: r[0], posts: r[1], testimonials: r[2], questionnaire: r[3] }; OPT = r[4]; IDX = r[5]; HOME = r[6]; if (HOME) { HOME.last = r[7]; waiting = HOME.waiting; }
    done(); var t = location.hash.slice(1); tab = NAV.some(function (n) { return n[0] === t; }) ? t : 'home'; show();
  } catch (e) {
    done(); ME = { name: '' }; console.error(e);
    gate(e.status === 401 ? '' : e.code === 'setup' ? 'הפאנל עוד לא הוגדר ב-Cloudflare.' : e.code === 'github' ? 'אין חיבור למאגר של האתר. ייתכן שמפתח הגישה חסר או פג תוקף.' : 'לא הצלחתי לטעון את התוכן. בדקו את החיבור ונסו שוב.');
  }
}
function gate(msg) {
  document.title = 'ניהול האתר | חיה טאלר';
  var pass = el('input', { class: 'ad-in', type: 'password', autocomplete: 'current-password', id: 'pw', required: true }), err = el('p', { class: 'ad-err', role: 'alert', text: msg || '' });
  var enter = async function (e) {
    e.preventDefault(); err.textContent = ''; var done = busy('בודקת…');
    try { await api('login', { method: 'POST', body: { password: pass.value } }); done(); loadAll(); }
    catch (x) { done(); err.textContent = x.status === 401 ? 'הסיסמה שגויה' : x.status === 429 ? 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.' : x.code === 'setup' ? 'הפאנל עוד לא הוגדר ב-Cloudflare, או שסיסמת הניהול קצרה מ-14 תווים.' : 'משהו השתבש. נסו שוב.'; pass.select(); }
  };
  rc(app, el('div', { class: 'ad-gate' }, el('form', { class: 'ad-gate__box', onsubmit: enter },
    el('img', { src: 'images/logo-taler.png', alt: 'TALER' }), el('h1', { text: 'ניהול האתר' }), el('p', { class: 'sub', text: 'פניות, כניסות ועריכת התוכן' }),
    el('div', { class: 'ad-field' }, el('label', { for: 'pw', text: 'סיסמה' }), pass), err,
    el('button', { class: 'ad-btn ad-btn--dark ad-btn--wide', type: 'submit', text: 'כניסה' }))));
  pass.focus();
}
if (/\.github\.io$/.test(location.hostname)) rc(app, el('div', { class: 'ad-gate' }, el('div', { class: 'ad-gate__box' }, el('h1', { text: 'הפאנל עבר' }), el('p', { class: 'sub' }, el('a', { href: 'https://taler-arc.com/admin', text: 'לפאנל הניהול החדש' })))));
else loadAll();
})();
