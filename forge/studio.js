(() => {
  'use strict';
  const F=window.FolioForge,patterns=window.ForgePatterns,$=id=>document.getElementById(id);
  const names={'.':['·','擦除','移除當格墨脈。'], '#':['╱','墨脈','畫出能負重的墨脈。相鄰格會自動相連。'],
    '=':['◎','穿頁孔','兩頁同一格各畫一個孔，甲蟲就能在這裡穿頁。'], '~':['≈','薄脈','空手能走；取珠後需要另找歸途。'],
    '!':['✣','潮釦','每次進入會切換高、低墨位。兩張紙共用墨位。'], '+':['▲','高潮閘','高墨位時才能進入，開局為低墨位。'],
    '-':['▽','低潮閘','低墨位時才能進入。'], 'N':['◉','根巢','點選原稿格子，移動甲蟲的家。'], 'B':['◆','墨珠','點選描圖格子，把墨珠放在那裡。']};
  const draftKey='pagebeetle-forge-draft-v1', shelfKey='pagebeetle-forge-shelf-v1';
  const coordinate=i=>String.fromCharCode(65+i%6)+(Math.floor(i/6)+1);
  const clone=m=>({title:m.title,pages:[...m.pages],nest:m.nest,bead:m.bead});
  const say=s=>{$('notice').textContent=s;};
  function read(key,def){try{return JSON.parse(localStorage.getItem(key))??def;}catch{return def;}}
  function write(key,v){try{localStorage.setItem(key,JSON.stringify(v));return true;}catch{return false;}}
  function fromStore(){try{return F.validate(read(draftKey,null));}catch{return clone(patterns.tideAtlas);}}
  function storedShelf(){const value=read(shelfKey,[]);if(!Array.isArray(value))return [];
    return value.slice(0,8).flatMap(v=>{try{return [F.validate(v)];}catch{return [];}});}
  let inking=null;
  let shelf=storedShelf(),map=fromStore(),mode='edit',page=0,brush='#',cursor=0,run=null,history=[],travel=[],inspected=null,
    timer=null,film=null,frame=0,angle=0,shared=false,flash='',saveFailed=false;
  function readHistory(){
    const record=read(draftKey+'-undo',null);
    if(!record||record.map!==F.encode(map)||!Array.isArray(record.edits))return [];
    try{return record.edits.slice(-64).map(F.validate);}catch{return [];}
  }
  const upcoming=new URLSearchParams(location.search).get('template');
  if(!upcoming&&!location.hash)history=readHistory();
  if(upcoming&&Object.hasOwn(patterns,upcoming))map=clone(patterns[upcoming]);
  if(location.hash.startsWith('#FB1-')){
    try{map=F.decode(location.hash.slice(1));mode='play';run=F.start(map);shared=true;}
    catch(e){flash=e.message;}
  }
  const icons=['#','.','=','~','!','+','-','N','B'], cells=[],brushes={};
  function makeButton(label,listener){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',listener);return b;
  }
  function stop(){if(timer!==null)clearInterval(timer);timer=null;film=null;frame=0;}
  function persist(){
    if(!shared&&new URLSearchParams(location.search).has('template')){
      try{const u=new URL(location.href);u.searchParams.delete('template');window.history.replaceState(null,'',u.href);}catch{}
    }
    write(draftKey+'-undo',{map:F.encode(map),edits:history});
    if(!write(draftKey,map)&&!saveFailed){say('瀏覽器無法保存草稿。本頁仍可製作，完成後請複製圖碼。');saveFailed=true;}}
  function remember(){if(inking?.remembered)return;if(inking)inking.remembered=true;history.push(clone(map));if(history.length>64)history.shift();}
  function clearResult(){inspected=null;$('inspection').hidden=true;$('code').value='';}
  function install(value,save=true){stop();remember();map=clone(value);mode='edit';page=0;cursor=map.nest;
    run=null;travel=[];shared=false;clearResult();if(save)persist();render();}
  function selectPage(p){if(mode!=='edit')return;page=p;render();}
  function selectBrush(b){brush=b;if(b==='N')page=0;if(b==='B')page=1;render();}
  for(const b of icons){
    const el=makeButton('',()=>selectBrush(b));el.setAttribute('aria-label',names[b][1]);
    const icon=document.createElement('b');icon.setAttribute('aria-hidden','true');icon.textContent=names[b][0];
    el.append(icon,document.createTextNode(names[b][1]));$('palette').append(el);brushes[b]=el;
  }
  function setTile(i,t){const p=map.pages[page];map.pages[page]=p.slice(0,i)+t+p.slice(i+1);}
  function paint(i){
    if(brush==='N'||brush==='B'){
      if((brush==='N'&&page!==0)||(brush==='B'&&page!==1)){say('請切到對應紙面放置這個部位。');return;}
      const prop=brush==='N'?'nest':'bead';if(map[prop]===i)return;
      remember();map[prop]=i;setTile(i,'#');
    }else{
      if((page===0&&map.nest===i)||(page===1&&map.bead===i)){say('這格已放了巢或墨珠。請先選相應畫筆移走它。');return;}
      if(map.pages[page][i]===brush)return;remember();setTile(i,brush);
    }
    clearResult();say(coordinate(i)+' 已'+(brush==='.'?'擦除':'落筆為'+names[brush][1])+'。');persist();render();
  }
  function trial(){
    if(mode==='edit')finishTitle();stop();mode='play';run=F.start(map);travel=[];page=0;angle=0;cursor=run.pos;
    say('試走開始。點相鄰格或按方向鍵，到成對的孔可穿頁。');render();
  }
  function edit(){const imported=shared;stop();mode='edit';run=null;page=0;travel=[];shared=false;
    if(imported){const original=fromStore();history.push(original);persist();if(location.hash)try{window.history.replaceState(null,'',location.pathname+location.search);}catch{}}
    say(imported?'圖譜已複製到製圖桌，可撤筆回到原來的底稿。':'已回到原來的兩張底稿。');render();}
  function inspect(){if(mode==='edit')finishTitle();
    inspected=F.solve(map);$('inspection').hidden=false;
    const r=inspected;$('result').textContent=r.path?'可通關。最短 '+r.path.length+' 步，能取珠並回巢。':
      r.picked?'可以取珠，但所有帶珠路線都回不到巢。檢查看薄脈、墨閘和第二個穿頁孔。':'走不到描圖上的墨珠。請檢查墨路中斷處、兩頁的穿頁孔及墨位。';
    $('replay').hidden=!r.path;return r;}
  function action(a,playback=false){
    if(mode==='edit'||(!playback&&mode==='replay'))return;
    const before=run,next=F.step(map,run,a);if(!next){say('那條路目前不通。');return;}
    travel.push({state:run,angle});run=next;page=run.page;cursor=run.pos;
    if(a!=='F')angle={U:0,R:Math.PI/2,D:Math.PI,L:-Math.PI/2}[a];
    if(F.won(map,run)){if(timer!==null)clearInterval(timer);timer=null;film=null;
      say((playback?'演算回放完成。':'你把墨珠帶回巢了。')+'共 '+travel.length+' 步。');}
    else if(next.carrying&&!before.carrying)say('墨珠已取得。現在薄脈承受不了重量。');
    else if(next.flood!==before.flood)say('潮釦已翻轉。現在是'+(next.flood?'高':'低')+'墨位。');
    else if(a==='F')say('穿過兩張紙的對位孔。');
    render();
  }
  function runFilm(){
    if(mode==='replay'&&film){if(timer!==null){clearInterval(timer);timer=null;}else timer=setInterval(tick,460);render();return;}
    const solution=inspect();if(!solution.path)return;
    trial();mode='replay';film=solution.path;frame=0;say('演算取得的最短路線，逐步依遊戲規則重走。');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(tick,460);render();
  }
  function tick(){if(!film||frame>=film.length)return;const a=film[frame++];action(a,true);}
  function clickCell(i){cursor=i;
    if(mode==='edit'){paint(i);return;}
    if(mode==='replay')return;
    if(i===run.pos&&F.step(map,run,'F')){action('F');return;}
    const a=F.actions.find(x=>x!=='F'&&F.step(map,run,x)?.pos===i);
    if(a)action(a);else say('點一下與甲蟲相鄰且有墨脈相連的格子。');}
  for(let i=0;i<F.size;i++){
    const b=makeButton('',()=>clickCell(i));b.dataset.cell=coordinate(i);
    b.addEventListener('focus',()=>{cursor=i;cells.forEach((c,j)=>c.tabIndex=j===i?0:-1);$('coordinates').textContent=coordinate(i);});
    $('grid').append(b);cells.push(b);
  }
  const grille=$('grid');
  function pointerCell(e){
    const r=grille.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*6),y=Math.floor((e.clientY-r.top)/r.height*5);
    return x>=0&&x<6&&y>=0&&y<5?y*6+x:null;
  }
  grille.addEventListener('pointerdown',e=>{
    if(mode!=='edit'||e.button!==0||e.pointerType==='touch'||brush==='N'||brush==='B')return;
    const i=pointerCell(e);if(i===null)return;
    inking={pointer:e.pointerId,last:i,remembered:false};grille.setPointerCapture(e.pointerId);
    cursor=i;paint(i);
  });
  grille.addEventListener('pointermove',e=>{
    if(!inking||inking.pointer!==e.pointerId)return;
    const i=pointerCell(e);if(i===null||i===inking.last)return;
    let x=inking.last%6,y=Math.floor(inking.last/6);const targetX=i%6,targetY=Math.floor(i/6);
    while(x!==targetX||y!==targetY){
      if(Math.abs(x-targetX)>=Math.abs(y-targetY)&&x!==targetX)x+=Math.sign(targetX-x);
      else y+=Math.sign(targetY-y);
      cursor=y*6+x;paint(cursor);
    }
    inking.last=i;
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])grille.addEventListener(event,()=>{inking=null;});
  function undoPlay(){if(mode!=='play'||!travel.length)return;const h=travel.pop();run=h.state;angle=h.angle;page=run.page;cursor=run.pos;say('已退一步。');render();}
  function finishTitle(){
    const field=$('title-field'),title=field.value.trim()||'未命名的墨路';
    if(title!==map.title){remember();map.title=title;clearResult();persist();}
    field.value=map.title;$('board-name').textContent=map.title;
  }
  function render(){
    const editing=mode==='edit',playing=mode==='play',complete=run&&F.won(map,run);
    $('editor').hidden=!editing;$('play-controls').hidden=editing||mode==='replay';$('trial').hidden=editing;
    $('trial-name').textContent=mode==='replay'?'演算回放':complete?'墨珠歸巢':'試走';
    $('mode-label').textContent=editing?'製圖中':mode==='replay'?'回放中':complete?'已歸巢':'試走中';
    $('edit').textContent=shared?'複製到製圖桌':'回製圖桌';$('restart').textContent=mode==='replay'?'親自試走':'重走';
    if(document.activeElement!==$('title-field'))$('title-field').value=map.title;$('board-name').textContent=map.title;
    for(let j=0;j<2;j++){const b=$('page'+j);b.setAttribute('aria-pressed',String(j===page));b.disabled=!editing&&j!==page;}
    for(const k of icons)brushes[k].setAttribute('aria-pressed',String(k===brush));
    $('brush-help').textContent=names[brush][2];$('undo-edit').disabled=!history.length;
    if(run){$('move-count').textContent=travel.length+' 步';$('trial-state').textContent=(run.carrying?'已帶珠':'空手')+'　·　'+(run.flood?'高':'低')+'墨位　·　'+(page?'描圖':'原稿')+' '+coordinate(run.pos);
      $('flip').disabled=!playing||!F.step(map,run,'F');$('undo-play').disabled=!playing||!travel.length;
      document.querySelectorAll('[data-act]').forEach(b=>b.disabled=!playing||!F.step(map,run,b.dataset.act));}
    $('context').textContent=editing?'畫筆 ／ '+names[brush][1]:complete?'墨珠已回到根巢':(page?'描圖':'原稿')+'　·　'+(run.carrying?'帶珠回巢':'前往取珠');
    $('coordinates').textContent=coordinate(cursor);$('grid').setAttribute('aria-label',editing?'製圖桌。方向鍵選格，空白鍵落筆。':'試走圖版。方向鍵移動，空白鍵穿頁。');
    cells.forEach((b,i)=>{
      const t=map.pages[page][i];const extra=!page&&i===map.nest?'，根巢':page&&i===map.bead?'，墨珠':'';
      b.setAttribute('aria-label',coordinate(i)+' '+(t==='.'?'空格':names[t][1])+extra+(run&&run.pos===i?'，甲蟲位置':''));
      b.tabIndex=i===cursor?0:-1;b.classList.toggle('legal',!!run&&playing&&F.actions.some(a=>a!=='F'&&F.step(map,run,a)?.pos===i));
    });
    $('replay').textContent=mode==='replay'&&film?(timer?'暫停回放':'繼續回放'):'看最短解';
    stepFilm.hidden=mode!=='replay'||!film||timer!==null;
    window.ForgeDraw($('board-art'),map,page,run,angle,mode);
  }
  const stepFilm=makeButton('播放下一步',tick);$('inspection').append(stepFilm);stepFilm.hidden=true;
  $('page0').onclick=()=>selectPage(0);$('page1').onclick=()=>selectPage(1);
  $('title-field').addEventListener('change',finishTitle);
  $('undo-edit').onclick=()=>{if(!history.length)return;map=history.pop();clearResult();persist();say('已撤回上一筆修改。');render();};
  $('check').onclick=()=>{inspect();say('');render();};$('try').onclick=trial;$('edit').onclick=edit;$('restart').onclick=trial;
  $('replay').onclick=runFilm;$('flip').onclick=()=>action('F');$('undo-play').onclick=undoPlay;
  document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>action(b.dataset.act));
  function stageKeys(event){
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    const k=event.key,a={ArrowUp:'U',ArrowRight:'R',ArrowDown:'D',ArrowLeft:'L'}[k],space=k===' ';
    const el=event.target;if(!a&&!space)return;if($('guide').open||!el||(el.closest('input,textarea,summary,dialog')||space&&el.closest('button')&&!el.closest('#grid')))return;
    if(mode==='edit'){
      if(!el.closest('#grid'))return;event.preventDefault();
      if(a){const [dx,dy]=F.delta[a],x=cursor%6+dx,y=Math.floor(cursor/6)+dy;
        if(x>=0&&x<6&&y>=0&&y<5){cursor=y*6+x;cells[cursor].focus();}}
      else paint(cursor);
    }else if(mode==='play'){
      event.preventDefault();action(space?'F':a);if(el.closest('#grid'))cells[cursor].focus();
    }
  }
  document.addEventListener('keydown',stageKeys);
  $('open-guide').onclick=()=>$('guide').showModal();$('close-guide').onclick=()=>$('guide').close();
  for(const [id,m] of Object.entries(patterns))$('presets').append(makeButton(m.title,()=>{install(m);$('templates').open=false;say(id==='repair'?'底稿缺一筆，先用驗圖找出問題。':'已換底稿，可撤筆回復上一份。');}));
  $('presets').append(makeButton('新建空白雙頁',()=>{
    const blank=['.'.repeat(24)+'#'+'.....','.....#'+'.'.repeat(24)];
    install({title:'未命名的墨路',pages:blank,nest:24,bead:5});$('templates').open=false;
    say('已鋪好空白雙頁。先在原稿從 A5 畫出一條路，再在描圖接到 F1 的墨珠。');}));
  function readCode(value){
    let raw=value.trim();if(!raw.startsWith('FB1-')){try{raw=new URL(raw).hash.slice(1);}catch{}}
    return F.decode(raw);
  }
  async function copy(value,msg){$('code').value=value;try{await navigator.clipboard.writeText(value);say(msg);}
    catch{$('code').focus();$('code').select();say('已選取文字，可用系統的複製功能。');}}
  function availableCode(){const r=inspect();if(!r.path){say('請先修補墨路，完整的去回程通過驗圖後即可分享。');return null;}return F.encode(map);}
  $('generate-code').onclick=()=>{const code=availableCode();if(code){$('code').value=code;say('圖碼已寫入下方，可複製或貼到離線版。');}};
  $('copy-code').onclick=()=>{const c=availableCode();if(c)copy(c,'完整圖碼已複製。');};
  $('copy-link').onclick=()=>{const c=availableCode();if(!c)return;
    if(!/^https?:$/.test(location.protocol)){copy(c,'離線版已複製可交換的圖碼。');return;}
    const u=new URL(location.href);u.search='';u.hash=c;copy(u.href,'已複製挑戰連結。若對方沒有網站存取權，可將圖碼貼到離線版匯入。');};
  $('import-code').onclick=()=>{try{const m=readCode($('code').value);clearResult();stop();shared=true;map=m;mode='play';trial();say('已載入圖譜。自己的草稿仍保存在製圖桌，選「複製到製圖桌」才會取代。');}
    catch(e){say(e.message);}};
  function renderShelf(){
    const ul=$('saved');ul.replaceChildren();
    for(const [i,item] of shelf.entries()){
      const li=document.createElement('li'),n=document.createElement('span');n.textContent=item.title;
      li.append(n,makeButton('取出',()=>{install(item);$('drawers').open=false;say('已在製圖桌打開底稿。');}),
        makeButton('移出',()=>{shelf.splice(i,1);const ok=write(shelfKey,shelf);renderShelf();say(ok?'已移出該份底稿。':'已從此頁底稿匣移出。');}));
      ul.append(li);
    }
  }
  $('store').onclick=()=>{if(mode==='edit')finishTitle();
    if(shelf.some(v=>F.encode(v)===F.encode(map))){say('同一份底稿已在匣內。');return;}
    if(shelf.length>=8){say('底稿匣已滿。請先移出一份，再收存新稿。');return;}
    shelf.unshift(clone(map));const ok=write(shelfKey,shelf);renderShelf();say(ok?'這份底稿已收存。':'本頁暫存成功。瀏覽器限制儲存，請另複製圖碼。');};
  if(flash)say(flash);cursor=run?run.pos:map.nest;renderShelf();render();
})();
