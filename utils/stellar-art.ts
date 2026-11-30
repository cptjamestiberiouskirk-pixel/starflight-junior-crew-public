/** Cached stellar photospheres. Rendering only; radii and flare rules stay in the simulation. */
type Spectrum={color:string;coreColor:string;coronaColor:string};
const plates=new Map<string,HTMLCanvasElement>();
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const hash=(x:number,y:number,s:number)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,144269);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(x:number,y:number,s:number){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,fx=u*u*(3-2*u),fy=v*v*(3-2*v);return (hash(a,b,s)*(1-fx)+hash(a+1,b,s)*fx)*(1-fy)+(hash(a,b+1,s)*(1-fx)+hash(a+1,b+1,s)*fx)*fy;}
const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
function photosphere(spec:Spectrum,seed:number){
 const key=spec.color+':'+seed;if(plates.has(key))return plates.get(key)!;
 const c=document.createElement('canvas');c.width=c.height=384;const ctx=c.getContext('2d')!;
 const data=ctx.createImageData(c.width,c.height),base=rgb(spec.color),core=rgb(spec.coreColor),r=c.width/2;
 if(base[0]>220&&base[1]>150&&base[2]<100){base[1]=170;base[2]=56;}
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const nx=(x+.5-r)/r,ny=(y+.5-r)/r,d=nx*nx+ny*ny;if(d>=1)continue;
  const z=Math.sqrt(1-d),u=Math.atan2(nx,z)*54,v=Math.asin(ny)*54;
  const fine=noise(u*2.8,v*2.8,seed),broad=noise(u*.13,v*.13,seed+4),cell=noise(u*.85,v*.85,seed+7);
  // Bright granules, darker intergranular lanes and subtle, irregular active regions.
  const grain=.76+.16*fine+.12*cell,limb=.64+.36*Math.pow(z,.45);
  const spots=clamp((noise(u*.23,v*.23,seed+12)-.84)*5)*.28;
  const bright=.12+clamp((broad-.38)*.45),i=(y*c.width+x)*4;
  for(let ch=0;ch<3;ch++)data.data[i+ch]=(base[ch]*(1-bright)+core[ch]*bright)*grain*limb*(1-spots);
  data.data[i+3]=Math.round(clamp((1-Math.sqrt(d))*r)*255);
 }
 ctx.putImageData(data,0,0);plates.set(key,c);while(plates.size>12)plates.delete(plates.keys().next().value!);return c;
}
export function drawStellarDisc(ctx:CanvasRenderingContext2D,radius:number,spec:Spectrum,seed:number,seconds:number,unstable:boolean,reducedMotion=false){
 const t=reducedMotion?0:seconds,activity=unstable?1.25:1;
 ctx.save();
 const halo=ctx.createRadialGradient(0,0,radius*.85,0,0,radius*2.8);
 halo.addColorStop(0,spec.coronaColor);halo.addColorStop(.18,spec.coronaColor);halo.addColorStop(1,'transparent');
 ctx.globalAlpha=.55;ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,radius*2.8,0,Math.PI*2);ctx.fill();
 // Irregular, closed magnetic loops at the limb, never evenly spaced radial spokes.
 for(let i=0;i<5;i++){
  const angle=hash(i,2,seed)*Math.PI*2,life=Math.pow(.5+.5*Math.sin(t*.17+i*2.31),3),height=radius*(.04+.10*hash(i,8,seed))*activity;
  ctx.save();ctx.rotate(angle);ctx.strokeStyle=spec.color;ctx.lineWidth=radius*.012;
  ctx.shadowColor=spec.color;ctx.shadowBlur=radius*.035;
  ctx.globalAlpha=life*.28*activity;ctx.beginPath();ctx.moveTo(radius*.96,-radius*.035);
  ctx.bezierCurveTo(radius+height,-radius*.10,radius+height,radius*.07,radius*.97,radius*.045);ctx.stroke();
  ctx.lineWidth=radius*.004;ctx.strokeStyle=spec.coreColor;ctx.globalAlpha*=.65;ctx.stroke();ctx.restore();
 }
 ctx.globalAlpha=1;ctx.rotate(Math.sin(t*.025)*.014);ctx.drawImage(photosphere(spec,seed),-radius,-radius,radius*2,radius*2);
 const rim=ctx.createRadialGradient(0,0,radius*.92,0,0,radius*1.04);rim.addColorStop(0,'transparent');rim.addColorStop(.63,spec.coronaColor);rim.addColorStop(1,'transparent');
 ctx.fillStyle=rim;ctx.globalAlpha=.5;ctx.beginPath();ctx.arc(0,0,radius*1.04,0,Math.PI*2);ctx.fill();ctx.restore();
}
