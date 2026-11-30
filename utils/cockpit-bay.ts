import {baySmooth} from './bay-flight';
import {armorAppearance} from './armor-style';
export const COCKPIT_BAY_SECONDS=14;
/** Nose-first arrival, followed by a stationary turn inside the cleared berth.
 * The launch sequence opens the doors before moving through their plane. */
export function cockpitBayPose(progress:number,arrival:boolean){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 const distance=arrival?130*(1-baySmooth(.17,.69,p)):130*baySmooth(.23,1,p);
 const heading=arrival?Math.PI*(1-baySmooth(.72,.90,p)):0;
 const altitude=6;
 const camera=[0,distance,altitude+4] as const;
 const target=[Math.sin(heading)*60,distance+Math.cos(heading)*60,altitude+3] as const;
 const doorOpen=baySmooth(0,.15,p)*(1-baySmooth(arrival?.92:.90,1,p));
 return {seconds:p*COCKPIT_BAY_SECONDS,distance,worldAltitude:altitude,heading,camera,target,doorOpen,
  clampOpen:arrival?1-baySmooth(.90,.94,p):baySmooth(.12,.22,p),mainThrust:arrival?0:baySmooth(110,130,distance),
  stage:arrival?(p<.17?'CLEARANCE RECEIVED · BAY DOORS OPENING':p<.69?'FORWARD APPROACH · GUIDANCE LIGHTS ACQUIRED':p<.90?'INSIDE HANGAR · ALIGNING WITH BERTH':p<.94?'BERTH SECURE · ENGAGING CLAMPS':'DOCKED · BAY DOORS CLOSING'):(p<.15?'DEPARTURE CLEARANCE · BAY DOORS OPENING':p<.23?'RELEASING BERTH CLAMPS':distance<104?'DEPARTING · FOLLOWING THE EXIT CORRIDOR':'CLEAR OF STATION · MAIN DRIVE ENGAGED')};
}

const COAMING_PALETTES:Record<number,[string,string,string]>={
 1:['#425664','#24333f','#121c25'], // Titanium Hull brushed plates
 2:['#334152','#1d2734','#0e151e'], // Carbide Plate dark gunmetal slabs
 3:['#3b2d59','#221938','#110c1f'], // Crystalline Matrix amethyst facets
 4:['#462f1d','#291b11','#140d08'], // Neutronium Mesh osmium-bronze deck
 5:['#4d3f1a','#2c240f','#141007'], // Hyper-Alloy Plating auric-iridium carapace
};

/** Exterior forward hull nose-brow coaming visible just beyond the lower sill
 * (strictly bounded inside y = 736..770 and tapering toward centerline x = 720). */
