/* Sample a low-resolution ink field and carry its learned deformation into the original engraving. */
(function(root){
'use strict';
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function seeded(seed){
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
}
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function coefficients(rank,seed){
 const random=seeded(seed);
 return Array.from({length:rank},()=>{
  const z=Math.sqrt(-2*Math.log(Math.max(1e-12,random())))*Math.cos(2*Math.PI*random());
  return clamp(z,-1.85,1.85);
 });
}
function sample(model,id,seed){
 const row=model.plants[id-1],mean=bytes(row.base),basis=new Int8Array(bytes(row.basis).buffer),n=mean.length;
 const values=Float32Array.from(mean,v=>v/255);
 for(const [k,z] of coefficients(model.rank,seed).entries()){
  const amp=z*row.scale[k];
  for(let i=0;i<n;i++)values[i]+=amp*basis[k*n+i];
 }
 return Uint8ClampedArray.from(values,v=>255*clamp(v,0,1));
}
function interpolate(data,w,h,x,y){
 if(x<0||x>=w-1||y<0||y>=h-1)return 0;
 const left=Math.floor(x),top=Math.floor(y),dx=x-left,dy=y-top,i=top*w+left;
 return (1-dy)*(data[i]*(1-dx)+data[i+1]*dx)+dy*(data[i+w]*(1-dx)+data[i+w+1]*dx);
}
function engraving(model,id,seed){
 const row=model.plants[id-1],low=sample(model,id,seed),source=bytes(row.ink);
 const scale=5,w=model.w*scale,h=model.h*scale,result=new Uint8ClampedArray(w*h);
 const latent=[1,...coefficients(model.rank,seed)];
 const [stretch,sine,bend,tx,sy,ty,density]=row.warp[0].map((_,j)=>row.warp.reduce((sum,a,k)=>sum+a[j]*latent[k],0));
 for(let y=0;y<h;y++){
  const yc=y-h/2,curve=scale*bend*Math.sin(y/h*Math.PI*1.35);
  for(let x=0;x<w;x++){
   const xc=x-w/2,px=xc*stretch+yc*sine+curve+w/2+tx*scale,py=yc*sy-xc*sine+h/2+ty*scale;
   const crisp=interpolate(source,w,h,px,py),tone=interpolate(low,model.w,model.h,x/scale,y/scale);
   result[y*w+x]=clamp(crisp*clamp(density,.76,1.20)*1.12+tone*.13,0,255);
  }
 }
 return {w,h,pixels:result};
}
root.FolioPress={sample,engraving};
})(globalThis);
