(function(){
'use strict';
const F=window.FlightEngine,P=window.FlightPaint,$=s=>document.querySelector(s);
const el={};for(const id of ['station','hangar','hud','help','pause','hover','motion','routeName','zone','brief','best','practice','lastReplay','launch','watch','flip','edition','trip','lives','score','progressLabel','progress','forecast','notice','veil','dialogTitle','dialogKicker','dialogText','record','resume','exit'])el[id]=$( '#'+id);
const buttons=[...document.querySelectorAll('[data-route]')];
const storageKey='pagebeetle-flight-v1';let memory={};
try{memory=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(memory));}catch{}}
const settings=memory.settings||(memory.settings={});
let reduced=typeof settings.reduced==='boolean'?settings.reduced:matchMedia('(prefers-reduced-motion: reduce)').matches;
let selected=0,s=null,active=false,paused=false,rewatching=false,playback=null,cursor=0,replayAxis=0,pendingFlip=false,hover=false,acc=0,lastTime=performance.now(),clock=0;
let record=[],priorAxis=0,pointer=null,target=null,notified='';const keys=new Set();
const key=id=>'r'+id;
function updateMotion(){el.motion.setAttribute('aria-pressed',String(reduced));el.motion.querySelector('b').textContent=reduced?'開':'關';}
el.motion.onclick=()=>{reduced=!reduced;settings.reduced=reduced;save();updateMotion();};updateMotion();
function routeInfo(id){
  selected=id;const r=F.routes[id],data=memory[key(id)]||{};
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)));
  el.zone.textContent=r.place;el.brief.textContent=r.desc;
  el.best.textContent=(r.specs.length*2)+' 次穿門　／　'+r.remark+'　／　個人最佳 '+(Number.isFinite(data.best)?data.best.toLocaleString()+' 分':'尚無紀錄');
  el.lastReplay.hidden=!Array.isArray(data.last);
}
buttons.forEach((b,i)=>b.onclick=()=>routeInfo(i));
function clearControls(){keys.clear();pointer=null;target=null;pendingFlip=false;}
function choose(){
  active=false;paused=false;s=null;rewatching=false;el.veil.hidden=true;el.hangar.hidden=false;el.hud.hidden=true;el.pause.hidden=true;el.hover.hidden=true;
  el.station.dataset.scene='hangar';clearControls();routeInfo(selected);el.launch.focus({preventScroll:true});
}
function start(commands=null,practice=false,jump=false){
  clearControls();rewatching=Array.isArray(commands);playback=commands;cursor=0;replayAxis=0;
  record=[];priorAxis=0;acc=0;lastTime=performance.now();hover=false;
  s=F.create(selected,practice);active=true;paused=false;notified='';
  el.station.dataset.scene='flight';el.veil.hidden=true;el.hangar.hidden=true;el.hud.hidden=false;el.pause.hidden=false;el.hover.hidden=!practice;el.hover.setAttribute('aria-pressed','false');el.hover.textContent='懸停';
  const r=F.routes[selected];el.routeName.textContent=(rewatching?'回放 · ':'')+r.name;el.flip.disabled=rewatching;el.flip.blur();
  if(jump&&rewatching){
    // Feed the complete first-leg commands into the same engine before previewing the turn.
    while(s.phase==='flight'&&s.leg===0&&s.frame<5000)advance();
  }
  refresh();
}
function toggleHover(){
  if(!active||paused||rewatching||!s.practice||s.phase!=='flight')return;
  hover=!hover;el.hover.setAttribute('aria-pressed',String(hover));el.hover.textContent=hover?'繼續飛行':'懸停';refresh();
}
el.hover.onclick=toggleHover;
el.launch.onclick=()=>start(null,el.practice.checked);
el.watch.onclick=()=>start(window.FlightProofs[selected].commands);
el.lastReplay.onclick=()=>{const data=memory[key(selected)];if(data&&Array.isArray(data.last))start(data.last);};
function flip(){if(active&&!paused&&!rewatching&&s.phase==='flight')pendingFlip=true;}
el.flip.onclick=flip;
function advance(){
  let axis=0,turn=false;
  if(rewatching){
    if(playback[cursor]&&playback[cursor][0]===s.frame){const c=playback[cursor++];replayAxis=c[1];turn=!!c[2];}
    axis=replayAxis;
  }else{
    if(target!==null){
      const e=target-s.y-s.v*.13;axis=Math.abs(e)<.011?0:Math.sign(e);
    }else axis=Number(keys.has('down'))-Number(keys.has('up'));
    turn=pendingFlip;pendingFlip=false;
    if(!s.practice&&(turn||axis!==priorAxis)){record.push([s.frame,axis,Number(turn)]);priorAxis=axis;}
  }
  F.step(s,axis,turn,hover);
}
function dialog(type){
  paused=true;clearControls();el.veil.hidden=false;el.record.hidden=true;el.exit.textContent='選航線';
  const r=F.routes[selected];el.dialogKicker.textContent=r.place+' ／ '+r.name;
  if(type==='pause'){
    el.dialogTitle.textContent='懸停於頁間';el.dialogText.textContent='回到航線時，甲蟲會從原來的位置繼續。';el.resume.textContent='繼續飛行';el.resume.onclick=unpause;
  }else{
    const won=s.phase==='won';el.dialogTitle.textContent=won?'翅籽已歸巢':'翅頁受損';
    el.dialogText.textContent=won?(s.practice?'已完成練習往返，可選擇正式起飛挑戰個人紀錄。':rewatching?'這段飛行已完整重現。':'你穿過兩版紙空域，把翅籽帶回了起降場。'):'翻到門牌標示的紙頁，再對準葉緣間的缺口。';
    el.record.hidden=false;el.record.textContent='通過 '+s.gates+'/'+(r.specs.length*2)+' 道　·　穿心 '+s.clean+'　·　花粉 '+s.pollen+(s.practice?'':'　·　'+s.score+' 分');
    el.resume.textContent=rewatching?'自己起飛':'再飛一次';el.resume.onclick=()=>start(null,s.practice);
    if(!rewatching&&!s.practice){
      const data=memory[key(selected)]||(memory[key(selected)]={});data.last=record;
      if(won)data.best=Math.max(data.best||0,s.score);save();
    }
  }
  el.resume.focus({preventScroll:true});
}
function pause(){if(active&&!paused&&s&&s.phase!=='won'&&s.phase!=='lost')dialog('pause');}
function unpause(){if(!s||['won','lost'].includes(s.phase))return;paused=false;el.veil.hidden=true;acc=0;lastTime=performance.now();el.pause.focus({preventScroll:true});}
el.pause.onclick=pause;el.exit.onclick=choose;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',()=>{clearControls();pause();});
function keydown(ev){
  if(!active)return;
  if(ev.key==='Escape'||ev.key.toLowerCase()==='p'){
    ev.preventDefault();if(!ev.repeat){if(paused)unpause();else pause();}return;
  }
  if(paused)return;
  const k=ev.key.toLowerCase();
  if(['arrowup','w','arrowdown','s',' ','c'].includes(k))ev.preventDefault();
  if(rewatching)return;
  if(k==='arrowup'||k==='w')keys.add('up');
  if(k==='arrowdown'||k==='s')keys.add('down');
  if(k===' '&&!ev.repeat)flip();
  if(k==='c'&&!ev.repeat)toggleHover();
}
window.addEventListener('keydown',keydown);
window.addEventListener('keyup',ev=>{
  const k=ev.key.toLowerCase();if(k==='arrowup'||k==='w')keys.delete('up');if(k==='arrowdown'||k==='s')keys.delete('down');
});
const cv=$('#sky');
cv.addEventListener('pointerdown',ev=>{
  if(!active||paused||rewatching||pointer)return;
  pointer={id:ev.pointerId,y:ev.clientY,x:ev.clientX,moved:false};cv.setPointerCapture(ev.pointerId);ev.preventDefault();
});
cv.addEventListener('pointermove',ev=>{
  if(!pointer||ev.pointerId!==pointer.id)return;
  if(Math.hypot(ev.clientY-pointer.y,ev.clientX-pointer.x)>6)pointer.moved=true;
  if(pointer.moved)target=P.userY(ev.clientY);
});
function pointerEnd(ev,cancel){
  if(!pointer||ev.pointerId!==pointer.id)return;
  if(!cancel&&!pointer.moved)flip();
  pointer=null;target=null;
}
cv.addEventListener('pointerup',ev=>pointerEnd(ev,false));cv.addEventListener('pointercancel',ev=>pointerEnd(ev,true));
function refresh(){
  if(!s)return;
  const r=F.routes[selected],leg=s.leg?'返航':'去程';
  el.edition.textContent=s.page?'◇ 藍曬頁':'▰ 手彩頁';el.trip.textContent=s.phase==='turn'?'攜籽轉向':leg;
  el.lives.textContent=s.practice?'∞ 耐久':'護翼 '+s.lives+'/3';el.score.textContent=s.practice?'自由練習':s.score+' 分';
  const pct=(s.leg+Math.min(1,s.travel/r.length))*.5;
  el.progress.style.width=(pct*100).toFixed(1)+'%';el.progressLabel.textContent=s.practice?(hover?'懸停中':'慢速練習'):(s.frame/F.HZ).toFixed(1)+' 秒';
  const idx=r.specs.findIndex((_,i)=>!s.cleared[i]);
  if(s.phase==='turn')el.forecast.textContent='返航預告　門位上下鏡射，紙頁對調。';
  else if(s.phase==='flight'&&idx>=0){
    const g=F.gate(s,idx),zone=g.center<.4?'高空':g.center>.6?'低空':'中層';
    el.forecast.textContent='下一門 '+(idx+1)+'/'+r.specs.length+'　'+(g.page?'◇ 藍曬':'▰ 手彩')+' · '+zone+(s.id===2?'　'+(F.breeze(s)>0?'↓ 下沉風':'↑ 抬升風'):'');
  }else el.forecast.textContent=s.leg?'即將進巢':'前方採籽 · 即將折返';
  const message=s.feedback>0?s.last:'';
  if(message!==notified){el.notice.textContent=message;notified=message;}
}
function loop(now){
  const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now;
  if(!paused)clock+=dt;
  if(active&&!paused){
    acc+=dt;
    while(acc>=F.DT&&!paused){
      advance();acc-=F.DT;
      if(s.phase==='won'||s.phase==='lost')dialog('end');
    }
    refresh();
  }
  P.render(s,selected,clock,reduced,!active);requestAnimationFrame(loop);
}
const params=new URLSearchParams(location.search),chosen=Number(params.get('route'));
routeInfo(chosen>=1&&chosen<=3&&Number.isInteger(chosen)?chosen-1:0);
if(params.get('watch')==='1')start(window.FlightProofs[selected].commands,false,params.get('leg')==='return');
requestAnimationFrame(loop);
})();
