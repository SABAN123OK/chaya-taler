/* מסך פתיחה "כותרת ענקית" (עמוד ניסיון): רקע חלק, ובועת זכוכית שזזה כל הזמן.
   היא עוברת מתחת לכיתובים וחושפת תמונת בית. העכבר לוקח אותה אליו, וכשהוא נח או יוצא היא ממשיכה לבד.
   בכניסה לאתר התמונה ממלאת את כל המסך ומתכווצת לבועה (חוזר ברענון, לא בחזרה מעמוד אחר באתר).
   בגלילה למטה המסך ננעץ: הבועה גדלה, נפרדות ממנה עוד בועות עם בתים נוספים, וכולן גדלות לאריחים שנצמדים וממלאים את המסך.
   הכיתובים הם טקסט רגיל שעומד מעליה; הטקסטורה שלהם משמשת רק להבהרת התמונה מאחוריהם, לקריאות. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var cv=hero.querySelector('canvas'), btn=hero.querySelector('.th__pause');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl){ hero.parentNode.classList.remove('is-live'); return; }
var N=12, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo,text,h1,h2,h3,h4; uniform vec2 res; uniform vec4 bb,small,kick;   /* small, kick: התיבות של הטקסט הקטן ושל "להתפנק" */
uniform vec3 bg; uniform float time,R,wide;   /* wide: כמה רחב רואים דרך הבועה */
 uniform vec3 pt[${N}],big; uniform float open,fade;
/* האריחים: box = מרכז וחצי גודל, rad = רדיוס פינה, map = מיקום וגודל התמונה, lod = חדות. flat_ = כמה הזכוכית כבר השתטחה */
uniform vec4 box[5],map[5]; uniform float rad[5],lod[5],neck,seam,flat_,go,words;   /* big: עיגול הפתיחה. open: 1 = תמונה מלאה, 0 = בועה. fade: כניסת התמונה */
out vec4 o;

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
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float tile(vec2 p,int i){ if(box[i].z<1.) return -1e5; vec2 q=abs(p-box[i].xy)-box[i].zw+rad[i]; return rad[i]-length(max(q,0.))-min(max(q.x,q.y),0.); }
vec2 wave(vec2 p){ return p+R*.07*(1.-flat_)*vec2(sin(p.y/R*2.3+time*.8),cos(p.x/R*2.1-time*.7)); }
float each_[5];
float field(vec2 p){ float m=blob(p); if(go<=0.){ each_[0]=m; return m; }
  vec2 w=wave(p); m=smax(m,tile(w,0),neck); each_[0]=m;
  for(int i=1;i<5;i++){ float d=tile(w,i); each_[i]=d; m=smax(m,d,neck); } return m; }
