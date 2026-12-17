/* מסך פתיחה "התמונה נפתחת" (עמוד ניסיון, פיגמה 122:75): רקע לבן, התמונה נראית בתוך TALER וממשיכה ברצף עד תחתית המסך.
   בלי זכוכית על האותיות. העכבר הוא בועת ג׳לי שחושפת עוד מהתמונה בתוך הלבן ומתמזגת עם האותיות. בלי WebGL נשארת הגרסה הסטטית. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var cv=hero.querySelector('canvas'), word=hero.querySelector('.th__word'), img=hero.querySelector('.th__pic'), line=hero.querySelector('.th__line');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl||!window.TALER_FIELD) return;
var N=12, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
const float PAD=160.,STEP=6.;
uniform sampler2D photo,map,warp,field; uniform vec2 res,wpos,org,sz; uniform float u,time,R,edge; uniform vec4 tx[2]; uniform vec3 pt[${N}];
out vec4 o;
vec3 pic(vec2 p){ return texture(photo,(p-org)/sz,-.6).rgb; }
vec3 lett(vec2 p){ vec2 q=(p-wpos)/u+12.; vec2 uv=q/vec2(2116.,503.);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return vec3(0,0,-16);
  vec3 t=texture(map,uv).rgb*255.; return vec3((t.xy-128.)/127.*60.,(t.z-128.)/127.*16.); }
/* ההיסט של האותיות מרשת הקפיצים, בדגימה ביקובית כדי שהקווים יישארו חלקים */
vec2 bend(vec2 p){ vec2 g=vec2(textureSize(warp,0)), q=p/res*g-.5, f=fract(q); q-=f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1, b=w2+w3;
  vec2 u0=(q-.5+w1/a)/g, u1=(q+1.5+w3/b)/g;
  return mix(mix(texture(warp,u1).xy,texture(warp,vec2(u0.x,u1.y)).xy,a.x),mix(texture(warp,vec2(u1.x,u0.y)).xy,texture(warp,u0).xy,a.x),a.y); }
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
/* מאחורי הכיתובים הכהים התמונה שבבועה מתבהרת, כדי שיישארו קריאים */
float calmer(vec2 p){ float m=1.; for(int i=0;i<2;i++){ vec2 q=abs(p-tx[i].xy)-tx[i].zw; m=min(m,smoothstep(4.*u,44.*u+10.,length(max(q,0.)))); } return 1.-m; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), w=bend(p), q=p-w; vec3 l=lett(q), white=vec3(1);
  /* הגוף: האותיות יחד עם כל מה שמתחת לקו */
  float lw=l.z*u, dw=word(q), low=q.y-edge, dl=max(mix(lw,dw,smoothstep(8.,14.,abs(l.z))),low);
  float a0=max(smoothstep(-.5,.5,lw),smoothstep(-.5,.5,low));
  float K=R*.62, db=blob(p), t=clamp(.5+.5*(db-dl)/K,0.,1.); vec3 c;
  if(t<=0.) c=a0>0.?mix(white,pic(q),a0):white;
  else {
    float d=mix(dl,db,t)+K*t*(1.-t);
    if(d<-30.*u-2.) c=white;
    else {
      vec2 e=vec2(1.5,0), E=vec2(5.*u,0);
      vec2 gb=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/3., gw=vec2(max(word(q+E.xy),low)-max(word(q-E.xy),low),max(word(q+E.yx),low+E.x)-max(word(q-E.yx),low-E.x))/(10.*u);
      vec2 g=mix(gw,gb,t), n=g/max(length(g),.6);
      float a=mix(a0,smoothstep(-.7,.7,d),smoothstep(0.,.06,t));
      c=white*(1.-.15*t*exp(-max(-d,0.)/(10.*u+3.))*(.6-.4*n.y));
      if(a>0.){
        vec3 m=core(p); float rr=min(m.z,R*.86), k=smoothstep(0.,.45,t);
        vec2 ed=n*rr*.5*pow(clamp(1.-d/(rr*.42+1.),0.,1.),2.)*k, f=p-w*(1.-t)+(m.xy-p)*.3*t*t*(3.-2.*t)+ed;
        vec3 x=vec3(pic(f+ed*.2).r,pic(f).g,pic(f-ed*.2).b);
        x=mix(x,white,.62*calmer(p)*smoothstep(0.,.5,t));
        float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,3.5*u+1.5,d), band=1.-smoothstep(0.,R*.22,d);
        x+=k*(rim*(.12+.5*max(L,0.)+.2*max(-L,0.))+band*band*(.12*max(L,0.)-.13*max(-L,0.)));
        c=mix(c,x,a); } } }
  o=vec4(c,1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','map','warp','field','res','wpos','org','sz','edge','u','time','R','tx','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.map,1); gl.uniform1i(U.warp,2); gl.uniform1i(U.field,3);
