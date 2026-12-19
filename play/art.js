(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const P = (x, y) => ({x, y});
  const between = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const noise = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cached = new Map();
  const standard = {
    root: P(301,370), joint: P(294,288), leaf: P(227,264), tip: P(145,220),
    fork: P(310,186), flower: P(348,97), upper: P(421,145), lower: P(421,275)
  };

  function shape(ctx, data, fill, outline, width=1) {
    const path = typeof data === 'string' ? new Path2D(data) : data;
    if (fill) {ctx.fillStyle=fill;ctx.fill(path);}
    if (outline) {ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke(path);}
    return path;
  }
  function line(ctx, a, b, color, width) {
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function polygon(ctx, pts, fill, outline, width) {
    const path=new Path2D();path.moveTo(pts[0].x,pts[0].y);
    for (let i=1;i<pts.length;i++) path.lineTo(pts[i].x,pts[i].y);
    path.closePath();return shape(ctx,path,fill,outline,width);
  }
  function grad(ctx,x1,y1,x2,y2,stops) {
    const g=ctx.createLinearGradient(x1,y1,x2,y2);
    stops.forEach(([n,c])=>g.addColorStop(n,c));return g;
  }

  // Cache a transparent plate. The geometry remains in the same world coordinates as the route.
  function cachedLayer(ctx,key,x,y,w,h,paint) {
    let image=cached.get(key);
    if(!image){
      const ratio=1.65;
      const W=Math.ceil(w*ratio),H=Math.ceil(h*ratio);
      if(typeof OffscreenCanvas==='function')image=new OffscreenCanvas(W,H);
      else if(typeof document!=='undefined' && document.createElement){
        image=document.createElement('canvas');image.width=W;image.height=H;
      }
      if(!image||!image.getContext){paint(ctx);return;}
      const layer=image.getContext('2d');
      if(!layer){paint(ctx);return;}
      layer.scale(W/w,H/h);layer.translate(-x,-y);
      paint(layer);
      if(cached.size>=10)cached.delete(cached.keys().next().value);
      cached.set(key,image);
    }
    ctx.drawImage(image,x,y,w,h);
  }

  function paper(ctx,w,h,opts={}){
    if(!w||!h)return;
    const blue=!!opts.blue, v=Number(opts.variant)||0;
    const bw=Math.round(w),bh=Math.round(h);
    const key='paper:'+bw+','+bh+'/'+Number(blue)+'/'+v+'/'+(opts.species||0);
    cachedLayer(ctx,key,0,0,bw,bh,c=>{
      c.save();
      const bg=grad(c,0,h*.1,w,h,blue?[[0,'#133555'],[.48,'#214967'],[1,'#0c2949']]:
        (v ? [[0,'#e8e5cc'],[.43,'#f3ecd9'],[1,'#d5d7bb']] : [[0,'#eadbb7'],[.47,'#f8efd8'],[1,'#ddcfac']]));
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      const rng=noise(6143+v);
      // Broad watery washes remain well below the playable marks.
      for(let i=0;i<11;i++){
        const x=rng()*w,y=rng()*h,r=(.09+rng()*.27)*Math.min(w,h);
        if(!r)continue;
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,blue?'rgba(112,160,183,0.072)':'rgba(171,139,91,0.060)');
        g.addColorStop(1,blue?'rgba(112,160,183,0)':'rgba(171,139,91,0)');
        c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
      }
      for(let i=0;i<Math.min(1650,Math.floor(w*h/190));i++){
        const x=rng()*w,y=rng()*h,r=rng();
        c.strokeStyle=blue?(r>.50?'rgba(219,230,215,.11)':'rgba(4,20,41,.13)'):
          (r>.52?'rgba(112,91,61,.12)':'rgba(255,254,236,.57)');
        c.lineWidth=.25+.45*r;c.beginPath();c.moveTo(x,y);
        c.lineTo(x+.3+rng()*1.8,y+(rng()-.5)*2.3);c.stroke();
      }
      // Crop marks, deckled edges and folded guard give each plate a physical place on the bench.
      const margin=Math.max(9,Math.min(16,Math.round(w*.035)));
      c.save();c.strokeStyle=blue?'rgba(156,206,211,.33)':'rgba(139,114,68,.42)';c.lineWidth=.85;
      for(const [x,y,dx,dy] of [[margin,margin,1,1],[w-margin,margin,-1,1],[margin,h-margin,1,-1],[w-margin,h-margin,-1,-1]]){
        c.beginPath();c.moveTo(x+dx*18,y);c.lineTo(x,y);c.lineTo(x,y+dy*18);c.stroke();
      }
      if(!blue){
        const bound=v?0:w,sign=v?1:-1;
        c.fillStyle=grad(c,bound,0,bound+sign*17,0,[[0,'rgba(55,41,27,.27)'],[.16,'rgba(117,91,52,.15)'],[1,'rgba(234,220,188,0)']]);
        c.fillRect(v?0:w-17,0,17,h);
        c.strokeStyle='rgba(120,92,53,.39)';
        for(let y=h*.20;y<h*.93;y+=Math.max(29,h/8)){
          const x=bound+sign*3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+sign*3,y+3,x,y+7);c.stroke();
        }
        c.strokeStyle='rgba(114,91,56,.18)';
        const limit=Math.min(w*.24,72);
        for(let i=5;i<limit;i+=5){const x=margin+(v?w-margin*2-i:i);c.beginPath();c.moveTo(x,h-margin);c.lineTo(x,h-margin-(i%20===0?6:3));c.stroke();}
      }else{
        const r=Math.max(w,h)*.98;const light=c.createRadialGradient(w*.53,h*.48,0,w*.48,h*.55,r*.68);
        light.addColorStop(0,'rgba(137,207,221,.13)');light.addColorStop(.62,'rgba(45,119,150,.02)');light.addColorStop(1,'rgba(0,18,45,.34)');c.fillStyle=light;c.fillRect(0,0,w,h);
      }
      c.restore();c.restore();
    });
  }

  function leaf(ctx,base,tip,maxWidth,seed,blue,ghost,curve=0) {
    const dx=tip.x-base.x,dy=tip.y-base.y,len=Math.hypot(dx,dy);
    if(len<7)return;
    ctx.save();ctx.translate(base.x,base.y);ctx.rotate(Math.atan2(dy,dx));ctx.lineJoin='round';
    const rng=noise(seed);const n=38;const top=[],bottom=[],spine=[];
    const bow=t=>curve*Math.sin(Math.PI*t);
    const broad=t=>maxWidth*Math.sin(Math.PI * Math.pow(t,.87))**.9;
    for(let i=0;i<=n;i++){
      const t=i/n,w=broad(t),center=bow(t),tooth=(i%2?-.087:.036)*w;
      top.push(P(len*t,center-w-tooth-(rng()-.5)*w*.06));
      bottom.push(P(len*t,center+w*(.94+.09*Math.sin(5*t))+tooth+(rng()-.5)*w*.055));
      spine.push(P(len*t,center));
    }
    const border=[...top,...bottom.slice().reverse()];
    const borderColor=blue?(ghost?'rgba(169,206,231,.76)':'#a5cbd5'):'#65796a';
    const leftPaint=blue?(ghost?'rgba(136,184,218,.23)':'#82adbb'):
      grad(ctx,0,-maxWidth,len,maxWidth,[[0,'#708672'],[.28,'#849c85'],[.58,'#a2b19b'],[.80,'#bbc0aa'],[1,'#b2ba9f']]);
    const rightPaint=blue?(ghost?'rgba(127,171,209,.15)':'#5e8c9d'):
      grad(ctx,0,maxWidth,len,-maxWidth,[[0,'#657e70'],[.33,'#839b8b'],[.71,'#94a995'],[1,'#a6b39e']]);
    // A dark cut edge and a second sheet under the surface give the leaf thickness.
    ctx.save();ctx.translate(.7,1.8);
    if(!ghost){ctx.shadowBlur=3;ctx.shadowColor=blue?'rgba(5,20,38,.25)':'rgba(68,64,46,.21)';ctx.shadowOffsetY=1.8;}
    polygon(ctx,border,blue?'rgba(22,48,69,.68)':'#777e68');ctx.restore();
    polygon(ctx,[...top,...spine.slice().reverse()],leftPaint);
    polygon(ctx,[...bottom,...spine.slice().reverse()],rightPaint);
    const outline=polygon(ctx,border,null,borderColor,ghost?.72:.78);
    ctx.save();ctx.clip(outline);
    if(!ghost){
      for(const [t,f] of [[.3,-.28],[.65,.23],[.85,-.45]]){
        const x=t*len,y=bow(t)+f*broad(t),r=Math.max(1,maxWidth*1.3);
        const gl=ctx.createRadialGradient(x,y,0,x,y,r);
        gl.addColorStop(0,blue?'rgba(207,221,217,.17)':'rgba(226,219,176,.24)');
        gl.addColorStop(1,blue?'rgba(207,221,217,0)':'rgba(226,219,176,0)');
        ctx.fillStyle=gl;ctx.fillRect(x-r,y-r,2*r,2*r);
      }
    }
    const vcolor=blue?(ghost?'rgba(202,224,235,.73)':'rgba(220,235,226,.64)'):'rgba(220,222,193,.67)';
    const darkvein=blue?'rgba(78,124,143,.53)':'rgba(71,91,69,.48)';
    const veinCount=Math.max(5,Math.min(10,Math.round(len/10)));
    for(let i=1;i<=veinCount;i++){
      const t=i/(veinCount+1.8),forward=.12*(1-t*.5);
      for(const side of [-1,1]){
        const offset=side<0?0:.014,root=t+offset,et=Math.min(.985,root+forward);
        const start=P(root*len,bow(root)),end=P(et*len,bow(et)+side*broad(et)*.90);
        ctx.beginPath();ctx.moveTo(start.x,start.y);
        ctx.quadraticCurveTo(start.x+len*.038,start.y+side*broad(root)*.57,end.x,end.y);
        ctx.lineWidth=Math.max(.38,.87*(1-t*.53));ctx.strokeStyle=vcolor;ctx.stroke();
        if(i%2 && !ghost){
          const middle=between(start,end,.48);
          line(ctx,middle,P(middle.x+len*.062,middle.y+side*Math.min(2.8,maxWidth*.18)),darkvein,.48);
        }
      }
    }
    if(!ghost){
      for(let i=0;i<43;i++){
        const t=rng(),x=t*len,y=bow(t)+(rng()*2-1)*broad(t);
        line(ctx,P(x,y),P(x+1.8+rng()*3,y+(rng()-.5)*1.8),blue?'rgba(208,230,229,.17)':'rgba(59,79,62,.14)',.45);
      }
    }
    ctx.restore();
    const midPath=new Path2D();
    midPath.moveTo(0,bow(0));midPath.quadraticCurveTo(len*.46,curve*2,len,0);
    shape(ctx,midPath,null,blue?'rgba(224,231,213,.85)':'#bdc6a5',1.15);ctx.restore();
  }

  const petals=[
    ['M-3 -34 C-13 -32 -15 -16 -18 -3 Q-20 8 -31 15 Q-27 21 -19 22 Q-11 16 -7 10 C-2 -2 2 -18 -3 -34 Z',0],
    ['M-3 -33 C8 -35 16 -19 18 -5 Q22 13 32 17 Q29 21 24 22 Q16 22 12 13 C1 10 -1 -16 -3 -33Z',1],
    ['M-4 -34 C-14 -29 -17 -10 -20 2 Q-22 15 -26 20 Q-22 23 -16 23 Q-13 19 -8 18 C-2 14 1 -10 -4 -34Z',2],
    ['M0 -34 C7 -34 14 -22 17 -9 Q19 4 25 18 Q21 23 18 24 Q14 21 8 20 C2 12 -3 -12 0 -34Z',3],
    ['M-3 -35 C4 -30 6 -16 7 -4 Q8 11 13 20 Q8 21 3 27 Q0 28 -3 29 Q-7 22 -14 21 C-7 9 -7 -12 -3 -35Z',4]
  ];
  function bell(ctx,x,y,size=1,opts={}){
    const b=!!opts.blue,o=!!opts.overlay;
    ctx.save();ctx.translate(x,y);ctx.rotate(opts.angle||0);ctx.scale(size,size);ctx.lineJoin='round';ctx.lineCap='round';
    const edge=b?(o?'rgba(219,222,239,.91)':'#9ab6c9'):'#746882';
    const shadow=b?'rgba(4,20,46,.31)':'rgba(60,37,53,.38)';
    const tints=b?(o?[
      ['#91a9c6','#6585a7'],['#b2c7dd','#8498b8'],['#a5bfd7','#7d97b0'],['#b1c8db','#90a8c1'],['#becee0','#94aac6']]:
      [['#93afc1','#698ba8'],['#a7bdcf','#6a89a4'],['#aec5d0','#829bb2'],['#bdd1d6','#819cb5'],['#c9d3d9','#829eb8']]):
      [['#a090af','#73617f'],['#b8a2c3','#887397'],['#d4c1da','#9b7ca9'],['#c9afd0','#937ca6'],['#e2cfe4','#af91bf']];
    ctx.save();ctx.translate(.8,3);ctx.shadowBlur=5;ctx.shadowOffsetY=0.8;ctx.shadowColor=shadow;
    shape(ctx,'M-4 -33 C-20 -26 -12 -3 -30 17 Q-24 23 -17 22 Q-10 20 -4 29 Q8 30 14 22 Q23 26 31 18 C16 4 18 -29 -4 -33Z',
      b?'#495d78':'#817284');ctx.restore();
    for(const [d,i] of petals){
      const fill=grad(ctx,-14,-28,13,23,[[0,tints[i][0]],[.49,tints[i][0]],[1,tints[i][1]]]);
      shape(ctx,d,fill,edge,i===4?.72:.58);
    }
    // The rolled lips reveal a narrow violet underside beneath the pale paper faces.
    shape(ctx,'M-31 15 Q-28 20 -19 21 Q-22 24 -25 23 Q-29 23 -31 19Z',b?'#708aa4':'#806588',null);
    shape(ctx,'M-26 20 Q-21 23 -16 23 L-19 25 Q-23 26 -27 22Z',b?'#8399b4':'#947699',null);
    shape(ctx,'M16 21 Q23 23 31 17 Q30 23 24 24 Q19 25 16 23Z',b?'#768da9':'#82668d',null);
    shape(ctx,'M-14 21 Q-8 21 -3 29 Q1 29 5 24 Q3 29 -.5 31 Q-3 33 -6 29 Q-9 24 -14 23Z',b?'#8ca1bb':'#92759f',null);
    shape(ctx,'M-3 -33 C-5 -16 -10 7 -13 21 Q-8 20 -3 29 Q2 22 3 19 C1 7 -1 -16 -3 -33Z',b?'rgba(220,226,232,.24)':'rgba(248,226,239,.47)');
    shape(ctx,'M0 -33 C8 -18 9 5 14 18 Q18 20 18 24 C13 12 14 -17 0 -33Z',b?'rgba(228,233,233,.20)':'rgba(248,223,236,.37)');
    shape(ctx,'M-15 21 Q-7 22 -3 29 Q2 27 4 24',null,b?'#e2e6db':'#e8d3dd',1.2);
    shape(ctx,'M18 24 Q21 24 25 18 M-26 20 Q-23 22 -18 22',null,b?'#cbdcd9':'#e4cbd7',1.1);
    if(!o){
      // Fine converging veins follow the strain lines of each petal rather than the route.
      for(const [topX,endX,endY] of [[-5,-20,18],[-5,-16,18],[-3,-8,20],[-2,-2,24],[-1,5,20],[1,14,18],[2,20,17],[3,24,17]]){
        const col=b?'rgba(210,224,227,.31)':'rgba(252,232,235,.40)';
        const v=new Path2D();v.moveTo(topX,-28);v.bezierCurveTo(topX-1,-18,endX*.49,2,endX,endY);
        shape(ctx,v,null,col,.62);
      }
      const rng=noise(781);
      for(let i=0;i<16;i++){
        const ox=(rng()-.5)*18,oy=-25+rng()*24;
        const g=grad(ctx,ox,oy,ox+2,oy+9,[[0,b?'rgba(54,83,112,0)':'rgba(105,85,119,0)'],[1,b?'rgba(73,101,127,.37)':'rgba(109,81,117,.29)']]);
        shape(ctx,'M'+ox+' '+oy+'q-1 6 1.5 10',null,g,.44);
      }
    }
    // Calyx and two stamens peeking out of the rolled lip.
    shape(ctx,'M-3 -38 Q-10 -39 -12 -30 L-7 -32 L-7 -26 L-2 -32 L4 -26 L4 -32 L10 -29 Q7 -36 -3 -38Z',
      b?'#a6bdbe':'#879a74',b?'#7f9eac':'#6e8161',.68);
    shape(ctx,'M-2 -34 Q0 -37 4 -32',null,b?'#c9dad0':'#c1c8a0',.8);
    shape(ctx,'M-17 22 Q-17 25 -16 27 M13 22 Q14 24 14 26',null,b?'#c3c6a8':'#a3916e',.8);
    ctx.fillStyle=b?'#c3c2ae':'#b1995e';
    for(const a of [[-15.8,27.3],[14,26.6]]){ctx.beginPath();ctx.ellipse(a[0],a[1],.8,1.5,-.18,0,TAU);ctx.fill();}
    ctx.restore();
  }

  function stalk(c,a,b,mid,w,blue,ghost){
    const d=new Path2D();d.moveTo(a.x,a.y);d.quadraticCurveTo(mid.x,mid.y,b.x,b.y);
    c.save();c.translate(1.1,1.55);shape(c,d,null,blue?'rgba(7,27,50,.35)':'rgba(77,77,57,.25)',w+1);c.restore();
    shape(c,d,null,blue?(ghost?'#83a6bc':'#88a9ac'):'#76866b',w);
    c.save();c.translate(-.62,-.55);shape(c,d,null,blue?(ghost?'rgba(220,227,232,.77)':'#c4d7c7'):'#c4c5a1',Math.max(.7,w*.33));c.restore();
  }
  function roots(c,p,k,blue,ghost){
    const rng=noise(7294),ink=blue?'#9cb6b4':'#998c76',light=blue?'rgba(194,210,200,.78)':'rgba(181,165,139,.91)';
    c.save();c.translate(p.x,p.y);c.scale(k,k);c.lineCap='round';
    for(let i=0;i<15;i++){
      const spread=(i-7)*3.6+(rng()-.5)*4,depth=18+rng()*17-(Math.abs(i-7)*1.1);
      const root=new Path2D();root.moveTo((i-7)*.39,-1);
      root.bezierCurveTo(spread*.30,7,spread*.44,depth*.75,spread,depth);
      shape(c,root,null,ghost?light:ink,i===7?1.3:.63);
      if(!ghost && i%3!==1) {
        const f=rng();const start=P(spread*.58,depth*.70);
        const dir=i<7?-1:1;line(c,start,P(start.x+dir*(3+4*f),start.y+2+3*f),light,.49);
      }
    }
    c.restore();
  }

  function nodeSet(input) {
    const lookup=Array.isArray(input)?Object.fromEntries(input.map(p=>[p.id,p])):(input||{});
    const p={};
    for(const id of Object.keys(standard)){
      const t=lookup[id],v=Array.isArray(t)?P(t[0],t[1]):t;
      p[id]=v&&Number.isFinite(v.x)&&Number.isFinite(v.y)?P(v.x,v.y):standard[id];
    }
    return p;
  }

  function drawPlant(c,p,options){
    const blue=!!options.blue,ghost=!!options.overlay,variant=Number(options.variant)||0;
    const k=Number(options.scale)||1.0, flip=variant%2===1?-1:1;
    const bloomSize=1.17*k;
    c.save();c.lineCap='round';c.lineJoin='round';
    roots(c,p.root,k,blue,ghost);
    const branchA=p.joint,branchB=p.fork;
    const c1=between(p.root,branchA,.45);c1.x-=9*k;
    const c2=between(branchA,branchB,.50);c2.x+=6*k;
    const leaf1=between(branchB,p.upper,.24);
    const leaf2=between(branchA,p.lower,.26);
    const leftSpring=between(branchA,p.leaf,.6);leftSpring.y+=8*k;
    const pedicel=P(p.flower.x-3*bloomSize,p.flower.y-37*bloomSize);
    // Slender line arches above the calyx before turning down into the bell.
    const crown=between(branchB,pedicel,.66);
    crown.x-=25*k*flip;crown.y-=30*k;
    const origin=between(branchA,branchB,.67);
    stalk(c,p.root,branchA,c1,5.0*k,blue,ghost);
    stalk(c,branchA,branchB,c2,4.15*k,blue,ghost);
    stalk(c,branchB,crown,P(branchB.x+2*k*flip,crown.y+14*k),3.15*k,blue,ghost);
    stalk(c,crown,pedicel,P(pedicel.x-4*k*flip,pedicel.y-31*k),2.0*k,blue,ghost);
    stalk(c,branchA,p.leaf,leftSpring,2.5*k,blue,ghost);
    stalk(c,branchA,leaf2,P(leaf2.x-12*k,leaf2.y+7*k),2.6*k,blue,ghost);
    stalk(c,branchB,leaf1,P(leaf1.x-8*k,leaf1.y+5*k),2.45*k,blue,ghost);
    // Two opposite leaves share the upper stem node; the subordinate one stays short.
    const miniBase=P(branchB.x-13*k,branchB.y-.5*k);
    stalk(c,branchB,miniBase,P(branchB.x-7*k,branchB.y+1*k),1.7*k,blue,ghost);
    const miniTip=P(miniBase.x-(variant?44:53)*k,miniBase.y-(variant?13:31)*k);
    leaf(c,miniBase,miniTip,7.4*k,16,blue,ghost,3*k);
    // Small stipules remain close to the axis, away from the playable tips.
    if(!ghost){
      leaf(c,origin,P(origin.x+18*k,origin.y-13*k),3.5*k,821,blue,ghost,-.9*k);
      const cb=between(crown,pedicel,.08);
      leaf(c,cb,P(cb.x-19*k*flip,cb.y-13*k),3.4*k,544,blue,ghost,.4*k);
    }
    leaf(c,p.leaf,p.tip,13.3*k,715,blue,ghost,variant?-3*k:-4*k);
    leaf(c,leaf2,p.lower,13.7*k,194,blue,ghost,variant?-2.3*k:2.1*k);
    leaf(c,leaf1,p.upper,11.5*k,152,blue,ghost,-2*k);
    bell(c,p.flower.x,p.flower.y,bloomSize,{blue,overlay:ghost});
    c.restore();
  }

  // Longitudinal folds use two painted paper faces and a displaced cut edge.
  // All roots and tips are specified in graph coordinates so editions can be overlaid.
  function localBlade(c,base,tip,width,style,opts={}) {
    const dx=tip.x-base.x,dy=tip.y-base.y,length=Math.hypot(dx,dy);
    if(length<2)return;
    const bend=opts.bend||0;
    const arch=t=>bend*Math.sin(Math.PI*t);
    const profile=t=>Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(t,opts.taper||.86))),opts.power||.86);
    const p=new Path2D(),h=new Path2D(),m=new Path2D();
    const n=30,top=[],bottom=[],spine=[];
    for(let j=0;j<=n;j++){
      const t=j/n, y=arch(t),w=width*profile(t);
      const teeth=opts.lobes?.22*Math.sin(Math.PI*(opts.lobes*t*2-.12))*w:0;
      top.push(P(length*t,y-w-teeth));
      bottom.push(P(length*t,y+w*.96+teeth));
      spine.push(P(length*t,y));
    }
    const trace=(path,list)=>{path.moveTo(list[0].x,list[0].y);for(const v of list.slice(1))path.lineTo(v.x,v.y);path.closePath();};
    trace(p,[...top,...bottom.slice().reverse()]);
    trace(h,[...top,...spine.slice().reverse()]);
    m.moveTo(0,0);for(const v of spine.slice(1))m.lineTo(v.x,v.y);
    c.save();c.translate(base.x,base.y);c.rotate(Math.atan2(dy,dx));c.lineJoin='round';c.lineCap='round';
    c.save();c.translate(.4,Math.max(.75,width*.09));shape(c,p,style.edge);c.restore();
    shape(c,p,grad(c,0,0,length,width,[[0,style.dark],[.60,style.face],[1,style.dark]]),style.edge,.54);
    shape(c,h,grad(c,0,-width,length,width,[[0,style.face],[.52,style.light],[1,style.face]]));
    if(opts.veins!==false){
      c.save();c.clip(p);
      const count=Math.max(3,Math.min(11,Math.round(length/7)));
      for(let i=1;i<=count;i++){
        const t=i/(count+1.5),u=Math.min(.98,t+.16);
        for(const side of [-1,1]){
          const a=arch(t),b=arch(u)+side*width*profile(u)*.85;
          const v=new Path2D();v.moveTo(t*length,a);v.quadraticCurveTo((t+.07)*length,a+(b-a)*.72,u*length,b);
          shape(c,v,null,style.vein,.43);
        }
      }
      c.restore();
    }
    shape(c,m,null,style.rib,Math.min(1.15,Math.max(.36,width*.09)));
    c.restore();
  }

  function fernFrond(c,base,tip,breadth,blue,ghost,sori=false,curve=0) {
    const dx=tip.x-base.x,dy=tip.y-base.y,len=Math.hypot(dx,dy);
    if(len<8)return;
    const ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
    const point=(t,q=0)=>P(base.x+ux*len*t+nx*(q+curve*Math.sin(Math.PI*t)),base.y+uy*len*t+ny*(q+curve*Math.sin(Math.PI*t)));
    const a=blue?{edge:'#435f72',dark:'#526f88',face:'#97bdc4',light:'#c6d8cd',vein:'#c8d9d2',rib:'#b2d0c7'}:
      {edge:'#576852',dark:'#496b5f',face:'#799a73',light:'#adbb8e',vein:'#c6cf9f',rib:'#b4be8c'};
    const b=blue?{...a,face:'#6f96a5',light:'#acc9cb'}:{...a,dark:'#3c635b',face:'#68907e',light:'#95aa83'};
    const count=Math.min(13,Math.max(5,Math.round(len/10)));
    const rootColor=blue?'#92b4b7':'#76815a';
    stalk(c,base,tip,point(.51,curve*.58),1.7,blue,ghost);
    for(let i=0;i<count;i++){
      const t=.075+(i/(count))* .84;
      const width=breadth*(.37+.73*Math.sin(Math.pow(t,.69)*Math.PI))*(1-.29*t);
      for(const side of [-1,1]){
        const frac=t+(side===1?.026:0);
        const u=Math.min(.985,frac+.06+.095*(1-frac));
        const origin=point(frac),end=point(u,side*width*(side===1?.91:1));
        localBlade(c,origin,end,Math.max(1.1,width*.14),side===1?b:a,{bend:side*width*.07,lobes:3,taper:.78,power:.95,veins:!ghost});
        if(sori&&i>1&&i<count-2&&!ghost){
          const bx=end.x-origin.x,by=end.y-origin.y,ll=Math.hypot(bx,by),vx=-by/ll,vy=bx/ll;
          for(const f of [.42,.61,.78])for(const flank of [-1,1]){
            const pt=between(origin,end,f),ox=vx*flank*width*.047,oy=vy*flank*width*.047;
            c.fillStyle=blue?'#cfcbaf':'#a76539';c.beginPath();c.ellipse(pt.x+ox,pt.y+oy,Math.max(.55,width/37),Math.max(.36,width/62),Math.atan2(by,bx),0,TAU);c.fill();
          }
        }
      }
    }
    localBlade(c,point(.865),tip,Math.min(2.8,breadth*.1),a,{bend:1.25,lobes:2});
    const central=new Path2D();central.moveTo(base.x,base.y);central.quadraticCurveTo(point(.5,curve).x,point(.5,curve).y,tip.x,tip.y);
    shape(c,central,null,rootColor,.67);
  }

  function fiddlehead(c,x,y,s,blue,ghost) {
    // A rolled young frond in side view; its tip turns inward through a complete spiral.
    const edge=blue?'#7799a8':'#55765e',under=blue?'#526d82':'#617757';
    const pale=blue?'#c4d8cf':'#aabd85',face=blue?'#93b9bd':'#92a776',gold=blue?'#e1d2a6':'#a77943';
    c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
    const roll='M-12 31 C-21 24 -28 12 -25 -2 C-22 -19 -6 -30 9 -26 C25 -22 31 -8 26 5 C22 17 10 23 -1 18 C-10 14 -13 6 -10 -.6 C-7 -8 2 -12 9 -8 C15 -6 16 1 13 5 C10 9 5 10 2 7 C1 6 .3 4 1.6 3 C.8 6 5 7 7.5 4.3 C10.9 .7 7 -4.1 2.1 -3.3 C-3 -2.8 -5 2.6 -2 7 C1.7 13 10.8 13.6 16.9 7.5 C24 -1.4 20 -13.4 10 -17.2 C-3.5 -22.4 -15 -12.5 -17.2 .9 C-19.3 12 -11 25 -5 29 Z';
    c.save();c.translate(1.4,2.1);shape(c,roll,under);c.restore();
    shape(c,roll,grad(c,-20,-26,18,22,[[0,pale],[.40,face],[.78,pale],[1,face]]),edge,.8);
    shape(c,'M-11 28 C-21 12 -25 0 -17 -13 C-9 -26 7 -29 17 -18 C27 -9 24 5 16 12 C10 18 1 16 -4 11',null,blue?'#d2ded0':'#c8ca9a',1.2);
    const rng=noise(34113);
    for(let i=0;i<23;i++){
      const a=i/23*Math.PI*1.85+Math.PI*.94,r=23.7+(rng()-.5)*1.0;const px=1.5+Math.cos(a)*r,py=-2+Math.sin(a)*r;
      const ang=a+.62;
      c.save();c.translate(px,py);c.rotate(ang);
      shape(c,'M-2.1 -.35 Q-.4 -3 2.6 -2.65 Q1.55 -.32 0 .45Z',i%3===0?gold:face,edge,.43);c.restore();
    }
    if(!ghost){for(let i=0;i<17;i++){
      const a=-Math.PI+.18*i,r=23.3;const px=1+Math.cos(a)*r,py=-2+Math.sin(a)*r;
      line(c,P(px,py),P(px+Math.cos(a+.33)*2.8,py+Math.sin(a+.33)*2.8),gold,.48);
    }}
    c.restore();
  }

  function fern(c,p,opts){
    const b=!!opts.blue,g=!!opts.overlay,k=Number(opts.scale)||1,v=Number(opts.variant)||0;
    c.save();c.lineCap='round';c.lineJoin='round';
    roots(c,p.root,.75*k,b,g);
    // Compressed scaly rhizome at the base, linked to the graph's rooting point.
    c.save();c.translate(p.root.x,p.root.y+3*k);c.scale(k,k);c.rotate(-.1);
    shape(c,'M-23 3 Q-14 -2 -6 .5 Q1 -5 11 -3 Q18 -4 24 -1 Q18 3 13 3 Q1 4 -8 5 Q-17 7 -23 3Z',
      b?'#728f98':'#8c795a',b?'#9eb5b4':'#766549',.8);
    for(let i=0;i<9;i++){
      const xx=-17+i*4;shape(c,'M'+xx+' 4 q.2 -3 3.2 -4.4',null,b?'#b5c5bb':'#b6a680',.65);
    }c.restore();
    stalk(c,p.root,p.joint,between(p.root,p.joint,.46),5*k,b,g);
    stalk(c,p.joint,p.fork,between(p.joint,p.fork,.5),4.4*k,b,g);
    // Lower branches terminate in pinnae, the upper terminal is a coiled frond.
    const attachment=P(p.flower.x-8*k,p.flower.y+30*k),mid=between(p.fork,attachment,.55);
    stalk(c,p.fork,attachment,P(mid.x-14*k,mid.y+10*k),3.8*k,b,g);
    fernFrond(c,p.joint,p.lower,21*k,b,g,true,4*k);
    fernFrond(c,p.leaf,p.tip,18*k,b,g,true,-4*k);
    stalk(c,p.joint,p.leaf,P((p.joint.x+p.leaf.x)/2,(p.joint.y+p.leaf.y)/2+2*k),2.7*k,b,g);
    fernFrond(c,p.fork,p.upper,21*k,b,g,true,-3*k);
    // Short, unmarked branch distinguishes the printed specimen from the traversable ink trace.
    const extra=between(p.joint,p.fork,.71);
    fernFrond(c,extra,P(extra.x-(v?52:63)*k,extra.y-39*k),10*k,b,g,false,-1.5*k);
    const fo=between(p.fork,attachment,.37);
    fernFrond(c,fo,P(fo.x-32*k,fo.y-32*k),8*k,b,g,false,-1.2*k);
    fiddlehead(c,p.flower.x,p.flower.y,1.08*k,b,g);c.restore();
  }

  function orchidPetal(c,x,y,ang,length,width,curve,blue,layer,seed){
    // Petals and sepals have a central raised fold, a pale ridge and fine colour flecks.
    const colors=blue?[
      ['#53788e','#91b1be','#b5c9cb','#527084'],['#718ca6','#a9becc','#d7d8d7','#637c96'],
      ['#7389a5','#b7c5d4','#e0dae0','#667d99']]:
      [['#937475','#cfaba0','#eed6b8','#8c696d'],['#b38a96','#dfb7bb','#f3d8d1','#9d7182'],
       ['#a3778f','#ddb8c9','#f6dbe2','#947083']];
    const col=colors[layer],l=length,w=width;
    c.save();c.translate(x,y);c.rotate(ang);
    const shade=grad(c,0,0,l,0,[[0,col[0]],[.47,col[1]],[.78,col[2]],[1,col[1]]]);
    const a=P(l*.27,-w*.48+curve*.12),d=P(l*.61,-w+curve*.63),t=P(l,curve),e=P(l*.59,w*.63+curve*.76);
    const path=new Path2D();path.moveTo(0,0);path.bezierCurveTo(a.x,a.y,d.x,d.y,t.x,t.y);
    path.bezierCurveTo(l*.77,curve+w*.19,e.x,e.y,l*.34,w*.47+curve*.21);path.quadraticCurveTo(l*.12,w*.15,0,0);path.closePath();
    c.save();c.translate(1.1,1.9);shape(c,path,col[0]);c.restore();shape(c,path,shade,col[3],.65);
    const fold=new Path2D();fold.moveTo(0,0);fold.bezierCurveTo(a.x,a.y,d.x,d.y,t.x,t.y);
    fold.bezierCurveTo(l*.71,curve+w*.13,l*.36,curve*.04,0,0);fold.closePath();shape(c,fold,col[1]);
    c.save();c.clip(path);
    const rng=noise(seed);
    for(let i=0;i<17;i++){
       const tt=rng(),yy=curve*tt*tt+(rng()-.5)*w*.6;
       if(i%3){shape(c,'M'+(tt*l)+' '+yy+' q2 -.2 4 -1',null,blue?'rgba(223,230,235,.38)':'rgba(255,240,222,.47)',.5);}
       else{c.fillStyle=blue?'rgba(87,102,149,.55)':'rgba(152,82,103,.46)';c.beginPath();c.ellipse(tt*l,yy,1.4,.5,-.13,0,TAU);c.fill();}
    }
    const vein=new Path2D();vein.moveTo(2,0);vein.quadraticCurveTo(.53*l,.10*curve,l,curve);shape(c,vein,null,col[2],1.02);
    c.restore();c.restore();
  }

  function orchidBloom(c,x,y,k,blue,ghost,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
    // Three pointed sepals, two oblique petals, one broad pleated lip.
    orchidPetal(c,0,0,-1.76,40,15,1,blue,0,1001);
    orchidPetal(c,-.6,1,2.53,40,13.4,-4,blue,0,1011);
    orchidPetal(c,.7,1,.49,42,14,3.5,blue,0,1014);
    orchidPetal(c,0,0,-2.67,43,19,-4.5,blue,1,1019);
    orchidPetal(c,0,0,-.50,43,20,4.7,blue,1,1021);
    c.save();c.translate(.7,1.8);
    shape(c,'M-3 -3 C-7 2 -13 7 -12 14 Q-18 19 -18 24 Q-16 27 -11 26 Q-8 35 -3 33 Q0 36 5 33 Q11 35 15 26 Q20 26 20 21 Q15 16 12 14 C10 7 5 3 4 -3 Z',
      blue?'#65809c':'#86566d');c.restore();
    const lip='M-3 -3 C-7 2 -13 7 -12 14 Q-18 19 -18 24 Q-16 27 -11 26 Q-8 35 -3 33 Q0 36 5 33 Q11 35 15 26 Q20 26 20 21 Q15 16 12 14 C10 7 5 3 4 -3 Z';
    const lipFill=grad(c,0,0,3,32,blue?[[0,'#d2c4a0'],[.46,'#a8b6cf'],[1,'#a2a6c5']]:[[0,'#e0b776'],[.43,'#dc9ea7'],[1,'#af748f']]);
    shape(c,lip,lipFill,blue?'#7891ab':'#956a7d',.72);
    shape(c,'M-1 1 Q-6 8 -5 15 L-11 26 Q-8 30 -3 32 Q-1 22 1 18 Q4 13 2 1Z',blue?'#c1c0d1':'#e7b8c3');
    shape(c,'M1 2 Q6 12 4 18 L5 32 Q9 34 14 26 Q9 23 8 17 8 11 4 3Z',blue?'#a7accd':'#d49bad');
    for(let i=-3;i<=3;i++){
      const z=2.4*i;shape(c,'M'+(i*.65)+' 1 Q'+(z*.8)+' 9 '+z+' 15',null,blue?'#a38778':'#aa7753',.75);
      if(!ghost){c.fillStyle=blue?'#8893af':'#a8748b';for(let j=0;j<3;j++){
        c.beginPath();c.ellipse(z*(1.05+j*.18),17+j*2.5+.6*Math.abs(i),.58,.95,-i*.09,0,TAU);c.fill();
      }}
    }
    shape(c,'M-5 -.4 Q-6 -6 -1 -7.2 Q2 -8.2 5 -4.2 Q6 -.9 3 2.5 L1.1 5 L-.4 2.3 Q-3 3.3 -5 -.4Z',
      blue?'#dfdcc5':'#f3dec2',blue?'#9caeb2':'#b9987b',.7);
    shape(c,'M-.7 -.3 Q1 -3 3 -.6',null,blue?'#bca87f':'#d4a145',1.6);c.restore();
  }

  function orchid(c,p,opts){
    const b=!!opts.blue,g=!!opts.overlay,k=Number(opts.scale)||1,v=Number(opts.variant)||0;
    const leafStyle=b?{edge:'#557485',dark:'#43677a',face:'#7899a1',light:'#abc4bd',vein:'#cedcd4',rib:'#b1cec2'}:
       {edge:'#50695b',dark:'#4d766c',face:'#689484',light:'#9eb09b',vein:'#afc4a2',rib:'#a9ba8c'};
    c.save();c.lineCap='round';c.lineJoin='round';
    // Four spreading aerial roots have thick silvery outer tissue and coloured tips.
    for(const [i,d] of [[0,-1],[1,1],[2,-1],[3,1]]){
      const x=p.root.x,y=p.root.y;
      const r=new Path2D();r.moveTo(x+(i-1.5)*1.8*k,y);
      const length=(20+i*4)*k;r.bezierCurveTo(x+d*11*k,y+4*k,x+d*7*k,y+18*k,x+d*length,y+(13+i*4)*k);
      shape(c,r,null,b?'#69879c':'#879187',2.7*k);c.save();c.translate(0,-.65*k);shape(c,r,null,b?'#b4cccb':'#bac3ad',1.25*k);c.restore();
      line(c,P(x+d*(length-2*k),y+(13+i*4)*k),P(x+d*(length+2*k),y+(12+i*4)*k),b?'#99acb3':'#a7ac74',1.6*k);
    }
    const a=between(p.root,p.joint,.50),d=between(p.joint,p.fork,.50);a.x-=4*k;d.x+=3*k;
    stalk(c,p.root,p.joint,a,5.2*k,b,g);stalk(c,p.joint,p.fork,d,3.7*k,b,g);
    // Tapered parallel-veined leaves and overlapping sheaths typical of this fictional orchid.
    const axisToLeaf=between(p.joint,p.leaf,.5);axisToLeaf.y+=4*k;
    stalk(c,p.joint,p.leaf,axisToLeaf,2.6*k,b,g);
    const multi=(x,y,w,q)=>{
      localBlade(c,x,y,w,leafStyle,{bend:q,taper:.76,power:.71,veins:false});
      const dx=y.x-x.x,dy=y.y-x.y,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
      for(const f of [-.57,-.3,.36,.65]){
        const m=between(x,y,.5);m.x+=nx*(q+w*f)*1.70;m.y+=ny*(q+w*f)*1.70;
        const v=new Path2D();v.moveTo(x.x,x.y);v.quadraticCurveTo(m.x,m.y,y.x,y.y);
        shape(c,v,null,b?'rgba(206,226,223,.52)':'rgba(199,216,182,.58)',.54*k);
      }
    };
    multi(p.leaf,p.tip,15*k,-5*k);multi(p.joint,p.lower,17*k,6*k);
    const extra=between(p.root,p.joint,.56);
    multi(extra,P(extra.x-(v?31:43)*k,extra.y-56*k),8*k,5*k);
    const sub=between(p.joint,p.fork,.55);
    multi(sub,P(sub.x-21*k,sub.y-46*k),6*k,1.5*k);
    const margin=between(p.fork,p.upper,.36);
    stalk(c,p.fork,margin,between(p.fork,margin,.52),2.6*k,b,g);
    multi(margin,p.upper,8*k,-2.5*k);
    const stalkMid=between(p.fork,p.flower,.47);stalkMid.x-=4*k;
    stalk(c,p.fork,p.flower,stalkMid,3.0*k,b,g);
    const budAt=between(p.fork,p.flower,.55), bud=P(budAt.x-21*k,budAt.y-20*k);
    stalk(c,budAt,bud,P(budAt.x-9*k,budAt.y-20*k),1.6*k,b,g);
    c.save();c.translate(bud.x,bud.y);c.scale(k,k);c.rotate(-.45);
    shape(c,'M0 7 Q-7 2 -5 -7 Q-2 -13 2 -14 Q9 -5 4 3Z',b?'#abb5c6':'#c8a3af',b?'#7990a0':'#927d80',.7);
    shape(c,'M0 7 Q-2 -3 2 -14',null,b?'#d3d6d4':'#edc7c4',.66);c.restore();
    orchidBloom(c,p.flower.x,p.flower.y,1.15*k,b,g,v?.11:-.12);
    c.restore();
  }

  function speciesIndex(options) {
    const value=String(options.speciesId??options.species??0).toLowerCase();
    if(['fh-002','1','fern','foldtide','折潮蕨'].includes(value))return 1;
    if(['fh-003','2','orchid','starseam','星縫蘭'].includes(value))return 2;
    return 0;
  }

  const portraits=[drawPlant,fern,orchid];
  function plant(ctx,input,options={}){
    const p=nodeSet(input),k=Number(options.scale)||1;
    const key='plant:'+Object.values(p).map(v=>v.x+','+v.y).join('/')+':'+
     [speciesIndex(options),Number(!!options.blue),Number(!!options.overlay),options.variant||0,k].join(',');
    const xs=Object.values(p).map(q=>q.x),ys=Object.values(p).map(q=>q.y);
    const l=Math.floor(Math.min(...xs)-85*k),t=Math.floor(Math.min(...ys)-95*k);
    const w=Math.ceil(Math.max(...xs)-l+50*k),h=Math.ceil(Math.max(...ys)-t+50*k);
    ctx.save();ctx.globalAlpha*=options.alpha==null?1:Math.max(0,Math.min(1,options.alpha));
    cachedLayer(ctx,key,l,t,w,h,c=>portraits[speciesIndex(options)](c,p,options));ctx.restore();
  }
  function bug(ctx,x,y,opts={}){
    const size=opts.scale||1, angle=opts.angle||0, tm=Number.isFinite(opts.time)?opts.time:0;
    const blue=!!opts.blue;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);ctx.lineCap='round';ctx.lineJoin='round';
    ctx.shadowColor=blue?'rgba(1,14,26,.5)':'rgba(53,43,35,.37)';ctx.shadowBlur=2.7;ctx.shadowOffsetY=1.1;
    const leg=blue?'#d6bb9b':'#423d37';
    for(let side of [-1,1]){
      for(let i=0;i<3;i++){
        const sy=-2.5+3.9*i,amp=tm?Math.sin(tm*.017+side*1.6+i*2.1)*1.2:0;
        const legPath=new Path2D();legPath.moveTo(side*3.4,sy);
        legPath.lineTo(side*(5.8+.42*i),sy+(.5-i)*1.6);
        legPath.lineTo(side*(7.6+.5*i),sy+amp+(i-1)*2.2);shape(ctx,legPath,null,leg,.85);
      }
    }
    ctx.shadowColor='transparent';
    shape(ctx,'M-4.6 -3.7 Q-5.1 -8.9 -.1 -9 Q5 -9 4.5 -3.7Z',blue?'#6a574b':'#493f37','#312d29',.8);
    shape(ctx,'M-3 -8 Q-6 -12 -8 -11 M2.7 -8 Q5 -12 7 -12',null,leg,.85);
    const shell='M0 -6 C4.1 -6.5 6.5 -2.1 6.2 2.7 C6 7.1 3.2 9.2 0 9.4 C-3.2 9.5 -6.2 6.6 -6.2 2 C-6.4 -2.8 -4.2 -6 .0 -6Z';
    const fill=grad(ctx,-6,0,6,1,[[0,'#753e31'],[.23,'#c36a43'],[.52,'#a24a36'],[.72,'#d48050'],[1,'#774738']]);
    shape(ctx,shell,fill,blue?'#e2c7a4':'#523d32',1.05);
    shape(ctx,'M0 -5.5 C-.7 -2 .1 4 0 8.8',null,'#603b33',.85);
    shape(ctx,'M-3 -3 C-4.4 -1 -4.3 1.3 -4 2.7 M1.7 -3.8 Q3.3 -4.5 4 -2.4',null,'#f5bc84',.8);
    if(opts.carrying){
      const beadFill=grad(ctx,-3,0,4,9,[[0,'#b4e4d9'],[.34,'#598998'],[.78,'#2a5566'],[1,'#1e3e4d']]);
      shape(ctx,'M0 -2 C1 1 5.1 2.5 4.3 6 C4 9 -1 10 -3.2 7.1 C-5 4.5 -2.1 1.4 0 -2Z',beadFill,blue?'#ffebbe':'#ecd9ac',1.3);
      shape(ctx,'M-1 3 Q-2.4 4.2 -2 5.7',null,'#ecf6e6',1.0);
    }
    ctx.restore();
  }
  function actionPulse(c,kind,p,u,view){
    // Time is supplied by the game's animation loop. Finishing a gesture leaves no timer running.
    const {w,h,blue,fromRight}=view;
    c.save();
    if(kind==='cross'){
      const phase=fromRight?u:1-u,x=phase*w,breadth=Math.min(72,w*.13);
      const fold=grad(c,x-breadth,0,x+breadth,0,[[0,'rgba(20,44,39,0)'],[.38,'rgba(44,61,44,.12)'],[.52,'rgba(255,247,210,.74)'],[.58,'rgba(183,161,115,.41)'],[1,'rgba(255,244,207,0)']]);
      c.globalAlpha=Math.sin(Math.PI*u);c.fillStyle=fold;c.fillRect(x-breadth,0,2*breadth,h);
    }
    const radius=kind==='win'?15+46*u:8+24*u;
    const color=kind==='collect'?'#42859a':kind==='stamp'?'#ab7048':blue?'#ffe4a3':'#97783d';
    c.globalAlpha=.9*(1-u);c.lineWidth=1.9;c.strokeStyle=color;c.beginPath();c.arc(p.x,p.y,radius,0,Math.PI*2);c.stroke();
    if(kind==='stamp'||kind==='win'){c.lineWidth=.8;c.beginPath();c.arc(p.x,p.y,radius+4,0,Math.PI*2);c.stroke();}
    const counts=kind==='win'?15:kind==='collect'?8:5;
    c.fillStyle=color;
    for(let i=0;i<counts;i++){
      const a=i*Math.PI*2/counts+.34,r=radius+5+(i%3)*u*7;
      c.save();c.translate(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);c.rotate(a+u*.45);c.fillRect(-2,-.9,4.2,1.8);c.restore();
    }
    c.restore();
  }
  function loupe(c,canvas,p,w,h,dpr){
    const r=Math.min(52,w*.105,h*.15),magnification=1.9,sample=r/magnification;
    const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
    const sx=clamp(p.x,sample,w-sample),sy=clamp(p.y,sample,h-sample);
    // Keep the target and its magnification visible together, even in a narrow viewport.
    const cx=clamp(p.x+(p.x>w*.6?-1:1)*(r+18),r+10,w-r-11);
    const cy=clamp(p.y+(p.y<h*.48?1:-1)*(r+12),r+8,h-r-10);
    c.save();c.strokeStyle='#836b45';c.lineWidth=1;c.setLineDash([2,3]);
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(cx,cy);c.stroke();c.setLineDash([]);
    const angle=p.x>w*.6?2.35:.78;
    c.save();c.translate(cx,cy);c.rotate(angle);
    c.lineCap='round';c.strokeStyle='#57452e';c.lineWidth=8;c.beginPath();c.moveTo(r*.9,0);c.lineTo(r+15,0);c.stroke();
    c.strokeStyle='#c5ac70';c.lineWidth=3;c.stroke();c.restore();
    c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();
    c.drawImage(canvas,(sx-sample)*dpr,(sy-sample)*dpr,2*sample*dpr,2*sample*dpr,cx-r,cy-r,r*2,r*2);
    c.fillStyle=grad(c,cx-r,cy-r,cx+r,cy+r,[[0,'rgba(255,251,204,.29)'],[.4,'rgba(255,255,255,0)'],[1,'rgba(50,80,81,.09)']]);
    c.fillRect(cx-r,cy-r,r*2,r*2);c.restore();
    for(const [offset,color,width] of [[2,'#473a2a',4],[1,'#d7c28c',3],[-2,'#736348',1.5]]){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(cx,cy,r+offset,0,Math.PI*2);c.stroke();
    }
    c.lineWidth=1;c.strokeStyle='#795f3c';c.beginPath();c.arc(p.x,p.y,3.5,0,Math.PI*2);c.stroke();c.restore();
  }
  global.FolioArt=Object.freeze({plant,bug,bell,paper,fiddlehead,orchidBloom,actionPulse,loupe});
})(typeof window!=='undefined'?window:globalThis);