vec3 img(vec2 q,float l,float W[5]){
  vec3 c=texture(photo,(q-map[0].xy)/map[0].zw,l).rgb*W[0]; if(go<=0.) return c;
  if(W[1]>.004) c+=textureLod(h1,(q-map[1].xy)/map[1].zw,lod[1]).rgb*W[1];
  if(W[2]>.004) c+=textureLod(h2,(q-map[2].xy)/map[2].zw,lod[2]).rgb*W[2];
  if(W[3]>.004) c+=textureLod(h3,(q-map[3].xy)/map[3].zw,lod[3]).rgb*W[3];
  if(W[4]>.004) c+=textureLod(h4,(q-map[4].xy)/map[4].zw,lod[4]).rgb*W[4];
  return c; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), n=vec2(0); vec3 c=bg;
  float d=(p.x<bb.x||p.y<bb.y||p.x>bb.z||p.y>bb.w)?-1e4:field(p), a=smoothstep(-.7,.7,d), own[5]=each_, W[5]; W[0]=1.;
  if(go>0.){ float t=0.,m=-1e6; for(int i=0;i<5;i++) m=max(m,own[i]); for(int i=0;i<5;i++){ W[i]=exp(max((own[i]-m)/seam,-30.)); t+=W[i]; } for(int i=0;i<5;i++) W[i]/=t; }
  if(d>-R*.7&&flat_<1.&&(go<=0.||d<R*.6)){ vec2 e=vec2(1.5,0), g=vec2(field(p+e.xy)-field(p-e.xy),field(p+e.yx)-field(p-e.yx))/3.; n=g/max(length(g),.6);
    /* צל רך ועדין, נופל מעט כלפי מטה */
    c*=1.-.1*(1.-flat_)*exp(-max(-d,0.)/(R*.17))*(.55-.45*n.y)*smoothstep(-R*.7,-R*.2,d); }
  if(a>0.){
    vec3 m=core(p); if(m.z<1.) m=vec3(p,0.); float rr=mix(min(m.z,R*.86),R*.5,min(1.,go*4.)), lens=1.-flat_;
    vec2 ed=lens*n*rr*.5*pow(clamp(1.-d/(rr*.34+1.),0.,1.),2.), f=p-(m.xy-p)*wide*(1.-open)*max(0.,1.-go*5.)+ed;
    /* מאחורי הכיתובים התמונה מתרככת ומתבהרת מעט, כדי שיישארו קריאים */
    float on=(1.-open)*words, h=on*clamp(ink(p,6.)*1.1+ink(p,5.)*1.1+ink(p,4.)*.7,0.,1.), t=on*max(near(p,small),near(p,kick)*.92), l=max(h*2.2,t*3.6)-.5;
    vec3 x=img(f,l,W); if(lens>0.&&dot(ed,ed)>1.) x=vec3(img(f+ed*.012,l,W).r,x.g,img(f-ed*.012,l,W).b);
    x=mix(x,vec3(1),max(.5*h,.66*t));
    float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,R*.022+1.,d), band=1.-smoothstep(0.,R*.22,d);
    x+=lens*(rim*(.1+.5*max(L,0.)+.2*max(-L,0.))+band*band*(.13*max(L,0.)-.07*max(-L,0.)));
    c=mix(c,clamp(x,0.,1.),a); }
  o=vec4(mix(bg,c,fade),1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','text','res','bb','small','kick','bg','time','R','wide','pt','big','open','fade','h1','h2','h3','h4','box','map','rad','lod','neck','seam','flat_','go','words'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.text,1); [1,2,3,4].forEach(function(i){ gl.uniform1i(U['h'+i],i+1); });
var T=[0,1,2,3,4,5].map(function(){return gl.createTexture()});
function tex(unit,i){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,T[unit]);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,unit===1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  var wr=unit===1?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr); }
/* רשימת "כתובת@מיקוד" לפי סדר עדיפות. סינון אינטרנט עלול להחזיר במקום תמונה קובץ ריק של 1×2 פיקסלים: מזהים אותו ועוברים לתמונה הבאה */
function load(list){ list=list.split(' '); return new Promise(function(ok,no){ (function next(){ if(!list.length) return no(); var a=list.shift().split('@'), i=new Image();
  i.onload=function(){ if(i.naturalWidth<50) return next(); i.focus_=+a[1]; ok(i); }; i.onerror=next; i.src=a[0]; })(); }) }
var dpr,W,H,R,rect,photo,full,tiles,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,shown=false,off=calm,moved=-1e9,ph=0,intro=hero.classList.contains('is-intro'),t0=0,HOLD=650,SHRINK=1500,pin=hero.closest('.th-pin'),textEl=hero.querySelector('.th__in'),homes=[],goT=0,go=0,still=false;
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
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform3fv(U.bg,getComputedStyle(hero).backgroundColor.match(/\d+/g).slice(0,3).map(function(v){return v/255})); gl.uniform1f(U.R,R*dpr); gl.uniform1f(U.wide,W<800?.8:.2); full=[(cv.width-pw)/2,(cv.height-p2)/2,pw,p2]; layout(); still=false;
  [['small','.th__p'],['kick','.th__kicker']].forEach(function(a){ var b=hero.querySelector(a[1]).getBoundingClientRect(); gl.uniform4f(U[a[0]],(b.left+b.width/2-rect.left)*dpr,(b.top+b.height/2-rect.top)*dpr,b.width/2*dpr,b.height/2*dpr); });
  draw(); kick(); }
/* הסידור הסופי: במחשב המטבח במרכז ושני בתים מכל צד; בטלפון המטבח באמצע, שניים מעליו ושניים מתחתיו. [x,y,רוחב,גובה] בחלקים מהמסך */
function layout(){
  var t=W>H?[[.28,0,.44,1],[0,0,.28,.54],[0,.54,.28,.46],[.72,0,.28,.46],[.72,.46,.28,.54]]
           :[[0,.3,1,.4],[0,0,.5,.3],[0,.7,.5,.3],[.5,0,.5,.3],[.5,.7,.5,.3]];
  tiles=t.map(function(a,i){ var im=i?homes[i-1]:photo, w=a[2]*cv.width+4, h=a[3]*cv.height+4, k=im?Math.max(w/im.width,h/im.height):1;
    return {x:(a[0]+a[2]/2)*cv.width,y:(a[1]+a[3]/2)*cv.height,w:w/2,h:h/2,fx:im&&im.focus_||.5,pw:im?im.width*k:w,ph:im?im.height*k:h,k:k}; }); }
