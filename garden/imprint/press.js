(async () => {
'use strict';
const $=s=>document.getElementById(s), query=new URLSearchParams(location.search);
const uint=(s,max)=>/^\d+$/.test(s||'')&&+s<=max?+s:null;
const model=globalThis.FolioPrintModel;
const id=uint(query.get('plant'),model?.plants.length||1)||1, seed=uint(query.get('seed'),4294967295)??413151;
const level=uint(query.get('level'),globalThis.GardenBook.levels.length)||0, storeKey='folio.garden.impressions.v1';
// Field stamps preserve their route across the print desk, including file:// pages
// which may store each folder separately. Only local course fields are used.
function fieldInfo(fields,envelope=''){
 const mode=fields.get('field'),source=fields.get('route')||'',rawLeg=fields.get('leg'),code=uint(fields.get('case'),19999);
 if(!/^[0-2]$/.test(rawLeg||'')||code==null||code<10000||envelope.length>22000)return null;
 if(mode==='daily'&&!/^\d{4}-\d{2}-\d{2}$/.test(source)||mode==='wild'&&!/^[A-Z0-9]{4,8}$/.test(source)||!['daily','wild'].includes(mode))return null;
 return {mode,source,leg:Number(rawLeg),focus:uint(fields.get('focus'),globalThis.GardenBook.species.length)||0,code,envelope};
}
const field=fieldInfo(query,new URLSearchParams(location.hash.slice(1)).get('run')||'');
function fieldParams(f){return {field:f.mode,route:f.source,leg:String(f.leg),focus:String(f.focus),case:String(f.code)};}
if(!model){$('message').textContent='請完整解壓縮遊戲，讓印床讀取 weights.js。';$('press').disabled=true;return;}
const plate=model.plants[id-1];
if (!plate.base) {
  $('press').disabled=true;
  $('message').textContent='正在取出這株植物的印版。';
  try {
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;script.onerror=reject;script.src=plate.file;document.head.append(script);
    });
    if (!plate.base) throw Error('Missing plate');
  } catch {
    $('name').textContent=plate.name;
    $('message').textContent='這株植物的印版無法開啟。請確認已完整解壓縮遊戲，再重新整理。';
    return;
  }
  $('press').disabled=false;
}
const name=plate.name,press=$('pressure'),screen=$('print'),ctx=screen.getContext('2d');
const card=document.createElement('canvas');card.width=720;card.height=900;
let shelf=[],memory=false;
try{shelf=JSON.parse(localStorage.getItem(storeKey)||'[]');if(!Array.isArray(shelf))shelf=[]}catch{memory=true;}
$('back').href='../index.html?'+(level?'level='+level:'species='+id);$('name').textContent=name;
if(field){
 const back=new URL('../../trails/index.html',location.href);back.searchParams.set('mode',field.mode);back.searchParams.set(field.mode==='daily'?'date':'seed',field.source);
 back.searchParams.set('focus',field.focus);back.searchParams.set('stop',field.leg);back.searchParams.set('review','1');
 if(field.envelope)back.hash=new URLSearchParams({run:field.envelope}).toString();
 $('back').href=back.href;$('back').textContent='‹ 回到本站足跡';
}
$('route').textContent=(field?(field.mode==='daily'?'節候郵路':'野外採集')+'・第 '+(field.leg+1)+' 站路線印　'+field.source:level?'第 '+level+' 題的路線印':'試壓印樣')+'　·　種子 '+seed;
function drawMaster(){
 const {w,h,pixels:buffer}=FolioPress.engraving(model,id,seed);
 const small=document.createElement('canvas');small.width=w;small.height=h;
 const c=small.getContext('2d'),img=c.createImageData(w,h);
 for(let i=0;i<buffer.length;i++){const v=buffer[i]/255,colors=[243-211*v,225-147*v,181-104*v];for(let k=0;k<3;k++)img.data[4*i+k]=colors[k];img.data[4*i+3]=255}c.putImageData(img,0,0);
 const g=card.getContext('2d');g.fillStyle='#f3e1b5';g.fillRect(0,0,720,900);g.strokeStyle='#8e886a';g.lineWidth=2;g.strokeRect(24,24,672,852);
 g.drawImage(small,80,58,560,700);g.fillStyle='#365750';g.font='18px Georgia,serif';g.fillText('FOLIO   /   BOTANICAL IMPRESSION',54,69);g.textAlign='right';g.fillText('P–'+String(id).padStart(2,'0'),663,69);g.textAlign='left';
 g.fillStyle='#29493d';g.font='bold 48px serif';g.fillText(name,55,776);
 g.font='22px Georgia,serif';g.fillText('PRESS   /   '+seed,57,831);g.textAlign='right';g.fillText(field?'POST  '+(field.leg+1):level?'ROUTE  '+level:'STUDY',665,831);
}
// The press accepts legacy seed-only bookmarks. The comparison desk validates any supplied route.
const trace=query.get('trace');
const fixedTrace=!query.has('field')&&level&&/^[0-6]{1,1200}$/.test(trace||'')?trace:null;
const comparison=new URL('compare.html',location.href);
comparison.search=new URLSearchParams({plant:id,level,seed,reveal:1}).toString();
if(fixedTrace)comparison.searchParams.set('trace',fixedTrace);
if(field){for(const [k,v] of Object.entries(fieldParams(field)))comparison.searchParams.set(k,v);comparison.hash=location.hash;}
else if(query.has('field'))comparison.searchParams.set('field','unknown');
const compareLink=document.createElement('a');
compareLink.href=comparison.href;compareLink.textContent='拿這張與另一條路比較';compareLink.hidden=true;
$('press').parentElement.after(compareLink);
const exampleLink=document.createElement('a');
exampleLink.href='compare.html';exampleLink.textContent='看星匙狸藻的雙路線對照';exampleLink.style.display='inline-block';exampleLink.style.margin='9px 0';
$('chest').after(exampleLink);
const key=()=>id+'/'+seed+'/'+level+(field?'/'+field.mode+'/'+field.source+'/'+field.focus+'/'+field.code:'');
function collected(){return shelf.some(x=>x&&x.k===key())}
let png=null,encoding=false,progress=0,animation=0,dragging=false;
function attachPng(){
 if(png){$('download').href=png;$('preview').src=png;return;}
 if(encoding)return;
 encoding=true;card.toBlob(blob=>{
  encoding=false;if(!blob)return;png=URL.createObjectURL(blob);if(progress===100)attachPng();
 },'image/png');
}
function paint(p){
 progress=Math.min(100,Math.max(0,p));press.value=progress;$('amount').value=progress+'%';
 compareLink.hidden=progress!==100;
 ctx.fillStyle='#eddbb7';ctx.fillRect(0,0,720,900);ctx.strokeStyle='#a49a78';ctx.strokeRect(25,24,670,852);
 ctx.save();ctx.beginPath();ctx.rect(0,0,720,900*progress/100);ctx.clip();ctx.drawImage(card,0,0);ctx.restore();
 $('carriage').style.top='calc('+progress+'% - 6px)';const ready=progress===100;
 $('keep').disabled=!ready||collected();$('keep').textContent=collected()?'已收入印匣':'收入印匣';$('download').setAttribute('aria-disabled',String(!ready));
 if(ready){attachPng();$('download').download='Folio-P'+id+'-'+seed+'.png';$('preview').hidden=false;$('message').textContent='葉脈已顯影，可以留下這一次的拓片。'}
 else{$('download').removeAttribute('href');$('preview').hidden=true;$('message').textContent='順著紙面向下滾過印床，或按「拉下壓桿」。'}
}
function renderShelf(){
 const frame=$('shelf');frame.replaceChildren();$('count').textContent=String(shelf.length);
 if(!shelf.length){const line=document.createElement('p');line.textContent='印匣是空的。壓完一張拓片，選「收入印匣」即可收藏。';frame.append(line);}
 for(const item of shelf){
  if(!item||!Number.isInteger(item.id)||!model.plants[item.id-1]||!Number.isInteger(item.seed))continue;
  const a=document.createElement('a'),search=new URLSearchParams({plant:item.id,level:item.level||0,seed:item.seed,open:1});
  const stored=item.field&&fieldInfo(new URLSearchParams(fieldParams(item.field)),String(item.field.envelope||''));
  if(!stored&&/^[0-6]{1,1200}$/.test(item.trace||''))search.set('trace',item.trace);
  if(stored)for(const [k,v] of Object.entries(fieldParams(stored)))search.set(k,v);
  a.href='?'+search+(stored?.envelope?'#'+new URLSearchParams({run:stored.envelope}):'');
  a.textContent=model.plants[item.id-1].name+'　·　'+(stored?stored.source+' 第'+(stored.leg+1)+'站':item.seed);frame.append(a);
 }
}
$('keep').onclick=()=>{
 if(progress<100||collected())return;
 shelf.unshift({k:key(),id,seed,level,...(fixedTrace?{trace:fixedTrace}:{}),...(field?{field}:{} )});try{if(!memory)localStorage.setItem(storeKey,JSON.stringify(shelf))}catch{memory=true}
 paint(100);renderShelf();$('message').textContent=memory?'已暫存在當頁。離開前可先下載拓片。':'已收入此瀏覽器的印匣。';
};
press.oninput=()=>{cancelAnimationFrame(animation);paint(+press.value)};
$('press').onclick=()=>{cancelAnimationFrame(animation);if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(100);return}
 const start=performance.now(),from=progress===100?0:progress;function frame(now){paint(Math.round(from+(100-from)*Math.min(1,(now-start)/780)));if(progress<100)animation=requestAnimationFrame(frame)}animation=requestAnimationFrame(frame);
};
function move(e){const b=$('sheet').getBoundingClientRect();paint(Math.round(100*(e.clientY-b.top)/b.height))}
$('sheet').onpointerdown=e=>{cancelAnimationFrame(animation);dragging=true;$('sheet').setPointerCapture(e.pointerId);move(e)};
$('sheet').onpointermove=e=>{if(dragging)move(e)};$('sheet').onpointerup=$('sheet').onpointercancel=()=>{dragging=false};
drawMaster();paint(query.get('reveal')==='1'||(query.get('open')==='1'&&collected())?100:0);renderShelf();
if(query.get('chest')==='1'){$('chest').open=true;$('chest').scrollIntoView({block:'nearest'});}
})();
