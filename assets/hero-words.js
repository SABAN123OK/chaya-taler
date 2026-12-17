/* מסך פתיחה "כותרת ענקית" (עמוד ניסיון): רקע ירוק חלק, ובועת זכוכית שזזה כל הזמן.
   מעל הכיתובים היא מעוותת אותם, ובתוכה נחשפת תמונת בית. העכבר לוקח אותה אליו, וכשהוא נח או יוצא היא ממשיכה לבד.
   הכיתובים מצוירים לטקסטורה לפי המיקום שלהם בעמוד. בלי WebGL נשארים הרקע והכיתובים הרגילים. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var cv=hero.querySelector('canvas'), btn=hero.querySelector('.th__pause');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl) return;
var N=12, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo,text,warp; uniform vec2 res,org,sz; uniform vec4 bb; uniform vec3 bg; uniform float time,R,wide;   /* wide: כמה רחב רואים דרך הבועה */
 uniform vec3 pt[${N}];
out vec4 o;
vec3 pic(vec2 p){ return texture(photo,(p-org)/sz,-.5).rgb; }
float ink(vec2 p,float l){ return textureLod(text,p/res,l).a; }
vec3 over(vec3 c,vec4 t){ return c*(1.-t.a)+t.rgb; }   /* הכיתובים בצבע שלהם, מעל הרקע */
vec3 back(vec2 p){ vec2 q=p/res-vec2(.5,.48); return bg*(1.01-.09*dot(q,q)); }
/* ההיסט של האותיות מרשת הקפיצים, בדגימה ביקובית כדי שהקווים יישארו חלקים */
vec2 bend(vec2 p){ vec2 g=vec2(textureSize(warp,0)), q=p/res*g-.5, f=fract(q); q-=f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1, b=w2+w3;
  vec2 u0=(q-.5+w1/a)/g, u1=(q+1.5+w3/b)/g;
  return mix(mix(texture(warp,u1).xy,texture(warp,vec2(u0.x,u1.y)).xy,a.x),mix(texture(warp,vec2(u1.x,u0.y)).xy,texture(warp,u0).xy,a.x),a.y); }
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
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), w=bend(p); vec3 c=back(p);
  float d=(p.x<bb.x||p.y<bb.y||p.x>bb.z||p.y>bb.w)?-1e4:blob(p), a=smoothstep(-.7,.7,d);
  vec2 n=vec2(0);
  if(d>-R*.5){ vec2 e=vec2(1.5,0), g=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/3.; n=g/max(length(g),.6);
    c*=1.-.24*exp(-max(-d,0.)/(R*.12))*(.6-.4*n.y)*smoothstep(-R*.5,-R*.25,d); }
  if(a<1.) c=over(c,textureLod(text,(p-w)/res,0.));
  if(a>0.){
    vec3 m=core(p); float rr=min(m.z,R*.86);
    vec2 ed=n*rr*.5*pow(clamp(1.-d/(rr*.42+1.),0.,1.),2.), f=p-(m.xy-p)*wide+ed;
    vec3 x=vec3(pic(f+ed*.1).r,pic(f).g,pic(f-ed*.1).b);
    /* ריכוך האזורים הבהירים, כדי שהטקסט הלבן ייקרא גם מעל חלון מואר */
    x=x*1.06/(1.+.38*dot(x,vec3(.3,.55,.15)));
    /* הכיתובים דרך הזכוכית: מוגדלים, נמרחים בשוליים, ועם פיזור צבע קל. התמונה מתכהה רק סביב האותיות עצמן */
    vec2 k=(p-m.xy)/R, sw=vec2(-k.y,k.x)*R*.16*exp(-dot(k,k)*1.6), q=p-w*.5+(m.xy-p)*.38+sw+ed*1.15+R*.03*vec2(sin(p.y/R*4.+time),cos(p.x/R*3.6-time*.9));
    float h=clamp(ink(q,5.)*1.5+ink(q,3.5)*1.3,0.,1.);
    x=mix(x,vec3(1),.12+.62*h);
    { vec4 tr=textureLod(text,(q+ed*.1+n*R*.006)/res,0.), tg=textureLod(text,q/res,0.), tb=textureLod(text,(q-ed*.1-n*R*.006)/res,0.); x=vec3(over(x,tr).r,over(x,tg).g,over(x,tb).b); }
    float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,R*.03+1.,d), band=1.-smoothstep(0.,R*.22,d);
    x+=rim*(.12+.6*max(L,0.)+.28*max(-L,0.))+band*band*(.16*max(L,0.)-.10*max(-L,0.));
    c=mix(c,clamp(x,0.,1.),a); }
  o=vec4(c,1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','text','warp','res','org','sz','bb','bg','time','R','wide','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.text,1); gl.uniform1i(U.warp,2);
