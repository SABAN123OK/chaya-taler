// Cloudflare Pages Function: POST /api/form
// כל הטפסים באתר (יצירת קשר, שאלון התאמה, הצצה לפרוגרמה, סדרת הסרטונים) שולחים לכאן JSON.
// הפנייה נשלחת לחיה במייל דרך Resend. נרשמות לסדרת הסרטונים נוספות גם למערכת הדיוור (Supabase), אם הוגדרה.
//
// משתני סביבה (Cloudflare > Workers & Pages > הפרויקט > Settings > Variables and Secrets):
//   RESEND_API_KEY        (סוד)  מפתח API של Resend
//   FORM_TO                      לאן נשלחות הפניות, למשל המייל של חיה. אפשר כמה כתובות מופרדות בפסיק
//   FORM_FROM                    שולח מדומיין מאומת ב-Resend, למשל: אתר חיה טאלר <site@taler-arc.com>
//   ALLOWED_HOSTS                (רשות) דומיינים שמהם מותר לשלוח. ברירת מחדל: taler-arc.com, www.taler-arc.com ו-*.pages.dev
// מערכת הדיוור (רשות; בלעדיהם רק המייל לחיה נשלח):
//   MAILING_SUPABASE_URL         כתובת פרויקט ה-Supabase של מערכת הדיוור
//   MAILING_SUPABASE_KEY  (סוד)  מפתח service_role של אותו פרויקט
//   MAILING_LIST_SERIES          מזהה (uuid) של הרשימה "סדרת הסרטונים"
//   MAILING_LIST_NEWS            מזהה (uuid) של רשימת הטיפים והעדכונים (רק למי שסימנה הסכמה)

const FORMS = new Set(['יצירת קשר', 'שאלון התאמה', 'הצצה לפרוגרמה', 'סדרת הסרטונים במתנה']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BYTES = 60000;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n = 4000) => String(s ?? '').trim().slice(0, n);

function hostAllowed(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  const list = (env.ALLOWED_HOSTS || 'taler-arc.com,www.taler-arc.com').split(',').map((h) => h.trim()).filter(Boolean);
  return list.includes(host) || host.endsWith('.pages.dev');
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

async function sendMail(env, d) {
  const subject = { 'יצירת קשר': 'פנייה חדשה מהאתר', 'שאלון התאמה': 'שאלון התאמה חדש', 'הצצה לפרוגרמה': 'בקשת הצצה לפרוגרמה', 'סדרת הסרטונים במתנה': 'נרשמה חדשה לסדרת הסרטונים' }[d.form];
  const who = d.name || d.family || d.email || '';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.FORM_FROM,
      to: env.FORM_TO.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: EMAIL_RE.test(d.email || '') ? d.email : undefined,
      subject: who ? `${subject}: ${who}` : subject,
      html: emailHtml(d),
    }),
  });
  if (!res.ok) throw new Error('resend ' + res.status + ' ' + (await res.text()).slice(0, 300));
}

// מערכת הדיוור: create_contact_with_lists (supabase/migrations/0009 בפרויקט "מערכת דיוור שלי")
async function addToMailing(env, d) {
  if (!env.MAILING_SUPABASE_URL || !env.MAILING_SUPABASE_KEY || !env.MAILING_LIST_SERIES) return;
  const lists = [env.MAILING_LIST_SERIES, ...(d.marketing && env.MAILING_LIST_NEWS ? [env.MAILING_LIST_NEWS] : [])];
  const email = d.email.trim().toLowerCase();
  const res = await fetch(`${env.MAILING_SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/create_contact_with_lists`, {
    method: 'POST',
    headers: { apikey: env.MAILING_SUPABASE_KEY, Authorization: `Bearer ${env.MAILING_SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_contact: { name: d.name || email.split('@')[0], email, source: 'website', tags: ['chaya-taler', 'series', ...(d.marketing ? ['marketing-consent'] : [])] },
      p_list_ids: lists,
    }),
  });
  if (res.ok) return;
  const text = await res.text();
  if (text.includes('EMAIL_ALREADY_EXISTS')) return; // כבר רשומה. חיה מקבלת בכל זאת את המייל
  throw new Error('mailing ' + res.status + ' ' + text.slice(0, 300));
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
  d.marketing = d.marketing === true;

  try {
    await sendMail(env, d);
  } catch (e) {
    console.log('form mail failed:', e.message);
    return json(502, { ok: false, error: 'send' });
  }
  if (d.form === 'סדרת הסרטונים במתנה') waitUntil(addToMailing(env, d).catch((e) => console.log('mailing failed:', e.message)));
  return json(200, { ok: true });
}

export const onRequest = () => new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
