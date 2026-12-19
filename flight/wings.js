(function(){
'use strict';
const B=window.BotanyWings,{F,wings,r}=B,P=window.FlightPaint;
const id=s=>document.getElementById(s),ui={};
for(const k of ['outfit','telemetry','sky','ink','pause','motion','station','rigInfo','bestFlight','launchRig','watchRig','replayRig','practiceRig','pageMeter','tripMeter','hull','stampCount','gateMeter','ringMeter','equipped','useState','useWing','turnPage','bowDir','travel','callout','cover','resultTitle','resultText','resultKicker','wingScore','again','backRig'])ui[k]=id(k);
const picker=[...document.querySelectorAll('[data-wing]')],ctx=ui.ink.getContext('2d');
const params=new URLSearchParams(location.search);
const recordKey='pagebeetle-botanical-flight-v1';
let db={};try{db=JSON.parse(localStorage.getItem(recordKey)||'{}')||{};}catch{}
if(typeof db!=='object'||Array.isArray(db))db={};
const save=()=>{try{localStorage.setItem(recordKey,JSON.stringify(db));}catch{}};
let reduced=typeof db.reduced==='boolean'?db.reduced:matchMedia('(prefers-reduced-motion: reduce)').matches;
let k=Math.max(0,wings.findIndex(w=>w.key===params.get('wing'))),s=null,paused=false,replay=null,cursor=0,axis=0,record=[],lastAxis=0,acc=0,t0=0,clock=0,flip=false,skill=false,castDir=null,downAim=false;
let touch=null,target=null;const keys=new Set();
let W=0,H=0,dpr=1;
const size=()=>{const a=ui.sky.getBoundingClientRect();W=a.width;H=a.height;dpr=Math.min(2,devicePixelRatio||1);ui.ink.width=Math.round(W*dpr);ui.ink.height=Math.round(H*dpr);};
new ResizeObserver(size).observe(ui.sky);size();
function updateMotion(){ui.motion.setAttribute('aria-pressed',String(reduced));ui.motion.textContent='減動 '+(reduced?'開':'關');}
ui.motion.onclick=()=>{reduced=!reduced;db.reduced=reduced;save();updateMotion();};updateMotion();
function selectWing(i){
  k=i;const wing=wings[k],data=db[wing.key]||{};
  picker.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
  ui.rigInfo.textContent=wing.desc;
  ui.bestFlight.textContent=Number.isFinite(data.score)?'個人紀錄　'+data.marks+'/6 枚環印　·　'+data.score+' 分':'此飛具尚無完賽紀錄';
  ui.replayRig.hidden=!Array.isArray(data.last);
}
picker.forEach((b,i)=>b.onclick=()=>selectWing(i));
function clearInput(){keys.clear();flip=false;skill=false;castDir=null;target=null;touch=null;}
function start(play=null,practice=false,jump=false){
  clearInput();s=B.create(k,practice);replay=play;cursor=0;axis=0;record=[];lastAxis=0;paused=false;acc=0;t0=performance.now();downAim=false;
  ui.station.dataset.scene='flight';ui.outfit.hidden=true;ui.telemetry.hidden=false;ui.pause.hidden=false;ui.cover.hidden=true;
  ui.bowDir.hidden=k!==1;ui.useWing.disabled=ui.turnPage.disabled=ui.bowDir.disabled=!!replay;
  ui.equipped.textContent=wings[k].tool;
  if(jump&&replay){while(s.leg===0&&s.phase==='flight'&&s.frame<4000)advance();}
  refresh();
}
function hangar(){
  clearInput();s=null;paused=false;replay=null;ui.station.dataset.scene='hangar';ui.outfit.hidden=false;ui.telemetry.hidden=true;ui.pause.hidden=true;ui.cover.hidden=true;selectWing(k);ui.launchRig.focus();
}
ui.launchRig.onclick=()=>start(null,ui.practiceRig.checked);
ui.watchRig.onclick=()=>start(window.WingProofs[k].commands);
ui.replayRig.onclick=()=>{const a=db[wings[k].key];if(a&&Array.isArray(a.last))start(a.last);};
ui.backRig.onclick=hangar;
function pause(){
  if(!s||paused||['won','lost'].includes(s.phase))return;
  paused=true;clearInput();ui.cover.hidden=false;ui.resultKicker.textContent='折枝海道';ui.resultTitle.textContent='懸停於頁間';ui.resultText.textContent='繼續後從原高度恢復飛行。';ui.wingScore.hidden=true;ui.again.textContent='繼續';ui.again.onclick=resume;ui.again.focus();
}
function resume(){if(!s||s.phase==='won'||s.phase==='lost')return;ui.cover.hidden=true;paused=false;acc=0;t0=performance.now();ui.pause.focus();}
ui.pause.onclick=pause;window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function finish(){
  paused=true;clearInput();const w=wings[k],win=s.phase==='won';
  ui.cover.hidden=false;ui.resultKicker.textContent=w.name+' ／ '+w.tool;ui.resultTitle.textContent=win?'翅籽已歸巢':'護翼已耗盡';
  ui.resultText.textContent=win?(s.stamps===6?'六枚'+w.mark+'都隨翅籽抵達。':w.hint):'下一次可先守住葉門，再繞向另一紙頁上的環印。';
  ui.wingScore.hidden=false;ui.wingScore.textContent='葉門 '+s.gates+'/12　·　'+w.mark+' '+s.stamps+'/6　·　'+s.score+' 分'+(s.practice?'（練習）':replay?'（回放）':'');
  if(!replay&&!s.practice){
    const a=db[w.key]||(db[w.key]={});a.last=record;
    if(win){a.score=Math.max(s.score,a.score||0);a.marks=Math.max(s.stamps,a.marks||0);}save();
  }
  ui.again.textContent=replay?'自己起飛':'同翼再飛';ui.again.onclick=()=>start(null,s.practice);ui.again.focus();
}
function actionable(){return s&&!paused&&!replay&&s.phase==='flight';}
function power(a=null){if(actionable()){skill=true;castDir=a;}}
ui.useWing.onclick=()=>power(k===1?(downAim?1:-1):null);
ui.turnPage.onclick=()=>{if(actionable())flip=true;};ui.bowDir.onclick=()=>{downAim=!downAim;refresh();};
window.addEventListener('keydown',e=>{
  if(!s)return;const a=e.key.toLowerCase();
  if((a==='escape'||a==='p')&&!e.repeat){e.preventDefault();if(paused)resume();else pause();return;}
  if(!actionable())return;
  if(['arrowup','w','arrowdown','s',' ','x'].includes(a))e.preventDefault();
  if(a==='arrowup'||a==='w')keys.add('up');
  if(a==='arrowdown'||a==='s')keys.add('down');
  if(a===' '&&!e.repeat)flip=true;
  if(a==='x'&&!e.repeat)power(k===1?(keys.has('down')?1:keys.has('up')?-1:downAim?1:-1):null);
});
window.addEventListener('keyup',e=>{const a=e.key.toLowerCase();if(a==='arrowup'||a==='w')keys.delete('up');if(a==='arrowdown'||a==='s')keys.delete('down');});
ui.sky.addEventListener('pointerdown',e=>{if(!actionable()||touch)return;touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};ui.sky.setPointerCapture(e.pointerId);e.preventDefault();});
ui.sky.addEventListener('pointermove',e=>{if(!touch||touch.id!==e.pointerId)return;if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>6)touch.moved=true;if(touch.moved)target=P.userY(e.clientY);});
function endTouch(e,cancel){if(!touch||touch.id!==e.pointerId)return;if(!touch.moved&&!cancel&&actionable())flip=true;touch=null;target=null;}
ui.sky.addEventListener('pointerup',e=>endTouch(e,false));ui.sky.addEventListener('pointercancel',e=>endTouch(e,true));
function advance(){
  let turn=false,powerOn=false;
  if(replay){
    const c=replay[cursor];if(c&&c[0]===s.frame){axis=c[1];turn=!!c[2];powerOn=!!c[3];cursor++;}
  }else{
    if(target!==null){const delta=target-s.y-s.v*.13;axis=Math.abs(delta)<.011?0:Math.sign(delta);}
    else axis=Number(keys.has('down'))-Number(keys.has('up'));
    turn=flip;powerOn=skill;if(skill&&castDir!==null)axis=castDir;
    flip=false;skill=false;castDir=null;
    if(!s.practice&&(axis!==lastAxis||turn||powerOn)){record.push([s.frame,axis,Number(turn),Number(powerOn)]);lastAxis=axis;}
  }
  B.step(s,axis,turn,powerOn);
}
function refresh(){
  if(!s)return;const w=wings[k],leg=s.leg?'返航':'去程',i=r.specs.findIndex((_,j)=>!s.cleared[j]);
  ui.pageMeter.textContent=s.page?'◇ 藍曬':'▰ 手彩';ui.tripMeter.textContent=(replay?'觀摩 · ':'')+(s.phase==='turn'?'取籽':leg);
  ui.hull.textContent=s.practice?'∞ 護翼':'護翼 '+s.lives+'/3';ui.stampCount.textContent='環印 '+s.stamps+'/6';
  ui.travel.style.width=((s.leg+Math.min(1,s.travel/r.length))*50)+'%';
  const armed=s.ability>0;
  ui.useWing.textContent=(k===2&&armed?'返錨':w.verb)+' X';ui.bowDir.textContent=downAim?'↓ 朝下':'↑ 朝上';
  ui.useState.textContent=armed?(k===2?'氣室 '+(s.ability/60).toFixed(1)+' 秒':'發動中'):s.rest?'恢復 '+(s.rest/60).toFixed(1)+' 秒':'可發動';
  if(s.phase==='turn'){ui.gateMeter.textContent='已採籽 · 風向反轉';ui.ringMeter.textContent='回程鏡射葉門位置，紙頁對調。';}
  else if(i>=0&&s.phase==='flight'){
    const g=F.gate(s,i),t=B.ring(s,i);
    ui.gateMeter.textContent='葉門 '+(i+1)+'/6　'+(g.page?'◇ 藍曬':'▰ 手彩')+' · '+(g.center<.4?'高空':g.center>.6?'低空':'中層');
    if(t&&t.when+.16>=s.travel&&!s.found.includes(t.id)){ui.ringMeter.textContent=w.mark+'　'+(t.page?'藍曬':'手彩')+' · '+(t.y<.4?'高空':t.y>.6?'低空':'中層')+'　'+Math.max(0,t.when-s.travel).toFixed(1)+' 秒';}
    else ui.ringMeter.textContent=s.pendingStamp>=0?'環印在舟上，按返錨收存。':'守住葉門，對準缺口。';
  }else{ui.gateMeter.textContent=s.leg?'即將入巢':'前方採籽';ui.ringMeter.textContent='';}
  const line=s.bannerFrames>0?s.banner:s.feedback>0?s.last:'';
  if(ui.callout.textContent!==line)ui.callout.textContent=line;
}
function draw(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  const w=wings[k],ink=w.color;
  if(!s)return;
  if(s.phase!=='flight')return;
  const hero=W*(s.leg?.76:.24),dir=s.leg?-1:1,rate=W*(W<600?.207:.196),top=W<600?114:122,fieldH=Math.max(175,(W<600?H-77:H-86)-top);
  const cy=y=>top+fieldH*y;
  for(let i=0;i<r.specs.length;i++){
    const t=B.ring(s,i);if(!t||s.found.includes(t.id)||s.pendingStamp===t.id)continue;
    const x=hero+dir*(t.when-s.travel)*rate,y=cy(t.y);if(x<10||x>W-10)continue;
    const rad=W<600?16:22,active=s.page===t.page;
    ctx.save();ctx.translate(x,y);ctx.lineWidth=3;ctx.strokeStyle=active?ink:'#476877';ctx.shadowColor='#173b2f';ctx.shadowBlur=3;ctx.beginPath();ctx.ellipse(0,0,rad*.72,rad*1.18,dir*.12,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;
    ctx.fillStyle=active?'#204f42eb':'#233c48eb';ctx.beginPath();ctx.arc(0,-rad*1.18,8,0,Math.PI*2);ctx.fill();ctx.fillStyle=ink;ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(w.sign,0,-rad*1.18);ctx.restore();
  }
  if(!s.ability&&!s.skillPulse)return;
  const x=hero,y=cy(s.y),radius=Math.max(22,Math.min(43,W*.046));ctx.save();ctx.strokeStyle=ink;ctx.fillStyle=ink+'4d';ctx.lineWidth=2.6;ctx.shadowBlur=reduced?0:5;ctx.shadowColor='#193f2e';
  if(k===0){ctx.beginPath();ctx.moveTo(x-radius,y-14);ctx.quadraticCurveTo(x,y-radius*1.6,x+radius,y-14);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x-radius,y-14);ctx.lineTo(x,y+4);ctx.lineTo(x+radius,y-14);ctx.stroke();}
  if(k===1){for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(x-dir*(8+j*7),y-s.thrust*(5+j*5));ctx.lineTo(x-dir*(18+j*6),y-s.thrust*(19+j*7));ctx.stroke();}}
  if(k===2&&s.ability){const ay=cy(s.anchorY);ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-dir*48,(y+ay)/2,x-dir*21,ay);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(x-dir*21,ay,12,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.restore();
}
function loop(time){
  const dt=t0?Math.min(.1,(time-t0)/1000):0;t0=time;
  if(!paused)clock+=dt;
  if(s&&!paused){acc+=dt;while(acc>=F.DT&&!paused){advance();acc-=F.DT;if(s.phase==='won'||s.phase==='lost')finish();}refresh();}
  P.render(s,B.course,clock,reduced,!s);draw();requestAnimationFrame(loop);
}
selectWing(k);if(params.get('watch')==='1')start(window.WingProofs[k].commands,false,params.get('leg')==='return');
requestAnimationFrame(loop);
})();
