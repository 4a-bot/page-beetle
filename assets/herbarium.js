/* The specimen drawer and light table share one selection across both input methods. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const tray = $('drawers'), sheet = $('plate-shell'), mix = $('light-mix');
  let records = [], visible = [], filter = 'all', active = null, drag = null;

  function readSelection() {
    const deep = new URLSearchParams(location.search).get('spec');
    if (deep && /^(archive|plant)-\d+$/.test(deep)) return deep;
    try { return sessionStorage.getItem('folio.herbarium.selection'); } catch { return null; }
  }
  function lighting() {
    sheet.style.setProperty('--split', mix.value + '%');
    mix.setAttribute('aria-valuetext', '手彩 ' + mix.value + '％，藍曬 ' + (100 - mix.value) + '％');
  }
  function updateSlide(e) {
    const bounds = sheet.getBoundingClientRect();
    mix.value = Math.max(0, Math.min(100, Math.round((e.clientX - bounds.left) / bounds.width * 100)));
    lighting();
  }
  sheet.onpointerdown = e => {
    if (e.button || sheet.classList.contains('legacy')) return;
    drag = e.pointerId; sheet.setPointerCapture(drag); updateSlide(e);
  };
  sheet.onpointermove = e => { if (e.pointerId === drag) updateSlide(e); };
  sheet.onpointerup = sheet.onlostpointercapture = () => { drag = null; };
  mix.oninput = lighting; lighting();
  function node(tag, text) {
    const item = document.createElement(tag); item.textContent = text; return item;
  }
  function inspect(record, scroll = false) {
    if (!record) return;
    active = record.id;
    try { sessionStorage.setItem('folio.herbarium.selection', active); } catch {}
    const index = visible.findIndex(x => x.id === active);
    $('tray-position').textContent = (index + 1) + ' / ' + visible.length;
    $('plate-name').textContent = record.name; $('plate-id').textContent = record.caption;
    $('plate-seal').textContent = record.collected ? '已採集' : '待採集';
    $('plate-seal').classList.toggle('collected', record.collected);
    $('plate-natural').src = record.art; $('plate-natural').alt = record.name + '手彩原稿';
    const isLegacy = !record.proof;
    sheet.classList.toggle('legacy', isLegacy); $('light-rail').hidden = isLegacy;
    $('light-label').textContent = isLegacy ? '館藏原件' : '透光比對';
    if (!isLegacy) $('plate-blue').src = record.proof;
    else $('plate-blue').removeAttribute('src');
    $('plate-form').textContent = record.trait; $('plate-law').textContent = record.note;
    $('plate-parts').replaceChildren(...(isLegacy ? [record.actions] : record.organs).map(x=>node('span',x)));
    $('plate-objectives').textContent = record.status;
    const plantId = record.id.startsWith('plant-') ? Number(record.id.slice(6)) : 0;
    const habit = window.FolioHabits?.get(plantId), note = $('plate-habit');
    note.hidden = !habit;
    note.open = false;
    if(habit) {
      const earned = window.FolioHabits.earned(plantId);
      note.querySelector('summary').textContent = (earned ? '習性已記錄 · ' : '觀察習性 · ') + habit.title;
      note.querySelector('p').textContent = habit.goal;
    }
    const links = $('plate-missions'), primary = $('plate-enter');
    links.replaceChildren(primary);
    for (const choice of record.choices) {
      const isPrimary = choice.href === record.href;
      const link = isPrimary ? primary : document.createElement('a');
      link.href = choice.href;
      link.textContent = (isPrimary ? (choice.cleared ? '重玩 ' : '出發 ') : '') + choice.label;
      link.title = record.name + ' · ' + choice.title + ' · ' + choice.label;
      link.setAttribute('aria-label', link.title + (choice.cleared ? '，已完成' : ''));
      if (!isPrimary) links.append(link);
    }
    [...tray.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id === active)));
    if(scroll){
      const target=[...tray.children].find(b=>b.dataset.id===active);
      if(target) tray.scrollTo({left:target.offsetLeft-tray.offsetLeft-tray.clientWidth/2+target.offsetWidth/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    }
  }
  function draw() {
    visible=records.filter(x=>filter==='all'||(filter==='collected')===x.collected);
    tray.replaceChildren();
    $('tray-prev').disabled=$('tray-next').disabled=visible.length<2;
    if(!visible.length){
      const empty=node('p', filter==='collected'?'每帶第一枚種籽回巢，這裡就會留下一張植物籤。':'每株都已採集。選「已採」可以挑一株再出發。');
      empty.className='empty-tray'; tray.append(empty); $('tray-position').textContent='0 / 0'; 
      document.querySelector('.herbarium-bench').hidden=true; return;
    }
    document.querySelector('.herbarium-bench').hidden=false;
    for(const s of visible) {
      const tag=node('button',''); tag.type='button';tag.className='specimen-tag';tag.dataset.id=s.id;
      tag.setAttribute('aria-label',s.name+'，'+(s.collected?'已採集':'待採集')+'，抽出標本籤');
      const img=document.createElement('img');img.src=s.art;img.alt='';img.loading='lazy';
      tag.append(img,node('b',s.name));
      if(s.collected){const stamp=node('span','採');stamp.className='field-seal';tag.append(stamp);}
      tag.onclick=()=>inspect(s,true);
      tray.append(tag);
    }
    inspect(visible.find(x=>x.id===active)||visible[0]);
  }
  function advance(delta) {
    if(!visible.length)return;
    const index=visible.findIndex(x=>x.id===active);
    inspect(visible[(index+delta+visible.length)%visible.length],true);
  }
  $('tray-prev').onclick=()=>advance(-1); $('tray-next').onclick=()=>advance(1);
  tray.onkeydown=e=>{
    if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return;
    e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
    tray.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };
  document.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{
    filter=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    draw();
  });
  window.FolioHerbarium={refresh(items){
    records=items;active=active||readSelection()||records.find(x=>x.proof)?.id;
    $('cabinet-total').textContent='已採集 '+items.filter(x=>x.collected).length+' / '+items.length+' 種';draw();
  }};
})();
