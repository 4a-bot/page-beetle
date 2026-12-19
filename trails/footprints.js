/* Page, organ, direction and path positions all come from the live engine. */
(() => {
'use strict';
const E=window.GardenEngine, B=window.GardenBook,T=window.FolioTrails,ids=['cw','ccw','cross','turn','press','take','home'];
const svgNS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
const html=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el;};
const ink=['#8a422b','#397180'],seeds=['#f4e4b7','#ceeadc'];
function label(parent,x,y,txt,options={}){const node=svg('text',{x,y,fill:'#26382b','font-size':10,'text-anchor':'middle',...options});node.textContent=txt;parent.append(node);}
function states(l,path){const chain=[E.initial(l)];for(const c of path)chain.push(E.apply(l,chain.at(-1),ids[+c]));return chain;}
const loc=s=>[[54,25],[85,58],[27,67]].map(([x,y])=>[x+s.p*120,y])[s.i];
function chart(l,chain,step,caption){
  const canvas=svg('svg',{viewBox:'0 0 233 92',role:'img','aria-label':caption});canvas.classList.add('footprint');
  const s=chain[step],view=E.view(l,s);
  for(let p=0;p<2;p++){
    canvas.append(svg('rect',{x:p*120+1,y:1,width:112,height:88,rx:5,fill:seeds[p],stroke:'#a8956b'}));
    label(canvas,p*120+56,85,p?'改稿':'原稿',{'font-size':8});
    const path=[0,1,2,0].map(i=>loc({p,i}).join(',')).join(' ');
    canvas.append(svg('polyline',{points:path,fill:'none',stroke:ink[p],'stroke-dasharray':'2 3','stroke-width':1.2,opacity:'.6'}));
  }
  const coords=chain.slice(0,step+1).map(loc);
  canvas.append(svg('polyline',{points:coords.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#8a6f34','stroke-width':2,opacity:'.78'}));
  for(let p=0;p<2;p++){
    const org=B.species[(p&&l.partner?l.partner:l.species)-1].organs;
    for(let i=0;i<3;i++){
      const [x,y]=loc({p,i}),heading=(p?view.right:view.left)[i];canvas.append(svg('circle',{cx:x,cy:y,r:7,fill:p?'#c5dfd4':'#e9d09c',stroke:ink[p]}));
      const mark=svg('path',{d:'M0 4V-4l-2 2m2-2 2 2',transform:'translate('+x+' '+y+') rotate('+[0,120,-120][heading]+')',stroke:ink[p],fill:'none','stroke-width':1.5});canvas.append(mark);label(canvas,x,y+14,org[i],{'font-size':7});
    }
  }
  const [x,y]=loc(s);canvas.append(svg('circle',{cx:x,cy:y,r:9,fill:'none',stroke:'#9a3127','stroke-width':2.5}));canvas.append(svg('circle',{cx:x+6,cy:y-7,r:2.3,fill:'#a33c29'}));return canvas;
}
function replay(l,log){
  const container=html('div');container.className='footReplay';
  const chain=states(l,log.path),art=html('div'),caption=html('p'),tools=html('div');tools.className='formrow';
  const prev=html('button','前一步'),next=html('button','後一步'),range=html('input');range.type='range';range.min=0;range.max=log.path.length;range.value=0;range.setAttribute('aria-label','回看足跡步數');
  let index=0;
  function paint(i){
    index=i;range.value=String(i);prev.disabled=!i;next.disabled=i===log.path.length;
    const state=chain[i], action=i?E.actionName(l,chain[i-1],ids[+log.path[i-1]]):'從巢口出發';
    const txt='第 '+i+'／'+log.steps+' 步　'+action+'　·　餘 '+state.charge+' 針';caption.textContent=txt;art.replaceChildren(chart(l,chain,i,txt));
  }
  prev.type=next.type='button';prev.onclick=()=>paint(index-1);next.onclick=()=>paint(index+1);range.oninput=()=>paint(Number(range.value));
  tools.append(prev,range,next);container.append(art,caption,tools);paint(0);return container;
}
function download(r){
  const page=svg('svg',{xmlns:svgNS,viewBox:'0 0 760 420',width:760,height:420});
  page.append(svg('rect',{x:0,y:0,width:760,height:420,fill:'#f1e5bd'}),svg('rect',{x:15,y:15,width:730,height:390,rx:8,fill:'none',stroke:'#77886b','stroke-width':2}));
  label(page,380,57,'翻頁蟲　·　'+(r.mode==='daily'?'節候郵路':'野外採集'),{'font-size':27,'font-weight':700});label(page,380,85,r.seed+'　·　三站投遞紀錄',{'font-size':17});
  for(let i=0;i<3;i++){
    const l=T.levelAt(r,i),log=r.logs[i],w=chart(l,states(l,log.path),log.steps,'本站最後一刻');
    w.setAttribute('x',23+i*240);w.setAttribute('y',140);w.setAttribute('width',234);w.setAttribute('height',118);w.removeAttribute('class');page.append(w);
    const x=140+i*240;label(page,x,126,'第'+(i+1)+'站　'+B.species[l.species-1].name,{'font-size':16});label(page,x,280,(l.partner?'改稿 · '+B.species[l.partner-1].name:'同株雙頁'),{'font-size':13});
    label(page,x,307,log.steps+' 步　·　'+T.pollen(r,i)+' 花粉',{'font-size':15});
  }
  label(page,380,360,'依本機保留的各站最佳操作，重繪甲蟲在兩頁間走過的足跡。',{'font-size':15});
  const blob=new Blob([new XMLSerializer().serializeToString(page)],{type:'image/svg+xml;charset=utf-8'}),link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download='翻頁蟲_航程印箋_'+r.seed+'.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
window.FolioFootprints={replay,download};
})();
