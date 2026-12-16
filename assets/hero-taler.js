/* מסך פתיחה "TALER" (עמוד ניסיון): אותיות זכוכית לפי אפקט Glass בפיגמה, וזכוכית נמרחת שעוקבת אחרי העכבר.
   השבירה נמדדה מהרינדור של פיגמה: היסט 57 בקצה שדועך בריבוע על עומק 38, פיזור צבע 1.12/1.02/0.92, טשטוש 2.5, לבן 30%. */
(function(){
'use strict';
var hero=document.querySelector('.th'); if(!hero) return;
var cv=hero.querySelector('canvas'), word=hero.querySelector('.th__word');
var gl=cv.getContext('webgl2',{alpha:false,antialias:false}); if(!gl) return;   // בלי WebGL נשארת הגרסה הסטטית מתחת
var N=12, touch=!matchMedia('(hover:hover) and (pointer:fine)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo,map; uniform vec2 res,wpos,psize; uniform float u,ps,time,R; uniform vec3 pt[${N}];
out vec4 o;
/* p = פיקסלים של המסך, ראשית למעלה משמאל */
vec3 pic(vec2 p,float b){ return texture(photo,(p-res*.5)/(psize*ps)+.5,b).rgb; }
vec3 soft(vec2 p,float r){ return (pic(p,.8)*2.+pic(p+vec2(r,0),.8)+pic(p-vec2(r,0),.8)+pic(p+vec2(0,r),.8)+pic(p-vec2(0,r),.8))/6.; }
vec3 lett(vec2 p){ vec2 q=(p-wpos)/u+12.; vec2 uv=q/vec2(2116.,503.);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return vec3(0,0,-16);
  vec3 t=texture(map,uv).rgb*255.; return vec3((t.xy-128.)/127.*60.,(t.z-128.)/127.*16.); }
/* הסצנה: תמונה ב-10%, ובתוך האותיות תמונה מלאה מאחורי זכוכית. k = כמה לחשוף (בתוך הזכוכית הנמרחת) */
vec3 scene(vec2 p,float k){
  vec3 bg=mix(vec3(1),k>0.?soft(p,u):pic(p,0.),mix(.1,.95,k));
  if(k>0.) return bg;
  vec3 l=lett(p); float a=smoothstep(-.5,.5,l.z*u);
  if(a>0.){ vec2 d=l.xy*u; float r=2.4*u;
    vec3 c=vec3(soft(p+d*1.12,r).r,soft(p+d*1.02,r).g,soft(p+d*.92,r).b);
    c=mix(c,vec3(1),.3*(1.-k*.75));
    vec2 n=-normalize(l.xy+1e-4); float rim=(1.-smoothstep(0.,2.2,l.z))*step(.5,length(l.xy));
    c+=rim*.28*abs(dot(n,vec2(-.707,-.707)));
    bg=mix(bg,c,a); }
  return bg; }
/* שדה הזכוכית: טיפות שמתחברות זו לזו; חיובי = בפנים */
float blob(vec2 p){
  vec2 w=p+R*.11*vec2(sin(p.y/R*2.3+time*.8)+.6*sin(p.y/R*4.1-time*.55),cos(p.x/R*2.1-time*.7)+.6*cos(p.x/R*3.7+time*.5));
  float k=R*.5,s=1e5;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; float d=length(w-pt[i].xy)-pt[i].z; float h=max(k-abs(s-d),0.)/k; s=min(s,d)-h*h*k*.25; }
  return -s; }
/* הגדלה: לכל נקודה מרכז עדשה חלק (ממוצע הטיפות הקרובות), כך שהתמונה גדלה בלי להשתקף פעמיים. z = עובי מקומי */
vec3 core(vec2 p){ vec3 s=vec3(0); float w=1e-5;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; vec2 v=p-pt[i].xy; float a=exp(-dot(v,v)/(pt[i].z*pt[i].z*.9)); s+=pt[i]*a; w+=a; }
  return s/w; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  float d=blob(p); vec3 c;
  if(d<-30.*u-2.) c=scene(p,0.);
  else {
    vec2 e=vec2(1.5,0); vec2 g=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx)); vec2 n=g/(length(g)+1e-4);
    float a=smoothstep(-.8,.8,d); vec3 base=scene(p,0.);
    base*=1.-.13*exp(-max(-d,0.)/(9.*u+2.))*(.6-.4*n.y);
    c=base;
    if(a>0.){
      vec3 m=core(p); float rr=min(m.z,R*.86), edge=rr*.5*pow(clamp(1.-d/(rr*.42),0.,1.),2.);
      vec2 f=(m.xy-p)*.3+n*edge, q=n*edge*.2;
      c=vec3(scene(p+f+q,1.).r,scene(p+f,1.).g,scene(p+f-q,1.).b);
      float L=dot(n,vec2(.707,.707));                       /* אור מ-45- כמו בפיגמה */
      float rim=1.-smoothstep(0.,3.5*u+1.5,d), band=1.-smoothstep(0.,R*.22,d);
      c+=rim*(.12+.6*max(L,0.)+.28*max(-L,0.))+band*band*(.16*max(L,0.)-.10*max(-L,0.));
      c=mix(base,c,a); } }
  o=vec4(c,1); }`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
var U={}; ['photo','map','res','wpos','psize','u','ps','time','R','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.uniform1i(U.photo,0); gl.uniform1i(U.map,1);
function tex(unit,src,mip){return new Promise(function(ok,no){var i=new Image();i.onload=function(){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);
  if(mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  ok(i)};i.onerror=no;i.src=src})}
var dpr,W,H,u,R,rect,img,pts=[],pos={x:0,y:0},grow=0,want=0,seen=true,last=0,run=false,auto=touch&&!calm,placed=false,shown=false;
for(var i=0;i<N;i++) pts.push({x:0,y:0});
function size(){
  rect=hero.getBoundingClientRect(); dpr=Math.min(devicePixelRatio||1,touch?2:1.5); W=rect.width; H=rect.height;
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height);
  var w=word.getBoundingClientRect(); u=w.width/2091.34; R=Math.max(62,Math.min(W*.1,185));
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform2f(U.wpos,(w.left-rect.left)*dpr,(w.top-rect.top)*dpr); gl.uniform1f(U.u,u*dpr);
  gl.uniform2f(U.psize,img.width,img.height); gl.uniform1f(U.ps,Math.max(W/img.width,H/img.height)*dpr); gl.uniform1f(U.R,R*dpr); gl.drawArrays(gl.TRIANGLES,0,3); kick(); }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t;
  if(auto){ want=1; pos.x=W*(.5+.36*Math.sin(t/2600)); pos.y=H*(.46+.16*Math.sin(t/1700+1)); if(!placed) place(); }
  grow+=(want-grow)*(1-Math.pow(want?.9:.86,dt));
  var buf=new Float32Array(N*3);
  pts.forEach(function(p,i){ var q=i?pts[i-1]:pos, e=1-Math.pow(1-(calm?1:(i?.25-.008*i:.28)),dt); p.x+=(q.x-p.x)*e; p.y+=(q.y-p.y)*e;
    var s=1-i/N; buf.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*s)],i*3); });   // הזנב הולך ונעשה דק, כמו זכוכית שנמרחה
  gl.uniform3fv(U.pt,buf); gl.uniform1f(U.time,calm?0:t/1000); gl.drawArrays(gl.TRIANGLES,0,3);
  if(!shown){shown=true;hero.classList.add('is-gl')}
  if(seen&&(want||grow>.004)) requestAnimationFrame(frame); else run=false; }
function kick(){ if(!run&&seen){run=true;last=0;requestAnimationFrame(frame)} }
function place(){ pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); placed=true; }
function move(e){ rect=hero.getBoundingClientRect(); pos.x=e.clientX-rect.left; pos.y=e.clientY-rect.top; auto=false; if(grow<.03) place(); want=1; kick(); }
Promise.all([tex(0,innerWidth<800?hero.dataset.photoM:hero.dataset.photo,true),tex(1,'images/hero/taler/letters.png')]).then(function(a){
  img=a[0]; size();
  hero.addEventListener('pointermove',move); hero.addEventListener('pointerdown',move);
  hero.addEventListener('pointerleave',function(){want=0;if(touch&&!calm)setTimeout(function(){if(!want){auto=true;kick()}},1200)});
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(function(x){seen=x[0].isIntersecting;if(seen)kick()}).observe(hero);
}).catch(function(){});
})();
