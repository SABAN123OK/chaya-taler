/* מסך פתיחה "כותרת ענקית" (עמוד ניסיון): רקע חלק, ובועת זכוכית שזזה כל הזמן.
   היא עוברת מתחת לכיתובים וחושפת תמונת בית. העכבר לוקח אותה אליו, וכשהוא נח או יוצא היא ממשיכה לבד.
   בכניסה לאתר התמונה ממלאת את כל המסך ומתכווצת לבועה (חוזר ברענון, לא בחזרה מעמוד אחר באתר).
   הכיתובים הם טקסט רגיל שעומד מעליה; הטקסטורה שלהם משמשת רק להבהרת התמונה מאחוריהם, לקריאות. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var cv=hero.querySelector('canvas'), btn=hero.querySelector('.th__pause');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl) return;
var N=12, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo,text; uniform vec2 res,org,sz; uniform vec4 bb,small,kick;   /* small, kick: התיבות של הטקסט הקטן ושל "להתפנק" */
uniform vec3 bg; uniform float time,R,wide;   /* wide: כמה רחב רואים דרך הבועה */
 uniform vec3 pt[${N}],big; uniform float open,fade;   /* big: עיגול הפתיחה. open: 1 = תמונה מלאה, 0 = בועה. fade: כניסת התמונה */
out vec4 o;
vec3 pic(vec2 p,float l){ return texture(photo,(p-org)/sz,l).rgb; }
float near(vec2 p,vec4 b){ return 1.-smoothstep(-.02,.16,length(max(abs(p-b.xy)-b.zw,0.))/R); }
float ink(vec2 p,float l){ return textureLod(text,p/res,l).a; }
/* שדה הזכוכית: טיפות שמתחברות זו לזו; חיובי = בפנים */
float blob(vec2 p){
  vec2 w=p+R*.09*vec2(sin(p.y/R*2.3+time*.8)+.6*sin(p.y/R*4.1-time*.55),cos(p.x/R*2.1-time*.7)+.6*cos(p.x/R*3.7+time*.5));
  float k=R*.5,s=1e5;
  if(big.z>1.){ s=length(p+(w-p)*(1.-open)-big.xy)-big.z; if(s<-R*1.5) return -s; }
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; float d=length(w-pt[i].xy)-pt[i].z; float h=max(k-abs(s-d),0.)/k; s=min(s,d)-h*h*k*.25; }
  return -s; }