function drawArmoredNoseBrowCoaming(ctx:CanvasRenderingContext2D,tier:number,accent:string){
 const yCheek=746-tier*2; // 744..736 (never < 736)
 const yMid=752-tier*1.6; // 750.4..744.0
 const yCenter=761-tier*1.2; // 759.8..755.0
 const browY=(x:number)=>{
  const dx=Math.abs(x-720);
  if(dx<=260){
   const t=dx/260;
   return yCenter+(yMid-yCenter)*(t*t*(3-2*t));
  }
  const t=Math.min(1,(dx-260)/264);
  return yMid+(yCheek-yMid)*t;
 };

 const [cTop,cMid,cBot]=COAMING_PALETTES[tier]??COAMING_PALETTES[1];
 const baseGrad=ctx.createLinearGradient(720,736,720,770);
 baseGrad.addColorStop(0,cTop);
 baseGrad.addColorStop(0.55,cMid);
 baseGrad.addColorStop(1,cBot);

 ctx.save();
 // Base exterior nose-brow deck silhouette (strictly y >= 736..770)
 ctx.fillStyle=baseGrad;
 ctx.beginPath();
 ctx.moveTo(196,770);
 const steps=28;
 for(let i=0;i<=steps;i++){
  const x=196+(i/steps)*(1244-196);
  ctx.lineTo(x,browY(x));
 }
 ctx.lineTo(1244,770);
 ctx.closePath();
 ctx.fill();

 // Upper chamfered leading bevel in class armor accent
 ctx.strokeStyle=accent;
 ctx.lineWidth=1.4+tier*0.18;
 ctx.globalAlpha=0.72;
 ctx.beginPath();
 for(let i=0;i<=steps;i++){
  const x=196+(i/steps)*(1244-196);
  const y=browY(x);
  if(i===0)ctx.moveTo(x,y);
  else ctx.lineTo(x,y);
 }
 ctx.stroke();

 // Tier-specific exterior surface architecture (all strictly within y = browY..769)
 if(tier===1){
  // Class 1 Titanium: brushed panel seams & flush aerospace micro-rivets
  ctx.globalAlpha=0.65;
  ctx.strokeStyle='#14222d';
  ctx.lineWidth=1.2;
  ctx.beginPath();
  for(const sx of [360,540,900,1080]){
   ctx.moveTo(sx,browY(sx)+1.5);
   ctx.lineTo(sx,769);
  }
  ctx.stroke();
  ctx.fillStyle='#94b8c7';
  for(const rx of [290,390,490,590,850,950,1050,1150]){
   const ry=Math.min(767.5,browY(rx)+6.5);
   ctx.beginPath();
   ctx.arc(rx,ry,1.4,0,Math.PI*2);
   ctx.fill();
  }
 }else if(tier===2){
  // Class 2 Carbide: interlocking stepped tungsten-carbide slabs
  ctx.globalAlpha=0.58;
  ctx.strokeStyle='#0b1119';
  ctx.lineWidth=1.6;
  ctx.beginPath();
  for(const sx of [320,470,610,830,970,1120]){
   const y0=browY(sx)+1.2,yStep=Math.min(766,y0+5.5);
   ctx.moveTo(sx,y0);
   ctx.lineTo(sx,yStep);
   ctx.lineTo(sx+(sx<720?18:-18),yStep);
   ctx.lineTo(sx+(sx<720?18:-18),769);
  }
  ctx.stroke();
  ctx.strokeStyle=accent;
  ctx.globalAlpha=0.4;
  ctx.lineWidth=1;
  ctx.beginPath();
  for(const [x0,x1] of [[250,450],[485,620],[820,955],[990,1190]] as const){
   const ym=Math.min(767,browY((x0+x1)/2)+5);
   ctx.moveTo(x0,ym);
   ctx.lineTo(x1,ym);
  }
  ctx.stroke();
 }else if(tier===3){
  // Class 3 Crystalline Matrix: faceted Endurium-quartz amethyst lattice
  ctx.lineWidth=1.15;
  const spans=[[230,355],[355,480],[480,610],[830,960],[960,1085],[1085,1210]] as const;
  spans.forEach(([x0,x1],idx)=>{
   const xm=(x0+x1)*0.5;
   ctx.globalAlpha=0.52;
   ctx.strokeStyle=idx%2===0?accent:'#67e8f9';
   ctx.beginPath();
   ctx.moveTo(x0,browY(x0)+1.2);
   ctx.lineTo(xm,768.8);
   ctx.lineTo(x1,browY(x1)+1.2);
   ctx.stroke();
  });
 }else if(tier===4){
  // Class 4 Neutronium Mesh: reactive copper-amber chevron stiffener ribs
  for(const side of [-1,1]){
   for(const d of [115,200,285,370,455]){
    const xOuter=720+side*d;
    const xInner=720+side*(d-36);
    const yTop=browY(xOuter)+1.8;
    ctx.globalAlpha=0.68;
    ctx.strokeStyle=accent;
    ctx.lineWidth=2.0;
    ctx.beginPath();
    ctx.moveTo(xOuter,yTop);
    ctx.lineTo(xInner,769);
    ctx.stroke();
    ctx.globalAlpha=0.45;
    ctx.strokeStyle='#fde047';
    ctx.lineWidth=0.8;
    ctx.beginPath();
    ctx.moveTo(xOuter-side*2,yTop+0.6);
    ctx.lineTo(xInner-side*2,769);
    ctx.stroke();
   }
  }
 }else{
  // Class 5 Hyper-Alloy Plating: sculpted auric-iridium crown & harmonic louvers
  ctx.globalAlpha=0.55;
  ctx.strokeStyle='#fef08a';
  ctx.lineWidth=1.1;
  ctx.beginPath();
  for(let i=0;i<=steps;i++){
   const x=210+(i/steps)*(1230-210);
   const y=Math.min(768.5,browY(x)+3.6);
   if(i===0)ctx.moveTo(x,y);
   else ctx.lineTo(x,y);
  }
  ctx.stroke();
  for(const side of [-1,1]){
   for(const d of [130,210,290,370,450]){
    const x0=720+side*d;
    const x1=720+side*(d-44);
    const y0=Math.min(765,browY(x0)+5.2);
    const y1=Math.min(768.8,y0+4.2);
    ctx.globalAlpha=0.65;
    ctx.strokeStyle='#38bdf8';
    ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.moveTo(x0,y0);
    ctx.lineTo(x1,y1);
    ctx.stroke();
    ctx.globalAlpha=0.55;
    ctx.strokeStyle=accent;
    ctx.lineWidth=0.9;
    ctx.beginPath();
    ctx.moveTo(x0,Math.min(768.8,y0+2.2));
    ctx.lineTo(x1,Math.min(769.2,y1+1.2));
    ctx.stroke();
   }
  }
 }
 ctx.restore();
}

