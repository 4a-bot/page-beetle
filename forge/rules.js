(function(root,factory){
  const tools=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=tools;
  else root.FolioForge=tools;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const width=6,height=5,size=width*height;
  const tiles='.#=~!+-',actions=['U','R','D','L','F'];
  const delta={U:[0,-1],R:[1,0],D:[0,1],L:[-1,0]};
  function validate(value){
    if(!value||typeof value.title!=='string'||!value.title.trim()||[...value.title].length>28||
      !Array.isArray(value.pages)||value.pages.length!==2||
      value.pages.some(p=>typeof p!=='string'||p.length!==size||[...p].some(c=>!tiles.includes(c)))||
      ![value.nest,value.bead].every(n=>Number.isInteger(n)&&n>=0&&n<size)||
      value.pages[0][value.nest]!=='#'||value.pages[1][value.bead]!=='#')
      throw Error('這張圖的尺寸、圖例或巢珠位置有誤。');
    return {title:value.title.trim(),pages:[...value.pages],nest:value.nest,bead:value.bead};
  }
  function start(map){return {page:0,pos:map.nest,carrying:false,flood:false};}
  function won(map,s){return s.page===0&&s.pos===map.nest&&s.carrying;}
  function tileAllows(tile,s){return tile!=='.'&&!(s.carrying&&tile==='~')&&!(tile==='+'&&!s.flood)&&!(tile==='-'&&s.flood);}
  function step(map,s,a){
    if(won(map,s))return null;
    let page=s.page,pos=s.pos;
    if(a==='F'){
      if(map.pages[page][pos]!=='='||map.pages[1-page][pos]!=='=')return null;
      page=1-page;
    }else{
      if(!delta[a])return null;
      const [dx,dy]=delta[a],x=pos%width+dx,y=Math.floor(pos/width)+dy;
      if(x<0||x>=width||y<0||y>=height)return null;
      pos=y*width+x;
      if(!tileAllows(map.pages[page][pos],s))return null;
    }
    return {page,pos,carrying:s.carrying||(page===1&&pos===map.bead),flood:map.pages[page][pos]==='!'?!s.flood:s.flood};
  }
  function key(s){return (((s.page*size+s.pos)*2+Number(s.carrying))*2+Number(s.flood));}
  function solve(map,from=start(map)){
    const queue=[from],parents=new Map([[key(from),null]]);let picked=from.carrying;
    for(let i=0;i<queue.length;i++){
      const s=queue[i],k=key(s);
      if(won(map,s)){
        let at=k,path=[];
        while(parents.get(at)){const [prev,a]=parents.get(at);path.push(a);at=prev;}
        return {path:path.reverse(),picked:true,visited:i+1};
      }
      for(const a of actions){
        const next=step(map,s,a);
        if(!next||parents.has(key(next)))continue;
        if(next.carrying)picked=true;
        parents.set(key(next),[k,a]);queue.push(next);
      }
    }
    return {path:null,picked,visited:queue.length};
  }
  function encode(map){
    const v=validate(map),s=JSON.stringify([1,v.title,v.pages[0],v.pages[1],v.nest,v.bead]);
    const bytes=new TextEncoder().encode(s);
    return 'FB1-'+btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function decode(code){
    const text=String(code).trim();
    if(!/^FB1-[A-Za-z0-9_-]{60,650}$/.test(text))throw Error('請貼上以 FB1- 開頭的完整圖碼。');
    let v;
    try{const b=atob(text.slice(4).replace(/-/g,'+').replace(/_/g,'/'));
      v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(b,c=>c.charCodeAt(0))));}
    catch{throw Error('圖碼無法讀取，請重新複製整段。');}
    if(!Array.isArray(v)||v.length!==6||v[0]!==1)throw Error('無法辨識這個圖碼版本。');
    return validate({title:v[1],pages:[v[2],v[3]],nest:v[4],bead:v[5]});
  }
  return {width,height,size,tiles,actions,delta,start,won,step,solve,validate,encode,decode};
});
