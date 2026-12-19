/* Folio Return. Game rules operate entirely in botanical plate coordinates. */
(function (global) {
  'use strict';

  const parts = [
    ['root','根頸',301,370,333,376],
    ['joint','下莖節',294,288,322,320],
    ['leaf','左葉柄',227,264,279,263],
    ['tip','左葉尖',145,220,194,225],
    ['fork','上莖節',310,186,332,222],
    ['flower','鈴花',348,97,361,132],
    ['upper','上斷口',421,145,434,180],
    ['lower','下斷口',421,275,473,274]
  ];
  const nodes = [0,1].map(page=>parts.map(([id,label,x0,y0,x1,y1])=>({
    id,label,x:page===0?x0:x1,y:page===0?y0:y1
  })));
  const anchors = [
    {id:'flower',label:'鈴花',seam:'upper'},
    {id:'leaf',label:'葉柄',seam:'lower'}
  ];
  const seams = ['upper','lower'];
  const stem = ['joint','fork'];
  const branch = (from,to,kind='fixed')=>({from,to,kind});
  const home = {page:0,node:'root'};
  const bead = {page:1,node:'flower'};
  const levels = [
    {
      title:'初夜借花',subtitle:'看見同一朵花的兩個位置',
      goal:'把林下鈴花的墨珠帶回山谷根頸。',
      note:'山谷花梗上有整段活墨，林下的花梗卻是空白。林下上斷口有一座轉印台。',
      start:home,bead,living:['fork','flower'],initialInk:0,stations:[{page:1,node:'upper'}],
      paths:[
        [branch('root','joint'),branch('joint','leaf'),branch('leaf','tip'),branch('joint','fork'),branch('fork','upper'),branch('joint','lower')],
        [branch('root','joint'),branch('joint','leaf'),branch('leaf','tip'),branch('fork','upper'),branch('joint','lower')]
      ]
    },
    {
      title:'濕墨歸根',subtitle:'出去時走得過的細脈，帶珠後會封閉',
      goal:'取回林下鈴花的墨珠，回到山谷根頸。',
      note:'山谷通往下斷口的薄葉只能空手通行。上下兩段莖之間的活墨起初在林下，轉印台分別在林下根頸和山谷鈴花。',
      start:home,bead,living:stem,initialInk:1,stations:[{page:0,node:'flower'},{page:1,node:'root'}],
      paths:[
        [branch('root','joint'),branch('joint','leaf'),branch('leaf','tip'),branch('fork','flower'),branch('fork','upper'),branch('joint','lower','fragile')],
        [branch('root','joint'),branch('joint','leaf'),branch('leaf','tip'),branch('fork','flower'),branch('fork','upper'),branch('joint','lower')]
      ]
    },
    {
      title:'收露之前',subtitle:'拿珠以前，先替回程改釘',
      goal:'把林下鈴花的墨珠帶回山谷根頸。',
      note:'活墨起初在山谷，這次的轉印台在林下上莖節。林下通往左葉柄及上斷口的兩條薄葉，都只承受空手的甲蟲。',
      start:home,bead,living:stem,initialInk:0,stations:[{page:1,node:'fork'}],
      paths:[
        [branch('root','joint'),branch('joint','leaf'),branch('leaf','tip'),branch('fork','flower'),branch('fork','upper'),branch('joint','lower')],
        [branch('root','joint'),branch('joint','leaf','fragile'),branch('leaf','tip'),branch('fork','flower'),branch('fork','upper','fragile'),branch('joint','lower')]
      ]
    }
  ];
  const makeNodes = rows=>[0,1].map(p=>rows.map(([id,label,x0,y0,x1,y1])=>({id,label,x:p?x1:x0,y:p?y1:y0})));
  const fernParts=[
    ['root','根莖',303,375,332,370],['joint','下羽軸',282,288,314,301],
    ['leaf','左羽柄',211,254,254,245],['tip','左羽尖',145,202,190,191],
    ['fork','上羽軸',307,188,328,206],['flower','捲芽',292,103,321,132],
    ['upper','上斷口',408,153,437,182],['lower','下斷口',431,287,474,278]
  ];
  const orchidParts=[
    ['root','根頸',300,377,322,370],['joint','下莖節',292,292,310,310],
    ['leaf','左葉柄',234,268,282,263],['tip','左葉尖',145,236,188,231],
    ['fork','上莖節',310,197,326,215],['flower','星花',360,111,372,140],
    ['upper','上斷口',416,160,428,189],['lower','下斷口',410,279,458,274]
  ];
  const species=[
    {id:'FH-001',name:'霧鈴草',pages:['山谷原稿','林下描圖'],heights:[25,20],nodes,anchors},
    {id:'FH-002',name:'折潮蕨',pages:['潮岸原稿','石隙描圖'],heights:[32,26],nodes:makeNodes(fernParts),anchors:[{id:'flower',label:'捲芽',seam:'upper'},{id:'leaf',label:'羽柄',seam:'lower'}]},
    {id:'FH-003',name:'星縫蘭',pages:['暮野原稿','月圃描圖'],heights:[28,23],nodes:makeNodes(orchidParts),anchors:[{id:'flower',label:'星花',seam:'upper'},{id:'leaf',label:'葉柄',seam:'lower'}]}
  ];
  const at=(page,node)=>({page,node});
  function paths(list) {
    return list.map(([a,b,kind])=>branch(a,b,kind||'fixed'));
  }
  const rootTwig=[['root','joint'],['joint','leaf'],['leaf','tip']];
  const crown=[['fork','upper'],['fork','flower']];
  const gate=(page,node)=>({type:'gate',switch:at(page,node)});
  const phase=(page,node)=>({type:'phase',switch:at(page,node)});
  const authored=[
    {
      species:1,title:'潮扣初鳴',subtitle:'要去對頁的捲芽，先找羽尖的潮扣。',
      bead:at(1,'flower'),rule:gate(0,'tip'),living:['fork','flower'],initialInk:0,stations:[at(1,'upper')],
      paths:[paths([...rootTwig,['joint','fork','gate'],['fork','upper'],['joint','lower']]),paths([...rootTwig,['fork','upper'],['joint','lower']])],
      note:'潮岸左羽尖有一枚潮扣。甲蟲踩過一次，潮岸下羽軸到上羽軸的閘線就會保持開啟。石隙上斷口的印台能轉印捲芽。'
    },
    {
      species:1,title:'石隙潮眼',subtitle:'兩張圖的閘紋會回應同一枚潮扣。',
      bead:at(1,'flower'),rule:gate(1,'tip'),living:stem,initialInk:1,stations:[at(0,'flower'),at(1,'root')],
      paths:[paths([...rootTwig,...crown,['joint','lower','fragile']]),paths([...rootTwig,['joint','lower'],['fork','upper'],['fork','flower','gate']])],
      note:'石隙左羽尖的潮扣能打開捲芽前的閘。潮岸下斷口前的薄羽只能承受空身，兩個印台只共用一次轉印。'
    },
    {
      species:1,title:'潮落拾羽',subtitle:'記住羽尖到下斷口的水痕。',
      bead:at(1,'tip'),rule:gate(1,'flower'),living:stem,initialInk:0,stations:[at(1,'fork')],
      paths:[paths([...rootTwig,...crown,['joint','lower','gate']]),paths([['root','joint'],['joint','leaf','fragile'],['leaf','tip'],...crown,['tip','lower','gate']])],
      note:'石隙捲芽藏著潮扣；它同時打開潮岸下斷口、石隙羽尖旁的兩道閘。石隙下羽軸至左羽柄的薄羽承不住墨珠。試試保留原墨：不使用轉印台也有歸路。兩種走法各要幾步？'
    },
    {
      species:2,title:'月頁試針',subtitle:'踩上星盤，讓月紋浮現。',
      bead:at(1,'flower'),rule:phase(0,'leaf'),living:['fork','flower'],initialInk:0,stations:[at(1,'upper')],
      paths:[paths([...rootTwig,['joint','fork','moon'],['fork','upper'],['joint','lower','sun']]),paths([...rootTwig,['fork','upper'],['joint','lower']])],
      note:'暮野左葉柄上有星盤。出發時是日面；每一次重新踏上星盤，日面與月面都會交換。通往上莖節的月紋需要月面。'
    },
    {
      species:2,title:'晝採夜還',subtitle:'同一枚星盤，去程與回程各有用處。',
      bead:at(1,'flower'),rule:phase(1,'leaf'),living:stem,initialInk:1,stations:[at(0,'flower')],
      paths:[paths([...rootTwig,...crown,['joint','lower','fragile']]),paths([...rootTwig,['joint','lower'],['fork','flower','moon'],['fork','upper','sun']])],
      note:'月圃左葉柄的星盤管著兩條路。星花前的月紋和上斷口前的日紋分屬不同盤面。下斷口連回暮野的那片薄葉承不住墨珠。'
    },
    {
      species:2,title:'星縫歸線',subtitle:'記得星盤翻過幾次，也記得墨落在哪一頁。',
      bead:at(1,'tip'),rule:phase(1,'joint'),living:stem,initialInk:0,stations:[at(1,'flower')],
      paths:[paths([...rootTwig,['fork','flower'],['flower','upper'],['tip','lower','moon']]),paths([['root','joint','sun'],['joint','leaf','moon'],['leaf','tip'],['fork','flower'],['fork','upper','fragile'],['joint','lower','moon']])],
      note:'月圃下莖節就是星盤。葉尖與下斷口前都有月紋。靠近巢口的下斷口也認月面。月圃星花上有印台，根頸前則有一小段日紋。星盤設在幹道上，回頭經過時得重新盤算。'
    }
  ];
  for(const l of levels){l.species=0;l.rule=null;}
  for(const l of authored){l.start=home;levels.push(l);}
  const spFor=l=>species[l.species];
  const nodeFor=(l,page,id)=>spFor(l).nodes[page].find(n=>n.id===id);
  const location=(l,pos)=>spFor(l).pages[pos.page]+'的'+nodeFor(l,pos.page,pos.node).label;
  for(const l of authored)l.goal='把'+location(l,l.bead)+'上的墨珠帶回'+location(l,l.start)+'。';
  function offset(anchorId,levelIndex=0) {
    const l=levels[levelIndex],sp=spFor(l);
    if(!sp.anchors.some(a=>a.id===anchorId))return {x:0,y:0};
    const a=nodeFor(l,0,anchorId),b=nodeFor(l,1,anchorId);
    return {x:a.x-b.x,y:a.y-b.y};
  }
  function matches(anchorId,node,levelIndex=0) {
    if(!anchorId||!seams.includes(node))return false;
    const l=levels[levelIndex],d=offset(anchorId,levelIndex),a=nodeFor(l,0,node),b=nodeFor(l,1,node);
    return Math.hypot(a.x-b.x-d.x,a.y-b.y-d.y)<0.01;
  }
  function create(level=0) {
    if(!Number.isInteger(level)||!levels[level])throw new RangeError('未知的館藏關卡');
    const l=levels[level];
    return {level,page:l.start.page,node:l.start.node,anchor:null,ink:l.initialInk,
      stamped:false,bead:false,switchOn:false,won:false,turns:0};
  }
  const same=(s,pos)=>s.page===pos.page&&s.node===pos.node;
  function edges(s) {
    const l=levels[s.level],out=[];
    for(let page=0;page<2;page++){
      for(const e of l.paths[page]){
        let active=true;
        if(e.kind==='fragile')active=!s.bead;
        else if(e.kind==='gate'||e.kind==='moon')active=s.switchOn;
        else if(e.kind==='sun')active=!s.switchOn;
        out.push({...e,page,active});
      }
      const [from,to]=l.living;out.push({from,to,page,kind:'living',active:s.ink===page});
    }
    return out;
  }
  function actions(s) {
    if(s.won)return [];
    const l=levels[s.level],sp=spFor(l),out=[];
    for(const e of edges(s)){
      if(e.page!==s.page||!e.active)continue;
      const to=e.from===s.node?e.to:e.to===s.node?e.from:null;
      if(to)out.push({type:'move',id:to,label:'走到'+nodeFor(l,s.page,to).label});
    }
    for(const a of sp.anchors){
      if(a.id!==s.anchor&&(same(s,l.start)||s.node===a.id))out.push({type:'align',id:a.id,label:'以'+a.label+'對齊'});
    }
    if(matches(s.anchor,s.node,s.level))out.push({type:'cross',id:s.node,label:'穿到'+sp.pages[1-s.page]});
    if(!s.stamped&&l.stations.some(st=>same(s,st)))out.push({type:'stamp',id:'print',label:'將活墨拓到'+sp.pages[1-s.ink]});
    return out;
  }
  function step(s,a){
    const t={...s,turns:s.turns+1},l=levels[s.level];
    if(a.type==='move')t.node=a.id;
    if(a.type==='align')t.anchor=a.id;
    if(a.type==='cross')t.page=1-t.page;
    if(a.type==='stamp'){t.ink=1-s.ink;t.stamped=true;}
    if((a.type==='move'||a.type==='cross')&&l.rule&&same(t,l.rule.switch)){
      t.switchOn=l.rule.type==='gate'||!s.switchOn;
    }
    if(same(t,l.bead))t.bead=true;
    t.won=t.bead&&same(t,l.start);
    return t;
  }
  function apply(s,a){
    if(!a)return s;
    const legal=actions(s).find(k=>k.type===a.type&&k.id===a.id);
    return legal?step(s,legal):s;
  }
  const key=s=>[s.page,s.node,s.anchor||'-',+s.stamped,s.ink,+s.bead,+s.switchOn].join('|');
  const cache=new WeakMap();
  // Enumerate legal reachable states first. Reverse breadth-first search then labels
  // the exact distance to any completion, including states which never reach one.
  function graphFor(levelIndex){
    const spec=levels[levelIndex];
    if(cache.has(spec))return cache.get(spec);
    const start=create(levelIndex), states=[start], index=new Map([[key(start),0]]), links=[],parents=[[]],goal=[];
    for(let i=0;i<states.length;i++){
      const current=states[i],out=[];
      if(current.won)goal.push(i);
      for(const action of actions(current)){
        const next=step(current,action),k=key(next);
        let target=index.get(k);
        if(target===undefined){target=states.length;index.set(k,target);states.push(next);parents.push([]);}
        out.push({action,target});parents[target].push(i);
      }
      links.push(out);
    }
    const dist=new Int32Array(states.length);dist.fill(-1);for(const i of goal)dist[i]=0;
    for(let i=0;i<goal.length;i++){
      const current=goal[i];for(const prev of parents[current]){
        if(dist[prev]===-1){dist[prev]=dist[current]+1;goal.push(prev);}
      }
    }
    const graph={index,links,dist};cache.set(spec,graph);return graph;
  }
  function solve(s){
    const g=graphFor(s.level);let i=g.index.get(key(s));
    if(i===undefined||g.dist[i]<0)return null;
    const route=[];
    while(g.dist[i]>0){
      const choice=g.links[i].find(({target})=>g.dist[target]===g.dist[i]-1);
      route.push({...choice.action});i=choice.target;
    }
    return route;
  }
  function mechanicStatus(s){
    const rule=levels[s.level].rule;
    if(!rule)return '';
    if(rule.type==='gate')return s.switchOn?'潮閘已開':'潮閘未開';
    return s.switchOn?'星盤月面':'星盤日面';
  }
  function objective(s){
    const l=levels[s.level];if(s.won)return '墨珠已送回'+location(l,l.start)+'。';
    return s.bead?'已帶上墨珠，返回'+location(l,l.start)+'。':'到'+location(l,l.bead)+'取墨珠。';
  }
  function status(s){
    if(s.won)return {text:'甲蟲把墨珠送回巢口，標本已收錄。',stuck:false};
    const l=levels[s.level],sp=spFor(l),route=solve(s);
    if(!route)return {text:'這個墨跡與接縫組合已無法完成委託，可退一步再試。',stuck:true};
    if(l.rule&&same(s,l.rule.switch)){
      let movement='離開後重新踏入，星盤就會翻面。';
      if(l.rule.type==='gate')movement=s.switchOn?'閘線將保持開啟。':'離開後重新踏上潮扣，才能打開閘線。';
      return {text:mechanicStatus(s)+'。'+movement,stuck:false};
    }
    if(s.turns===0)return {text:'巢口可以落第一針。先比較'+sp.anchors.map(a=>a.label).join('和')+'，看看哪一對斷口能接合。',stuck:false};
    const opts=actions(s);
    if(opts.some(a=>a.type==='cross'))return {text:'兩頁斷口已經重合，甲蟲可以穿到對頁。',stuck:false};
    if(opts.some(a=>a.type==='stamp'))return {text:'這裡是轉印台。活墨會移往對頁，這一局只能轉印一次。',stuck:false};
    return {text:objective(s),stuck:false};
  }
  function hint(s){
    const l=levels[s.level],plan=solve(s);
    if(!plan)return '回程已斷。請先退一步，回到尚可改釘或改變墨線的位置。';
    if(!plan.length)return '標本已收錄。';
    const a=plan[0],next=step(s,a);
    if(a.type==='stamp')return '這裡是合適的轉印台。'+a.label+'，讓對頁出現缺少的路段。';
    if(a.type==='cross')return '眼前兩個斷口已重合。'+a.label+'。';
    if(a.type==='align')return '用'+spFor(l).anchors.find(v=>v.id===a.id).label+'試對並落針，接通'+nodeFor(l,0,spFor(l).anchors.find(v=>v.id===a.id).seam).label+'。';
    if(next.won)return a.label+'，就可以將墨珠送回巢口。';
    if(!s.bead&&next.bead)return a.label+'取珠。細脈接下來只能承受空身。';
    if(next.switchOn!==s.switchOn)return a.label+'，讓'+mechanicStatus(next)+'。';
    return (s.bead?'帶珠時':'現在')+'沿著本頁墨線'+a.label+'，可以保留一條歸途。';
  }
  const seedHash=value=>{
    let h=2166136261;
    for(const ch of value){h=Math.imul(h^ch.codePointAt(0),16777619);}
    return h>>>0;
  };
  function stream(seed){
    let v=seed;
    return ()=>{v=(v+0x6D2B79F5)>>>0;let t=Math.imul(v^(v>>>15),1|v);
      t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
  }
  const canonical=(a,b)=>[a,b].sort().join('-');
  function describeDaily(l){
    const sp=spFor(l);
    const facts=['活墨在'+sp.pages[l.initialInk]+'，連著'+l.living.map(n=>nodeFor(l,0,n).label).join('和')+'。',
      '印台設在'+l.stations.map(st=>location(l,st)).join('、')+'。'];
    if(l.rule){
      const switchName=l.rule.type==='gate'?'潮扣':'星盤';
      facts.push(switchName+'在'+location(l,l.rule.switch)+'。');
      if(same(l.start,l.rule.switch))facts.push('甲蟲出發時就在'+switchName+'上；必須離開再走回來，才會觸發。');
    }
    const names={fragile:'薄脈',gate:'潮閘',moon:'月紋',sun:'日紋'};
    for(const [page,edges] of l.paths.entries()){
      const special=edges.filter(e=>names[e.kind]);
      if(special.length)facts.push(sp.pages[page]+'有'+special.map(e=>nodeFor(l,page,e.from).label+'－'+nodeFor(l,page,e.to).label+'（'+names[e.kind]+'）').join('、')+'。');
    }
    return facts.join('');
  }
  function dailyCandidate(base,rng){
    const pick=arr=>arr[Math.floor(rng()*arr.length)], l=JSON.parse(JSON.stringify(levels[base]));
    if(rng()<0.68)l.bead=at(1,pick(['flower','tip','leaf','fork','root']));
    if(rng()<0.68)l.stations=[at(pick([0,1]),pick(['root','leaf','upper','lower','fork','flower','tip']))];
    if(rng()<0.36)l.initialInk=1-l.initialInk;
    if(l.rule&&rng()<0.68)l.rule.switch=at(pick([0,1]),pick(['leaf','tip','fork','flower','root','joint']));
    if(rng()<0.80){
      const page=pick([0,1]),edges=l.paths[page],fixedEdges=edges.filter(e=>e.kind==='fixed');
      if(fixedEdges.length){
        const e=pick(fixedEdges);e.kind=pick(l.rule?.type==='gate'?['gate','fragile']:l.rule?.type==='phase'?['sun','moon','fragile']:['fragile']);
      }
    }
    if(rng()<0.45){
      const page=pick([0,1]),pair=pick([['tip','upper'],['tip','lower'],['leaf','lower'],['flower','upper'],['leaf','fork']]);
      const used=new Set([...l.paths[page].map(e=>canonical(e.from,e.to)),canonical(...l.living)]);
      if(!used.has(canonical(...pair)))l.paths[page].push(branch(pair[0],pair[1],pick(['fixed','fragile'])));
    }
    return l;
  }
  function layoutId(l){
    return JSON.stringify([l.species,l.paths,l.living,l.initialInk,l.stations,l.rule,l.bead]);
  }
  function setDaily(seed){
    const tag=String(seed??'').trim().normalize('NFC');
    if(!tag)throw new RangeError('請輸入日期或館藏種子');
    if(levels[9]?.seed===tag)return 9;
    const hash=seedHash(tag),rng=stream(hash),base=Math.floor(rng()*9),original=levels[base];
    let l,attempt=0,accepted=false;
    for(;attempt<48;attempt++){
      l=dailyCandidate(base,rng);
      if(layoutId(l)===layoutId(original))continue;
      levels[9]=l;
      const from=create(9),plan=solve(from);
      if(!plan||plan.length<12||plan.length>36||!plan.some(a=>a.type==='stamp'))continue;
      if(l.rule){
        let at=from,touched=false;
        for(const a of plan){const next=step(at,a);if(next.switchOn!==at.switchOn)touched=true;at=next;}
        if(!touched)continue;
      }
      accepted=true;break;
    }
    if(!accepted){l=JSON.parse(JSON.stringify(original));levels[9]=l;}
    l.seed=tag;l.baseIndex=base;l.generationAttempt=accepted?attempt+1:48;l.fallback=!accepted;
    l.signature=seedHash(layoutId(l)).toString(16).padStart(8,'0');
    l.title='輪值委託 · '+spFor(l).name;
    l.goal='把'+location(l,l.bead)+'上的墨珠帶回'+location(l,l.start)+'。';
    l.subtitle='兩頁的館藏編號相同，紙上路況每天更換。';l.note=describeDaily(l);
    return 9;
  }
  const api={levels,nodes,anchors,species,create,actions,apply,edges,offset,matches,solve,objective,status,hint,mechanicStatus,setDaily};
  global.FolioReturn=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
