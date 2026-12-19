(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const E = window.FolioReturn;
  const species = window.FolioCatalogue?.species || [];
  const speciesNotes = [
    '空手能走過薄葉。去程對齊鈴花時，也替負重的回程保留一條莖。',
    '潮扣藏在葉片之間。站上去打開水閘，再決定要不要挪走活墨。',
    '踩上星盤會交換日紋與月紋。採到墨珠後，得讓返家的那道縫亮起。'
  ];
  function make(tag,cls,text) {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text;
    return node;
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key,value) {
    try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* Session remains playable. */ }
  }
  let sound = read('folio-overworld-sound-v1',false) === true;
  let voice=null;
  function note(pitch, delay=0, duration=.22) {
    if(!sound) return;
    try {
      if(!voice) voice=new (window.AudioContext||window.webkitAudioContext)();
      if(voice.state==='suspended') voice.resume().catch(()=>{});
      const t=voice.currentTime+delay, osc=voice.createOscillator(), gain=voice.createGain();
      osc.type='sine'; osc.frequency.value=pitch;
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.06,t+.016);
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      osc.connect(gain);gain.connect(voice.destination);osc.start(t);osc.stop(t+duration+.02);
    } catch { /* Audio is optional. */ }
  }
  function soundLabel() {
    $('sound').setAttribute('aria-pressed',String(sound));
    $('sound').setAttribute('aria-label',sound?'關閉音效':'開啟音效');
    $('sound').querySelector('span').textContent=sound?' 音效開':' 音效關';
  }
  $('sound').addEventListener('click',()=>{
    sound=!sound;write('folio-overworld-sound-v1',sound);soundLabel();note(554);note(830,.1);
  });
  soundLabel();

  const screens = ['map', 'museum', 'volumes', 'prologue'];
  const gardenSpecies = window.GardenBook?.species || [];
  const pins = all('.landmark');
  let activeScreen, selectedSpecies = 0, campaign = {};
  function record(n) { return campaign[n]?.best || campaign[n]?.legacy; }
  function lastPlace() {
    try { return sessionStorage.getItem('folio-world-place-v1') || 'garden'; }
    catch { return 'garden'; }
  }
  function pinBeetle(place) {
    const p = pins.find(link => link.dataset.place === place) || pins[0];
    const style = getComputedStyle(p);
    $('traveler').style.setProperty('--x', style.getPropertyValue('--x'));
    $('traveler').style.setProperty('--y', style.getPropertyValue('--y'));
  }
  for (const pin of pins) {
    pin.addEventListener('pointerenter', () => pinBeetle(pin.dataset.place));
    pin.addEventListener('focus', () => pinBeetle(pin.dataset.place));
    pin.addEventListener('click', () => {
      try { sessionStorage.setItem('folio-world-place-v1', pin.dataset.place); } catch {}
      note(493);
    });
  }
  function refreshRecords() {
    campaign = read('folio-campaign-records-v1', {}).levels || {};
    const cabinetSave = read('folio.garden.v3', {});
    const cabinetRecords = {...(cabinetSave.verified || {}), ...(cabinetSave.completed || {})};
    const levels = Array.from({length: 9}, (_, i) => i + 1);
    const next = levels.find(n => !record(n)) || 1;
    const museum = pins.find(pin => pin.dataset.place === 'museum');
    museum.href = 'play/index.html?level=' + next;
    $('count').textContent = '已修復 ' + levels.filter(n => record(n)).length + ' / 9 卷';

    if (activeScreen !== 'museum') return;
    const legacyTraits = ['薄葉負重','潮扣水閘','星盤日月'];
    const specimens = species.map((s, i) => {
      const missions = levels.slice(i * 3, i * 3 + 3);
      const nextId = missions.find(n => !record(n)) || missions[0];
      return {id:'archive-'+i,name:s.name,caption:s.id,trait:s.caption,
        organs:s.invariants.map(x=>String(x)),note:speciesNotes[i],actions:legacyTraits[i],
        art:'assets/plate-'+(i+1)+'.webp',collected:missions.some(n=>record(n)),
        choices:missions.map(n=>({label:'第'+n+'卷',title:E.levels[n-1].title,href:'play/index.html?level='+n,cleared:!!record(n)})),
        status:missions.filter(n=>record(n)).length+' / '+missions.length+' 卷已修復',
        href:'play/index.html?level='+nextId};
    });
    for (const plant of gardenSpecies) {
      const missions=window.GardenBook.levels.filter(l=>l.species===plant.id&&!l.partner);
      if (!missions.length) continue;
      const cleared=missions.filter(l=>Number(cabinetRecords[l.id])>0);
      const next=missions.find(l=>!Number(cabinetRecords[l.id]))||missions[0];
      specimens.push({id:'plant-'+plant.id,name:plant.name,caption:'GH · '+String(plant.id).padStart(2,'0'),trait:plant.trait,
        organs:plant.organs,note:plant.law,actions:plant.turn+'・'+plant.press,art:'garden/'+plant.art,
        proof:'garden/'+plant.art.replace('art/','proofs/'),collected:cleared.length>0,
        choices:missions.map(l=>({label:(['初探','變奏','深研'][l.tier-1]||l.name)+' · 第'+l.id+'題',title:l.name,href:'garden/index.html?level='+l.id,cleared:Number(cabinetRecords[l.id])>0})),
        status:cleared.length+' / '+missions.length+' 題已歸巢',href:'garden/index.html?level='+next.id});
    }
    window.FolioHerbarium.refresh(specimens);

  }
  function showScreen() {
    const hash = location.hash.slice(1);
    if (!hash || hash === 'title') {
      location.replace('garden/index.html' + location.search);
      return;
    }
    const name = screens.includes(hash) ? hash : 'map';
    const first = activeScreen === undefined;
    activeScreen = name;
    for (const id of screens) $(id + '-screen').hidden = id !== name;
    refreshRecords();
    if (name === 'volumes') fillBook(selectedSpecies);
    if (name === 'prologue') resetLens();
    if (name === 'map') pinBeetle(lastPlace());
    all('[data-world-nav]').forEach(a => {
      if (a.dataset.worldNav === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const heading = $(name + '-screen').querySelector('h1,h2');
    document.title = heading.textContent + '｜翻頁蟲';
    if (!first) {
      window.scrollTo(0, 0); heading.tabIndex = -1; heading.focus({preventScroll:true}); note(392);
    }
  }
  function fillBook(i) {
    selectedSpecies=i;
    const s=species[i]; if(!s||!E)return;
    $('spec-image').src='assets/plate-'+(i+1)+'.webp';$('spec-image').alt=s.name+'的手彩與藍曬對照';
    $('spec-code').textContent=s.id;$('spec-name').textContent=s.name;$('spec-info').textContent=speciesNotes[i];
    all('[data-species]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    $('missions').replaceChildren(...E.levels.slice(i*3,i*3+3).map((level,j)=>{
      const n=i*3+j+1, a=make('a',null,level.title);a.href='play/index.html?level='+n;
      a.append(make('span',null,record(n)?campaign[n].best?campaign[n].best+' 步　✓':'已收錄　✓':'出發　›'));
      return a;
    }));
  }
  all('[data-species]').forEach(b=>b.addEventListener('click',()=>{fillBook(+b.dataset.species);note(493);}));
  function openSpecimen() {
    const s=species[selectedSpecies]; if(!s)return;
    $('rn').textContent=s.name;$('rid').textContent=s.id;$('caption').textContent=s.caption;
    $('photo').src='assets/plate-'+(selectedSpecies+1)+'.webp';$('photo').alt=s.name+'的手彩與藍曬';
    $('invariants').replaceChildren(...s.invariants.map(t=>make('li',null,t)));
    $('editions').replaceChildren(...s.editions.flatMap(e=>[make('h3',null,e.name+' · '+e.height_cm+' 公分'),make('p',null,e.field_note)]));
    $('sources').replaceChildren(...s.evidence.map(ev=>{
      const line=make('span','source-line',ev.id+' · '+ev.title+'。'+ev.text+' ');
      if(ev.url){const a=make('a',null,'原始來源');a.href=ev.url;a.target='_blank';a.rel='noopener';line.append(a);}
      return line;
    }));
    $('record').showModal();note(392);
  }
  $('read-spec').addEventListener('click',openSpecimen);$('close').addEventListener('click',()=>$('record').close());
  $('record').addEventListener('click',e=>{if(e.target===$('record'))$('record').close()});

  const lens=$('leaf-lens'), ctx=lens.getContext('2d'), range=$('leaf-offset');
  const target=63;
  let won=false, dragging=null, flightStart=0,frame=0;
  function path(x,y) {
    ctx.save();ctx.translate(x,y);ctx.rotate(-.46);
    ctx.beginPath();ctx.moveTo(-144,13);
    ctx.bezierCurveTo(-90,-5,-95,-53,-42,-67);ctx.bezierCurveTo(17,-87,73,-50,151,-64);
    ctx.bezierCurveTo(114,-29,99,43,35,61);ctx.bezierCurveTo(-36,82,-81,28,-127,24);ctx.closePath();
  }
  function drawLeaf(x,y,color,edge,fill) {
    path(x,y);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-164,30);ctx.quadraticCurveTo(-18,7,146,-62);ctx.stroke();
    for(let i=0;i<7;i++){
      const xx=-91+i*31,yy=12-i*6.4;
      const width=Math.sin((i+.9)/8*Math.PI);
      for(const side of [-1,1]){
        ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(xx,yy);
        ctx.quadraticCurveTo(xx+16,yy+side*20*width,xx+37,yy+side*47*width-8);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBug(x,y) {
    ctx.save();ctx.translate(x,y);ctx.rotate(.14);
    ctx.strokeStyle='#45291a';ctx.lineWidth=3;
    for(const sy of [-1,1])for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-8+i*7,sy*5);ctx.lineTo(-15+i*9,sy*14);ctx.lineTo(-8+i*9,sy*18);ctx.stroke();}
    ctx.fillStyle='#503621';ctx.beginPath();ctx.ellipse(11,-1,7,7,0,0,7);ctx.fill();
    const g=ctx.createLinearGradient(0,-10,0,10);g.addColorStop(0,'#af5c28');g.addColorStop(.34,'#e9ae62');g.addColorStop(1,'#964925');ctx.fillStyle=g;
    ctx.beginPath();ctx.ellipse(-3,0,15,10,0,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(9,0);ctx.stroke();ctx.restore();
  }
  function renderLens(now=0) {
    const delta=(Number(range.value)-target)*4.4, aligned=Math.abs(Number(range.value)-target)<=3;
    ctx.clearRect(0,0,900,420);
    const light=ctx.createRadialGradient(470,180,20,450,210,500);
    light.addColorStop(0,'#3d6870');light.addColorStop(.72,'#1c424d');light.addColorStop(1,'#132f38');
    ctx.fillStyle=light;ctx.fillRect(0,0,900,420);
    ctx.strokeStyle='#6b979920';ctx.lineWidth=1;ctx.beginPath();
    for(let x=18;x<900;x+=28){ctx.moveTo(x,0);ctx.lineTo(x,420);}
    for(let y=12;y<420;y+=28){ctx.moveTo(0,y);ctx.lineTo(900,y);}ctx.stroke();
    ctx.save();ctx.strokeStyle='#c8b784a8';ctx.lineWidth=2;
    for(const [x,y,sx,sy] of [[23,21,1,1],[877,21,-1,1],[23,399,1,-1],[877,399,-1,-1]]){
      ctx.beginPath();ctx.moveTo(x+sx*32,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*32);ctx.stroke();
    }ctx.restore();
    ctx.save();ctx.setLineDash([3,9]);ctx.strokeStyle='#b6c3a16f';ctx.beginPath();ctx.moveTo(80,235);ctx.lineTo(820,235);ctx.stroke();ctx.restore();
    drawLeaf(480,202,'#f1d393','#e4cb82','rgba(218,184,106,.22)');
    drawLeaf(480+delta,202,aligned?'#ffffcc':'#91e8f0',aligned?'#ffedac':'#83d9ee',aligned?'rgba(245,209,113,.34)':'rgba(93,178,195,.23)');
    ctx.font='600 22px serif';ctx.fillStyle='#f4dcaa';ctx.fillText('原稿',715,80);
    ctx.fillStyle='#a5e8ee';ctx.fillText('描圖',95,337);
    ctx.strokeStyle='#ead4978a';ctx.beginPath();ctx.moveTo(703,77);ctx.lineTo(665,77);ctx.lineTo(589,115);ctx.stroke();
    const phase=won?Math.min(1,(now-flightStart)/1150):0;
    const smooth=Math.max(0,phase*phase*(3-2*phase));
    const x=200+505*smooth,y=302-165*smooth-Math.sin(smooth*Math.PI)*27;
    drawBug(x,y);
    if(won){ctx.fillStyle='#b5f7ff';ctx.shadowColor='#57dadf';ctx.shadowBlur=11;ctx.beginPath();ctx.arc(x-3,y-5,5,0,7);ctx.fill();ctx.shadowBlur=0;}
    if(won&&phase<1)frame=requestAnimationFrame(renderLens);
  }
  function updateLens() {
    if(won)return;
    const diff=Number(range.value)-target,aligned=Math.abs(diff)<=3;
    $('lens-message').textContent=aligned?'兩版葉脈吻合了。按「落針」接通書縫。':diff<0?'金色葉脈在右側，將藍色描圖向右移。':'金色葉脈在左側，將藍色描圖向左移。';
    range.setAttribute('aria-valuetext',aligned?'葉脈已對齊':diff<0?'描圖在原稿左側':'描圖在原稿右側');
    renderLens();
  }
  function resetLens() {
    won=false;dragging=null;cancelAnimationFrame(frame);range.value='14';
    $('pin-leaf').hidden=false;$('adjustments').hidden=false;$('continue-first').hidden=true;
    updateLens();
  }
  range.addEventListener('input',updateLens);
  function nudge(d) { range.value=String(Math.max(0,Math.min(100,Number(range.value)+d)));updateLens(); }
  $('nudge-left').addEventListener('click',()=>nudge(-4));$('nudge-right').addEventListener('click',()=>nudge(4));
  lens.addEventListener('pointerdown',e=>{
    if(won||dragging!==null||e.button!==0)return;
    const width=lens.getBoundingClientRect().width;
    dragging={id:e.pointerId,x:e.clientX,offset:Number(range.value),scale:900/width/4.4};
    lens.setPointerCapture(e.pointerId);
  });
  lens.addEventListener('pointermove',e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    range.value=String(Math.round(dragging.offset+(e.clientX-dragging.x)*dragging.scale));updateLens();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])lens.addEventListener(event,()=>{dragging=null});
  $('pin-leaf').addEventListener('click',()=>{
    if(Math.abs(Number(range.value)-target)>3){note(185);$('lens-message').textContent='針尖落空了。沿著兩張葉片的尖端，繼續調整。';return;}
    won=true;range.value=String(target);write('folio-prologue-v1',true);
    $('lens-message').textContent='紙縫接通了。甲蟲抱起第一滴露墨，鑽進書頁。';
    $('adjustments').hidden=true;$('pin-leaf').hidden=true;$('continue-first').hidden=false;
    $('continue-first').focus({preventScroll:true});
    note(523);note(659,.09);note(784,.18,.42);
    flightStart=performance.now()-(window.matchMedia('(prefers-reduced-motion: reduce)').matches?1300:0);
    renderLens(performance.now());
  });
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault(); $('main-content').focus();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || $('record').open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (activeScreen === 'map') location.assign('garden/index.html');
      else location.hash = activeScreen === 'volumes' ? 'museum' : 'map';
    }
  });
  addEventListener('storage', event => {
    if (event.key && !['folio.garden.v3','folio-campaign-records-v1','folio.habits.v4'].includes(event.key)) return;
    refreshRecords(); if (activeScreen === 'volumes') fillBook(selectedSpecies);
  });
  addEventListener('hashchange', showScreen);
  addEventListener('pageshow', () => {
    if (!activeScreen) return;
    refreshRecords(); if (activeScreen === 'volumes') fillBook(selectedSpecies);
  });
  showScreen();
})();
