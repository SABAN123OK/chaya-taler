/* עמוד הניהול של האתר (admin.html).
   התוכן נשמר בקובצי data/*.json במאגר ב-GitHub. כל שמירה כאן יוצרת עדכון (commit) במאגר,
   ו-GitHub Actions בונה מחדש את עמודי האתר (.github/workflows/build-site.yml).
   ההרשאה לכתוב למאגר היא מפתח גישה של GitHub, שנשמר מוצפן בסיסמת הניהול (data/admin-key.json).
   בלי הסיסמה אי אפשר לפענח אותו. */
(function () {
'use strict';
var OWNER = 'SABAN123OK', REPO = 'chaya-taler', BRANCH = 'main', KEY_PATH = 'data/admin-key.json';
var LIVE = 'https://saban123ok.github.io/chaya-taler/';
var API = 'https://api.github.com/repos/' + OWNER + '/' + REPO;
var app = document.getElementById('app');
/* מצב בדיקה מקומי (localhost/admin.html?local): קורא את הקבצים מהתיקייה ולא שומר כלום */
var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]local\b/.test(location.search);
var token = sessionStorage.getItem('ct-admin-token') || '';
var D = {}, OPT = {}, SIZES = {}, pending = new Map(), tab = 'projects', dirty = false;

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
function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fmtDate(d) { if (!d) return ''; var a = d.split('-'); return +a[2] + '.' + +a[1] + '.' + a[0]; }
function strip(h) { var t = document.createElement('div'); t.innerHTML = h || ''; return t.textContent.replace(/\s+/g, ' ').trim(); }

/* ---------- הצפנת מפתח הגישה בסיסמה ---------- */
async function keyFrom(pass, salt) {
  var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 400000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(secret, pass) {
  var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  var c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await keyFrom(pass, salt), new TextEncoder().encode(secret));
  return { v: 1, salt: b64(salt), iv: b64(iv), data: b64(c) };
}
async function unlock(box, pass) {
  var p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await keyFrom(pass, unb64(box.salt)), unb64(box.data));
  return new TextDecoder().decode(p);
}

