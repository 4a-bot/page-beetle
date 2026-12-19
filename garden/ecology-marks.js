(function(root){
'use strict';
const E=typeof module!=='undefined'&&module.exports?require('./engine.js'):root.GardenEngine;
const walk=a=>a==='cw'||a==='ccw';
const goals=new Map();
function add(species,level,title,goal,test,multi=false){goals.set(species,{species,level,title,goal,test,multi});}
add(13,40,"封蠟護巢","帶著種籽，固定在原稿巢口的蜂室，再從巢口走出去一次。",(l,s,a,t,token)=>a==='press'&&s.carry&&!s.p&&s.i===l.home?1:walk(a)&&token?9:0,true);
add(14,42,"滿杯滑渡","等採集處的原稿刻度對準逆行，再採籽滑走。",(l,s,a,t)=>a==='take'&&s.r[s.i]===2);
add(15,44,"逆翼著陸","帶籽翻頁，落到朝向逆行的器官。",(l,s,a,t)=>a==='cross'&&s.carry&&E.view(l,t)[t.p?'right':'left'][t.i]===2);
add(16,47,"雙色轉軸","在改稿攜籽翻回時，讓被交換的兩瓣分別是順行和逆行。",(l,s,a,t)=>a==='cross'&&s.carry&&s.p&&s.r[(s.i+1)%3]+s.r[(s.i+2)%3]===3);
add(17,48,"雙音歸縫","讓上次敲過的同一器官再次共鳴，一步轉回對縫。",(l,s,a,t)=>a==='turn'&&s.echo===s.i&&t.r[s.i]===0);
add(18,51,"半夢展葉","葉枕已合時，在改稿再次喚醒，不靠跨頁自己展開。",(l,s,a)=>a==='turn'&&s.p&&(s.flags&2));
add(19,53,"餘燼先行","抵達第一枚火籽時，讓針袋恰好空掉再採下。",(l,s,a,t)=>a==='take'&&!s.n&&s.charge===0);
add(20,55,"滿齒倒鋸","採籽時三處都留著順行或逆行，讓三片鋸葉一起反向。",(l,s,a,t)=>a==='take'&&s.r.every(v=>v!==0));
add(21,57,"膠中摘籽","讓自己先被樹脂黏住，在撥膠之前採下目標種籽。",(l,s,a,t)=>a==='take'&&(s.flags&4));
add(22,59,"巡絲驗收","隔葉吸籽後，先沿葉脈巡走兩步，再繼續採集；這兩步之間不要翻頁或使用工具。",(l,s,a,t,token)=>a==='take'&&s.i!==l.harvest[s.n].i?1:walk(a)&&token?token===2?9:2:0,true);
add(23,60,"由巢起索","從原稿巢口用採籽張緊的牽索進入改稿。",(l,s,a,t)=>a==='press'&&s.p!==t.p&&!s.p&&s.i===l.home);
add(24,63,"空手探根","空手時從改稿鑽回巢口，之後仍要完成採種和正式歸巢。",(l,s,a,t)=>a==='press'&&s.p&&!s.carry);
add(25,64,"滿潮上岸","趁滿潮帶著種籽，從改稿跨回原稿巢口。",(l,s,a,t)=>a==='cross'&&(s.flags&16)&&s.p&&s.carry&&s.i===l.home);
add(26,67,"換下巢釦","將原本鎖在巢口編號的器官，改扣到不同的器官。",(l,s,a,t)=>a==='press'&&s.lock===l.home&&s.i!==s.lock);
add(27,69,"三拍回旋","採籽後連續步行三次，每一步都順著雀花當時的節拍，中間不能翻頁或動工具。",(l,s,a,t,token)=>s.carry&&walk(a)?(token>=2?9:token+1):0,true);
add(28,70,"載瓶返根","在原稿巢口用瓶內舊稿，交換一套不同的全株刻度。",(l,s,a,t)=>a==='press'&&s.jar!=null&&s.r.some((v,i)=>v!==t.r[i])&&s.carry&&!s.p&&s.i===l.home);
add(29,72,"逆舟渡頁","從原稿召回早先泊在改稿的小舟，並在改稿靠岸。",(l,s,a,t)=>a==='press'&&!s.p&&s.boat>=3&&t.p);
add(30,75,"單弓卸弦","帶籽在原稿巢口收掉尚未觸發的弦。",(l,s,a)=>a==='press'&&s.aim!=null&&s.carry&&!s.p&&s.i===l.home);
const key='folio.habits.v4';
const alphabet=['take','home','cw','ccw','cross','turn','press'];
let memory={version:1,marks:{}};
function read(){
  try{
    const saved=JSON.parse(root.localStorage.getItem(key));
    if(saved?.version===1&&saved.marks&&typeof saved.marks==='object')memory={version:1,marks:{...memory.marks,...saved.marks}};
  }catch{}
  return memory;
}
const get=id=>goals.get(id)||null;
const earned=id=>Boolean(read().marks[id]);
function progress(l,before,a,after,token){
  if(token===9)return token;
  const g=get(l.species);
  if(!g||g.level!==l.id||l.partner)return 0;
  return g.multi?g.test(l,before,a,after,token):g.test(l,before,a,after)?9:0;
}
function check(l,route){
  if(!get(l.species)||get(l.species).level!==l.id||l.partner)return false;
  let state=E.initial(l),token=0;
  for(const a of route){
    const after=E.apply(l,state,a);
    if(after===state)return false;
    token=progress(l,state,a,after,token);state=after;
  }
  return state.won&&token===9;
}
// Keep an importable witness even for a long meandering route by removing exact loops.
function proof(l,route){
  let state=E.initial(l),token=0;
  const identity=(s,n)=>[E.key(s),s.charge,n].join('/');
  const states=[identity(state,token)],known=new Map([[states[0],0]]),digits=[];
  for(const a of route){
    const after=E.apply(l,state,a);
    token=progress(l,state,a,after,token);state=after;
    const id=identity(state,token);
    if(known.has(id)){
      const last=known.get(id);
      while(states.length>last+1)known.delete(states.pop());
      digits.length=last;
    }else{
      known.set(id,states.length);states.push(id);digits.push(String(alphabet.indexOf(a)));
    }
  }
  return digits.join('');
}
function award(l,route){
  if(!check(l,route))return false;
  const current=read(),old=current.marks[l.species];
  if(!old||route.length<old.moves){
    current.marks[l.species]={level:l.id,moves:route.length,proof:proof(l,route)};
    try{root.localStorage.setItem(key,JSON.stringify(current));}catch{}
  }
  return true;
}
function mount(node){
  if(!node)return null;
  const p=node.ownerDocument.createElement('p');
  p.className='habit-line';node.after(p);return p;
}
function offer(node,l,trail){
  let line=node?.nextElementSibling;if(!line?.classList.contains('habit-line'))line=mount(node);
  if(!line)return;
  const g=get(l.species);line.hidden=!g||Boolean(trail)||Boolean(l.partner);
  if(line.hidden)return;
  line.replaceChildren();
  const earnedLabel=earned(l.species)?'已收錄':'待觀察';
  const title='習性章「'+g.title+'」 · '+earnedLabel+'。';
  line.append(title+g.goal);
  if(l.id!==g.level){
    const a=line.ownerDocument.createElement('a');
    a.href='?level='+g.level;a.textContent='到第 '+g.level+' 關觀察';line.append(' ',a);
  }
}
function result(node,l,route,trail){
  let line=node?.nextElementSibling;if(!line?.classList.contains('habit-line'))line=mount(node);
  if(!line)return;
  const g=get(l.species);line.hidden=!g||Boolean(trail)||Boolean(l.partner);
  if(line.hidden)return;
  line.replaceChildren();
  if(l.id===g.level&&award(l,route)){line.textContent='習性章「'+g.title+'」已收入標本櫃。';return;}
  const title=earned(l.species)?'已收錄習性章「'+g.title+'」。':'還可挑戰習性章「'+g.title+'」。';
  line.append(title+g.goal+' ');
  const a=line.ownerDocument.createElement('a');
  a.href='?level='+g.level+'&fresh=1';a.textContent='重訪第 '+g.level+' 關';line.append(a);
}
function encodeMarks(){
  return Object.entries(read().marks).filter(([id,m])=>get(Number(id))&&typeof m.proof==='string')
    .map(([id,m])=>id+'-'+m.proof).join('.');
}
function importMarks(encoded,book){
  if(!book||!encoded||encoded.length>16000)return;
  for(const part of encoded.split('.').slice(0,18)){
    const match=/^(\d{2})-([0-6]{1,800})$/.exec(part);if(!match)continue;
    const g=get(Number(match[1]));
    if(!g||earned(g.species))continue;
    const l=book.levels.find(v=>v.id===g.level);
    if(l)award(l,[...match[2]].map(ch=>alphabet[Number(ch)]));
  }
}
// Some browsers isolate localStorage by file path. Only game/cabinet file links carry marks;
// every imported witness is replayed on the original fixed puzzle before being recorded.
if(root.location?.protocol==='file:'&&root.document){
  const url=new URL(root.location.href);
  const onGarden=/\/garden\/index\.html$/i.test(url.pathname);
  const counterpart=new URL(onGarden?'../index.html':'garden/index.html',url);
  const encoded=url.searchParams.get('marks');
  if(encoded){
    importMarks(encoded,root.GardenBook);url.searchParams.delete('marks');
    try{root.history.replaceState(null,'',url);}catch{}
  }
  root.document.addEventListener('click',event=>{
    const anchor=event.target?.closest?.('a[href]');if(!anchor)return;
    const dest=new URL(anchor.href,url);
    if(dest.protocol!=='file:'||dest.pathname!==counterpart.pathname)return;
    const marks=encodeMarks();
    if(marks){dest.searchParams.set('marks',marks);anchor.href=dest.href;}
  },{capture:true});
}
const api={get,earned,progress,check,award,offer,result,encodeMarks,importMarks};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FolioHabits=api;
})(typeof globalThis==='undefined'?this:globalThis);
