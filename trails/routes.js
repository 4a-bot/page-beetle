(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const cases=node?require('./cases.js'):root.FolioTrailCases;
const book=node?require('../garden/levels.js'):root.GardenBook;
const engine=node?require('../garden/engine.js'):root.GardenEngine;
const actions=['cw','ccw','cross','turn','press','take','home'];
const byGroup=new Map();
for(const specimen of cases){
  const key=specimen.group+':'+specimen.level.species,group=byGroup.get(key)||[];
  group.push(specimen);byGroup.set(key,group);
}
const dayMs=86400000, fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'});
function today(date=new Date()){return fmt.format(date);}
function validDate(s){
  if(!/^\d{4}-\d\d-\d\d$/.test(s))return false;
  const t=Date.parse(s+'T00:00:00Z');
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s;
}
function shift(s,n){return new Date(Date.parse(s+'T00:00:00Z')+n*dayMs).toISOString().slice(0,10);}
function hash(s){let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return h>>>0;}
function draft(mode,seed,focus=0){
  if(mode!=='daily'&&mode!=='wild')return null;
  if(mode==='daily'&&!validDate(seed)||mode==='wild'&&!/^[A-Z0-9]{4,8}$/.test(seed))return null;
  focus=mode==='wild'&&Number.isInteger(focus)&&focus>=0&&focus<=book.species.length?focus:0;
  return {v:1,mode,seed,focus,choices:[],logs:[]};
}
const identity=r=>[r.mode,r.seed,r.focus].join('.');
const signature=r=>identity(r)+'/'+r.choices.map(c=>c.slot+(c.loan?'p':'')).join('.');
function candidates(run,stage){
  if(!run||!Number.isInteger(stage)||stage<0||stage>2)return [];
  const n=book.species.length, at=run.mode==='daily'?Math.floor(Date.parse(run.seed+'T00:00:00Z')/dayMs):hash(run.seed);
  const picked=run.focus||((at%n+n)%n)+1;
  // The species encountered on the previous leg becomes the familiar paper of
  // the next shelter. This makes a wild fork affect the subsequent itinerary.
  const prior=stage&&run.choices[stage-1]?selected(run,stage-1):null;
  const familiar=prior?(prior.specimen.level.partner||prior.specimen.level.species):picked;
  const path=run.mode==='daily'?'':run.choices.slice(0,stage).map(c=>c.slot).join('');
  const h=hash('field-v1|'+identity(run)+'|'+stage+'|'+path);
  const choose=(g,sp,salt,branch)=>{
    const arr=byGroup.get(g+':'+sp)||[];
    if(!arr.length)throw Error('缺少採集圖版 '+g+'/'+sp);
    const round=Math.floor(at/n);
    const dailyIndex=(Math.floor(round/Math.pow(arr.length,stage))+hash('season|'+picked+'|'+stage))%arr.length;
    const index=run.mode==='daily'?((dailyIndex+arr.length)%arr.length):hash(h+'|'+salt)%arr.length;
    return {specimen:arr[index],branch};
  };
  if(run.mode==='daily'){
    if(stage===0)return [choose(0,picked,1,'辨種')];
    if(stage===1)return [choose(2,picked,2,'嫁接')];
    return [choose(3,familiar,3,'回航')];
  }
  const other=(familiar-1+1+hash(h+'|岔路')%(n-1))%n+1;
  return [choose(stage===0?0:1,familiar,2,'補給林'),choose(stage===2?3:2,stage===0?familiar:other,3,'風切嶺')];
}
function selected(r,k){const c=r.choices[k];return c?candidates(r,k)[c.slot]:null;}
function reserve(r,k){
  let needles=0;
  for(let i=0;i<k&&r.logs[i];i++){
    const ch=r.choices[i];needles=Math.min(2,needles-(ch.loan?1:0)+(ch.slot===0&&r.mode==='wild'?1:0));
  }
  return needles;
}
function choose(run,k,slot,loan){
  if(k>run.logs.length||!candidates(run,k)[slot]||!Number.isInteger(slot))return false;
  if(run.logs[k])return run.choices[k]?.slot===slot&&run.choices[k]?.loan===Boolean(loan);
  if(loan&&(run.mode!=='wild'||reserve(run,k)<1))return false;
  run.choices[k]={slot,loan:Boolean(loan)};run.choices.length=k+1;
  return true;
}
function levelAt(r,k){
  const picked=selected(r,k);
  if(!picked)return null;
  const c=picked.specimen, loan=r.choices[k].loan;
  return {...c.level,cost:c.level.cost+(loan?1:0),par:loan?c.extraPar:c.level.par,
    name:(r.mode==='daily'?'節候郵路':'野外採集')+'・第'+(k+1)+'站 '+picked.branch};
}
const encodePath=route=>route.map(s=>actions.indexOf(s)).join('');
function evaluate(r,k,path,hint,requireWin=true){
  const l=levelAt(r,k);if(!l||typeof path!=='string'||path.length>2400||!/^[0-6]*$/.test(path))return null;
  let state=engine.initial(l),spent=0;
  for(const ch of path){
    const next=engine.apply(l,state,actions[Number(ch)]);
    if(next===state)return null;
    spent+=Math.max(0,state.charge-next.charge);state=next;
  }
  if(requireWin&&!state.won)return null;
  return {path,hint:hint===true,steps:path.length,spent,won:state.won,cross:[...path].filter(ch=>ch==='2').length,par:l.par};
}
function record(r,k,path,hint){
  if(k>r.logs.length||!r.choices[k])return false;
  const result=evaluate(r,k,path,hint);if(!result)return false;
  // Keep the best single completed performance; optional medals have their
  // own accumulated flags, so improving moves never erases a no-hint medal.
  const prev=r.logs[k],best=!prev||result.steps<prev.steps||result.steps===prev.steps&&(result.spent<prev.spent||result.spent===prev.spent&&prev.hint&&!result.hint)?result:prev;
  r.logs[k]={...best,clearPrint:!!prev?.clearPrint||!result.hint,needleBest:Math.min(prev?.needleBest??Infinity,result.spent)};
  return true;
}
function pollen(r,k){const x=r.logs[k];return x?(r.mode==='wild'&&r.choices[k].slot?4:2)+Number(x.steps<=x.par)+Number(x.clearPrint):0;}
function fingerprint(r){return r.logs.map(l=>l.steps+'/'+l.needleBest+(l.clearPrint?'*':'')).join(' · ');}
function portable(r){
  return {m:r.mode==='daily'?'d':'w',s:r.seed,f:r.focus,c:r.choices.map(c=>c.slot+(c.loan?2:0)),l:r.logs.map(x=>[x.path,+x.hint,+x.clearPrint,x.needleBest])};
}
function recover(raw){
  if(!raw||!Array.isArray(raw.c)||!Array.isArray(raw.l)||raw.c.length>3||raw.l.length>raw.c.length)return null;
  const r=draft(raw.m==='d'?'daily':raw.m==='w'?'wild':'',raw.s,raw.f);
  if(!r)return null;
  for(let i=0;i<raw.c.length;i++){
    const ch=raw.c[i];if(!Number.isInteger(ch)||ch<0||ch>3||!choose(r,i,ch%2,ch>=2))return null;
    const log=raw.l[i];if(log==null)continue;
    if(!Array.isArray(log)||!record(r,i,log[0],log[1]===1))return null;
    if(log[2]===1)r.logs[i].clearPrint=true;
    if(Number.isInteger(log[3])&&log[3]>=0&&log[3]<=r.logs[i].spent)r.logs[i].needleBest=log[3];
  }
  return r;
}
function pack(r){return JSON.stringify(portable(r));}
function unpack(s){try{return typeof s==='string'&&s.length<22000?recover(JSON.parse(s)):null;}catch{return null;}}
const ledgerKey='folio.fieldpost.v1';
function data(storage){
  const blank={routes:{},albums:{},wildBests:{}};
  const x=JSON.parse(storage.getItem(ledgerKey));return x?.routes&&x.albums&&x.wildBests?x:blank;
}
function mergeMarks(r,old){
  if(!old||identity(r)!==identity(old))return;
  for(let k=0;k<Math.min(r.logs.length,old.logs.length);k++){
    if(r.choices[k].slot!==old.choices[k].slot||r.choices[k].loan!==old.choices[k].loan)break;
    const x=old.logs[k];record(r,k,x.path,x.hint);r.logs[k].clearPrint=r.logs[k].clearPrint||x.clearPrint;
    r.logs[k].needleBest=Math.min(r.logs[k].needleBest,x.needleBest);
  }
}
function persistRun(r,storage,reset=false){
  const mem=data(storage),key=identity(r),old=recover(mem.routes[key]);
  if(old&&!reset){
    mergeMarks(r,old);
    const compatible=r.choices.every((x,i)=>old.choices[i]?.slot===x.slot&&old.choices[i]?.loan===x.loan);
    if(compatible&&old.logs.length>r.logs.length){mergeMarks(old,r);r.choices=old.choices;r.logs=old.logs;}
  }
  mem.routes[key]=portable(r);
  if(r.mode==='wild')mem.lastWild=key;
  if(r.logs.length===3){
    const amount=r.logs.reduce((v,x,i)=>v+pollen(r,i),0),steps=r.logs.reduce((v,x)=>v+x.steps,0);
    if(r.mode==='daily')mem.albums[r.seed]={pollen:amount,steps,sign:fingerprint(r)};
    else{
      const k=signature(r),prev=mem.wildBests[k];
      if(!prev||amount>prev.pollen||amount===prev.pollen&&steps<prev.steps)
        mem.wildBests[k]={pollen:amount,steps,seed:r.seed,focus:r.focus,choices:r.choices.map(c=>c.slot)};
    }
  }
  storage.setItem(ledgerKey,JSON.stringify(mem));return mem;
}
const api={today,validDate,shift,hash,draft,identity,signature,candidates,selected,choose,reserve,levelAt,
  evaluate,record,encodePath,pollen,fingerprint,portable,recover,pack,unpack,data,persistRun,mergeMarks};
if(node)module.exports=api;else root.FolioTrails=api;
})(globalThis);
