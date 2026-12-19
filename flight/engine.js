/* Fixed 60 Hz game simulation. Both real input and recorded input go through step(). */
(function(root){
  'use strict';
  const HZ=60, DT=1/HZ;
  const route=(name,place,desc,remark,plants,wait,gap,wind,specs)=>({name,place,desc,remark,plants,wait,gap,wind,specs,length:4.2+(specs.length-1)*wait+2.0});
  // Each entry gives height, paper layer and the direction of a pollen detour.
  const routes=[
    route('翅果暖流','槭谷','熟悉翻頁與回巢的五道葉門。','固定葉門', [1,3], 2.55,.185,.028,[[.58,0,-1],[.34,1,1],[.68,0,-1],[.46,0,1],[.31,1,1]]),
    route('夜花擺渡','曇徑','六道花門緩慢擺動，先讀擺向再切入。','擺動花門',[8,7],2.40,.152,.045,[[.42,1,1],[.62,0,-1],[.28,1,1],[.51,1,-1],[.67,0,-1],[.39,1,1]]),
    route('潮汐折返線','輪藻灣','七組藻輪跟著潮風起伏，返航的潮向倒轉。','潮汐側風',[12,5],2.25,.145,.081,[[.58,1,-1],[.32,0,1],[.66,1,-1],[.48,1,1],[.28,0,1],[.62,0,-1],[.42,1,1]])
  ];
  const limit=(n,l,h)=>Math.max(l,Math.min(h,n));
  function create(id,practice=false){
    if(!Number.isInteger(id)||!routes[id]) throw new Error('unknown route');
    return {id,practice,frame:0,leg:0,travel:0,y:.5,v:0,page:0,cooldown:0,phase:'flight',turn:0,lives:3,pollen:0,clean:0,gates:0,misses:0,score:0,events:[],last:'',feedback:0,flipFlash:0,hitFlash:0,trail:[],cleared:[],motes:[]};
  }
  function gate(s,index,t=s.travel){
    const r=routes[s.id],n=r.specs.length,original=s.leg===0?index:n-1-index;
    const [height,edition,bend]=r.specs[original],when=4.2+index*r.wait;
    const center=s.leg?1-height:height;
    const amp=s.id===1?.092:s.id===2?.045:0;
    const drift=amp*Math.sin(t*(s.id===1?1.55:1.95)+original*1.31+s.leg*1.1);
    const side=s.leg?-bend:bend;
    return {when,center:limit(center+drift,.19,.81),page:edition^s.leg,gap:r.gap-(s.leg?.013:0),
      moteWhen:when-.92,moteY:limit(center+.19*side,.15,.85),side,original};
  }
  function breeze(s){
    const r=routes[s.id];
    return r.wind*(Math.sin((s.travel+.7)*(s.id===2?1.7:.87)+s.leg)*.76+.25)*(s.leg?-1:1);
  }
  function say(s,msg,what){
    s.last=msg;s.feedback=1.05;s.events.push(what);
  }
  function step(s,axis=0,flip=false,hold=false){
    s.events=[];
    if(s.phase==='won'||s.phase==='lost') return;
    s.frame++;s.feedback=Math.max(0,s.feedback-DT);s.hitFlash=Math.max(0,s.hitFlash-DT);s.flipFlash=Math.max(0,s.flipFlash-DT);
    if(s.phase==='turn'){
      s.turn-=DT;
      if(s.turn<=0){s.leg=1;s.travel=0;s.phase='flight';s.cleared=[];s.motes=[];s.v=0;s.events.push('return');}
      return;
    }
    s.cooldown=Math.max(0,s.cooldown-DT);
    if(flip&&s.cooldown===0){s.page^=1;s.cooldown=.16;s.flipFlash=.32;s.events.push('flip');}
    const steer=limit(axis,-1,1),air=breeze(s);
    const speed=s.practice?(hold?0:.68):1;
    s.v+=(steer*.68+air-s.v)*Math.min(1,DT*6.6);
    s.y=limit(s.y+s.v*DT,.075,.925);
    s.travel+=DT*speed;
    const r=routes[s.id];
    for(let i=0;i<r.specs.length;i++){
      const g=gate(s,i);
      if(!s.motes[i]&&Math.abs(s.travel-g.moteWhen)<.13&&s.page!==g.page&&Math.abs(s.y-g.moteY)<.10){
        s.motes[i]=true;s.pollen++;s.score+=75;say(s,'採到頁外花粉','pollen');
      }
      if(!s.cleared[i]&&s.travel>=g.when){
        s.cleared[i]=true;const err=Math.abs(s.y-g.center);
        if(s.page===g.page&&err<g.gap){
          s.gates++;s.score+=100;
          if(err<g.gap*.40){s.clean++;s.score+=35;say(s,'穿心通過','perfect');}
          else say(s,'穿過葉門','pass');
        } else {
          s.misses++;if(!s.practice)s.lives--;s.hitFlash=.42;
          say(s,s.page!==g.page?'撞上封頁 · 翻到葉門標記的頁面':'擦上葉緣 · 對準缺口', 'hit');
          if(!s.practice&&s.lives===0){s.phase='lost';return;}
        }
      }
    }
    if(s.travel>=r.length){
      if(s.leg===0){s.phase='turn';s.turn=1.4;say(s,'已取得翅籽 · 返航風向翻轉','seed');}
      else{s.phase='won';s.score+=s.practice?0:150*s.lives;say(s,'翅籽已入巢','won');}
    }
  }
  const api={HZ,DT,routes,limit,create,gate,breeze,step};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlightEngine=api;
})(typeof window==='undefined'?globalThis:window);