function seg(v,a,b){ v=Math.min(1,Math.max(0,(v-a)/(b-a))); return v*v*(3-2*v); }
function mix(a,b,t){ return a+(b-a)*t; }
/* מצב כל הבועות לפי הגלילה: go=0 מסך הפתיחה, go=1 כל האריחים צמודים */
function spread(){
  var B=new Float32Array(20),M=new Float32Array(20),r=new Float32Array(5),l=new Float32Array(5),Rd=R*dpr,m=Math.min(cv.width,cv.height);
  var flat=seg(go,.62,.94), cx=pts[0].x*dpr, cy=pts[0].y*dpr, c0={x:mix(cx,tiles[0].x,seg(go,0,.3)),y:mix(cy,tiles[0].y,seg(go,0,.3))};
  tiles.forEach(function(t,i){
    var b=i?.14+.045*[0,1,3,0,2][i]:0, grow1=i?seg(go,b,b+.3):seg(go,0,.36), box=seg(go,i?.46+.02*i:.42,.93), rd=i?Math.min(t.w,t.h)*.74*grow1:mix(Rd*.35,m*.36,grow1);
    var out=i?seg(go,b,b+.36):1, pull=i?mix(.82,1,box):1, x=i?mix(c0.x,tiles[0].x+(t.x-tiles[0].x)*pull,out):c0.x, y=i?mix(c0.y,tiles[0].y+(t.y-tiles[0].y)*pull,out):c0.y;
    var w=mix(rd,t.w,box), h=mix(rd,t.h,box), on=go>0&&(i?grow1>.004:true);
    B.set([x,y,on?w:0,on?h:0],i*4); r[i]=mix(rd,0,box)*Math.min(1,Math.min(w,h)/Math.max(rd,1));
    var z=i?mix(.72,1,seg(go,b,.93)):1, pw=t.pw*z, ph=t.ph*z, ox=x-Math.min(Math.max(pw*t.fx,w),Math.max(pw-w,w)), oy=y-ph/2;
    if(i){ M.set([ox,oy,pw,ph],i*4); l[i]=Math.max(0,-Math.log2(t.k*z)-.35); }
    else { var q=seg(go,.1,.93); M.set([mix(full[0],ox,q),mix(full[1],oy,q),mix(full[2],pw,q),mix(full[3],ph,q)],0); } });
  gl.uniform4fv(U.box,B); gl.uniform4fv(U.map,M); gl.uniform1fv(U.rad,r); gl.uniform1fv(U.lod,l);
  gl.uniform1f(U.neck,Math.max(.01,Rd*.5*(1-seg(go,.45,.85)))); gl.uniform1f(U.seam,mix(Rd*.05,.5,seg(go,.35,.8))); gl.uniform1f(U.flat_,flat); gl.uniform1f(U.go,go);
  var tx=1-seg(go,.01,.15); gl.uniform1f(U.words,tx);
  if(go>0||textEl.style.opacity){ textEl.style.opacity=go>0?tx:''; textEl.style.translate=go>0?'0 '+(-40*(1-tx)).toFixed(1)+'px':''; textEl.style.visibility=tx?'':'hidden'; }
  if(btn) btn.classList.toggle('is-away',go>.05);
  document.documentElement.classList.toggle('is-homes',go>.12&&goT>.12&&pin.getBoundingClientRect().bottom>innerHeight*.98); }
