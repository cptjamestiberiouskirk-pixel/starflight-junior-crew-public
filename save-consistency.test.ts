import assert from 'node:assert/strict';
import {decodeSaveFromBase64,encodeSaveToBase64,restorableSaveSlot,type ExportSavePayload} from './utils/save-codec';
import {CANONICAL_ARTIFACTS} from './surface';
import {initialArtifactStock} from './utils/artifact-shop';
import fixture from './test-fixtures/commissioned-mission.json';

export function runSaveConsistencyTests(){
  let passed=0;
  const fresh=()=>structuredClone(fixture) as ExportSavePayload;
  const art=(id:string)=>({...structuredClone(CANONICAL_ARTIFACTS.find(a=>a.id===id)!),appraised:false});
  const rover=(id:string)=>{const a=art(id);return {id:'cargo-'+id,type:'artifact',name:a.codeName,volume:a.volume,value:a.basePrice,artifactRef:a};};
  const validate=(mutate:(s:any)=>void,accepted:boolean,label:string)=>{
    const p=fresh();mutate(p.data.snapshot);const before=JSON.stringify(p),base64=encodeSaveToBase64(p);
    for(const raw of [before,JSON.stringify(p.data),base64,base64.slice(8)]){assert.equal(!!decodeSaveFromBase64(raw),accepted,label);passed++;}
    assert.equal(!!restorableSaveSlot(p.data,'E'),accepted,label+' stored slot');passed++;
    assert.equal(JSON.stringify(p),before,'Validation never changes supplied data');passed++;
  };
  for(const [key,value]of [['hullIntegrity',251],['hullIntegrity',-1],['playerArmorPoints',1501],['playerShieldPoints',2501],['cargoPods',17],['engineClass',6]]as const)
    validate(s=>s[key]=value,false,'Impossible '+key);
  validate(s=>{s.armorClass=0;s.playerArmorPoints=500;s.shieldClass=0;s.playerShieldPoints=2500;},true,'Legacy armor default and shield downgrade retain valid absolute limits');
  for(const value of [-1,251])validate(s=>s.crewRoster[0].skills.science=value,false,'Impossible crew skill');
  for(const value of [0,250])validate(s=>s.crewRoster[0].skills.science=value,true,'Crew skill boundary');
  validate(s=>{s.enduriumFuel=50;s.cargoHold={};},true,'Exact base hold capacity');
  validate(s=>{s.enduriumFuel=50.001;s.cargoHold={};},false,'Overfilled base hold');
  validate(s=>{s.cargoPods=16;s.enduriumFuel=850;s.cargoHold={};},true,'Maximum installed hold capacity');
  validate(s=>{s.enduriumFuel=45;s.cargoHold={Endurium:6};},false,'Legacy fuel alias participates in restored capacity');
  validate(s=>{s.enduriumFuel=45;s.cargoHold={Endurium:5};},true,'Legacy fuel exact capacity');
  validate(s=>s.cargoHold.Unobtainium=1,false,'Unknown ship mineral');
  validate(s=>s.vehicleHold=[{id:'min',name:'Unobtainium',type:'mineral',volume:1,value:1}],false,'Unknown rover mineral');
  for(const volume of [50,50.001])validate(s=>s.vehicleHold=[{id:'ore',name:'Copper',type:'mineral',volume,value:240*volume}],volume===50,'Rover capacity boundary');
  validate(s=>{s.enduriumFuel=49;s.specimensInHold=[{id:'life',type:'specimen',name:'Survey crawler',volume:2,value:40}];},false,'Specimens count toward ship capacity');
  for(const item of [...CANONICAL_ARTIFACTS,...initialArtifactStock().map(e=>e.artifact)]){
    validate(s=>{s.cargoPods=16;s.artifactsInHold=[{...item,appraised:false}];s.artifactStock=[];},true,'Complete catalog variant '+item.id);
  }
  validate(s=>s.artifactsInHold=[{...art('crystal-cone'),id:'art-crystal_cone'}],true,'Legacy artifact ID alias');
  validate(s=>s.artifactsInHold=[{...art('art-09'),id:'09',basePrice:15999.999999999998,value:15999.999999999998}],true,'Earned transfer rounding and numeric ID');
  for(const patch of [{id:'fake'},{volume:.01},{basePrice:999999},{value:999999},{name:'The Crystal Orb'},{realName:'The Crystal Orb'}])
    validate(s=>s.artifactsInHold=[{...art('crystal-cone'),...patch}],false,'Forged artifact identity/value/volume');
  validate(s=>{const a=art('whining-orb');s.artifactsInHold=[{...a,volume:.2}];},false,'Cannot mix cheap-volume depot variant with valuable ruins variant');
  validate(s=>{s.artifactStock=initialArtifactStock();s.artifactStock[0].price=1;},false,'Forged depot price');
  validate(s=>s.artifactsInHold=[art('crystal-cone'),art('crystal-cone')],false,'Duplicate unique relic');
  validate(s=>{s.artifactsInHold=[art('crystal-cone')];s.vehicleHold=[rover('crystal-cone')];},false,'Unique relic split across holds');
  for(const count of [3,4])validate(s=>s.artifactsInHold=Array.from({length:count},()=>art('black-egg')),count===3,'Three legitimate Black Egg sites');
  validate(s=>s.artifactsInHold=[art('art-01'),art('art-01')],true,'General curios may repeat');
  validate(s=>{s.artifactStock=initialArtifactStock();s.artifactsInHold=initialArtifactStock().map(e=>e.artifact);},true,'Legacy depot refill can repeat its starting items');
  validate(s=>s.vehicleHold=[{...rover('black-egg'),value:999999}],false,'Forged rover artifact value');
  validate(s=>s.vehicleHold=[{...rover('crystal-cone'),isArmed:true}],false,'Only Black Eggs can be armed');
  validate(s=>s.vehicleHold=[{...rover('black-egg'),isArmed:true,name:'The Black Egg [ARMED]'}],true,'Legacy carried armed egg restores disarmed');
  const ground=(cargo:any[])=>({planetSeed:1,planetType:'Rock',color:'#999',hydrosphereCompound:'Water',scannedTimer:0,minerals:[],ruins:[],lifeforms:[],droppedCargo:cargo});
  const dropped={...rover('crystal-cone'),id:'drop-1794440000000-0.123',x:0,y:0};
  validate(s=>{s.currentSurfaceState=ground([dropped]);s.planetSurfaces={'125-100-0':structuredClone(s.currentSurfaceState)};},true,'Mirrored dropped relic counted once');
  validate(s=>{s.currentSurfaceState=ground([dropped]);s.artifactsInHold=[art('crystal-cone')];},false,'Unique relic cannot be aboard and on the ground');
  validate(s=>s.planetSurfaces={'125-100-0':ground([dropped]),'125-100-1':ground([{...dropped,id:'drop-1794440000001-0.456'}])},false,'Unique relic cannot be on two planets');
  validate(s=>{s.currentSurfaceState=ground([dropped,dropped]);},false,'Repeated ground record cannot bypass uniqueness');
  const legacy={...rover('crystal-cone'),id:'crystal-cone',artifactRef:undefined};
  validate(s=>s.vehicleHold=[legacy],true,'Reference-less legacy relic before boarding');
  const boarded=(item:typeof legacy)=>({id:item.id,realName:item.name,codeName:item.name,name:item.name,volume:item.volume,basePrice:item.value,value:item.value,description:'',appraised:false});
  validate(s=>s.artifactsInHold=[boarded(legacy)],true,'Reference-less relic after normal boarding');
  validate(s=>s.currentSurfaceState=ground([{...legacy,id:dropped.id,x:0,y:0}]),true,'Reference-less relic after normal drop');
  validate(s=>s.vehicleHold=[{...legacy,id:dropped.id}],true,'Reference-less relic after normal pickup');
  validate(s=>s.artifactsInHold=[boarded({...legacy,id:dropped.id})],true,'Reference-less relic after drop, pickup and boarding');
  validate(s=>{s.artifactsInHold=[boarded({...legacy,id:dropped.id}),art('crystal-cone')];},false,'Legacy generated drop ID still participates in uniqueness');
  validate(s=>{s.gameWon=true;delete s.destroyedPlanetKeys;delete s.destroyedPlanets;},true,'Legacy victory repair remains available');
  validate(s=>{s.artifactsInHold=[art('black-egg')];s.bridgeLog=[];delete s.miraGuide;},true,'Direct discovery needs no tutorial or acquisition log');
  validate(s=>s.credits=1000000,true,'Plausible wallet edit cannot be authenticated offline');
  return {passed,failed:0,results:[]};
}