/* ---------- GitHub ---------- */
async function gh(path, opt) {
  opt = opt || {};
  var r = await fetch(path.indexOf('http') === 0 ? path : API + path, {
    method: opt.method || 'GET', cache: 'no-store', body: opt.body ? JSON.stringify(opt.body) : undefined,
    headers: Object.assign({ Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      opt.tok === false ? {} : { Authorization: 'Bearer ' + (opt.tok || token) }, opt.body ? { 'Content-Type': 'application/json' } : {})
  });
  if (!r.ok) { var e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return opt.raw ? r.text() : r.status === 204 ? null : r.json();
}
async function readJSON(path) { if (LOCAL) return (await fetch(path + '?t=' + Date.now(), { cache: 'no-store' })).json(); return JSON.parse(await gh('/contents/' + path + '?ref=' + BRANCH + '&t=' + Date.now(), { raw: true })); }
/* עדכון אחד (commit) עם כמה קבצים. files: [{path, text} | {path, bytes(base64)}] */
async function commit(files, msg) {
  if (LOCAL) { (window.__commits = window.__commits || []).push({ msg: msg, files: files.map(function (f) { return f.path; }), data: files }); return 'local'; }
  var tree = [];
  for (var i = 0; i < files.length; i++) {
    var f = files[i], b = await gh('/git/blobs', { method: 'POST', body: f.bytes ? { content: f.bytes, encoding: 'base64' } : { content: f.text, encoding: 'utf-8' } });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha });
  }
  for (var n = 0; ; n++) {
    var ref = await gh('/git/ref/heads/' + BRANCH + '?t=' + Date.now()), base = ref.object.sha, c = await gh('/git/commits/' + base);
    var t = await gh('/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: tree } });
    var nc = await gh('/git/commits', { method: 'POST', body: { message: msg, tree: t.sha, parents: [base] } });
    try { await gh('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: nc.sha } }); return nc.sha; }
    catch (e) { if (n > 3) throw e; await new Promise(function (r) { setTimeout(r, 1500); }); }
  }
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
function pickFile(cb) {
  var i = el('input', { type: 'file', accept: 'image/*', style: 'position:fixed;left:-99px' });
  i.onchange = async function () { if (!i.files[0]) return; var done = busy('מכינה את התמונה…'); try { cb(await makeImage(i.files[0])); } catch (e) { toast('לא הצלחתי לקרוא את התמונה', 'err'); } finally { done(); i.remove(); } };
  document.body.appendChild(i); i.click();
}

/* ---------- שמירה ---------- */
var FILES = { projects: 'data/projects.json', posts: 'data/posts.json', testimonials: 'data/testimonials.json', questionnaire: 'data/questionnaire.json' };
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
    done(); toast(e.status === 401 || e.status === 403 ? 'אין הרשאה לשמור. ייתכן שמפתח הגישה פג תוקף.' : 'השמירה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.', 'err', 7000); console.error(e); return false;
  }
}
/* מעקב אחרי בניית האתר אחרי השמירה */
function watch(sha) {
  var box = document.getElementById('ad-status'); if (!box) return;
  var set = function (cls, t) { rc(box, el('span', { class: 'ad-dot' + (cls ? ' ad-dot--' + cls : '') }), el('span', { text: t })); };
  if (sha === 'local') { set('ok', 'מצב בדיקה: לא נשמר באמת'); toast('מצב בדיקה: לא נשמר באמת', 'ok'); return; }
  set('', 'נשמר. האתר מתעדכן עכשיו (כדקה-שתיים)…'); toast('נשמר בהצלחה', 'ok');
  var n = 0, iv = setInterval(async function () {
    if (++n > 40) { clearInterval(iv); set('ok', 'נשמר. השינוי יופיע באתר בדקות הקרובות.'); return; }
    try {
      var r = await gh('/actions/runs?head_sha=' + sha + '&t=' + Date.now()), run = r.workflow_runs[0]; if (!run) return;
      if (run.status === 'completed') { clearInterval(iv); if (run.conclusion === 'success') set('ok', 'עודכן! השינוי יופיע באתר תוך דקה.'); else set('err', 'בניית האתר נכשלה. התוכן נשמר, אבל לא פורסם. כדאי לפנות לתמיכה.'); }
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
var TABS = [['projects', 'פרויקטים'], ['posts', 'בלוג'], ['testimonials', 'המלצות'], ['questionnaire', 'שאלון התאמה']];
function shell(content, bar) {
  rc(app, 
    el('header', { class: 'ad-top' }, el('img', { src: 'images/logo-taler.png', alt: 'TALER' }), el('span', { class: 'ad-top__t', text: 'ניהול האתר' }),
      el('a', { class: 'ad-btn ad-btn--sm', href: LIVE, target: '_blank', rel: 'noopener', text: 'לצפייה באתר' }),
      el('button', { class: 'ad-btn ad-btn--sm ad-btn--ghost', type: 'button', text: 'יציאה', onclick: function () { sessionStorage.removeItem('ct-admin-token'); token = ''; gate(); } })),
    el('nav', { class: 'ad-tabs', 'aria-label': 'אזורי ניהול' }, TABS.map(function (t) {
      return el('button', { class: 'ad-tab', type: 'button', 'aria-current': String(tab === t[0]), text: t[1], onclick: async function () { if (dirty && !await ask('לצאת בלי לשמור?', 'השינויים שלא נשמרו יאבדו.', 'יציאה בלי שמירה', true)) return; dirty = false; tab = t[0]; list(); } });
    })),
    el('main', { class: 'ad-main', id: 'main' }, content),
    el('div', { class: 'ad-bar' }, el('div', { class: 'ad-bar__in' }, el('div', { class: 'ad-bar__msg ad-status', id: 'ad-status' }), bar || null)));
  scrollTo(0, 0);
}
addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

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
      var url = LIVE + (isP ? 'project-' : 'post-') + it.id + '.html';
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
  shell([el('div', { class: 'ad-head' }, el('h2', { text: isP ? 'פרויקטים' : 'בלוג' }),
      el('button', { class: 'ad-btn ad-btn--solid', type: 'button', text: isP ? '+ פרויקט חדש' : '+ מאמר חדש', onclick: function () { (isP ? editProject : editPost)(null); } })),
    el('p', { class: 'ad-help', text: isP ? 'הסדר כאן הוא הסדר באתר: ארבעת הראשונים מופיעים בדף הבית.' : 'הסדר כאן הוא הסדר באתר: שלושת הראשונים מופיעים בדף הבית.' }), box], saveOrder);
}
function nextId(arr) { return arr.reduce(function (m, x) { return Math.max(m, +x.id || 0); }, 0) + 1; }
function editorShell(title, form, onSave, onBack) {
  var back = async function () { if (dirty && !await ask('לצאת בלי לשמור?', 'השינויים שלא נשמרו יאבדו.', 'יציאה בלי שמירה', true)) return; dirty = false; (onBack || list)(); };
  shell([el('div', { class: 'ad-head' }, el('button', { class: 'ad-btn ad-btn--ghost', type: 'button', text: '→ חזרה לרשימה', onclick: back }), el('h2', { text: title })), form],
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
  shell([el('div', { class: 'ad-head' }, el('h2', { text: 'המלצות' }),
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
  shell([el('div', { class: 'ad-head' }, el('h2', { text: 'שאלון התאמה' }), el('a', { class: 'ad-btn ad-btn--sm ad-btn--ghost', href: LIVE + 'questionnaire.html', target: '_blank', rel: 'noopener', text: 'צפייה בשאלון' })),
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
    var r = await Promise.all([readJSON(FILES.projects), readJSON(FILES.posts), readJSON(FILES.testimonials), readJSON(FILES.questionnaire), readJSON('build/opt-images.json')]);
    D = { projects: r[0], posts: r[1], testimonials: r[2], questionnaire: r[3] }; OPT = r[4]; done(); list();
  } catch (e) { done(); if (e.status === 401) { sessionStorage.removeItem('ct-admin-token'); token = ''; gate('פג תוקף מפתח הגישה. צריך להגדיר אותו מחדש.'); } else gate('לא הצלחתי לטעון את התוכן. בדקו את החיבור ונסו שוב.'); }
}
async function gate(msg) {
  var box = null;
  try { var r = await fetch(KEY_PATH + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) box = await r.json(); } catch (e) {}
  if (!box) return setup();
  var pass = el('input', { class: 'ad-in', type: 'password', autocomplete: 'current-password', id: 'pw' }), err = el('p', { class: 'ad-err', role: 'alert', text: msg || '' });
  var go = async function (e) {
    e.preventDefault(); err.textContent = ''; var done = busy('בודקת…');
    try { token = await unlock(box, pass.value); sessionStorage.setItem('ct-admin-token', token); done(); loadAll(); }
    catch (x) { done(); err.textContent = 'הסיסמה שגויה'; pass.select(); }
  };
  rc(app, el('div', { class: 'ad-gate' }, el('form', { class: 'ad-gate__box', onsubmit: go },
    el('img', { src: 'images/logo-taler.png', alt: 'TALER' }), el('h1', { text: 'ניהול האתר' }), el('p', { class: 'sub', text: 'כניסה לעריכת הפרויקטים, הבלוג, ההמלצות והשאלון' }),
    el('div', { class: 'ad-field' }, el('label', { for: 'pw', text: 'סיסמה' }), pass), err,
    el('button', { class: 'ad-btn ad-btn--solid', type: 'submit', style: 'width:100%;justify-content:center;margin-top:8px', text: 'כניסה' }))));
  pass.focus();
}
/* הגדרה ראשונה: מפתח גישה של GitHub (fine-grained, רק למאגר הזה, Contents: Read and write) נשמר מוצפן בסיסמה */
function setup() {
  var tk = el('input', { class: 'ad-in', type: 'password', autocomplete: 'off', dir: 'ltr', id: 'tk' }), p1 = el('input', { class: 'ad-in', type: 'password', autocomplete: 'new-password', id: 'p1' }), p2 = el('input', { class: 'ad-in', type: 'password', autocomplete: 'new-password', id: 'p2' });
  var err = el('p', { class: 'ad-err', role: 'alert' });
  var link = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('chaya-site-admin') + '&description=' + encodeURIComponent('עמוד הניהול של אתר חיה טאלר') + '&target_name=' + OWNER + '&expires_in=366&contents=write&actions=read';
  var go = async function (e) {
    e.preventDefault(); err.textContent = '';
    if (p1.value.length < 16) return err.textContent = 'הסיסמה צריכה להיות באורך 16 תווים לפחות. הכי פשוט: משפט של 4-5 מילים';
    if (p1.value !== p2.value) return err.textContent = 'הסיסמאות לא זהות';
    var done = busy('בודקת את המפתח…');
    try {
      var repo = await gh('', { tok: tk.value.trim() });
      if (!repo.permissions || !repo.permissions.push) throw Object.assign(new Error('no push'), { status: 403 });
      token = tk.value.trim(); var box = await lock(token, p1.value);
      await commit([{ path: KEY_PATH, text: JSON.stringify(box) + '\n' }], 'הגדרת הכניסה לעמוד הניהול');
      sessionStorage.setItem('ct-admin-token', token); done(); toast('הכניסה הוגדרה. מעכשיו נכנסים עם הסיסמה בלבד.', 'ok', 6000); loadAll();
    } catch (x) { done(); err.textContent = x.status === 401 ? 'המפתח לא תקין' : x.status === 403 || x.status === 404 ? 'למפתח אין הרשאת כתיבה למאגר chaya-taler' : 'משהו השתבש. נסו שוב.'; }
  };
  rc(app, el('div', { class: 'ad-gate' }, el('form', { class: 'ad-gate__box ad-gate__box--wide', onsubmit: go },
    el('img', { src: 'images/logo-taler.png', alt: 'TALER' }), el('h1', { text: 'הגדרה ראשונה' }), el('p', { class: 'sub', text: 'פעם אחת בלבד. אחר כך נכנסים עם הסיסמה.' }),
    el('ol', null,
      el('li', null, 'פותחים את ', el('a', { href: link, target: '_blank', rel: 'noopener', text: 'יצירת מפתח גישה ב-GitHub' }), ' (מחוברים לחשבון שבו נמצא האתר).'),
      el('li', { text: 'ב-Repository access בוחרים Only select repositories ואת chaya-taler.' }),
      el('li', { text: 'ב-Permissions: Contents → Read and write, ו-Actions → Read-only.' }),
      el('li', { text: 'לוחצים Generate token, מעתיקים את המפתח ומדביקים כאן.' })),
    el('div', { class: 'ad-field' }, el('label', { for: 'tk', text: 'מפתח הגישה' }), tk),
    el('div', { class: 'ad-grid2' }, el('div', { class: 'ad-field' }, el('label', { for: 'p1', text: 'סיסמת ניהול' }), p1), el('div', { class: 'ad-field' }, el('label', { for: 'p2', text: 'שוב את הסיסמה' }), p2)),
    err, el('button', { class: 'ad-btn ad-btn--solid', type: 'submit', style: 'width:100%;justify-content:center;margin-top:8px', text: 'שמירה וכניסה' }))));
}
if (LOCAL) { token = 'local'; loadAll(); } else if (token) loadAll(); else gate();
})();
