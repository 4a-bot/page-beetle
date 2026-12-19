(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const book = window.GardenBook, engine = window.GardenEngine;
  if (!book?.levels?.length || !engine) {
    $('#message').textContent = '溫室標本無法載入。請重新整理頁面。';
    return;
  }
  const params = new URLSearchParams(location.search);
  const trail = window.FolioTrailLink;
  const visit = params.get('observation')==='1' && !trail;
  const transfer = window.FolioTransfer;
  const key = trail?.key || 'folio.garden.v3';
  const names = ['原稿', '改稿'];
  const directions = ['縫', '順', '逆'];
  const tiers = ['初探', '變奏', '深研'];
  const pages = $$('.page'), mounts = $$('.mount');
  let save = {version: 1, last: 1, completed: {}};
  try {
    const saved = visit ? null : JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1 && saved.completed && typeof saved.completed === 'object') save = saved;
  } catch {}
  function persist() {
    if (visit) return;
    try {
      const disk=JSON.parse(localStorage.getItem(key));
      if (disk?.version===1) {
        for(const [id,best] of Object.entries(disk.completed||{})){
          if(Number.isInteger(best)&&best>0) save.completed[id]=Math.min(Number(save.completed[id])||Infinity,best);
        }
        const thisRun=save.inProgress?.[level.id];
        save.inProgress={...(disk.inProgress||{})};
        if(thisRun) save.inProgress[level.id]=thisRun; else delete save.inProgress[level.id];
      }
      localStorage.setItem(key,JSON.stringify(save));
    } catch {}
  }
  const icon = id => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  let level, species, state, history, actions, view, gesture, soundContext, soundOn = false;
  let displayTimer, finishTimer, selectedHint, currentArt, paintFrame = 0, geometryFrame = 0;
  let soundGeneration = 0, lastFocus = null, textureId = 0;
  const targetButtons = [[], []], imageCache = new Map(), renderers = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const startup = trail?.level || book.levels.find(l => l.id === Number(params.get('level')))
    || book.levels.find(l => l.species === Number(params.get('species')))
    || book.levels.find(l => l.id === save.last) || book.levels[0];
  const position = (el, point) => { el.style.left = point[0] * 100 + '%'; el.style.top = point[1] * 100 + '%'; };
  const plantOn = p => p===1 && level.partner ? book.species[level.partner-1] : species;
  const points = (p=0) => window.GardenAnchors?.[plantOn(p).id] || [[.5,.21],[.73,.62],[.28,.65]];
  const requiredDirection = target => Number.isInteger(target?.mark) ? '（需'+['對縫','順行','逆行'][target.mark]+'）' : '';
  const action = id => actions.find(a => a.id === id);
  const orgName = (i,p=state.p) => plantOn(p).organs[i];
  const nodeIndex = (i, j) => (j - i + 3) % 3 === 1 ? 'cw' : 'ccw';
  const fmt = n => String(n).padStart(2, '0');
  const reduceAngle = n => n === 2 ? -1 : n;
  function actAt(page, i) {
    if (page !== state.p) return i === state.i ? 'cross' : null;
    if (i !== state.i) return nodeIndex(state.i, i);
    if (action('home').enabled) return 'home';
    if (action('take').enabled) return 'take';
    return 'turn';
  }
  function message(text, transient = false) {
    clearTimeout(displayTimer);
    $('#message').textContent = text;
    if (transient) displayTimer = setTimeout(() => { if (!gesture && !state.won) defaultMessage(); }, 5200);
  }
  function defaultMessage() {
    if (state.won) return message('標本已登錄。可打開標本櫃，或再次查看通關拓片。');
    if (document.body.dataset.independent==='true')return message(state.carry?'已採種。自行尋找回到原稿巢口的路。':'自行挑選器官，觀察兩頁如何連動。需要時可點「觀察習性」或「提示」。');
    if (action('home').enabled) return message('你已回到巢口。輕點紅蟲，把採好的種籽放進巢。');
    if (action('take').enabled) return message(view.lawId === 22 ? '探絲已碰得到種籽。點紅蟲或「採籽」收取。' : '種籽就在腳下。輕點紅蟲採下，再看下一個目的地。');
    if (history.length === 0 && level.id === 1) return message('先碰原稿的翅果，走過去再長按紅蟲「壓舵」。');
    if (!state.charge) return message('針數用盡。沿已連通的金色葉脈走，或撤回調整上一針。');
    return message(level.brief + '　可碰金色器官移動。');
  }
  function sound(id) {
    if (!soundOn) return;
    try {
      const audio = soundContext || (soundContext = new (window.AudioContext || window.webkitAudioContext)());
      if (audio.state === 'suspended') audio.resume().catch(()=>{});
      const notes = {cw:[285],ccw:[244],cross:[315,472],turn:[360,390],press:[185,228],take:[524,660,785],home:[392,494,588,783],undo:[246,207],bad:[115]}[id] || [300];
      const token = soundGeneration;
      notes.forEach((hz,k) => {
        if (token !== soundGeneration) return;
        const osc=audio.createOscillator(), amp=audio.createGain(), t=audio.currentTime+k*.065;
        osc.type='sine'; osc.frequency.setValueAtTime(hz,t); amp.gain.setValueAtTime(.0001,t); amp.gain.exponentialRampToValueAtTime(.055,t+.012); amp.gain.exponentialRampToValueAtTime(.0001,t+.17);
        osc.connect(amp).connect(audio.destination); osc.start(t); osc.stop(t+.19);
      });
    } catch {}
  }
  function openDialog(el) {
    if (!el.open) { lastFocus = document.activeElement; el.showModal(); }
  }
  function closeDialog(el) {
    if (el.open) el.close();
    if (lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
  }
  function fnv(text) {
    let h=2166136261;
    for (let i=0;i<text.length;i++) h=Math.imul(h ^ text.charCodeAt(i),16777619);
    return h>>>0;
  }
  function storePosition() {
    if (!save.inProgress || typeof save.inProgress!=='object') save.inProgress={};
    if (!history.length || state.won) delete save.inProgress[level.id];
    else save.inProgress[level.id]=history.map(h=>h.id);
    persist();
  }
  function finish() {
    if (!state.won) return;
    const best = save.completed[level.id];
    $('#finishTitle').textContent = species.name + '・歸巢';
    $('#finishText').textContent = '「' + level.name + '」共 ' + history.length + ' 步，採回 ' + state.n + ' 枚種籽。' + (visit?'本次試玩最佳 ':'本機最佳 ') + best + ' 步。';
    const seed=fnv(level.id+'|'+history.length+'|'+history.map(h=>h.id).join(','));
    $('#imprint').href = './imprint/index.html?plant='+species.id+'&level='+level.id+'&seed='+seed;
    if(!trail && history.length<=1200){
      const keys=['take','home','cw','ccw','cross','turn','press'];
      const digits=history.map(h=>keys.indexOf(h.id));
      if(digits.length && digits.every(i=>i>=0))$('#imprint').href+='&trace='+digits.join('');
    }
    $('#next').textContent=level.id===book.levels.at(-1).id?'回到第一株':'繼續下一關';
    if(!visit)window.FolioHabits?.result($('#finishText'),level,history.map(h=>h.id),trail);
    else transfer?.visitHabit($('#finishText'),level,history.map(h=>h.id));
    trail?.complete(history.map(h=>h.id));
    transfer?.finish(level, Boolean(trail));
    openDialog($('#finish'));
  }
  function perform(id) {
    if (state.won) { finish(); return false; }
    const a = action(id);
    if (!a?.enabled) { if (a) {message(a.why,true);sound('bad');} return false; }
    const prev = state;
    const next = engine.apply(level,state,id);
    if (next===state) return false;
    history.push({id,state}); state = next;
    transfer?.action(id, next, history.length);
    selectedHint = null;
    sound(id);
    if (next.won) {
      if (!visit && !trail && location.protocol==='file:') window.FolioGardenPassport?.capture(level.id,history.map(h=>h.id));
      save.completed[level.id] = Math.min(save.completed[level.id] || Infinity, history.length);
    }
    storePosition();
    render(prev,id);
    if (id==='turn'||id==='press') message(a.label+'。'+a.why,true);
    if ((id==='cw'||id==='ccw') && view.lawId >= 13) message(a.why+' 現在位於'+names[state.p]+'・'+orgName(state.i)+'。',true);
    else if (id==='cw'||id==='ccw') message('已走到'+names[state.p]+'的'+orgName(state.i)+'。'+(level.id===1&&state.p===0&&state.i===0&&!state.n?'長按紅蟲壓舵，或使用下方工具。':'可繼續觀察連接的葉脈。'),true);
    if (id==='cross') message('穿過書縫，到達'+names[state.p]+'的'+orgName(state.i)+'。'+(view.lawId>=13?a.why:''),true);
    if (id==='take') {
      const remaining=level.harvest.length-state.n;
      const instruction=remaining?'還有 '+remaining+' 枚，請前往下一個種籽記號。':'帶回原稿的'+orgName(level.home,0)+'，輕點紅蟲歸巢。';
      message('已收好第 '+state.n+' 枚種籽。'+instruction,true);
    }
    if (next.won) { clearTimeout(finishTimer); finishTimer = setTimeout(finish, reduced.matches?0:460); }
    return true;
  }
  function undo() {
    clearTimeout(finishTimer);
    if (!history.length) return;
    const prev=state;const removed=history.pop();state=removed.state;selectedHint=null;
    transfer?.undo(removed.id,state,history.length);
    closeDialog($('#finish')); sound('undo'); storePosition(); render(prev,'undo');
    message('已撤回。現在位於'+names[state.p]+'的'+orgName(state.i)+'。',true);
  }
  function load(l, updateUrl=true, resume=true, restored=null) {
    if (!l) return;
    if (trail && l.id !== trail.level.id) { trail.exitForFixed(l.id); return; }
    clearTimeout(finishTimer); clearTimeout(displayTimer);
    endGesture(); $('#bug').classList.remove('placed'); $('#bug').classList.add('instant');
    document.body.dataset.independent=String(!!transfer?.independent(l));
    level=l; species=book.species[l.species-1]; state=engine.initial(l); history=[]; selectedHint=null;
    const stored=restored||save.inProgress?.[l.id];
    if(trail && (!resume || !Array.isArray(stored) || !stored.length))trail.restart();
    if (resume && Array.isArray(stored)) for(const id of stored.slice(0,2000)){
      const next=engine.apply(l,state,id);
      if(next===state||(!restored && next.won))break;
      history.push({id,state});state=next;
    }
    if(state.won)save.completed[l.id]=Math.min(save.completed[l.id]||Infinity,history.length);
    save.last=l.id;storePosition();
    if (updateUrl && !trail) {
      const url=new URL(location.href);
      if(!visit&&document.body.dataset.independent==='true')url.searchParams.set('independent','1');else url.searchParams.delete('independent');
      url.searchParams.delete('species');url.searchParams.delete('collection');url.searchParams.set('level',l.id);
      try {
        window.history.replaceState(null,'',url);
      } catch (error) {
        // Some browsers forbid rewriting a local file URL. The selected level is already saved.
        if (url.protocol!=='file:' || !(error instanceof DOMException) || error.name!=='SecurityError') throw error;
      }
    }
    [$('#drawer'),$('#guide'),$('#finish')].forEach(d=>{if(d.open)d.close();});
    $('#chapter').textContent='FOLIO '+fmt(l.id)+' / '+fmt(book.levels.length)+'　・　'+(l.tier>3||l.partner?'混植終章':tiers[l.tier-1]||'深研');
    $('#speciesName').textContent=species.name+(l.partner?' × '+book.species[l.partner-1].name:'');
    document.title=species.name+'｜翻頁蟲・活頁溫室';
    $('.page-A .folio-foot i').textContent=fmt(l.id*2-1);
    $('.page-B .folio-foot i').textContent=fmt(l.id*2);
    $('#speciesNote').textContent=species.name+'｜'+species.trait+' '+species.law+(l.partner?'　改稿採用'+book.species[l.partner-1].name+'法則。':'');
    if(!visit)window.FolioHabits?.offer($('#speciesNote'),level,trail);
    else transfer?.visitHabit($('#speciesNote'),level);
    artForSpecies();
    render(null,'start');
    trail?.display();
    transfer?.enter(l,history.map(h=>h.id),state,Boolean(restored));
    if (restored && state.won) finish();
  }
  function render(prev, id) {
    view=engine.view(level,state);actions=engine.actions(level,state);
    const currentLaw=book.species[view.lawId-1];
    const dest=view.next || {p:0,i:level.home};
    $('#stageLabel').textContent=(document.body.dataset.independent==='true'?'自主採集':level.name)+'　·　'+(view.next?'已採 '+state.n+'/'+level.harvest.length:'返巢');
    $('#mission').textContent= state.won?'種籽已送回巢':(view.next?'採集':'回到')+' '+names[dest.p]+'・'+orgName(dest.i,dest.p)+requiredDirection(view.next);
    $('#goalMark').innerHTML=icon(view.next?'seed':'home');
    $('#moveMeter').innerHTML='步數 <b>'+fmt(history.length)+'</b>';
    $('#chargeMeter').innerHTML='修剪針 <b>'+state.charge+'／'+level.cost+'</b>';
    $('#collectionCount').textContent=Object.keys(save.completed).length+'/'+book.levels.length+' 關';
    $('#undo').disabled=!history.length;
    const context= $('#contextAction');
    const wanted=state.won?'done':(!view.next?'home':'take');
    context.dataset.act=wanted;
    context.innerHTML=icon(wanted==='done'?'book':wanted==='home'?'home':'seed')+'<span>'+(wanted==='done'?'拓片':wanted==='home'?'歸巢':'採籽')+'</span><kbd>E</kbd>';
    $('.tools [data-act="turn"] span').textContent=currentLaw.turn;
    $('.tools [data-act="press"] span').textContent=currentLaw.press;
    $$('.tools [data-act]').forEach(btn=>{
      const a=action(btn.dataset.act);
      btn.disabled=!state.won?!a?.enabled:btn!==context;
      btn.title=a?a.label+'　'+a.why:'查看這次歸巢與拓片';
      btn.classList.toggle('ready',btn===context&&(!!a?.enabled||state.won));
    });
    pages.forEach((page,p)=>{
      page.classList.toggle('occupied',p===state.p);
      const law=level.partner&&p===1?book.species[level.partner-1]:species;
      page.querySelector('.page-status').textContent=(p===state.p?'✦ 蟲跡　':'')+(level.partner?law.name+'・':'')+(law.id===4?'擺向 '+(state.phase?'逆':'順'):law.id===8?'夜色 '+(state.phase?'暗':'明'):law.id===12?'潮相 '+(state.phase?'漲':'退'):'');
      for(let i=0;i<3;i++) updateOrgan(p,i,dest);
      drawVeins(p);
    });
    animateForm(prev,id);
    defaultMessage();
    window.dispatchEvent(new CustomEvent('folio:habitat-state',{detail:{id,prev}}));
    requestGeometry(id,prev);
  }
  function updateOrgan(p,i,dest) {
    let btn=targetButtons[p][i];
    if(!btn){
      btn=document.createElement('button');btn.type='button';btn.className='organ';
      btn.dataset.p=p;btn.dataset.i=i;
      btn.innerHTML='<span class="disc"><svg class="arrowhead" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.8 2.5 17 11l-4-1v10h-2.4V10l-4 1z"/></svg></span><span class="badge"></span><span class="tag"><b class="foot">↗</b><span></span><i></i></span>';
      pages[p].querySelector('.targets').append(btn);targetButtons[p][i]=btn;
      btn.addEventListener('pointerdown',pointerDown);
      btn.addEventListener('click',e=>{
        if(e.detail===0) { e.preventDefault(); activateNode(p,i); }
      });
      btn.addEventListener('contextmenu',e=>e.preventDefault());
    }
    const pt=points(p)[i];position(btn,pt);
    const id=actAt(p,i), available=id&&action(id)?.enabled, current=state.p===p&&state.i===i;
    const val=(p?view.right:view.left)[i], isSeed=!!view.next&&dest.p===p&&dest.i===i, isHome=p===0&&i===level.home;
    const hasSeam=Boolean(level.seams & (1<<i));
    btn.classList.toggle('has-seam',hasSeam);btn.classList.toggle('current',current);btn.classList.toggle('reachable',!current&&!!available);btn.classList.toggle('marked',selectedHint===p+':'+i);
    delete btn.dataset.act;
    if (!current && available) btn.dataset.act=id;
    btn.querySelector('.tag span').textContent=orgName(i,p);btn.querySelector('.tag i').textContent='·'+directions[val]+(isSeed?requiredDirection(view.next):'');
    const badge=btn.querySelector('.badge');badge.className='badge'+(isSeed||isHome?' show':'')+(!isSeed&&isHome?' home':'');
    badge.innerHTML=(isSeed||isHome)?icon(isSeed?'seed':'home'):'';
    const suffix=(isSeed?'，種籽':'')+(isHome?'，巢口':'')+(current?'，紅蟲在此，輕點'+(action('home').enabled?'歸巢':action('take').enabled?'採籽':plantOn(p).turn):available?'，可前往':'');
    btn.setAttribute('aria-label',names[p]+'的'+orgName(i,p)+'，方向'+directions[val]+(hasSeam?'，有切口':'，無切口')+suffix);
    btn.title=names[p]+'・'+orgName(i,p)+'（'+directions[val]+'，'+(hasSeam?'有切口':'無切口')+'）'+(isSeed?'　目標種籽':'')+(current?'　輕點操作，長按施壓':available?'　點擊前往':'');
  }
  function nodePos(p,i){
    const rect=targetButtons[p][i].getBoundingClientRect(),base=$('#book').getBoundingClientRect();
    return [rect.left+rect.width/2-base.left,rect.top+rect.height/2-base.top];
  }
  function curve(a,b,amount) {
    const vx=b[0]-a[0],vy=b[1]-a[1],l=Math.hypot(vx,vy)||1;
    return 'M'+a[0]+' '+a[1]+' Q'+((a[0]+b[0])/2-vy/l*amount)+' '+((a[1]+b[1])/2+vx/l*amount)+' '+b[0]+' '+b[1];
  }
  function drawVeins(p){
    const pts=points(p).map(pt=>pt.map(n=>n*100)),dir=p?view.right:view.left,svg=pages[p].querySelector('.vascular');
    let html='';
    for(let i=0;i<3;i++){
      const j=(i+1)%3, connected=dir[i]===1||dir[j]===2;
      if(!connected)continue;
      const active=p===state.p && (i===state.i||j===state.i);
      html+='<path class="vein'+(active?' live':'')+'" d="'+curve(pts[i],pts[j],4)+'"/>';
    }
    svg.innerHTML=html;
  }
  function requestGeometry(id='resize',prev=null){
    cancelAnimationFrame(geometryFrame);
    geometryFrame=requestAnimationFrame(()=>{
      const base=$('#book').getBoundingClientRect();
      const route=$('#routes');route.setAttribute('viewBox','0 0 '+base.width+' '+base.height);
      const aa=nodePos(state.p,state.i),bb=nodePos(1-state.p,state.i);
      route.innerHTML=action('cross')?.enabled?'<path class="ink-route" d="'+curve(aa,bb,Math.min(base.width,base.height)*-.075)+'"/>':'';
      for(let p=0;p<2;p++)for(let i=0;i<3;i++){
        const val=(p?view.right:view.left)[i],a=nodePos(p,i),b=val?nodePos(p,(i+(val===1?1:2))%3):nodePos(1-p,i);
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90;
        targetButtons[p][i].style.setProperty('--rot',angle+'deg');
      }
      const bug=$('#bug');bug.style.left=aa[0]+'px';bug.style.top=aa[1]+'px';
      if(!bug.classList.contains('placed')) { void bug.offsetWidth; bug.classList.add('placed'); requestAnimationFrame(()=>bug.classList.remove('instant')); }
      bug.classList.toggle('carry',state.carry);bug.classList.toggle('reverse',!!state.p);
      if(prev&&(state.p!==prev.p||state.i!==prev.i)){
        bug.classList.remove('walking');void bug.offsetWidth;bug.classList.add('walking');
      }
      if(['turn','press','take','home','cross'].includes(id)){
        const fx=$('#actionEffect');fx.style.left=aa[0]+'px';fx.style.top=aa[1]+'px';
        fx.classList.remove('puff');void fx.offsetWidth;fx.classList.add('puff');
      }
      window.dispatchEvent(new Event('folio:habitat-layout'));
    });
  }
  function activateNode(p,i){
    if(state.won){finish();return;}
    const id=actAt(p,i);
    if (id) perform(id);
    else {message('先在目前這一頁走到'+orgName(i,state.p)+'，對準書縫後才能翻到另一頁。',true);sound('bad');}
  }
  function endGesture(){
    if(gesture){clearTimeout(gesture.timer);gesture.el.classList.remove('hold-ready');gesture=null;}
    document.body.classList.remove('manipulating');
  }
  function pointerDown(e){
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();endGesture();
    const el=e.currentTarget,p=Number(el.dataset.p),i=Number(el.dataset.i);
    gesture={el,p,i,id:e.pointerId,x:e.clientX,y:e.clientY,held:false,moved:false};
    try{el.setPointerCapture(e.pointerId);}catch{}
    if(p===state.p&&i===state.i&&!state.won){
      document.body.classList.add('manipulating');
      gesture.timer=setTimeout(()=>{if(gesture&&!gesture.moved){gesture.held=true;el.classList.add('hold-ready');}},550);
    }
  }
  window.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>9){gesture.moved=true;clearTimeout(gesture.timer);}
  });
  window.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const g=gesture;endGesture();
    if(g.held&&!g.moved){perform('press');return;}
    if(!g.moved){activateNode(g.p,g.i);return;}
    let endpoint=document.elementFromPoint(e.clientX,e.clientY)?.closest('.organ');
    if(!endpoint){
      const distances=targetButtons.flat().map(el=>{const r=el.getBoundingClientRect();return [Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2),el];}).sort((a,b)=>a[0]-b[0]);
      if(distances[0][0]<36)endpoint=distances[0][1];
    }
    if(g.p===state.p&&g.i===state.i&&endpoint&&endpoint!==g.el) activateNode(+endpoint.dataset.p,+endpoint.dataset.i);
    else if(g.p===state.p&&g.i===state.i){
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      perform(dy>20 && Math.abs(dy)>Math.abs(dx)*1.2?'press':'turn');
    }
  });
  window.addEventListener('pointercancel',endGesture);
  function showHint(){
    clearTimeout(displayTimer);
    if(state.won){finish();return;}
    transfer?.help('hint');
    trail?.onHint();
    const r=engine.solve(level,state);
    if(!r?.length){
      message('這個局面已無法回巢。撤回一針，再保留回程的書縫。');return;
    }
    const suggestion=action(r[0]),p=r[0]==='cross'?1-state.p:state.p,i=suggestion.to??state.i;
    selectedHint=p+':'+i;
    for(let page=0;page<2;page++)for(let j=0;j<3;j++)targetButtons[page][j].classList.toggle('marked',page===p&&j===i);
    message('觀察提示　'+names[p]+'・'+orgName(i,p)+'：'+(r[0]==='cw'||r[0]==='ccw'?'走到'+orgName(i,p):suggestion.label)+'。'+suggestion.why);
  }
  function buildShelf(){
    const cleared=Object.keys(save.completed).map(Number);
    const finishedPlants=book.species.filter(sp=>book.levels.filter(l=>l.species===sp.id&&!l.partner&&l.tier<=3).every(l=>cleared.includes(l.id))).length;
    $('#drawerStats').innerHTML='<span>完整標本 <b>'+finishedPlants+' / '+book.species.length+'</b></span><span>已歸巢 <b>'+cleared.length+' / '+book.levels.length+'</b></span>';
    const cardButton=(l,title)=>{
      const done=cleared.includes(l.id), number='第'+l.id+'題';
      const label=book.species[l.species-1].name+'，'+title+'，'+number;
      const best=done?'，最佳 '+save.completed[l.id]+' 步':'';
      return '<button class="level-pick'+(done?' done':'')+'" data-level="'+l.id+'" aria-label="'+label+best+'" title="'+l.name+'，'+number+best+'"><span>'+(done?'✓ ':'')+title+'</span><small>'+number+'</small></button>';
    };
    $('#specimens').innerHTML=book.species.map(sp=>{
      const ls=book.levels.filter(l=>l.species===sp.id&&!l.partner&&l.tier<=3);
      return '<article class="spec-card'+(sp.id===species.id?' current':'')+'"><div class="spec-img"><img loading="lazy" alt="" src="'+sp.art+'"></div><div class="spec-name"><small>'+fmt(sp.id)+'</small><b>'+sp.name+'</b></div><div class="spec-levels">'+ls.map(l=>cardButton(l,tiers[l.tier-1]||l.name)).join('')+'</div></article>';
    }).join('');
    $('#finales').innerHTML=book.levels.filter(l=>l.partner).map(l=>'<div class="spec-card final-slot"><small>'+book.species[l.species-1].name+' × '+book.species[l.partner-1].name+'</small>'+cardButton(l,l.name)+'</div>').join('');
  }
  function openShelf(){buildShelf();openDialog($('#drawer'));}
  $('#collection').onclick=openShelf;
  $('#winShelf').onclick=()=>{closeDialog($('#finish'));openShelf();};
  $('#guide .close').onclick=()=>closeDialog($('#guide'));
  $('#help').onclick=()=>openDialog($('#guide'));
  $$('.close').forEach(el=>el.onclick=()=>closeDialog(el.closest('dialog')));
  $$('dialog').forEach(el=>el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(el);}}));
  $('#drawer').onclick=e=>{const btn=e.target.closest('[data-level]');if(btn){load(book.levels.find(l=>l.id===+btn.dataset.level));$('#collection').focus({preventScroll:true});}};
  $('#next').onclick=()=>load(book.levels[(book.levels.indexOf(level)+1)%book.levels.length]);
  $('.tools').addEventListener('click',e=>{const btn=e.target.closest('[data-act]');if(btn)state.won?finish():perform(btn.dataset.act);});
  $$('.editing button').forEach(btn=>{btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&action(btn.dataset.act)) message(action(btn.dataset.act).why);});btn.addEventListener('pointerleave',()=>{if(!selectedHint)defaultMessage();});});
  $('#undo').onclick=undo;$('#restart').onclick=()=>load(level,true,false);$('#hint').onclick=showHint;
  $('#sound').onclick=()=>{soundOn=!soundOn;soundGeneration++;$('#sound').classList.toggle('quiet',!soundOn);$('#sound').title=soundOn?'關閉音效':'開啟音效';$('#sound').setAttribute('aria-label',$('#sound').title);$('#sound').setAttribute('aria-pressed',String(soundOn));if(soundOn)sound('cw');};
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    const id=({ArrowRight:'cw',ArrowLeft:'ccw',ArrowUp:'cross',r:'turn',p:'press',e:state.won?'done':!view.next?'home':'take',z:'undo','?':'help'})[e.key.length===1?e.key.toLowerCase():e.key];
    if(!id)return;e.preventDefault();
    if(id==='help'){$('#help').click();}else if(id==='undo')undo();else if(id==='done')finish();else perform(id);
  });
  function cachedImage(url) {
    if(!imageCache.has(url)) imageCache.set(url,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{imageCache.delete(url);reject(new Error(url));};im.src=url;}));
    return imageCache.get(url);
  }
  function artForSpecies(){
    const stamp=++textureId; currentArt=null;
    renderers.forEach(r=>{r.angles=[0,0,0];r.ctx.clearRect(0,0,r.size,r.size);});
    Promise.all([cachedImage(species.art),cachedImage(plantOn(1).art.replace('art/','proofs/'))]).then(images=>{
      if(stamp!==textureId)return;currentArt=images;animateForm(null,'start');
    }).catch(()=>{if(stamp===textureId)message('標本插畫載入失敗。重新整理可再試，器官仍可操作。');});
  }
  // A deformed triangle mesh bends the same illustrated organ on both pages.
  // Shared vertices keep the paper cutout continuous as its direction changes.
  function createRenderer(canvas){
    const size=canvas.width=canvas.height=640, steps=12;
    const ctx=canvas.getContext('2d'),pts=[],triangles=[];
    for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++)pts.push([x/steps,y/steps]);
    for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
      const a=y*(steps+1)+x,b=a+1,c=a+steps+1,d=c+1;
      triangles.push([a,b,c],[d,c,b]);
    }
    return {ctx,size,steps,pts,triangles,angles:[0,0,0],weights:[],weightSpecies:0};
  }
  function paint(r,angles,idx){
    if(!currentArt)return;
    const {ctx,size,pts,steps}=r,S=size/steps, anchors=points(idx), img=currentArt[idx];
    if(r.weightSpecies!==plantOn(idx).id){
      r.weights=pts.map(pt=>anchors.map(o=>{
        const dx=pt[0]-o[0],dy=pt[1]-o[1],d=Math.hypot(dx,dy)/.27;
        return {dx,dy,w:d>=1?0:(1-d*d)*(1-d*d)};
      }));
      r.weightSpecies=plantOn(idx).id;
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
    if(angles.every(a=>Math.abs(a)<.002)){ctx.drawImage(img,0,0,size,size);return;}
    const dest=pts.map((pt,k)=>{
      let x=pt[0],y=pt[1];
      r.weights[k].forEach(({dx,dy,w},i)=>{
        if(!w)return;
        const th=angles[i]*w,cs=Math.cos(th),sn=Math.sin(th);
        x+=(cs-1)*dx-sn*dy;y+=sn*dx+(cs-1)*dy;
      });
      return [x*size,y*size];
    });
    // All source triangles lie on a regular grid. Drawing the pristine image
    // first fills subpixel antialiasing seams on transparent canvas interiors.
    ctx.drawImage(img,0,0,size,size);
    for(const tri of r.triangles){
      const [a,b,c]=tri,src=pts[a],spx=src[0]*size,spy=src[1]*size;
      const [v0,v1,v2]=[dest[a],dest[b],dest[c]];
      if([a,b,c].every(j=>Math.abs(dest[j][0]-pts[j][0]*size)+Math.abs(dest[j][1]-pts[j][1]*size)<.3))continue;
      const sign=b>a?1:-1;
      const A=(v1[0]-v0[0])/(sign*S),B=(v1[1]-v0[1])/(sign*S),C=(v2[0]-v0[0])/(sign*S),D=(v2[1]-v0[1])/(sign*S);
      ctx.save();ctx.beginPath();ctx.moveTo(...v0);ctx.lineTo(...v1);ctx.lineTo(...v2);ctx.closePath();ctx.clip();ctx.clearRect(0,0,size,size);
      ctx.setTransform(A,B,C,D,v0[0]-A*spx-C*spy,v0[1]-B*spx-D*spy);ctx.drawImage(img,0,0,size,size);ctx.restore();
    }
  }
  function animateForm(prev,id){
    if(!currentArt||!view)return;
    cancelAnimationFrame(paintFrame);
    const from=renderers.map(r=>[...r.angles]),to=[view.left,view.right].map((v,p)=>v.map((n,i)=>reduceAngle(n)*(.45+(.06*(i%2)))*(p?-.9:1)));
    const animated=!!prev&&!reduced.matches&&id!=='start';
    const duration=animated?410:0,begin=performance.now();
    function loop(now){
      const u=duration?Math.min(1,(now-begin)/duration):1,ease=1-Math.pow(1-u,3);
      for(let p=0;p<2;p++){
        const r=renderers[p];
        r.angles=to[p].map((a,i)=>from[p][i]+(a-from[p][i])*ease);
        paint(r,r.angles,p);
      }
      if(u<1)paintFrame=requestAnimationFrame(loop);
    }
    if(!animated||from.every((row,p)=>row.every((n,i)=>Math.abs(n-to[p][i])<.001))){renderers.forEach((r,p)=>{r.angles=to[p];paint(r,r.angles,p);});}
    else paintFrame=requestAnimationFrame(loop);
  }
  $$('.specimen').forEach(canvas=>renderers.push(createRenderer(canvas)));
  window.addEventListener('resize',()=>requestGeometry());
  const ro=new ResizeObserver(()=>{if(level)requestGeometry();});ro.observe($('#book'));
  window.FolioGarden=Object.freeze({getState:()=>structuredClone(state),getLevel:()=>structuredClone(level),getHistory:()=>history.map(h=>h.id),perform,undo,load:id=>load(book.levels.find(l=>l.id===Number(id))),openCollection:openShelf});
  transfer?.init({visit, trail:Boolean(trail), load:(id,path=null)=>{const l=book.levels.find(v=>v.id===id);if(l)load(l,true,Array.isArray(path),path);}});
  load(visit?book.levels.find(l=>l.id===19):startup,false,!visit&&params.get('fresh')!=='1');
  if(visit)transfer?.welcome();
  if(params.get('collection')==='1')openShelf();
})();
