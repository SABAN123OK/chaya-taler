/* אזור הציטוט (עמוד ניסיון): אותה זכוכית כמו במסך הפתיחה (assets/hero-taler.js).
   לוח זכוכית עם קצה ששובר את התמונה, פיזור צבע וקו אור דק, ובועת ג׳לי בעכבר שנדבקת אליו ומתמזגת איתו. */
(function(){
'use strict';
var sec=document.querySelector('.ct-wide'); if(!sec) return;
var box=sec.querySelector('.ct-wide__glass'), im=sec.querySelector('.ct-wide__img'), txt=sec.querySelector('.ct-wide__quote');
var N=12, touch=!matchMedia('(hover:hover) and (pointer:fine)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches||/[?&]static/.test(location.search);
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo; uniform vec2 res,sz,foc; uniform vec4 slab,tx; uniform float u,time,R,zoom; uniform vec3 pt[${N}];
out vec4 o;
vec2 uvOf(vec2 p){ return (p-res*.5)/(sz*zoom)+.5+(foc-.5)*(1.-res/sz); }
vec3 pic(vec2 p){ return texture(photo,uvOf(p)).rgb; }
vec3 soft(vec2 p,float r){ if(r<1.) return pic(p);
  float lod=max(0.,log2(r*.45*float(textureSize(photo,0).x)/(sz.x*zoom))); vec3 s=vec3(0); float w=0.;
  for(int i=0;i<14;i++){ float f=float(i)+.5, a=f*2.39996, q=f/14., k=1.-.6*q; s+=textureLod(photo,uvOf(p+vec2(cos(a),sin(a))*sqrt(q)*r),lod).rgb*k; w+=k; }
  return s/w; }
/* הלוח: מרחק מהקצה, חיובי = בפנים */
float plate(vec2 p){ vec2 c=(slab.xy+slab.zw)*.5, h=(slab.zw-slab.xy)*.5; float r=min(14.*u,h.x); vec2 q=abs(p-c)-h+r; return r-length(max(q,0.))-min(max(q.x,q.y),0.); }
float blob(vec2 p){
  vec2 w=p+R*.09*vec2(sin(p.y/R*2.3+time*.8)+.6*sin(p.y/R*4.1-time*.55),cos(p.x/R*2.1-time*.7)+.6*cos(p.x/R*3.7+time*.5));
  float k=R*.5,s=1e5;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; float d=length(w-pt[i].xy)-pt[i].z; float h=max(k-abs(s-d),0.)/k; s=min(s,d)-h*h*k*.25; }
  return -s; }
vec3 core(vec2 p){ vec3 s=vec3(0); float w=0.;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; vec2 v=p-pt[i].xy; float a=exp(-min(dot(v,v)/(pt[i].z*pt[i].z*.9+R*R*.05),40.)); s+=pt[i]*a; w+=a; }
  return s/max(w,1e-20); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), e=vec2(1.,0);
  float K=R*1.1, dl=plate(p), db=blob(p), t=clamp(.5+.5*(db-dl)/K,0.,1.), d=mix(dl,db,t)+K*t*(1.-t);
  vec3 c=pic(p);
  if(dl>0.||d>-30.*u){
    vec2 gl=vec2(plate(p+e.xy)-plate(p-e.xy),plate(p+e.yx)-plate(p-e.yx))/2.;
    float iv=smoothstep(R*.1,R*.9,dl)*step(-2.,db); bool on=t>0.||iv>0.;
    vec2 gb=on?vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/2.:vec2(0);
    vec2 g=mix(gl,gb,t), n=g/max(length(g),.6);
    float a=smoothstep(-.7,.7,d);
    c*=1.-.22*exp(-max(-d,0.)/(10.*u+2.))*(.6-.4*n.y);            /* צל עדין מסביב לזכוכית */
    if(a>0.){
      vec3 m=on?core(p):vec3(p,0); float rr=min(m.z,R*.86), A=mix(70.*u,rr*.5,t), D=mix(46.*u,rr*.42,t), lens=iv*smoothstep(-.7,.7,db), inn=max(t*t*(3.-2.*t),lens);
      vec2 ed=n*A*pow(clamp(1.-d/D,0.,1.),2.), f=p+(m.xy-p)*.3*inn+ed;
      /* הבועה כשהיא כולה בתוך הלוח: טיפה צלולה ומגדילה בתוך הזכוכית */
      vec2 nb=gb/max(length(gb),.6), eb=nb*rr*.5*pow(clamp(1.-db/(rr*.42+1.),0.,1.),2.)*lens; f+=eb; ed+=eb*1.3;
      /* מאחורי הטקסט הזכוכית חלבית וכהה יותר, וככל שמתרחקים ממנו היא נעשית צלולה כמו באותיות */
      vec2 td=max(max(tx.xy-p,p-tx.zw),0.); float near=exp(-dot(td,td)/(130.*130.*u*u)), r=(mix(3.,26.,near)*(1.-.75*inn))*u;
      vec3 x=vec3(soft(f+ed*.09,r).r,soft(f+ed*.02,r).g,soft(f-ed*.07,r).b);
      x=mix(x,vec3(1),mix(.16*(1.-near),.04,inn)); x*=1.-.22*near;
      float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,mix(2.2*u+.6,3.5*u+1.5,t),d), band=1.-smoothstep(0.,R*.22,d);
      x+=rim*mix(.16+.3*abs(L),.12+.6*max(L,0.)+.28*max(-L,0.),t)+t*band*band*(.16*max(L,0.)-.10*max(-L,0.));
      float Lb=dot(nb,vec2(.707,.707)), rb=1.-smoothstep(0.,3.5*u+1.5,db), bb=1.-smoothstep(0.,R*.22,db);
      x+=lens*(rb*(.08+.45*max(Lb,0.)+.22*max(-Lb,0.))+bb*bb*(.14*max(Lb,0.)-.10*max(-Lb,0.)));
      c=mix(c,x,a); } }
  o=vec4(c,1); }`;
var started=false;
new IntersectionObserver(function(x,ob){ if(x[0].isIntersecting&&!started){started=true;ob.disconnect();start();} },{rootMargin:'600px'}).observe(sec);
function start(){
  var cv=document.createElement('canvas'), gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl) return;   // בלי WebGL נשארת הזכוכית הרגילה
  cv.className='ct-wide__gl'; cv.setAttribute('aria-hidden','true');
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  var pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  var U={}; ['res','sz','foc','slab','tx','u','time','R','zoom','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
  var i=new Image(), W,H,u,R,dpr,G,pos={x:0,y:0},pts=[],grow=0,want=0,seen=false,run=false,last=0,open=calm?1:0,auto=false,shown=false;
  for(var k=0;k<N;k++) pts.push({x:0,y:0});
  function rel(e,r){ var b=e.getBoundingClientRect(); return [b.left-r.left,b.top-r.top,b.right-r.left,b.bottom-r.top]; }
  function size(){
    var r=sec.getBoundingClientRect(), wide=innerWidth>=1100; W=r.width; H=r.height; dpr=Math.min(devicePixelRatio||1,touch?2:1.5);
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height);
    u=wide?W/1630:.62; R=Math.max(40,Math.min(W*.058,H*.2,110)); var g=90*u, b=rel(box,r), left=b[0]<W*.1; G=[b[0]-(left?g:0),b[1]-g,b[2]+(left?0:g),b[3]+g];   // הלוח גולש מעבר לגבולות, כך שהזכוכית מכסה עד הקצה ורק הקצה הפנימי נראה
    var s=Math.max(W/i.width,H/i.height)*dpr, f=getComputedStyle(im).objectPosition.split(' ').map(parseFloat), q=rel(txt,r), cs=getComputedStyle(txt);
    gl.uniform2f(U.res,cv.width,cv.height); gl.uniform2f(U.sz,i.width*s,i.height*s); gl.uniform2f(U.foc,f[0]/100,f[1]/100);
    gl.uniform4f(U.tx,q[0]*dpr,(q[1]+parseFloat(cs.paddingTop))*dpr,q[2]*dpr,(q[3]-parseFloat(cs.paddingBottom))*dpr);
    gl.uniform1f(U.u,u*dpr); gl.uniform1f(U.R,R*dpr); draw(last); kick(); }
  function draw(t){
    var e=1-Math.pow(1-open,4), b=new Float32Array(N*3), fromRight=box.getBoundingClientRect().left-sec.getBoundingClientRect().left>W*.1, w=(G[2]-G[0])*e;
    var x0=fromRight?G[2]-w:G[0], x1=fromRight?G[2]:G[0]+w; if(w<2){x0=x1=-999}
    gl.uniform4f(U.slab,x0*dpr,G[1]*dpr,x1*dpr,G[3]*dpr); gl.uniform1f(U.zoom,1+.14*(1-e)); gl.uniform1f(U.time,calm?0:t/1000);
    pts.forEach(function(p,j){ b.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*(1-j/N))],j*3) }); gl.uniform3fv(U.pt,b); gl.drawArrays(gl.TRIANGLES,0,3);
    if(!shown){shown=true;sec.insertBefore(cv,txt);sec.classList.add('is-gl')} }
  function frame(t){
    var dt=Math.min(40,t-last||16)/16.7; last=t;
    if(open<1&&sec.classList.contains('is-in')) open=Math.min(1,open+dt/95);
    if(auto&&open>.6){ want=1; var ex=G[0]>W*.1?G[0]:G[2]; pos.x=ex+R*1.1*Math.sin(t/2300); pos.y=H*(.5+.3*Math.sin(t/3100)); if(grow<.03) place(); }   // בטלפון: הבועה מרחפת לבד על קצה הזכוכית
    grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
    pts.forEach(function(p,j){ var q=j?pts[j-1]:pos, e=1-Math.pow(1-(calm?1:(j?.25-.008*j:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e; });
    draw(t);
    if(seen&&(want||grow>.004||open<1||auto)) requestAnimationFrame(frame); else run=false; }
  function kick(){ if(!run&&seen&&shown){run=true;last=0;requestAnimationFrame(frame)} }
  function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}) }
  function move(e){ var r=sec.getBoundingClientRect(); pos.x=e.clientX-r.left; pos.y=e.clientY-r.top; auto=false; if(grow<.03) place(); want=1; kick(); }
  i.onload=function(){
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    auto=touch&&!calm; size();
    sec.addEventListener('pointermove',move); sec.addEventListener('pointerdown',move);
    sec.addEventListener('pointerleave',function(){want=0;if(touch&&!calm)setTimeout(function(){if(!want){auto=true;kick()}},1200)});
    new ResizeObserver(size).observe(sec);
    new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(sec);
  };
  var all=(im.getAttribute('srcset')||'').match(/\S+(?= \d+w)/g)||[im.src]; i.src=all[Math.min(all.length-1,innerWidth>=1100?9:2)];
}
})();
