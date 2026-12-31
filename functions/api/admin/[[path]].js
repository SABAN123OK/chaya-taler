// השרת של פאנל הניהול: /api/admin/*
// משתני סביבה (Cloudflare > Workers & Pages > chaya-taler > Settings):
//   DB               (D1 binding)  מסד הנתונים של הפניות והכניסות
//   ADMIN_PASSWORD   (סוד)         סיסמת הכניסה לפאנל, 14 תווים לפחות
//   GITHUB_TOKEN     (סוד)         מפתח GitHub רק למאגר chaya-taler: Contents read+write. נשאר בשרת ואף פעם לא מגיע לדפדפן
//   ADMIN_NAME       (רשות)        השם בברכה. ברירת מחדל: חיה
import { db, json, sha256, randomHex, day, secretSalt, cookieOf, COOKIE } from '../../../server/db.js';

const REPO = 'https://api.github.com/repos/SABAN123OK/chaya-taler', BRANCH = 'main';
const DAYS = 7, MIN_PASS = 14, TRIES = 8, TRY_WINDOW = 15 * 60e3;
// רק הקבצים האלה נקראים ונכתבים מהפאנל. שום דבר בקוד של האתר
const READ = /^(?:data\/(?:projects|posts|testimonials|questionnaire|home)|build\/(?:opt-images|img-sizes))\.json$/;
const WRITE = (p) => READ.test(p) || /^images\/opt\/u[a-z0-9]{6,20}-\d{2,4}\.webp$/.test(p);
const SHA = /^[a-f0-9]{40}$/;
const MAX_BLOB = 12e6;

const ghToken = (env) => String(env.GITHUB_TOKEN || '').trim();
// מה לא בסדר במפתח שהודבק, בלי לחשוף ממנו כלום
const tokenState = (t) => !t ? 'missing' : !t.startsWith('github_pat_') ? 'not-a-token' : !/^github_pat_\w{82}$/.test(t) ? 'incomplete' : 'ok';

async function gh(env, path, opt = {}) {
  const r = await fetch(REPO + path, {
    method: opt.method || 'GET',
    headers: { Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'site-admin', Authorization: 'Bearer ' + ghToken(env), ...(opt.body ? { 'Content-Type': 'application/json' } : {}) },
    body: opt.body ? (typeof opt.body === 'string' ? opt.body : JSON.stringify(opt.body)) : undefined,
  });
  if (!r.ok) throw Object.assign(new Error(`GitHub ${r.status} ${opt.method || 'GET'} ${path.split('?')[0]}`), { gh: r.status });
  return opt.raw ? r : r.json();
}

const cookie = (v, age) => ({ 'Set-Cookie': `${COOKIE}=${v}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}` });

