(function(root){
'use strict';
const ids=['take','home','cw','ccw','cross','turn','press'];
const validUint=s=>/^\d{1,10}$/.test(s||'')&&Number(s)<=4294967295;
function hash(id,route){
 let h=2166136261;
 for(const c of id+'|'+route.length+'|'+route.join(','))h=Math.imul(h^c.charCodeAt(0),16777619);
 return h>>>0;
}
function replay(book,engine,level,code){
 if(typeof code!=='string'||!/^[0-6]{1,1200}$/.test(code))return null;
 const plantAt=state=>book.species[(state.p&&level.partner?level.partner:level.species)-1];
 const route=[...code].map(n=>ids[Number(n)]),frames=[];
 let state=engine.initial(level);
 const frame=(label,s)=>({label,page:s.p?'改稿':'原稿',organ:plantAt(s).organs[s.i],needles:s.charge,seeds:s.n,won:s.won});
 frames.push(frame('從巢口出發',state));
 for(const id of route){
  const next=engine.apply(level,state,id);
  if(next===state)return null;
  frames.push(frame(engine.actionName(level,state,id),next));state=next;
 }
 return state.won?{code,seed:hash(level.id,route),frames,steps:route.length}:null;
}
function setup(params,book,engine,paths){
 const present=params.has('seed')||params.has('plant')||params.has('trace')||params.has('level')||params.has('field');
 const plant=Number(params.get('plant'));
 const validPlant=Number.isInteger(plant)&&plant>=1&&plant<=book.species.length;
 const sample=!(present&&validPlant&&validUint(params.get('seed')));
 const pid=sample?22:plant,originalId=Number(params.get('level'));
 const field=!sample&&params.has('field');
 const fixed=!field&&!sample&&book.levels.find(l=>l.id===originalId&&l.species===pid);
 const reference=sample?book.levels.find(l=>l.id===58):fixed||book.levels.find(l=>l.species===pid&&!l.partner);
 const choices=paths[reference.id].map(code=>replay(book,engine,reference,code));
 if(choices.some(x=>!x))throw Error('參考路線無法歸巢');
 if(sample)return {pid,level:reference,seed:choices[0].seed,left:choices[0],choices:[choices[1]],sample:true,
   caption:present?'來自舊連結的參數不完整，改看已驗證的星匙狸藻雙路線。':'路線 B 先從匙葉走到捕囊再折返，接著和 A 一樣採籽歸巢。',leftLabel:'直接採籽'};
 const seed=Number(params.get('seed')),given=params.get('trace');
 const traced=fixed&&given?replay(book,engine,fixed,given):null;
 const exact=traced&&traced.seed===seed?traced:null;
 let options=choices.filter(x=>x.seed!==seed);
 const found=choices.find(x=>x.seed===seed);
 let left=exact||null,caption='',leftLabel='';
 if(field){leftLabel='郵路／採集印';caption='左印使用這次採集留下的種子；右印是同株的固定溫室關。郵路動作不當作固定關重播。';}
 else if(exact){leftLabel='你的這一局';caption='已把你的每一步放回這一關重走，採籽歸巢後所得種子與左印相符。';}
 else if(given){leftLabel='網址提供的印樣';caption='所附動作與關卡或種子不符。可比較圖像，左側不列為已驗證的通關路線。';}
 else if(fixed&&found){leftLabel='這枚路線印';left=found;caption='這個舊連結只有種子；左列展示一條能重現相同印樣的已驗證走法。';}
 else if(fixed){leftLabel='這枚路線印';caption='此連結未附實際步驟，左側依原種子重印；右側可逐步重播同題的參考走法。';}
 else{leftLabel='種子試印';caption='左側使用指定種子生成試印，右側展示同株植物可以實際走通的關卡。';}
 return{pid,level:reference,seed,left,choices:options,sample:false,leftLabel,caption};
}
function cropBox(x,y,w=116,h=88){
 return {x:Math.max(0,Math.min(360-w,Math.round(x-w/2))),y:Math.max(0,Math.min(450-h,Math.round(y-h/2))),w,h};
}
function initialFocus(pid,a,b){
 if(pid===22)return{x:132,y:200};
 const w=360,h=450;
 let chosen={x:w/2,y:h/2},best=-1;
 for(let y=56;y<h-44;y+=16)for(let x=58;x<w-58;x+=16){
  let score=0;
  for(let j=y-40;j<y+40;j+=4)for(let i=x-55;i<x+55;i+=4){
   const p=j*w+i;score+=Math.abs(a[p]-b[p])+Math.min(a[p],b[p])*.075;
  }
  if(score>best){best=score;chosen={x,y};}
 }
 return chosen;
}
function stats(a,b,box){
 let one=0,two=0,changed=0;
 for(let y=box.y;y<box.y+box.h;y++)for(let x=box.x;x<box.x+box.w;x++){
  const i=y*360+x;one+=a[i];two+=b[i];if(a[i]!==b[i])changed++;
 }
 const area=box.w*box.h;return {a:one/area,b:two/area,changed,area};
}
root.FolioCompare={hash,replay,setup,cropBox,stats,initialFocus};
})(globalThis);
