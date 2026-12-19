/* Carry a route envelope in the URL, so offline file:// pages work even on
   browsers that isolate storage by file. Entries are replayed against rules. */
(() => {
'use strict';
const params=new URLSearchParams(location.search);
if(params.get('trail')!=='1')return;
const T=window.FolioTrails, leg=Number(params.get('leg'));
const run=T.unpack(new URLSearchParams(location.hash.slice(1)).get('run'));
if(!run||!Number.isInteger(leg)||leg<0||leg>2||leg>run.logs.length||!run.choices[leg])return;
const level=T.levelAt(run,leg), label=run.mode==='daily'?'節候郵路':'野外採集';
const scope='folio.trail.garden.v1.'+T.identity(run)+'.'+run.choices.slice(0,leg+1).map(c=>c.slot+(c.loan?'p':'')).join('.');
function getMemo(){try{return JSON.parse(localStorage.getItem(scope+'.ink'))||{};}catch{return {};}}
function setMemo(x){try{localStorage.setItem(scope+'.ink',JSON.stringify(x));}catch{}}
let hinted=Boolean(getMemo().hint);
function courseURL(stop){
  const url=new URL('../trails/index.html',location.href);url.searchParams.set('mode',run.mode);url.searchParams.set('stop',stop);url.hash=new URLSearchParams({run:T.pack(run)}).toString();return url.href;
}
function updateBack(){const link=document.querySelector('a[href$="#map"],a[data-route-back]');if(link){link.setAttribute('data-route-back','');link.href=courseURL(leg);link.setAttribute('aria-label','回到'+label+'航圖');const span=link.querySelector('span');if(span)span.textContent=label;}}
function display(){
  updateBack();const counter=document.querySelector('#collectionCount');if(counter)counter.textContent='';
  const bookLink=document.querySelector('#collection');
  if(bookLink){bookLink.title='打開固定關的植物標本櫃';bookLink.onclick=()=>location.assign('index.html?collection=1');}
  const winShelf=document.querySelector('#winShelf');if(winShelf)winShelf.onclick=()=>location.assign('index.html?collection=1');
  const chapter=document.querySelector('#chapter');if(chapter)chapter.textContent=label+'　·　第 '+(leg+1)+' / 3 站';
  const name=document.querySelector('#next');if(name&&!document.querySelector('#finish')?.open)name.textContent='回到航圖';
}
function complete(commands){
  if(!T.record(run,leg,T.encodePath(commands),hinted))return;
  const g=run.logs[leg],title=document.querySelector('#finishTitle'),txt=document.querySelector('#finishText'),next=document.querySelector('#next');
  if(title)title.textContent=(leg===2?'末站投遞':'歸巢蓋戳')+'・'+window.GardenBook.species[level.species-1].name;
  if(txt)txt.textContent='這局 '+commands.length+' 步，本站標準 '+level.par+' 步。站戳已有 '+T.pollen(run,leg)+' 花粉'+(g.clearPrint?'，已蓋下自立章。':'。');
  if(next){next.textContent=leg===2?'打開航程總結':'蓋好站戳，前往下一站';next.onclick=()=>location.assign(courseURL(Math.min(2,leg+1)));}
  try{T.persistRun(run,localStorage);}catch{}
  const press=document.querySelector('#imprint');
  if(press){
    const ink=new URL(press.href);ink.searchParams.set('field',run.mode);ink.searchParams.set('route',run.seed);
    ink.searchParams.set('focus',run.focus);ink.searchParams.set('leg',leg);ink.searchParams.set('case',level.id);
    ink.hash=new URLSearchParams({run:T.pack(run)}).toString();press.href=ink;
  }
  try{const current=new URL(location.href);current.hash=new URLSearchParams({run:T.pack(run)}).toString();history.replaceState(null,'',current);}catch{}
  updateBack();
}
window.FolioTrailLink={level,key:scope,display,complete,onHint(){hinted=true;setMemo({hint:true});},restart(){hinted=false;setMemo({hint:false});},
  exitForFixed(id){const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('level',id);location.assign(url.href);}};
})();
