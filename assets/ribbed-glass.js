/* Ribbed glass: vertical fluted glass laid over part of an image. No dependencies.
   Use:   <img src="photo.jpg" alt="..." data-ribbed>
   Guide: SKILL.md. API: RibbedGlass.apply(img, options), .remove(img), .init(root) */
(function () {
  'use strict';

  const DEFAULTS = {
    cover: 35,        // % of the image width under glass (100 = all of it)
    side: 'left',     // which edge the glass starts from: left | right
    ribs: 0,          // number of ribs; 0 = chosen from the size on screen
    strength: 1,      // how hard each rib bends the picture (0.5 gentle, 1.5 strong)
    frost: 1,         // softness behind the glass (0 = clear)
    hover: 'slide'    // slide = the glass slides away on hover; none = it stays
  };

  // how far each rib is shifted [sideways, up/down]. Hand-tuned: uneven on purpose, so it looks like real glass
  const SHIFTS = [[-26, -16], [-48, -32], [16, 13], [-58, -39], [2, 3], [-20, -13], [-60, -40], [-2, 0], [-62, -42], [-12, -6]];
  const NS = 'http://www.w3.org/2000/svg';
  const MAX_RIB = 28;        // px: the widest automatic rib
  const RIB_SHARE = 0.07;    // an automatic rib is 7% of the image width, up to MAX_RIB

  const CSS = `
.ribbed { position: relative; display: block; overflow: hidden; isolation: isolate; }
.ribbed > img { display: block; }
.ribbed.is-cover { position: absolute; inset: 0; }
.ribbed.is-cover > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ribbed-glass {
  position: absolute; z-index: 1; top: 0; bottom: 0; left: 0;
  width: calc(var(--cover) * 100%);
  overflow: hidden; pointer-events: none;
  -webkit-mask: linear-gradient(to right, #000 84%, transparent);
          mask: linear-gradient(to right, #000 84%, transparent);
  transition: transform 1.1s cubic-bezier(.22, .61, .36, 1);
}
.ribbed.is-right .ribbed-glass {
  left: auto; right: 0;
  -webkit-mask-image: linear-gradient(to left, #000 84%, transparent);
          mask-image: linear-gradient(to left, #000 84%, transparent);
}
.ribbed.is-full .ribbed-glass { -webkit-mask: none; mask: none; }
.ribbed-lens { position: absolute; inset: 0; }
.ribbed-lens img {
  position: absolute; top: 0; left: 0;
  width: calc(100% / var(--cover)) !important; max-width: none !important;
  height: 100% !important; margin: 0 !important;
  transform: scale(1.08);
  transition: transform 1.1s cubic-bezier(.22, .61, .36, 1);
}
.ribbed.is-right .ribbed-lens img { left: auto; right: 0; }
.ribbed-glass::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(to right, rgba(255,255,255,.16), rgba(255,255,255,0) 45%, rgba(0,0,0,.1)) 0 0 / calc(100% / var(--ribs)) 100%;
}
@media (hover: hover) {
  .ribbed.is-slide:hover .ribbed-glass,
  [data-ribbed-hover]:hover .ribbed.is-slide .ribbed-glass { transform: translateX(calc(var(--dir) * 100%)); }
  .ribbed.is-slide:hover .ribbed-lens img,
  [data-ribbed-hover]:hover .ribbed.is-slide .ribbed-lens img { transform: translateX(calc(var(--dir) * var(--cover) * -100%)) scale(1.08); }
}
:focus-visible .ribbed.is-slide .ribbed-glass { transform: translateX(calc(var(--dir) * 100%)); }
:focus-visible .ribbed.is-slide .ribbed-lens img { transform: translateX(calc(var(--dir) * var(--cover) * -100%)) scale(1.08); }
@media (prefers-reduced-motion: reduce) {
  .ribbed-glass, .ribbed-lens img { transition: none; }
}`;

  const state = new WeakMap();   // img -> { box, lens, glass, options, observer, count, ... }
  let defs = null;

  function setup() {
    if (defs) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.prepend(style);   // first, so the site's own CSS can override it
    defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';   // not display:none, which switches filters off
    document.body.append(defs);
  }

  // the rib map: red moves the picture sideways (a ramp across each rib), green moves it up and down
  function ribMap(ribs, right) {
    const w = 32;
    const c = document.createElement('canvas');
    c.width = ribs * w;
    c.height = 4;
    const ctx = c.getContext('2d');
    const data = ctx.createImageData(c.width, 4);
    for (let x = 0; x < c.width; x++) {
      const i = Math.floor(x / w);
      const [dx, dy] = SHIFTS[(right ? ribs - 1 - i : i) % SHIFTS.length];
      const ramp = ((x % w) / (w - 1) - 0.5) * 123;
      for (let y = 0; y < 4; y++) {
        data.data.set([Math.round(128 + ramp + (right ? -dx : dx)), 128 + dy, 128, 255], (y * c.width + x) * 4);
      }
    }
    ctx.putImageData(data, 0, 0);
    return c.toDataURL('image/png');
  }

  function el(name, attrs) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  // images with the same settings share one filter
  function filterFor(ribs, o) {
    const right = o.side === 'right';
    const id = ['ribbed', ribs, right ? 'r' : 'l', o.strength, o.frost].join('-').replace(/\./g, '_');
    if (!document.getElementById(id)) {
      const f = el('filter', { id, x: '-10%', y: '-10%', width: '120%', height: '120%', primitiveUnits: 'objectBoundingBox', 'color-interpolation-filters': 'sRGB' });
      f.append(
        el('feImage', { href: ribMap(ribs, right), x: 0, y: 0, width: 1, height: 1, preserveAspectRatio: 'none', result: 'ribs' }),
        el('feDisplacementMap', { in: 'SourceGraphic', in2: 'ribs', scale: (1.714 / ribs * o.strength).toFixed(4), xChannelSelector: 'R', yChannelSelector: 'G' })
      );
      if (o.frost > 0) f.append(el('feGaussianBlur', { stdDeviation: (0.0357 / ribs * o.frost).toFixed(5) + ' ' + (0.03 * o.frost).toFixed(4) }));
      defs.append(f);
    }
    return 'url(#' + id + ')';
  }

  function number(value, fallback, min, max) {
    const n = parseFloat(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }

  function readOptions(img, extra) {
    const d = img.dataset;
    const raw = Object.assign({}, DEFAULTS, {
      cover: d.cover, side: d.side, ribs: d.ribs, strength: d.strength, frost: d.frost, hover: d.hover
    }, extra);
    return {
      cover: number(raw.cover, DEFAULTS.cover, 5, 100),
      side: raw.side === 'right' ? 'right' : 'left',
      ribs: Math.round(number(raw.ribs, 0, 0, 120)),
      strength: number(raw.strength, 1, 0, 4),
      frost: number(raw.frost, 1, 0, 4),
      hover: raw.hover === 'none' ? 'none' : 'slide'
    };
  }

  function draw(s) {
    const width = s.box.clientWidth;
    if (!width) return;   // hidden for now: the observer calls again once it shows
    const o = s.options;
    const glass = width * o.cover / 100;
    const ribs = o.ribs || Math.max(3, Math.round(glass / Math.min(MAX_RIB, width * RIB_SHARE)));
    if (ribs === s.count) return;
    s.count = ribs;
    s.glass.style.setProperty('--ribs', ribs);
    s.lens.style.filter = filterFor(ribs, o);
  }

  function apply(img, extra) {
    setup();
    if (state.has(img)) remove(img);
    const options = readOptions(img, extra);
    const look = getComputedStyle(img);

    const box = document.createElement('span');
    box.className = 'ribbed is-' + options.side + (options.hover === 'slide' ? ' is-slide' : '') + (options.cover === 100 ? ' is-full' : '');
    // an image that fills its card (data-fill, or position:absolute) gets a box that fills it too
    if ('fill' in img.dataset || look.position === 'absolute') box.classList.add('is-cover');
    box.style.setProperty('--cover', options.cover / 100);
    box.style.setProperty('--dir', options.side === 'right' ? 1 : -1);
    box.style.borderRadius = look.borderRadius;

    const glass = document.createElement('span');
    glass.className = 'ribbed-glass';
    glass.setAttribute('aria-hidden', 'true');
    const lens = document.createElement('span');
    lens.className = 'ribbed-lens';
    const copy = img.cloneNode();
    copy.removeAttribute('id');
    copy.removeAttribute('data-ribbed');
    copy.alt = '';
    copy.style.objectFit = box.classList.contains('is-cover') && look.objectFit === 'fill' ? 'cover' : look.objectFit;
    copy.style.objectPosition = look.objectPosition;
    copy.style.borderRadius = '0';
    lens.append(copy);
    glass.append(lens);

    img.replaceWith(box);
    box.append(img, glass);

    const s = { box, glass, lens, options, count: 0 };
    s.observer = new ResizeObserver(() => draw(s));
    s.observer.observe(box);
    state.set(img, s);
    draw(s);
    return box;
  }

  function remove(img) {
    const s = state.get(img);
    if (!s) return;
    s.observer.disconnect();
    s.box.replaceWith(img);
    state.delete(img);
  }

  function init(root) {
    (root || document).querySelectorAll('img[data-ribbed]').forEach((img) => { if (!state.has(img)) apply(img); });
  }

  window.RibbedGlass = { init, apply, remove };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})();
