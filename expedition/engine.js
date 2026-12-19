(function (root) {
  'use strict';
  const directions = [{key:'N',dx:0,dy:-1,zh:'北'},{key:'E',dx:1,dy:0,zh:'東'},{key:'S',dx:0,dy:1,zh:'南'},{key:'W',dx:-1,dy:0,zh:'西'}];
  function compile(def) {
    const cells=def.map.join(''), w=def.map[0].length, h=def.map.length;
    if(def.map.some(row=>row.length!==w)||/[^@*+!~dl.#]/.test(cells))throw Error('無效圖版');
    for(const symbol of ['@','*','+']) if(cells.split(symbol).length!==2)throw Error('缺少或重複地標 '+symbol);
    const bridges=new Map();
    for(let p=0;p<cells.length;p++)if(cells[p]==='!')bridges.set(p,1<<bridges.size);
    if(bridges.size>20)throw Error('紙橋過多');
    return {...def,cells,w,h,start:cells.indexOf('@'),shard:cells.indexOf('*'),pollen:cells.indexOf('+'),bridges};
  }
  const initial=map=>({p:map.start,broken:0,light:0,shard:false,pollen:false,won:false});
  const key=s=>[s.p,s.broken,s.light,+s.shard,+s.pollen].join(',');
  function adjacent(m,p,d) {
    const x=p%m.w+d.dx,y=Math.floor(p/m.w)+d.dy;
    return x<0||x>=m.w||y<0||y>=m.h?-1:y*m.w+x;
  }
  function obstacle(m,s,p,forbid=''){
    if(p<0||m.cells[p]==='#')return '紙壁擋住了去路';
    const tile=m.cells[p];
    if(tile==='!'&&(s.broken&m.bridges.get(p)))return '這座裂橋已經塌了';
    if(tile==='d'&&!s.light)return '夜孢需要一點燈火';
    if(forbid&&forbid.includes(tile))return '封路';
    return '';
  }
  function move(m,s,dir,forbid='') {
    const d=directions.find(v=>v.key===dir);
    if(s.won||!d)return null;
    const next=adjacent(m,s.p,d);
    if(obstacle(m,s,next,forbid))return null;
    const n={...s}, trail=[];
    let q=next;
    while(true){
      if(m.cells[n.p]==='!')n.broken|=m.bridges.get(n.p);
      n.p=q;trail.push(q);
      const tile=m.cells[q];
      if(tile==='l')n.light=2;
      if(tile==='d')n.light--;
      if(tile==='*')n.shard=true;
      if(tile==='+')n.pollen=true;
      if(q===m.start&&n.shard)n.won=true;
      if(tile!=='~')break;
      q=adjacent(m,q,d);
      if(obstacle(m,n,q,forbid))break;
    }
    return {state:n,trail};
  }
  function solve(m,s=initial(m),pollen=false,forbid='') {
    const queue=[{state:s,prev:-1,step:''}], seen=new Set([key(s)]);
    for(let i=0;i<queue.length;i++){
      const item=queue[i];
      if(item.state.won&&(!pollen||item.state.pollen)){
        let route='',pos=i;
        while(queue[pos].prev!==-1){route=queue[pos].step+route;pos=queue[pos].prev;}
        return route;
      }
      for(const d of directions){
        const a=move(m,item.state,d.key,forbid);
        if(!a)continue;
        const k=key(a.state);if(seen.has(k))continue;
        seen.add(k);queue.push({state:a.state,prev:i,step:d.key});
      }
    }
    return null;
  }
  function routeSeed(m,route){
    // Include the mission even when two routes happen to use identical directions.
    let hash=2166136261;
    for(const letter of 'rift:'+m.id+'|'+route){hash^=letter.charCodeAt(0);hash=Math.imul(hash,16777619);}
    return hash>>>0;
  }
  const api={routeSeed,directions,adjacent,obstacle,compile,initial,key,move,solve};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RiftEngine=api;
})(typeof window==='undefined'?globalThis:window);
