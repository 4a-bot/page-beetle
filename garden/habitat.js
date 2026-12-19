(() => {
  'use strict';
  const game = window.FolioGarden;
  const engine = window.GardenEngine;
  const book = window.GardenBook;
  if (!game || !engine || !book) return;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const board = $('#book');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.body;
  const pageNames = ['手彩原稿', '藍曬改稿'];
  const angles = ['縫','順','逆'];
  const stepText = {
    '':                  ['先走到翅果', 0, 0],
    'ccw':               ['長按紅蟲壓舵', 0, 0],
    'ccw,press':         ['書縫已開 · 穿縫', 0, 0],
    'ccw,press,cross':   ['輕點紅蟲採籽', 1, 0],
    'ccw,press,cross,take': ['攜籽穿回原稿', 1, 0],
    'ccw,press,cross,take,cross': ['帶種籽走回掌葉', 0, 1],
    'ccw,press,cross,take,cross,cw': ['在巢口放下種籽', 0, 1]
  };
  let level, state, view, actions, route;
  let cue = null;
  let preview = '';
  let armed = false;
  let lastNodes = {};
  let feedback = null;
  let overlayFocus = null;
  const node = (p,i) => $('.organ[data-p="'+p+'"][data-i="'+i+'"]');
  const selected = id => actions.find(a => a.id===id);
  const getNames = p => book.species[(p===1 && level.partner ? level.partner : level.species)-1].organs;

  function openDialog(dialog, caller) {
    overlayFocus = caller;
    if (!dialog.open) dialog.showModal();
  }
  function closeDialog(dialog) {
    dialog.close();
    if (overlayFocus?.isConnected) overlayFocus.focus({preventScroll:true});
  }
  $('#journeys').addEventListener('click', e => openDialog($('#routesMenu'), e.currentTarget));
  $('#closeRoutes').addEventListener('click', () => closeDialog($('#routesMenu')));
  $('#service').addEventListener('click', e => {
    $('#kitSound span').textContent = $('#sound').getAttribute('aria-label');
    openDialog($('#toolMenu'), e.currentTarget);
  });
  $('#closeTools').addEventListener('click', () => closeDialog($('#toolMenu')));
  $('#kitSound').addEventListener('click', () => {
    $('#sound').click();
    $('#kitSound span').textContent = $('#sound').getAttribute('aria-label');
  });
  $('#kitHelp').addEventListener('click', () => { closeDialog($('#toolMenu')); $('#help').click(); });
  $('#kitRestart').addEventListener('click', () => { closeDialog($('#toolMenu')); $('#restart').click(); });

  function setCamera(camera,remember=false) {
    root.dataset.camera = camera;
    $('#camera span').textContent = camera==='habitat'?'雙頁俯讀':'回到棲地';
    $('#camera').setAttribute('aria-label', camera==='habitat'?'切換至雙頁俯讀':'切換至棲地視角');
    $('#camera').setAttribute('aria-pressed',String(camera==='overview'));
    if(remember) try{localStorage.setItem('folio.garden.camera',camera);}catch{}
    window.dispatchEvent(new Event('resize'));
  }
  function switchCamera() {
    setCamera(root.dataset.camera==='habitat'?'overview':'habitat',true);
  }
  $('#camera').addEventListener('click',switchCamera);
  let firstCamera = 'habitat';
  try{if(localStorage.getItem('folio.garden.camera')==='overview') firstCamera='overview';}catch{}
  setCamera(firstCamera);
  $('#crossSeam').addEventListener('click',()=>game.perform('cross'));

  function clearGhost() {
    $$('.organ.preview-node').forEach(el=>{el.classList.remove('preview-node');delete el.dataset.preview;});
    $$('.ghost-vein').forEach(el=>el.remove());
  }
  function stopPreview() {
    armed=false;preview='';
    clearGhost();
    $('#previewStrip').hidden=true;
    $('#rehearse').setAttribute('aria-pressed','false');
    $('#applyPreview').disabled=true;
  }
  function beginPreview(){
    if(armed){stopPreview();return;}
    if(state.won)return;
    armed=true;preview='';$('#previewStrip').hidden=false;
    $('#previewText').textContent='選擇一件植物工具，先看葉脈如何改變。';
    $('#rehearse').setAttribute('aria-pressed','true');
    $('#applyPreview').disabled=true;
  }
  function previewAction(id) {
    clearGhost();
    preview=id;
    const a=selected(id);
    $('#applyPreview').disabled=!a?.enabled;
    if(!a)return;
    $('#previewText').textContent=a.label+' · '+a.why;
    if(!a.enabled)return;
    const after=engine.apply(level,state,id), newView=engine.view(level,after);
    for(const [p,branch] of [[0,'left'],[1,'right']]){
      for(let i=0;i<3;i++){
        if(view[branch][i]!==newView[branch][i]){
          const button=node(p,i);
          button.classList.add('preview-node');button.dataset.preview=angles[newView[branch][i]];
        }
      }
      const map=$$('.page')[p].querySelector('.vascular');
      const anchors=window.GardenAnchors?.[p===1&&level.partner?level.partner:level.species];
      if(!anchors) continue;
      for(let i=0;i<3;i++){
        const j=(i+1)%3;
        const now=view[branch][i]===1||view[branch][j]===2;
        const future=newView[branch][i]===1||newView[branch][j]===2;
        if(future&&!now){
          const path=document.createElementNS('http://www.w3.org/2000/svg','path');
          const a=anchors[i].map(v=>v*100),b=anchors[j].map(v=>v*100);
          path.setAttribute('class','ghost-vein');path.setAttribute('d','M'+a.join(' ')+'L'+b.join(' '));map.append(path);
        }
      }
    }
    if(after.p!==state.p||after.i!==state.i){const dest=node(after.p,after.i);dest.classList.add('preview-node');dest.dataset.preview='抵';}
  }
  $('#rehearse').addEventListener('click', beginPreview);
  $('#exitPreview').addEventListener('click',stopPreview);
  $('#applyPreview').addEventListener('click',()=>{
    const chosen=preview;stopPreview();if(chosen)game.perform(chosen);
  });
  $('.tools').addEventListener('click',e=>{
    const id=e.target.closest('[data-act]')?.dataset.act;
    if(armed&&(id==='turn'||id==='press')){
      e.preventDefault();e.stopImmediatePropagation();previewAction(id);
    }
  },true);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||$('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if(e.key.toLowerCase()==='v'){e.preventDefault();switchCamera();}
    if(armed && ['r','p','Escape'].includes(e.key.length===1?e.key.toLowerCase():e.key)){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.key==='Escape')stopPreview();else previewAction(e.key.toLowerCase()==='r'?'turn':'press');
    }
  },true);
  function toggleRule(open){
    $('#ruleNote').hidden=!open;
    $('#fieldNote').setAttribute('aria-expanded',String(open));
  }
  $('#fieldNote').addEventListener('click',()=>toggleRule($('#ruleNote').hidden));
  $('#closeRule').addEventListener('click',()=>{toggleRule(false);$('#fieldNote').focus({preventScroll:true});});
  document.addEventListener('pointerdown',e=>{if(!$('#ruleNote').hidden&&!e.target.closest('#fieldNote,#ruleNote'))toggleRule(false);});
  function seeds() {
    const tray=$('#seedThread');
    tray.replaceChildren();
    for(let i=0;i<level.harvest.length;i++){
      const bead=document.createElement('i');
      bead.className='seed-cell'+(i<state.n?' collected':'');
      tray.append(bead);
    }
    const line=document.createElement('i');line.className='seed-line';tray.append(line);
    const home=document.createElementNS('http://www.w3.org/2000/svg','svg');
    home.setAttribute('class','seed-nest'+(state.n===level.harvest.length?' bound':''));
    const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#i-home');home.append(use);
    tray.append(home);
  }
  function getCue(){
    if(state.won)return null;
    if(level.id===1 && Object.hasOwn(stepText,route.join(',')))return stepText[route.join(',')];
    if(selected('home')?.enabled)return ['點紅蟲歸巢',state.p,state.i];
    if(selected('take')?.enabled)return [level.species===22?'可探絲採籽':'點紅蟲採籽',state.p,state.i];
    return null;
  }
  function rectCenter(el){
    const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
  }
  function fly(prev) {
    if(!prev||motion.matches||root.dataset.camera!=='habitat')return;
    const a=lastNodes[prev.p+':'+prev.i],b=lastNodes[(1-prev.p)+':'+prev.i];
    if(!a||!b||!HTMLElement.prototype.animate)return;
    feedback?.remove();
    const echo=document.createElement('div');echo.className='habitat-lucky';echo.setAttribute('aria-hidden','true');
    echo.innerHTML='<svg viewBox="0 0 60 72"><use href="#i-beetle"/></svg>';
    document.body.append(echo);feedback=echo;
    const transform = (x,y,scale) => 'translate('+(x-24)+'px,'+(y-27)+'px) rotate(33deg) scale('+scale+')';
    const anim=echo.animate([{transform:transform(a.x,a.y,1),opacity:1},{transform:transform((a.x+b.x)/2,(a.y+b.y)/2-31,.85),opacity:1,offset:.54},{transform:transform(b.x,b.y,.45),opacity:0}],{duration:450,easing:'ease-in-out'});
    anim.onfinish=()=>echo.remove();anim.oncancel=()=>echo.remove();
  }
  function locate(){
    if(!level)return;
    const base=board.getBoundingClientRect(), el=$('#floatCue');
    if(cue){
      const pt=rectCenter(node(cue[1],cue[2]));
      const x=pt.x-base.left, y=pt.y-base.top;
      const half=el.offsetWidth/2+6;
      el.style.left=Math.max(half,Math.min(base.width-half,x))+'px';
      el.style.top=Math.max(el.offsetHeight+2,y-(cue[1]===state.p&&cue[2]===state.i?35:20))+'px';
    }
    for(const btn of $$('.organ'))lastNodes[btn.dataset.p+':'+btn.dataset.i]=rectCenter(btn);
  }
  function burst(){
    if(motion.matches)return;
    const pt=rectCenter(node(state.p,state.i)),base=board.getBoundingClientRect(),el=$('#seedBurst');
    el.style.left=(pt.x-base.left)+'px';el.style.top=(pt.y-base.top)+'px';el.replaceChildren();
    for(let i=0;i<8;i++){const petal=document.createElement('b');petal.style.setProperty('--a',(i*45)+'deg');el.append(petal);}
  }
  function refresh(e){
    level=game.getLevel();state=game.getState();route=game.getHistory();
    view=engine.view(level,state);actions=engine.actions(level,state);
    const id=e?.detail?.id;
    if(id==='cross')fly(e.detail.prev);
    if(armed)stopPreview();
    const previous=e?.detail?.prev;
    const currentPlant=book.species[view.lawId-1];
    $('#ruleHead').textContent=currentPlant.name+'的習性';
    $('#ruleBody').textContent=currentPlant.law;
    if(id==='start')toggleRule(false);
    root.dataset.layer=state.p;root.dataset.phase=state.phase;root.classList.toggle('cross-ready',!!selected('cross')?.enabled);
    $('#crossSeam').disabled=!selected('cross')?.enabled;
    $('#crossSeam').classList.toggle('open',!!selected('cross')?.enabled);
    $('#crossSeam').title=selected('cross')?.why||'穿越書縫';
    $('#lensName').textContent=pageNames[1-state.p];
    $('#where').textContent=pageNames[state.p]+' · '+getNames(state.p)[state.i];
    $('#traitSignal').textContent=view.traitStatus||(/擺向|夜色|潮相/.test($$('.page-status')[state.p].textContent)?$$('.page-status')[state.p].textContent.split('　').at(-1):'');
    $('#rehearse').disabled=state.won||(!selected('turn')?.enabled&&!selected('press')?.enabled);
    seeds();
    const goal=view.next||{p:0,i:level.home};
    $$('.organ').forEach(btn=>{btn.classList.remove('first-target');btn.classList.toggle('goal-node',+btn.dataset.p===goal.p&&+btn.dataset.i===goal.i);});
    if(previous){
      const oldView=engine.view(level,previous);
      for(const [p,branch] of [[0,'left'],[1,'right']]){
        for(let i=0;i<3;i++){
          if(oldView[branch][i]===view[branch][i])continue;
          const mark=node(p,i);mark.classList.remove('organ-reacted');
          void mark.offsetWidth;mark.classList.add('organ-reacted');
        }
      }
    }
    cue=getCue();
    $('#floatCue').textContent=cue?.[0]||'';
    if(cue)node(cue[1],cue[2]).classList.add('first-target');
    locate();
    if(id==='take'||id==='home')burst();
  }
  window.addEventListener('folio:habitat-state',refresh);
  window.addEventListener('folio:habitat-layout',locate);
  window.addEventListener('resize',()=>requestAnimationFrame(locate));
  refresh();
})();
