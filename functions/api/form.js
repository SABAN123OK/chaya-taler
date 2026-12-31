// Cloudflare Pages Function: POST /api/form
// כל הטפסים באתר (יצירת קשר, שאלון התאמה, סדרת הסרטונים) שולחים לכאן JSON.
// הפנייה נשלחת לחיה במייל דרך Resend. מי שנרשם לסדרת הסרטונים נוסף גם לרשימה "סדרת סרטונים" ברב מסר.
//
// משתני סביבה (Cloudflare > Workers & Pages > הפרויקט > Settings > Variables and Secrets):
//   RESEND_API_KEY        (סוד)  מפתח API של Resend
//   FORM_TO                      לאן נשלחות הפניות, למשל המייל של חיה. אפשר כמה כתובות מופרדות בפסיק
//   FORM_FROM                    שולח מדומיין מאומת ב-Resend, למשל: אתר חיה טאלר <site@taler-arc.com>
//   ALLOWED_HOSTS                (רשות) דומיינים שמהם מותר לשלוח. ברירת מחדל: taler-arc.com, www.taler-arc.com וכתובות הפרויקט ב-chaya-taler.pages.dev
//   DB                           (רשות, D1) הפנייה נשמרת גם בפאנל הניהול. בלי DB הכל עובד כרגיל, רק במייל
//   RESPONDER_FORM_ID            (רשות) מזהה טופס ההרשמה ברב מסר. ברירת מחדל: "דף נחיתה - סדרת סרטונים" (לא סודי)

import { db } from '../../server/db.js';

const SERIES = 'סדרת הסרטונים במתנה';
const RESPONDER_FORM_ID = '2901393';
const FORMS = new Set(['יצירת קשר', 'שאלון התאמה', 'סדרת הסרטונים במתנה']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BYTES = 60000;
// הגנה מספאם: שדה מלכודת, זמן מילוי מינימלי, קישורים, והגבלת כמות לכל כתובת IP.
// פנייה שנחסמת מקבלת שגיאה גלויה (עם הטלפון והמייל), כדי שפנייה אמיתית לא תיעלם בשקט.
const MIN_MS = 2500, MAX_SENDS = 5, WINDOW_S = 600;
const URL_RE = /https?:\/\/|www\./gi;
const links = (s) => (String(s ?? '').match(URL_RE) || []).length;
function looksLikeSpam(d) {
  if (d.extra) return true;
  if (!(typeof d.ms === 'number' && d.ms >= MIN_MS)) return true;
  if (links(d.name) || links(d.family) || links(d.phone)) return true;
  return links(d.message) > 3;
}
// עד 5 שליחות ב-10 דקות מאותה כתובת. הכתובת נשמרת מקודדת (SHA-256) במטמון של Cloudflare, ונמחקת מעצמה. תקלה במטמון לא חוסמת אף אחד.
async function tooMany(request) {
  try {
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip) return false;
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ct-form:' + ip)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const key = new Request(new URL('/api/form-limit/' + hash, request.url).href), now = Date.now();
    const hit = await caches.default.match(key);
    const sent = (hit ? await hit.json() : []).filter((t) => now - t < WINDOW_S * 1000);
    if (sent.length >= MAX_SENDS) return true;
    await caches.default.put(key, new Response(JSON.stringify([...sent, now]), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${WINDOW_S}` } }));
  } catch (e) { console.log('rate limit skipped:', e.message); }
  return false;
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n = 4000) => String(s ?? '').trim().slice(0, n);

function hostAllowed(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  const list = (env.ALLOWED_HOSTS || 'taler-arc.com,www.taler-arc.com').split(',').map((h) => h.trim()).filter(Boolean);
  return list.includes(host) || host === 'chaya-taler.pages.dev' || host.endsWith('.chaya-taler.pages.dev');
}

function emailHtml(d) {
  const rows = [];
  const row = (k, v) => { if (v !== undefined && v !== null && String(v).trim() !== '') rows.push(`<tr><th align="right" style="padding:6px 10px;background:#f3f5f4;white-space:nowrap;vertical-align:top">${esc(k)}</th><td style="padding:6px 10px;white-space:pre-wrap">${esc(v)}</td></tr>`); };
  row('טופס', d.form);
  row('שם', d.name); row('משפחה', d.family); row('טלפון', d.phone); row('מייל', d.email);
  row('סוג פרויקט', d.type === 'business' ? 'עסקי' : d.type === 'private' ? 'פרטי' : '');
  row('הודעה', d.message); row('שאלה', d.question);
  if (d.form === 'סדרת הסרטונים במתנה') row('הסכמה לטיפים ועדכונים', d.marketing ? 'כן' : 'לא');
  if (Array.isArray(d.answers)) for (const a of d.answers.slice(0, 80)) row(clip(a && a.q, 200), clip(a && a.a, 2000));
  if (typeof d.points === 'number') row('ניקוד התאמה', d.points);
  row('עמוד', d.page);
  return `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;color:#222"><p>פנייה חדשה מהאתר:</p><table cellspacing="0" style="border-collapse:collapse;border:1px solid #dde3e1">${rows.join('')}</table></div>`;
}

function sendMail(env, d) {
  const subject = { 'יצירת קשר': 'פנייה חדשה מהאתר', 'שאלון התאמה': 'שאלון התאמה חדש', 'סדרת הסרטונים במתנה': 'נרשמה חדשה לסדרת הסרטונים' }[d.form];
  const who = d.name || d.family || d.email || '';
  return send(env, d, who ? `${subject}: ${who}` : subject, emailHtml(d));
}

async function send(env, d, subject, html) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.FORM_FROM,
      to: env.FORM_TO.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: EMAIL_RE.test(d.email || '') ? d.email : undefined,
      subject,
      html,
    }),
  });
  if (!res.ok) throw new Error('resend ' + res.status + ' ' + (await res.text()).slice(0, 300));
}

