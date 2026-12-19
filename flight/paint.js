/* The paper scenery, beetle and plant plates are raster artwork. Gate positions use the physics engine. */
(function(root){
'use strict';
const F=window.FlightEngine,canvas=document.getElementById('sky'),ctx=canvas.getContext('2d');
const load=(path)=>{const im=new Image();im.src=path;return im;};
const sky=[load('dawn.webp'),load('blueprint.webp')],bug=load('glider.webp'),plants={};
for(const r of F.routes){
  for(const n of [...r.plants,...(r.wingPlants||[])]){
    if(!plants[n])plants[n]=load('../garden/art/specimen-'+String(n).padStart(2,'0')+'.webp');
  }
}
const valid=im=>im&&im.complete&&im.naturalWidth>0;
let W=1,H=1,scale=1;
function resize(){
  const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;
  scale=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
}
new ResizeObserver(resize).observe(canvas);resize();
function field(){
  const top=W<600?114:122;const bottom=W<600?H-77:H-86;
  return {top,bottom,h:Math.max(175,bottom-top)};
}
function absY(y){const f=field();return f.top+f.h*y;}
function userY(clientY){const f=field();return F.limit((clientY-canvas.getBoundingClientRect().top-f.top)/f.h,.075,.925);}
function heroX(s){return W*(s.leg?.76:.24);}
function tile(im,time,staticScene){
  if(!valid(im)){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a6d8ce');g.addColorStop(1,'#ece9bd');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);return;}
  const sw=Math.max(W,H*im.naturalWidth/im.naturalHeight),off=staticScene?(sw-W)*.46:((time%2+2)%2)*sw;
  for(let n=-1;n<=3;n++){
    const x=n*sw-off;if(x>W||x+sw<0)continue;
    ctx.save();ctx.translate(x+(Math.abs(n)%2?sw:0),0);if(Math.abs(n)%2)ctx.scale(-1,1);ctx.drawImage(im,0,0,sw,H);ctx.restore();
  }
}
function stamp(img,x,y,w,h,rot=0,alpha=1){
  if(!valid(img))return;
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
}
function label(str,x,y,fill='#163d40',color='#fff0c4',font=13){
  ctx.save();ctx.font='750 '+font+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const width=ctx.measureText(str).width+17;
  x=F.limit(x,width/2+2,W-width/2-2);
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x-width/2,y-font*.84,width,font*1.7,5);ctx.fill();ctx.fillStyle=color;ctx.fillText(str,x,y+.5);ctx.restore();
}
function pollen(x,y,size,t,active){
  ctx.save();ctx.translate(x,y);ctx.rotate(t*.28);ctx.globalAlpha=active?1:.64;
  ctx.fillStyle=active?'#db902b':'#244e65';ctx.strokeStyle=active?'#fff1be':'#eabf6b';ctx.lineWidth=2;
  for(let j=0;j<6;j++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,-size*.6,size*.31,size*.53,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.fillStyle='#fff2b8';ctx.beginPath();ctx.arc(0,0,size*.34,0,Math.PI*2);ctx.fill();ctx.restore();
}
function ribbon(x,start,end,w,top,edition){
  const dir=top?1:-1,span=end-start;
  const palette=edition?['#234a58','#3d7380','#759698','#afc5b0']:['#6b482e','#a87843','#d5a55d','#ebca87'];
  ctx.save();const g=ctx.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,palette[0]);g.addColorStop(.48,palette[2]);g.addColorStop(.52,palette[1]);g.addColorStop(1,palette[3]);
  ctx.fillStyle=g;ctx.strokeStyle=palette[0];ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x-w*.7,start);ctx.lineTo(x+w*.64,start);ctx.bezierCurveTo(x+w*.3,start+span*.36,x+w*.46,end-dir*w*.4,x+w*.26,end);ctx.lineTo(x,end-dir*w*.15);ctx.lineTo(x-w*.30,end);ctx.bezierCurveTo(x-w*.33,end-dir*w*.46,x-w*.59,start+span*.34,x-w*.7,start);ctx.fill();ctx.stroke();
  ctx.strokeStyle=palette[3];ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-w*.24,start);ctx.lineTo(x+w*.06,end-dir*5);ctx.stroke();
  const lines=Math.floor(Math.abs(span)/26);
  for(let i=1;i<lines;i++){const yy=start+span*i/lines;ctx.strokeStyle=palette[1];ctx.beginPath();ctx.moveTo(x+w*.02,yy);ctx.lineTo(x-w*.28,yy-dir*8);ctx.stroke();}
  ctx.restore();
}
function gate(s,i,x,t){
  const r=F.routes[s.id],g=F.gate(s,i),f=field(),yy=absY(g.center),half=f.h*g.gap;
  const gapTop=yy-half,gapBottom=yy+half,w=F.limit(W*.048,19,52),active=s.page===g.page;
  if(x<-100||x>W+100)return;
  ctx.save();
  const stationSpecies=r.wingPlants&&g.original%2===0?r.wingPlants[s.wing]:r.plants[i%2];
  const plant=plants[stationSpecies];
  ribbon(x,-8,gapTop,w,true,g.page);ribbon(x,H+12,gapBottom,w,false,g.page);
  // Small real botanical crowns grow out of each physical page edge.
  const crown=F.limit(W*.115,44,132);
  stamp(plant,x,gapTop-crown*.51,crown,crown,Math.PI);
  stamp(plant,x,gapBottom+crown*.51,crown,crown,0);
  ctx.strokeStyle=active?'#fff4b9':'#d0bb8b';ctx.lineWidth=2;
  ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(x,gapTop+3);ctx.lineTo(x,gapBottom-3);ctx.stroke();ctx.setLineDash([]);
  if(!active){
    const g1=ctx.createLinearGradient(x-w*.22,0,x+w*.22,0);
    g1.addColorStop(0,'#293f4dbf');g1.addColorStop(.52,'#2c4552ed');g1.addColorStop(1,'#55717cc7');ctx.fillStyle=g1;ctx.fillRect(x-w*.26,gapTop,w*.52,half*2);
    ctx.strokeStyle='#f0c37f';ctx.lineWidth=2;
    for(let row=gapTop+12;row<gapBottom-4;row+=25){ctx.beginPath();ctx.moveTo(x-4,row-4);ctx.lineTo(x+4,row+4);ctx.moveTo(x+4,row-4);ctx.lineTo(x-4,row+4);ctx.stroke();}
  } else{
    ctx.strokeStyle='#fff6c8';ctx.lineWidth=3;
    [gapTop+2,gapBottom-2].forEach((y,j)=>{const d=j?-1:1;ctx.beginPath();ctx.moveTo(x-10,y+d*5);ctx.lineTo(x,y);ctx.lineTo(x+10,y+d*5);ctx.stroke();});
  }
  const text=g.page?'◇ 藍曬':'▰ 手彩';label(text,x,Math.max(27,gapTop-(W<600?15:17)),g.page?'#264d61':'#694a2c','#fff2d4',W<600?10:12);
  if(s.id===1&&W>580){
    const velocity=F.gate(s,i,s.travel+.2).center-g.center;
    ctx.fillStyle='#254c53';ctx.font='bold 18px system-ui';ctx.fillText(velocity>0?'↓':'↑',x+w*.65,yy);
  }
  ctx.restore();
}
function insect(x,y,width,page,face,t,moving,velocity){
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);
  ctx.rotate(F.limit(velocity*.30,-.17,.17)+(moving?Math.sin(t*6.4)*.022:0));
  const right=page?'#e4f0cc':'#fff2bd';
  if(moving){
    ctx.strokeStyle=right;ctx.lineWidth=Math.max(1,width/70);ctx.globalAlpha=.52;
    for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-width*.46,-width*.04+j*width*.065);ctx.bezierCurveTo(-width*.70,-width*.09+j*width*.065,-width*.93,width*.06+j*width*.07,-width*1.15,width*.01+j*width*.06);ctx.stroke();}
    ctx.globalAlpha=1;
  }
  if(valid(bug)){
    const ratio=bug.naturalHeight/bug.naturalWidth;
    ctx.shadowColor='rgba(20,33,29,.48)';ctx.shadowBlur=width*.046;ctx.shadowOffsetY=width*.025;
    ctx.drawImage(bug,-width*.63,-width*ratio*.54,width,width*ratio);
  }else{
    ctx.fillStyle='#ba8239';ctx.beginPath();ctx.ellipse(0,0,width*.3,width*.12,-.12,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function hangar(id,t,reduce){
  tile(sky[0],0,true);const r=F.routes[id],small=W<600;
  const x=small?W*.67:W*.76,y=small?Math.max(80,H*.222):H*.38;
  const hw=small?F.limit(W*.48,105,215):F.limit(W*.245,160,340);
  const py=y+(reduce?0:Math.sin(t*1.3)*5);
  ctx.save();ctx.strokeStyle='rgba(213,158,76,.64)';ctx.lineWidth=1.7;ctx.setLineDash([3,8]);ctx.beginPath();ctx.moveTo(x-hw*.15,py+hw*.03);ctx.bezierCurveTo(x-hw*.69,py+hw*.34,x-hw*.62,py-hw*.42,x-hw*.86,py-hw*.32);ctx.bezierCurveTo(x-hw*1.03,py-hw*.24,x-hw*.88,py+hw*.12,x-hw*.66,py-hw*.03);ctx.stroke();ctx.restore();
  insect(x,py,hw,0,1,t,!reduce,0);
  if(!small){const edge=F.limit(W*.22,160,325);stamp(plants[r.plants[0]],W*.93,H*.96,edge,edge,-.13);}
}
function render(s,id,t,reduce,showHangar){
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);
  if(showHangar){hangar(id,t,reduce);return;}
  const r=F.routes[s.id],p=s.travel,sgn=s.leg?-1:1,hero=heroX(s);
  const bgTime=reduce?0:((s.leg?r.length-p:p)*.018);
  tile(sky[s.page],bgTime,reduce);
  const rate=W*(W<600?.207:.196);
  if(s.leg){ctx.fillStyle='rgba(64,44,83,.11)';ctx.fillRect(0,0,W,H);}
  if(!reduce){
    ctx.save();ctx.globalAlpha=s.page?.40:.62;ctx.strokeStyle=s.page?'#c9dbcb':'#fff0c6';ctx.lineWidth=1;
    const b=F.breeze(s)*80;
    for(let i=0;i<10;i++){const k=(i*.1131+.23)%1, j=(i*.237)%1;
      const x=((k*W-sgn*t*(13+6*j)+W*55)%W),y=(.16+.62*j)*H+Math.sin(t*.74+i)*8;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+9,y+b*.18,x+21,y+b*.22);ctx.stroke();}
    ctx.restore();
  }
  if(s.phase!=='turn'){
    for(let i=0;i<r.specs.length;i++){
      const g=F.gate(s,i),x=hero+sgn*(g.when-p)*rate;
      if(!s.motes[i]){
        const mx=hero+sgn*(g.moteWhen-p)*rate;
        if(mx>-28&&mx<W+28)pollen(mx,absY(g.moteY),W<600?6.5:9,reduce?0:t,s.page!==g.page);
      }
      gate(s,i,x,t);
    }
    if(!s.leg&&p>r.length-2.2){const x=hero+(r.length-p)*rate;pollen(x,absY(.50),W<600?20:28,t,false);}
  }
  let x=hero,y=absY(s.y),face=sgn;
  if(s.phase==='turn'){
    const k=F.limit(1-s.turn/1.4,0,1),e=k*k*(3-2*k);
    x=W*(.24+.52*e);y-=reduce?0:Math.sin(Math.PI*k)*Math.min(45,H*.08);face=k<.5?1:-1;
  }
  insect(x,y,F.limit(W*.082,45,91),s.page,face,t,!reduce,s.v);
  if(s.leg||s.phase==='turn')pollen(x-face*F.limit(W*.045,20,42),y+11,6,t,true);
  if(s.hitFlash>.08){ctx.strokeStyle='#ae563b';ctx.lineWidth=4;ctx.strokeRect(2,2,W-4,H-4);}
  if(s.flipFlash>.03&&!reduce){ctx.fillStyle='rgba(238,223,170,'+(s.flipFlash*.31)+')';ctx.fillRect(0,0,W,H);}
}
root.FlightPaint={render,userY};
})(window);
