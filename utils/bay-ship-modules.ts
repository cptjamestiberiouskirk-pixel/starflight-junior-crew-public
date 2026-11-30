import {armorAppearance} from './armor-style';
import {buildTacticalArmor,classArmorAtlas} from './tactical-armor';
import * as THREE from 'three';
import {bayOutfitting,type BayOutfitting} from './bay-outfitting';
import kitManifest from '../assets/models/ship-outfitting-kit.json';

/** Rear-to-front alternating port (0..7) and starboard (8..15) spine hardpoints. */
export const CARGO_POD_MOUNT_ORDER:readonly number[]=[0,8,1,9,2,10,3,11,4,12,5,13,6,14,7,15];

/** Authored Blender 5.2 fittings and Tripo Studio H3.1 -> Blender 5.3 armor modules. */
export class BayShipModules {
 readonly group=new THREE.Group();
 private models=new Map<string,THREE.Object3D>();
 private armor:THREE.Mesh[]=[];
 private armorCrests:THREE.Object3D[]=[];
 private armorMaterial=new THREE.MeshToonMaterial({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 private armorCoverage:ReturnType<typeof buildTacticalArmor>;
 private tierAtlases=new Map<number,THREE.Texture|null>();
 private value:BayOutfitting={cargoPods:0,armorClass:0,laserClass:0,missileClass:0,engineClass:0};
 private key='';
 constructor(parent:THREE.Object3D,kit:THREE.Group,private armorMaps:Map<number,THREE.Texture>=new Map(),armorKit?:THREE.Group){
  this.group.name='Approved Blender 5.2 installed equipment';
  const materials=new Map<string,THREE.Material>();
  kit.traverse((o:any)=>{
   if(!o.isMesh)return;
   const name=o.userData.source_material as keyof typeof kitManifest.palette;
   if(!materials.has(name)){
    const p=kitManifest.palette[name];const color=new THREE.Color(...p.color as [number,number,number]);
    materials.set(name,p.unlit?new THREE.MeshBasicMaterial({color}):new THREE.MeshToonMaterial({color}));
   }
   o.material=materials.get(name);o.castShadow=true;o.receiveShadow=true;
  });
  for(const row of kitManifest.groups){
   const model=kit.getObjectByName(row.name);if(!model)throw new Error('Missing approved fitting '+row.name);
   model.visible=false;this.models.set(row.name,model);this.group.add(model);
  }
  // Allocate actual modeled skin area, including side and underside faces.
  this.armorCoverage=buildTacticalArmor(parent);
  this.armorCoverage.geometries.forEach((surface,index)=>{
   const overlay=new THREE.Mesh(surface,this.armorMaterial);overlay.name='Approved tactical ceramic surface';overlay.userData.armorBand=index+1;overlay.renderOrder=1;overlay.castShadow=true;overlay.receiveShadow=true;overlay.visible=false;this.armor.push(overlay);
  });
  if(this.armor.length)this.group.add(...this.armor);
  if(armorKit){
   for(let tier=1;tier<=5;tier++){
    const crest=armorKit.getObjectByName(`armor-band-${tier}`);
    if(crest){
     crest.visible=false;crest.userData.armorCrestTier=tier;
     const crestMat=new THREE.MeshToonMaterial();
     crest.userData.crestMaterial=crestMat;
     crest.traverse((m:any)=>{if(m.isMesh){m.material=crestMat;m.castShadow=true;m.receiveShadow=true;}});
     this.armorCrests.push(crest);this.group.add(crest);
    }
   }
  }
  parent.add(this.group);
 }
 private atlasFor(tier:number){
  if(this.tierAtlases.has(tier))return this.tierAtlases.get(tier)??null;
  const src=this.armorMaps.get(tier)??this.armorMaps.get(5)??this.armorMaps.values().next().value;
  const built=classArmorAtlas(src,tier);this.tierAtlases.set(tier,built);return built;
 }
 update(input:Parameters<typeof bayOutfitting>[0]){
  const cfg=bayOutfitting(input),key=JSON.stringify(cfg);if(key===this.key)return;this.key=key;this.value=cfg;
  const activeCargo=new Set<number>(CARGO_POD_MOUNT_ORDER.slice(0,cfg.cargoPods));
  for(const [name,model] of this.models){
   const [family,number]=name.split('-');const index=Number(number);
   model.visible=family==='cargo'?activeCargo.has(index):family==='laser'?index===cfg.laserClass:index===cfg.missileClass;
  }
  const appearance=armorAppearance(cfg.armorClass);
  const atlas=cfg.armorClass>0?this.atlasFor(cfg.armorClass):null;
  this.armorMaterial.color.set('#ffffff').lerp(new THREE.Color(appearance.accent),appearance.tier?0.12:0);
  this.armorMaterial.map=atlas;this.armorMaterial.needsUpdate=true;
  this.armor.forEach((mesh,index)=>mesh.visible=cfg.armorClass>index&&!!this.armorMaterial.map);
  this.armorCrests.forEach(crest=>{
   const cTier=crest.userData.armorCrestTier??99;
   const cMat=crest.userData.crestMaterial as THREE.MeshToonMaterial|undefined;
   if(cMat&&cfg.armorClass>=cTier){cMat.map=atlas??this.atlasFor(cTier);cMat.color.copy(this.armorMaterial.color);cMat.needsUpdate=true;}
   crest.visible=cfg.armorClass>=cTier;
  });
 }
 diagnostics(){
  const visible=[...this.models.entries()].filter(([,m])=>m.visible).map(([name])=>name);
  const laser=kitManifest.groups.find(g=>g.name===`laser-${this.value.laserClass}`);
  const missile=kitManifest.groups.find(g=>g.name===`missile-${this.value.missileClass}`);
  const covered=this.armor.reduce((n,m,i)=>n+(m.visible?this.armorCoverage.bandAreas[i]:0),0);
  const appearance=armorAppearance(this.value.armorClass);
  return {...this.value,cargoPods:visible.filter(n=>n.startsWith('cargo-')).length,armorPlates:kitManifest.armorCoverage.find(c=>c.class===this.value.armorClass)?.coveredPixels??0,armorRequestedCoveragePercent:this.value.armorClass*20,armorEligibleArea:this.armorCoverage.totalArea,armorCoveredArea:covered,armorCoveragePercent:this.armorCoverage.totalArea?Number((covered/this.armorCoverage.totalArea*100).toFixed(6)):0,armorGlazingKeepouts:this.armorCoverage.keepouts.length,armorPlacement:'modeled-surface-area',armorStyle:'approved-tactical-white-ceramic',armorMaterial:appearance.materialName,armorCrestsVisible:this.armorCrests.filter(c=>c.visible).length,laserBarrels:laser?.primaryCount??0,missileTubes:missile?.primaryCount??0,weaponsStowed:true,source:'Tripo Studio H3.1 + Blender 5.3.0',visibleModels:visible};
 }
}
