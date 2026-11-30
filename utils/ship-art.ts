import {armorAppearance,armorCompositeLayer} from './armor-style';
import catalog from '../assets/ships/catalog.json';
declare const __SHIP_WEBP_KEYS__:string[];
const webpKeys=new Set(typeof __SHIP_WEBP_KEYS__==='undefined'?[]:__SHIP_WEBP_KEYS__);

export interface ShipVisualConfig { cargoPods:number; armorClass:number; laserClass:number; missileClass:number; }
const bounded=(n:number,max:number)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
export function shipConfiguration(config:ShipVisualConfig):ShipVisualConfig {
  return {cargoPods:bounded(config.cargoPods,16),armorClass:bounded(config.armorClass,5),laserClass:bounded(config.laserClass,5),missileClass:bounded(config.missileClass,5)};
}
/** Maps total cargoPods (0..16) into rear-to-front port (top half y<301, c00..c08)
 * and starboard (bottom half y>=301, c00 or c09..c16) master sprite cargo counts. */
export function cargoPodPairSpriteCounts(cargoPods:number):{topCargo:number;bottomCargo:number}{
  const c=bounded(cargoPods,16),port=Math.ceil(c/2),stbd=Math.floor(c/2);
  if(stbd===0||port===8)return {topCargo:c,bottomCargo:c};
  return {topCargo:port,bottomCargo:8+stbd};
}
export function shipConfigurationKey(config:ShipVisualConfig){
  const c=shipConfiguration(config);
  return `ship-c${String(c.cargoPods).padStart(2,'0')}-a${c.armorClass}-l${c.laserClass}-m${c.missileClass}`;
}
export function shipConfigurationURL(config:ShipVisualConfig,base=typeof document==='undefined'?'http://localhost/':new URL(import.meta.env.BASE_URL,document.baseURI).href){
  // Deliberately construct an on-demand URL: a glob would preload the entire library.
  const key=shipConfigurationKey(config);
  return new URL(catalog.directory+key+(webpKeys.has(key)?'.webp':'.png')+'?v='+catalog.version,base).href;
}
type Entry={
  image:HTMLImageElement;
  bottomImage?:HTMLImageElement;
  composite?:HTMLCanvasElement;
  ready:boolean;
  settled:boolean;
  promise:Promise<boolean>;
  resolve:(ready:boolean)=>void;
  tint?:HTMLCanvasElement;
};
const armorMaskURLs=[
 new URL('../assets/models/ship-armor-1.png',import.meta.url).href,new URL('../assets/models/ship-armor-2.png',import.meta.url).href,
 new URL('../assets/models/ship-armor-3.png',import.meta.url).href,new URL('../assets/models/ship-armor-4.png',import.meta.url).href,
 new URL('../assets/models/ship-armor-5.png',import.meta.url).href,
];
const masks=new Map<number,{image:HTMLImageElement;ready:boolean;pixels?:Uint8ClampedArray}>();
const cache=new Map<string,Entry>();
const MAX_IMAGES=8;
let loads=0,evictions=0;

function cleanupImage(img?:HTMLImageElement){
  if(!img)return;
  img.onload=null;img.onerror=null;img.removeAttribute('src');
}
function cleanupEntry(entry:Entry){
  if(!entry.settled){entry.settled=true;entry.resolve(false);}
  cleanupImage(entry.image);cleanupImage(entry.bottomImage);
  if(entry.composite){entry.composite.width=entry.composite.height=0;}
  if(entry.tint){entry.tint.width=entry.tint.height=0;}
}

