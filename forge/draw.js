(function(){
  'use strict';
  const W=960,H=800,C=160;
  const center=i=>[(i%6+.5)*C,(Math.floor(i/6)+.5)*C];
  function generator(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  const pages=[];
  function prepare(page){
    if(pages[page])return pages[page];
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const ctx=c.getContext('2d'),rand=generator(137+page);
    const grad=ctx.createLinearGradient(0,0,W,H);
    grad.addColorStop(0,page?'#173a50':'#29453b');grad.addColorStop(.55,page?'#2b5366':'#365249');grad.addColorStop(1,page?'#132d41':'#192f2b');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    for(let i=0;i<3800;i++){
      const x=rand()*W,y=rand()*H;
      ctx.strokeStyle=rand()>.5?'rgba(241,231,187,.045)':'rgba(4,18,16,.11)';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*10+1,y+rand()*4-2);ctx.stroke();
    }
    // Printed, faded fern fronds at the edges, distinct from the navigable copper veins.
    for(let b=0;b<10;b++){
      ctx.save();ctx.translate(b%2?W+16:-16,(b*.247%1)*H);ctx.rotate(b%2?-2.37+.35*rand():-.58+.4*rand());
      const len=92+rand()*100;
      ctx.strokeStyle='rgba(180,196,149,.14)';ctx.fillStyle='rgba(157,185,156,.09)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(len*.5,18,len,0);ctx.stroke();
      for(let j=1;j<13;j++)for(const side of [-1,1]){
        const x=j/14*len,h=31*Math.sin(Math.PI*j/14)+4,y=8*Math.sin(Math.PI*j/14);
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+4,y+side*h,x+26,y+side*(h+7));ctx.quadraticCurveTo(x+22,y+side*6,x,y);ctx.fill();ctx.stroke();
      }ctx.restore();
    }
    ctx.strokeStyle='rgba(212,219,193,.17)';ctx.lineWidth=1;ctx.setLineDash([3,8]);
    for(let x=C;x<W;x+=C){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=C;y<H;y+=C){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}ctx.setLineDash([]);
    for(let i=0;i<30;i++){const x=i%6*C,y=Math.floor(i/6)*C;
      ctx.fillStyle='rgba(231,228,201,.58)';ctx.font='15px monospace';ctx.fillText(String.fromCharCode(65+i%6)+(1+Math.floor(i/6)),x+10,y+21);}
    pages[page]=c;return c;
  }
  function stroke(ctx,x1,y1,x2,y2,color,width,dash=[]){
    ctx.save();ctx.beginPath();ctx.lineCap='round';ctx.lineWidth=width;ctx.strokeStyle=color;
    ctx.setLineDash(dash);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();
  }
  function ellipse(ctx,x,y,rx,ry,angle,fill,outline,width=2){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(outline){ctx.lineWidth=width;ctx.strokeStyle=outline;ctx.stroke();}
  }
  function leaf(ctx,x,y,a,n){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=n?'#9da988':'#698c77';
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(5,-14,25,-15);ctx.quadraticCurveTo(21,-1,0,0);ctx.fill();stroke(ctx,2,0,21,-12,'#d5c79c88',1);ctx.restore();
  }
  function drawBeetle(ctx,x,y,angle,loaded){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.shadowBlur=6;ctx.shadowColor='#081914';
    for(let i=-1;i<=1;i++)for(const side of [-1,1]){
      stroke(ctx,side*8,i*9,side*(17-Math.abs(i)*2),i*11+2,'#ebcf9a',2.3);
      stroke(ctx,side*(17-Math.abs(i)*2),i*11+2,side*(22-Math.abs(i)*2),i*12-2,'#c8ad7f',1.7);}
    ellipse(ctx,0,-13,7,8,0,'#2c3029','#e3c797');
    ellipse(ctx,0,3,12,17,0,'#af653f','#f3ce95',2);
    stroke(ctx,0,-10,0,17,'#563b2d',2);stroke(ctx,-4,-18,-11,-25,'#ebd09c',1.6);stroke(ctx,4,-18,11,-25,'#ebd09c',1.6);
    ellipse(ctx,-5,-2,2.1,7,-.23,'#f0b67a');if(loaded){ellipse(ctx,9,10,8,8,0,'#64b8cc','#e4f3dd');ellipse(ctx,7,7,2,2,0,'#e8f6f3');}ctx.restore();
  }
  function tile(ctx,x,y,t,active,pair){
    if(t==='#'){
      ellipse(ctx,x,y,10,10,0,'#b1ae7a','#e1d2a2',2);
      leaf(ctx,x-8,y+3,-2.35,0);leaf(ctx,x+10,y-3,-.2,1);return;
    }
    ellipse(ctx,x,y,29,29,0,'#253e37','#749586',2);
    if(t==='='){
      ellipse(ctx,x,y,22,22,0,null,pair?'#f2c98a':'#859b94',3);ellipse(ctx,x,y,14,14,0,'#0f2727','#9fb1a2',2);
      if(pair){stroke(ctx,x-7,y,x+7,y,'#e4ba78',2);stroke(ctx,x,y-7,x,y+7,'#e4ba78',2);}
    }else if(t==='~'){
      ctx.strokeStyle='#d9c9d9';ctx.lineWidth=3;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(x-19,y+12);ctx.bezierCurveTo(x-20,y-9,x-2,y-17,x+20,y-13);ctx.quadraticCurveTo(x+17,y+8,x-19,y+12);ctx.stroke();ctx.setLineDash([]);
    }else if(t==='!'){
      for(const k of [0,1,2]){const a=k*Math.PI*2/3;ellipse(ctx,x+Math.cos(a)*9,y+Math.sin(a)*9,10,6,a,'#b6d5c2','#dfe6c4');}
      ellipse(ctx,x,y,5,5,0,'#a46844','#eac88c');
    }else{
      ctx.fillStyle=active?'#e1c788':'#889e97';ctx.font='bold 30px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t==='+'?'▲':'▽',x,y+2);
      if((t==='+'&&!active)||(t==='-'&&active))stroke(ctx,x-17,y+17,x+17,y-17,'#d79c78',3);
    }
  }
  function draw(canvas,map,page,state,angle,mode){
    const ctx=canvas.getContext('2d');ctx.save();ctx.drawImage(prepare(page),0,0);
    const both=map.pages,board=both[page];
    for(let i=0;i<30;i++){
      if(board[i]==='.')continue;
      const [x,y]=center(i);
      for(const j of [i%6<5?i+1:-1,i<24?i+6:-1]){
        if(j<0||board[j]==='.')continue;
        const [x2,y2]=center(j),thin=board[j]==='~'||board[i]==='~';
        const horizontal=(y===y2),bend=((i*19+j*11)%21)-10;
        const mx=(x+x2)/2+(horizontal?0:bend),my=(y+y2)/2+(horizontal?bend:0);
        ctx.save();ctx.lineCap='round';ctx.setLineDash(thin?[9,8]:[]);
        const curve=(off,color,width)=>{ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;
          ctx.moveTo(x,y+off);ctx.quadraticCurveTo(mx,my+off,x2,y2+off);ctx.stroke();};
        curve(4,'#172d29',thin?5:10);curve(0,thin?'#cabbd1':page?'#a9c0b1':'#c5b47e',thin?3:7);
        if(!thin)curve(-2,'#f2e1af99',1.5);ctx.restore();
        if(!thin&&(i+j)%3===1){const a=horizontal?-.25:-1.1;leaf(ctx,(x+x2)/2+(.5*(mx-(x+x2)/2)),(y+y2)/2+(.5*(my-(y+y2)/2)),a,0);}
      }
    }
    for(let i=0;i<30;i++){const t=board[i];if(t==='.'){continue;}const [x,y]=center(i);
      tile(ctx,x,y,t,state?.flood??false,both[1-page][i]==='=');
      if(!page&&map.nest===i){
        ellipse(ctx,x,y,27,21,-.16,'#504c35','#e6c59a',2);
        for(let j=0;j<4;j++)ellipse(ctx,x+Math.sin(j)*3,y+j-2,22-j*2,15-j,-.1*j,null,j%2?'#c7a477':'#a38553',2);
      }
      if(page&&map.bead===i&&(!state?.carrying||mode==='edit')){
        ctx.save();ctx.shadowBlur=20;ctx.shadowColor='#9ce5e5';ellipse(ctx,x,y,15,18,.12,'#78bfd1','#f4e7c7');ellipse(ctx,x-4,y-6,4,5,0,'#e2f2db');ctx.restore();
      }
    }
    if(state&&state.page===page){
      const [x,y]=center(state.pos);ellipse(ctx,x,y,32,32,0,null,'#f8d999',2);
      drawBeetle(ctx,x,y,angle,state.carrying);
    }
    ctx.restore();
  }
  window.ForgeDraw=draw;
})();