/* הגדלה: לכל נקודה מרכז עדשה חלק (ממוצע הטיפות הקרובות), כך שהתמונה גדלה בלי להשתקף פעמיים. z = עובי מקומי */
vec3 core(vec2 p){ vec3 s=vec3(0); float w=0.;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; vec2 v=p-pt[i].xy; float a=exp(-min(dot(v,v)/(pt[i].z*pt[i].z*.9+R*R*.05),40.)); s+=pt[i]*a; w+=a; }
  return s/max(w,1e-20); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), n=vec2(0); vec3 c=bg;
  float d=(p.x<bb.x||p.y<bb.y||p.x>bb.z||p.y>bb.w)?-1e4:blob(p), a=smoothstep(-.7,.7,d);
  if(d>-R*.5){ vec2 e=vec2(1.5,0), g=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/3.; n=g/max(length(g),.6);
    c*=1.-.24*exp(-max(-d,0.)/(R*.12))*(.6-.4*n.y)*smoothstep(-R*.5,-R*.25,d); }
  if(a>0.){
    vec3 m=core(p); float rr=min(m.z,R*.86);
    vec2 ed=n*rr*.5*pow(clamp(1.-d/(rr*.34+1.),0.,1.),2.), f=p-(m.xy-p)*wide*(1.-open)+ed;
    /* מאחורי הכיתובים התמונה מתרככת ומתבהרת מעט, כדי שיישארו קריאים */
    float h=clamp(ink(p,6.)*1.1+ink(p,5.)*1.1+ink(p,4.)*.7,0.,1.), t=max(near(p,small),near(p,kick)*.92); h*=1.-open; t*=1.-open; float l=max(h*2.2,t*3.6)-.5;
    vec3 x=vec3(pic(f+ed*.1,l).r,pic(f,l).g,pic(f-ed*.1,l).b);
    x=mix(x,vec3(1),max(.5*h,.66*t));
    float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,R*.03+1.,d), band=1.-smoothstep(0.,R*.22,d);
    x+=rim*(.12+.6*max(L,0.)+.28*max(-L,0.))+band*band*(.16*max(L,0.)-.10*max(-L,0.));
    c=mix(c,clamp(x,0.,1.),a); }
  o=vec4(mix(bg,c,fade),1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','text','res','org','sz','bb','small','kick','bg','time','R','wide','pt','big','open','fade'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.text,1);
var T=[gl.createTexture(),gl.createTexture()];
function tex(unit,i){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,T[unit]);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,unit===1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  var wr=unit?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr); }
function load(src){ return new Promise(function(ok,no){ var i=new Image(); i.onload=function(){ok(i)}; i.onerror=no; i.src=src }) }
var dpr,W,H,R,rect,photo,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,shown=false,off=calm,moved=-1e9,ph=0,intro=hero.classList.contains('is-intro'),t0=0,HOLD=650,SHRINK=1500;
for(var i=0;i<N;i++) pts.push({x:0,y:0});
/* מצייר את הכיתובים בדיוק במקום שבו הם עומדים בעמוד */
function draw(){
  var c=document.createElement('canvas'), x=c.getContext('2d'); c.width=cv.width; c.height=cv.height; x.scale(dpr,dpr); x.direction='rtl'; x.textAlign='left';
  [].forEach.call(hero.querySelectorAll('.th__in svg'),function(s){ var b=s.getBoundingClientRect(), v=s.viewBox.baseVal; if(!b.width) return;
    x.save(); x.fillStyle=getComputedStyle(s).color; x.translate(b.left-rect.left,b.top-rect.top); x.scale(b.width/v.width,b.height/v.height); x.translate(-v.x,-v.y);
    [].forEach.call(s.querySelectorAll('path'),function(p){x.fill(new Path2D(p.getAttribute('d')))}); x.restore(); });
  var t=document.createTreeWalker(hero.querySelector('.th__in'),NodeFilter.SHOW_TEXT), n, g=document.createRange();
  while(n=t.nextNode()){ if(n.parentNode.closest('svg')) continue; var f=getComputedStyle(n.parentNode), re=/\S+/g, m; x.fillStyle=f.color; x.font=f.fontWeight+' '+f.fontSize+' '+f.fontFamily;
    while(m=re.exec(n.data)){ g.setStart(n,m.index); g.setEnd(n,m.index+m[0].length); var b=g.getBoundingClientRect(); if(!b.width) continue;
      var k=x.measureText(m[0]); x.fillText(m[0],b.left-rect.left,b.top-rect.top+(b.height-k.fontBoundingBoxAscent-k.fontBoundingBoxDescent)/2+k.fontBoundingBoxAscent); } }
  tex(1,c); }
