// אוסף את מידות התמונות של עמודי הפרויקטים (רוחב/גובה) מתוך כותרת הקובץ בלבד — בלי להוריד את כל התמונה.
// הרצה מתוך התיקייה new-site:  node build/img-sizes.js
// התוצאה נשמרת ב-build/img-sizes.json ומשמשת את build-site.js (למשל כדי להציב שתי תמונות צרות זו ליד זו).
const fs = require('fs');
const path = require('path');
const projects = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'projects.json'), 'utf8'));
const OUT = path.join(__dirname, 'img-sizes.json');
const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

function parse(buf) {
  const b = Buffer.from(buf);
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('ascii', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (chunk === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

async function size(url) {
  for (const end of [65535, 524287]) {
    if (!/^https?:/.test(url)) return parse(fs.readFileSync(path.join(__dirname, '..', url)));
    const r = await fetch(url, { headers: { Range: `bytes=0-${end}` } });
    if (!r.ok) throw new Error(r.status);
    const dims = parse(await r.arrayBuffer());
    if (dims) return dims;
  }
  return null;
}

(async () => {
  const urls = new Set();
  for (const p of projects) {
    if (p.cover) urls.add(p.cover);
    for (const b of p.sections || []) if (b.image) urls.add(b.image);
  }
  const todo = [...urls].filter(u => !cache[u]);
  console.log(`${urls.size} תמונות, ${todo.length} חדשות`);
  let done = 0, fail = 0;
  const worker = async () => {
    while (todo.length) {
      const u = todo.shift();
      try { const d = await size(u); if (d) cache[u] = d; else fail++; } catch { fail++; }
      if (++done % 25 === 0) console.log(`${done}...`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  fs.writeFileSync(OUT, JSON.stringify(cache, null, 0));
  console.log(`נשמר: ${Object.keys(cache).length} מידות, ${fail} נכשלו`);
})();