function request(config:ShipVisualConfig):Entry|null {
  if(typeof Image==='undefined')return null;
  const c=shipConfiguration(config),key=shipConfigurationKey(c),existing=cache.get(key);
  if(existing){cache.delete(key);cache.set(key,existing);return existing;}
  const {topCargo,bottomCargo}=cargoPodPairSpriteCounts(c.cargoPods);
  const split=topCargo!==bottomCargo;
  const image=new Image();image.decoding='async';
  const bottomImage=split?new Image():undefined;
  if(bottomImage)bottomImage.decoding='async';
  let resolve!:(ready:boolean)=>void;
  let topLoaded=false,bottomLoaded=!split;
  const entry:Entry={
    image,
    bottomImage,
    ready:false,
    settled:false,
    promise:new Promise<boolean>(done=>{resolve=done;}),
    resolve:ready=>resolve(ready),
  };
  const checkDone=()=>{
    if(entry.settled||!topLoaded||!bottomLoaded)return;
    const topOk=image.naturalWidth===catalog.canvas[0]&&image.naturalHeight===catalog.canvas[1];
    const botOk=!bottomImage||(bottomImage.naturalWidth===catalog.canvas[0]&&bottomImage.naturalHeight===catalog.canvas[1]);
    entry.ready=topOk&&botOk;entry.settled=true;entry.resolve(entry.ready);
  };
  const fail=()=>{
    if(entry.settled)return;
    entry.ready=false;entry.settled=true;
    cleanupImage(image);cleanupImage(bottomImage);
    entry.resolve(false);
  };
  image.onload=()=>{topLoaded=true;checkDone();};
  image.onerror=fail;
  if(bottomImage){
    bottomImage.onload=()=>{bottomLoaded=true;checkDone();};
    bottomImage.onerror=fail;
  }
  cache.set(key,entry);loads++;
  while(cache.size>MAX_IMAGES){
    const oldest=cache.keys().next().value!;const previous=cache.get(oldest)!;cache.delete(oldest);
    cleanupEntry(previous);evictions++;
  }
  // Load unarmored a0 base configuration when compositing Tripo-Blender armor
  // layers so all 3,672 configuration masters stay byte-identical on disk.
  const baseSpec={...c,armorClass:0};
  image.src=shipConfigurationURL({...baseSpec,cargoPods:topCargo});
  if(bottomImage)bottomImage.src=shipConfigurationURL({...baseSpec,cargoPods:bottomCargo});
  return entry;
}
export const prepareConfiguredShip=(config:ShipVisualConfig)=>request(config)?.promise??Promise.resolve(false);
export function configuredShipImage(config:ShipVisualConfig){const entry=request(config);return entry?.ready?entry.image:null;}
export function drawConfiguredShip(ctx:CanvasRenderingContext2D,config:ShipVisualConfig,x:number,y:number,width:number,height:number){
  const entry=request(config);if(!entry?.ready)return false;
  const [W,H]=catalog.canvas,halfH=H/2;
  if(entry.bottomImage&&!entry.composite&&typeof document!=='undefined'){
    const comp=document.createElement('canvas');comp.width=W;comp.height=H;
    const cctx=comp.getContext('2d');
    if(cctx){
      cctx.drawImage(entry.image,0,0,W,halfH,0,0,W,halfH);
      cctx.drawImage(entry.bottomImage,0,halfH,W,H-halfH,0,halfH,W,H-halfH);
      entry.composite=comp;
    }
  }
  const source:CanvasImageSource=entry.composite??entry.image;
  const appearance=armorAppearance(config.armorClass);
  if(appearance.tier&&!entry.tint&&typeof document!=='undefined'){
   let mask=masks.get(appearance.tier);if(!mask){const image=new Image();mask={image,ready:false};const row=mask;image.onload=()=>{row.ready=image.naturalWidth===1087&&image.naturalHeight===602;};image.src=armorMaskURLs[appearance.tier-1];masks.set(appearance.tier,mask);}
   const bare=request({cargoPods:0,armorClass:0,laserClass:0,missileClass:0});
   if(mask.ready&&bare?.ready){
    const canvas=document.createElement('canvas');canvas.width=1087;canvas.height=602;const paint=canvas.getContext('2d',{willReadFrequently:true});
    if(paint){
     if(!mask.pixels){paint.drawImage(mask.image,0,0);mask.pixels=paint.getImageData(0,0,1087,602).data;paint.clearRect(0,0,1087,602);}
     paint.drawImage(source,0,0);const fitted=paint.getImageData(0,0,1087,602).data;paint.clearRect(0,0,1087,602);paint.drawImage(bare.image,0,0);const skin=paint.getImageData(0,0,1087,602).data;
     const layer=paint.createImageData(1087,602);layer.data.set(armorCompositeLayer(fitted,skin,mask.pixels,appearance.tier));paint.putImageData(layer,0,0);entry.tint=canvas;
    }
   }
  }
  ctx.save();ctx.shadowColor=appearance.accent;ctx.shadowBlur=appearance.glow;
  if(entry.bottomImage&&!entry.composite){
    ctx.drawImage(entry.image,0,0,W,halfH,x,y,width,height/2);
    ctx.drawImage(entry.bottomImage,0,halfH,W,H-halfH,x,y+height/2,width,height/2);
  }else{
    ctx.drawImage(source,x,y,width,height);
  }
  if(entry.tint){ctx.shadowBlur=0;ctx.drawImage(entry.tint,x,y,width,height);}ctx.restore();
  if(ctx.canvas?.dataset){ctx.canvas.dataset.shipConfiguration=shipConfigurationKey(config);ctx.canvas.dataset.shipArmorTint=appearance.tier?(entry.tint?'ready':'loading'):'none';ctx.canvas.dataset.shipArmorColor=appearance.accent;}
  return true;
}
export const shipArtCacheState=()=>({entries:cache.size,limit:MAX_IMAGES,loads,evictions,keys:[...cache.keys()]});
/** Sprite-local emitter points, scaled using the unchanged hull frame. */
export function configuredLaserEmitters(laserClass:number,width:number){
  const points=(catalog.laserEmitters as Record<string,number[][]>)[String(bounded(laserClass,5))]??[];
  return points.map(([x,y])=>({x:x*width/catalog.canvas[0],y:-y*width/catalog.canvas[0]}));
}

export function clearShipArtCache(){
  for(const entry of cache.values())cleanupEntry(entry);
  cache.clear();
}
