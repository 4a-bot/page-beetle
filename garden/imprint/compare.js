(async()=>{
'use strict';
const $=id=>document.getElementById(id),model=globalThis.FolioPrintModel,book=globalThis.GardenBook;
let timer=0,animation=0;
try{
 const params=new URLSearchParams(location.search),C=globalThis.FolioCompare;
 const data=C.setup(params,book,GardenEngine,FolioPrintPaths),species=book.species[data.pid-1],plate=model.plants[data.pid-1];
 const back=new URL('index.html',location.href);
 if(!data.sample){back.search=location.search;back.hash=location.hash;}else{back.search=new URLSearchParams({plant:data.pid,level:data.level.id,seed:data.seed}).toString();}
 $('pressLink').href=back.href;$('play').href='../index.html?level='+data.level.id;
 $('name').textContent=species.name+'的兩張拓片';$('caption').textContent=data.caption;
 $('mother').src='../'+species.art;$('mother').alt=species.name+'彩色紙雕母圖。'+species.trait;
 if(!plate.ink){
  await new Promise((resolve,reject)=>{const s=document.createElement('script');s.onload=resolve;s.onerror=reject;s.src=plate.file;document.head.append(s);});
 }
 if(!plate.ink)throw Error('No plate');
 const makeCanvas=(pixels,canvas=document.createElement('canvas'))=>{
  canvas.width=360;canvas.height=450;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(360,450);
  for(let i=0;i<pixels.length;i++){
   const ink=pixels[i]/255,o=i*4;
   img.data[o]=243-211*ink;img.data[o+1]=225-147*ink;img.data[o+2]=181-104*ink;img.data[o+3]=255;
  }
  ctx.putImageData(img,0,0);return canvas;
 };
 makeCanvas(Uint8Array.from(atob(plate.ink),x=>x.charCodeAt(0)),$('engraving'));
 const rawA=FolioPress.engraving(model,data.pid,data.seed).pixels,imageA=makeCanvas(rawA);
 let rawB,imageB,right,focus,origin,step=0;
 const status=(trace,seed)=>trace?trace.steps+' 步｜種子 '+seed:'種子 '+seed;
 $('titleA').textContent=data.leftLabel;$('seedA').textContent=status(data.left,data.seed);
 function paint(){
  const box=C.cropBox(focus.x,focus.y);
  for(const [letter,image] of [['A',imageA],['B',imageB]]){
   const ctx=$('map'+letter).getContext('2d');ctx.drawImage(image,0,0);
   ctx.lineWidth=4;ctx.strokeStyle='#fff9da';ctx.strokeRect(box.x-.5,box.y-.5,box.w+1,box.h+1);
   ctx.lineWidth=2;ctx.strokeStyle='#903c2c';ctx.strokeRect(box.x-.5,box.y-.5,box.w+1,box.h+1);
   const zoom=$('zoom'+letter),dst=zoom.getContext('2d');dst.imageSmoothingEnabled=false;
   dst.drawImage(image,box.x,box.y,box.w,box.h,0,0,zoom.width,zoom.height);
  }
  $('posX').value=box.x+box.w/2;$('posY').value=box.y+box.h/2;
  const stats=C.stats(rawA,rawB,box);
  $('reading').textContent='範圍 x '+box.x+'–'+(box.x+box.w-1)+'、y '+box.y+'–'+(box.y+box.h-1)+'。框內平均墨量 A '+stats.a.toFixed(1)+' / B '+stats.b.toFixed(1)+'（0–255）。';
  const example=data.pid===22&&data.seed===654333766&&right.seed===2790530960&&box.x===74&&box.y===156;
  $('observation').textContent=example?'看左側捕囊。B 的左緣在 y=200 向左移了 11 像素，囊內也較深。兩張仍能沿相同的分岔找到探絲。':'兩側顯示相同原圖座標。可以沿著葉緣比位置，也可以把框移入葉片比較深淺。';
 }
 const maximum=()=>Math.max(data.left?.steps||0,right.steps);
 function renderStep(){
  $('scrub').max=maximum();$('scrub').value=step;$('step').textContent=step+' / '+maximum()+' 步';
  for(const [id,run] of [['A',data.left],['B',right]]){
   if(!run){$('state'+id).textContent=id+'　此印樣沒有可核對的動作序列。';continue;}
   const n=Math.min(step,run.steps),s=run.frames[n];
   $('state'+id).textContent=id+'　'+(n?'第 '+n+' 步，':'')+s.label+'。'+s.page+'・'+s.organ+'，'+s.needles+' 針、'+s.seeds+' 籽。'+(s.won?'已歸巢。':'');
  }
  $('prev').disabled=step===0;$('next').disabled=step===maximum();
 }
 function stop(){if(timer)clearInterval(timer);timer=0;$('start').textContent='播放走法';}
 function setRight(index){
  stop();right=data.choices[index];
  rawB=FolioPress.engraving(model,data.pid,right.seed).pixels;imageB=makeCanvas(rawB);
  const isExample=data.sample;
  $('titleB').textContent=isExample?'折返後採籽':'同株參考走法';$('seedB').textContent=status(right,right.seed);
  origin=C.initialFocus(data.pid,rawA,rawB);focus={...origin};
  paint();step=0;renderStep();
 }
 if(data.choices.length>1){
  $('choiceLabel').hidden=false;
  data.choices.forEach((r,i)=>{const o=document.createElement('option');o.value=i;o.textContent='第 '+data.level.id+' 關 · '+r.steps+' 步 / '+r.seed;$('choice').append(o);});
  $('choice').onchange=()=>setRight(Number($('choice').value));
 }
 function position(e,canvas){
  const bounds=canvas.getBoundingClientRect(),scale=Math.min(bounds.width/360,bounds.height/450);
  const x=(e.clientX-bounds.left-(bounds.width-360*scale)/2)/scale,y=(e.clientY-bounds.top-(bounds.height-450*scale)/2)/scale;
  if(x<0||x>360||y<0||y>450)return;
  focus={x,y};cancelAnimationFrame(animation);animation=requestAnimationFrame(paint);
 }
 for(const l of ['A','B']){
  const c=$('map'+l);
  c.addEventListener('pointerdown',e=>{position(e,c);if(e.pointerType==='mouse')c.setPointerCapture(e.pointerId);});
  c.addEventListener('pointermove',e=>{if(c.hasPointerCapture(e.pointerId))position(e,c);});
 }
 for(const id of ['posX','posY'])$(id).oninput=()=>{focus={x:+$('posX').value,y:+$('posY').value};paint();};
 $('reset').onclick=()=>{focus={...origin};paint();};
 $('prev').onclick=()=>{stop();step=Math.max(0,step-1);renderStep();};
 $('next').onclick=()=>{stop();step=Math.min(maximum(),step+1);renderStep();};
 $('scrub').oninput=()=>{stop();step=+$('scrub').value;renderStep();};
 $('start').onclick=()=>{
  if(timer){stop();return;}
  if(step===maximum()){step=0;renderStep();}
  $('start').textContent='暫停重播';
  timer=setInterval(()=>{step++;renderStep();if(step>=maximum())stop();},760);
 };
 window.addEventListener('pagehide',stop);
 setRight(0);
 for(const id of ['desk','controls','replay'])$(id).hidden=false;
}catch{clearInterval(timer);$('caption').textContent='這張刻版未能載入。請完整解壓縮後重開比較台，或回到印床重試。';}
})();
