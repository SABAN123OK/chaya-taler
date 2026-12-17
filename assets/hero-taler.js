/* מסך פתיחה "TALER" (עמוד ניסיון): אותיות זכוכית לפי אפקט Glass בפיגמה, וזכוכית נמרחת שעוקבת אחרי העכבר.
   השבירה נמדדה מהרינדור של פיגמה: היסט 57 בקצה שדועך בריבוע על עומק 38, פיזור צבע 1.12/1.02/0.92, טשטוש 2.5, לבן 30%. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var green=hero.dataset.bg==='green';   // מצב חלק: רקע ירוק, התמונה רק בתוך הזכוכית
var cv=hero.querySelector('canvas'), word=hero.querySelector('.th__word');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl||!window.TALER_FIELD) return;   // בלי WebGL נשארת הגרסה הסטטית מתחת
var PULL=green?.27:.42, PUFF=green?-.06:-.1, GLUE=green?'.62':'.9';   // כמה האותיות נמשכות עם התנועה, כמה הן נשאבות אל הבועה, וכמה חזק הג׳לי מתחבר (ביחס לרדיוס הבועה)
var N=12, touch=!matchMedia('(hover:hover) and (pointer:fine)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
const float PAD=160.,STEP=6.;
/* הרקע: התמונה מאחורי שכבה כהה. האותיות: התמונה בגוון המקורי, עם הרמה קלה של האזורים הכהים כדי שהמילה תבלוט תמיד */
uniform sampler2D photo,next,map,warp,field; uniform vec2 res,wpos,szA,szB,ofA,ofB; uniform float u,time,R,tr,solid; uniform vec4 tx[5]; uniform vec3 pt[${N}];
const float SHADE=.45, LIFT=.16, BUBBLE=.85, FAR=.5, TOE=.21;   // בהירות הבועה ליד המילה, ורחוק ממנה (מאחורי הטקסטים הלבנים)
vec3 lit(vec3 c){ c=max(c,0.); if(solid>.5) return c+TOE*exp(-c*4.5);   // הצבעים המקוריים; רק השחורים מורמים, כדי שהאות לא תיבלע ברקע הכהה
  return mix(pow(c,vec3(.78)),vec3(1),LIFT); }
out vec4 o;
/* p = פיקסלים של המסך, ראשית למעלה משמאל */
/* החלפת תמונה: רכס ג׳לי אנכי שחולף מימין לשמאל, מעוות את מה שמתחתיו ומשאיר אחריו את התמונה הבאה */
vec3 pic(vec2 p,float b){
  if(tr<=0.) return texture(photo,(p-ofA)/szA+.5,b).rgb;
  float w=res.y*.17, x=(p.x+res.y*(.05*sin(p.y/res.y*5.+time*1.3)+.025*sin(p.y/res.y*11.-time))-mix(res.x+w*2.4,-w*2.4,tr))/w, e=exp(-x*x);
  vec2 q=p-vec2(x*e*w*.95,0);
  vec3 c=mix(texture(photo,(q-ofA)/szA+.5,b).rgb,texture(next,(q-ofB)/szB+.5,b).rgb,smoothstep(-.32,.32,x));
  return c+e*(.10*exp(-pow((x+.75)*3.2,2.))-.07*exp(-pow((x-.8)*3.,2.))); }
/* הרקע הכהה: דגימה מהרמה המלאה, הדגשת פרטים (הפרש מגרסה מטושטשת) ועקומת ניגודיות, כדי שההכהיה לא תיראה כמו טשטוש */
/* solid=1: רקע חלק בירוק הכהה של המותג (#2f3a37, מהפלטה של האתר), והתמונה נראית רק בתוך האותיות והבועה */
vec3 back(vec2 p){ if(solid>.5){ vec2 q=p/res-vec2(.5,.48); return vec3(.184,.227,.216)*(1.05-.5*dot(q,q)); }
  vec3 c=pic(p,-.8); c+=(c-pic(p,1.6))*.34+(c-pic(p,4.))*.22; return pow(clamp(c,0.,1.),vec3(1.4))*SHADE; }
