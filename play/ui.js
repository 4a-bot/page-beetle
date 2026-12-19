(() => {
  'use strict';
  const E=window.FolioReturn, A=window.FolioArt, root=document.querySelector('#game-root');
  if (!root || !E || !A) return;
  const sideNotes=window.FolioSideNotes, noteKey='folio-field-note-v1:';
  const campaignSize=9, bestKey='folio-campaign-records-v1', sessionPrefix='folio-expedition-v1:';
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
  const stageW=500,stageH=383,stageLeft=62,stageTop=35;
  const level=()=>E.levels[index], species=()=>E.species[level().species];
  let names, nodeMaps, anchorNames, index=0, date='', state, history=[], trail=[], anchorPreview=null, blue=false, other=false;
  let layout=window.matchMedia('(max-width:740px)').matches?'follow':'spread';
  let pointables=[], spaces=[], frame=0, travel=null, transition=null, message='', hintTier=0, usedHint=false, recordNotice='';
  let drag=null, lastDragEnd=null, labels=[];
  let hoverNode=null, pulse=null, facing=0, drawerOpen=false;
  let fieldFocus=true, inspecting=false, inspectionPoint=null, tracking=false;
  const pocketNotes=new Map();
  let footprintState=null,footprintSteps=[];
  let lastSize={w:0,h:0}, sound=false, audio, lastNav='', records;
  const local=(...args)=>{try{return window.localStorage[args.length===1?'getItem':'setItem'](...args)}catch{return null}};
  function readRecords(){
    let raw;try{raw=JSON.parse(local(bestKey)||'{}')}catch{raw={}}
    const r={levels:{},daily:{}};
    for(const bucket of ['levels','daily']){
      for(const [key,value] of Object.entries(raw?.[bucket]||{})){
        if(bucket==='levels'?!/^[1-9]$/.test(key):!validDate(key))continue;
        if(!value||typeof value!=='object')continue;
        const steps=v=>Number.isSafeInteger(v)&&v>0?v:null;
        if(steps(value.best)||value.legacy===true)r[bucket][key]={best:steps(value.best),unassisted:steps(value.unassisted),legacy:value.legacy===true};
      }
    }
    if(!Object.keys(r.levels).length){
      try{for(const i of JSON.parse(local('folio-return-finished-1')||'[]'))if(Number.isInteger(i)&&i>=0&&i<3)r.levels[i+1]={best:null,unassisted:null,legacy:true}}catch{}
    }
    return r;
  }
  records=readRecords();sound=local('folio-sound-v1')==='on';
  root.innerHTML=`
  <section class="rg-game" aria-label="翻頁蟲標本修復台">
    <div class="rg-rigbar"><span class="rig-jewels" aria-hidden="true"><i></i><i></i><i></i></span><span class="rg-hudphase"></span><button type="button" class="rig-track" data-do="track" aria-pressed="false">採集旁註</button><button type="button" class="rig-focus" data-do="fieldfocus" aria-pressed="false">專注圖版</button><button type="button" class="rig-open" data-do="drawer" aria-controls="mission-drawer" aria-expanded="false">切換委託</button></div>
    <div class="rg-sidebrief" hidden role="status"></div>
    <div class="rig-drawer" id="mission-drawer" hidden><div class="rg-top"><nav class="rg-books" aria-label="選擇標本冊"></nav><div class="rg-progress"></div></div>
    <div class="rg-navrow"><nav class="rg-levels" aria-label="選擇標本委託"></nav><div class="rg-datebox" hidden><label>挑戰日期 <input type="date" aria-label="挑戰日期"></label><button type="button" data-do="date">開啟此日</button><button type="button" data-do="today">回到今日</button><span class="rg-dateerror" role="status"></span></div></div>
    </div><div class="rg-brief"><div><span class="rg-accession"></span><h2 class="rg-title"></h2><p class="rg-goal"></p></div><div class="rg-stats"><span class="rg-bead"></span><span class="rg-ink"></span><span class="rg-rule" hidden></span><span class="rg-turns"></span></div></div>
    <section class="rg-result" hidden aria-label="委託結果" aria-live="polite"><div><h3 class="rg-resulttitle" tabindex="-1"></h3><p class="rg-resulttext"></p><p class="rg-unlock" hidden></p></div><div class="rg-resultactions"><a class="rg-printlink">製作本局藏印</a><button type="button" data-do="replay">再玩一次</button><button type="button" class="rg-next" data-do="next">下一份委託</button></div></section>
    <div class="rg-workbench">
      <section class="rg-plate" aria-label="操作標本圖版">
        <div class="rg-viewbar"><div class="rg-viewset" role="group" aria-label="標本閱讀視角"><button type="button" data-do="spread">雙頁對讀</button><button type="button" data-do="follow">跟隨甲蟲</button></div><div class="rg-viewset rg-lightset"><button type="button" class="rg-loupe" data-do="loupe" aria-pressed="false" aria-controls="lens-instruction">放大鏡</button><button type="button" data-do="light">打開透光</button><button type="button" data-do="peek">看對頁</button></div></div>
        <div class="rg-stage"><canvas class="rg-canvas" role="img" aria-label="標本遊戲圖版。點亮起的相鄰部位可移動，圖下的行動鍵可操作紙頁。"></canvas><div class="rg-lightcue" aria-hidden="true"><span class="rg-cuetext"></span></div></div>
        <p id="lens-instruction" class="rg-lensread" hidden></p><p class="rg-paperread" hidden></p>
        <div class="rg-footprints" hidden><div><strong>來時的墨跡仍通向巢口</strong><p id="rg-footroute" class="rg-footroute"></p></div><button type="button" data-do="retrace" aria-describedby="rg-footroute">沿足跡回巢</button></div>
        <div class="rg-touchbar" aria-label="圖版快捷操作"><div class="rg-dockwhere"><span class="rg-touchlocation"></span><span class="rg-docktip"></span></div><div class="rg-touchactions"></div></div>
        <div class="rg-pocket" aria-label="隨身工具"><button data-do="pocket-undo" type="button">退一步</button><button type="button" data-do="pocket-hint">要一個線索</button><button data-do="pocket-sound" type="button">音效關</button><button type="button" data-do="pocket-rail">所有工具</button></div><p class="rg-pockethint" role="status" hidden></p>
        <div class="rg-legend"><span><i class="rg-symbol rg-fixed"></i>實墨線可走</span><span><i class="rg-symbol rg-living"></i>雙線可轉印</span><span><i class="rg-symbol rg-fragile"></i>細脈只容空身</span><span><i class="rg-symbol rg-seam"></i>同位斷口可跨頁</span><span>□ 轉印台</span><span class="rg-legend-rule" hidden></span></div>
        <details class="rg-guide"><summary>翻開操作手冊</summary><ol><li>打開透光，用手拖動描圖紙，直到兩頁的相同器官重合；也可用兩個「對齊」按鈕試對。鬆手後按「確認落針」，才會固定接縫。預覽與換視角不耗步。</li><li>點相連的節點或移動按鈕，在重合的斷口選「穿過接縫」。到支點也可以換針。</li><li>墨珠位於對頁，到達即取。站上印台可將唯一一段活墨移到另一頁，全關限一次。帶珠後細脈承不住重量。</li><li>將墨珠帶回起點才完成委託。「退一步」可多次使用。</li></ol><p class="rg-levelnote"></p></details>
        <details class="rg-transcript"><summary>以文字讀圖</summary><p class="rg-textpin"></p><div class="rg-textplates"></div></details>
      </section>
      <aside class="rg-console" aria-label="甲蟲行動">
        <div class="rg-heregroup"><span class="rg-here"></span><p class="rg-status" role="status" aria-live="polite"></p></div>
        <div class="rg-pivotgroup"><h3>透光與落針</h3><div class="rg-anchorbuttons"></div><button type="button" class="rg-pin" data-do="align">確認落針</button><p class="rg-pinhint"></p></div>
        <div class="rg-walkgroup"><h3>沿墨線移動</h3><div class="rg-walk"></div></div>
        <div class="rg-taskgroup"><button type="button" class="rg-cross" data-do="cross">穿過接縫</button><button type="button" class="rg-stamp" data-do="stamp">轉印活墨</button></div>
        <div class="rg-hints"><button type="button" data-do="hint">要一個線索</button><p class="rg-hinttext" aria-live="polite" hidden></p></div>
        <div class="rg-tools"><button type="button" data-do="undo">退一步</button><button type="button" data-do="reset">重新開始</button><button type="button" data-do="sound">音效關</button></div>
      </aside>
    </div>

    <details class="rg-records"><summary>我的修復紀錄</summary><div class="rg-recordbody"></div><div class="rg-noteshelf"></div><p class="rg-savednote">紀錄保存在目前的瀏覽器。顯示最佳完成步數及全程無提示的最佳步數。</p></details>
  </section>`;
  const q=sel=>root.querySelector(sel), pane=q('.rg-game'), canvas=q('.rg-canvas'), ctx=canvas.getContext('2d');
  canvas.style.cssText='width:100%;display:block;touch-action:manipulation';
  const pick=action=>root.querySelector('[data-do="'+action+'"]');
  const text=(sel,t)=>{const x=q(sel);if(x.textContent!==t)x.textContent=t};
  const show=(el,v)=>{el.hidden=!v};
  function button(label,doName,id){
    const el=document.createElement('button');el.type='button';el.textContent=label;el.dataset.do=doName;
    if (id!==undefined)el.dataset.id=String(id);return el;
  }
  function touchFlag(el,yes){el.setAttribute('aria-pressed',String(yes));el.classList.toggle('is-active',yes)}
  function recordKey(){return date||String(index+1)}
  function currentBest(){return records[date?'daily':'levels'][recordKey()]}
  function keepTrail(){
    try{window.sessionStorage.setItem(sessionPrefix+recordKey(),JSON.stringify({trail,usedHint}))}catch{}
  }
  function restoreTrail(){
    try{
      const saved=JSON.parse(window.sessionStorage.getItem(sessionPrefix+recordKey())||'null');
      if(!saved||!Array.isArray(saved.trail)||saved.trail.length>6000)return;
      let start=state;const states=[], moves=[];
      for(const entry of saved.trail){
        const next=E.apply(start,entry);
        if(next===start)return;
        states.push(start);moves.push({type:entry.type,id:entry.id});start=next;
      }
      state=start;history=states;trail=moves;usedHint=saved.usedHint===true;
    }catch{}
  }
  function writeBest(){
    const stored=readRecords();
    for(const key of ['levels','daily'])records[key]={...records[key],...stored[key]};
    const shelf=records[date?'daily':'levels'], old=shelf[recordKey()]||{};
    const faster=(value,run)=>value?Math.min(value,run):run;
    shelf[recordKey()]={best:faster(old.best,state.turns),unassisted:usedHint?(old.unassisted||null):faster(old.unassisted,state.turns),legacy:false};
    recordNotice=!old.best?'初次記下完整路線。':state.turns<old.best?'比原紀錄少了 '+(old.best-state.turns)+' 步。':'';
    if(local(bestKey,JSON.stringify(records))===null)text('.rg-savednote','目前瀏覽器無法儲存紀錄。這次開啟遊戲期間仍可查看成績。');
  }
  function playTone(kind){
    if(!sound)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      audio=audio||new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});
      const start=audio.currentTime,notes=kind==='win'?[392,523.25,659.25]:kind==='collect'?[659.25,880]:kind==='pin'?[523.25,783.99]:[330,440];
      notes.forEach((freq,j)=>{const os=audio.createOscillator(),g=audio.createGain(),t=start+j*.073;
        os.type='sine';os.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.17);
        os.connect(g);g.connect(audio.destination);os.start(t);os.stop(t+.18);
      });
    }catch{}
  }
  function updateURL(mode){
    if(mode==='none')return;
    try{
      const u=new URL(window.location.href);u.searchParams.delete('daily');u.searchParams.delete('level');
      u.searchParams.set(date?'daily':'level',date||index+1);if(u.href!==window.location.href)window.history[mode==='replace'?'replaceState':'pushState'](null,'',u.href);
    }catch{}
  }
  function initLevel(i,day='',restore=true,urlMode='push'){
    if(day){if(!validDate(day))return;i=E.setDaily(day)}
    if(!Number.isInteger(i)||!E.levels[i]||(!day&&i>=campaignSize))return;
    hoverNode=pulse=inspectionPoint=null;inspecting=false;facing=0;drawerOpen=false;
    date=day;index=i;state=E.create(i);history=[];trail=[];usedHint=false;hintTier=0;
    tracking=false;drag=null;lastDragEnd=null;blue=false;other=false;anchorPreview=null;transition=null;travel=null;message='';recordNotice='';
    names=species().pages;nodeMaps=species().nodes.map(list=>Object.fromEntries(list.map(n=>[n.id,n])));
    anchorNames=Object.fromEntries(species().anchors.map(a=>[a.id,a.label]));
    if(restore)restoreTrail();else keepTrail();
    q('.rg-walk').dataset.signature='!';q('.rg-anchorbuttons').replaceChildren(...species().anchors.map(a=>button('對齊'+a.label,'preview',a.id)));
    q('.rg-datebox input').value=date||today();text('.rg-dateerror','');
    updateURL(urlMode);render();announce(); 
  }
  function revealWin(){
    announce();
    const heading=q('.rg-resulttitle');
    heading.focus?.({preventScroll:true});
    q('.rg-result').scrollIntoView?.({behavior:lowMotion()?'instant':'smooth',block:'nearest'});
  }
  function announce(){
    window.dispatchEvent(new CustomEvent('foliostate',{detail:{level:index+1,chapter:level().species+1,title:level().title,speciesName:species().name,date,won:state.won}}));
  }
  function acts(){return E.actions(state)}
  const pending=()=>blue&&!!anchorPreview&&anchorPreview!==state.anchor;
  const findAct=(type,id)=>acts().find(a=>a.type===type&&(id===undefined||a.id===id));
  function activeAnchor(){return anchorPreview||state.anchor||null}
  const offset=id=>id?E.offset(id,index):{x:0,y:0};
  const lowMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function nowOffset(t){
    if(drag?.moved)return drag.position;
    if(!transition)return offset(activeAnchor());
    const u=Math.min(1,Math.max(0,(t-transition.time)/370)), e=u*u*(3-2*u);
    const p={x:transition.from.x+(transition.to.x-transition.from.x)*e,y:transition.from.y+(transition.to.y-transition.from.y)*e};
    if(u===1)transition=null;return p;
  }
  function preview(id){
    if(!anchorNames[id]||state.won)return;
    const start=blue?nowOffset(performance.now()):offset(state.anchor);
    drag=null;
    blue=true;anchorPreview=id;other=false;message='';
    transition=lowMotion()?null:{from:start,to:offset(id),time:performance.now()};render();
  }
  function inkSegment(page){
    return level().living.map(id=>nodeMaps[page][id].label).join('與');
  }
  function deadEndFeedback(){
    let i=history.length-1;
    while(i>=0&&E.solve(history[i])===null)i--;
    if(i<0)return '這個局面已經斷路，可重新開始。';
    const before=history[i],after=history[i+1]||state,move=trail[i];
    const back=history.length-i;
    let cause;
    if(move.type==='stamp')cause=names[before.ink]+'的'+inkSegment(before.ink)+'之間已失去活墨，墨線的這種分配讓回程斷了。';
    else if(!before.bead&&after.bead)cause='取珠後細脈承不住重量，按剛才的落針與墨線配置已回不了巢。';
    else if(before.switchOn!==after.switchOn)cause=E.mechanicStatus(after)+'，目前的紙面通路已接不回巢。';
    else if(move.type==='align')cause='改用'+anchorNames[move.id]+'固定後，回程需要的通路已接不起來。';
    else cause='從'+names[before.page]+'的'+nodeMaps[before.page][before.node].label+'走出這一步後，剩下的路已經接不回巢。';
    return cause+(back===1?'可退一步比較改動前的紙面。':'連退 '+back+' 步可回到仍有解的分岔。');
  }
  function routePrintURL(){
    const mission=date?'daily:'+date:'campaign:'+(index+1);
    const route=JSON.stringify([mission,trail.map(a=>[a.type,a.id])]);
    let hash=2166136261;
    for(let i=0;i<route.length;i++)hash=Math.imul(hash^route.charCodeAt(i),16777619)>>>0;
    return '../diffusion/index.html?seed='+hash+'&species='+(level().species+1)+'&'+(date?'daily='+date:'level='+(index+1));
  }
  function findFootprints(){
    if(!state.bead||state.won)return [];
    const pickup=history.findIndex((before,k)=>!before.bead&&(history[k+1]||state).bead);
    if(pickup<0)return [];
    const route=[];
    for(let k=pickup;k>=0;k--){
      const {type}=trail[k];
      if(type==='move'||type==='cross')route.push({type,id:history[k].node,page:history[k].page});
    }
    let consumed=0;
    for(let k=pickup+1;k<trail.length;k++){
      const actual=trail[k];
      if(actual.type!=='move'&&actual.type!=='cross')continue;
      const expected=route[consumed++],arrived=history[k+1]||state;
      if(!expected||expected.type!==actual.type||expected.id!==actual.id||expected.page!==arrived.page)return [];
    }
    let at=state;
    const remaining=[];
    for(const footprint of route.slice(consumed)){
      const next=E.apply(at,footprint);
      if(next===at||next.switchOn!==at.switchOn||next.page!==footprint.page)return [];
      remaining.push(footprint);
      if(next.won)return remaining;
      at=next;
    }
    return [];
  }
  function returnFootprints(){
    if(footprintState!==state){footprintState=state;footprintSteps=findFootprints()}
    return footprintSteps;
  }
  function take(type,id,batch=false){
    const a=findAct(type,id);if(!a||state.won||(type!=='align'&&pending()))return;
    const before=state;history.push(before);trail.push({type:a.type,id:a.id});state=E.apply(before,a);
    travel=(!lowMotion()&&type==='move')?{page:before.page,from:before.node,to:state.node,time:performance.now()}:null;
    drag=null;transition=null;anchorPreview=null;other=false;message='';hintTier=0;
    if(type==='align'){blue=true;message='已用'+anchorNames[state.anchor]+'固定兩頁。接合的斷口可以通行。';playTone('pin')}
    if(type==='cross'){message='甲蟲已穿過接縫，來到'+names[state.page]+'。';blue=false;if(!batch)playTone('cross')}
    if(type==='stamp'){message='活墨已拓到'+names[state.ink]+'。'+names[before.ink]+'的'+inkSegment(before.ink)+'之間現在是空白。';blue=false;}
    if(type==='move')blue=false;
    if(before.switchOn!==state.switchOn && level().rule)message=E.mechanicStatus(state)+'。看看哪些墨線可以通行。';
    if(!before.bead&&state.bead){message='取到墨珠。把它帶回起點，記得細脈承不住它的重量。';playTone('collect')}
    if(state.won){writeBest();saveSideNote();message='墨珠已送回'+nodeMaps[level().start.page][level().start.node].label+'。';playTone('win')}
    hoverNode=null;
    if(type==='move'){const start=nodeMaps[before.page][before.node],end=nodeMaps[state.page][state.node];facing=Math.atan2(end.y-start.y,end.x-start.x)+Math.PI/2;}
    inspecting=false;inspectionPoint=null;
    const note=activeNote();
    if(!state.won&&tracking&&note&&sideNotes.reached(note,state)&&!history.some(s=>sideNotes.reached(note,s))){
      message='拾到〈'+note.title+'〉。帶著墨珠回巢，這張旁註才會登錄。';
      if(!batch)playTone('collect');
    }
    if(!batch||state.won){
      const effect=state.won?'win':!before.bead&&state.bead?'collect':type==='cross'?'cross':type==='stamp'?'stamp':type==='align'?'pin':before.switchOn!==state.switchOn?'switch':'';
      if(effect)startPulse(effect);
    }
    if(!batch){keepTrail();render();if(state.won)revealWin()}
  }
  function startPulse(kind){
    if(lowMotion())return;
    const captions={win:'墨珠歸巢',collect:'取得墨珠',cross:'穿過接縫',stamp:'活墨轉印',pin:'兩頁已接通',switch:E.mechanicStatus(state)||'機關已開啟'};
    pulse={kind,time:performance.now(),duration:kind==='win'?1250:kind==='cross'?630:740};
    const cue=q('.rg-lightcue');text('.rg-cuetext',captions[kind]);
    cue.classList.toggle('is-animating',false);void cue.offsetWidth;cue.classList.toggle('is-animating',true);
  }
  function issueHint(){
    if(state.won)return;
    hintTier=hintTier===2?0:hintTier+1;
    if(hintTier){usedHint=true;keepTrail()}
    render();
  }
  function hintText(){
    if(!hintTier)return '';
    const path=E.solve(state);
    if(path===null){
      let steps=0;
      for(let k=history.length-1;k>=0;k--){steps++;if(E.solve(history[k])!==null)break}
      return hintTier===1?'這個局面沒有回家的路。想想最後一次改動紙頁的地方。':'退回 '+steps+' 步，就能回到仍有解的局面。';
    }
    if(!path.length)return '墨珠已回到起點。';
    const first=path[0];
    if(hintTier===2){
      if(first.type==='align')return '下一步先點「對齊'+anchorNames[first.id]+'」，再點「確認落針」。';
      if(first.type==='move')return '下一步沿線走到「'+nodeMaps[state.page][first.id].label+'」。';
      return first.type==='stamp'?'下一步在此按「轉印活墨」。':'下一步在此按「穿過接縫」。';
    }
    if(first.type==='align')return '先留在這一頁。比較兩個支點，看看哪對斷口連到你需要的墨線。';
    if(first.type==='cross')return '現在腳下的斷口，另一頁有一個吻合的輪廓。';
    if(first.type==='stamp')return '站上這座印台後，比較兩頁的雙線。移走它能補起接下來的路。';
    if(first.type==='move'){
      const keyStep=path.find(a=>a.type!=='move');
      const dest=keyStep?.type==='stamp'?'轉印台':keyStep?.type==='align'?'可以重新落針的部位':keyStep?.type==='cross'?'與對頁接合的斷口':state.bead?'歸巢處':'墨珠';
      return '先沿本頁可以承重的線走。留意通往'+dest+'的分枝。';
    }
    return E.hint(state);
  }
  for(const [i,sp] of E.species.entries())q('.rg-books').append(button(sp.name,'book',i));
  q('.rg-books').append(button('每日挑戰','daily'));
  root.addEventListener('click',event=>{
    const b=event.target.closest('button[data-do]');if(!b||!root.contains(b)||b.disabled)return;
    const d=b.dataset.do,id=b.dataset.id;
    if(d==='pocket-undo')return pick('undo').click();
    if(d==='pocket-hint')return issueHint();
    if(d==='pocket-rail'){fieldFocus=false;return render()}
    if(d==='pocket-sound')return pick('sound').click();
    if(d==='track'){tracking=!tracking;return render()}
    if(d==='fieldfocus'){fieldFocus=!fieldFocus;return render()}
    if(d==='loupe'){
      inspecting=!inspecting;inspectionPoint=hoverNode=null;
      if(inspecting){drag=null;transition=null;}
      return render();
    }
    if(d==='drawer'){drawerOpen=!drawerOpen;show(q('.rig-drawer'),drawerOpen);b.setAttribute('aria-expanded',String(drawerOpen));return}
    if(d==='level')return initLevel(Number(id));
    if(d==='book'){const s=Number(id);if(!date&&level().species===s)return;const first=[0,1,2].map(j=>s*3+j).find(j=>!records.levels[j+1]);return initLevel(first??s*3)}
    if(d==='daily'||d==='today')return initLevel(9,today());
    if(d==='date'){const v=q('.rg-datebox input').value;if(!validDate(v))return text('.rg-dateerror','請選擇完整日期。');return initLevel(9,v)}
    if(d==='next'){if(date)return initLevel(0);const next=nextUnfinished();return next===undefined?initLevel(9,today()):initLevel(next)}
    if(d==='reset'||d==='replay')return initLevel(index,date,false);
    if(d==='hint')return issueHint();
    if(d==='retrace'){
      if(other||pending())return;
      const path=returnFootprints();if(!path.length)return;
      for(const a of path)take(a.type,a.id,true);
      keepTrail();render();if(state.won)revealWin();return;
    }
    if(d==='sound'){sound=!sound;local('folio-sound-v1',sound?'on':'off');if(sound)playTone('pin');return render()}
    if(d==='undo'){
      drag=pulse=hoverNode=null;
      if(!history.length)return;state=history.pop();trail.pop();hintTier=0;anchorPreview=null;blue=false;other=false;travel=transition=null;
      message='已回到上一步。';recordNotice='';keepTrail();render();announce();return;
    }
    if(d==='spread'||d==='follow'){inspectionPoint=null;drag=null;layout=d;other=false;blue=false;anchorPreview=null;transition=null;return render()}
    if(d==='peek'){inspectionPoint=null;other=!other;return render()}
    if(d==='light'){drag=null;blue=!blue;other=false;anchorPreview=null;transition=null;return render()}
    if(d==='touch-preview')return preview(id);
    if(d==='touch-align')return take('align',anchorPreview||undefined);
    if(d==='touch-stamp'||d==='touch-cross')return take(d.slice(6),id);
    if(d==='touch-undo'){pick('undo').click();return}
    if(d==='touch-cancel'){pick('light').click();return}
    if(d==='preview')return preview(id);
    if(d==='align')return take('align',anchorPreview||undefined);
    if(d==='move'||d==='cross'||d==='stamp')return take(d,id);
  });
  function nav(){
    const group=date?'daily':String(level().species);
    if(group!==lastNav){
      lastNav=group;
      q('.rg-levels').replaceChildren(...(date?[]:E.levels.slice(0,campaignSize).map((l,i)=>l.species===level().species?button(l.title,'level',i):null).filter(Boolean)));
    }
    for(const b of q('.rg-books').children)touchFlag(b,b.dataset.do==='daily'?!!date:!date&&Number(b.dataset.id)===level().species);
    for(const b of q('.rg-levels').children){const i=Number(b.dataset.id);touchFlag(b,i===index);b.classList.toggle('is-done',!!records.levels[i+1]);b.setAttribute('aria-label',E.levels[i].title+(records.levels[i+1]?'，已收錄':''))}
    show(q('.rg-datebox'),!!date);show(q('.rg-levels'),!date);text('.rg-progress','已收錄 '+Object.keys(records.levels).length+' / '+campaignSize);
  }
  function nextUnfinished(){
    for(let step=1;step<=campaignSize;step++){const candidate=(index+step)%campaignSize;if(!records.levels[candidate+1])return candidate}
    return undefined;
  }
  function unlockText(book){
    if([0,1,2].some(i=>!records.levels[book*3+i+1]))return '';
    return (window.FolioCatalogue?.species||[]).find(s=>s.id===E.species[book].id)?.unlock_text||'';
  }
  function fillRecords(){
    const host=q('.rg-recordbody'),forms=[];
    for(let book=0;book<E.species.length;book++){
      const col=document.createElement('div'), heading=document.createElement('h4');heading.textContent=E.species[book].name;col.append(heading);
      for(let i=book*3;i<book*3+3;i++){
        const row=document.createElement('p'),b=button(E.levels[i].title,'level',i),r=records.levels[i+1],span=document.createElement('span');
        span.textContent=r?.best?r.best+' 步'+(r.unassisted?' · 無提示 '+r.unassisted+' 步':' · 曾用提示'):r?.legacy?'已收錄':'待修復';
        row.append(b,span);col.append(row);
      }
      const unlocked=unlockText(book);
      if(unlocked){const note=document.createElement('small');note.textContent=unlocked;col.append(note)}
      forms.push(col);
    }
    const days=Object.entries(records.daily).sort(([a],[b])=>b.localeCompare(a)).slice(0,7);
    if(days.length){
      const col=document.createElement('div'),h=document.createElement('h4');h.textContent='最近的每日挑戰';col.append(h);
      for(const [day,r] of days){const line=document.createElement('p');line.textContent=day+'　'+r.best+' 步'+(r.unassisted?' · 無提示 '+r.unassisted+' 步':'');col.append(line)}forms.push(col);
    }
    host.replaceChildren(...forms);
  }
  function syncButtons(){
    const legal=acts(), am=legal.filter(a=>a.type==='move');
    const quick=q('.rg-touchactions'),quickItems=[];
    const seeingOther=other&&layout==='follow'&&!blue;
    text('.rg-touchlocation',seeingOther?'正在查看對頁':state.won?'墨珠已歸巢':names[state.page]+' · '+nodeMaps[state.page][state.node].label);
    if(!seeingOther&&!state.won){
      for(const a of legal.filter(a=>a.type==='align'))quickItems.push(['試對'+anchorNames[a.id],'touch-preview',a.id]);
      if(pending()){
        if(findAct('align',anchorPreview))quickItems.push(['落針固定','touch-align']);
        else quickItems.push(['放下圖版','touch-cancel']);
      }
      if(!pending())for(const a of legal.filter(a=>a.type==='cross'||a.type==='stamp'))quickItems.push([a.type==='cross'?'從這裡穿頁':'在此轉印','touch-'+a.type,a.id]);
      if(E.status(state).stuck&&history.length)quickItems.push(['撤回此步','touch-undo']);
    }
    if(fieldFocus&&!seeingOther&&!state.won&&!pending()){
      for(const a of am)quickItems.push([nodeMaps[state.page][a.id].label,'move',a.id]);
    }
    const quickMark=JSON.stringify(quickItems);
    if(quick.dataset.signature!==quickMark){
      const oldButtons=Array.from(quick.children);
      const next=quickItems.map(([label,action,id])=>oldButtons.find(b=>b.dataset.do===action&&b.dataset.id===(id===undefined?undefined:String(id)))||button(label,action,id));
      quick.replaceChildren(...next);quick.dataset.signature=quickMark;
    }
    if(!quickItems.length)quick.textContent=seeingOther?'按「回甲蟲所在頁」繼續行動':state.won?'已收錄本關':'點淡綠圈沿墨線移動';
    const parent=q('.rg-walk'), signature=am.map(a=>a.id).join('|');
    if(parent.dataset.signature!==signature){
      parent.replaceChildren(...am.map(a=>button(nodeMaps[state.page][a.id]?.label||a.label,'move',a.id)));parent.dataset.signature=signature;
    }
    for(const b of parent.children)b.disabled=pending()||seeingOther;
    if(!am.length&&!parent.children.length)parent.textContent=state.won?'已回到起點。':'這裡沒有可走的相鄰墨線。';
    for(const el of q('.rg-anchorbuttons').children){touchFlag(el,blue&&el.dataset.id===activeAnchor());el.disabled=state.won;el.title=state.anchor===el.dataset.id?'這裡已落針':'預覽對位，不消耗步數'}
    touchFlag(pick('spread'),layout==='spread');touchFlag(pick('follow'),layout==='follow');touchFlag(pick('light'),blue);
    pick('light').textContent=blue?'放下透光圖':'打開透光';pick('peek').hidden=blue||layout!=='follow';
    pick('peek').textContent=other?'回甲蟲所在頁':'看對頁';touchFlag(pick('peek'),other);
    const canConfirm=!!anchorPreview&&!!findAct('align',anchorPreview);
    pick('align').disabled=!blue||!canConfirm||state.won;
    pick('align').textContent=anchorPreview&&anchorPreview===state.anchor?'此處已落針':'確認落針';
    if(state.won)text('.rg-pinhint','委託已完成。');
    else if(blue&&anchorPreview&&!canConfirm&&anchorPreview!==state.anchor)text('.rg-pinhint','此處只能試對。走到原稿的'+nodeMaps[0][level().start.node].label+'或對應部位即可落針。');
    else if(blue&&anchorPreview&&canConfirm)text('.rg-pinhint','這是預覽。落針可固定接縫，放下透光圖可取消。');
    else if(state.anchor)text('.rg-pinhint','目前固定在'+anchorNames[state.anchor]+'。可預覽其他支點。');
    else text('.rg-pinhint','先選擇支點預覽，再落針固定兩頁。');
    pick('cross').disabled=seeingOther||pending()||!findAct('cross');pick('stamp').disabled=seeingOther||pending()||!findAct('stamp');
    pick('stamp').textContent=state.stamped?'本關已轉印':'轉印活墨';pick('undo').disabled=!history.length;
    pick('hint').disabled=state.won;pick('hint').textContent=['要一個線索','顯示下一步','收起線索'][hintTier];
    touchFlag(pick('sound'),sound);pick('sound').textContent=sound?'音效開':'音效關';
    pane.classList.toggle('rg-won',state.won);pane.classList.toggle('rg-blue',blue);
    canvas.style.touchAction=blue&&!state.won&&!inspecting?'none':'manipulation';
    const selected=species().anchors.find(a=>a.id===activeAnchor());
    const note=q('.rg-paperread');
    if(blue&&!state.won){
      show(note,true);
      const others=species().anchors.filter(a=>a!==selected);
      note.textContent=selected
        ? (pending()?'試對':'已落針')+' · '+anchorNames[selected.id]+'吻合。'+nodeMaps[0][selected.seam].label+'重合，'+nodeMaps[0][others[0].seam].label+'仍錯開。'
        : '拖動藍曬描圖，讓兩頁的同一個器官重疊；也可點「對齊」試對。';
    }else if(!state.won&&findAct('stamp')&&!seeingOther){
      show(note,true);note.textContent='壓印後，'+names[state.ink]+'的'+inkSegment(state.ink)+'會斷開，'+names[1-state.ink]+'會補上同一段。';
    }else{show(note,false)}
    const path=returnFootprints(),canRetrace=path.length>0&&!seeingOther&&!pending();
    show(q('.rg-footprints'),canRetrace);
    if(canRetrace){
      const steps=path.map(a=>(a.type==='cross'?'穿到'+names[a.page]+'的':'')+nodeMaps[a.page][a.id].label);
      text('.rg-footroute',names[state.page]+'的'+nodeMaps[state.page][state.node].label+' → '+steps.join(' → '));
      pick('retrace').textContent='沿足跡回巢（'+path.length+' 步）';
    }

  }
  function textPlates(){
    const L=level(), sp=species(), fixed=state.anchor?anchorNames[state.anchor]:'尚未落針';
    let pin='目前固定支點為'+fixed+'。';
    const findAnchor=sp.anchors.find(a=>a.id===activeAnchor());
    if(findAnchor){pin+=' '+(blue?'目前圖上':'固定後')+'重合的是兩頁的'+nodeMaps[0][findAnchor.seam].label+'。'}
    text('.rg-textpin',pin);
    const kind={fixed:'實墨線',fragile:'細脈',living:'活墨',gate:'潮閘線',sun:'日紋',moon:'月紋'};
    const sections=sp.pages.map((pageName,page)=>{
      const section=document.createElement('section'), h=document.createElement('h4'), summary=document.createElement('p'), list=document.createElement('ul');
      h.textContent=pageName;section.append(h);
      const info=[],name=id=>nodeMaps[page][id].label;
      if(state.page===page)info.push('甲蟲在'+name(state.node));if(L.start.page===page)info.push('巢在'+name(L.start.node));
      if(!state.bead&&L.bead.page===page)info.push('墨珠在'+name(L.bead.node));for(const a of L.stations)if(a.page===page)info.push('轉印台在'+name(a.node));
      if(L.rule?.switch.page===page)info.push((L.rule.type==='gate'?'潮扣':'星盤')+'在'+name(L.rule.switch.node));
      summary.textContent=info.length?info.join('，')+'。':'';section.append(summary);
      for(const e of E.edges(state).filter(e=>e.page===page)){const li=document.createElement('li');li.textContent=name(e.from)+' ↔ '+name(e.to)+'，'+kind[e.kind]+'，'+(e.active?'可走':'不通');list.append(li)}
      section.append(list);return section;
    });
    q('.rg-textplates').replaceChildren(...sections);
  }
  function activeNote(){return !date&&sideNotes?sideNotes.notes[index]:null}
  function holdsNote(note){return !!note&&(sideNotes.reached(note,state)||history.some(s=>sideNotes.reached(note,s)))}
  function noteBest(i){
    const value=Number(local(noteKey+(i+1)));
    const current=pocketNotes.get(i)||Infinity;
    const best=Math.min(current,Number.isSafeInteger(value)&&value>0?value:Infinity);
    return Number.isFinite(best)?best:null;
  }
  function saveSideNote(){
    if(!holdsNote(activeNote()))return;
    const best=Math.min(noteBest(index)||Infinity,state.turns);
    pocketNotes.set(index,best);local(noteKey+(index+1),String(best));
  }
  function updateSideNote(){
    const note=activeNote();
    show(pick('track'),!!note);touchFlag(pick('track'),tracking&&!!note);
    show(q('.rg-sidebrief'),!!note&&tracking);
    if(note){
      const target=names[note.page]+'的'+nodeMaps[note.page][note.node].label;
      let msg=note.bead?'帶珠後前往':'取珠前前往';
      msg+='「'+target+'」找到旁註，再帶珠回巢。';
      if(holdsNote(note))msg=state.won?note.line:'旁註在身上。把墨珠帶回巢口，這張筆記就會入冊。';
      text('.rg-sidebrief','〈'+note.title+'〉　'+msg);
    }
    if(q('.rg-records').open&&sideNotes){
      const owned=sideNotes.notes.map((s,i)=>({s,i,best:noteBest(i)})).filter(e=>e.best);
      const wrap=q('.rg-noteshelf');wrap.replaceChildren();
      const heading=document.createElement('h4');heading.textContent='野外旁註　'+owned.length+' / '+sideNotes.notes.length;wrap.append(heading);
      for(const e of owned){
        const row=document.createElement('p');row.textContent='〈'+e.s.title+'〉　'+e.best+' 步歸巢。'+e.s.line;wrap.append(row);
      }
      if(!owned.length){const row=document.createElement('p');row.textContent='在主線委託點「採集旁註」，可查看這一關額外的觀察地點。';wrap.append(row);}
    }
  }
  function render(){
    const st=E.status(state), L=level(), sp=species();nav();
    updateSideNote();pane.dataset.bookColor=String(L.species);
    pane.classList.toggle('rg-fieldfocus',fieldFocus);pane.classList.toggle('rg-inspecting',inspecting);
    touchFlag(pick('fieldfocus'),fieldFocus);pick('fieldfocus').textContent=fieldFocus?'展開操作台':'專注圖版';
    touchFlag(pick('loupe'),inspecting);pick('loupe').textContent=inspecting?'收起放大鏡':'放大鏡';
    show(q('.rg-lensread'),inspecting);
    if(inspecting)text('.rg-lensread','移動指標或點圖查看細節，觀察不耗步。');
    show(q('.rig-drawer'),drawerOpen);pick('drawer').setAttribute('aria-expanded',String(drawerOpen));
    text('.rg-hudphase',state.won?'修復完成':state.bead?'回程　・　負重返巢':'去程　・　尋找墨珠');
    for(const [j,jewel] of Array.from(q('.rig-jewels').children).entries())jewel.classList.toggle('done',j===0||j===1&&state.bead||j===2&&state.won);
    text('.rg-title',L.title);
    text('.rg-accession',(date?date+'　每日挑戰':sp.id+'　'+sp.name+'　·　委託 '+(index%3+1)) );
    text('.rg-goal',L.goal||E.objective(state));text('.rg-levelnote',L.note||'');
    text('.rg-bead',state.bead?'墨珠已取':'尚未取珠');text('.rg-ink','活墨在'+names[state.ink]);text('.rg-turns',state.turns+' 步');
    const mechanics=L.rule?E.mechanicStatus(state):'';show(q('.rg-rule'),!!mechanics);text('.rg-rule',mechanics||'');
    show(q('.rg-legend-rule'),!!L.rule);text('.rg-legend-rule',L.rule?.type==='gate'?'▣ 潮扣　踏過後打開閘線':L.rule?.type==='phase'?'◉ 星盤　每次踏入切換日紋／月紋':'');
    text('.rg-here',names[state.page]+' · '+nodeMaps[state.page][state.node].label);
    let status=message||st.text||E.objective(state);
    if(st.stuck&&!state.won)status=deadEndFeedback();
    if(!state.turns&&!message&&!blue)status='從巢口舉起兩張標本。「打開透光」可親手滑紙，也可點「對齊'+sp.anchors[0].label+'」或「對齊'+sp.anchors[1].label+'」比較兩個斷口。';
    if(blue&&!st.stuck&&!state.won&&!message)status=pending()?'先看描圖的菱形斷口與原稿的圓形斷口。選定後落針，才能從吻合處穿頁。':'拖動描圖試對，或用支點按鈕觀察兩條接縫。';
    text('.rg-status',status);q('.rg-status').classList.toggle('rg-stuck',!!st.stuck&&!state.won);
    show(q('.rg-hinttext'),hintTier>0);text('.rg-hinttext',hintText());
    show(q('.rg-result'),state.won);
    if(state.won){
      q('.rg-printlink').setAttribute('href',routePrintURL());
      const best=currentBest(), total=Object.keys(records.levels).length, optimal=E.solve(E.create(index))?.length;
      const done=total===campaignSize;const title=date?'每日標本已修復':done?'三冊標本已修復完成':'已收錄〈'+L.title+'〉';
      text('.rg-resulttitle',title);text('.rg-resulttext','本次 '+state.turns+' 步'+(usedHint?'，使用過線索。':'，全程無提示。')+' 最短路線 '+optimal+' 步。'+(best?.best?' 個人最佳 '+best.best+' 步。':'')+' '+recordNotice);
      const note=activeNote(),noteText=note&&holdsNote(note)?'旁註〈'+note.title+'〉已收錄。'+note.line:'';
      const observation=[date?'':unlockText(L.species),noteText].filter(Boolean).join('　');show(q('.rg-unlock'),!!observation);text('.rg-unlock',observation);
      const next=nextUnfinished();
      pick('next').textContent=date?'回第一冊':done?'挑戰今日標本':next===index+1?(index%3===2?'翻到下一冊':'下一份委託'):'繼續未收錄委託';
    }
    if(q('.rg-records').open)fillRecords();if(q('.rg-transcript').open)textPlates();
    syncButtons();
    pick('pocket-undo').disabled=!history.length;pick('pocket-hint').disabled=state.won;
    pick('pocket-hint').textContent=pick('hint').textContent;pick('pocket-sound').textContent=pick('sound').textContent;
    text('.rg-docktip',state.won?'這份標本已收錄。':st.stuck?status:!state.turns?(blue?'拖動描圖或試對支點，再落針固定。':'試對'+sp.anchors[0].label+'或'+sp.anchors[1].label+'，接合兩頁。'):pending()?'確認落針，或放下透光圖重新試對。':message||'點圖上的綠圈移動，也可使用行動鍵。');
    show(q('.rg-pockethint'),fieldFocus&&hintTier>0);text('.rg-pockethint',hintText());schedule();
  }
  q('.rg-transcript').addEventListener('toggle',()=>{if(q('.rg-transcript').open)textPlates()});
  q('.rg-records').addEventListener('toggle',()=>{if(q('.rg-records').open){fillRecords();updateSideNote()}});
  function schedule(){if(!frame)frame=requestAnimationFrame(t=>{frame=0;draw(t);if(transition||travel||pulse)schedule()})}
  function marker(x,y,r,shape,fill,stroke,lw=1.5){
    ctx.beginPath();
    if(shape==='square')ctx.rect(x-r*.78,y-r*.78,1.56*r,1.56*r);
    else if(shape==='diamond'){ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath()}
    else ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
  }
  function label(x,y,str,fill,bg,align='center',size=13){
    ctx.save();ctx.font='600 '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
    const w=ctx.measureText(str).width, left=x-(align==='center'?w/2:align==='right'?w:0);
    if(bg){ctx.fillStyle=bg;ctx.fillRect(left-3,y-size*.60,w+6,size*1.22)}
    ctx.fillStyle=fill;ctx.fillText(str,x,y);ctx.restore();
  }
  function draw(t){
    const w=canvas.clientWidth;if(!w)return;
    const stacked=!blue&&layout==='spread'&&w<580;
    const dual=!blue&&layout==='spread';
    // Keep the action dock in place when a pinned overlay becomes two separate paper sheets.
    const fieldHeight=w>=580?Math.min(560,Math.max(325,(window.innerHeight||850)-355),Math.max(305,w*.44)):Math.min(420,Math.max(265,w*.62));
    const h=Math.round(stacked?Math.max(405,w*1.22):fieldFocus?fieldHeight:blue?Math.min(475,Math.max(265,w*.59)):dual?Math.min(450,Math.max(305,w*.44)):Math.min(470,Math.max(265,w*.62)));
    if(lastSize.w!==w||lastSize.h!==h){canvas.style.height=h+'px';lastSize={w,h}}
    const d=Math.min(2.5,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=blue?'#17384b':'#eee9da';ctx.fillRect(0,0,w,h);pointables=[];spaces=[];labels=[];
    const sh=nowOffset(t);
    function makeSpace(pg,rect,shift={x:0,y:0}){
      const {x,y,rw,rh}=rect,side=7,top=28,bottom=8;
      const s=Math.min((rw-2*side)/stageW,(rh-top-bottom)/stageH);
      const ox=x+(rw-stageW*s)/2+(shift.x-stageLeft)*s,oy=y+top+(rh-top-bottom-stageH*s)/2+(shift.y-stageTop)*s;
      const sp={pg,s,ox,oy,rect,point:id=>{const n=nodeMaps[pg][id];return {x:ox+n.x*s,y:oy+n.y*s}}};spaces[pg]=sp;return sp;
    }
    function paper(rect,night,pg){ctx.save();ctx.translate(rect.x,rect.y);A.paper?.(ctx,rect.rw,rect.rh,{species:level().species,speciesId:species().id,blue:night,variant:pg,overlay:false});ctx.restore()}
    function botanical(sp){
      ctx.save();const {x,y,rw,rh}=sp.rect;ctx.beginPath();ctx.rect(x,y,rw,rh);ctx.clip();
      ctx.translate(sp.ox,sp.oy);ctx.scale(sp.s,sp.s);
      A.plant(ctx,nodeMaps[sp.pg],{species:level().species,speciesId:species().id,blue,overlay:blue&&sp.pg===1,variant:sp.pg,alpha:blue?(sp.pg?.68:.84):1,scale:1});ctx.restore();
    }
    if(blue){
      const current=drag?.moved?(drag.near?.id||null):activeAnchor();
      let rect={x:0,y:0,rw:w,rh:h};paper(rect,true,0);botanical(makeSpace(0,rect));botanical(makeSpace(1,rect,sh));
      label(13,15,'透光疊頁  /  '+(current?'對齊'+anchorNames[current]:drag?.moved?'移動中':'原位'),'#ecdfbd','#214353','left',13);
      label(w-11,15,'○ '+names[0].replace(/原稿|描圖/g,'')+'　◇ '+names[1].replace(/原稿|描圖/g,''),'#d5e7e9','#214353','right',12);
    }else{
      const pgs=dual?[0,1]:[other?1-state.page:state.page];
      for(const pg of pgs){
        const rect=dual?(stacked?{x:0,y:pg*h/2,rw:w,rh:h/2-1}:{x:pg*w/2,y:0,rw:w/2-1,rh:h}):{x:0,y:0,rw:w,rh:h};
        paper(rect,false,pg);botanical(makeSpace(pg,rect));
        label(rect.x+11,rect.y+14,names[pg]+'  /  '+species().heights[pg]+' cm','#3b483c','#f3eddd','left',13);
        if(dual){ctx.strokeStyle='#c8bfac';ctx.lineWidth=1;ctx.strokeRect(rect.x+.5,rect.y+.5,rect.rw-1,rect.rh-1)}
      }
    }
    for(const sp of spaces.filter(Boolean))paths(sp);
    for(const sp of spaces.filter(Boolean))nodes(sp);
    const sp=spaces[state.page];if(sp){
      let p=sp.point(state.node);
      if(travel){const f=Math.min(1,(t-travel.time)/240),from=sp.point(travel.from),to=sp.point(travel.to),v=1-(1-f)*(1-f);p={x:from.x*(1-v)+to.x*v,y:from.y*(1-v)+to.y*v};if(f===1)travel=null}
      A.bug(ctx,p.x,p.y,{blue,angle:facing,carrying:state.bead&&!state.won,scale:Math.max(.95,Math.min(1.48,sp.s*1.42)),time:travel?t:0});
    }else travel=null;
    const guideAnchor=drag?.moved?drag.near?.id:activeAnchor();
    if(blue&&guideAnchor&&spaces[0]){const p=spaces[0].point(guideAnchor);marker(p.x,p.y,9.2,'circle',null,'#dfc174',1.8);marker(p.x,p.y,3.3,'circle','#ffebad','#704d26')}
    paintLabels();
    if(inspecting){
      const target=inspectionPoint || (sp?sp.point(state.node):{x:w/2,y:h/2});
      A.loupe?.(ctx,canvas,target,w,h,d);
    }
    if(pulse){
      const elapsed=Math.max(0,(t-pulse.time)/pulse.duration);
      if(elapsed>=1)pulse=null;
      else if(sp)A.actionPulse?.(ctx,pulse.kind,sp.point(state.node),elapsed,{blue,w,h,fromRight:!!state.page});
    }
    ctx.setLineDash([]);
  }
  function paths(sp){
    const pg=sp.pg,edges=E.edges(state).filter(e=>e.page===pg),lineColor=blue?(pg?'#9ce1eb':'#f4e0b6'):(pg?'#596b77':'#34614f');
    for(const edge of edges){
      const from=sp.point(edge.from),to=sp.point(edge.to),lighter=blue?'#7095a0':'#988d7f';
      const isThin=edge.kind==='fragile',live=edge.kind==='living',active=edge.active, trace=blue&&pg===1;
      const ruled=['gate','sun','moon'].includes(edge.kind);
      const line=ruled?(active?(blue?'#ffbc80':'#854934'):lighter):active?(live?(blue?'#ffce78':'#a15b28'):lineColor):lighter;
      ctx.save();ctx.lineCap='round';ctx.globalAlpha=active?.96:.56;
      const seg=(color,width,dash)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke()};
      if(active){seg(blue?'#254752':'#f3ecdb',live?6.6:isThin?3.8:5,[])}
      if(!active)seg(line,isThin?1.45:1.7,[2,6]);else if(live){seg(line,5,[]);seg(blue?'#28444d':'#f6e9cd',1.2,[])}else if(isThin){seg(line,1.8,[5,3]);}else seg(line,2.5,trace?[7,3]:[]);
      if(ruled){
        const mx=(from.x+to.x)/2, my=(from.y+to.y)/2;
        const symbol=edge.kind==='gate'?'閘':edge.kind==='sun'?'日':'月';ctx.globalAlpha=1;
        label(mx,my,symbol,active?(blue?'#fff4bc':'#71361e'):(blue?'#c5d5d7':'#615d54'),blue?'#274755':'#f5efdd','center',11);
      }
      ctx.restore();
      if(hoverNode&&hoverNode.page===pg&&pg===state.page&&!pending()&&findAct('move',hoverNode.node)&&
        ((edge.from===state.node&&edge.to===hoverNode.node)||(edge.to===state.node&&edge.from===hoverNode.node))){
        ctx.save();ctx.globalAlpha=.95;seg(blue?'#80f1da':'#c87a27',3,[3,4]);ctx.restore();
      }
    }
  }
  function nodes(sp){
    const pg=sp.pg,available=acts().filter(a=>a.type==='move').map(a=>a.id),L=level(), positions=species().nodes[pg];
    const baseInk=blue?(pg?'#c1f1f0':'#f4dfab'):'#38483b',face=blue?'#214558':'#faf4e7';
    const labelBack=blue?'#17384cf7':'#f7f3e8ed';
    for(const n of positions){
      const id=n.id,p=sp.point(id),current=pg===state.page&&id===state.node,isSeam=id==='upper'||id==='lower',isBead=!state.bead&&pg===L.bead.page&&id===L.bead.node,home=pg===0&&id==='root',stat=(L.stations||[]).some(a=>a.page===pg&&a.node===id),canMove=pg===state.page&&available.includes(id);

      const sw=L.rule?.switch, isSwitch=!!sw&&sw.page===pg&&sw.node===id;
      const shape=pg===1?'diamond':'circle';
      if(canMove){
        marker(p.x,p.y,9,shape,blue?'#77cfbf26':'#8ab07738',blue?'#8bdbbb':'#749a6b',1.6);
        if(hoverNode?.page===pg&&hoverNode.node===id)marker(p.x,p.y,12,shape,null,blue?'#f4d383':'#ac6d28',1.8);
      }
      marker(p.x,p.y,isSeam?5.3:3.0,shape,canMove?(blue?'#87dcb4':'#548668'):face,baseInk,1.45);
      if(isSwitch){marker(p.x,p.y,8.4,'square',null,blue?'#f3bc80':'#984a35',1.8)}
      if(stat)marker(p.x-7,p.y+6,4.0,'square',face,blue?'#edcc81':'#9c6127',1.4);
      if(isBead){let x=p.x+7,y=p.y-10;ctx.save();ctx.fillStyle=blue?'#a2ddff':'#506e96';ctx.strokeStyle=blue?'#fff6cd':'#2d4569';ctx.beginPath();ctx.moveTo(x,y-6);ctx.bezierCurveTo(x+2,y-3,x+6,y,x+4,y+3);ctx.bezierCurveTo(x+1,y+8,x-8,y+4,x-3,y-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
      if(home&&state.bead)marker(p.x,p.y,11,'circle',null,'#b56f33',1.9);
      const sameTwin=blue&&isSeam&&Math.hypot(p.x-spaces[1-pg].point(id).x,p.y-spaces[1-pg].point(id).y)<1.5;
      if(sameTwin&&pg===1)marker(p.x,p.y,9,'circle',null,blue?'#f7cf76':'#a46d32',1.9);
      const note=activeNote();
      if(tracking&&note&&note.page===pg&&note.node===id&&!holdsNote(note)){
        const nx=p.x+12,ny=p.y+9;
        marker(nx,ny,6,'diamond',state.bead===note.bead?'#e1b04e':'#a39e85',blue?'#eddbb7':'#705032',1.6);
        labels.push({p:{x:nx,y:ny},s:'旁註',current:false,home:false,rect:sp.rect,ink:blue?'#ffdfa0':'#704322',bg:labelBack,rank:6});
      }
      const important=isBead||home||isSeam||stat||current||isSwitch;
      if((important&&!blue)||(blue&&(isBead||home||isSeam||isSwitch)&&!(pg===1&&sameTwin))){
        let s=(isBead?'墨珠 · ':'')+(home?'歸巢':n.label)+(stat?' · 印台':'')+(isSwitch?(L.rule.type==='gate'?' · 潮扣':' · 星盤'):'');
        if(blue&&isSeam&&!sameTwin)s=(pg?'◇ ':'○ ')+n.label;
        if(sameTwin)s=n.label+(pending()||drag?.moved?' · 吻合':' · 接通');
        labels.push({p,s,current,home,rect:sp.rect,ink:sameTwin?'#ffdfa0':baseInk,bg:labelBack,rank:sameTwin?5:isBead?4:home?3:isSwitch?2:1});
      }
      pointables.push({page:pg,node:id,x:p.x,y:p.y,priority:canMove?2:pg===state.page?1:0});
    }
  }
  function paintLabels(){
    const boxes=[];
    const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    for(const item of labels.sort((a,b)=>b.rank-a.rank)){
      const {p,s,current,rect}=item,size=rect.rw<280?11:13;
      ctx.font='600 '+size+'px system-ui, sans-serif';
      const half=ctx.measureText(s).width/2+4,dy=current?23:15;
      const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
      const positions=[[0,-dy],[0,dy],[half+10,-dy],[-half-10,-dy],[half+10,dy],[-half-10,dy],[half+10,0],[-half-10,0],[0,-dy-17],[0,dy+17]];
      let chosen;
      for(const [dx,dy2] of positions){
        const x=clamp(p.x+dx,rect.x+half+2,rect.x+rect.rw-half-2);
        const y=clamp(p.y+dy2,rect.y+35,rect.y+rect.rh-10);
        const box={left:x-half,right:x+half,top:y-size*.65,bottom:y+size*.65};
        const crossing=boxes.filter(b=>overlap(box,b)).length;
        const hidesNode=pointables.some(n=>n.x+4>box.left&&n.x-4<box.right&&n.y+4>box.top&&n.y-4<box.bottom);
        const score=4*crossing+(hidesNode?1:0);
        if(!chosen||chosen.score>score)chosen={x,y,box,score};
        if(!score)break;
      }
      const {x,y,box}=chosen;
      if(Math.hypot(x-p.x,y-p.y)>22){
        ctx.save();ctx.strokeStyle=item.ink;ctx.globalAlpha=.64;ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(x,y);ctx.stroke();ctx.restore();
      }
      label(x,y,s,item.ink,item.bg,'center',size);boxes.push(box);
    }
  }

  function nearestAnchor(position,scale){
    let nearest=null;
    for(const a of species().anchors){
      const target=offset(a.id),distance=scale*Math.hypot(position.x-target.x,position.y-target.y);
      if(distance<=13&&(!nearest||distance<nearest.distance))nearest={id:a.id,distance};
    }
    return nearest;
  }
  function readLens(event){
    const box=canvas.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;
    inspectionPoint={x,y};
    const nearest=pointables.map(p=>({p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];
    const p=nearest?.p;
    const nearby=nearest&&nearest.d<=24;
    const isStation=nearby&&level().stations?.some(k=>k.node===p.node&&k.page===p.page);
    let line='移動指標或點圖查看細節。收起放大鏡即可繼續。';
    if(nearby){
      const status=p.page===state.page&&p.node===state.node?'甲蟲所在處':p.page===state.page&&findAct('move',p.node)?'與腳下墨線相連':'';
      line=[names[p.page],nodeMaps[p.page][p.node].label,isStation?'有一座轉印台':'',status].filter(Boolean).join('　·　');
    }
    text('.rg-lensread',line);schedule();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(inspecting){readLens(event);return}
    if(!blue||state.won||!spaces[1]||event.isPrimary===false||event.button!==0)return;
    const start=nowOffset(performance.now());
    drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,scale:spaces[1].s,start,position:start,moved:false,near:null};
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(inspecting){readLens(event);return}
    if(!drag){
      if(event.pointerType==='touch'||state.won)return;
      const bounds=canvas.getBoundingClientRect(),mx=event.clientX-bounds.left,my=event.clientY-bounds.top;
      const hit=pointables.filter(p=>p.page===state.page&&findAct('move',p.node)&&Math.hypot(p.x-mx,p.y-my)<19).sort((a,b)=>Math.hypot(a.x-mx,a.y-my)-Math.hypot(b.x-mx,b.y-my))[0]||null;
      if(hoverNode?.node!==hit?.node||hoverNode?.page!==hit?.page){hoverNode=hit;schedule()}
      canvas.style.cursor=blue?'grab':hit?'pointer':'default';return;
    }
    if(drag.pointer!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;transition=null;
    const limit=v=>Math.max(-130,Math.min(130,v));
    drag.position={x:limit(drag.start.x+dx/drag.scale),y:limit(drag.start.y+dy/drag.scale)};
    drag.near=nearestAnchor(drag.position,drag.scale);schedule();
  });
  canvas.addEventListener('pointerleave',()=>{if(hoverNode){hoverNode=null;schedule()}});
  function endDrag(event,cancel){
    if(!drag||drag.pointer!==event.pointerId)return;
    const finished=drag;drag=null;
    if(!finished.moved)return;
    lastDragEnd={x:event.clientX,y:event.clientY,at:performance.now()};
    const snap=cancel?null:finished.near;
    if(snap){anchorPreview=snap.id;message=anchorNames[snap.id]+'已試對，兩張紙仍可移動。';}
    else if(!cancel)message='兩個支點都還沒吻合，描圖回到拖動前的位置。';
    transition=lowMotion()?null:{from:finished.position,to:offset(activeAnchor()),time:performance.now()};
    render();
  }
  canvas.addEventListener('pointerup',ev=>endDrag(ev,false));
  canvas.addEventListener('pointercancel',ev=>endDrag(ev,true));
  canvas.addEventListener('click',event=>{
    if(inspecting)return;
    if(lastDragEnd&&performance.now()-lastDragEnd.at<420&&Math.hypot(event.clientX-lastDragEnd.x,event.clientY-lastDragEnd.y)<5){lastDragEnd=null;return}
    const box=canvas.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;
    const pts=pointables.map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)})).filter(p=>p.d<22).sort((a,b)=>Math.abs(a.d-b.d)<4?b.priority-a.priority:a.d-b.d);
    if(!pts.length||state.won)return;
    const p=pts[0];
    if(!blue&&!state.turns&&p.node===state.node&&p.page===state.page){blue=true;return render()}
    if(blue&&!state.anchor&&!pending()&&anchorNames[p.node]){preview(p.node);return}
    if(pending()){if(anchorNames[p.node])preview(p.node);else{message='這是對位預覽；請確認落針或放下透光圖再移動。';render()}return}
    if(blue&&anchorNames[p.node]&&p.page!==state.page){preview(p.node);return}
    if(p.page===state.page&&findAct('move',p.node)){take('move',p.node);return}
    if(findAct('cross')&&p.node===state.node&&(p.page!==state.page||blue)){take('cross');return}
    if(blue&&anchorNames[p.node]){preview(p.node);return}
    message=p.page!==state.page?'這是對頁；甲蟲要從已接合的斷口跨過去。':(p.node===state.node?'甲蟲就在這裡。可在行動面板選擇下一步。':'這裡尚未與腳下的墨線相連。');render();
  });

  if(typeof ResizeObserver==='function')new ResizeObserver(schedule).observe(q('.rg-stage'));
  else window.addEventListener('resize',schedule);
  function openFromURL(mode){
    const params=new URLSearchParams(window.location.search), requested=params.get('daily'), n=Number(params.get('level'));
    if(requested==='today'||validDate(requested))initLevel(9,requested==='today'?today():requested,true,mode);
    else initLevel(Number.isInteger(n)&&n>=1&&n<=campaignSize?n-1:0,'',true,mode);
  }
  window.addEventListener('popstate',()=>openFromURL('none'));openFromURL('replace');
})();
