(() => {
 'use strict';
 const E=RiftEngine,B=RiftBook,$=id=>document.getElementById(id),maps=B.levels.map(E.compile);
 const labels={N:'北 ↗',E:'東 ↘',S:'南 ↙',W:'西 ↖'};
 const tiles={'#':'深隙','.':'紙地','@':'巢口','*':'碎頁','+':'金粉','!':'裂橋','~':'樹脂','d':'夜孢','l':'燈礁'};
 const albumKey='folio-rift-record-v1',runKey='folio-rift-run-v1';
 function load(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
 function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const num=n=>Number.isInteger(n)&&n>0;
 let records=load(albumKey);if(!records||typeof records!=='object'||Array.isArray(records))records={};
 let m,r,s,history=[],dirs='',stage,hintTo=-1,feedback='',warn=false,sound=false,ac=null,toastTimer=0,finishTimer=0;
 const params=new URLSearchParams(location.search);
 const selected=Number(params.get('level')||params.get('mission')||0),snapshot=load(runKey);
 function getRecord(id){const v=records[id]||{};return {best:num(v.best)?v.best:0,goldBest:num(v.goldBest)?v.goldBest:0}}
 function wonCount(){return maps.filter(m=>getRecord(m.id).best).length}
 function goldCount(){return maps.filter(m=>getRecord(m.id).goldBest).length}
 function scheduleFinish(){clearTimeout(finishTimer);finishTimer=setTimeout(showFinish,310)}
 function openMission(id,restore=false,update=true){
   clearTimeout(finishTimer);if($('journal').open)$('journal').close();
   m=maps[id-1]||maps[0];r=B.regions[m.region];s=E.initial(m);history=[];dirs='';hintTo=-1;warn=false;
   if(restore&&snapshot?.id===m.id&&typeof snapshot.route==='string'&&/^[NESW]{0,8192}$/.test(snapshot.route)){
    for(const dir of snapshot.route){const step=E.move(m,s,dir);if(!step){s=E.initial(m);history=[];dirs='';break}history.push(s);dirs+=dir;s=step.state;}
   }
   feedback=s.won?'這份碎頁已歸巢。':dirs?'已接回上次走到的位置。':'金色碎頁在對岸。把它帶回巢口。';
   if(update){const u=new URL(location.href);u.searchParams.delete('mission');u.searchParams.set('level',String(m.id));try{window.history.replaceState(null,'',u)}catch{}}
   document.title=m.name+'｜裂頁遠征';document.documentElement.style.setProperty('--accent',r.color);
   if(!stage)stage=RiftStage.create($('board'),()=>({m,r,s,hintTo}));
   stage.reset();showUI();saveRun();if(s.won)scheduleFinish();
 }
 function saveRun(){store(runKey,{id:m.id,route:dirs})}
 function displayToast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1350)}
 function note(hz,length=.11,vol=.025){
  if(!sound)return;
  try{ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});const os=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
  os.type='sine';os.frequency.value=hz;g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(vol,now+.01);g.gain.exponentialRampToValueAtTime(.001,now+length);os.connect(g);g.connect(ac.destination);os.start(now);os.stop(now+length);}catch{}
 }
 function showUI(){
  const idx=(m.id-1)%4+1,rec=getRecord(m.id);
  $('region-glyph').textContent=r.glyph;$('en').textContent=r.en;$('place').textContent=r.name;
  $('stage-num').textContent='卷 '+String(m.region+1).padStart(2,'0')+'  /  '+String(idx).padStart(2,'0');
  $('step').textContent=dirs.length+' 步';$('route-label').textContent='遠征 '+String(m.id).padStart(2,'0')+' / 16';
  $('mission').textContent=m.name;$('brief').textContent=m.brief;
  $('goal').textContent=s.won?'碎頁已歸巢':s.shard?'已取碎頁 · 回到鳥巢形巢口':'取回金色碎頁，返回巢口';
  $('extra').textContent=(s.pollen?'✿ 已帶金粉':'✿ 可選採集 · 金粉')+(rec.best?'　個人最佳 '+rec.best+' 步':'');
  $('fuel').textContent=m.cells.includes('d')?'孢燈 '+s.light+' / 2':'';
  for(const b of document.querySelectorAll('[data-dir]')){b.disabled=!E.move(m,s,b.dataset.dir);b.title=labels[b.dataset.dir];}
  $('undo').disabled=!dirs.length;$('reset').disabled=!dirs.length;$('hint').disabled=s.won;$('result').hidden=!s.won;
  $('feedback').textContent=feedback;$('feedback').dataset.trap=String(warn);
  $('album').textContent='碎頁 '+wonCount()+' / 16　金粉 '+goldCount()+' / 16';
 }
 function setMessage(msg,trap=false){feedback=msg;warn=trap;showUI()}
 function move(dir){
  if($('journal').open||s.won)return;
  const out=E.move(m,s,dir);if(!out){const q=E.adjacent(m,s.p,E.directions.find(x=>x.key===dir));displayToast(E.obstacle(m,s,q));return}
  const before=s;history.push(before);s=out.state;dirs+=dir;hintTo=-1;warn=false;
  stage.animate(before.p,out.trail);
  if(s.won){
   const latest=load(albumKey);
   if(latest&&typeof latest==='object'&&!Array.isArray(latest)){
    for(const item of maps){const fresh=latest[item.id],mine=getRecord(item.id);if(!fresh||!num(fresh.best))continue;
     records[item.id]={best:Math.min(mine.best||Infinity,fresh.best),goldBest:num(fresh.goldBest)?Math.min(mine.goldBest||Infinity,fresh.goldBest):mine.goldBest};}
   }
   const old=getRecord(m.id);records[m.id]={best:Math.min(old.best||Infinity,dirs.length),goldBest:s.pollen?Math.min(old.goldBest||Infinity,dirs.length):old.goldBest};
   const saved=store(albumKey,records);feedback=saved?'碎頁已收進館藏。':'本次已收錄。瀏覽器僅允許當頁保存。';note(704,.38,.046);scheduleFinish();
  }else{
   let msg='';
   if(s.shard&&!before.shard){msg='取到碎頁，帶它回巢。';note(659,.24)}
   else if(s.pollen&&!before.pollen){msg='採到金粉，返巢後收錄。';note(829,.2)}
   else if(s.broken!==before.broken){msg='身後的裂橋坍下了。';note(107,.16)}
   else if(s.light>before.light){msg='孢燈已補滿。';note(523,.18)}
   else if(s.light<before.light){msg='穿過夜孢，剩 '+s.light+' 點燈火。';note(247)}
   else if(out.trail.length>1){msg='滑過 '+out.trail.length+' 格，只算一步。';note(440,.15)}
   else note(290,.06,.013);
   if(msg)displayToast(msg);
   if(E.solve(m,s)===null){warn=true;feedback='歸路已斷。可撤一步，換個方向試走。'}
   else feedback=msg||r.rule;
  }
  saveRun();showUI()
 }
 const create=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
 function showDialog(title,body){
  const d=$('journal');$('dialog-title').textContent=title;$('dialog-body').replaceChildren(body);
  if(!d.open)d.showModal()
 }
 function btn(text,on,cls){const el=create('button',text,cls);el.type='button';el.addEventListener('click',on);return el}
 function showMap(){
  const grid=create('div',undefined,'map-grid');
  for(let i=0;i<4;i++){
   const zone=B.regions[i],sec=create('section',undefined,'map-zone');sec.style.setProperty('--zone',zone.color);
   sec.append(create('h3',zone.name),create('p',zone.rule));
   for(const mission of maps.slice(i*4,i*4+4)){const rec=getRecord(mission.id),button=btn(mission.id.toString().padStart(2,'0')+'　'+mission.name,()=>openMission(mission.id));
    button.setAttribute('aria-current',String(mission.id===m.id));button.append(create('span',rec.goldBest?'✿ '+rec.best:rec.best?'✓ '+rec.best:'›'));sec.append(button);}
   grid.append(sec)
  }showDialog('遠征地圖',grid);
 }
 function showGuide(){
  const e=create('section',undefined,'guide'),dl=create('dl');
  [['◇ 金色紙片','碰到就取回碎頁。帶回環形巢口即可過關。'],['✿ 金粉','額外目標。金粉與碎頁一同帶回才會收錄。'],['蛇紋裂橋','能踩進，從橋上離開後立刻坍塌。'],['金色波紋','樹脂讓甲蟲直滑到乾地或牆邊。整段計一步。'],['青色燈礁','踏上青色小菌菇後，兩點燈火會補滿。'],['眼紋夜孢','每進入一次扣一點火。空燈時無法進入。']].forEach(([a,b])=>dl.append(create('dt',a),create('dd',b)));
  e.append(create('p','點甲蟲身邊亮起的紙面，或用四顆方向鍵。等角圖的北方位於右上，東方位於右下。可用 WASD 或鍵盤方向鍵；Z 會撤回一步。'),dl,btn('回到遠征',()=>$('journal').close(),'read-btn'));
  showDialog('野外圖例',e)
 }
 function showTextBoard(){
  const panel=create('div'),wrap=create('div',undefined,'text-grid'),tab=create('table'),head=create('tr');head.append(create('th','列／欄'));for(let x=0;x<m.w;x++)head.append(create('th',String(x+1)));tab.append(head);
  for(let y=0;y<m.h;y++){const row=create('tr');row.append(create('th',String(y+1)));for(let x=0;x<m.w;x++){const p=y*m.w+x,k=m.cells[p],broken=k==='!'&&(m.bridges.get(p)&s.broken);
   const desc=broken?'斷橋':(k==='*'&&s.shard)||(k==='+'&&s.pollen)?'紙地':tiles[k];const cell=create('td',p===s.p?'甲蟲／'+desc:desc,k==='#'?'void':'');
   if(p===s.p)cell.setAttribute('aria-current','true');row.append(cell)}tab.append(row)}
  wrap.append(tab);panel.append(create('p','列號往南增加、欄號往東增加。每一格的地形及甲蟲位置如下。'),wrap);showDialog('文字讀圖',panel)
 }
 function showFinish(){
  if(!s.won)return;
  const e=create('section',undefined,'end'),plate=create('div',r.glyph,'plate');const best=E.solve(m),gold=E.solve(m,undefined,true);
  const complete=wonCount()===16,regional=maps.filter(x=>x.region===m.region).every(x=>getRecord(x.id).best);
  e.append(plate,create('p',m.ending));
  if(complete)e.append(create('p','十六片碎頁已歸位。館藏的四卷合攏了。你的遠征印冊收下 '+goldCount()+' 朵金粉。'));
  else if(regional)e.append(create('p',r.name+'四片已歸巢，取得「'+r.crest+'」卷印。'));
  const stats=create('div',undefined,'stats');stats.append(create('span','此次 '+dirs.length+' 步'),create('span','最短 '+best.length+' 步'),create('span',s.pollen?'✿ 金粉全收 · 最短 '+gold.length+' 步':'尚可挑戰採金粉'));e.append(stats);
  const actions=create('div',undefined,'actions'),next=maps[m.id]||maps.find(x=>!getRecord(x.id).best);
  if(next)actions.append(btn('前往'+next.name,()=>openMission(next.id),'primary'));else actions.append(btn('翻閱全地圖',showMap,'primary'));
  actions.append(btn('重走本關',()=>openMission(m.id)));
  const link=create('a','拓印這條遠征路線');link.href='../diffusion/index.html?seed='+E.routeSeed(m,dirs)+'&species='+[1,2,3,3][m.region]+'&expedition='+m.id;actions.append(link);e.append(actions);
  showDialog(complete?'四卷合攏 · 遠征完成':m.name+' · 修復完成',e)
 }
 $('result').onclick=showFinish;$('open-map').onclick=showMap;$('guide').onclick=showGuide;$('text-board').onclick=showTextBoard;$('close-dialog').onclick=()=>$('journal').close();
 $('undo').onclick=()=>{if(!history.length)return;clearTimeout(finishTimer);s=history.pop();dirs=dirs.slice(0,-1);hintTo=-1;stage.reset();saveRun();setMessage('已還原前一步的地形與燈火。');};
 $('reset').onclick=()=>{const holder=create('div');holder.append(create('p','這一趟會回到巢口。已收錄的碎頁、金粉與最佳步數仍保存在印冊裡。'),btn('從巢口重走',()=>openMission(m.id),'read-btn'),btn('繼續本局',()=>$('journal').close(),'read-btn'));showDialog('重新出發？',holder)};
 $('hint').onclick=()=>{const trail=E.solve(m,s);if(!trail){hintTo=-1;setMessage('從這裡無法把碎頁送回。先撤回至裂橋或暗道之前。',true);return}const a=E.move(m,s,trail[0]);hintTo=a.state.p;setMessage('路標指向'+labels[trail[0]]+'。亮框標出這步的落腳處。')};
 $('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'音效開':'音效關';$('sound').setAttribute('aria-pressed',String(sound));note(440)};
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>move(b.dataset.dir));
 addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||$('journal').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const d={ArrowUp:'N',ArrowRight:'E',ArrowDown:'S',ArrowLeft:'W',w:'N',d:'E',s:'S',a:'W'}[e.key];if(d){e.preventDefault();if(!e.repeat)move(d)}else if(e.key.toLowerCase()==='z'){e.preventDefault();if(!e.repeat)$('undo').click();}
 });
 function hit(event){const box=$('board').getBoundingClientRect();return stage.hit(event.clientX-box.left,event.clientY-box.top)}
 $('board').addEventListener('click',ev=>{if(s.won){showFinish();return}const p=hit(ev);if(p<0)return;
  const possible=E.directions.map(d=>({d,a:E.move(m,s,d.key)})).filter(x=>x.a);
  const dest=possible.find(v=>v.a.state.p===p)||possible.find(v=>v.a.trail.includes(p));
  if(dest)move(dest.d.key);else displayToast(p===s.p?'甲蟲在這裡':'請選與甲蟲相連的亮格。');
 });
 $('board').addEventListener('mousemove',ev=>stage.hover(hit(ev)));$('board').addEventListener('mouseleave',()=>stage.hover(-1));
 const valid=id=>Number.isInteger(id)&&id>=1&&id<=maps.length;
 openMission(valid(selected)?selected:valid(snapshot?.id)?snapshot.id:1,true);
})();
