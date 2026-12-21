// חד-פעמי: מעביר את התוכן מ-assets/content.js, assets/testimonials.js, build/questionnaire-data.js
// והגדרות שהיו בתוך build-site.js אל קובצי הנתונים בתיקייה data/ (שאותם עורכים מעמוד הניהול admin.html).
// הרצה מתוך new-site:  node build/migrate-to-data.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'assets', 'content.js'));
require(path.join(ROOT, 'assets', 'testimonials.js'));
const S = window.SITE, Q = require('./questionnaire-data.js');

const HIDDEN = new Set([218, 548]), BUSINESS = new Set([1889]);
const POST_COVERS = { 1613: 'images/blog/sockets-planning.jpg', 1457: 'images/blog/rendering-on-laptop.jpg', 1021: 'images/blog/watercolor-interior-sketch.jpg' };
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isCredits = (b) => b.type === 'html' && /^\s*קרדיטים/.test(b.html.replace(/<[^>]+>/g, ''));

const projects = S.projects.map((p) => {
  const credits = p.blocks.filter(isCredits).map((b) => {
    const lines = b.html.split(/<br\s*\/?>|\n/i).map((l) => l.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    const title = lines.shift().replace(/:\s*$/, '');
    return { title, items: lines.map((l) => { const m = l.match(/^(.+?)\s*[-–]\s*(.+)$/); return m ? { role: m[1].trim(), name: m[2].trim() } : { role: '', name: l }; }) };
  });
  const blocks = p.blocks.filter((b) => !(b.type === 'image' && b.src === p.cover) && !isCredits(b));
  const sections = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], n = blocks[i + 1];
    if (b.type === 'image' && n && n.type === 'html') { sections.push({ image: b.src, text: n.html }); i++; }
    else if (b.type === 'image') sections.push({ image: b.src, text: '' });
    else sections.push({ image: '', text: b.html });
  }
  if (credits.length > 1) throw new Error('more than one credits block in ' + p.id);
  return {
    id: p.id, title: p.title, type: BUSINESS.has(p.id) ? 'business' : 'private', hidden: HIDDEN.has(p.id),
    date: p.date, categories: p.categories, cover: p.cover, intro: p.summary.join('\n'), sections,
    suppliersTitle: credits[0] ? credits[0].title : 'קרדיטים לספקים', suppliers: credits[0] ? credits[0].items : [],
    quote: p.quote || '', slug: p.slug, oldUrl: p.oldUrl,
  };
});

const posts = S.posts.map((p) => {
  const title = p.title.replace(/\s*\(\d+\)\s*$/, '');
  let cover = p.cover, blocks = p.blocks;
  if (POST_COVERS[p.id]) { blocks = blocks.filter((b) => !(b.type === 'image' && b.src === p.cover)); cover = POST_COVERS[p.id]; }
  blocks = blocks.filter((b) => !(b.type === 'image' && b.src === cover));
  let k = 0;
  const body = blocks.map((b) => b.type === 'image' ? `<figure><img src="${esc(b.src)}" alt="${esc(`תמונה להמחשה — ${title} (${++k})`)}" loading="lazy" decoding="async"></figure>` : b.html).join('\n');
  return { id: p.id, title, date: p.date, author: 'חיה טאלר', readMinutes: null, categories: p.categories, cover, excerpt: p.excerpt, body, slug: p.slug, oldUrl: p.oldUrl };
});

const CARDS = window.TESTIMONIAL_CARDS || {};
const testimonials = {
  items: window.TESTIMONIALS.map((t) => ({
    id: t.id, name: t.name || '', who: (CARDS[t.id] || {}).who || '', title: (CARDS[t.id] || {}).title || '',
    project: t.project || null, fromProject: !!t.fromProject, text: t.fromProject ? '' : (t.text || ''), short: !!t.short,
  })),
};

// ציטוטי ההמלצות הקצרים בסליידר של דף הבית (היו קבועים בתוך build-site.js)
const src = fs.readFileSync(path.join(__dirname, 'build-site.js'), 'utf8');
const T = new Function(src.slice(src.indexOf('const T_DESIGN'), src.indexOf('const T_SITE_LONG')) + 'return {T_DESIGN, T_SITE_SHORT};')();
testimonials.home = [...T.T_DESIGN, { q: ['היה לך באמת אכפת מההצלחה המושלמת של הפרויקט שלי, עם סבלנות בלי סוף והרגשה טובה.'], who: '' }, ...T.T_SITE_SHORT]
  .map((c) => ({ text: c.q.join('\n'), who: c.who }));

const site = { name: S.name, tagline: S.tagline, subline: S.subline, phone: S.phone, phoneIntl: S.phoneIntl, whatsapp: S.whatsapp, email: S.email, viz: S.viz };

fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
const w = (f, v) => fs.writeFileSync(path.join(ROOT, 'data', f), JSON.stringify(v, null, 1) + '\n', 'utf8');
w('site.json', site); w('projects.json', projects); w('posts.json', posts); w('testimonials.json', testimonials);
w('questionnaire.json', { intro: Q.intro, parts: Q.parts });
console.log('data/: projects', projects.length, 'posts', posts.length, 'testimonials', testimonials.items.length, 'questionnaire parts', Q.parts.length);
