(() => {
'use strict';
const T=window.FolioTrails,B=window.GardenBook, E=window.GardenEngine;
const $=s=>document.querySelector(s);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const button=(cls,label,fn)=>{const e=el('button',cls,label);e.type='button';e.onclick=fn;return e;};
const a=(cls,text,href)=>{const e=el('a',cls,text);e.href=href;return e;};
let today=T.today();
const params=new URLSearchParams(location.search),mode=params.get('mode')==='wild'?'wild':'daily';
const runes='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let storeOK=true;
const freshData=()=>({routes:{},albums:{},wildBests:{}});
function read(){try{return T.data(localStorage);}catch{storeOK=false;return freshData();}}
function randomCode(){const nums=new Uint32Array(6);crypto.getRandomValues(nums);return Array.from(nums,v=>runes[v%runes.length]).join('');}
function onSelect(r){let existing=read().routes[T.identity(r)];return existing?T.recover(existing)||r:r;}
const returned=T.unpack(location.hash.startsWith('#run=')?new URLSearchParams(location.hash.slice(1)).get('run'):'');
let run;
if(returned?.mode===mode&&(mode==='wild'||returned.seed<=today)){
  const old=onSelect(returned);
  run=returned;
  if(T.signature(old).startsWith(T.signature(run))&&old.logs.length>run.logs.length)run=old;
  T.mergeMarks(run,old);
}else{
  const mem=read(),fallback=mode==='wild'?mem.lastWild:'';
  const date=T.validDate(params.get('date'))&&params.get('date')<=today?params.get('date'):today;
  const seed=(params.get('seed')||'').toUpperCase();
  const made=mode==='daily'?T.draft(mode,date):T.draft(mode,seed,Number(params.get('focus')))||T.recover(mem.routes[fallback]||{})||T.draft(mode,randomCode());
  run=onSelect(made);
}
let station=Math.min(run.logs.length,2);
if(returned&&Number.isInteger(Number(params.get('stop')))&&params.has('stop'))station=Math.min(run.logs.length,Math.max(0,Math.min(2,Number(params.get('stop')))));
let summary=run.logs.length===3&&params.get('review')!=='1',ledgerFocus=null;
function remember(reset=false){try{T.persistRun(run,localStorage,reset);}catch{storeOK=false;}}
function uri(r,stop,packed){
  const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('mode',r.mode);url.searchParams.set(r.mode==='daily'?'date':'seed',r.seed);
  if(r.focus)url.searchParams.set('focus',r.focus);if(Number.isInteger(stop))url.searchParams.set('stop',stop);
  if(packed)url.hash=new URLSearchParams({run:T.pack(r)}).toString();return url.toString();
}
function visit(r){run=onSelect(r);station=Math.min(run.logs.length,2);summary=run.logs.length===3;remember();render();document.querySelector('h1').scrollIntoView({block:'nearest'});}
function sail(k,slot,loan){
  if(!T.choose(run,k,slot,loan))return;
  remember();
  const target=new URL('../garden/index.html',location.href);target.searchParams.set('trail','1');target.searchParams.set('leg',k);target.hash=new URLSearchParams({run:T.pack(run)}).toString();location.assign(target.href);
}
function drawForks(stage,offers){
  const routes=$('#forkLines'),port=$('#forkStops');routes.replaceChildren();port.replaceChildren();
  const xy=[[17,60],[50,62],[82,40]],forks=[[[29,46],[34,72]],[[62,49],[66,75]],[[68,38],[86,59]]];
  if(!offers.length)return;
  const [x,y]=xy[stage];
  for(const [i,g] of offers.entries()){
    const [bx,by]=forks[stage][i];
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d','M'+x+' '+y+' Q'+(x+(bx-x)*.62)+' '+(y+2*(i?1:-1))+' '+bx+' '+by);line.setAttribute('class',i?'ridge':'grove');routes.append(line);
    const marker=button('branch-port '+(i?'ridge':'grove'),'',()=>{
      const target=document.querySelector('[data-route-slot="'+i+'"] .ticket');if(target)target.click();
    });
    marker.style.left=bx+'%';marker.style.top=by+'%';marker.setAttribute('aria-label','登岸'+g.branch+'，'+B.species[g.specimen.level.species-1].name);
    const ico=el('b','',i?'✧':'❧');ico.setAttribute('aria-hidden','true');marker.append(ico,el('span','',g.branch));port.append(marker);
  }
}
function appendText(node,text){node.append(el('p','',text));}
function render(){
  try{history.replaceState(null,'',uri(run,station,!storeOK));}catch{}
  $('#dailyTab').toggleAttribute('aria-current',mode==='daily');$('#wildTab').toggleAttribute('aria-current',mode==='wild');
  (mode==='daily'?$('#dailyTab'):$('#wildTab')).setAttribute('aria-current','page');
  $('#folio').textContent=mode==='daily'?run.seed.replaceAll('-',' / ')+'　·　島嶼郵務':'種子圖碼　'+run.seed;
  $('#title').textContent=mode==='daily'?'節候郵路':'野外採集';
  $('#premise').textContent=mode==='daily'?(run.seed===today?'跟著今天的植株，連遞三站種籽。':'重走這天的植株，補投三站種籽。'):'選一條支路，帶著備針穿過下一片林。';
  $('#mapCaption').textContent=mode==='daily'?'臺北日曆換頁　·　舊郵路隨時可補投':'補給林攢針　·　風切嶺得花粉';
  const stops=$('#stops');stops.replaceChildren();drawForks(station,!summary&&!run.logs[station]&&mode==='wild'?T.candidates(run,station):[]);
  const coords=[[17,60],[50,62],[82,40]],stages=mode==='daily'?['辨種','嫁接','回航']:['林緣','分水嶺','返巢口'];
  for(let i=0;i<3;i++){
    const pin=button('pin','',()=>{station=i;summary=false;render();});
    pin.style.left=coords[i][0]+'%';pin.style.top=coords[i][1]+'%';pin.setAttribute('aria-label','第'+(i+1)+'站 '+stages[i]+(run.logs[i]?' 已完成，可復盤':i===run.logs.length?' 待出發':' 後續航站'));
    pin.disabled=i>run.logs.length;pin.dataset.done=run.logs[i]?'yes':'no';pin.setAttribute('aria-pressed',String(!summary&&i===station));pin.append(el('i','',run.logs[i]?'✓':String(i+1)),el('span','',stages[i]));stops.append(pin);
  }
  $('#doneRoute').style.strokeDasharray=[0,0,50,100][run.logs.length]+' 100';
  $('#wallet').textContent=mode==='daily'?'本日戳\n'+run.logs.length+' / 3':'備針\n'+T.reserve(run,Math.min(run.logs.length,3))+' / 2';
  const receipt=$('#receipt'),choices=$('#choices'),extra=$('#extra');receipt.replaceChildren();choices.replaceChildren();extra.replaceChildren();
  if(summary){
    $('#stampLabel').textContent=mode==='daily'?'三站集戳':'採集歸航';$('#station').textContent=mode==='daily'?'郵件已投遞':'花粉入袋';
    const pollen=run.logs.reduce((n,_,i)=>n+T.pollen(run,i),0),total=run.logs.reduce((n,l)=>n+l.steps,0);
    appendText(receipt,'三站共 '+total+' 步，得 '+pollen+' 花粉。點航圖上的站戳，可看走法或重走該站。');
    for(let i=0;i<3;i++){
      const x=run.logs[i],w=el('div','ledgerRow');w.append(el('strong','',stages[i]),el('small','',x.steps+' 步 · '+T.pollen(run,i)+' 花粉'+(x.clearPrint?' · 自立章':'')));choices.append(w);
    }
    choices.append(button('ticket','收藏本航程印箋（SVG）',()=>window.FolioFootprints.download(run)),button('small-btn',mode==='daily'?'翻另一日郵路':'改走另一條岔路',()=>mode==='daily'?openLedger():redraft()));
  }else{
    const prev=run.logs[station],offers=T.candidates(run,station),active=run.choices[station],level=active&&T.levelAt(run,station);
    $('#stampLabel').textContent='第 '+(station+1)+' 站　/　共三站';$('#station').textContent=stages[station]+(prev?'・已蓋戳':'');
    if(prev){
      appendText(receipt,'單局最佳 '+prev.steps+' 步，最低用針 '+prev.needleBest+'。'+(prev.clearPrint?'已取得無提示自立章。':'親自辨脈通關，可得自立章。'));
      const p=el('details'),s=el('summary','','翻看最佳足跡');p.append(s,window.FolioFootprints.replay(level,prev));choices.append(p);
    }else{
      appendText(receipt,mode==='daily'?['先在同株的兩頁上讀懂器官。','把上一站的法則帶過書縫，另一頁的植株會用不同方式回應。','上一站在改稿遇見的植物，這次長在原稿。把種子送回巢。'][station]:
        '選補給林可帶走一根備針。風切嶺遇上混植，通關可多取兩份花粉。');
    }
    for(const [slot,g] of offers.entries()){
      if(prev&&slot!==active.slot)continue;
      const item=g.specimen,l=item.level,sp=B.species[l.species-1],pair=l.partner?B.species[l.partner-1]:null;
      const card=el('section','piece'),pass=el('div','pass'),text=el('div');
      const img=el('img');img.src='../garden/'+sp.art;img.alt='';pass.append(img,text);
      text.append(el('h3','',(mode==='wild'?g.branch+' · ':'')+sp.name+(pair?' × '+pair.name:'')),el('p','tags',l.harvest.length+' 枚種籽　·　'+l.cost+' 根起始針　·　'+l.par+' 步標準'));
      card.dataset.routeSlot=String(slot);
      if(pair){const companion=el('img','partner');companion.src='../garden/'+pair.art;companion.alt='';pass.insertBefore(companion,text);}
      card.append(pass);
      const law=el('details'),rule=el('div');law.append(el('summary','','看植物的機關'),rule);appendText(rule,sp.name+'　'+sp.law);if(pair)appendText(rule,pair.name+'　'+pair.law);card.append(law);
      let loan=null;
      if(mode==='wild'&&T.reserve(run,station)>0&&!prev){const lab=el('label');loan=el('input');loan.type='checkbox';loan.checked=active?.slot===slot&&active.loan;lab.append(loan,document.createTextNode('動用一根備針，起始 '+(l.cost+1)+' 針'));card.append(lab);}
      const label=prev?'重遊這站':mode==='daily'?'投遞第'+(station+1)+'站':slot?'走風切嶺　＋4 花粉':'走補給林　＋2 花粉、1 備針';
      card.append(button('ticket',label,()=>sail(station,slot,prev?active.loan:!!loan?.checked)));choices.append(card);
    }
    if(run.logs.length===3)choices.append(button('small-btn','回看航程總結',()=>{summary=true;render();}));
  }
  if(mode==='daily'){
    const d=read(),n=Object.keys(d.albums).length;
    const strip=el('div','strip');strip.setAttribute('aria-label','已完成 '+n+' 個日期，每七天合成一頁，可跨日補玩');
    for(let i=0;i<7;i++){const s=el('span','seal '+(i<n%7?'inked':''),i<n%7?'✿':'·');s.setAttribute('aria-hidden','true');strip.append(s);}
    extra.append(el('strong','','季候印簿 · '+n+' 個日期，已滿 '+Math.floor(n/7)+' 頁'),strip,button('small-btn','翻日期／補投',openLedger),a('quietLink','舊版修復委託','../play/index.html?daily=today'));
  }else{
    const options=el('details');options.id='reroute';options.append(el('summary','','更換植株或輸入圖碼'));const box=el('div');options.append(box);
    const form=el('form','formrow'),lab=el('label','','首站植株 '),select=el('select');select.name='focus';select.append(new Option('由地圖決定',0));
    B.species.forEach(s=>select.append(new Option(s.name,s.id)));select.value=String(run.focus);lab.append(select);const seg=el('label','','地圖圖碼 '),code=el('input');code.type='text';code.value=run.seed;code.maxLength=8;code.minLength=4;code.pattern='[A-Za-z0-9]{4,8}';code.required=true;code.autocapitalize='characters';seg.append(code);form.append(lab,seg);
    const go=el('button','','展開此圖');go.type='submit';form.append(go);form.onsubmit=e=>{e.preventDefault();const fresh=T.draft('wild',code.value.trim().toUpperCase(),Number(select.value));if(fresh){if(T.identity(fresh)===T.identity(run)&&run.logs.length){redraft();}else visit(fresh);}};box.append(form,button('small-btn','抽一張新地圖',()=>visit(T.draft('wild',randomCode(),Number(select.value)))));extra.append(options);
  }
  const notes=el('details');notes.append(el('summary','','花粉與備針怎麼算？'));
  const body=el('div');appendText(body,'歸巢得 2 花粉，野外風切嶺得 4。步數達到該局標準加 1；曾經無提示完成該站再加 1。撤回不限次。');
  appendText(body,mode==='wild'?'補給林歸巢後補一根備針，最多兩根。一根備針能讓下一站多帶一針；手帳會依這個配置記步數。':'臺北時間每日零時換一條三站郵路，所有人遇到相同植株與針數。可以重投任何過去的日期，集章累計。');notes.append(body);extra.append(notes);
  $('#notice').textContent=storeOK?'':'這個瀏覽器暫時無法存檔。當前頁面網址含有本航程，可保留書籤。';
}
function redraft(){const fresh=T.draft('wild',run.seed,run.focus);run=fresh;station=0;summary=false;remember(true);render();}
function openLedger(){
  ledgerFocus=document.activeElement;const pages=$('#pages');pages.replaceChildren();
  if(mode==='daily'){
    appendText(pages,'選一天回到當日三站的原始配置；中斷或補玩都會保留已蓋的章。');
    const form=el('form','formrow'),date=el('input');date.type='date';date.max=today;date.value=run.seed;date.required=true;date.setAttribute('aria-label','郵路日期');
    const go=el('button','','查看');go.type='submit';form.append(date,go);form.onsubmit=e=>{e.preventDefault();if(T.validDate(date.value)&&date.value<=today){$('#ledger').close();visit(T.draft('daily',date.value));}};pages.append(form);
    const saved=read();for(let i=0;i<7;i++){
      const date=T.shift(today,-i),old=saved.routes['daily.'+date+'.0'],row=el('div','ledgerRow');row.append(el('span','',date+(i===0?' · 今天':'')),button('ledgerButton',old?.l?.length?old.l.length+' / 3 戳':'試投',()=>{$('#ledger').close();visit(T.draft('daily',date));}));pages.append(row);
    }
  }else{
    appendText(pages,'同一地圖圖碼和起始植株可重走相同岔路，自己的航程按路線分開記分。');
    const vals=Object.values(read().wildBests).sort((a,b)=>b.pollen-a.pollen||a.steps-b.steps).slice(0,12);
    if(!vals.length)appendText(pages,'完成一條三站航線，就會在這裡留下成績。');
    for(const x of vals){const row=el('div','ledgerRow');row.append(el('span','',x.seed+' · '+(B.species[x.focus-1]?.name||'自然發芽')+'　'+(x.choices||[]).map(i=>i?'嶺':'林').join('／')),el('small','',x.pollen+' 花粉 · '+x.steps+' 步'));pages.append(row);}
  }
  $('#ledger').showModal();
}
$('#ledger .close').onclick=()=>$('#ledger').close();$('#ledger').onclose=()=>ledgerFocus?.focus();$('#logButton').onclick=openLedger;
let dayTimer;
function refreshDay(){
  const now=new Date(),next=T.today(now);
  if(next!==today){
    const wasToday=mode==='daily'&&run.seed===today;today=next;
    if(wasToday&&!run.logs.length&&!run.choices.length)visit(T.draft('daily',next));
    else if(wasToday){render();const note=$('#notice');note.replaceChildren(document.createTextNode('今日的新郵路已送到，可繼續本航程。　'),button('small-btn','查看新郵路',()=>visit(T.draft('daily',next))));}
    if($('#ledger').open){$('#ledger').close();openLedger();}
  }
  clearTimeout(dayTimer);
  const midnight=Date.parse(T.shift(next,1)+'T00:00:00+08:00');
  dayTimer=setTimeout(refreshDay,Math.max(250,midnight-now.getTime()+40));
}
window.addEventListener('focus',refreshDay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});
remember();render();refreshDay();
})();
