(function(root){
'use strict';
const E=root.RiftEngine;
function rand(s){const y=Math.sin(s*17.71+13.28)*41876.32;return y-Math.floor(y)}
function poly(c,pts,fill,stroke,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function path(c,pts,stroke,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
}
function disk(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function oval(c,x,y,rx,ry,color,angle=0){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,Math.PI*2);c.fillStyle=color;c.fill()}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
// Each habitat uses a layered cut-paper silhouette. All active symbols are drawn in board space.
function fern(c,x,y,scale,lean,col){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(lean);c.fillStyle=col;
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-10,-76,26,-145);c.quadraticCurveTo(-3,-71,2,0);c.fill();
 for(let j=1;j<12;j++){
  const t=j/12,px=26*t*t-6*Math.sin(t*Math.PI),py=-145*t,len=43*Math.sin(Math.PI*(t*.9+.07));
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+side*len*.4,py-22,px+side*len,py-25-10*t);c.quadraticCurveTo(px+side*len*.65,py-2,px,py+1);c.fill();
  }
 }
 c.restore()
}
function mushroom(c,x,y,s,col,shine){
 c.save();c.translate(x,y);c.scale(s,s);
 poly(c,[[-3,0],[0,-46],[4,-47],[6,0]],col);
 c.fillStyle=col;c.beginPath();c.moveTo(-25,-39);c.quadraticCurveTo(-3,-85,23,-44);c.quadraticCurveTo(9,-49,-25,-39);c.fill();
 if(shine){path(c,[[-21,-41],[-8,-47],[3,-48],[20,-45]],shine,1);for(let j=0;j<5;j++)path(c,[[-7+j*4,-47],[j*3-9,-53]],shine,.65)}
 c.restore()
}
function backdrop(c,W,H,r,id,art){
 const grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,r.sky);grad.addColorStop(.65,r.deep);grad.addColorStop(1,'#101912');c.fillStyle=grad;c.fillRect(0,0,W,H);
 glow(c,W*.52,H*.43,W*.43,r.color+'1c');
 if(art&&art.width>0){
  const k=Math.max(W/art.width,H/art.height), aw=art.width*k,ah=art.height*k;
  c.save();c.globalAlpha=.86;c.drawImage(art,(W-aw)/2,(H-ah)*.47,aw,ah);c.restore();
  c.fillStyle=r.sky+'38';c.fillRect(0,0,W,H);
  glow(c,W*.49,H*.58,W*.35,r.deep+'ab');
  return;
 }
 // Delicate fibres and cut silhouettes also work while the illustration is loading.
 for(let i=0;i<100;i++){const x=rand(i+id)*W,y=rand(i+37)*H;path(c,[[x,y],[x+5+rand(i+8)*24,y-1.8]],r.color+'0c',1)}
 for(let j=0;j<3;j++){
  const top=H*(.24+j*.12),points=[[0,H],[0,top]];
  for(let x=0;x<=W+30;x+=24)points.push([x,top+Math.sin(x/(W*.16)+j*3.7+id)*H*.045+Math.cos(x/57+j)*6]);
  points.push([W,H]);poly(c,points,['#23362c4d','#172e2582','#12261e99'][j]);
 }
 for(let i=0;i<25;i++){
  const x=rand(i+31)*W,y=H*(.26+rand(i+89)*.73);
  if(x>W*.16&&x<W*.86)continue;
  const s=(.18+rand(i+100)*.85)*Math.min(1.2,H/390);
  if(r.flora==='shroom')mushroom(c,x,y,s*1.45,'#0e2830',r.color+'42');
  else if(r.flora==='reed'){path(c,[[x+10,y],[x-10*s,y-95*s]],'#283024',2*s);for(let j=0;j<5;j++)oval(c,x-j*.9*s,y-(46+j*8)*s,7*s,18*s,'#343b28',-.6);}
  else fern(c,x,y,s,(i%2?1:-1)*rand(i+57)*1.2,r.flora==='rose'?'#332836':'#1a3026');
 }
 for(let i=0;i<7;i++){let x=i<4?W*(.02*i-.01):W*(.89+.03*(i-4));if(r.flora==='shroom')mushroom(c,x,H+13,.8+rand(i+154)*1.4,'#092126',r.color+'35');else fern(c,x,H+18,(.7+rand(i+151)*.8)*Math.min(1,H/360),(i<4?.33:-.6)+(rand(i+160)-.5)*1.3,r.flora==='rose'?'#201c26':'#0c2019')}
}
function paperTile(c,x,y,a,b,deep,m,p,r,s,options){
 const k=m.cells[p],gone=k==='!'&&!!(m.bridges.get(p)&s.broken);
 const diamond=(rise=0,frac=1)=>[[x,y-b*frac+rise],[x+a*frac,y+rise],[x,y+b*frac+rise],[x-a*frac,y+rise]];
 if(gone){
  poly(c,diamond(deep*.8,.85),'#101d1d','#93a39645');path(c,[[x-a*.66,y+deep*.8],[x-a*.24,y+deep*.8+b*.24],[x+a*.23,y+deep*.8-b*.2],[x+a*.47,y+deep*.8]],'#919077',1);return
 }
 const face=(k==='~'?'#b78947':k==='!'?'#aa8c6d':k==='d'?'#30495a':k==='l'?'#80a69e':r.tile),edge=k==='d'?'#64898d':r.edge;
 poly(c,[[x-a,y],[x,y+b],[x,y+b+deep],[x-a,y+deep*.73]],r.side,'#212f2866',.7);
 poly(c,[[x+a,y],[x,y+b],[x,y+b+deep],[x+a,y+deep*.73]],r.shadow,'#15291f77',.8);
 for(let i=0;i<2;i++){const q=2+i*3;path(c,[[x-a+1,y+q],[x,y+b+q+1],[x+a-1,y+q]],'#e4ceb544',.65)}
 poly(c,diamond(),face,edge,1);
 const wash=c.createLinearGradient(x-a,y-b,x+a,y+b);
 wash.addColorStop(0,'#fff4c32b');wash.addColorStop(.46,'#fff6de09');wash.addColorStop(1,'#282d2333');poly(c,diamond(-.2,.985),wash,null);
 // Engraved paper fibres and printed registration lines keep adjacent tiles readable.
 for(let f=0;f<22;f++){const rx=(rand(p*197+f*3.1)-.5)*1.75, ry=(rand(p*91+f*5.71)-.5)*1.7*(1-Math.abs(rx));const px=x+rx*a,py=y+ry*b;path(c,[[px,py],[px+a*.035,py-b*.026]],f%3?'#fffbe32b':'#403f3132',.7)}
 if(k==='.'&&p%4!==1){
  c.save();c.translate(x,y);c.rotate((p%3-1)*.34);const len=a*.49;path(c,[[-len*.72,len*.16],[-len*.2,.5],[len*.7,-len*.18]],'#3f513c47',.92);
  for(let f=-2;f<3;f++){const px=f*len*.19,py=-px*.22;for(const side of [-1,1]){c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px-2,py-side*len*.12,px+len*.18,py-side*len*.15);c.quadraticCurveTo(px+len*.10,py,px,py);c.fillStyle='#40543b39';c.fill()}}
  c.restore()
 }
 for(let i=0;i<5;i++){const u=(rand(p*11+i)-.5)*1.44,v=(rand(p*19+i)-.5)*.55;const dx=x+a*(u*(1-Math.abs(v))),dy=y+b*v;path(c,[[dx,dy],[dx+a*.13,dy-b*.08]],'#f4ebc844',.8)}
 if(k==='~'){
  poly(c,diamond(-.5,.88),'#be873fe6','#ffdd90',1);
  for(let i=-1;i<=1;i++){let off=b*i*.21;c.beginPath();c.moveTo(x-a*.48,y+off);c.bezierCurveTo(x-a*.14,y-b*.55+off,x+a*.12,y+b*.42+off,x+a*.48,y+off-b*.16);c.strokeStyle=i===0?'#fff1a2':'#f5c56a';c.lineWidth=Math.max(1,a*.042);c.stroke();}
 }else if(k==='!'){
  poly(c,diamond(-.2,.86),'#bca373',null);
  path(c,[[x-a*.55,y-b*.36],[x-a*.16,y-b*.05],[x-a*.31,y+b*.11],[x+a*.08,y+b*.13],[x+a*.03,y+b*.32],[x+a*.32,y+b*.56]],'#5e4838',Math.max(1,a*.055));
  path(c,[[x-a*.16,y-b*.04],[x+a*.13,y-b*.19],[x+a*.2,y-b*.37]],'#6c5741',1.1);
 }else if(k==='d'){
  oval(c,x,y,a*.44,b*.44,'#2b3b51');c.beginPath();c.moveTo(x-a*.42,y);c.quadraticCurveTo(x,y-b*.65,x+a*.42,y);c.quadraticCurveTo(x,y+b*.65,x-a*.42,y);c.strokeStyle='#c1b6e5';c.lineWidth=1.5;c.stroke();disk(c,x,y,b*.18,'#b2b7e5');
 }else if(k==='l'){
  glow(c,x,y-b*.5,a*.83,'#7fe8d87a');mushroom(c,x,y+b*.04,a/72,'#437e79','#a8fff4');mushroom(c,x+a*.24,y+b*.14,a/125,'#589f8d','#b3ffe7');disk(c,x-a*.05,y-b*.77,a*.065,'#c4fff6');
 }else if(k==='@'){
  oval(c,x,y,a*.49,b*.52,'#4d5140');oval(c,x,y+1,a*.40,b*.39,'#314a40');oval(c,x,y,a*.27,b*.24,'#1e3228');
  for(let i=0;i<9;i++){const angle=i/9*Math.PI*2;path(c,[[x+Math.cos(angle)*a*.42,y+Math.sin(angle)*b*.39],[x+Math.cos(angle+.44)*a*.49,y+Math.sin(angle+.44)*b*.51]],'#ead6a0',1.5)}
 }
 if(options.target){poly(c,diamond(-.5,.92),null,options.hint?'#fff8e0':'#e5f1b47a',options.hint?3:1.6);
  if(!['@','*','+','l','d','!','~'].includes(k)){oval(c,x,y,a*.095,b*.1,'#f1edbb')}}
}
function icon(c,x,y,u,kind,t){
 c.save();c.translate(x,y);c.scale(u,u);const h=2*Math.sin(t*.0024);c.translate(0,h);
 if(kind==='*'){
  glow(c,0,-12,34,'#ffdf8c88');
  poly(c,[[-11,-6],[-6,-25],[9,-30],[12,-12],[1,-3]],'#f7df98','#fff2bd',1.4);
  poly(c,[[1,-3],[4,-21],[9,-30],[12,-12]],'#d5a854');path(c,[[-7,-12],[-2,-15],[1,-21]],'#af8047',1.1);
 }else{
  glow(c,0,-8,23,'#f6ae4e66');
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5-Math.PI*.5;oval(c,Math.cos(a)*6,-9+Math.sin(a)*5,4.5,3.3,'#fbcb72',a)}disk(c,0,-9,2.8,'#fff0a2')
 }c.restore()
}
function insect(c,x,y,u,dx,dy,carrying,t){
 const a=(dx||dy)?Math.atan2(dy,dx)+Math.PI/2:-.38;
 c.save();c.translate(x,y);c.scale(u,u);oval(c,1,3,15,6,'#1c302d88');c.translate(0,-5);
 c.rotate(a);const wig=Math.sin(t*.015)*.7;
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){const off=-7+i*6;path(c,[[side*5,off],[side*(9+i*.8),off-2],[side*(12.5+i),off+3+wig]],'#283228',1.5)}
  path(c,[[side*2,-11],[side*5,-18],[side*9,-20]],'#283228',1.5);
 }
 oval(c,0,-9,5.8,5.3,'#273329');
 oval(c,0,0,9.3,12.4,'#47392a');
 oval(c,-3.7,0,4.5,10.5,'#d8934e',.025);oval(c,3.7,0,4.5,10.5,'#af633a',-.025);
 oval(c,-5,-3,1.3,4,'#f3ba74',.14);if(carrying){glow(c,2,1,11,'#a2fff7aa');disk(c,1,1,4,'#6ebdcc');disk(c,-.25,-.2,1.4,'#e9ffff')}
 c.restore()
}
function create(canvas,getGame){
 const c=canvas.getContext('2d'), bg=document.createElement('canvas');
 let geom=null,anim=null,hover=null,angle=[0,-1],frame,last=0,cleaned=false,art=null;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layout(){
  const {m,r}=getGame(); const rect=canvas.getBoundingClientRect(), W=Math.round(rect.width),H=Math.round(rect.height);if(!W||!H)return;
  const coords=[];
  for(let p=0;p<m.cells.length;p++)if(m.cells[p]!=='#')coords.push([p%m.w,Math.floor(p/m.w)]);
  const xx=coords.map(([x,y])=>x-y), yy=coords.map(([x,y])=>x+y);
  const x0=Math.min(...xx),x1=Math.max(...xx),y0=Math.min(...yy),y1=Math.max(...yy);
  const pad=W<560?16:47, vertical=W<560?44:62,asp=.53;
  const a=Math.min((W-pad*2)/(x1-x0+2),(H-vertical*2)/(asp*(y1-y0+2)),W<600?39:60);
  const b=a*asp, dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);
  bg.width=W;bg.height=H;backdrop(bg.getContext('2d'),W,H,r,m.id,art);
  const ox=W/2-(x0+x1)*a/2,oy=H*.50-(y0+y1)*b/2+2;
  geom={W,H,a,b,ox,oy,order:coords.map(([x,y])=>y*m.w+x).sort((u,v)=>((u%m.w)+Math.floor(u/m.w))-((v%m.w)+Math.floor(v/m.w)))};
 }
 function pos(p){const {a,b,ox,oy}=geom,{m}=getGame(),x=p%m.w,y=Math.floor(p/m.w);return [ox+(x-y)*a,oy+(x+y)*b]}
 function render(time){
  const {m,r,s,hintTo}=getGame();if(!geom)layout();if(!geom)return;
  const {W,H,a,b,order}=geom;c.clearRect(0,0,W,H);c.drawImage(bg,0,0);
  for(let i=0;i<23;i++){const x=(rand(i+78)*W+Math.sin(time*.00039+i)*5),y=(rand(i+21)*H+Math.cos(time*.00037+i)*4);disk(c,x,y,rand(i+55)*1.1+.5,r.color+(i%3===0?'96':'43'))}
  const unit=Math.min(1.65,Math.max(.57,a/31)),legal=new Set();for(const d of E.directions){const a=E.move(m,s,d.key);if(a)legal.add(a.state.p)}
  c.save();c.shadowColor='#050e13';c.shadowBlur=Math.max(3,a*.16);c.shadowOffsetY=7;
  for(const p of order){const [x,y]=pos(p);if(m.cells[p]==='!'&&(s.broken&m.bridges.get(p)))continue;poly(c,[[x-a*.94,y+3],[x,y-b*.94+3],[x+a*.94,y+3],[x,y+b*.94+3]],'#182321',null)}
  c.restore();
  for(const p of order){
   const [x,y]=pos(p);paperTile(c,x,y,a*.974,b*.974,Math.max(4,b*.48),m,p,r,s,{target:legal.has(p)||p===hover||p===hintTo,hint:p===hintTo});
   const kind=m.cells[p];if((kind==='*'&&!s.shard)||(kind==='+'&&!s.pollen))icon(c,x,y,unit*.8,kind,time+p);
  }
  let [cx,cy]=pos(s.p);if(anim){
   let elapsed=time-anim.at,q=Math.min(1,Math.max(0,elapsed/anim.duration));q=q*q*(3-2*q);
   const f=q*(anim.points.length-1),idx=Math.min(anim.points.length-2,Math.floor(f)),from=pos(anim.points[idx]),to=pos(anim.points[idx+1]),w=f-idx;
   cx=from[0]+w*(to[0]-from[0]);cy=from[1]+w*(to[1]-from[1])-Math.sin(w*Math.PI)*3;
   angle=[to[0]-from[0],to[1]-from[1]];
   for(let i=0;i<5;i++){const j=Math.max(0,f-i*.17),k=Math.min(anim.points.length-2,Math.floor(j)),z=j-k,f0=pos(anim.points[k]),f1=pos(anim.points[k+1]);disk(c,f0[0]*(1-z)+f1[0]*z,f0[1]*(1-z)+f1[1]*z,Math.max(.6,2.3-i*.35),r.color+'78')}
   if(q>=1)anim=null;
  }
  c.beginPath();c.ellipse(cx,cy,a*.45,b*.48,0,0,Math.PI*2);c.lineWidth=1.4;c.strokeStyle='#fff3b7b3';c.stroke();
  insect(c,cx,cy,unit,angle[0],angle[1],s.shard,time);
 }
 function tick(t){if(cleaned)return;if(!document.hidden&&(!last||t-last>=1000/(anim?60:reduce?2:16))){render(reduce&&!anim?1000:t);last=t}frame=requestAnimationFrame(tick)}
 if(typeof Image!=='undefined'){
  const plate=new Image();plate.onload=()=>{art=plate;if(!cleaned){layout();render(performance.now())}};plate.src='../assets/expanse.webp';
 }
 let obs;if(typeof ResizeObserver!=='undefined'){obs=new ResizeObserver(()=>{layout();render(performance.now())});obs.observe(canvas)}else window.addEventListener('resize',layout);
 frame=requestAnimationFrame(tick);
 return {reset(){anim=null;hover=null;layout();render(performance.now())},animate(from,to){anim=reduce?null:{at:performance.now(),points:[from,...to],duration:to.length===1?210:Math.min(440,200+to.length*45)};render(performance.now())},
 hit(x,y){if(!geom)return -1;let best=-1,dist=1.12;for(const p of geom.order){const [a,b]=pos(p);const v=Math.abs(x-a)/geom.a+Math.abs(y-b)/geom.b;if(v<dist){dist=v;best=p}}return best},
 hover(v){hover=v},finish(){cleaned=true;cancelAnimationFrame(frame);obs?.disconnect();window.removeEventListener('resize',layout)}}
}
root.RiftStage={create}
})(window);
