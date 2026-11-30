import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let sprite:HTMLImageElement|undefined;
/** Decorative staging cargo, separate from installed ship pods and inventory. */
export function drawBayCargo(ctx:CanvasRenderingContext2D,width:number,height:number){
  if(typeof Image==='undefined')return;
  if(!sprite){sprite=new Image();sprite.src=new URL('../assets/models/props/mineral-sample-crate/topdown.png',import.meta.url).href;}
  if(!sprite.complete||!sprite.naturalWidth)return;
  const size=Math.min(64,Math.max(42,width*.12),height*.24),x=8,y=8;
  // A floor staging pad grounds the loose prop outside the moving gantry.
  ctx.save();ctx.fillStyle='#182531';ctx.strokeStyle='#62717b';ctx.lineWidth=1;
  ctx.fillRect(x,y+size*.12,size,size*.76);ctx.strokeRect(x+.5,y+size*.12+.5,size-1,size*.76-1);
  ctx.strokeStyle='#aa8d35';ctx.lineWidth=2;
  for(const side of [0,1]){const px=x+side*size;ctx.beginPath();ctx.moveTo(px,y+size*.12+7);ctx.lineTo(px,y+size*.12);ctx.lineTo(px+(side?-7:7),y+size*.12);ctx.stroke();}
  ctx.restore();
  ctx.save();ctx.shadowColor='#0009';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
  ctx.drawImage(sprite,x,y,size,size);ctx.restore();
  ctx.canvas.dataset.bayCargo='mineral-sample-crate';
}

/** Bay geometry is Z-up; standard glTF imports Y-up. Keep the source intact. */
export async function loadBayCargo(){
  const {scene:model}=await new GLTFLoader().loadAsync(new URL('../assets/models/props/mineral-sample-crate/mineral-sample-crate.glb',import.meta.url).href);
  const staging=new THREE.Group();staging.name='Mineral sample staging crate';
  // Match the authored bay's visual units, outside the central flight path,
  // forward of the berth clamps and well behind the door sweep at Y=78.
  staging.position.set(22,38,.08);staging.rotation.z=-.18;
  model.rotation.x=Math.PI/2;model.scale.setScalar(4);staging.add(model);
  model.traverse((o:any)=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return staging;
}
