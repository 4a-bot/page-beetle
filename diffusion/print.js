(() => {
  'use strict';
  const $=id=>document.getElementById(id), buttons=[...document.querySelectorAll('#prints button')];
  const names=['霧鈴草','折潮蕨','星縫蘭'], codes=['FH-001','FH-002','FH-003'];
  const fields=['下垂的鈴形花冠','排列在葉背的孢子囊群','星狀花被與唇瓣'];
  const ink=[43,64,56], paper=[242,237,219], args=new URLSearchParams(location.search);
  function parseSeed(raw) {
    return typeof raw==='string' && /^\d{1,10}$/.test(raw) && Number(raw)<=0xffffffff ? Number(raw) : null;
  }
  const incoming=parseSeed(args.get('seed')), target=/^[1-3]$/.test(args.get('species')||'')?Number(args.get('species'))-1:0;
  const level=/^[1-9]$/.test(args.get('level')||'')?args.get('level'):null;
  const daily=/^\d{4}-\d{2}-\d{2}$/.test(args.get('daily')||'')?args.get('daily'):null;
  const expedition=Number(args.get('expedition'));
  if(Number.isInteger(expedition)&&expedition>=1&&expedition<=16){
    $('back').href='../expedition/index.html?mission='+expedition;
    $('back').textContent='回到遠征';
  }else if(daily||level) $('back').href='../play/index.html?'+(daily?'daily='+daily:'level='+level);
  if(incoming!==null&&/^[1-3]$/.test(args.get('species')||'')&&(level||daily)){
    $('intro').textContent='這條修復路線留下了一個種子。'+names[target]+'是本局的館藏。從相同噪聲出發，另外兩株會長成別的輪廓。';
  }

  let current=null, frames=null, selected=target, timer=null, job=0, models;
  try{models=FolioStamp.readWeights(globalThis.FolioStampWeights);}
  catch(error){$('status').textContent='模型無法載入。請完整解壓縮遊戲，並與 weights.js 和 sampler.js 放在同一目錄。';$('generate').querySelectorAll('button,input').forEach(e=>e.disabled=true);return;}

  function stop(){if(timer!==null)clearInterval(timer);timer=null;$('play').textContent='播放去噪';$('play').setAttribute('aria-pressed','false');}
  function drawTile(canvas,values){
    const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(32,32);
    for(let p=0;p<values.length;p++){
      const shade=Math.max(0,Math.min(1,(1+values[p])/2));
      for(let c=0;c<3;c++)pixels.data[p*4+c]=Math.floor(paper[c]+shade*(ink[c]-paper[c]));
      pixels.data[p*4+3]=255;
    }
    ctx.putImageData(pixels,0,0);
  }
  function paint(){
    if(!frames)return;
    const done=Number($('stage').value),t=FolioStamp.steps-done;
    $('time').textContent=done+' / '+FolioStamp.steps;
    $('stage').setAttribute('aria-valuetext','已去噪 '+done+' 步，剩餘 '+t+' 步');
    buttons.forEach((button,k)=>{
      drawTile(button.querySelector('canvas'),frames[k][t]);
      button.setAttribute('aria-pressed',String(k===selected));
    });
    $('selected').textContent=names[selected]+' · 種子 '+current;
  }
  function setBusy(busy){
    $('save').setAttribute('aria-disabled',String(busy));
    if(busy){$('save').removeAttribute('href');$('stamp-card').hidden=true;document.dispatchEvent(new Event('foliostampbusy'));}
    $('play').disabled=busy;$('stage').disabled=busy;
    $('prints').setAttribute('aria-busy',String(busy));
  }
  async function generate(value){
    const seed=parseSeed(value);
    if(seed===null){
      $('status').textContent='請輸入 0 至 4294967295 的整數。';$('seed').focus();return;
    }
    stop();const ticket=++job;
    setBusy(true);$('status').textContent='正在本機運算三種植物的印樣。';
    const iterator=FolioStamp.infer(models,seed);
    try{
      for(let next=iterator.next(); !next.done; ){
        // Bound each task so touch input can interrupt an older generation.
        for(let j=0;j<4&&!next.done;j++)next=iterator.next();
        if(!next.done)await new Promise(resolve=>setTimeout(resolve,0));
        if(ticket!==job)return;
        if(next.done){
          frames=next.value;current=seed;$('stage').value=String(FolioStamp.steps);
          $('status').textContent='種子 '+seed+' 已完成本機推論。拖回起點，可以比較三株共用的噪聲。';
          paint();setBusy(false);prepareCard();break;
        }
      }
    }catch(error){if(ticket===job){setBusy(true);$('status').textContent='這次生成中斷。可再按一次「生成印樣」。';}}
  }
  $('generate').addEventListener('submit',event=>{event.preventDefault();generate($('seed').value.trim());});
  $('random').addEventListener('click',()=>{const n=crypto.getRandomValues(new Uint32Array(1))[0];$('seed').value=String(n);generate($('seed').value);});
  $('stage').addEventListener('input',()=>{stop();paint()});
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{selected=i;paint();if($('save').getAttribute('aria-disabled')==='false')prepareCard()}));
  $('play').addEventListener('click',()=>{
    if(timer!==null){stop();return;}
    if(Number($('stage').value)===FolioStamp.steps)$('stage').value='0';
    paint();$('play').textContent='暫停';$('play').setAttribute('aria-pressed','true');
    timer=setInterval(()=>{const step=Number($('stage').value)+1;$('stage').value=String(step);paint();if(step===FolioStamp.steps)stop();},120);
  });
  function prepareCard(){
    if(!frames)return;
    const card=document.createElement('canvas');card.width=720;card.height=912;
    const ctx=card.getContext('2d'),tile=document.createElement('canvas');tile.width=tile.height=32;
    drawTile(tile,frames[selected][0]);ctx.fillStyle='#f5f1e4';ctx.fillRect(0,0,720,912);
    ctx.strokeStyle='#8d9485';ctx.lineWidth=2;ctx.strokeRect(24,24,672,864);
    ctx.fillStyle='#6a5947';ctx.font='24px serif';ctx.fillText('不存在植物的標本館',50,76);
    ctx.font='24px Georgia,serif';ctx.textAlign='right';ctx.fillText(codes[selected],666,76);ctx.textAlign='left';
    ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,56,104,608,608);
    ctx.fillStyle='#203c31';ctx.font='bold 53px serif';ctx.fillText(names[selected],53,779);
    ctx.fillStyle='#556154';ctx.font='23px sans-serif';ctx.fillText(fields[selected],55,822);
    ctx.font='21px Georgia,serif';ctx.fillText('32 × 32  /  DDPM 40  /  SEED '+current,55,861);
    const png=card.toDataURL('image/png'),link=$('save'),preview=$('stamp-card');
    link.href=png;link.download=codes[selected]+'-seed-'+current+'.png';
    preview.src=png;preview.alt=names[selected]+' · 種子 '+current+' 的 720 × 912 藏印卡';preview.hidden=false;
    document.dispatchEvent(new CustomEvent('foliostampready',{detail:{seed:current,species:selected+1,thumb:tile.toDataURL('image/png')}}));
  }
  document.addEventListener('foliostampreplay',event=>{
    const {seed,species}=event.detail;
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![1,2,3].includes(species))return;
    selected=species-1;$('seed').value=String(seed);generate(String(seed));
    $('generate').scrollIntoView({block:'start'});$('seed').focus({preventScroll:true});
  });
  $('save').addEventListener('click',()=>{
    if($('save').hasAttribute('href'))$('print-preview').open=true;
  });
  $('seed').value=String(incoming===null?20261201:incoming);generate($('seed').value);
})();