function size(){
  rect=hero.getBoundingClientRect(); if(rect.width<2||rect.height<2) return; dpr=Math.min(devicePixelRatio||1,2); W=rect.width; H=rect.height;
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height); R=Math.max(104,Math.min(W*.17,H*.34,330));
  var k=Math.max(W/photo.width,H/photo.height)*dpr, pw=photo.width*k, p2=photo.height*k;
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform3fv(U.bg,getComputedStyle(hero).backgroundColor.match(/\d+/g).slice(0,3).map(function(v){return v/255})); gl.uniform1f(U.R,R*dpr); gl.uniform1f(U.wide,W<800?.8:.2); gl.uniform2f(U.sz,pw,p2); gl.uniform2f(U.org,(cv.width-pw)/2,(cv.height-p2)/2);
  [['small','.th__p'],['kick','.th__kicker']].forEach(function(a){ var b=hero.querySelector(a[1]).getBoundingClientRect(); gl.uniform4f(U[a[0]],(b.left+b.width/2-rect.left)*dpr,(b.top+b.height/2-rect.top)*dpr,b.width/2*dpr,b.height/2*dpr); });
  draw(); kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  /* רגע הפתיחה: כניסה רכה, עצירה קצרה, והתכווצות לבועה. הכיתובים נכנסים באמצע ההתכווצות */
  var op=0, big=0, fade=1;
  if(intro&&t0){ var e=t-t0, q=Math.min(1,Math.max(0,(e-HOLD)/SHRINK)); fade=Math.min(1,Math.max(0,e/350)); op=1-(q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2);
    big=R*.5+(Math.hypot(W,H)*.72-R*.5)*op; if(q>.52) words(); if(q>=1){ intro=false; big=0; } }
  var auto=!off&&!intro&&t-moved>3200; if(intro) want=1;
  if(auto){ ph+=dt*16.7; var ax=W*(.5+.27*Math.sin(ph/3400+.5)), ay=H*(.51+(W<800?.27:.1)*Math.sin(ph/2300)); if(!want&&grow<.03){pos.x=ax;pos.y=ay;place()} want=1; pos.x+=(ax-pos.x)*(1-Math.pow(.95,dt)); pos.y+=(ay-pos.y)*(1-Math.pow(.95,dt)); }
  else if(!intro&&t-moved>3200) want=0;
  if(op) grow=1;
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3), x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*(1-i/N))],i*3); x0=Math.min(x0,p.x); y0=Math.min(y0,p.y); x1=Math.max(x1,p.x); y1=Math.max(y1,p.y); });
  gl.uniform3f(U.big,pts[0].x*dpr,pts[0].y*dpr,big*dpr); gl.uniform1f(U.open,op); gl.uniform1f(U.fade,fade);
  if(big) x0=y0=-1e4,x1=y1=1e4;
  var g=R*1.75; gl.uniform4f(U.bb,(x0-g)*dpr,(y0-g)*dpr,(x1+g)*dpr,(y1+g)*dpr);
  gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000); gl.drawArrays(gl.TRIANGLES,0,3);
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&(want||!off||grow>.004)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(intro&&!t0) return; if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); }
function words(){ hero.classList.remove('is-intro'); }
function move(e){ if(intro) return; rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; moved=performance.now(); if(grow<.03) place(); want=1; kick(); }
if(btn&&!calm){ btn.hidden=false; btn.addEventListener('click',function(){ off=!off; btn.classList.toggle('is-off',off); btn.setAttribute('aria-label',off?'הפעלת תנועת הבועה':'עצירת תנועת הבועה'); moved=-1e9; kick(); }); }
/* הבועה מתחילה מיד, עם זכוכית ירקרקה; התמונה נכנסת לתוכה כשהיא נטענת (סינון אינטרנט יכול לעכב אותה) */
Promise.all([document.fonts.load('400 100px Axioma','בית'),document.fonts.load('400 20px "Plinko FS"','בית')]).then(function(){
  photo=document.createElement('canvas'); photo.width=photo.height=64; var x=photo.getContext('2d'), g=x.createLinearGradient(0,0,64,64); g.addColorStop(0,'#a9bdb7'); g.addColorStop(1,'#5f7a73'); x.fillStyle=g; x.fillRect(0,0,64,64);
  tex(0,photo); size();
  /* התמונה מתעכבת מעל שנייה וחצי? מוותרים על הפתיחה ומראים מיד את הכיתובים והבועה */
  var late=intro&&setTimeout(function(){ intro=false; words(); kick(); },1500);
  load(innerWidth<800?hero.dataset.photoM:hero.dataset.photo).then(function(i){ clearTimeout(late); photo=i; tex(0,i); if(intro){ pos.x=W/2; pos.y=H/2; place(); ph=-1700; t0=performance.now()+60; } size(); }).catch(function(){ intro=false; words(); });
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){ moved=performance.now()-2600; });
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
}).catch(words);
})();
