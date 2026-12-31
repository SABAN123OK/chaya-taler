// =========================================================
// דף נחיתה למשפצים: "סדרת הסרטונים במתנה" (series.html)
// לא בתפריט ולא מקושר מהאתר - רק מקישור שחיה מפיצה. התוכן ב-build/series-data.js
// הבסיס (גריד, כותרות, כפתורים, אנימציות) משותף לדף הפרוגרמה: assets/program.css + program-anim.*
// הייחודי לדף הזה: assets/series.css + series.js · קטעי הווידאו: videos/series/
// =========================================================
module.exports = function buildSeries({ head, S, ARROW, ASSET_V, HONEYPOT, YEAR }) {
  const P = require('./series-data.js');
  const num = (i) => String(i + 1).padStart(2, '0');
  const go = (label, cls = 'ct-btn--solid') => `<a class="ct-btn ${cls}" href="#get"><span class="ct-btn__label">${label}</span>${ARROW}</a>`;
  // סרטון קצר ומושתק שרץ בלופ. נטען רק כשמתקרבים אליו (series.js); עד אז מוצגת תמונת הפתיחה שלו
  const vid = (n, cls = '') => `<video class="vs-v ${cls}" muted loop playsinline preload="none" disablepictureinpicture poster="videos/series/${n}.jpg" data-src="videos/series/${n}.mp4" aria-hidden="true" tabindex="-1"></video>`;
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h3.6v14H6.5zM13.9 5h3.6v14h-3.6z" fill="currentColor"/></svg>';
  const phone = (inner, cls = '') => `<div class="vs-phone ${cls}"><div class="vs-phone__screen">${inner}</div></div>`;
  const form = (id, cls, btn, light) => `<form class="vs-form ${cls}" novalidate data-form="${id}">
        <div class="vs-form__row">
          <div class="vs-form__f"><label for="vs-name-${id}">שם</label><input id="vs-name-${id}" name="name" type="text" autocomplete="name" maxlength="80" required aria-describedby="vs-nerr-${id}"></div>
          <div class="vs-form__f"><label for="vs-mail-${id}">מייל</label><input id="vs-mail-${id}" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" required aria-describedby="vs-err-${id}"></div>
          <button class="ct-btn ${light ? 'ct-btn--light' : 'ct-btn--solid'}" type="submit"><span class="ct-btn__label">${btn}</span>${ARROW}</button>
        </div>
        <p class="vs-form__err vs-form__nerr" id="vs-nerr-${id}" role="alert" hidden>נא להזין שם</p>
        <p class="vs-form__err vs-form__merr" id="vs-err-${id}" role="alert" hidden>נא להזין כתובת מייל תקינה</p>
        <label class="vs-form__opt"><input type="checkbox" name="marketing" value="1" required aria-describedby="vs-cerr-${id}"><span>אני רוצה לקבל במייל את סדרת הסרטונים, וגם טיפים, עדכונים והצעות מחיה טאלר. אפשר להסיר בכל עת. (שדה חובה)</span></label>
        <p class="vs-form__err vs-form__cerr" id="vs-cerr-${id}" role="alert" hidden>כדי להירשם צריך לסמן את האישור</p>
        ${HONEYPOT}
        <p class="ct-form__err-msg" role="alert" hidden></p>
        <p class="vs-form__note">הפרטים ישמשו רק למה שאישרתם כאן. <a href="privacy.html">מדיניות פרטיות</a></p>
      </form>
      <div class="vs-done" role="status" aria-live="polite" tabindex="-1" hidden><strong>תודה!</strong><span>הפרק הראשון בדרך אליכם.</span></div>`;

  const miniHead = `<header class="ct-pg-head">
  <a class="ct-pg-head__logo" href="index.html" aria-label="טאלר אדריכלות ועיצוב - לאתר"><img src="images/logo-taler.png" alt="TALER Architecture &amp; Design" width="353" height="154"></a>
  <a class="ct-pg-head__cta" href="#get">לקבלת הסדרה במתנה</a>
</header>`;
  const top = head('סדרת סרטונים במתנה למשפצים ולבונים | חיה טאלר', 'סדרת סרטונים בלעדית למניעת טעויות יקרות בשיפוץ ובנייה. שלושה פרקים ממוקדים של חיה טאלר, אדריכלות ועיצוב פנים, במתנה ישר לתיבת המייל.', 'series.html')
    .replace(/<header class="ct-head[\s\S]*?<\/header>/, miniHead)
    .replace('</head>', ['program.css', 'program-anim.css', 'series.css'].map((f) => `<link rel="stylesheet" href="assets/${f}?v=${ASSET_V}">`).join('\n') + '\n</head>');

  const tiles = P.wall.map((src, i) => `<div class="vs-tile" style="--i:${i}"><img src="${src}" alt="" decoding="async"><i class="vs-tile__bar"></i></div>`).join('');
  const reels = P.reels.map((col, i) => `<div class="vs-reels__col vs-reels__col--${i + 1}" data-dir="${i % 2 ? -1 : 1}">${col.map((n) => `<div class="vs-reel">${vid(n)}<span class="vs-reel__play">${PLAY}</span></div>`).join('')}</div>`).join('');
  const mails = P.chapters.map(([t, , v], i) => `<li class="vs-mail" style="--i:${i}"><span class="vs-mail__pic"><img src="videos/series/${v === 'reel-slider' ? 'chairs' : v}.jpg" alt="" loading="lazy"><span>${PLAY}</span></span><span class="vs-mail__txt"><strong>חיה טאלר</strong><span>פרק ${i + 1}: ${t}</span></span><span class="vs-mail__when">${i ? 'כמה ימים אחרי' : 'ראשון'}</span></li>`).join('');
  const slides = P.chapters.map(([t, , v, cap], i) => `<div class="vs-slide">${vid(v, cap ? '' : 'vs-v--whole')}${cap ? `<p class="vs-slide__cap" aria-hidden="true"><span>פרק ${i + 1}</span>${t}</p>` : ''}</div>`).join('');
  const chaps = P.chapters.map(([t, d, v], i) => `<li class="vs-chap${i ? '' : ' is-on'}"><div class="vs-chap__a"><span class="vs-chap__no" aria-hidden="true">${num(i)}</span><h3>${t}</h3></div><p class="vs-chap__b ct-body">${d}</p><img class="vs-chap__pic" src="videos/series/${v}.jpg" alt="" loading="lazy"></li>`).join('\n        ');
  const gains = P.gains.map(([t, d, img]) => `<li class="ct-pg-ben__row vs-gain" data-a><h3>${t}</h3><p class="ct-body">${d}</p><img class="ct-pg-ben__pic" src="${img}" alt="" loading="lazy" decoding="async"></li>`).join('\n      ');

  return top + `<main class="ct-page ct-pg vs" id="ct-page">
  <!-- פתיחה: סלון על כל הכרטיס, נגן רחב וטלפון לפניו, ומילה ענקית שנחתכת בתחתית -->
  <section class="ct-pg-hero vs-hero" id="top">
    <div class="ct-pg-hero__text">
      <p class="vs-hero__kicker" lang="en" dir="ltr">${P.kicker}</p>
      <h1 class="ct-pg-hero__title">${P.title}</h1>
      <div class="ct-pg-hero__btns">${go(P.cta)}</div>
    </div>
    <div class="ct-pg-ipad vs-stage">
      <div class="vs-player">
        <div class="vs-player__screen">${vid('wall', 'vs-v--main')}</div>
        <div class="vs-player__bar" dir="ltr">
          <button type="button" class="vs-toggle" aria-label="עצירת הסרטונים בדף"><span class="vs-toggle__pause">${PAUSE}</span><span class="vs-toggle__play">${PLAY}</span></button>
          <span class="vs-player__line"><i></i></span>
          <span class="vs-player__time" aria-hidden="true">0:00</span>
        </div>
      </div>
      ${phone(vid('reel-light'), 'vs-phone--hero')}
    </div>
    <p class="ct-pg-hero__word" aria-hidden="true">${'SERIES'.split('').map((l) => `<span>${l}</span>`).join('')}</p>
  </section>

  <!-- "עצרו": קיר של מסכים רץ, ובגלילה הכול נעצר, מאפיר ומתעקם (series.js מוסיף is-stop) -->
  <section class="vs-stop">
    <div class="vs-stop__view">
      <div class="vs-stop__wall" aria-hidden="true">${tiles}</div>
      <h2 class="vs-stop__t"><span class="vs-stop__line">${P.stop.lines.join('<br>')}</span> <span class="vs-stop__word">${P.stop.word}</span></h2>
    </div>
  </section>

  <section class="ct-pg-sec vs-journey"><p class="ct-pg-state" data-scrub>${P.journey}</p></section>

  <!-- ניסיון מהשטח: שלושה טורי סרטונים שזזים בכיוונים הפוכים עם הגלילה -->
  <section class="ct-pg-sec vs-field">
    <div class="vs-field__text" data-a>
      <p class="vs-field__big">${P.field.big}</p>
      <p class="ct-body">${P.field.text}</p>
      ${go(P.cta)}
    </div>
    <div class="vs-reels" aria-hidden="true">${reels}</div>
  </section>

  <!-- הטופס: תיבת דואר שהסרטונים נוחתים בה -->
  <section class="ct-pg-sec vs-gift" id="get" data-bar-hide>
    <p class="vs-gift__line">${P.gift.line.map((t) => `<span data-a>${t}</span>`).join(' ')}</p>
    <div class="vs-gift__card" data-a>
      <div class="vs-gift__form">
        <h2 class="ct-pg__h2">${P.gift.label}</h2>
        ${form('gift', 'vs-form--dark', P.gift.btn, true)}
      </div>
      <div class="vs-inbox" aria-hidden="true">
        <div class="vs-inbox__head"><strong>דואר נכנס</strong><span class="vs-inbox__to" dir="ltr"></span></div>
        <ul>${mails}</ul>
      </div>
    </div>
  </section>

  <!-- שלושת הפרקים: טלפון במרכז, והגלילה מחליפה סרטון כמו בפיד. בלי תנועה: שלושה טורים רגילים -->
  <section class="ct-pg-sec vs-chead" data-a>
    <h2 class="ct-pg__h2">${P.chaptersTitle}</h2>
    <p class="ct-body">${P.chaptersLead}</p>
  </section>
  <section class="vs-feed" aria-label="שלושת הפרקים" data-bar-hide>
    <div class="vs-feed__view">
      <div class="vs-feed__phone" aria-hidden="true">${phone(`<div class="vs-segs"><i></i><i></i><i></i></div><div class="vs-track">${slides}</div>`)}</div>
      <ol class="vs-chaps">
        ${chaps}
      </ol>
      <div class="vs-nav" role="group" aria-label="מעבר בין הפרקים">${P.chapters.map(([t], i) => `<button type="button" data-ch="${i}"${i ? '' : ' aria-current="true"'}><i></i><span>${t}</span></button>`).join('')}</div>
    </div>
  </section>

  <section class="ct-pg-sec ct-pg-ben vs-gains">
    <h2 class="ct-pg__h2" data-a>${P.gainsTitle}</h2>
    <ul class="ct-pg-ben__list">
      ${gains}
    </ul>
  </section>

  <!-- מאחורי הסדרה: עינית של מצלמה -->
  <section class="ct-pg-sec vs-behind">
    <figure class="vs-cam" data-a>${vid('behind')}<span class="vs-cam__frame" aria-hidden="true"></span><figcaption class="vs-cam__rec" aria-hidden="true" dir="ltr"><i></i>REC <b>00:00:00</b></figcaption></figure>
    <div class="vs-behind__text">
      <p class="vs-behind__en" lang="en" dir="ltr" aria-hidden="true" data-a>${P.behind.kicker.map((t) => `<span>${t}</span>`).join('')}</p>
      <h2 class="ct-pg__h2" data-a>${P.behind.title}</h2>
      <div class="ct-body" data-a><p class="vs-behind__hello">${P.behind.hello}</p>${P.behind.text.map((t) => `<p>${t}</p>`).join('')}</div>
    </div>
  </section>

  <section class="ct-pg-sec vs-quote"><blockquote><span class="ct-pg-rev__mark" aria-hidden="true">&rdquo;</span><p class="ct-pg-state" data-scrub>${P.quote}</p></blockquote></section>

  <section class="ct-pg-close vs-close" data-bar-hide>
    <img class="ct-pg-close__bg" src="${P.photos.close}" alt="" aria-hidden="true" loading="lazy">
    <div class="ct-pg-close__shade" aria-hidden="true"></div>
    <div class="ct-pg-close__inner" data-a>
      <p class="ct-pg-close__q">${P.close.line}</p>
      <h2 class="ct-pg-close__punch">${P.close.punch}</h2>
      ${form('close', 'vs-form--dark', P.gift.btn, true)}
    </div>
  </section>

  <footer class="ct-pg-foot"><p>© ${YEAR} חיה טאלר - אדריכלות ועיצוב פנים</p><p><a href="tel:${S.phoneIntl}">${S.phone}</a> · <a href="mailto:${S.email}">${S.email}</a> · <a href="privacy.html">מדיניות פרטיות</a> · <a href="accessibility.html">הצהרת נגישות</a></p></footer>

  <div class="ct-pg-bar"><span>סדרת הסרטונים <strong>במתנה</strong></span><a href="#get">לקבלת הסדרה</a></div>
</main>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
${['site.js', 'program.js', 'program-anim.js', 'series.js', 'a11y.js'].map((f) => `<script src="assets/${f}?v=${ASSET_V}"></script>`).join('\n')}
</body>
</html>
`;
};
