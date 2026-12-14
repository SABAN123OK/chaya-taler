// =========================================================
// דף נחיתה למעצבות: "פרוגרמת המערכות והמטבח המלאה" (program.html)
// לא בתפריט ולא מקושר מהאתר — רק מקישור שחיה מפיצה. התוכן ב-build/program-data.js
// עיצוב: assets/program.css · אנימציות: assets/program-anim.css + program-anim.js · טופס: assets/program.js
// =========================================================

// קישור התשלום: כשחיה תשלח — להדביק כאן. ריק = הכפתורים פותחים וואטסאפ עם הודעה מוכנה.
const PROGRAM_PAY_URL = '';

module.exports = function buildProgram({ head, S, ARROW, ASSET_V }) {
  const P = require('./program-data.js');
  const wa = (t) => S.whatsapp + '?text=' + encodeURIComponent(t);
  const payUrl = PROGRAM_PAY_URL || wa('היי חיה, אני רוצה לרכוש את ' + P.name);
  const payAttrs = PROGRAM_PAY_URL ? '' : ' target="_blank" rel="noopener"';
  const askUrl = wa('היי חיה, יש לי שאלה על ' + P.name);
  const buy = (label, cls = 'ct-btn--solid') => `<a class="ct-btn ${cls} ct-pg__buy" href="${payUrl}"${payAttrs}><span class="ct-btn__label">${label}</span>${ARROW}</a>`;
  const num = (i) => String(i + 1).padStart(2, '0');
  // data-img: נחשפת בווילון וזזה בפרלקסה. data-a: עולה ומופיעה.
  const pic = (src, alt, cls, eager) => `<figure class="ct-pg-img ${cls}" data-img><img src="${src}" alt="${alt}"${eager ? '' : ' loading="lazy"'} decoding="async"></figure>`;
  const ghost = (lines, cls = '') => `<p class="ct-pg-ghost ${cls}" aria-hidden="true">${lines.map((l) => `<span>${l}</span>`).join('')}</p>`;

  // מוקאפ טאבלט עם הפרוגרמה הקטנה (assets/program-demo.js). start = הפרק שבו היא נפתחת.
  const tablet = (start, cls) => `<div class="ct-pg-tab ${cls}" data-demo="${start}" role="group" aria-label="הדגמה של הפרוגרמה: אפשר לבחור תשובות ולעבור בין הפרקים">
      <div class="ct-pg-tab__screen" data-lenis-prevent-touch>
        <div class="pd-head"><strong>${P.demo.title}</strong><span class="pd-logo">הלוגו שלך</span></div>
        <div class="pd-nav">${P.demo.chapters.map((c, i) => `<button type="button" data-go="${i}" aria-label="פרק ${i + 1}: ${c.name}"${i === start ? ' aria-current="step"' : ''}></button>`).join('')}</div>
        ${P.demo.chapters.map((c, i) => `<div class="pd-step" data-step="${i}"${c.one ? ' data-one' : ''}${i === start ? '' : ' hidden'}>
          <p class="pd-chap">${c.name}</p>
          <p class="pd-q">${c.q}</p>
          <div class="pd-opts pd-opts--${c.opts.length}">${c.opts.map(([img, t], k) => `<button type="button" class="pd-opt" aria-pressed="${c.pre.includes(k)}"><img src="images/program/opts/${img}.jpg" alt="" loading="lazy"><span>${t}</span></button>`).join('')}</div>
        </div>`).join('\n        ')}
        <div class="pd-step pd-sum" data-step="${P.demo.chapters.length}" hidden>
          <p class="pd-chap">כל התשובות במקום אחד</p>
          <dl>${P.demo.chapters.map((c) => `<div><dt>${c.name}</dt><dd></dd></div>`).join('')}</dl>
        </div>
        <div class="pd-foot"><button type="button" class="pd-next">הבא</button><button type="button" class="pd-back">הקודם</button></div>
      </div>
    </div>`;

  const miniHead = `<header class="ct-pg-head">
  <a class="ct-pg-head__logo" href="index.html" aria-label="טאלר אדריכלות ועיצוב — לאתר"><img src="images/logo-taler.png" alt="TALER Architecture &amp; Design" width="353" height="154"></a>
  <a class="ct-pg-head__cta" href="#price">לרכישה · ${P.price} ₪</a>
</header>`;
  const top = head(P.name + ' | חיה טאלר', 'פרוגרמת המערכות והמטבח המלאה — שאלון חכם ללקוח שעובר על כל החלטות החשמל, התאורה, האינסטלציה, הגבס והמטבח לפני תוכניות העבודה. למעצבות פנים ואדריכליות.', 'program.html')
    .replace(/<header class="ct-head[\s\S]*?<\/header>/, miniHead)
    .replace('</head>', `<link rel="stylesheet" href="assets/program.css?v=${ASSET_V}">\n<link rel="stylesheet" href="assets/program-anim.css?v=${ASSET_V}">\n</head>`);

  const quotes = P.quotes.map((q, i) => `${i ? '<span class="ct-pg-quote__or" aria-hidden="true">או</span>' : ''}<blockquote class="ct-pg-quote${q.tag ? ' ct-pg-quote--fav' : ''}" data-a>${q.tag ? `<span class="ct-pg-quote__tag">${q.tag}:</span>` : ''}<p>"${q.t}"</p></blockquote>`).join('\n        ');
  const benefits = P.benefits.map(([t, d], i) => `<li class="ct-pg-ben__row" data-a><span class="ct-pg__no">${num(i)}</span><h3>${t}</h3><p class="ct-body">${d}</p></li>`).join('\n      ');
  const topics = P.topics.map(([t, d, img], i) => `<li class="ct-pg-top__item ct-pg-top__item--${i + 1}">${img === 'tablet' ? tablet(0, 'ct-pg-tab--topic') : pic(img, t, 'ct-pg-top__img')}<div class="ct-pg-top__txt" data-a><span class="ct-pg__no">${num(i)}</span><h3>${t}</h3><p class="ct-body">${d}</p></div></li>`).join('\n      ');
  const reviews = P.reviews.map(([n, ps]) => `<figure class="ct-pg-rev__card" data-a><blockquote class="ct-body">${ps.map((t) => `<p>${t}</p>`).join('')}</blockquote><figcaption>${n}</figcaption></figure>`).join('\n      ');
  const faq = P.faq.map(([q, a], i) => `<details class="ct-pg-faq__item"${i === 0 ? ' open' : ''}><summary>${q}</summary><div class="ct-body">${a.map((t) => `<p>${t}</p>`).join('')}</div></details>`).join('\n      ');

  return top + `<main class="ct-page ct-pg" id="ct-page">
  <!-- פתיחה: תמונה על כל הכרטיס, כותרת, מסך הפרוגרמה במסגרת לבנה, ומילה ענקית שנחתכת בתחתית -->
  <section class="ct-pg-hero" id="top">
    <img class="ct-pg-hero__bg" src="${P.photos.hero}" alt="פינת אוכל בעיצוב חיה טאלר">
    <div class="ct-pg-hero__shade" aria-hidden="true"></div>
    <div class="ct-pg-hero__text">
      <h1 class="ct-pg-hero__title">${P.hero.title.join('<br>')}</h1>
      <div class="ct-pg-hero__btns">${buy('לרכישת הפרוגרמה', 'ct-btn--light')}<a class="ct-pg__textlink ct-pg__textlink--light" href="#peek">רוצה להציץ קודם?</a></div>
    </div>
    ${tablet(2, 'ct-pg-tab--hero')}
    <p class="ct-pg-hero__word" aria-hidden="true">${'PROGRAM'.split('').map((l) => `<span>${l}</span>`).join('')}</p>
  </section>

  <!-- הסיפור: הנגר מתקין את המטבח... ואז היא מביטה בך ואומרת -->
  <section class="ct-pg-sec ct-pg-story">
    <p class="ct-pg-state" data-scrub>${P.hero.lead}</p>
    <div class="ct-pg-story__row">
      <h2 class="ct-pg__h2 ct-pg-story__then" data-a>${P.quotesIntro}</h2>
      <div class="ct-pg-story__pics">
        ${P.photos.story.map((src, i) => pic(src, ['פמוטים על מדף עץ', 'צלחות ירוקות על שולחן האוכל', 'חדר שינה עם גב מיטה מרופד'][i] + ', פרויקט של חיה טאלר', '')).join('\n        ')}
      </div>
      <div class="ct-pg-story__quotes">
        ${quotes}
      </div>
    </div>
  </section>

  <!-- 80% + שלוש תמונות -->
  <section class="ct-pg-sec ct-pg-stat">
    <div class="ct-pg-stat__col" data-a>
      <p class="ct-pg-stat__kicker">${P.stat.kicker}</p>
      <p class="ct-pg-stat__num">${P.stat.num}</p>
      <p class="ct-pg-stat__text">${P.stat.text}</p>
    </div>
    <div class="ct-pg-stat__pics">
      ${P.photos.trio.map((src, i) => pic(src, ['כיסאות בר במטבח', 'חדר רחצה', 'מטבח עם פתח מקושת'][i] + ' בעיצוב חיה טאלר', '')).join('\n      ')}
    </div>
  </section>

  <!-- "לא עשית משהו לא בסדר": האזור נצמד למסך — המשפט במרכז, עולה ונצמד למעלה, ואז הטקסט נחשף לאט עם הגלילה -->
  <section class="ct-pg-pin">
    <div class="ct-pg-pin__view">
      <div class="ct-pg-pin__big">
        <p class="ct-pg-pin__pre">${P.stat.body[0]}</p>
        <h2 class="ct-pg-pin__t">${P.stat.body[1]}</h2>
      </div>
      <div class="ct-pg-pin__text">${P.stat.body.slice(2).map((t) => `<p>${t}</p>`).join('')}</div>
    </div>
  </section>

  <!-- הסיוט הרשמי: ממורכז לכל הרוחב, ארבעה פתקים זה לצד זה (נכנסים כערימה ונפרשים) -->
  <section class="ct-pg-sec ct-pg-pain">
    <p class="ct-body ct-pg-pain__lead" data-a>${P.pain.lead}</p>
    <h2 class="ct-pg-pain__t" data-a>${P.pain.title.replace('? ', '?<br>')}</h2>
    <ul class="ct-pg-pain__list" data-a>${P.pain.list.map((t) => `<li><span>${t}</span></li>`).join('')}</ul>
    <p class="ct-pg-pain__client" data-a><span>${P.pain.clientLead}</span>"${P.pain.client}"</p>
    ${ghost(P.ghosts.pain)}
  </section>

  <!-- הפתרון: תמונה רחבה, ומסך הפרוגרמה שעולה עליה -->
  <section class="ct-pg-sec ct-pg-sol">
    ${pic(P.photos.solution, 'סלון מודרני בעיצוב חיה טאלר', 'ct-pg-sol__img')}
    <div class="ct-pg-sol__row">
      <div class="ct-pg-sol__text" data-a>
        <p class="ct-pg-sol__p1">${P.solution.p1}</p>
        <p class="ct-body">${P.solution.p2}</p>
        <h2 class="ct-pg-sol__name">'${P.name}'</h2>
        <p class="ct-body ct-pg-sol__p3">${P.solution.p3}</p>
        ${buy('אני רוצה את הפרוגרמה')}
      </div>
      <div class="ct-pg-sol__tab" data-a>${tablet(3, 'ct-pg-tab--sol')}</div>
    </div>
  </section>

  <!-- מה יוצא לך -->
  <section class="ct-pg-sec ct-pg-ben">
    <h2 class="ct-pg__h2" data-a>${P.benefitsTitle}</h2>
    <ol class="ct-pg-ben__list">
      ${benefits}
    </ol>
  </section>

  <!-- מה כוללת: חמישה נושאים בפריסה חופשית -->
  <section class="ct-pg-sec ct-pg-top">
    <div class="ct-pg-top__head" data-a>
      <h2 class="ct-pg__h2">${P.topicsTitle}</h2>
      <p class="ct-body">${P.topicsLead}</p>
    </div>
    <ol class="ct-pg-top__list">
      ${topics}
    </ol>
    ${ghost(P.ghosts.topics)}
  </section>

  <!-- משפט גדול -->
  <section class="ct-pg-sec ct-pg-big">
    <p class="ct-pg-state" data-scrub>${P.big[0]}</p>
    <p class="ct-body ct-pg-big__p" data-a>${P.big[1]}</p>
  </section>

  <!-- מחיר -->
  <section class="ct-pg-sec ct-pg-price" id="price">
    <div class="ct-pg-price__info" data-a>
      <h2 class="ct-pg-price__name">${P.name}</h2>
      <p class="ct-pg-price__num"><span>${P.price}</span><small>₪</small></p>
      <p class="ct-pg-price__note">רכישה חד־פעמית · לשימוש בכל הלקוחות שלך, לתמיד</p>
      <div class="ct-pg-price__bonus"><strong>${P.bonus.title}</strong><span>${P.bonus.text}</span></div>
      ${buy('לרכישה ישירה')}
    </div>
    ${pic(P.photos.price, 'סלון ופינת אוכל בגוונים בהירים בעיצוב חיה טאלר', 'ct-pg-price__img')}
  </section>

  <!-- מה קורה אחרי -->
  <section class="ct-pg-sec ct-pg-after">
    <div class="ct-pg-after__head" data-a>
      <h2 class="ct-pg__h2">${P.afterTitle}</h2>
      <p class="ct-body">${P.afterLead}</p>
    </div>
    <ol class="ct-pg-after__list">${P.after.map((t, i) => `<li data-a><span class="ct-pg__no">${num(i)}</span><p>${t}</p></li>`).join('')}</ol>
    <p class="ct-pg-after__end" data-a>${P.afterEnd}</p>
  </section>

  <!-- המלצות -->
  <section class="ct-pg-sec ct-pg-rev">
    ${ghost(P.ghosts.reviews, 'ct-pg-ghost--top')}
    <h2 class="ct-pg__h2" data-a>${P.reviewsTitle}</h2>
    <div class="ct-pg-rev__grid">
      ${reviews}
    </div>
  </section>

  <!-- שו"ת -->
  <section class="ct-pg-sec ct-pg-faq">
    <h2 class="ct-pg__h2" data-a>שאלות ותשובות</h2>
    <div class="ct-pg-faq__list">
      ${faq}
    </div>
  </section>

  <!-- הצצה -->
  <section class="ct-pg-sec ct-pg-peek" id="peek">
    <div class="ct-pg-peek__text" data-a>
      <h2 class="ct-pg__h2">${P.peek.title}</h2>
      <p class="ct-body">${P.peek.text}</p>
      <form class="ct-pg-form" novalidate>
        <div class="ct-pg-form__f"><label for="pg-name">שם <span>*</span></label><input id="pg-name" name="name" type="text" autocomplete="name" required></div>
        <div class="ct-pg-form__f"><label for="pg-phone">טלפון <span>*</span></label><input id="pg-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required></div>
        <div class="ct-pg-form__f"><label for="pg-email">מייל <span>*</span></label><input id="pg-email" name="email" type="email" autocomplete="email" dir="ltr" required></div>
        <div class="ct-pg-form__f ct-pg-form__f--wide"><label for="pg-q">יש לי שאלה על הפרוגרמה</label><textarea id="pg-q" name="question" rows="2"></textarea></div>
        <p class="ct-pg-form__err" role="alert" hidden>נא למלא שם, טלפון ומייל תקינים</p>
        <button class="ct-btn ct-btn--solid" type="submit"><span class="ct-btn__label">שלחי לי קישור הצצה</span>${ARROW}</button>
      </form>
      <div class="ct-pg-form__done" role="status" aria-live="polite" hidden><h3>תודה!</h3><p class="ct-body">קיבלתי את הפרטים — קישור ההצצה בדרך אלייך.</p></div>
      <p class="ct-pg-peek__links"><a class="ct-pg__textlink" href="${payUrl}"${payAttrs}>לרכישה ישירה</a><a class="ct-pg__textlink" href="${askUrl}" target="_blank" rel="noopener">לכל שאלה נוספת — אנחנו כאן</a></p>
    </div>
    ${pic(P.photos.peek, 'שולחנות סלון עגולים בעיצוב חיה טאלר', 'ct-pg-peek__img')}
  </section>

  <!-- סגירה: תמונה על כל הכרטיס עם גוון כהה -->
  <section class="ct-pg-close">
    <img class="ct-pg-close__bg" src="${P.photos.close}" alt="" aria-hidden="true" loading="lazy">
    <div class="ct-pg-close__shade" aria-hidden="true"></div>
    <div class="ct-pg-close__inner" data-a>
      ${P.close.lines.map((t) => `<p class="ct-pg-close__q">${t}</p>`).join('')}
      <p class="ct-pg-close__punch">${P.close.punch}</p>
      <p class="ct-pg-close__sub">${P.close.sub}</p>
      ${buy('לרכישה מהירה ולקבלת הפרוגרמה ישר אלייך', 'ct-btn--light')}
      <p class="ct-pg-close__ask">יש לך שאלה נוספת? <a href="${askUrl}" target="_blank" rel="noopener">אנחנו כאן</a> · <a href="index.html">חיה טאלר — המשרד</a></p>
    </div>
  </section>

  <footer class="ct-pg-foot"><p>© ${new Date().getFullYear()} חיה טאלר — אדריכלות ועיצוב פנים</p><p><a href="tel:${S.phoneIntl}">${S.phone}</a> · <a href="mailto:${S.email}">${S.email}</a></p></footer>

  <!-- פס רכישה צמוד בנייד -->
  <div class="ct-pg-bar"><span>${P.name} · <strong>${P.price} ₪</strong></span><a href="${payUrl}"${payAttrs}>לרכישה</a></div>
</main>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="assets/site.js?v=${ASSET_V}"></script>
<script src="assets/program.js?v=${ASSET_V}"></script>
<script src="assets/program-demo.js?v=${ASSET_V}"></script>
<script src="assets/program-anim.js?v=${ASSET_V}"></script>
</body>
</html>
`;
};
