(function(root){
'use strict';
const B=typeof module!=='undefined'&&module.exports?require('./levels.js'):root.GardenBook;
const mod=x=>(x%3+3)%3;
const type=(l,s)=>s.p===1&&l.partner?l.partner:l.species;
const flip=k=>k===0?0:3-k;
const heading=['對縫','順行','逆行'];
function initial(l){return {p:0,i:l.home,r:l.start.slice(),charge:l.cost,n:0,carry:false,phase:l.phase||0,won:false}}
// Separate registers belong to their specimen, including in two-specimen editions.
const bits={wax:1,asleep:2,sticky:4,lift:8,tide:16,beat:32};
const has=(s,mask)=>Boolean((s.flags||0)&mask);
function mark(t,mask,enabled){t.flags=enabled?(t.flags||0)|mask:(t.flags||0)&~mask}
function reverse(k){return k===0?0:3-k}
const encode=r=>r[0]*9+r[1]*3+r[2];
const decode=n=>[Math.floor(n/9),Math.floor(n/3)%3,n%3];
function traitStatus(l,s) {
  const k=type(l,s),org=B.species[k-1].organs;
  switch(k){
    case 13:return has(s,bits.wax)?'蜂室固定：下一步離開時不震動。':'流動蜂室：步行時原處順轉。';
    case 14:return '採籽會滑回'+org[mod(s.i-1)]+'，留下對縫切口。';
    case 15:return '從此翻頁，落點是對頁的'+B.species[(s.p?l.species:l.partner||l.species)-1].organs[mod(s.i+1)]+'。';
    case 16:return '翻頁會交換另兩瓣的朝向。';
    case 17:return s.echo==null?'共鳴腔安靜。':'上一聲留在'+org[s.echo]+'。';
    case 18:return has(s,bits.asleep)?'葉枕閉合：翻頁或喚醒後才能步行。':'葉枕張開。';
    case 19:return '採下每枚火籽可回收一根針。';
    case 20:return '採籽後全株的順逆會翻轉。';
    case 21:return has(s,bits.sticky)?'樹脂已黏住腳，先撥膠才能移動。':'步行踏進對縫器官會碰到樹脂。';
    case 22:return s.r[s.i]===0?'探絲伸向'+org[mod(s.i+1)]+'，可在此吸取該處的目標種籽。':'讓腳下對縫即可伸出探絲。';
    case 23:return has(s,bits.lift)?'牽索已張緊，可從任一處垂直跨頁一次。':'牽索尚未張緊，採籽即可備索。';
    case 24:return '地下根線直達原稿巢口，每次需要兩針。';
    case 25:return has(s,bits.tide)?'滿潮：改稿順逆翻轉。':'低潮：改稿依刻度走向。';
    case 26:return s.lock==null?'尚未扣住器官。':'鎖點在'+org[s.lock]+'，轉節只推動另外兩處。';
    case 27:return has(s,bits.beat)?'下一步只准逆行。':'下一步只准順行。';
    case 28:return s.jar==null?'雙囊空著，可記下當前的三處刻度。':'瓶內由上至下：'+decode(s.jar).map(v=>heading[v]).join('、')+'。';
    case 29:return s.boat==null?'浮舟在腳下，可泊舟留岸。':'召舟會回到'+(s.boat<3?'原稿':'改稿')+'的'+B.species[(s.boat<3?l.species:l.partner||l.species)-1].organs[s.boat%3]+'。';
    case 30:return s.aim==null?'弦未張開。':'弦點在'+org[s.aim]+'，踩中便會再向前彈一處。';
    default:return '';
  }
}
function directions(l,s,page){
  if(page===0)return s.r.slice();
  const k=l.partner||l.species;
  return s.r.map((v,i)=>Boolean(l.mirror&(1<<i))!==Boolean((s.phase&&(k===8||k===12))||(k===25&&has(s,bits.tide)))?flip(v):v);
}
function gate(l,s,i){return Boolean(l.seams&(1<<i))&&s.r[i]===0}
function view(l,s){
  const sp=B.species[l.species-1],law=B.species[type(l,s)-1];
  let descriptor=s.won?'已攜籽歸巢。':s.n<l.harvest.length?'採集第 '+(s.n+1)+' 枚種籽'+(Number.isInteger(l.harvest[s.n].mark)?'（此頁刻度須為'+heading[l.harvest[s.n].mark]+'）':'')+'。':'採樣完成，回到原稿的'+sp.organs[l.home]+'歸巢。';
  return {left:directions(l,s,0),right:directions(l,s,1),organs:law.organs,gate:[0,1,2].map(i=>gate(l,s,i)),activeRule:law.law,traitStatus:traitStatus(l,s),descriptor,next:l.harvest[s.n]||null,home:l.home,lawId:law.id};
}
function changed(l,s,action){
  const k=type(l,s),i=s.i,next=(i+1)%3,prev=(i+2)%3;
  const t={...s,r:s.r.slice(),charge:s.charge-(k===24&&action==='press'?2:1)};
  const add=(j,x)=>{t.r[j]=mod(t.r[j]+x)};
  const swap=(a,b)=>{[t.r[a],t.r[b]]=[t.r[b],t.r[a]]};
  const swing=s.phase?-1:1;
  switch(k){
    case 1: if(action==='turn')add(i,1);else{add(i,-1);add(next,1)}break;
    case 2: if(action==='turn'){add(i,1);add(next,1)}else{add(i,-1);add(prev,1)}break;
    case 3: if(action==='turn'){add(i,1);add(next,-1)}else swap(next,prev);break;
    case 4: add(action==='turn'?i:next,swing);t.phase=1-s.phase;break;
    case 5: if(action==='turn')add(i,1);else{add(next,s.r[i]);t.r[i]=0}break;
    case 6: if(action==='turn'){add(i,1);add(prev,-1)}else swap(i,s.carry?prev:next);break;
    case 7: if(action==='turn')add(i,1);else t.r[i]=0;break;
    case 8: if(action==='turn')add(i,1);else{add(next,1);t.phase=1-s.phase}break;
    case 9: if(action==='turn'){add(i,1);add(next,1)}else t.r=[s.r[2],s.r[0],s.r[1]];break;
    case 10: if(action==='turn')add(i,1);else{add(prev,1);add(next,-1)}break;
    case 11: if(action==='turn')add(i,1);else{t.i=next;add(next,-1)}break;
    case 12: if(action==='turn'){for(let j=0;j<3;j++)add(j,1)}else{add(i,-1);t.phase=1-s.phase}break;
    case 13: if(action==='turn')add(i,1);else mark(t,bits.wax,true);break;
    case 14: if(action==='turn')add(i,1);else{add(i,s.r[prev]);t.r[prev]=0}break;
    case 15: if(action==='turn')add(i,1);else{t.r[i]=0;add(next,-1)}break;
    case 16: if(action==='turn')add(i,1);else{t.r[i]=reverse(t.r[i]);t.r[prev]=reverse(t.r[prev])}break;
    case 17: if(action==='turn'){add(i,1);if(s.echo!=null)add(s.echo,1);t.echo=i}else{add(i,-1);delete t.echo}break;
    case 18: if(action==='turn'){add(i,1);mark(t,bits.asleep,false)}else{t.r[i]=0;mark(t,bits.asleep,true)}break;
    case 19: if(action==='turn')add(i,1);else{add(next,-1);if(s.carry)add(i,1)}break;
    case 20: if(action==='turn')add(i,1);else{t.r[prev]=reverse(t.r[prev]);t.r[next]=reverse(t.r[next])}break;
    case 21: if(action==='turn')add(i,1);else if(has(s,bits.sticky))mark(t,bits.sticky,false);else t.r[i]=0;break;
    case 22: if(action==='turn')add(i,1);else{t.r[i]=0;add(prev,1)}break;
    case 23: if(action==='turn')add(i,1);else if(has(s,bits.lift)){t.p=1-s.p;mark(t,bits.lift,false)}else t.r[i]=0;break;
    case 24: if(action==='turn')add(i,1);else{t.i=l.home;t.p=0}break;
    case 25: if(action==='turn')add(i,1);else mark(t,bits.tide,!has(s,bits.tide));break;
    case 26: if(action==='press'){t.lock=i;t.r[i]=0}else if(s.lock==null)add(i,1);else for(let j=0;j<3;j++){if(j!==s.lock)add(j,1)}break;
    case 27: if(action==='turn')add(i,1);else add(next,-1);mark(t,bits.beat,!has(s,bits.beat));break;
    case 28: if(action==='turn'){add(i,1);add(prev,1)}else{t.jar=encode(s.r);if(s.jar!=null)t.r=decode(s.jar)}break;
    case 29: if(action==='turn')add(i,1);else if(s.boat==null){t.boat=3*s.p+s.i;t.i=next}else{t.p=Math.floor(s.boat/3);t.i=s.boat%3;delete t.boat}break;
    case 30: if(action==='turn'){add(i,1);t.aim=next}else{t.r[i]=0;delete t.aim}break;
  }
  return t;
}
function sameForm(a,b){return a.p===b.p&&a.i===b.i&&a.phase===b.phase&&a.r.every((v,i)=>b.r[i]===v)&&sameRegisters(a,b)}
function sameRegisters(a,b){return (a.flags||0)===(b.flags||0)&&a.echo===b.echo&&a.lock===b.lock&&a.jar===b.jar&&a.boat===b.boat&&a.aim===b.aim}
function nextState(l,s,id){
  if(s.won)return null;
  if(id==='cw'||id==='ccw'){
    const v=directions(l,s,s.p),clock=id==='cw',j=mod(s.i+(clock?1:-1));
    if(v[s.i]!==(clock?1:2)&&v[j]!==(clock?2:1))return null;
    const k=type(l,s);
    if(k===18&&has(s,bits.asleep)||k===21&&has(s,bits.sticky)||k===27&&clock===has(s,bits.beat))return null;
    const t={...s,i:j};
    if(k===13){if(has(s,bits.wax))mark(t,bits.wax,false);else{t.r=s.r.slice();t.r[s.i]=mod(t.r[s.i]+1)}}
    if(k===21&&s.r[j]===0)mark(t,bits.sticky,true);
    if(k===25)mark(t,bits.tide,!has(s,bits.tide));
    if(k===27)mark(t,bits.beat,!has(s,bits.beat));
    if(k===30&&s.aim===j){t.i=mod(j+1);t.r=s.r.slice();t.r[t.i]=mod(t.r[t.i]-1);delete t.aim}
    return t;
  }
  if(id==='cross'){
    if(!gate(l,s,s.i))return null;
    const k=type(l,s),t={...s,p:1-s.p};
    if(k===21&&has(s,bits.sticky))return null;
    if(k===15)t.i=mod(s.i+1);
    if(k===16){t.r=s.r.slice();const a=mod(s.i+1),b=mod(s.i-1);[t.r[a],t.r[b]]=[t.r[b],t.r[a]]}
    if(k===18)mark(t,bits.asleep,false);
    if(k===7){t.r=s.r.slice();t.r[s.i]=1}
    if(k===8||k===12)t.phase=1-s.phase;
    return t;
  }
  if(id==='turn'||id==='press'){
    const k=type(l,s);
    if(!s.charge||k===24&&id==='press'&&s.charge<2||id==='turn'&&(s.carry&&k===10||k===21&&has(s,bits.sticky)))return null;
    const t=changed(l,s,id);return sameForm(s,t)?null:t;
  }
  if(id==='take'){
    const g=l.harvest[s.n];
    const k=type(l,s),remote=k===22&&s.r[s.i]===0&&g&&g.i===mod(s.i+1);
    if(!g||g.p!==s.p||g.i!==s.i&&!remote||Number.isInteger(g.mark)&&directions(l,s,s.p)[g.i]!==g.mark)return null;
    const t={...s,n:s.n+1,carry:true};
    if(k===14){t.r=s.r.slice();t.r[s.i]=0;t.i=mod(s.i-1)}
    if(k===19)t.charge++;
    if(k===20)t.r=s.r.map(reverse);
    if(k===23)mark(t,bits.lift,true);
    return t;
  }
  if(id==='home')return s.n===l.harvest.length&&s.i===l.home&&s.p===0?{...s,won:true}:null;
  return null;
}
const ids=['take','home','cw','ccw','cross','turn','press'];
function actionName(l,s,id){
  const law=B.species[type(l,s)-1],org=law.organs;
  const g=l.harvest[s.n];
  const press=law.id===23&&has(s,bits.lift)?'牽索跨頁':law.id===28?(s.jar==null?'記下三處刻度':'與瓶內換稿'):law.id===29?(s.boat==null?'泊舟留岸':'召舟回岸'):law.press;
  return {cw:'走到'+org[mod(s.i+1)],ccw:'走到'+org[mod(s.i-1)],cross:s.p?'翻回原稿':'翻到改稿',turn:law.turn,press,take:law.id===22&&g&&g.p===s.p&&g.i!==s.i?'探絲吸籽':'收取種籽',home:'帶籽歸巢'}[id];
}
function actions(l,s){
  return ids.map(id=>{
    const t=nextState(l,s,id),localized=actionName(l,s,id);
    const a={id,label:localized,enabled:!!t,why:''};
    const law=type(l,s),sp=B.species[law-1];
    if(id==='cw'||id==='ccw'){
      a.to=mod(s.i+(id==='cw'?1:-1));a.why=t?'這一側有相接的葉脈。':'兩端的葉脈都沒有接向這一側。';
      if(t&&id!=='home'&&t.i!==a.to)a.why+='踩中張弦後再彈到'+sp.organs[t.i]+'。';
      if(!t&&law===18&&has(s,bits.asleep))a.why='葉枕閉合，請翻頁或喚醒。';
      if(!t&&law===21&&has(s,bits.sticky))a.why='樹脂黏住腳，要先撥膠。';
      if(!t&&law===27&&(id==='cw')===has(s,bits.beat))a.why='這一拍只准'+(has(s,bits.beat)?'逆行':'順行')+'。';
    }else if(id==='cross'){a.to=s.i;a.why=gate(l,s,s.i)?'兩版在此有對準的切口。':!(l.seams&(1<<s.i))?'此器官沒有翻頁切口。':'器官刻度轉回「對縫」才能翻頁。';if(law===21&&has(s,bits.sticky))a.why='樹脂黏住腳，要先撥膠。';if(t&&law===15)a.why=traitStatus(l,s)}
    else if(id==='turn'||id==='press'){
      if(t){
        a.delta=t.r.map((v,j)=>mod(v-s.r[j]));
        a.after=t.r.slice();a.to=t.i;
        const edits=t.r.map((v,j)=>v===s.r[j]?'':sp.organs[j]+'→'+heading[v]).filter(Boolean);
        if(t.i!==s.i)edits.push('甲蟲→'+sp.organs[t.i]);
        if(t.phase!==s.phase)edits.push('換相');
        if(t.p!==s.p)edits.push('抵達'+(t.p?'改稿':'原稿'));
        const details=traitStatus(l,t);
        a.why='消耗'+(s.charge-t.charge===2?'兩':'一')+'針。'+(edits.length?edits.join('、')+'（原稿刻度）。':'')+(!sameRegisters(s,t)?details:'');
      }else a.why=!s.charge?'針數已用完，可撤回。':law===10&&s.carry&&id==='turn'?'攜籽時晶軸鎖死。':law===21&&has(s,bits.sticky)?'樹脂黏住腳，要先撥膠。':law===24&&id==='press'?(s.charge<2?'鑽地線需要兩根針。':'已在原稿巢口。'):'目前狀態不會變化。';
    }else if(id==='take'){const g=l.harvest[s.n];a.why=t?(law===22&&g.i!==s.i?'探絲會跨過一片葉，把種籽吸到腳下。':law===14?'種籽在腳下；採下後會順著水道滑回上一處。':law===19?'帶走火籽並得到一根針。':law===20?'採下種籽，整株順逆翻轉。':'種籽在腳下。'):g&&g.p===s.p&&g.i===s.i&&Number.isInteger(g.mark)?'把此頁的器官刻度調到「'+heading[g.mark]+'」再採籽。':'需依順序到標記的器官採集。'}
    else a.why=t?'所有種籽都在巢口。':'採齊後回到原稿的巢口。';
    return a;
  });
}
// A mixed-radix identity keeps exhaustive hints fast even when two laws have memories.
function key(s){
  let n=(((s.n*2+Number(s.won))*2+s.p)*3+s.i)*27+encode(s.r);
  n=(n*2+s.phase)*64+(s.flags||0);
  for(const [radix,v] of [[4,s.echo],[4,s.lock],[28,s.jar],[7,s.boat],[4,s.aim]])n=n*radix+(v==null?0:v+1);
  return n;
}
function solve(l,start=initial(l)){
  const q=[{s:start,par:-1,id:null}],visited=new Map([[key(start),start.charge]]);
  for(let h=0;h<q.length;h++){
    const item=q[h],s=item.s;
    if(s.won){const r=[];for(let at=h;q[at].par!==-1;at=q[at].par)r.push(q[at].id);return r.reverse()}
    for(const id of ids){
      const t=nextState(l,s,id);if(!t)continue;
      const k=key(t);if((visited.get(k)??-1)>=t.charge)continue;
      visited.set(k,t.charge);q.push({s:t,par:h,id});
    }
  }
  return null;
}
const api={initial,view,actions,apply:(l,s,id)=>nextState(l,s,typeof id==='string'?id:id?.id)||s,solve,key,actionName};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GardenEngine=api;
})(typeof globalThis==='undefined'?this:globalThis);
