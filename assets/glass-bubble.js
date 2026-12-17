/* בועת הזכוכית על תמונות הפרויקטים ובאזור "הבית שלכם ראוי לגימור" (עמוד ניסיון): אותה בועה כמו במסך הפתיחה, רק במעבר עכבר ורק על התמונה.
   התמונה עצמה לא משתנה: הקנבס שקוף, ורק הבועה מצוירת עליו. קנבס אחד משותף עובר בין התמונות. */
(function(){
'use strict';
var boxes=document.querySelectorAll('.ct-projs .ct-proj__img, .ct-cta2__block, .th__full');
if(!boxes.length||!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
var N=12, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var FS=`#version 300 es
precision highp float;
uniform sampler2D photo; uniform vec2 res; uniform vec4 im; uniform float time,R,dark; uniform vec3 pt[${N}];
out vec4 o;
/* im = מקום התמונה המלאה ביחס למסגרת: פינה וגודל */
vec3 pic(vec2 p,float b){ return texture(photo,(p-im.xy)/im.zw,b).rgb; }
float blob(vec2 p){
  vec2 w=p+R*.09*vec2(sin(p.y/R*2.3+time*.8)+.6*sin(p.y/R*4.1-time*.55),cos(p.x/R*2.1-time*.7)+.6*cos(p.x/R*3.7+time*.5));
  float k=R*.5,s=1e5;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; float d=length(w-pt[i].xy)-pt[i].z; float h=max(k-abs(s-d),0.)/k; s=min(s,d)-h*h*k*.25; }
  return -s; }
vec3 core(vec2 p){ vec3 s=vec3(0); float w=0.;
  for(int i=0;i<${N};i++){ if(pt[i].z<1.) continue; vec2 v=p-pt[i].xy; float a=exp(-min(dot(v,v)/(pt[i].z*pt[i].z*.9+R*R*.05),40.)); s+=pt[i]*a; w+=a; }
  return s/max(w,1e-20); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), e=vec2(1.,0); float d=blob(p); o=vec4(0);
  if(d<-R*.5) return;
  vec2 g=vec2(blob(p+e.xy)-blob(p-e.xy),blob(p+e.yx)-blob(p-e.yx))/2., n=g/max(length(g),.6);
  float a=smoothstep(-.7,.7,d), sh=.2*exp(-max(-d,0.)/(R*.12))*(.6-.4*n.y)*smoothstep(-R*.5,-R*.25,d);
  vec3 c=vec3(0);
  if(a>0.){
    vec3 m=core(p); float rr=min(m.z,R*.86);
    vec2 ed=n*rr*.5*pow(clamp(1.-d/(rr*.42+1.),0.,1.),2.), f=p+(m.xy-p)*.3+ed;
    float sp=dark<0.?.1:.2; c=vec3(pic(f+ed*sp,0.).r,pic(f,0.).g,pic(f-ed*sp,0.).b);
    /* אזור עם הכהיה (CTA): אותו גרדיאנט כמו ברקע, מעט בהיר יותר בתוך הבועה, וכמעט מלא מאחורי הטקסט שמימין */
    if(dark>0.){ float x=p.x/res.x, q=x<.55?mix(.35,.7,x/.55):mix(.7,.86,(x-.55)/.45); c*=1.-.847*q*mix(.6,.9,smoothstep(.15,.5,x)); }
    if(dark<0.) c=mix(c,vec3(1),.5*(1.-smoothstep(.26,.4,p.y/res.y)));   /* מסך פתיחה: נשאר בהיר מאחורי הכותרות */
    float L=dot(n,vec2(.707,.707)), rim=1.-smoothstep(0.,R*.05+1.,d), band=1.-smoothstep(0.,R*.22,d);
    c+=.03+rim*(.12+.6*max(L,0.)+.28*max(-L,0.))+band*band*(.16*max(L,0.)-.10*max(-L,0.));
    c=clamp(c,0.,1.); }
  o=vec4(c*a,a+sh*(1.-a)); }`;
var cv,gl,U,tex=new Map(),box=null,img=null,W,H,R,dpr,pos={x:0,y:0},pts=[],grow=0,want=0,run=false,last=0,dead=false;
for(var i=0;i<N;i++) pts.push({x:0,y:0});
function init(){
  cv=document.createElement('canvas'); gl=cv.getContext('webgl2',{alpha:true,antialias:false}); if(!gl){dead=true;return}
  cv.className='ct-bubble'; cv.setAttribute('aria-hidden','true');
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  var pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  U={}; ['res','im','time','R','dark','pt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
}
function load(){
  var key=img.currentSrc||img.src, t=tex.get(key);
  if(!t){ t=gl.createTexture(); tex.set(key,t); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); }
  gl.bindTexture(gl.TEXTURE_2D,t);
}
function enter(b,e){
  if(dead) return; if(!cv) init(); if(dead) return;
  var im=b.querySelector('img'); if(!im||!im.complete||!im.naturalWidth) return;
  if(box!==b){ box=b; img=im; load(); b.appendChild(cv); grow=0; }
  W=b.clientWidth; H=b.clientHeight; dpr=Math.min(devicePixelRatio||1,1.5); R=Math.max(42,Math.min(innerWidth*.052,100)); if(b.classList.contains('th__full')) R=Math.min(W*.098,190);
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); gl.viewport(0,0,cv.width,cv.height);
  move(b,e); if(grow<.03) pts.forEach(function(p){p.x=pos.x;p.y=pos.y}); want=1; if(!run){run=true;last=0;requestAnimationFrame(frame)}
}
function move(b,e){ var r=b.getBoundingClientRect(); pos.x=e.clientX-r.left; pos.y=e.clientY-r.top; }
function frame(t){
  var dt=Math.min(40,t-last||16)/16.7; last=t; grow+=(want-grow)*(1-Math.pow(want?.9:.84,dt));
  var b=new Float32Array(N*3), r=box.getBoundingClientRect(), q=img.getBoundingClientRect(), k=Math.max(q.width/img.naturalWidth,q.height/img.naturalHeight), w=img.naturalWidth*k, h=img.naturalHeight*k;
  var f=getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
  pts.forEach(function(p,j){ var o=j?pts[j-1]:pos, e=1-Math.pow(1-(calm?1:(j?.25-.008*j:.28)),dt); p.x+=(o.x-p.x)*e; p.y+=(o.y-p.y)*e; b.set([p.x*dpr,p.y*dpr,R*dpr*grow*(.2+.66*(1-j/N))],j*3) });
  /* מקום התמונה נמדד בכל פריים, כך שהבועה נשארת צמודה אליה גם בפרלקס ובזום */
  gl.uniform4f(U.im,(q.left-r.left+(q.width-w)*f[0]/100)*dpr,(q.top-r.top+(q.height-h)*f[1]/100)*dpr,w*dpr,h*dpr);
  gl.uniform2f(U.res,cv.width,cv.height); gl.uniform1f(U.R,R*dpr); gl.uniform1f(U.dark,box.classList.contains('ct-cta2__block')?1:box.classList.contains('th__full')?-1:0); gl.uniform1f(U.time,calm?0:t/1000); gl.uniform3fv(U.pt,b);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES,0,3);
  if(want||grow>.004) requestAnimationFrame(frame); else { run=false; cv.remove(); box=null; } }
[].forEach.call(boxes,function(b){
  var on=b.closest('.th')||b;   // במסך הפתיחה הכיתובים נמצאים מעל התמונה, ולכן מאזינים לכל האזור
  on.addEventListener('pointerenter',function(e){ if(e.pointerType!=='touch') enter(b,e) });
  on.addEventListener('pointermove',function(e){ if(e.pointerType==='touch') return; if(box===b&&want) move(b,e); else enter(b,e) });
  on.addEventListener('pointerleave',function(){ if(box===b) want=0 });
});
})();
