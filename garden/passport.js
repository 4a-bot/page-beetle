/* A local-file handoff between the greenhouse and the island herbarium. */
(function(root){
'use strict';
const common=typeof module!=='undefined'&&module.exports;
const book=common?require('./levels.js'):root.GardenBook;
const engine=common?require('./engine.js'):root.GardenEngine;
if(!book||!engine)return;
const actions=['cw','ccw','cross','turn','press','take','home'];
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const passportKey='folio.garden.passport.v4',campaignKey='folio.garden.v3';
const envelopeLimit=4200,entryLimit=900;
let inMemory={};
function readObject(storage,key){
  try{const value=JSON.parse(storage.getItem(key));return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}
}
function defaultStorage(){try{return root.localStorage;}catch{return null;}}
function readRows(storage){
  const disk=readObject(storage,passportKey);
  if(disk.version===1&&disk.rows)inMemory={...inMemory,...disk.rows};
  return inMemory;
}
function writeRows(storage,rows){
  inMemory=rows;try{storage.setItem(passportKey,JSON.stringify({version:1,rows}));}catch{}
}
function pack(route){
  let out='';
  for(let i=0;i<route.length;i+=2){
    const a=actions.indexOf(route[i]),b=i+1<route.length?actions.indexOf(route[i+1]):7;
    if(a<0||b<0)return '';
    out+=letters[a*8+b];
  }
  return out;
}
function unpack(code){
  if(!code||code.length>entryLimit)return null;
  const route=[];
  for(let i=0;i<code.length;i++){
    const n=letters.indexOf(code[i]),a=n>>3,b=n&7;
    if(n<0||a>6||b===7&&i!==code.length-1)return null;
    route.push(actions[a]);if(b<7)route.push(actions[b]);
  }
  return route;
}
function replay(level,route){
  let state=engine.initial(level);
  for(const a of route){
    const after=engine.apply(level,state,a);if(after===state)return false;state=after;
  }
  return state.won;
}
function skipReturnedLoops(level,route){
  let state=engine.initial(level);
  const position=s=>engine.key(s)+'/'+s.charge;
  const seen=new Map([[position(state),0]]),states=[position(state)],out=[];
  for(const a of route){
    state=engine.apply(level,state,a);
    const k=position(state);
    if(seen.has(k)){
      const previous=seen.get(k);
      while(states.length>previous+1)seen.delete(states.pop());
      out.length=previous;
    }else{
      out.push(a);states.push(k);seen.set(k,out.length);
    }
  }
  return out;
}
function save(level,route,mode,storage,existing){
  let proof=pack(route);
  if(proof.length>entryLimit){proof=pack(skipReturnedLoops(level,route));mode='c';}
  if(!proof||proof.length>entryLimit)return false;
  const rows=existing||readRows(storage),old=rows[level.id];
  // Exact input traces may update a best score. Loop-reduced witnesses only stamp collection.
  const replace=!old||(mode==='e'&&old.mode!=='e')||
    (old.mode===mode&&route.length<old.moves);
  rows[level.id]=replace?{mode,proof,moves:route.length,at:Date.now()}:{...old,at:Date.now()};
  writeRows(storage,rows);return true;
}
function capture(id,route,storage=defaultStorage()){
  const l=book.levels.find(item=>item.id===id);
  if(!l||!Array.isArray(route)||!replay(l,route))return false;
  return save(l,route,'e',storage);
}
function stamp(storage,id,moves){
  const disk=readObject(storage,campaignKey);
  // Unknown future save formats are left intact.
  if(disk.version&&disk.version!==1)return;
  const data={version:1,last:1,...disk,completed:{...(disk.completed||{})},verified:{...(disk.verified||{})}};
  data.verified[id]=true;
  if(moves!=null)data.completed[id]=Math.min(Number(data.completed[id])||Infinity,moves);
  try{storage.setItem(campaignKey,JSON.stringify(data));}catch{}
}
function encode(storage=defaultStorage()){
  const rows=readRows(storage);
  const ordered=book.levels.filter(l=>rows[l.id]?.proof).sort((a,b)=>rows[b.id].at-rows[a.id].at);
  const first=[],others=[],species=new Set();
  for(const level of ordered){
    if(!level.partner&&!species.has(level.species)){first.push(level);species.add(level.species);}
    else others.push(level);
  }
  // Most recent witnesses have priority, then one per species, then additional editions.
  const schedule=[...new Set([ordered[0],...first,...others].filter(Boolean))];
  let envelope='';
  for(const l of schedule){
    const data=rows[l.id],part=l.id+'~'+data.mode+data.proof;
    if(envelope.length+part.length+1<=envelopeLimit)envelope+=(envelope?'.':'')+part;
  }
  return envelope;
}
function accept(envelope,storage=defaultStorage()){
  if(typeof envelope!=='string'||!envelope||envelope.length>envelopeLimit)return 0;
  let count=0;
  const rows=readRows(storage),seen=new Set();
  for(const item of envelope.split('.').slice(0,book.levels.length)){
    const m=/^(\d{1,3})~([ec])([A-Za-z0-9_-]+)$/.exec(item);if(!m)continue;
    const l=book.levels.find(x=>x.id===Number(m[1])),route=unpack(m[3]);
    if(!l||seen.has(l.id)||!route||!replay(l,route))continue;
    seen.add(l.id);
    const old=rows[l.id];
    if(!old||old.proof!==m[3]||old.mode!==m[2])save(l,route,m[2],storage,rows);
    stamp(storage,l.id,m[2]==='e'?route.length:null);count++;
  }
  return count;
}
if(root.location?.protocol==='file:'&&root.document){
  const url=new URL(root.location.href),inGarden=/\/garden\/index\.html$/i.test(url.pathname);
  const counterpart=new URL(inGarden?'../index.html':'garden/index.html',url);
  const transiting=url.searchParams.get('gardenPass');
  if(transiting){
    accept(transiting);url.searchParams.delete('gardenPass');
    try{root.history.replaceState(null,'',url);}catch{}
  }
  root.document.addEventListener('click',event=>{
    const anchor=event.target?.closest?.('a[href]');if(!anchor)return;
    const dest=new URL(anchor.href,url);
    if(dest.protocol!=='file:'||dest.pathname!==counterpart.pathname)return;
    const data=encode();
    if(data)dest.searchParams.set('gardenPass',data);else dest.searchParams.delete('gardenPass');
    anchor.href=dest.href;
  },{capture:true});
}
const api={capture,encode,accept};
if(common)module.exports=api;else root.FolioGardenPassport=api;
})(typeof globalThis==='undefined'?this:globalThis);