// הרשמה לרשימה ברב מסר, דרך טופס ההרשמה של הרשימה. רב מסר מחזיר 200 גם בשגיאה, לכן בודקים את הדף עצמו.
async function addToResponder(env, d, name) {
  const res = await fetch('https://subscribe.responder.co.il', {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(25000),
    body: new URLSearchParams({ ...(name ? { 'fields[subscribers_name]': name } : {}), 'fields[subscribers_email]': d.email, form_id: env.RESPONDER_FORM_ID || RESPONDER_FORM_ID, encoding: 'utf-8' }),
  });
  if (res.status >= 300 && res.status < 400) return;
  const text = await res.text();
  if (!res.ok || /<title>[^<]*שגיאה|images\/stop\.gif/.test(text)) throw new Error('responder ' + res.status + ' ' + ((text.match(/<h3>[\s\S]*?<p>([^<]*)/) || [])[1] || ''));
}

// רץ ברקע, אחרי שהגולש כבר קיבל תשובה. נכשל? חיה מקבלת מייל להוסיף ידנית, כדי שאף נרשמת לא תלך לאיבוד.
async function subscribe(env, d) {
  try {
    // השם נשלח יחד עם המייל. אם רב מסר דוחה את השם, נרשמים במייל בלבד כדי לא לאבד את ההרשמה
    try { await addToResponder(env, d, d.name); } catch (e) { if (!d.name || e.name === 'TimeoutError') throw e; await addToResponder(env, d); }
  } catch (e) {
    console.log('responder failed:', e.message);
    await send(env, d, `להוסיף ידנית לרב מסר: ${d.email}`, `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;color:#222"><p>הנרשמת ${d.name ? esc(d.name) + ' ' : ''}<b>${esc(d.email)}</b> לא נוספה אוטומטית לרשימה "סדרת סרטונים" ברב מסר.</p><p>כדי שתקבל את הסדרה, צריך להוסיף אותה שם ידנית: נרשמים &gt; הוספת נרשם.</p><p style="color:#777">${esc(e.message)}</p></div>`);
  }
}

// שמירה לפאנל הניהול. תקלה כאן לא פוגעת בשליחת המייל ולא במה שהגולש רואה.
async function store(env, d, mailed) {
  try {
    const DB = await db(env);
    if (!DB) return;
    const answers = Array.isArray(d.answers) ? d.answers.slice(0, 80).map((a) => ({ q: clip(a && a.q, 200), a: clip(a && a.a, 2000) })) : undefined;
    const data = { type: d.type || undefined, question: d.question || undefined, answers, points: typeof d.points === 'number' ? d.points : undefined, marketing: d.form === SERIES ? d.marketing : undefined };
    await DB.prepare('INSERT INTO inquiries (at, form, name, phone, email, message, page, data, status, mailed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(Date.now(), d.form, [d.name, d.family].filter(Boolean).join(' '), d.phone || '', d.email || '', d.message || '', d.page || '', JSON.stringify(data), d.form === SERIES ? 'done' : 'new', mailed ? 1 : 0).run();
  } catch (e) { console.log('store failed:', e.message); }
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!hostAllowed(request, env)) return json(403, { ok: false, error: 'origin' });
  if (!env.RESEND_API_KEY || !env.FORM_TO || !env.FORM_FROM) return json(500, { ok: false, error: 'not configured' });
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json(413, { ok: false, error: 'too large' });
  let d;
  try { d = JSON.parse(raw); } catch { return json(400, { ok: false, error: 'json' }); }
  if (!d || typeof d !== 'object' || !FORMS.has(d.form)) return json(400, { ok: false, error: 'form' });
  for (const k of ['name', 'family', 'phone', 'email', 'message', 'question', 'type', 'page']) if (k in d) d[k] = clip(d[k], k === 'message' || k === 'question' ? 4000 : 200);
  if (d.email && !EMAIL_RE.test(d.email)) return json(400, { ok: false, error: 'email' });
  if (d.form === 'סדרת הסרטונים במתנה' && !d.email) return json(400, { ok: false, error: 'email' });
  if (d.form !== 'סדרת הסרטונים במתנה' && !d.phone && !d.email) return json(400, { ok: false, error: 'contact' });
  if (looksLikeSpam(d)) return json(400, { ok: false, error: 'spam' });
  d.marketing = d.marketing === true;
  if (d.form === SERIES && !d.marketing) return json(400, { ok: false, error: 'consent' }); // אישור הדיוור הוא שדה חובה
  if (await tooMany(request)) return json(429, { ok: false, error: 'rate' });

  try {
    await sendMail(env, d);
  } catch (e) {
    console.log('form mail failed:', e.message);
    waitUntil(store(env, d, false));
    return json(502, { ok: false, error: 'send' });
  }
  waitUntil(store(env, d, true));
  if (d.form === SERIES) waitUntil(subscribe(env, d).catch((e) => console.log('alert failed:', e.message)));
  return json(200, { ok: true });
}

export const onRequest = () => new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
