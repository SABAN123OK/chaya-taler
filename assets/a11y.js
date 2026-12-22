/* תפריט נגישות - כפתור צף, הגדרות שנשמרות בדפדפן. העיצוב ב-assets/a11y.css.
   ההגדרות השמורות מוחלות כבר ב-<head> (סקריפט קטן ב-build/build-site.js) כדי שלא יהיה הבהוב. */
(function(){
  var d=document, root=d.documentElement, KEY='ct-a11y';
  var state={}; try{state=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}

  var ICON={
    text:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19L8.5 5h1L15 19M5 14h7M16 19l3.5-9h1L24 19M17.2 16h5.6" fill="none" stroke="currentColor" stroke-width="1.6" transform="translate(-1 0)"/></svg>',
    contrast:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
    gray:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 9v11a6 6 0 0 1-6-6c0-1.7 1-3.4 2.2-5z" fill="currentColor" opacity=".5"/></svg>',
    links:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    font:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14M12 5v14M9 19h6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    motion:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 8.5v7M14 8.5v7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    cursor:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v16l4.5-4 3.2 6.5 3-1.4-3.2-6.4H19z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  };
  var OPTS=[
    ['text','הגדלת טקסט'],['contrast','ניגודיות גבוהה'],['gray','גווני אפור'],['links','הדגשת קישורים'],
    ['font','גופן קריא'],['motion','עצירת אנימציות'],['cursor','סמן גדול']
  ];
  var TEXT_STEPS=['רגיל','גדול','גדול מאוד'];
  function stopMedia(){}

  /* טקסט באנגלית (כותרות כמו THE VISION) מסומן lang="en", כדי שקורא המסך יקרא אותו באנגלית */
  (function(){
    var heb=/[֐-׿]/, lat=/[A-Za-z]{2,}/;
    [].forEach.call(d.querySelectorAll('body *:not(script):not(style):not(svg):not(svg *)'),function(el){
      if(el.closest('[lang]')!==root && el.closest('[lang]')) return;
      var own='';for(var n=el.firstChild;n;n=n.nextSibling) if(n.nodeType===3) own+=n.nodeValue;
      var all=el.textContent||'';
      if(lat.test(own) && !heb.test(all) && all.trim().length>1) el.setAttribute('lang','en');
    });
  })();

  function apply(){
    var t=state.text|0;
    root.classList.toggle('a11y-t1',t===1); root.classList.toggle('a11y-t2',t===2);
    ['contrast','gray','links','font','motion','cursor'].forEach(function(k){root.classList.toggle('a11y-'+k,!!state[k])});
    if(state.motion){
      root.classList.remove('ct-motion');
      if(window.__ctLenis){try{window.__ctLenis.destroy()}catch(e){} window.__ctLenis=null}
      /* סרטונים שרצים לבד נעצרים, ולא מתחילים שוב */
      if(!stopMedia.done){stopMedia.done=true;var orig=HTMLMediaElement.prototype.play;stopMedia.orig=orig;
        HTMLMediaElement.prototype.play=function(){return root.classList.contains('a11y-motion')?Promise.resolve():orig.apply(this,arguments)}}
      [].forEach.call(d.querySelectorAll('video'),function(v){try{v.pause()}catch(e){}});
    }
    try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
    if(window.dispatchEvent) window.dispatchEvent(new Event('resize'));
  }

  /* דלג לתוכן: מעביר את הפוקוס לתוכן הראשי */
  var main=d.getElementById('ct-page');
  var skip=d.querySelector('.ct-skip');
  if(main&&skip){
    if(!main.hasAttribute('tabindex')) main.setAttribute('tabindex','-1');
    skip.addEventListener('click',function(e){
      e.preventDefault();
      var target=main.querySelector('h1')||main;
      if(target!==main) target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      (window.__ctLenis?window.__ctLenis.scrollTo(target,{immediate:true,offset:-120}):target.scrollIntoView());
    });
  }

  /* הכפתור והתפריט */
  var wrap=d.createElement('div'); wrap.className='ct-a11y';
  wrap.innerHTML=
    '<button class="ct-a11y__btn" type="button" aria-expanded="false" aria-controls="ct-a11y-panel" aria-label="תפריט נגישות">'+
      '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="6.5" r="2.6" fill="currentColor"/><path d="M7 11.5c3 .9 6 1.3 9 1.3s6-.4 9-1.3M16 12.8v6.2M16 19l-4 8.5M16 19l4 8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'+
    '</button>'+
    '<div class="ct-a11y__panel" id="ct-a11y-panel" role="dialog" aria-labelledby="ct-a11y-title" hidden>'+
      '<div class="ct-a11y__head"><h2 class="ct-a11y__title" id="ct-a11y-title">התאמות נגישות</h2><button class="ct-a11y__close" type="button" aria-label="סגירת תפריט הנגישות">&times;</button></div>'+
      '<ul class="ct-a11y__grid">'+OPTS.map(function(o){
        return '<li><button class="ct-a11y__opt" type="button" data-k="'+o[0]+'" aria-pressed="false">'+ICON[o[0]]+'<span>'+o[1]+'</span>'+(o[0]==='text'?'<small aria-live="polite"></small>':'')+'</button></li>';
      }).join('')+'</ul>'+
      '<div class="ct-a11y__foot"><a href="accessibility.html">הצהרת נגישות</a><button class="ct-a11y__reset" type="button">איפוס הגדרות</button></div>'+
    '</div>';
  d.body.appendChild(wrap);

  var btn=wrap.querySelector('.ct-a11y__btn'), panel=wrap.querySelector('.ct-a11y__panel');
  var opts=[].slice.call(wrap.querySelectorAll('.ct-a11y__opt'));
  function sync(){
    opts.forEach(function(b){
      var k=b.getAttribute('data-k');
      if(k==='text'){var t=state.text|0;b.setAttribute('aria-pressed',t?'true':'false');b.querySelector('small').textContent=TEXT_STEPS[t]}
      else b.setAttribute('aria-pressed',state[k]?'true':'false');
    });
  }
  function open(){panel.hidden=false;btn.setAttribute('aria-expanded','true');opts[0].focus()}
  function close(back){panel.hidden=true;btn.setAttribute('aria-expanded','false');if(back) btn.focus()}
  btn.addEventListener('click',function(){panel.hidden?open():close(false)});
  wrap.querySelector('.ct-a11y__close').addEventListener('click',function(){close(true)});
  opts.forEach(function(b){b.addEventListener('click',function(){
    var k=b.getAttribute('data-k');
    if(k==='text') state.text=((state.text|0)+1)%3; else state[k]=!state[k];
    apply(); sync();
  })});
  wrap.querySelector('.ct-a11y__reset').addEventListener('click',function(){
    var hadMotion=state.motion; state={}; apply(); sync();
    if(hadMotion) location.reload(); /* החזרת האנימציות דורשת טעינה מחדש */
  });
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden) close(true)});
  d.addEventListener('click',function(e){if(!panel.hidden&&!wrap.contains(e.target)) close(false)});

  /* נייד וטאבלט: הכפתור מתחבא בזמן גלילה למטה (כדי לא להסתיר טקסט בזמן קריאה) וחוזר כשעוצרים או גוללים למעלה */
  var narrow=matchMedia('(max-width:1099.98px)'), lastY=window.pageYOffset, idle;
  window.addEventListener('scroll',function(){
    if(!narrow.matches||!panel.hidden){wrap.classList.remove('is-away');return}
    var y=window.pageYOffset;
    if(y>lastY+4&&y>200) wrap.classList.add('is-away'); else if(y<lastY-4) wrap.classList.remove('is-away');
    lastY=y; clearTimeout(idle); idle=setTimeout(function(){wrap.classList.remove('is-away')},1200);
  },{passive:true});
  wrap.addEventListener('focusin',function(){wrap.classList.remove('is-away')});

  sync(); apply();
})();