async function login(DB, env, request) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < MIN_PASS) return json(503, { error: 'setup' });
  const now = Date.now(), ip = await sha256((await secretSalt(DB)) + '|login|' + (request.headers.get('CF-Connecting-IP') || ''));
  // הניסיון נרשם לפני הבדיקה, כדי שניסיונות במקביל לא יעקפו את המגבלה
  await DB.batch([DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now - TRY_WINDOW), DB.prepare('INSERT INTO attempts (ip, at) VALUES (?, ?)').bind(ip, now)]);
  if ((await DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE ip = ?').bind(ip).first()).n > TRIES) return json(429, { error: 'rate' });
  const { password } = await request.json();
  const [a, b] = await Promise.all([sha256('p|' + String(password ?? '')), sha256('p|' + env.ADMIN_PASSWORD)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (diff) return json(401, { error: 'password' });
  const token = randomHex();
  await DB.batch([
    DB.prepare('DELETE FROM attempts WHERE ip = ?').bind(ip),
    DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    DB.prepare('INSERT INTO sessions (hash, expires) VALUES (?, ?)').bind(await sessionHash(env, token), now + DAYS * 864e5),
  ]);
  return json(200, { ok: true }, cookie(token, DAYS * 86400));
}
// הסיסמה היא חלק מהקוד, ולכן החלפת סיסמה מנתקת את כל מי שמחובר
const sessionHash = (env, token) => sha256(token + '|' + env.ADMIN_PASSWORD);

async function commit(env, body) {
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length || files.length > 60 || !files.every((f) => f && WRITE(f.path) && SHA.test(f.sha))) return json(400, { error: 'files' });
  const message = String(body.message || 'עריכה מהפאנל').replace(/[\r\n]+/g, ' ').slice(0, 200);
  const tree = files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', sha: f.sha }));
  for (let n = 0; ; n++) {
    const head = (await gh(env, `/git/ref/heads/${BRANCH}`)).object.sha;
    // מישהו שמר את אותו קובץ מאז שנטען? לא דורסים
    if (body.base) {
      const now = await gh(env, `/contents/data?ref=${head}`);
      for (const [p, sha] of Object.entries(body.base)) { const cur = now.find((x) => x.path === p); if (cur && cur.sha !== sha) return json(409, { error: 'changed' }); }
    }
    const c = await gh(env, `/git/commits/${head}`);
    const t = await gh(env, '/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree } });
    const nc = await gh(env, '/git/commits', { method: 'POST', body: { message, tree: t.sha, parents: [head] } });
    try { await gh(env, `/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: nc.sha } }); return json(200, { sha: nc.sha }); }
    catch (e) { if (n >= 3) throw e; await new Promise((r) => setTimeout(r, 800)); }
  }
}

async function home(DB) {
  const now = Date.now(), from = day(now - 29 * 864e5);
  const [days, pages, waiting, month, latest] = await DB.batch([
    DB.prepare('SELECT day, visitors FROM days WHERE day >= ? ORDER BY day').bind(from),
    DB.prepare('SELECT path, SUM(views) AS views FROM visits WHERE day >= ? GROUP BY path ORDER BY views DESC').bind(from),
    DB.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE status = 'new'"),
    DB.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE at >= ? AND form <> 'סדרת הסרטונים במתנה'").bind(now - 30 * 864e5),
    DB.prepare("SELECT * FROM inquiries WHERE status = 'new' ORDER BY at DESC LIMIT 5"),
  ]);
  const by = Object.fromEntries(days.results.map((r) => [r.day, r.visitors]));
  const list = Array.from({ length: 30 }, (_, i) => { const d = day(now - (29 - i) * 864e5); return { day: d, n: by[d] || 0 }; });
  return json(200, { days: list, pages: pages.results, waiting: waiting.results[0].n, month: month.results[0].n, latest: latest.results.map(row) });
}
const row = (r) => ({ ...r, data: r.data ? JSON.parse(r.data) : null, mailed: !!r.mailed });

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url), m = request.method, parts = params.path || [], route = parts[0] || '';
  // בקשות שמשנות משהו מתקבלות רק מהפאנל עצמו
  if (m !== 'GET' && request.headers.get('Origin') !== url.origin) return json(403, { error: 'origin' });
  if (!env.DB) return json(503, { error: 'setup' });
  try {
    const DB = await db(env);
    if (route === 'login' && m === 'POST') return await login(DB, env, request);
    const token = cookieOf(request);
    const hash = token && env.ADMIN_PASSWORD ? await sessionHash(env, token) : '';
    const ok = hash && (await DB.prepare('SELECT 1 AS ok FROM sessions WHERE hash = ? AND expires > ?').bind(hash, Date.now()).first());
    if (!ok) return json(401, { error: 'login' });

    if (route === 'logout' && m === 'POST') { await DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run(); return json(200, { ok: true }, cookie('', 0)); }
    if (route === 'me' && m === 'GET') return json(200, { name: env.ADMIN_NAME || 'חיה', github: tokenState(ghToken(env)) });
    if (route === 'home' && m === 'GET') return await home(DB);
    if (route === 'inquiries') {
      const id = Number(parts[1]);
      if (m === 'GET' && !parts[1]) return json(200, { items: (await DB.prepare('SELECT * FROM inquiries ORDER BY at DESC LIMIT 1000').all()).results.map(row) });
      if (!Number.isInteger(id) || id < 1) return json(400, { error: 'id' });
      if (m === 'PATCH') {
        const { status } = await request.json();
        if (!['new', 'done'].includes(status)) return json(400, { error: 'status' });
        await DB.prepare('UPDATE inquiries SET status = ? WHERE id = ?').bind(status, id).run(); return json(200, { ok: true });
      }
      if (m === 'DELETE') { await DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run(); return json(200, { ok: true }); }
    }

    if (!env.GITHUB_TOKEN) return json(503, { error: 'github' });
    if (route === 'content' && m === 'GET') {
      const p = parts.slice(1).join('/');
      if (!READ.test(p)) return json(400, { error: 'path' });
      const r = await gh(env, `/contents/${p}?ref=${BRANCH}`, { raw: true });
      return new Response(r.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (route === 'blob' && m === 'POST') {
      const body = await request.text();
      if (body.length > MAX_BLOB) return json(413, { error: 'size' });
      return json(200, { sha: (await gh(env, '/git/blobs', { method: 'POST', body })).sha });
    }
    if (route === 'commit' && m === 'POST') return await commit(env, await request.json());
    if (route === 'last' && m === 'GET') { const c = (await gh(env, `/commits?path=data&per_page=1&sha=${BRANCH}`))[0]; return json(200, { at: c ? Date.parse(c.commit.author.date) : null, message: c ? c.commit.message.split('\n')[0] : '' }); }
    if (route === 'deploy' && m === 'GET' && SHA.test(parts[1] || '')) {
      const run = (await gh(env, `/commits/${parts[1]}/check-runs?per_page=100`)).check_runs.find((x) => x.app && x.app.slug === 'cloudflare-workers-and-pages');
      return json(200, { state: !run || run.status !== 'completed' ? 'building' : ['success', 'neutral', 'skipped', 'cancelled'].includes(run.conclusion) ? 'ok' : 'failed' });
    }
    return json(404, { error: 'route' });
  } catch (e) {
    // לא 502: קלאודפלייר מחליף תשובות 502 בעמוד שגיאה משלו, והפאנל לא מקבל את הסיבה
    console.log('admin failed:', e.message);
    if (e instanceof SyntaxError) return json(400, { error: 'json' });
    return json(424, { error: e.gh ? 'github' : 'server', status: e.gh });
  }
}