function tex(unit,i,mip){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);
  if(mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); }
function load(src){ return new Promise(function(ok,no){ var i=new Image(); i.onload=function(){ok(i)}; i.onerror=no; i.src=src }) }
var dpr,W,H,u,R,rect,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,shown=false;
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
  var sp=Math.hypot(mx,my)||1, lim=R*.27, pull=lim*(1-Math.exp(-sp*2.2/lim))/sp*grow, puff=R*-.06*grow, s2=R*R*3.4, damp=Math.pow(.87,dt), i=0; energy=0;
  for(var y=0;y<GY;y++) for(var x=0;x<GX;x++,i++){
    var X=(x+.5)/GX*W-c.x, Y=(y+.5)/GY*H-c.y, g=Math.exp(-(X*X+Y*Y)/s2), b=puff*g/R;
    var l=x?i-1:i, q=x<GX-1?i+1:i, t=y?i-GX:i, o=y<GY-1?i+GX:i;
    vx[i]=(vx[i]+((mx*pull*g+X*b-dx[i])*.05+((dx[l]+dx[q]+dx[t]+dx[o])/4-dx[i])*.12)*dt)*damp;
    vy[i]=(vy[i]+((my*pull*g+Y*b-dy[i])*.05+((dy[l]+dy[q]+dy[t]+dy[o])/4-dy[i])*.12)*dt)*damp; }
  for(i=0;i<G;i++){ dx[i]+=vx[i]*dt; dy[i]+=vy[i]*dt; wb[i*4]=dx[i]*dpr; wb[i*4+1]=dy[i]*dpr; energy=Math.max(energy,Math.abs(dx[i]),Math.abs(dy[i]),Math.abs(vx[i]),Math.abs(vy[i])); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,warpTex); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GX,GY,gl.RGBA,gl.FLOAT,wb);
}
function size(){
  rect=hero.getBoundingClientRect(); dpr=Math.min(devicePixelRatio||1,2); W=rect.width; H=rect.height;
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height);
  var w=word.getBoundingClientRect(), i=img.getBoundingClientRect(), e=line.getBoundingClientRect().top-rect.top;
  u=w.width/2091.34; R=Math.max(38,Math.min(W*.098,190));
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform2f(U.wpos,(w.left-rect.left)*dpr,(w.top-rect.top)*dpr); gl.uniform1f(U.u,u*dpr); gl.uniform1f(U.R,R*dpr);
  gl.uniform1f(U.edge,Math.round(e*dpr)); gl.uniform2f(U.org,(i.left-rect.left)*dpr,(i.top-rect.top)*dpr); gl.uniform2f(U.sz,i.width*dpr,i.height*dpr);
  var bx=[]; [].forEach.call(hero.querySelectorAll('.th__kicker,.th__title'),function(n){ var b=n.getBoundingClientRect(); bx.push((b.left+b.width/2-rect.left)*dpr,(b.top+b.height/2-rect.top)*dpr,b.width/2*dpr,b.height/2*dpr) });
  gl.uniform4fv(U.tx,bx); gl.drawArrays(gl.TRIANGLES,0,3); kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3);
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    var s=1-i/N; buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*s)],i*3); });
  spring(dt); gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000); gl.drawArrays(gl.TRIANGLES,0,3);
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&(want||grow>.004||energy>.05)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); ox=pos.x; oy=pos.y; mx=my=0; }
function move(e){ rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; if(grow<.03) place(); want=1; kick(); }
Promise.all([load(img.currentSrc||img.src),load('images/hero/taler/letters.png')]).then(function(a){
  tex(0,a[0],true); tex(1,a[1]); size();
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){want=0});
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
}).catch(function(){});
})();
