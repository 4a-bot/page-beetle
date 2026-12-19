(function (root) {
  'use strict';
  const key='folio.observation.active.v1', schema='folio-observation/1';
  function make(storage, clock, newId) {
    let data=null, saved=null, base=0, from=0, level=null, attempt=0, step=0, path=[], species=null;
    let savedOK=!!storage;
    try {
      const raw=JSON.parse(storage?.getItem(key)||'null');
      if(raw?.data?.schema===schema && Array.isArray(raw.data.events) && raw.data.session_id && Array.isArray(raw.path)) saved=raw;
    } catch { savedOK=false; }
    const active=()=>data?.status==='active';
    const now=()=>Math.max(0,base+Math.round(clock()-from));
    function persist(){
      if(!data)return;
      try {
        if(!storage)throw Error();
        storage.setItem(key,JSON.stringify({data,level,species,attempt,step,path,elapsed:now()}));savedOK=true;
      } catch {savedOK=false;}
    }
    function event(type, details={}) {
      const row={seq:data.events.length+1,t_ms:now(),type,level,attempt,step,...details};
      data.events.push(row);return row;
    }
    function start(){
      data={schema,session_id:newId(),status:'active',anchor_won:false,second_level:null,second_won:false,transfer_won_level:null,followup:null,events:[]};
      saved=null;level=null;attempt=0;step=0;path=[];base=0;from=clock();event('consent');persist();
    }
    function resume(){
      if(!saved)return null;
      ({data,level,species,attempt,step,path}=saved);from=clock();base=Math.max(0,saved.elapsed||0,data.events.at(-1)?.t_ms||0);saved=null;
      if(active()){event('resume');persist();}
      return {level,path:[...path]};
    }
    function enter(id,route,reason,plant) {
      if(!active())return;
      level=id;species=plant;attempt++;step=route.length;path=[...route];
      event('level_start',{reason,species,initial_steps:step});persist();
    }
    function choose(id,source,plant){
      if(!active())return;
      const eligible=data.anchor_won&&plant!==7;
      if(eligible&&!data.second_level)data.second_level=id;
      event('plant_choice',{chosen_level:id,from:source,after_anchor:eligible});persist();
    }
    function summary(s){return {page:s.p,organ:s.i,seeds:s.n,needles:s.charge,won:!!s.won};}
    function action(id,s,n){
      if(!active())return;
      path.push(id);step=n;event('action',{action:id,after:summary(s)});
      if(s.won){
        if(level===19)data.anchor_won=true;
        else if(data.anchor_won && species!==7){
          data.transfer_won_level??=level;
          if(level===data.second_level)data.second_won=true;
        }
        event('win',{seeds:s.n,needles:s.charge});
      }
      persist();
    }
    function undo(id,s,n){
      if(active()){path.pop();step=n;event('undo',{action:id,after:summary(s)});persist();}
    }
    function help(kind){ if(active()){event('help',{kind});persist();} }
    function prediction(by,target_action,claim,reported_step){
      if(!active()||data.events.some(e=>e.type==='prediction'&&e.attempt===attempt))return false;
      event('prediction',{by,target_action,claim,reported_step});persist();return true;
    }
    function stop(choice){
      if(!active())return;
      if(choice){data.followup=choice;event('next_choice',{choice});}
      data.status=data.transfer_won_level?'completed':'stopped';
      event('stop',{reason:choice||'manual',transfer_completed:!!data.transfer_won_level});persist();
    }
    function leave(){if(active()){event('page_leave');persist();}}
    function note(type){if(active()){event(type);persist();}}
    const snapshot=()=>data?JSON.stringify(data,null,2):null;
    function exportData(){note('export');return snapshot();}
    return {start,resume,enter,choose,action,undo,help,prediction,stop,leave,snapshot,active,note,exportData,
      get data(){return data;},get hasSaved(){return !!saved;},get stored(){return savedOK;},
      get predicted(){return data?.events.some(e=>e.type==='prediction'&&e.attempt===attempt);}};
  }
  const api={make,schema};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FolioObservation=api;
})(globalThis);