/* חד במרכז, ורך רק היכן שהזכוכית מעקמת חזק, כדי שפרטים עדינים (עלים) לא יהפכו לרעש */
float bendy(vec2 d){ return smoothstep(6.,38.,length(d)/u); }
vec3 soft(vec2 p,float k){ float r=u*(.6+3.9*k), b=2.6*k-.6; return (pic(p,b)*2.+pic(p+vec2(r,0),b)+pic(p-vec2(r,0),b)+pic(p+vec2(0,r),b)+pic(p-vec2(0,r),b))/6.; }
vec3 lett(vec2 p){ vec2 q=(p-wpos)/u+12.; vec2 uv=q/vec2(2116.,503.);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return vec3(0,0,-16);
  vec3 t=texture(map,uv).rgb*255.; return vec3((t.xy-128.)/127.*60.,(t.z-128.)/127.*16.); }
/* ההיסט של האותיות מרשת הקפיצים, בדגימה ביקובית כדי שהקווים יישארו חלקים */
vec2 bend(vec2 p){ vec2 g=vec2(textureSize(warp,0)), q=p/res*g-.5, f=fract(q); q-=f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1, b=w2+w3;
  vec2 u0=(q-.5+w1/a)/g, u1=(q+1.5+w3/b)/g;
  return mix(mix(texture(warp,u1).xy,texture(warp,vec2(u0.x,u1.y)).xy,a.x),mix(texture(warp,vec2(u1.x,u0.y)).xy,texture(warp,u0).xy,a.x),a.y); }
/* האותיות לבדן, רחוק מהבועה: בדיוק לפי פיגמה. תמונה מאחורי שכבה כהה, ובתוך האותיות תמונה מלאה מאחורי זכוכית */
vec3 scene(vec2 p,vec2 w,vec3 l){
  vec3 bg=back(p); float a=smoothstep(-.5,.5,l.z*u); p-=w;
  if(a>0.){ vec2 d=l.xy*u; float r=bendy(d);
    vec3 c=vec3(soft(p+d*1.12,r).r,soft(p+d*1.02,r).g,soft(p+d*.92,r).b);
    c=lit(c);
    vec2 n=-normalize(l.xy+1e-4); float rim=(1.-smoothstep(0.,2.2,l.z))*step(.5,length(l.xy));
    c+=rim*(.28*abs(dot(n,vec2(-.707,-.707)))+.16*solid);
    bg=mix(bg,c,a); }
  return bg; }
/* מרחק מקו האותיות (חיובי = בפנים), גם רחוק מהן: זה מה שמאפשר לאותיות ולבועה להימשך זו לזו */
float word(vec2 p){ vec2 g=vec2(textureSize(field,0)), q=((p-wpos)/u+PAD)/STEP, c=clamp(q,vec2(0),g-1.);
  return (texture(field,(c+.5)/g).r-length(q-c)*STEP)*u; }
/* שדה הזכוכית: טיפות שמתחברות זו לזו; חיובי = בפנים */
float blob(vec2 p){
  vec2 w=p+R*.09*vec2(sin(p.y/R*2.3+time*.8)+.6*sin(p.y/R*4.1-time*.55),cos(p.x/R*2.1-time*.7)+.6*cos(p.x/R*3.7+time*.5));
  float k=R*.5,s=1e5;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; float d=length(w-pt[i].xy)-pt[i].z; float h=max(k-abs(s-d),0.)/k; s=min(s,d)-h*h*k*.25; }
  return -s; }
/* הגדלה: לכל נקודה מרכז עדשה חלק (ממוצע הטיפות הקרובות), כך שהתמונה גדלה בלי להשתקף פעמיים. z = עובי מקומי */
vec3 core(vec2 p){ vec3 s=vec3(0); float w=0.;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; vec2 v=p-pt[i].xy; float a=exp(-min(dot(v,v)/(pt[i].z*pt[i].z*.9+R*R*.05),40.)); s+=pt[i]*a; w+=a; }
  return s/max(w,1e-20); }
