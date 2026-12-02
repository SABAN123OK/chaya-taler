// =========================================================
// דף נחיתה למעצבות: "פרוגרמת המערכות והמטבח המלאה" (program.html)
// לא בתפריט ולא מקושר מהאתר — רק מקישור שחיה מפיצה. התוכן ב-build/program-data.js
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

  const miniHead = `<header class="ct-pg-head">
  <a class="ct-pg-head__logo" href="index.html" aria-label="טאלר אדריכלות ועיצוב — לאתר"><img src="images/logo-taler.png" alt="TALER Architecture &amp; Design" width="353" height="154"></a>
  <a class="ct-pg-head__cta" href="#price">לרכישה · ${P.price} ₪</a>
</header>`;
  const top = head(P.name + ' | חיה טאלר', 'פרוגרמת המערכות והמטבח המלאה — שאלון חכם ללקוח שעובר על כל החלטות החשמל, התאורה, האינסטלציה, הגבס והמטבח לפני תוכניות העבודה. למעצבות פנים ואדריכליות.', 'program.html')
    .replace(/<header class="ct-head[\s\S]*?<\/header>/, miniHead);

  const quotes = P.quotes.map((q, i) => `${i ? '<span class="ct-pg-quotes__or" aria-hidden="true">או</span>' : ''}<blockquote class="ct-pg-bubble${q.tag ? ' ct-pg-bubble--fav' : ''}" data-reveal="fade">${q.tag ? `<span class="ct-pg-bubble__tag">${q.tag}</span>` : ''}<p>"${q.t}"</p></blockquote>`).join('\n      ');
  const benefits = P.benefits.map(([t, d], i) => `<article class="ct-pg-ben__card" data-reveal="fade"><span class="ct-pg__no">${num(i)}</span><h3>${t}</h3><p class="ct-body">${d}</p></article>`).join('\n      ');
  const topics = P.topics.map(([t, d, img], i) => `<li class="ct-pg-top__item" data-reveal="fade"><figure class="ct-pg-top__img"><img src="${img}" alt="${t}" loading="lazy"></figure><div class="ct-pg-top__txt"><span class="ct-pg__no">${num(i)}</span><h3>${t}</h3><p class="ct-body">${d}</p></div></li>`).join('\n      ');
  const shots = P.shots.map((src, i) => `<figure class="ct-pg-device ct-pg-device--sm"><div class="ct-pg-device__bar" aria-hidden="true"><i></i><i></i><i></i></div><img src="${src}" alt="צילום מסך ${i + 1} מתוך הפרוגרמה" loading="lazy"></figure>`).join('');
  const reviews = P.reviews.map(([n, ps]) => `<figure class="ct-pg-rev__card" data-reveal="fade"><span class="ct-tm-card__mark" aria-hidden="true">&rdquo;</span><blockquote class="ct-body">${ps.map((t) => `<p>${t}</p>`).join('')}</blockquote><figcaption>${n}</figcaption></figure>`).join('\n      ');
  const faq = P.faq.map(([q, a], i) => `<details class="ct-pg-faq__item"${i === 0 ? ' open' : ''}><summary>${q}</summary><div class="ct-body">${a.map((t) => `<p>${t}</p>`).join('')}</div></details>`).join('\n    ');

  return top + `<main class="ct-page ct-pg" id="ct-page">
  <!-- פתיחה -->
  <section class="ct-pg-hero" id="top">
    <div class="ct-pg-hero__inner">
      <div class="ct-pg-hero__text" data-reveal="fade">
        <p class="ct-pg__eyebrow">FOR DESIGNERS &amp; ARCHITECTS</p>
        <h1 class="ct-pg-hero__title">${P.hero.title.join('<br>')}</h1>
        <p class="ct-pg-hero__lead">${P.hero.lead}</p>
        <div class="ct-pg-hero__btns">${buy('לרכישת הפרוגרמה', 'ct-btn--light')}<a class="ct-pg__textlink ct-pg__textlink--light" href="#peek">רוצה להציץ קודם?</a></div>
      </div>
      <figure class="ct-pg-device" data-reveal="fade" aria-label="צילום מסך מתוך הפרוגרמה">
        <div class="ct-pg-device__bar" aria-hidden="true"><i></i><i></i><i></i></div>
        <img src="${P.shots[1]}" alt="מתוך הפרוגרמה: בחירת פתרונות חשמל עם תמונות המחשה" width="642" height="604">
      </figure>
    </div>
  </section>

  <!-- "ואז היא מביטה בך ואומרת" -->
  <section class="ct-pg-sec ct-pg-quotes">
    <p class="ct-pg-quotes__intro" data-reveal="fade">${P.quotesIntro}</p>
    <div class="ct-pg-quotes__list">
      ${quotes}
    </div>
  </section>

  <!-- 80% -->
  <section class="ct-pg-sec ct-pg-stat">
    <p class="ct-pg__kicker" data-reveal="fade">${P.stat.kicker}</p>
    <div class="ct-pg-stat__row" data-reveal="fade">
      <p class="ct-pg-stat__num">${P.stat.num}</p>
      <p class="ct-pg-stat__text">${P.stat.text}</p>
    </div>
    <div class="ct-pg-stat__body ct-body" data-reveal="fade">${P.stat.body.map((t) => `<p>${t}</p>`).join('')}</div>
  </section>

  <!-- הסיוט -->
  <section class="ct-pg-sec ct-pg-pain">
    <div class="ct-pg-pain__card" data-reveal="fade">
      <p class="ct-pg-pain__lead ct-body">${P.pain.lead}</p>
      <h2 class="ct-pg__h2">${P.pain.title}</h2>
      <ul class="ct-pg-pain__list">${P.pain.list.map((t) => `<li>${t}</li>`).join('')}</ul>
      <p class="ct-pg-pain__client"><span>${P.pain.clientLead}</span>"${P.pain.client}"</p>
    </div>
  </section>

  <!-- הפתרון -->
  <section class="ct-pg-sec ct-pg-sol">
    <figure class="ct-pg-sol__img" data-reveal="fade"><img src="${P.solution.img}" alt="השלט של משרד חיה טאלר — CHAYA, אדריכלות שרואה אנשים" loading="lazy"></figure>
    <div class="ct-pg-sol__text" data-reveal="fade">
      <p class="ct-pg__kicker">${P.solution.p1}</p>
      <p class="ct-body">${P.solution.p2}</p>
      <h2 class="ct-pg-sol__name">'${P.name}'</h2>
      <p class="ct-body ct-pg-sol__p3">${P.solution.p3}</p>
      ${buy('אני רוצה את הפרוגרמה')}
    </div>
  </section>

  <!-- מה יוצא לך -->
  <section class="ct-pg-sec ct-pg-ben">
    <h2 class="ct-pg__h2 ct-pg__center" data-reveal="fade">${P.benefitsTitle}</h2>
    <div class="ct-pg-ben__grid">
      ${benefits}
    </div>
  </section>

  <!-- מה כוללת -->
  <section class="ct-pg-sec ct-pg-top">
    <div class="ct-pg-top__head" data-reveal="fade">
      <h2 class="ct-pg__h2">${P.topicsTitle}</h2>
      <p class="ct-body">${P.topicsLead}</p>
    </div>
    <ol class="ct-pg-top__list">
      ${topics}
    </ol>
    <div class="ct-pg-shots" data-reveal="fade" aria-label="צילומי מסך מתוך הפרוגרמה">${shots}</div>
  </section>

  <!-- ציטוט גדול -->
  <section class="ct-pg-sec ct-pg-big" data-reveal="fade">
    <span class="ct-tm-card__mark" aria-hidden="true">&rdquo;</span>
    <p class="ct-pg-big__t">${P.big[0]}</p>
    <p class="ct-body ct-pg-big__p">${P.big[1]}</p>
  </section>

  <!-- מחיר -->
  <section class="ct-pg-sec ct-pg-price" id="price">
    <div class="ct-pg-price__card" data-reveal="fade">
      <p class="ct-pg__eyebrow">THE PROGRAM</p>
      <h2 class="ct-pg-price__name">${P.name}</h2>
      <p class="ct-pg-price__num"><span>${P.price}</span><small>₪</small></p>
      <p class="ct-pg-price__note">רכישה חד־פעמית · לשימוש בכל הלקוחות שלך, לתמיד</p>
      <div class="ct-pg-price__bonus"><strong>${P.bonus.title}</strong><span>${P.bonus.text}</span></div>
      ${buy('לרכישה ישירה')}
    </div>
  </section>

  <!-- מה קורה אחרי -->
  <section class="ct-pg-sec ct-pg-after">
    <h2 class="ct-pg__h2 ct-pg__center" data-reveal="fade">${P.afterTitle}</h2>
    <p class="ct-body ct-pg__center" data-reveal="fade">${P.afterLead}</p>
    <ol class="ct-pg-after__list">${P.after.map((t, i) => `<li data-reveal="fade"><span class="ct-pg__no">${num(i)}</span><p>${t}</p></li>`).join('')}</ol>
    <p class="ct-pg-after__end ct-pg__center" data-reveal="fade">${P.afterEnd}</p>
  </section>

  <!-- המלצות -->
  <section class="ct-pg-sec ct-pg-rev">
    <h2 class="ct-pg__h2 ct-pg__center" data-reveal="fade">${P.reviewsTitle}</h2>
    <div class="ct-pg-rev__grid">
      ${reviews}
    </div>
  </section>

  <!-- שו"ת -->
  <section class="ct-pg-sec ct-pg-faq">
    <h2 class="ct-pg__h2 ct-pg__center" data-reveal="fade">שאלות ותשובות</h2>
    ${faq}
  </section>

  <!-- הצצה -->
  <section class="ct-pg-sec ct-pg-peek" id="peek">
    <div class="ct-pg-peek__text" data-reveal="fade">
      <h2 class="ct-pg__h2">${P.peek.title}</h2>
      <p class="ct-body">${P.peek.text}</p>
      <div class="ct-pg-peek__links">${buy('לרכישה ישירה')}<a class="ct-pg__textlink" href="${askUrl}" target="_blank" rel="noopener">לכל שאלה נוספת — אנחנו כאן</a></div>
    </div>
    <div class="ct-pg-peek__box" data-reveal="fade">
      <form class="ct-pg-form" novalidate>
        <div class="ct-pg-form__f"><label for="pg-name">שם <span>*</span></label><input id="pg-name" name="name" type="text" autocomplete="name" required></div>
        <div class="ct-pg-form__f"><label for="pg-phone">טלפון <span>*</span></label><input id="pg-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required></div>
        <div class="ct-pg-form__f"><label for="pg-email">מייל <span>*</span></label><input id="pg-email" name="email" type="email" autocomplete="email" dir="ltr" required></div>
        <div class="ct-pg-form__f"><label for="pg-q">יש לי שאלה על הפרוגרמה</label><textarea id="pg-q" name="question" rows="3"></textarea></div>
        <p class="ct-pg-form__err" role="alert" hidden>נא למלא שם, טלפון ומייל תקינים</p>
        <button class="ct-btn ct-btn--solid" type="submit"><span class="ct-btn__label">שלחי לי קישור הצצה</span>${ARROW}</button>
      </form>
      <div class="ct-pg-form__done" role="status" aria-live="polite" hidden><h3>תודה!</h3><p class="ct-body">קיבלתי את הפרטים — קישור ההצצה בדרך אלייך.</p></div>
    </div>
  </section>

  <!-- סגירה -->
  <section class="ct-pg-close">
    <div class="ct-pg-close__inner" data-reveal="fade">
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
</body>
</html>
`;
};