/** Fixed forward observation window; no exterior ship sprite or moving camera rig. */
export function drawCockpitWindow(ctx:CanvasRenderingContext2D,w:number,h:number,arrival:boolean,doors:number,armorClass=0){
 const armorStyle=armorAppearance(armorClass);
 if(ctx.canvas?.dataset)ctx.canvas.dataset.cockpitArmorTier=String(armorStyle.tier);
 ctx.save();ctx.scale(w/1440,h/900);
 // One closed structural ring, not separate rails over transparent glass.
 // The side posts share their vertices with the header and sill; nested rings
 // give the pressure frame a machined face, a deep reveal and a rubber seal.
 const outer='M88 42H1352L1410 183L1383 750L1190 824H250L57 750L30 183Z';
 const face='M120 78H1320L1375 202L1349 718L1168 790H272L91 718L65 202Z';
 const aperture='M133 96H1307L1355 208L1329 702L1159 770H281L111 702L85 208Z';
 const metal=ctx.createLinearGradient(0,0,0,900);metal.addColorStop(0,'#253845');metal.addColorStop(.16,'#0a1520');metal.addColorStop(.7,'#111f2b');metal.addColorStop(1,'#233846');
 ctx.fillStyle=metal;ctx.fill(new Path2D('M0 0H1440V900H0Z'+face),'evenodd');
 const bevel=ctx.createLinearGradient(35,40,240,790);bevel.addColorStop(0,'#667b86');bevel.addColorStop(.16,'#334c5b');bevel.addColorStop(.5,'#233745');bevel.addColorStop(.85,'#3a5360');bevel.addColorStop(1,'#6c7e85');
 ctx.fillStyle=bevel;ctx.fill(new Path2D(outer+face),'evenodd');
 ctx.strokeStyle='#708791';ctx.lineWidth=1.6;ctx.stroke(new Path2D(outer));
 // The reveal slopes into the glazing and stays opaque all around the window.
 ctx.fillStyle='#060e16';ctx.fill(new Path2D(face+aperture),'evenodd');
 ctx.strokeStyle='#02070d';ctx.lineWidth=5;ctx.stroke(new Path2D(face));
 ctx.strokeStyle='#3c5b6c';ctx.lineWidth=1.8;ctx.stroke(new Path2D(aperture));
 // Recessed captive bolts sit in the continuous metal, including the joints.
 const bolt=(x:number,y:number)=>{ctx.fillStyle='#071019';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#73858d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,3.2,Math.PI,Math.PI*2);ctx.stroke();ctx.strokeStyle='#344c5b';ctx.beginPath();ctx.moveTo(x-2,y+1);ctx.lineTo(x+2,y-1);ctx.stroke();};
 for(const flip of [false,true]){ctx.save();if(flip){ctx.translate(1440,0);ctx.scale(-1,1);}
  for(const y of [240,355,470,585,700])bolt(51+(y-220)*.049,y);
  bolt(103,69);bolt(213,789);
  // Short corner seams describe joined cast sections, never detached bars.
  ctx.strokeStyle='#10202c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(78,65);ctx.lineTo(107,91);ctx.moveTo(69,737);ctx.lineTo(106,706);ctx.stroke();ctx.restore();
 }
 for(const x of [220,470,970,1220])bolt(x,60);
 const glass=ctx.createLinearGradient(85,96,1355,770);glass.addColorStop(0,'#4ecbff09');glass.addColorStop(.45,'#72c8ed00');glass.addColorStop(1,'#72c8ed07');
 ctx.save();ctx.clip(new Path2D(aperture));
 if(armorStyle.tier>=1)drawArmoredNoseBrowCoaming(ctx,armorStyle.tier,armorStyle.accent);
 ctx.fillStyle=glass;ctx.fillRect(0,0,1440,900);ctx.restore();
 // The dashboard is supported by the full-width lower sill and cabin wall.
 const sill=ctx.createLinearGradient(0,782,0,900);sill.addColorStop(0,'#405866');sill.addColorStop(.12,'#182d3b');sill.addColorStop(.25,'#07121e');sill.addColorStop(1,'#020813');
 ctx.fillStyle=sill;ctx.beginPath();ctx.moveTo(0,835);ctx.lineTo(275,790);ctx.lineTo(1165,790);ctx.lineTo(1440,835);ctx.lineTo(1440,900);ctx.lineTo(0,900);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#66808e';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,835);ctx.lineTo(275,790);ctx.lineTo(1165,790);ctx.lineTo(1440,835);ctx.stroke();
 ctx.fillStyle='#032435';ctx.fillRect(295,827,215,34);ctx.fillRect(930,827,215,34);ctx.strokeStyle='#247693';ctx.strokeRect(295,827,215,34);ctx.strokeRect(930,827,215,34);
 ctx.font='14px Rajdhani,sans-serif';ctx.textAlign='center';ctx.fillStyle='#a1ddea';ctx.fillText('STARPORT ARTH · '+(arrival?'ARRIVAL':'DEPARTURE'),402,849);
 ctx.fillStyle=doors>.99?'#80ddbb':'#ebc782';ctx.fillText(doors>.99?'BAY DOORS OPEN':doors<.01?'BAY DOORS SEALED':'BAY DOORS IN MOTION',1037,849);
 ctx.fillStyle='#719aa9';ctx.font='11px Rajdhani,sans-serif';ctx.fillText('FORWARD OBSERVATION',720,27);
 ctx.restore();
}
