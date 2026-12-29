// בדיקת פאנל הניהול במחשב, בלי לגעת באתר החי: node build/build-site.js --prod && node build/admin-dev.js
// מגיש את dist/ ומריץ את functions/ מול מסד זמני בזיכרון. שמירות נשארות בזיכרון בלבד, ומיילים לא נשלחים.
// הכניסה אוטומטית, והפניות והכניסות הן נתוני דוגמה. עם --login: מסך כניסה אמיתי, הסיסמה ממשתנה הסביבה ADMIN_PASSWORD.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { DatabaseSync } = require('node:sqlite'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), DIST = path.join(ROOT, 'dist'), LOGIN = process.argv.includes('--login');
const PORT = Number((process.argv.find((a) => /^\d+$/.test(a))) || 5180);
const lite = new DatabaseSync(':memory:');
const DB = {
  prepare(sql) { const mk = (args) => ({ bind: (...a) => mk(a), all: async () => ({ results: lite.prepare(sql).all(...args) }), first: async () => lite.prepare(sql).get(...args) ?? null, run: async () => lite.prepare(sql).run(...args) }); return mk([]); },
  async batch(list) { const out = []; for (const s of list) out.push(await s.all()); return out; },
};
const env = { DB, ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || crypto.randomBytes(12).toString('hex'), GITHUB_TOKEN: 'local', RESEND_API_KEY: 'local', FORM_TO: 'local@example.com', FORM_FROM: 'local@example.com', ALLOWED_HOSTS: 'localhost' };

