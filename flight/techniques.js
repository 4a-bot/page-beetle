/* The botanical flight course loads separately from the three classic courses. */
(function(root){
'use strict';
const F=typeof module!=='undefined'&&module.exports?require('./engine.js'):root.FlightEngine;
const course=F.routes.length;
const wings=[
  {key:'canopy',plant:15,name:'風傘葵',tool:'定風傘',verb:'張傘',mark:'定風印',sign:'◒',color:'#c3dd8f',desc:'張開傘冠鎖住當下高度一秒。先飛進綠環的高度，再張傘穩住四分之一秒穿環。',hint:'先對準高度，再張傘定高。'},
  {key:'bow',plant:30,name:'脈弓龍舌',tool:'彈弦翼',verb:'彈射',mark:'弓弦印',sign:'⇈',color:'#f0bc74',desc:'扳弦向上彈射，壓住下降時則向下。先留出一段距離，再趁衝刺穿過琥珀環。',hint:'按住飛行方向，再彈射穿環。'},
  {key:'ferry',plant:29,name:'渡舟浮萍',tool:'回潮舟',verb:'借頁',mark:'渡潮印',sign:'◇',color:'#93d8dd',desc:'在本頁留下錨點，借道另一頁。碰到藍環後再按一次，帶著環印返回原高度。',hint:'先借頁、碰環，再按一次返錨。'}
];
F.routes.push({name:'折枝海道',place:'三翼灣',desc:'用植物器官奪取六枚環印，攜籽飛回巢口。',remark:'三翼試飛',plants:[15,29],wingPlants:[15,30,29],wait:2.7,gap:.148,wind:.058,
  specs:[[.52,0,-1],[.32,1,1],[.51,0,1],[.72,1,-1],[.46,1,-1],[.38,0,1]],length:4.2+5*2.7+2});
const r=F.routes[course];
function create(k,practice=false){
  if(!Number.isInteger(k)||!wings[k])throw new Error('unknown botanical wing');
  const s=F.create(course,practice);
  Object.assign(s,{wing:k,ability:0,rest:0,anchorY:.5,anchorPage:0,thrust:-1,activeFrames:0,
    stamps:0,pendingStamp:-1,found:[],uses:0,skillPulse:0,banner:'',bannerFrames:0});
  return s;
}
function ring(s,i){
  const g=F.gate(s,i);
  if(g.original%2!==0)return null;
  return {id:g.original+(s.leg?6:0),page:g.page^1,when:g.when-1.05,y:F.limit(g.center+g.side*.20,.13,.87),side:g.side};
}
function announce(s,line){s.banner=line;s.bannerFrames=74;}
function mark(s,id){
  if(s.found.includes(id))return;
  s.found.push(id);s.stamps++;s.score+=180;s.skillPulse=1;announce(s,wings[s.wing].mark+'已收入 · '+s.stamps+'/6');
}
function returnAnchor(s){
  s.page=s.anchorPage;s.y=s.anchorY;s.v=0;s.cooldown=.18;s.flipFlash=.23;
  s.ability=0;s.rest=45;
  if(s.pendingStamp>=0)mark(s,s.pendingStamp);else announce(s,'已回到氣室錨點');
  s.pendingStamp=-1;
}
function activate(s,axis){
  if(s.phase!=='flight')return;
  if(s.wing===2&&s.ability){returnAnchor(s);return;}
  if(s.ability||s.rest)return;
  s.uses++;s.activeFrames=0;s.skillPulse=.7;s.anchorY=s.y;s.anchorPage=s.page;
  if(s.wing===0){s.ability=63;s.v=0;announce(s,'張傘 · 定高');}
  if(s.wing===1){s.ability=19;s.thrust=axis>0?1:-1;s.v=0;announce(s,s.thrust<0?'向上彈射':'向下彈射');}
  if(s.wing===2){s.ability=112;s.page^=1;s.flipFlash=.24;s.cooldown=.22;announce(s,'借頁 · 再按一次返錨');}
}
function step(s,axis=0,flip=false,power=false,hold=false){
  if(s.phase==='won'||s.phase==='lost')return;
  s.rest=Math.max(0,s.rest-1);s.bannerFrames=Math.max(0,s.bannerFrames-1);s.skillPulse=Math.max(0,s.skillPulse-.035);
  if(power)activate(s,axis);
  const flying=s.phase==='flight',leg=s.leg;
  let steer=axis;
  if(flying&&s.ability){
    s.activeFrames++;
    if(s.wing===0){steer=0;s.y=s.anchorY;s.v=0;}
    if(s.wing===1){steer=0;s.v=s.thrust*.92;}
    if(s.wing===2)flip=false;
  }
  F.step(s,steer,flip,hold);
  if(flying&&s.phase==='flight'&&s.ability){
    if(s.wing===0){s.y=s.anchorY;s.v=0;}
    for(let i=0;i<r.specs.length;i++){
      const t=ring(s,i);
      if(!t||s.found.includes(t.id)||s.pendingStamp===t.id||Math.abs(s.travel-t.when)>.16||
           s.page!==t.page||Math.abs(s.y-t.y)>.075)continue;
      if(s.wing===0&&s.activeFrames>=15)mark(s,t.id);
      if(s.wing===1&&Math.abs(s.y-s.anchorY)>=.082)mark(s,t.id);
      if(s.wing===2){s.pendingStamp=t.id;announce(s,'環印已掛上 · 再按返錨收存');}
    }
    s.ability--;
    if(!s.ability){
      s.rest=s.wing===0?30:45;
      if(s.wing===2){s.pendingStamp=-1;announce(s,'氣室已洩壓，留在借頁處');}
    }
  }
  if(s.phase!=='flight'||s.leg!==leg){s.ability=0;s.pendingStamp=-1;}
}
const api={F,course,r,wings,create,ring,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BotanyWings=api;
})(typeof window==='undefined'?globalThis:window);