var T=[gl.createTexture(),gl.createTexture()];
function tex(unit,i){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,T[unit]);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,unit===1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  var wr=unit?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr); }
function load(src){ return new Promise(function(ok,no){ var i=new Image(); i.onload=function(){ok(i)}; i.onerror=no; i.src=src }) }
var dpr,W,H,R,rect,photo,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,shown=false,off=calm,moved=-1e9,ph=0;
for(var i=0;i<N;i++) pts.push({x:0,y:0});
/* רשת קפיצים: האותיות נמשכות אחרי הבועה, נשאבות אליה, וחוזרות למקום ברכות עם רטט קטן */
var GX=56,GY=32,G=GX*GY,dx=new Float32Array(G),dy=new Float32Array(G),vx=new Float32Array(G),vy=new Float32Array(G),wb=new Float32Array(G*4),energy=0,mx=0,my=0,ox=0,oy=0;
var warpTex=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,warpTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,GX,GY,0,gl.RGBA,gl.FLOAT,wb);
[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(a){gl.texParameteri(gl.TEXTURE_2D,a[0],a[1])});
function spring(dt){
  if(calm) return;
  var c=pts[1], k=Math.min(1,.35*dt); mx+=((c.x-ox)/dt-mx)*k; my+=((c.y-oy)/dt-my)*k; ox=c.x; oy=c.y;
  var sp=Math.hypot(mx,my)||1, lim=R*.34, pull=lim*(1-Math.exp(-sp*2.2/lim))/sp*grow, puff=R*-.06*grow, s2=R*R*3.4, damp=Math.pow(.87,dt), i=0; energy=0;
  for(var y=0;y<GY;y++) for(var x=0;x<GX;x++,i++){
    var X=(x+.5)/GX*W-c.x, Y=(y+.5)/GY*H-c.y, g=Math.exp(-(X*X+Y*Y)/s2), b=puff*g/R;
    var l=x?i-1:i, q=x<GX-1?i+1:i, t=y?i-GX:i, o=y<GY-1?i+GX:i;
    vx[i]=(vx[i]+((mx*pull*g+X*b-dx[i])*.05+((dx[l]+dx[q]+dx[t]+dx[o])/4-dx[i])*.12)*dt)*damp;
    vy[i]=(vy[i]+((my*pull*g+Y*b-dy[i])*.05+((dy[l]+dy[q]+dy[t]+dy[o])/4-dy[i])*.12)*dt)*damp; }
  for(i=0;i<G;i++){ dx[i]+=vx[i]*dt; dy[i]+=vy[i]*dt; wb[i*4]=dx[i]*dpr; wb[i*4+1]=dy[i]*dpr; energy=Math.max(energy,Math.abs(dx[i]),Math.abs(dy[i]),Math.abs(vx[i]),Math.abs(vy[i])); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,warpTex); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GX,GY,gl.RGBA,gl.FLOAT,wb);
}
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
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height); R=Math.max(62,Math.min(W*.105,205));
  var k=Math.max(W/photo.width,H/photo.height)*dpr, pw=photo.width*k, p2=photo.height*k;
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform3fv(U.bg,getComputedStyle(hero).backgroundColor.match(/\d+/g).slice(0,3).map(function(v){return v/255})); gl.uniform1f(U.R,R*dpr); gl.uniform1f(U.wide,W<800?1.5:.45); gl.uniform2f(U.sz,pw,p2); gl.uniform2f(U.org,(cv.width-pw)/2,(cv.height-p2)/2);
  draw(); kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  var auto=!off&&t-moved>3200;
  if(auto){ ph+=dt*16.7; var ax=W*(.5+.34*Math.sin(ph/3400+.5)), ay=H*(.5+.2*Math.sin(ph/2300)); if(!want&&grow<.03){pos.x=ax;pos.y=ay;place()} want=1; pos.x+=(ax-pos.x)*(1-Math.pow(.95,dt)); pos.y+=(ay-pos.y)*(1-Math.pow(.95,dt)); }
  else if(t-moved>3200) want=0;
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3), x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*(1-i/N))],i*3); x0=Math.min(x0,p.x); y0=Math.min(y0,p.y); x1=Math.max(x1,p.x); y1=Math.max(y1,p.y); });
  var g=R*1.75; gl.uniform4f(U.bb,(x0-g)*dpr,(y0-g)*dpr,(x1+g)*dpr,(y1+g)*dpr);
  spring(dt); gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000); gl.drawArrays(gl.TRIANGLES,0,3);
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&(want||!off||grow>.004||energy>.05)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); ox=pos.x; oy=pos.y; mx=my=0; }
function move(e){ rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; moved=performance.now(); if(grow<.03) place(); want=1; kick(); }
if(btn&&!calm){ btn.hidden=false; btn.addEventListener('click',function(){ off=!off; btn.classList.toggle('is-off',off); btn.setAttribute('aria-label',off?'הפעלת תנועת הבועה':'עצירת תנועת הבועה'); moved=-1e9; kick(); }); }
/* הבועה מתחילה מיד, עם זכוכית ירקרקה; התמונה נכנסת לתוכה כשהיא נטענת (סינון אינטרנט יכול לעכב אותה) */
Promise.all([document.fonts.load('400 100px Axioma','בית'),document.fonts.load('400 20px "Plinko FS"','בית')]).then(function(){
  photo=document.createElement('canvas'); photo.width=photo.height=64; var x=photo.getContext('2d'), g=x.createLinearGradient(0,0,64,64); g.addColorStop(0,'#a9bdb7'); g.addColorStop(1,'#5f7a73'); x.fillStyle=g; x.fillRect(0,0,64,64);
  tex(0,photo); size();
  load(innerWidth<800?hero.dataset.photoM:hero.dataset.photo).then(function(i){ photo=i; tex(0,i); size(); }).catch(function(){});
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){ moved=performance.now()-2600; });
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
}).catch(function(){});
})();
