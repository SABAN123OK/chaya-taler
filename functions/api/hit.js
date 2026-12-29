// Cloudflare Pages Function: POST /api/hit
// ספירת כניסות לפאנל הניהול: בלי עוגיות, ובלי לשמור כתובת IP. מזהה הגולש הוא קוד חד-כיווני שמתחלף כל יום ונמחק אחרי יומיים.
import { db, day, sha256, secretSalt, cookieOf } from '../../server/db.js';

const PATHS = /^\/(?:|about|projects|blog|contact|testimonials|questionnaire|program|series|privacy|terms|accessibility|project-\d{1,6}|post-\d{1,6})$/;
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|wget|python/i;
const MAX_PER_DAY = 200; // לכל גולש, כדי שאי אפשר יהיה לנפח את המספרים
const none = () => new Response(null, { status: 204 });

export async function onRequestPost({ request, env, waitUntil }) {
  const DBp = db(env);
  if (!DBp) return none();
  const origin = request.headers.get('Origin'), ua = request.headers.get('User-Agent') || '';
  if (origin !== new URL(request.url).origin || !ua || BOTS.test(ua) || cookieOf(request)) return none(); // מנהלים לא נספרים
  const path = (await request.text()).slice(0, 100).replace(/\.html$/, '').replace(/^\/index$/, '/');
  if (!PATHS.test(path)) return none();
  waitUntil((async () => {
    const DB = await DBp, d = day();
    const hash = (await sha256([await secretSalt(DB), d, request.headers.get('CF-Connecting-IP') || '', ua].join('|'))).slice(0, 32);
    const seen = await DB.prepare('INSERT INTO visitors (day, hash) VALUES (?, ?) ON CONFLICT (day, hash) DO UPDATE SET views = views + 1 RETURNING views').bind(d, hash).first();
    if (seen.views > MAX_PER_DAY) return;
    const q = [DB.prepare('INSERT INTO visits (day, path, views) VALUES (?, ?, 1) ON CONFLICT (day, path) DO UPDATE SET views = views + 1').bind(d, path)];
    if (seen.views === 1) q.push(
      DB.prepare('INSERT INTO days (day, visitors) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET visitors = visitors + 1').bind(d),
      DB.prepare('DELETE FROM visitors WHERE day < ?').bind(day(Date.now() - 864e5)));
    await DB.batch(q);
  })().catch((e) => console.log('hit failed:', e.message)));
  return none();
}
export const onRequest = () => new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