/* בהירות הבועה: במצב החלק התמונה נחשפת במלואה, ומתכהה ברכות רק מאחורי הכיתובים */
float glow(vec2 p,float dl){ if(solid<.5) return mix(FAR,BUBBLE,smoothstep(-R*.8,0.,dl));
  float m=1.; for(int i=0;i<5;i++){ if(tx[i].z<1.) continue; vec2 q=abs(p-tx[i].xy)-tx[i].zw; m=min(m,smoothstep(12.*u+5.,48.*u+20.,length(max(q,0.)))); }
  return mix(.42,1.,m); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), w=bend(p), q=p-w;
  float K=R*${GLUE}, db=blob(p), dw=word(q); vec3 l=lett(q), c;
  float dl=mix(l.z*u,dw,smoothstep(8.,14.,abs(l.z)));
  /* t: כמה הנקודה שייכת לבועה (1) או לאות (0). d: הגוף המאוחד, חיבור רך בלי קו גבול ביניהם */
  float t=clamp(.5+.5*(db-dl)/K,0.,1.);
  if(t<=0.) c=scene(p,w,l);
  else {
    float d=mix(dl,db,t)+K*t*(1.-t);
    vec3 base=back(p);
    if(d<-30.*u-2.) c=base;
    else {
      vec2 e=vec2(1.5,0), E=vec2(5.*u,0);
      vec2 gb=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/3., gw=vec2(word(q+E.xy)-word(q-E.xy),word(q+E.yx)-word(q-E.yx))/(10.*u);
      vec2 g=mix(gw,gb,t), n=g/max(length(g),.6);
      float a=smoothstep(-.7,.7,d);
      base*=1.-.13*t*exp(-max(-d,0.)/(9.*u+2.))*(.6-.4*n.y);
      c=base;
      if(a>0.){
        vec3 m=core(p); float rr=min(m.z,R*.86), A=mix(57.*u,rr*.5,t), D=mix(38.*u,rr*.42,t);
        vec2 ed=n*A*pow(clamp(1.-d/D,0.,1.),2.); ed=mix(l.xy*u*step(-2.,l.z),ed,smoothstep(0.,.18,t));
        vec2 f=p-w*(1.-t)+(m.xy-p)*.3*t*t*(3.-2.*t)+ed; float r=bendy(ed)*(1.-t);
        c=vec3(soft(f+ed*mix(.12,.2,t),r).r,soft(f+ed*.02*(1.-t),r).g,soft(f-ed*mix(.08,.2,t),r).b);
        c=mix(lit(c),c*glow(p,dl),smoothstep(0.,1.,t));
        float L=dot(n,vec2(.707,.707));                     /* אור מ-45- כמו בפיגמה */
        float rim=1.-smoothstep(0.,mix(2.2*u,3.5*u+1.5,t),d), band=1.-smoothstep(0.,R*.22,d);
        c+=rim*mix(.28*abs(L)+.16*solid,.12+.6*max(L,0.)+.28*max(-L,0.),t)+t*band*band*(.16*max(L,0.)-.10*max(-L,0.));
        c=mix(base,c,a); } } }
  o=vec4(c,1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','next','map','warp','field','res','wpos','szA','szB','ofA','ofB','tr','u','time','R','solid','tx','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.map,1); gl.uniform1i(U.warp,2); gl.uniform1i(U.field,3); gl.uniform1i(U.next,4);
function tex(unit,src,mip){return new Promise(function(ok,no){var i=new Image();i.onload=function(){
  var tx=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);
  if(mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  var wr=mip&&green?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);
  ok({w:i.width,h:i.height,t:tx})};i.onerror=no;i.src=src})}
