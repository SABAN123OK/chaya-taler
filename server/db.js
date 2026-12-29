// מסד הנתונים של הפאנל (Cloudflare D1, binding בשם DB): פניות, כניסות לאתר וכניסות של מנהלים.
// הטבלאות נוצרות לבד בפעם הראשונה. בלי DB האתר והטפסים עובדים כרגיל, ורק הפאנל לא פעיל.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, form TEXT NOT NULL, name TEXT, phone TEXT, email TEXT, message TEXT, page TEXT, data TEXT, status TEXT NOT NULL DEFAULT 'new', mailed INTEGER NOT NULL DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS inquiries_at ON inquiries (at)`,
  `CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, path TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path))`,
  `CREATE TABLE IF NOT EXISTS visitors (day TEXT NOT NULL, hash TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (day, hash))`,
  `CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, visitors INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
];
let ready;
export function db(env) {
  if (!env.DB) return null;
  ready ||= env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))).catch((e) => { ready = null; throw e; });
  return ready.then(() => env.DB);
}

export const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
export const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomHex = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');

// תאריך לפי שעון ישראל, YYYY-MM-DD
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' });
export const day = (t = Date.now()) => fmt.format(new Date(t));

// מלח אקראי שנוצר פעם אחת ונשמר במסד, כדי שאי אפשר יהיה לשחזר כתובות IP מהקוד שנשמר
let salt;
export async function secretSalt(DB) {
  if (salt) return salt;
  await DB.prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)').bind('salt', randomHex()).run();
  return (salt = (await DB.prepare('SELECT v FROM meta WHERE k = ?').bind('salt').first()).v);
}

export const COOKIE = 'ct_admin';
export const cookieOf = (request) => ((request.headers.get('Cookie') || '').match(/(?:^|;\s*)ct_admin=([a-f0-9]{64})(?:;|$)/) || [])[1] || '';