// GitHub ו-Resend מדומים: כלום לא יוצא מהמחשב
const overlay = new Map(), blobs = new Map(), trees = new Map();
const gitSha = (b) => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const read = (p) => overlay.get(p) || (fs.existsSync(path.join(ROOT, p)) ? fs.readFileSync(path.join(ROOT, p)) : null);
let head = 'a'.repeat(40), last = { at: new Date(Date.now() - 16 * 36e5).toISOString(), message: 'עריכת פרויקט' };
globalThis.fetch = async (url, opt = {}) => {
  const u = new URL(url), J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  if (u.hostname !== 'api.github.com') { console.log('blocked external call:', u.hostname); return J({ ok: true }); }
  const p = decodeURIComponent(u.pathname.replace('/repos/SABAN123OK/chaya-taler', '')), body = opt.body ? JSON.parse(opt.body) : null;
  if (p === '/contents/data') return J(fs.readdirSync(path.join(ROOT, 'data')).map((f) => ({ path: 'data/' + f, sha: gitSha(read('data/' + f)) })));
  if (p.startsWith('/contents/')) { const f = read(p.slice(10)); return f ? new Response(f) : J({}, 404); }
  if (p === '/git/blobs') { const b = Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8'), sha = gitSha(b); blobs.set(sha, b); return J({ sha }); }
  if (p === '/git/trees') { const sha = crypto.randomBytes(20).toString('hex'); trees.set(sha, body.tree); return J({ sha }); }
  if (p === '/git/commits') { const sha = crypto.randomBytes(20).toString('hex'); trees.set(sha, trees.get(body.tree)); last = { at: new Date().toISOString(), message: body.message }; return J({ sha }); }
  if (p.startsWith('/git/commits/')) return J({ tree: { sha: 'b'.repeat(40) } });
  if (p.startsWith('/git/ref/')) return J({ object: { sha: head } });
  if (p.startsWith('/git/refs/')) { head = body.sha; for (const t of trees.get(head)) overlay.set(t.path, blobs.get(t.sha)); console.log('saved in memory only:', last.message, trees.get(head).map((t) => t.path).join(', ')); return J({}); }
  if (p === '/commits') return J([{ commit: { author: { date: last.at }, message: last.message } }]);
  if (/check-runs$/.test(p)) return J({ check_runs: [{ app: { slug: 'cloudflare-workers-and-pages' }, status: 'completed', conclusion: 'success' }] });
  return J({}, 404);
};
globalThis.caches = { default: { match: async () => null, put: async () => {} } };

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const load = (f) => import(pathToFileURL(path.join(ROOT, 'functions/api', f)).href);
(async () => {
  const lib = await import(pathToFileURL(path.join(ROOT, 'server/db.js')).href);
  await lib.db(env);
  const fn = { form: await load('form.js'), hit: await load('hit.js'), admin: await load('admin/[[path]].js') };
  if (!LOGIN) sample(lib);
  http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`), seg = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (seg[0] === 'api' && fn[seg[1]]) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: { ...req.headers, 'cf-connecting-ip': '127.0.0.1' }, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const mod = fn[seg[1]], h = (req.method === 'POST' && mod.onRequestPost) || mod.onRequest;
      const r = await h({ request, env, params: { path: seg.slice(2) }, waitUntil: () => {} });
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer()));
    }
    let f = path.join(DIST, path.normalize(decodeURIComponent(url.pathname))); if (url.pathname === '/') f = path.join(DIST, 'index.html');
    if (!path.extname(f)) f += '.html';
    const rel = path.relative(DIST, f).replace(/\\/g, '/');
    if (rel.startsWith('..')) { res.writeHead(403); return res.end(); }
    const data = overlay.get(rel) || (fs.existsSync(f) && fs.readFileSync(f));
    if (!data) { res.writeHead(404); return res.end('not found'); }
    const h = { 'Content-Type': types[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (rel === 'admin.html' && !LOGIN) { // כניסה אוטומטית, רק במחשב הזה
      const t = crypto.randomBytes(32).toString('hex');
      lite.prepare('INSERT INTO sessions (hash, expires) VALUES (?, ?)').run(await lib.sha256(t + '|' + env.ADMIN_PASSWORD), Date.now() + 864e5);
      h['Set-Cookie'] = `ct_admin=${t}; Path=/api; HttpOnly; SameSite=Strict`;
    }
    res.writeHead(200, h); res.end(data);
  }).listen(PORT, '127.0.0.1', () => console.log(`פאנל לבדיקה: http://localhost:${PORT}/admin`));
})();

function sample({ day }) {
  const now = Date.now(), H = 36e5;
  const inq = lite.prepare('INSERT INTO inquiries (at, form, name, phone, email, message, page, data, status, mailed) VALUES (?,?,?,?,?,?,?,?,?,1)');
  [[0.3, 'יצירת קשר', 'דוגמה: משפחת ישראלי', '050-0000001', 'example1@example.com', 'שלום, קנינו דירת 4 חדרים ונשמח לתאם פגישת היכרות.', '/contact', { type: 'private' }, 'new'],
   [26, 'שאלון התאמה', 'דוגמה: משפחת כהן', '050-0000002', 'example2@example.com', '', '/questionnaire', { points: 34, answers: [{ q: 'מה סוג הפרויקט?', a: 'שיפוץ דירה' }, { q: 'מה גודל הדירה?', a: '120 מ"ר' }, { q: 'מתי מתחילים?', a: 'בעוד 3 חודשים' }] }, 'new'],
   [50, 'יצירת קשר', 'דוגמה: משרד לוי', '050-0000003', '', 'מחפשים עיצוב למשרד חדש.', '/', { type: 'business' }, 'new'],
   [120, 'יצירת קשר', 'דוגמה: רות', '050-0000004', '', 'תודה, אשמח לשיחה.', '/contact', { type: 'private' }, 'done'],
   [130, 'סדרת הסרטונים במתנה', '', '', 'example3@example.com', '', '/series', { marketing: true }, 'done']]
    .forEach((r) => inq.run(now - r[0] * H, ...r.slice(1, 7), JSON.stringify(r[7]), r[8]));
  for (let i = 0; i < 30; i++) {
    const d = day(now - i * 24 * H), n = 12 + Math.round(22 * Math.abs(Math.sin(i * 1.7)) + (i % 7 === 3 ? 14 : 0));
    lite.prepare('INSERT INTO days VALUES (?, ?)').run(d, i ? n : 7);
    [['/', 1.2], ['/projects', .7], ['/project-1575', .4], ['/contact', .3], ['/about', .25], ['/series', .2], ['/questionnaire', .15], ['/post-538', .1]].forEach(([p, k]) => lite.prepare('INSERT INTO visits VALUES (?, ?, ?)').run(d, p, Math.max(1, Math.round(n * k))));
  }
}
