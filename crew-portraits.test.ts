import assert from 'node:assert/strict';
import {CREW_PORTRAIT_RACES,PORTRAITS_PER_RACE,allocateCrewPortrait,cycleCrewPortrait,crewPortraitPresentation,normalizeCrewPortraits,portraitIds,isCrewPortraitId,crewPortraitPath,type PortraitMember} from './utils/crew-portraits';
import {decodeSaveFromBase64,encodeSaveToBase64,type ExportSavePayload} from './utils/save-codec';
import fixture from './test-fixtures/commissioned-mission.json';

export function runCrewPortraitTests(){
  let passed=0;const check=(condition:boolean,label:string)=>{assert(condition,label);passed++;};
  for(const race of CREW_PORTRAIT_RACES){
    const roster:PortraitMember[]=[];
    for(let n=0;n<25;n++){
      const member={id:`${race}-${n}`,race,portraitId:allocateCrewPortrait(race,roster,`seed-${n}`)};
      if(n<PORTRAITS_PER_RACE)check(!roster.some(c=>c.portraitId===member.portraitId),`${race} recruit ${n} gets unused portrait`);
      roster.push(member);
    }
    check(new Set(roster.map(c=>c.portraitId)).size===PORTRAITS_PER_RACE,`${race} uses all ${PORTRAITS_PER_RACE} portraits`);
    const counts=portraitIds(race).map(id=>roster.filter(c=>c.portraitId===id).length);
    check(Math.max(...counts)-Math.min(...counts)<=1,`${race} exhausted pool repeats evenly`);
    const without=roster.slice(0,PORTRAITS_PER_RACE).filter((_,i)=>i!==4);
    check(allocateCrewPortrait(race,without,'replacement')===roster[4].portraitId,`${race} freed portrait becomes reusable`);
    const legacy=Array.from({length:PORTRAITS_PER_RACE},(_,n)=>({id:`old-${n}`,race}));
    const migrated=normalizeCrewPortraits(legacy);
    check(new Set(migrated.map(c=>c.portraitId)).size===PORTRAITS_PER_RACE,`${race} old clone roster migrates uniquely`);
    check(migrated[0].portraitId===`${race.toLowerCase()}-00`,`${race} first old member retains original`);
    check(!('portraitId' in legacy[0]),'Migration does not mutate input');
    check(JSON.stringify(normalizeCrewPortraits(migrated))===JSON.stringify(migrated),'Migration idempotent');
    const explicit={...legacy[0],portraitId:`${race.toLowerCase()}-01`};
    const reserved=normalizeCrewPortraits([...legacy.slice(1),explicit]);
    check(reserved.at(-1)!.portraitId===explicit.portraitId&&reserved.filter(c=>c.portraitId===explicit.portraitId).length===1,'Explicit later appearance reserved before legacy allocation');
    const reversed=normalizeCrewPortraits([...migrated].reverse());
    check(reversed.every(c=>migrated.find(m=>migrated&&m.id===c.id)?.portraitId===c.portraitId),'Reorder keeps appearances');
    check(crewPortraitPath(migrated[0])===`assets/images/crew_${race.toLowerCase()}_atlas.webp`,'Original atlas retained');
    check(crewPortraitPath({...legacy[0],portraitId:`${race.toLowerCase()}-15`})===`assets/crew/${race.toLowerCase()}-15.webp`,'New atlas path valid');
    check(!isCrewPortraitId(race,'../../bad.webp')&&!isCrewPortraitId(race,`${race.toLowerCase()}-16`),'Reject paths and out of range IDs');
    const payload=structuredClone(fixture) as unknown as ExportSavePayload;
    payload.data.snapshot!.crewRoster=roster.slice(0,PORTRAITS_PER_RACE).map(c=>({...payload.data.snapshot!.crewRoster[0],...c}));
    const encoded=encodeSaveToBase64(payload),decoded=decodeSaveFromBase64(encoded);
    check(decoded?.data.snapshot!.crewRoster.every((c,i)=>c.portraitId===roster[i].portraitId)===true,'Public save roundtrip retains IDs');
    const bad=structuredClone(payload);bad.data.snapshot!.crewRoster[0].portraitId='human-99';
    check(decodeSaveFromBase64(JSON.stringify(bad))===null,'Malformed appearance rejected before restore');
  }
  check(decodeSaveFromBase64(JSON.stringify(fixture))!==null,'Legacy save without optional appearance remains valid');
  const mixed=CREW_PORTRAIT_RACES.flatMap(race=>Array.from({length:5},(_,n)=>({id:`${race}-${n}`,race})));
  check(new Set(normalizeCrewPortraits(mixed).map(crewPortraitPath)).size===25,'Full mixed roster uses 25 unique images');
  const same=normalizeCrewPortraits(Array.from({length:PORTRAITS_PER_RACE},(_,n)=>({id:`crew-${n}`,race:'Human' as const,alive:n!==0})));
  check(allocateCrewPortrait('Human',same.slice(0,PORTRAITS_PER_RACE-1),'new')===same[PORTRAITS_PER_RACE-1].portraitId,'Dead and reserve roster entries reserve their portrait');
  check(normalizeCrewPortraits([{id:'a',race:'Human' as const,portraitId:'velox-01'}])[0].portraitId==='human-00','Cross-race internal stale ID safely normalizes');
  for(const race of CREW_PORTRAIT_RACES){
    const base=allocateCrewPortrait(race,[],`preview-${race}-0`,'masculine');
    const autoCycled=Array.from({length:PORTRAITS_PER_RACE},(_,step)=>cycleCrewPortrait(race,[],base,step,'auto'));
    check(autoCycled[0]===base&&autoCycled[1]!==base,`${race} Cycle face changes immediately on first click`);
    check(new Set(autoCycled).size===PORTRAITS_PER_RACE,`${race} Cycle face under auto style visits all ${PORTRAITS_PER_RACE} portraits`);
    const neutralCycled=new Set(Array.from({length:PORTRAITS_PER_RACE},(_,step)=>cycleCrewPortrait(race,[],base,step,'neutral')));
    check(neutralCycled.size===PORTRAITS_PER_RACE,`${race} Cycle face under neutral style visits all ${PORTRAITS_PER_RACE} portraits`);
  }
  for(const race of ['Human','Elowan','Android'] as const){
    for(const gender of ['masculine','feminine'] as const){
      const expected=portraitIds(race).filter(id=>crewPortraitPresentation(race,id)===gender);
      const base=allocateCrewPortrait(race,[],`preview-${race}-${gender}`,gender);
      const visited=Array.from({length:expected.length},(_,step)=>cycleCrewPortrait(race,[],base,step,gender));
      check(visited.every(id=>crewPortraitPresentation(race,id)===gender),`${race} ${gender} Cycle face stays strictly within ${gender} portraits`);
      check(new Set(visited).size===expected.length,`${race} ${gender} Cycle face visits all ${expected.length} ${gender} portraits`);
    }
  }
  return {passed,failed:0,results:[]};
}
