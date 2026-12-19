(() => {
  'use strict';
  const key='folio-print-collection-v1', capacity=48;
  const names=['霧鈴草','折潮蕨','星縫蘭'];
  const $=id=>document.getElementById(id);
  const isSeed=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
  const isSpecies=n=>Number.isInteger(n)&&n>=1&&n<=3;
  const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&
    Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
  function origin(seed,species,level,daily,expedition){
    if(!isSeed(seed)||!isSpecies(species))return null;
    if(Number.isInteger(expedition)&&expedition>=1&&expedition<=16)return {seed,species,expedition};
    if(isDate(daily))return {seed,species,daily};
    if(Number.isInteger(level)&&level>=1&&level<=9)return {seed,species,level};
    return null;
  }
  function incomingOrigin(){
    const query=new URLSearchParams(location.search),raw=query.get('seed');
    return /^\d{1,10}$/.test(raw||'')?origin(Number(raw),Number(query.get('species')),Number(query.get('level')),query.get('daily'),Number(query.get('expedition'))):null;
  }
  function validEntry(item){
    if(!item||!isSeed(item.seed)||!isSpecies(item.species))return null;
    if(typeof item.thumb!=='string'||item.thumb.length>12000||!/^data:image\/png;base64,[a-z\d+/]+={0,2}$/i.test(item.thumb))return null;
    const o=item.origin;
    return {seed:item.seed,species:item.species,thumb:item.thumb,
      origin:o&&o.seed===item.seed?origin(o.seed,o.species,o.level,o.daily,o.expedition):null};
  }
  const same=(a,b)=>a.seed===b.seed&&a.species===b.species;
  function read(){
    const raw=localStorage.getItem(key);
    if(raw===null)return [];
    const items=JSON.parse(raw);
    if(!Array.isArray(items))throw Error('Invalid print collection');
    const unique=[];
    for(const rawItem of items){
      const item=validEntry(rawItem);
      if(item&&!unique.some(previous=>same(previous,item)))unique.push(item);
    }
    return unique;
  }
  let entries=[],persistent=true,current=null,routeOrigin=incomingOrigin();
  function memoryOnly(){
    persistent=false;
    $('shelf-storage').textContent='目前只能在這一頁暫存藏印。重新整理或離開後，這次的變更不會保留。';
  }
  function refresh(){
    if(persistent)try{entries=read()}catch{memoryOnly()}
  }
  function persist(){
    if(persistent)try{localStorage.setItem(key,JSON.stringify(entries))}catch{memoryOnly()}
  }
  function originLabel(origin){
    if(origin.expedition)return '裂頁遠征第 '+origin.expedition+' 關';
    return origin.daily?'每日 '+origin.daily:'第 '+origin.level+' 關';
  }
  function sourceLabel(item){
    if(!item.origin)return '自由試印';
    const mission=originLabel(item.origin);
    return mission+(item.species===item.origin.species?' · 通關藏印':' · 路線種子試印');
  }
  const rank=item=>item.origin?(item.species===item.origin.species?2:1):0;
  function make(tag,value){
    const el=document.createElement(tag);
    if(value!==undefined)el.textContent=value;
    return el;
  }
  function action(label,callback,style='outline'){
    const b=make('button',label);b.type='button';b.className=style;b.addEventListener('click',callback);return b;
  }
  function updateCollect(){
    const match=current&&entries.find(i=>same(i,current));
    const saved=!!match&&rank(match)>=rank(current);
    $('collect').disabled=!current||saved;
    $('collect').textContent=saved?'已收入印冊':match?'補記通關來源':'收入我的印冊';
  }
  function replay(item){
    routeOrigin=item.origin;
    $('back').textContent=routeOrigin?.expedition?'回到遠征':'回到修復台';
    $('back').href=routeOrigin?.expedition?'../expedition/index.html?mission='+routeOrigin.expedition:'../play/index.html?'+(routeOrigin?.daily?'daily='+routeOrigin.daily:'level='+(routeOrigin?.level||1));
    $('shelf-status').textContent='正在重現'+names[item.species-1]+'的收藏印樣。';
    document.dispatchEvent(new CustomEvent('foliostampreplay',{detail:{seed:item.seed,species:item.species}}));
  }
  function remove(item){
    refresh();entries=entries.filter(candidate=>!same(candidate,item));persist();render();
    $('shelf-status').textContent='已將'+names[item.species-1]+'的種子 '+item.seed+' 移出印冊。';
    const target=$('shelf-list').querySelector('button')||$('collect');
    if(!target.disabled)target.focus();
  }
  function render(){
    $('shelf-count').textContent=entries.length+' / '+capacity+' 枚';
    $('shelf-empty').hidden=entries.length>0;$('clear-shelf').hidden=!entries.length;
    const cells=entries.map(item=>{
      const name=names[item.species-1],cell=make('li'),img=make('img'),meta=make('div'),actions=make('div');
      img.src=item.thumb;img.alt=name+'的最終印樣';img.width=img.height=64;
      meta.append(make('strong',name),make('span',sourceLabel(item)),make('small','種子 '+item.seed));
      const open=action('重現',()=>replay(item)),drop=action('移出',()=>remove(item),'quiet');
      open.setAttribute('aria-label','重現'+name+'，種子 '+item.seed);drop.setAttribute('aria-label','移出'+name+'，種子 '+item.seed);
      actions.className='shelf-actions';actions.append(open,drop);cell.append(img,meta,actions);return cell;
    });
    $('shelf-list').replaceChildren(...cells);updateCollect();
    $('shelf-confirm').hidden=true;
  }
  $('collect').addEventListener('click',()=>{
    if(!current)return;
    refresh();
    const found=entries.findIndex(i=>same(i,current));
    if(found<0&&entries.length>=capacity){
      render();$('collect-status').textContent='印冊已滿。請先到「我的藏印」移出一枚，現有收藏都會保留。';return;
    }
    if(found<0)entries.unshift(current);
    else if(rank(current)>rank(entries[found]))entries[found]=current;
    persist();render();
    $('collect-status').textContent=(persistent?'已收入印冊。':'已暫存在此頁。')+sourceLabel(current)+' · '+names[current.species-1]+'。';
  });
  $('clear-shelf').addEventListener('click',()=>{$('shelf-confirm').hidden=false;$('cancel-clear').focus()});
  $('cancel-clear').addEventListener('click',()=>{$('shelf-confirm').hidden=true;$('clear-shelf').focus()});
  $('confirm-clear').addEventListener('click',()=>{
    entries=[];persist();render();$('shelf-status').textContent=persistent?'已清空這個瀏覽器的印冊。':'已清空本頁暫存的印冊。';
    $('shelf-title').setAttribute('tabindex','-1');$('shelf-title').focus();
  });
  document.addEventListener('foliostampbusy',()=>{current=null;updateCollect();$('collect-status').textContent=''});
  document.addEventListener('foliostampready',event=>{
    const value=event.detail;
    current=validEntry({...value,origin:routeOrigin?.seed===value.seed?routeOrigin:null});
    updateCollect();if(!current)return;
    $('collect-status').textContent=sourceLabel(current);
    $('intro').textContent=current.origin?'這枚種子來自'+originLabel(current.origin)+'的修復路線。'+names[current.origin.species-1]+'是該局的館藏物種。':'輸入自己的種子，讓三種植物從同一團噪聲開始生長。選一枚印樣，可以收入印冊或下載藏印卡。';
  });
  window.addEventListener('storage',event=>{if(persistent&&(event.key===key||event.key===null)){refresh();render()}});
  refresh();render();
})();
