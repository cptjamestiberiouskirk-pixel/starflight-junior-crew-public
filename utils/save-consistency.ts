import {CANONICAL_ARTIFACTS,type ArtifactData} from '../surface';
import {initialArtifactStock} from './artifact-shop';
import {MINERAL_CATALOG} from './economy';
import {shipCargoVolume,planetKey,survivingPlanets} from './gameplay-rules';
import {UNIVERSE} from '../galaxy';

const mineralNames=new Set(MINERAL_CATALOG.map(item=>item.name));
const normalizeId=(id:string)=>id.replace(/^art-/,'').replaceAll('_','-');
const definitions=[...CANONICAL_ARTIFACTS,...initialArtifactStock().map(entry=>entry.artifact)];
// Inventory transfers can introduce tiny floating-point rounding differences.
const same=(a:number,b:number)=>Math.abs(a-b)<=1e-7;
const fits=(amount:number,capacity:number)=>Number.isFinite(amount)&&amount<=capacity+1e-7;
type SavedArtifact=ArtifactData & {appraised?:boolean};
type Cargo={id:string;type:string;name:string;volume:number;value:number;artifactRef?:SavedArtifact;isArmed?:boolean};
const names=(item:ArtifactData)=>[item.realName,item.codeName,item.name].filter((name):name is string=>name!==undefined);
const droppedId=(id:string)=>/^drop-\d+-0\.\d+$/.test(id);

function definition(item:SavedArtifact) {
  const id=normalizeId(item.id);
  return definitions.find(candidate=>(normalizeId(candidate.id)===id||droppedId(item.id))
    &&same(item.volume,candidate.volume)&&same(item.basePrice,candidate.basePrice)
    &&(item.value===undefined||same(item.value,candidate.basePrice))
    &&(item.realName===candidate.realName&&item.codeName===candidate.codeName
      ||item.realName===item.codeName&&names(candidate).includes(item.realName))
    &&(item.name===undefined||names(candidate).includes(item.name)));
}

function cargoArtifact(item:Cargo) {
  // Older cargo may omit the reference, but must still match a known complete
  // artifact variant. Never accept a low-volume/high-value hybrid of two variants.
  const ref=item.artifactRef;
  const match=ref?definition(ref):definitions.find(candidate=>
    (normalizeId(item.id)===normalizeId(candidate.id)||droppedId(item.id))
    &&names(candidate).includes(item.name.replace(/\s*\[ARMED\]/gi,''))
    &&same(item.volume,candidate.volume)&&same(item.value,candidate.basePrice));
  const name=item.name.replace(/\s*\[ARMED\]/gi,'');
  return match&&same(item.volume,match.volume)&&same(item.value,match.basePrice)
    &&[match.realName,match.codeName,match.name].includes(name)
    &&(!item.isArmed||match.id==='black-egg')?match:undefined;
}

function cargoIsConsistent(item:Cargo) {
  if(item.type==='mineral')return mineralNames.has(item.name)&&!item.artifactRef&&!item.isArmed;
  if(item.type==='specimen')return !item.artifactRef&&!item.isArmed;
  return !!cargoArtifact(item);
}

/** Run after structural validation. These are consistency checks, not proof of
 * earned progress: an offline client cannot authenticate its own saved history.
 * Do not infer acquisition from logs/tutorial flags or demand later-version fields.
 */
export function validSaveConsistency(s:Record<string,any>):boolean {
  if(s.hullIntegrity<0||s.hullIntegrity>250)return false;
  // Historical armor defaults and shield downgrade saves can exceed the current
  // class capacity. Enforce absolute game limits without invalidating those saves.
  if(s.playerArmorPoints>1500||s.playerShieldPoints>2500)return false;
  if(s.crewRoster.some((member:any)=>Object.values(member.skills).some((value:any)=>typeof value==='number'&&(value<0||value>250))))return false;
  if(Object.keys(s.cargoHold).some(name=>!mineralNames.has(name)))return false;
  const rover:Cargo[]=s.vehicleHold??[],specimens:Cargo[]=s.specimensInHold??[];
  if(specimens.some(item=>item.type!=='specimen')||![...rover,...specimens].every(cargoIsConsistent))return false;
  // Legacy Endurium in cargoHold is added to the separate fuel tank on restore.
  const used=shipCargoVolume(s.enduriumFuel+(s.cargoHold.Endurium??0),s.cargoHold,s.artifactsInHold,specimens);
  if(!fits(used,50+50*s.cargoPods)||!fits(rover.reduce((sum,item)=>sum+item.volume,0),50))return false;
  const stock=s.artifactStock??[];
  if(!s.artifactsInHold.every(definition)||stock.some((entry:any)=>!definition(entry.artifact)||!same(entry.price,Math.max(1,Math.round(entry.artifact.basePrice*2)))))return false;
  // A surface's live copy also occurs in planetSurfaces. Validate both without
  // double-counting them or treating recovered ruin records as physical cargo.
  const surfaceEntries=Object.entries(s.planetSurfaces??{}) as [string,any][];
  for(const surface of [s.currentSurfaceState,...surfaceEntries.map(([,surface])=>surface)] as any[]){
    if(surface&&!surface.droppedCargo.every(cargoIsConsistent))return false;
  }
  const star=UNIVERSE.stars.find(star=>star.id===s.currentStarId)!;
  const destroyed=[...(s.destroyedPlanetKeys??s.destroyedPlanets??[])];
  if(s.gameWon||s.flaresStopped||s.flaresHalted)destroyed.push('192-152-0');
  const planet=Number.isInteger(s.orbitPlanetIndex)?survivingPlanets(star.planets,star.x,star.y,destroyed)[s.orbitPlanetIndex]:undefined;
  // The current surface is authoritative over its retained copy after load.
  // Older diagnostic/legacy slots can lack an orbit index; deduplicate only an
  // exact mirror in that case, never all planets that happen to share a seed.
  const current=s.currentSurfaceState;
  const legacyMirror=current&&!planet?JSON.stringify(current):undefined;
  const mirrorKey=planet?planetKey(star.x,star.y,planet.orderIndex):current
    ?surfaceEntries.find(([,surface])=>JSON.stringify(surface)===legacyMirror)?.[0]:undefined;
  const physicalSurfaces=[...surfaceEntries.filter(([key])=>!current||key!==mirrorKey).map(([,surface])=>surface),...(current?[current]:[])];
  const physicalCargo=[...rover,...physicalSurfaces.flatMap(surface=>surface.droppedCargo)] as Cargo[];
  const held=[...s.artifactsInHold.map(definition),...stock.map((entry:any)=>definition(entry.artifact)),...physicalCargo.filter(item=>item.type==='artifact').map(cargoArtifact)];
  const counts=new Map<string,number>();
  for(const item of held){const id=normalizeId(item!.id);counts.set(id,(counts.get(id)??0)+1);}
  // General curios refill; the depot can refill its two legacy starting items;
  // the Black Box can be bought again. Three separate Black Egg sites exist.
  for(const artifact of CANONICAL_ARTIFACTS){
    if(!artifact.specialEffectDesc||['flat-device','whining-orb','black-box'].includes(artifact.id))continue;
    if((counts.get(artifact.id)??0)>(artifact.id==='black-egg'?3:1))return false;
  }
  return true;
}