function scrolled(){ if(!pin||!pin.classList.contains('is-live')) return; var b=pin.getBoundingClientRect(), room=b.height-hero.offsetHeight; goT=room>10?Math.min(1,Math.max(0,-b.top/room/.94)):0; if(goT!==go||go>0) kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  /* רגע הפתיחה: כניסה רכה, עצירה קצרה, והתכווצות לבועה. הכיתובים נכנסים באמצע ההתכווצות */
  var op=0, big=0, fade=1;
  if(intro&&t0){ var e=t-t0, q=Math.min(1,Math.max(0,(e-HOLD)/SHRINK)); fade=Math.min(1,Math.max(0,e/350)); op=1-(q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2);
    big=R*.5+(Math.hypot(W,H)*.72-R*.5)*op; if(q>.52) words(); if(q>=1){ intro=false; big=0; } }
  if(!intro){ go+=(goT-go)*(1-Math.pow(.8,dt)); if(Math.abs(goT-go)<.0004) go=goT; }
  if(go>0){ want=1; moved=Math.min(moved,t-3201); }
  var auto=!off&&!intro&&(t-moved>3200); if(intro) want=1;
  if(auto){ ph+=dt*16.7; var ax=W*(.5+.27*Math.sin(ph/3400+.5)), ay=H*(.51+(W<800?.27:.1)*Math.sin(ph/2300)); if(!want&&grow<.03){pos.x=ax;pos.y=ay;place()} want=1; pos.x+=(ax-pos.x)*(1-Math.pow(.95,dt)); pos.y+=(ay-pos.y)*(1-Math.pow(.95,dt)); }
  else if(!intro&&t-moved>3200) want=0;
  if(op) grow=1;
  if(go>0){ var tw=seg(go,0,.2); pos.x+=(tiles[0].x/dpr-pos.x)*tw*.3*Math.min(1,dt); pos.y+=(tiles[0].y/dpr-pos.y)*tw*.3*Math.min(1,dt); }
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3), x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(1-seg(go,.12,.42))*(.2+.66*(1-i/N))],i*3); x0=Math.min(x0,p.x); y0=Math.min(y0,p.y); x1=Math.max(x1,p.x); y1=Math.max(y1,p.y); });
  gl.uniform3f(U.big,pts[0].x*dpr,pts[0].y*dpr,big*dpr); gl.uniform1f(U.open,op); gl.uniform1f(U.fade,fade);
  if(big||go>0) x0=y0=-1e4,x1=y1=1e4;
  var g=R*1.75; gl.uniform4f(U.bb,(x0-g)*dpr,(y0-g)*dpr,(x1+g)*dpr,(y1+g)*dpr);
  gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000);
  /* כשהאריחים כבר צמודים התמונה קבועה, אין צורך לצייר שוב */
  if(!(go===1&&still)){ spread(); gl.drawArrays(gl.TRIANGLES,0,3); } still=go===1; 
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&go<1&&(want||!off||grow>.004||go!==goT)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(intro&&!t0) return; if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); }
function words(){ hero.classList.remove('is-intro'); }
function move(e){ if(intro||goT>0||go>0) return; rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; moved=performance.now(); if(grow<.03) place(); want=1; kick(); }
if(btn&&!calm){ btn.hidden=false; btn.addEventListener('click',function(){ off=!off; btn.classList.toggle('is-off',off); btn.setAttribute('aria-label',off?'הפעלת תנועת הבועה':'עצירת תנועת הבועה'); moved=-1e9; kick(); }); }
/* הבועה מתחילה מיד, עם זכוכית ירקרקה; התמונה נכנסת לתוכה כשהיא נטענת (סינון אינטרנט יכול לעכב אותה) */
Promise.all([document.fonts.load('400 100px Axioma','בית'),document.fonts.load('400 20px "Plinko FS"','בית')]).then(function(){
  photo=document.createElement('canvas'); photo.width=photo.height=64; var x=photo.getContext('2d'), g=x.createLinearGradient(0,0,64,64); g.addColorStop(0,'#a9bdb7'); g.addColorStop(1,'#5f7a73'); x.fillStyle=g; x.fillRect(0,0,64,64);
  tex(0,photo); [2,3,4,5].forEach(function(u){tex(u,photo)}); size(); pos.x=W/2; pos.y=H/2; place();
  addEventListener('scroll',scrolled,{passive:true}); scrolled();
  /* התמונה מתעכבת מעל שנייה וחצי? מוותרים על הפתיחה ומראים מיד את הכיתובים והבועה */
  var late=intro&&setTimeout(function(){ intro=false; words(); kick(); },1500);
  load(innerWidth<800?hero.dataset.photoM:hero.dataset.photo).then(function(i){ clearTimeout(late); photo=i; tex(0,i); if(intro){ pos.x=W/2; pos.y=H/2; place(); ph=-1700; t0=performance.now()+60; } size(); setTimeout(more,t0?HOLD+SHRINK+300:0); }).catch(function(){ intro=false; words(); });
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){ moved=performance.now()-2600; });
  function more(){ [1,2,3,4].forEach(function(i){ load(hero.dataset['home'+i]).then(function(im){ homes[i-1]=im; tex(i+1,im); layout(); still=false; kick(); }).catch(function(){}); }); }
  new ResizeObserver(function(){ size(); scrolled(); }).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
}).catch(words);
})();