var dpr,W,H,u,R,rect,pics=[],cur=0,tr=0,turn=0,hold=0,moved=-1e9,paused=false,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,auto=touch&&!calm,placed=false,shown=false,wy=0,wm=0,focus=(hero.dataset.focus||'').split(' ').map(Number);
for(var i=0;i<N;i++) pts.push({x:0,y:0});
/* רשת קפיצים: האותיות נמשכות אחרי הבועה, נשאבות אליה, וחוזרות למקום ברכות עם רטט קטן */
var GX=56,GY=32,G=GX*GY,dx=new Float32Array(G),dy=new Float32Array(G),vx=new Float32Array(G),vy=new Float32Array(G),wb=new Float32Array(G*4),energy=0,mx=0,my=0,ox=0,oy=0;
var warpTex=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,warpTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,GX,GY,0,gl.RGBA,gl.FLOAT,wb);
[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(a){gl.texParameteri(gl.TEXTURE_2D,a[0],a[1])});
(function(){ var F=window.TALER_FIELD, b=atob(F.d), u8=new Uint8Array(b.length), f=new Float32Array(F.w*F.h);
  for(var i=0;i<b.length;i++) u8[i]=b.charCodeAt(i);
  var d=new Int16Array(u8.buffer); for(var y=0,k=0;y<F.h;y++) for(var x=0,v=0;x<F.w;x++,k++){ v+=d[k]; f[k]=v/32; }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,F.w,F.h,0,gl.RED,gl.FLOAT,f);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(a){gl.texParameteri(gl.TEXTURE_2D,a[0],a[1])});
})();
function spring(dt){
  if(calm) return;
  var c=pts[1], k=Math.min(1,.35*dt); mx+=((c.x-ox)/dt-mx)*k; my+=((c.y-oy)/dt-my)*k; ox=c.x; oy=c.y;
  var sp=Math.hypot(mx,my)||1, lim=R*PULL, pull=lim*(1-Math.exp(-sp*2.2/lim))/sp*grow, puff=R*PUFF*grow, s2=R*R*3.4, damp=Math.pow(.87,dt), i=0; energy=0;
  for(var y=0;y<GY;y++) for(var x=0;x<GX;x++,i++){
    var X=(x+.5)/GX*W-c.x, Y=(y+.5)/GY*H-c.y, g=Math.exp(-(X*X+Y*Y)/s2), b=puff*g/R;
    var l=x?i-1:i, q=x<GX-1?i+1:i, t=y?i-GX:i, o=y<GY-1?i+GX:i;
    vx[i]=(vx[i]+((mx*pull*g+X*b-dx[i])*.05+((dx[l]+dx[q]+dx[t]+dx[o])/4-dx[i])*.12)*dt)*damp;
    vy[i]=(vy[i]+((my*pull*g+Y*b-dy[i])*.05+((dy[l]+dy[q]+dy[t]+dy[o])/4-dy[i])*.12)*dt)*damp; }
  for(i=0;i<G;i++){ dx[i]+=vx[i]*dt; dy[i]+=vy[i]*dt; wb[i*4]=dx[i]*dpr; wb[i*4+1]=dy[i]*dpr; energy=Math.max(energy,Math.abs(dx[i]),Math.abs(dy[i]),Math.abs(vx[i]),Math.abs(vy[i])); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,warpTex); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GX,GY,gl.RGBA,gl.FLOAT,wb);
}
/* התמונה הנוכחית והבאה, כל אחת ממלאת את המסך לפי המידות שלה */
function bind(){ [[cur,0,U.szA,U.ofA],[(cur+1)%pics.length,4,U.szB,U.ofB]].forEach(function(a){ var p=pics[a[0]], k=(green?W/p.w:Math.max(W/p.w,H/p.h))*dpr;
  /* במצב החלק כל רוחב התמונה נפרש על המסך, והגובה המעניין שלה (data-focus) יושב על המילה */
  gl.uniform2f(a[3],W*dpr/2,green?wm*dpr+(.5-(focus[a[0]]||.5))*p.h*k:H*dpr/2);
  gl.activeTexture(gl.TEXTURE0+a[1]); gl.bindTexture(gl.TEXTURE_2D,p.t); gl.uniform2f(a[2],p.w*k,p.h*k); }); }
