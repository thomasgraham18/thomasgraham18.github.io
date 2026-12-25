/* Neon blocks in true perspective, painted back to front on a canvas. The drawing method is the one
   from Banada's start screen ("World on a block").
   <div data-blocks="home"> gets the five places on a slab, its links placed beside them;
   <div data-blocks="igloo"> the big igloo you can turn; any other name one small block. */
(function(){
'use strict';
var HEX={cyan:'#62dcff',mint:'#5ef2c2',amber:'#ffb36b',violet:'#b49cff',pink:'#ff7fb8',warm:'#fff3e0',coral:'#ff8a7a'},BG=[7,11,31];
var rgb=function(h){return[1,3,5].map(function(i){return parseInt(h.slice(i,i+2),16)})};
var mix=function(a,b,t){return a.map(function(v,i){return v+(b[i]-v)*t})},css=function(c,a){return'rgba('+c.map(Math.round).join()+','+(a==null?1:a)+')'};
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var NORMALS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],HOME=Math.PI/4.6;

/* ---- Looking ---- */
function camera(eye,look){
  var sub=function(a,b){return a.map(function(v,i){return v-b[i]})},dot=function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]},unit=function(a){var l=Math.hypot(a[0],a[1],a[2]);return a.map(function(v){return v/l})},
    cross=function(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
  var f=unit(sub(look,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);
  var P=function(p){var q=sub(p,eye),z=dot(q,f);return[P.cx+dot(q,r)*P.f/z,P.cy-dot(q,u)*P.f/z]};
  P.eye=eye;P.f=1;P.cx=P.cy=0;return P}
/* The camera as something turned by th around (x,z) sees it; half is half its width. */
function turned(P,x,z,half,th,up){var co=Math.cos(th),si=Math.sin(th),Q=function(p){var a=p[0]-half,b=p[2]-half;return P([x+a*co-b*si,p[1]+up,z+a*si+b*co])},ex=P.eye[0]-x,ez=P.eye[2]-z;
  Q.eye=[ex*co+ez*si+half,P.eye[1]-up,-ex*si+ez*co+half];return Q}

/* ---- Blocks ---- */
function key(x,y,z){return x+','+y+','+z}
function facesOf(map,s,Q,out,off){
  map.forEach(function(b){var base=[b.x*s+off[0],b.y*s+off[1],b.z*s+off[2]];
    NORMALS.forEach(function(n){if(map.has(key(b.x+n[0],b.y+n[1],b.z+n[2])))return;
      var i=n[0]?0:n[1]?1:2,c=base.map(function(v,k){return v+s/2+(k===i?n[i]*s/2:0)});
      if((Q.eye[0]-c[0])*n[0]+(Q.eye[1]-c[1])*n[1]+(Q.eye[2]-c[2])*n[2]<=0)return;
      var j=(i+1)%3,k=(i+2)%3,q=function(a,e){var p=c.slice();p[j]+=a*s/2;p[k]+=e*s/2;return Q(p)},pts=[q(-1,-1),q(1,-1),q(1,1),q(-1,1)];
      var edges=[[0,-1],[1,0],[0,1],[-1,0]].map(function(t,w){var d=[0,0,0];d[j]=t[0];d[k]=t[1];
        var o=map.get(key(b.x+d[0],b.y+d[1],b.z+d[2])),up=map.get(key(b.x+d[0]+n[0],b.y+d[1]+n[1],b.z+d[2]+n[2]));
        return{a:pts[w],b:pts[(w+1)%4],soft:!!o&&!up&&o.c===b.c&&o.fill===b.fill}});
      out.push({pts:pts,edges:edges,n:n,b:b,d:Math.hypot(c[0]-Q.eye[0],c[1]-Q.eye[1],c[2]-Q.eye[2])})})})}
function paint(g,faces,w,glow){
  faces.sort(function(a,b){return b.d-a.d});
  faces.forEach(function(f){var b=f.b,col=rgb(HEX[b.c]),side=f.n[1]>0?.27:f.n[2]?.16:.095,fill=css(mix(BG,col,side*(b.fill||1)));
    g.beginPath();f.pts.forEach(function(p,i){g[i?'lineTo':'moveTo'](p[0],p[1])});g.closePath();
    if(b.lit&&f.n[2]>0)fill=css(rgb(HEX[b.lit]),1);
    g.fillStyle=g.strokeStyle=fill;g.fill();g.lineWidth=.8;g.stroke();
    f.edges.forEach(function(e){var L=function(wd,a){g.beginPath();g.moveTo(e.a[0],e.a[1]);g.lineTo(e.b[0],e.b[1]);g.lineWidth=wd;g.strokeStyle=css(col,a);g.stroke()};
      if(e.soft){if(!(b.lit&&f.n[2]>0)){g.lineCap='butt';L(w*.5,.24)}}
      else{g.lineCap='butt';if(glow){L(w*4.6,.07);L(w*2.4,.12)}g.lineCap='round';L(w,1)}})})}
function light(g,x,y,r,c,a){var G=g.createRadialGradient(x,y,0,x,y,r),v=rgb(HEX[c]);G.addColorStop(0,css(v,a));G.addColorStop(.5,css(v,a*.3));G.addColorStop(1,css(v,0));
  g.save();g.globalCompositeOperation='lighter';g.fillStyle=G;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}

/* ---- What stands where. Every block is n wide, with frost running down its sides like Banada's icon. ---- */
function model(name){
  var m=new Map(),put=function(x,y,z,c,o){var b={x:x,y:y,z:z,c:c};for(var k in o||{})b[k]=o[k];m.set(key(x,y,z),b)};
  var box=function(x0,x1,y0,y1,z0,z1,c,o){for(var x=x0;x<=x1;x++)for(var y=y0;y<=y1;y++)for(var z=z0;z<=z1;z++)put(x,y,z,c,o)};
  var base=function(n,h,c){var drips=[1,2,1,3,2,1,1,2,3,1,2];for(var x=0;x<n;x++)for(var z=0;z<n;z++)for(var y=0;y<h;y++){
    var d=Math.min(z===n-1?drips[x%11]:9,x===n-1?drips[(z*3+2)%11]:9);put(x,y,z,c,{fill:y>=h-(d===9?1:Math.min(d,h-1))?1:.55})}};
  var N=7;
  if(name==='igloo'){N=11;base(11,5,'cyan');box(2,8,5,7,2,8,'warm');box(3,7,8,9,3,7,'warm');box(4,6,10,10,4,6,'warm');box(4,5,5,6,8,8,'warm',{lit:'amber',c:'amber'})}
  if(name==='banada'){base(7,3,'cyan');box(1,5,3,4,1,5,'warm');box(2,4,5,5,2,4,'warm');put(3,6,3,'warm');put(2,3,5,'amber',{lit:'amber'});put(3,3,5,'amber',{lit:'amber'})}
  if(name==='content'){base(7,3,'violet');box(1,5,3,4,2,4,'amber');box(1,5,5,5,2,4,'amber',{fill:1.5});put(3,4,4,'warm',{lit:'warm'});}
  if(name==='tools'){base(7,3,'mint');box(3,3,3,6,3,3,'amber');box(1,5,7,8,2,4,'warm')}
  if(name==='games'){base(7,3,'pink');box(1,5,3,4,2,4,'warm');box(1,5,5,7,2,3,'warm');box(1,5,8,8,2,4,'pink',{lit:'pink',calm:1});put(2,4,4,'mint',{lit:'mint',calm:1});put(4,4,4,'amber',{lit:'amber',calm:1});[2,3,4].forEach(function(x){put(x,6,3,'cyan',{lit:'cyan'});put(x,7,3,'cyan',{lit:'cyan'})})}
  if(name==='plex'){base(7,3,'amber');put(1,3,3,'warm');put(5,3,3,'warm');box(0,6,4,8,3,3,'warm');box(1,5,5,7,3,3,'amber',{lit:'amber'});put(1,9,3,'warm');put(5,9,3,'warm')}
  var list=Array.from(m.values()).sort(function(a,b){return a.y-b.y||(a.x+a.z)-(b.x+b.z)||a.x-b.x});
  return{n:N,list:list,map:m,top:list[list.length-1].y+1}}

/* ---- One picture ---- */
function Stage(el){
  var name=el.dataset.blocks,home=name==='home',big=name==='igloo',links=Array.from(el.querySelectorAll('a')),cv=document.createElement('canvas'),g=cv.getContext('2d');
  cv.setAttribute('aria-hidden','true');el.prepend(cv);
  var P=home?camera([0,15.5,19.5],[0,0,0]):big?camera([0,12,22],[0,1.5,0]):camera([0,8.5,14],[0,.8,0]);
  var slab=home?{w:7.8,d:5.6}:big?{w:5.1,d:4.4}:null,SIZE=home?.39:big?.46:.4;
  var where=home?{content:[-2.3,-3],tools:[2.2,-3],games:[-4.95,1.6],banada:[0,1.7],plex:[4.95,1.6]}:{};if(!home)where[name]=[0,big?-.2:0];
  var isles=Object.keys(where).map(function(k,i){var M=model(k);return{k:k,M:M,x:where[k][0],z:where[k][1],s:SIZE,half:M.n*SIZE/2,turn:HOME,spin:0,lift:0,vl:0,want:0,here:new Map(),next:0,fall:[],hops:[],wait:.12*i,c:document.createElement('canvas'),stale:true}});
  isles.sort(function(a,b){return a.z-b.z});
  var W=0,H=0,R=1,lw=2,ground=document.createElement('canvas'),seen=false,run=false,last=0,grab=null,hot=null;
  var eye=function(o){return turned(P,o.x,o.z,o.half,o.turn,0)};

  function ring(hw,hd,r,y){var p=[];[[hw-r,hd-r],[-hw+r,hd-r],[-hw+r,-hd+r],[hw-r,-hd+r]].forEach(function(c,q){for(var i=0;i<=8;i++){var a=(q+i/8)*Math.PI/2;p.push([c[0]+Math.cos(a)*r,y,c[1]+Math.sin(a)*r])}});return p}
  function fit(){
    var pts=slab?ring(slab.w,slab.d,1.1,0).concat(ring(slab.w,slab.d,1.1,-.95)):[];
    isles.forEach(function(o){var r=o.half*1.42;[0,1,2,3,4,5,6,7].forEach(function(i){var a=i*Math.PI/4;pts.push([o.x+Math.cos(a)*r,0,o.z+Math.sin(a)*r]);pts.push([o.x+Math.cos(a)*r*.75,o.M.top*o.s,o.z+Math.sin(a)*r*.75])})});
    P.f=1;P.cx=P.cy=0;var q=pts.map(P),x=q.map(function(p){return p[0]}),y=q.map(function(p){return p[1]}),x0=Math.min.apply(0,x),x1=Math.max.apply(0,x),y0=Math.min.apply(0,y),y1=Math.max.apply(0,y);
    var pad=home?[8,Math.max(26,H*.05)]:[10,big?16:12];P.f=Math.min((W-2*pad[0])/(x1-x0),(H-2*pad[1])/(y1-y0));P.cx=W/2-(x0+x1)/2*P.f;P.cy=H/2-(y0+y1)/2*P.f+(home?pad[1]*.35:0);
    var a=P([0,0,0]),b=P([1,0,0]);lw=Math.max(1.25,Math.min(3,(b[0]-a[0])*SIZE*.12))}
  /* where a name goes above something: over its middle, clear of its highest corner */
  function highest(o){var Q=eye(o),x0=1e9,x1=-1e9,y=1e9;o.M.list.forEach(function(b){if(b.y<3)return;[0,1].forEach(function(i){[0,1].forEach(function(j){var p=Q([(b.x+i)*o.s,(b.y+1)*o.s,(b.z+j)*o.s]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y=Math.min(y,p[1])})})});return[(x0+x1)/2,y]}
  function size(){var b=el.getBoundingClientRect(),r=Math.min(3,window.devicePixelRatio||1);if(!b.width||!b.height)return;if(b.width===W&&b.height===H&&r===R)return;
    W=b.width;H=b.height;R=r;cv.width=Math.round(W*R);cv.height=Math.round(H*R);fit();
    ground.width=cv.width;ground.height=cv.height;var q=ground.getContext('2d');q.setTransform(R,0,0,R,0,0);if(slab)drawSlab(q);
    isles.forEach(function(o){var box=[1e9,1e9,-1e9,-1e9],r=o.half*1.45;for(var i=0;i<16;i++)[-.2,o.M.top*o.s+2.1].forEach(function(y){var p=P([o.x+Math.cos(i*Math.PI/8)*r,y,o.z+Math.sin(i*Math.PI/8)*r]);box=[Math.min(box[0],p[0]),Math.min(box[1],p[1]),Math.max(box[2],p[0]),Math.max(box[3],p[1])]});
      var x0=Math.floor((box[0]-14)*R)/R,y0=Math.floor((box[1]-14)*R)/R;o.box=[x0,y0,box[2]-x0+14,box[3]-y0+14];o.c.width=Math.ceil(o.box[2]*R);o.c.height=Math.ceil(o.box[3]*R);o.stale=true});
    links.forEach(function(a){var o=isles.find(function(i){return i.k===a.dataset.at});if(!o)return;var back=o.z<0,p=back?highest(o):P([o.x,0,o.z+o.half*1.42+.72]);
      a.style.left=p[0]+'px';a.style.top=p[1]-(back?a.offsetHeight*.5+6:0)+'px'});
    draw();wake()}
  function drawSlab(q){
    var path=function(p){q.beginPath();p.forEach(function(v,i){q[i?'lineTo':'moveTo'](v[0],v[1])});q.closePath()},w=lw*.85,proj=function(p){return p.map(P)};
    var half=function(p){var o=[];p.forEach(function(c){while(o.length>1){var a=o[o.length-2],b=o[o.length-1];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=0)o.pop();else break}o.push(c)});return o.slice(0,-1)};
    var top=proj(ring(slab.w,slab.d,1.1,0)),all=top.concat(proj(ring(slab.w,slab.d,1.1,-.95))).sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});
    path(half(all).concat(half(all.slice().reverse())));q.fillStyle='#101b48';q.fill();q.strokeStyle='#5d6792';q.lineWidth=w;q.stroke();
    for(var i=1;i<14;i++){var x=(-1+i/7)*(slab.w-1.1),a=P([x,0,slab.d]),b=P([x,-.95,slab.d]);q.beginPath();q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);q.lineWidth=w*.65;q.strokeStyle='#4a5588';q.stroke()}
    path(top);q.fillStyle='#0d1740';q.fill();q.strokeStyle='#8a96c8';q.lineWidth=w;q.stroke();
    var m=P([0,0,0]),e=P([slab.w,0,0]),G=q.createRadialGradient(m[0],m[1],10,m[0],m[1],e[0]-m[0]);G.addColorStop(0,'#16307a');G.addColorStop(1,'#0b1538');
    path(proj(ring(slab.w-.35,slab.d-.35,.85,0)));q.fillStyle=G;q.fill();q.strokeStyle='#4fb6c4';q.lineWidth=w;q.stroke()}

  function drawIsle(o,moving){var q=o.c.getContext('2d'),Q=eye(o),F=[];q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,o.c.width,o.c.height);q.setTransform(R,0,0,R,-o.box[0]*R,-o.box[1]*R);
    facesOf(o.here,o.s,Q,F,[0,0,0]);
    var one=function(b,off){var m=new Map();m.set(key(b.x,b.y,b.z),b);facesOf(m,o.s,Q,F,off)};
    o.fall.forEach(function(f){if(f.t>0){var e=1-f.t/.3;one(f.b,[0,e*e*1.8,0])}});
    o.hops.forEach(function(h){var e=Math.sin(Math.min(1,h.t/.52)*Math.PI)*.95;one(h.b,[h.n[0]*e,h.n[1]*e,h.n[2]*e])});
    paint(q,F,lw,!moving);o.faces=F;
    if(Math.cos(o.turn)>-.1)F.filter(function(f){return f.b.lit&&!f.b.calm&&f.n[2]>0}).forEach(function(f,i,A){if(i===(A.length>>1)){var p=f.pts;light(q,(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2,lw*(big?42:22),f.b.lit,.34)}});
    o.stale=false}
  function draw(){g.setTransform(R,0,0,R,0,0);g.clearRect(0,0,W,H);if(slab)g.drawImage(ground,0,0,W,H);
    isles.forEach(function(o){
      if(o.here.size||o.fall.length){var Q=eye(o),n=o.half*2,c=[[0,0],[n,0],[n,n],[0,n]].map(function(p){return Q([p[0],0,p[1]])}),mx=(c[0][0]+c[2][0])/2,my=(c[0][1]+c[2][1])/2,k=1+o.lift*.12;
        if(slab)[[1.12,.18],[1.05,.3]].forEach(function(e){g.beginPath();c.forEach(function(p,i){g[i?'lineTo':'moveTo'](mx+(p[0]-mx)*e[0]*k,my+(p[1]-my)*e[0]*k+lw*2)});g.closePath();g.fillStyle='rgba(4,7,26,'+e[1]+')';g.fill()})}
      if(o.stale)drawIsle(o,o.busy);
      var up=P([o.x,0,o.z])[1]-P([o.x,o.lift*.55,o.z])[1];g.drawImage(o.c,o.box[0],o.box[1]-up,o.c.width/R,o.c.height/R)})}

  function tick(now){var dt=Math.min(.04,(now-last)/1000||.016),more=false;last=now;
    isles.forEach(function(o){var was=o.busy;o.busy=false;
      if(seen&&o.next<o.M.list.length||o.fall.length){o.wait-=dt;o.busy=true;if(o.wait<0){var n=Math.max(1,Math.round(o.M.list.length*dt/1.1));while(n--&&o.next<o.M.list.length)o.fall.push({b:o.M.list[o.next++],t:-Math.random()*.1})}
        o.fall=o.fall.filter(function(f){f.t+=dt;if(f.t<.3)return true;o.here.set(key(f.b.x,f.b.y,f.b.z),f.b);return false})}
      if(o.hops.length){o.busy=true;o.hops=o.hops.filter(function(h){h.t+=dt;if(h.t<.52)return true;o.here.set(key(h.b.x,h.b.y,h.b.z),h.b);return false})}
      if(o.spin&&!grab){o.turn+=o.spin*dt;o.spin*=Math.pow(.12,dt);if(Math.abs(o.spin)<.05)o.spin=0;o.busy=true}
      var a=(o.want-o.lift)*170-o.vl*13;o.vl+=a*dt;o.lift+=o.vl*dt;if(Math.abs(o.want-o.lift)<.003&&Math.abs(o.vl)<.02){o.lift=o.want;o.vl=0}else more=true;
      if(o.busy||was)o.stale=true;if(o.busy||o.stale)more=true});
    draw();if(more)requestAnimationFrame(tick);else run=false}
  function wake(){if(run||!W)return;if(calm){isles.forEach(function(o){o.here=o.M.map;o.next=o.M.list.length;o.fall=[];o.lift=o.want;o.stale=true});draw();return}run=true;last=performance.now();requestAnimationFrame(tick)}

  /* ---- The mouse ---- */
  var inside=function(p,x,y){var c=false;for(var i=0,j=3;i<4;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
  var hit=function(e){var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;for(var i=isles.length-1;i>=0;i--){var o=isles[i],F=o.faces||[];for(var k=F.length-1;k>=0;k--)if(inside(F[k].pts,x,y))return{o:o,f:F[k]}}return null};
  var point=function(o){if(hot===o)return;hot=o;isles.forEach(function(i){i.want=i===o?1:0});links.forEach(function(a){a.classList.toggle('on',!!o&&a.dataset.at===o.k)});cv.style.cursor=home?(o?'pointer':''):'';wake()};
  var pop=function(o,f){var b=f.b,k=key(b.x,b.y,b.z);if(calm||!o.here.has(k)||o.next<o.M.list.length)return;o.here.delete(k);o.hops.push({b:b,n:f.n,t:0});wake()};
  if(home){
    cv.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'){var h=hit(e);point(h&&h.o)}});cv.addEventListener('pointerleave',function(){point(null)});
    cv.addEventListener('click',function(e){var h=hit(e);if(h)links.forEach(function(a){if(a.dataset.at===h.o.k)a.click()})});
    links.forEach(function(a){var o=isles.find(function(i){return i.k===a.dataset.at});a.addEventListener('mouseenter',function(){point(o)});a.addEventListener('mouseleave',function(){point(null)});a.addEventListener('focus',function(){if(a.matches(':focus-visible'))point(o)});a.addEventListener('blur',function(){point(null)})})
  }else{
    el.classList.add('turn');
    cv.addEventListener('pointerdown',function(e){var h=hit(e);if(!h)return;grab={x:e.clientX,th:h.o.turn,h:h,far:0,lx:e.clientX,lt:performance.now(),v:0};h.o.spin=0;cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',function(e){if(!grab)return;var n=performance.now(),d=e.clientX-grab.x,k=big?230:90,o=grab.h.o;grab.far=Math.max(grab.far,Math.abs(d));if(grab.far>5){o.turn=grab.th-d/k;grab.v=grab.v*.6-(e.clientX-grab.lx)/k/Math.max(.001,(n-grab.lt)/1000)*.4;o.stale=true;if(calm)draw();else wake()}grab.lx=e.clientX;grab.lt=n});
    var end=function(){if(!grab)return;var q=grab;grab=null;if(q.far<=5)pop(q.h.o,q.h.f);else if(!calm&&performance.now()-q.lt<80)q.h.o.spin=Math.max(-9,Math.min(9,q.v));wake()};
    cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',function(){grab=null})}

  var show=function(){if(seen)return;seen=true;isles.forEach(function(o){o.stale=true});wake()};
  if(window.ResizeObserver)new ResizeObserver(size).observe(el);else addEventListener('resize',size);
  size();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){W=0;size()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es,me){if(es.some(function(e){return e.isIntersecting})){me.disconnect();show()}},{threshold:.3}).observe(el);else show()}

document.querySelectorAll('[data-blocks]').forEach(Stage);

/* ---- The home page's bar: which part you are looking at ---- */
var tabs=Array.from(document.querySelectorAll('.places a'));
if(tabs.length&&'IntersectionObserver' in window){
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)tabs.forEach(function(a){a.classList.toggle('on',a.hash==='#'+e.target.id)})})},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('#top,.sec').forEach(function(s){spy.observe(s)})}
})();