var HOLD=6500, PASS=2100;   // כמה זמן תמונה עומדת, וכמה זמן נמשך המעבר (מילישניות)
/* השעון: ממתין כל עוד העכבר זז, ובכל מקרה מחליף אחרי זמן כפול */
setInterval(function(){ if(paused||calm||turn||pics.length<2||!shown||!seen||document.hidden) return;
  hold+=200; if(hold>=HOLD&&(performance.now()-moved>900||hold>HOLD*2)){ turn=1; tr=0; bind(); kick(); } },200);
function size(){
  rect=hero.getBoundingClientRect(); dpr=Math.min(devicePixelRatio||1,touch?2:1.5); W=rect.width; H=rect.height;
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height);
  var w=word.getBoundingClientRect(); u=w.width/2091.34; wy=w.top-rect.top+w.height*.62; wm=w.top-rect.top+w.height/2; R=green?Math.max(46,Math.min(W*.098,190)):Math.max(42,Math.min(W*.058,110));
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform2f(U.wpos,(w.left-rect.left)*dpr,(w.top-rect.top)*dpr); gl.uniform1f(U.u,u*dpr);
  var bx=new Float32Array(20), k=0; [].forEach.call(hero.querySelectorAll('.th__kicker,.th__title,.th__lead,.th__p,.th__home,.th__seal'),function(n){ var b=n.getBoundingClientRect(); if(b.width&&k<5) bx.set([(b.left+b.width/2-rect.left)*dpr,(b.top+b.height/2-rect.top)*dpr,b.width/2*dpr,b.height/2*dpr],4*k++) });
  gl.uniform4fv(U.tx,bx); gl.uniform1f(U.solid,green?1:0);
  bind(); gl.uniform1f(U.R,R*dpr); gl.drawArrays(gl.TRIANGLES,0,3); kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  if(auto){ want=1; pos.x=W*(.5+.36*Math.sin(t/2600)); pos.y=wy+R*.5*Math.sin(t/1700+1); if(!placed) place(); }
  if(turn){ turn+=dt*16.7; var q=Math.min(1,turn/PASS); tr=q*q*(3-2*q); if(q>=1){ turn=tr=hold=0; cur=(cur+1)%pics.length; bind(); } }
  gl.uniform1f(U.tr,tr);
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3);
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    var s=1-i/N; buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*s)],i*3); });   // הזנב הולך ונעשה דק, כמו זכוכית שנמרחה
  spring(dt); gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000); gl.drawArrays(gl.TRIANGLES,0,3);
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&(want||turn||grow>.004||energy>.05)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); ox=pos.x; oy=pos.y; mx=my=0; placed=true; }
function move(e){ rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; auto=false; moved=performance.now(); if(grow<.03) place(); want=1; kick(); }
var list=(innerWidth<800?hero.dataset.photosM:hero.dataset.photos).split(' '), btn=hero.querySelector('.th__pause');
if(btn) btn.addEventListener('click',function(){ paused=!paused; hold=0; btn.setAttribute('aria-label',paused?'הפעלת התמונות המתחלפות':'עצירת התמונות המתחלפות'); btn.classList.toggle('is-off',paused); btn.parentNode.classList.toggle('is-off',paused); });
Promise.all([tex(5,list[0],true),tex(1,'images/hero/taler/letters.png')]).then(function(a){
  pics.push(a[0]); size();
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){want=0;if(touch&&!calm)setTimeout(function(){if(!want){auto=true;kick()}},1200)});
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
  return list.slice(1).reduce(function(p,s){ return p.then(function(){return tex(5,s,true)}).then(function(x){pics.push(x)}) },Promise.resolve()).then(function(){ if(!turn) bind(); if(btn&&!calm) btn.hidden=false; });
}).catch(function(){});
})();
