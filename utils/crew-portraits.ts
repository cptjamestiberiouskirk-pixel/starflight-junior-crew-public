import type {Species} from '../App';
import type {NamePresentation} from './crew-names';
/** Authored presentation tags for the fictional artwork, not biological sex.
 * Insect/reptile designs have no defined gender; their tags remain neutral. */
const portraitStyles:Partial<Record<Species,readonly NamePresentation[]>>={
 Human:['neutral','masculine','feminine','masculine','feminine','feminine','masculine','feminine','masculine','feminine','masculine','feminine','masculine','feminine','feminine','masculine'],
 Android:['neutral','masculine','feminine','masculine','feminine','masculine','feminine','masculine','feminine','feminine','masculine','masculine','masculine','feminine','masculine','feminine'],
 Elowan:['neutral','masculine','feminine','masculine','feminine','masculine','feminine','feminine','masculine','feminine','masculine','masculine','feminine','masculine','feminine','masculine'],
};
export function crewPortraitPresentation(race:Species,id:string):NamePresentation{return portraitStyles[race]?.[Number(id.split('-').at(-1))]??'neutral';}

export interface PortraitMember {id:string;race:Species;portraitId?:string}
export const PORTRAITS_PER_RACE=16; // Fifteen animated atlases plus the retained original atlas.
export const CREW_PORTRAIT_RACES:Species[]=['Human','Velox','Thrynn','Elowan','Android'];
export function portraitIds(race:Species):string[]{
  return Array.from({length:PORTRAITS_PER_RACE},(_,i)=>`${race.toLowerCase()}-${String(i).padStart(2,'0')}`);
}
export function isCrewPortraitId(race:Species,id:unknown):id is string {
  return typeof id==='string'&&portraitIds(race).includes(id);
}
export function crewPortraitId(member:PortraitMember):string {
  return isCrewPortraitId(member.race,member.portraitId)?member.portraitId:`${member.race.toLowerCase()}-00`;
}
export function crewPortraitPath(member:PortraitMember):string {
  const id=crewPortraitId(member);
  return id.endsWith('-00')?`assets/images/crew_${member.race.toLowerCase()}_atlas.webp`:`assets/crew/${id}.webp`;
}
function seedHash(seed:string):number {
  let h=2166136261;
  for(const character of seed)h=Math.imul(h^character.charCodeAt(0),16777619);
  return h>>>0;
}
function pick(race:Species,counts:Map<string,number>,seed:string,legacy=false):string {
  const ids=portraitIds(race),minimum=Math.min(...ids.map(id=>counts.get(id)??0));
  // First legacy member keeps the original face. New recruits begin among the new art.
  const start=legacy?0:1+seedHash(seed)%(PORTRAITS_PER_RACE-1);
  for(let i=0;i<ids.length;i++){
    const id=ids[(start+i)%ids.length];
    if((counts.get(id)??0)===minimum)return id;
  }
  return ids[0];
}
/** Persist appearance once; reserve explicit IDs before filling older saves' missing IDs.
 * Existing assigned faces never change just because the roster is reordered or edited.
 */
export function normalizeCrewPortraits<T extends PortraitMember>(roster:readonly T[]):(T & {portraitId:string})[]{
  const counts=new Map<string,number>();
  for(const member of roster)if(isCrewPortraitId(member.race,member.portraitId))counts.set(member.portraitId,(counts.get(member.portraitId)??0)+1);
  return roster.map(member=>{
    if(isCrewPortraitId(member.race,member.portraitId))return member as T & {portraitId:string};
    const portraitId=pick(member.race,counts,member.id,true);
    counts.set(portraitId,(counts.get(portraitId)??0)+1);
    return {...member,portraitId};
  });
}
/** Includes every roster entry, including reserves and memorial records. Reuse is balanced
 * only when more than eleven members of one race exhaust that race's available faces.
 */
export function allocateCrewPortrait(race:Species,roster:readonly PortraitMember[],seed:string,presentation?:NamePresentation,offset=0):string {
  const counts=new Map<string,number>();
  for(const member of normalizeCrewPortraits(roster))counts.set(member.portraitId!,(counts.get(member.portraitId!)??0)+1);
  const shift=Number.isSafeInteger(offset)&&offset>0?offset:0;
  if(presentation&&presentation!=='neutral'){
    const matching=portraitIds(race).filter(id=>crewPortraitPresentation(race,id)===presentation);
    if(matching.length){
      const minimum=Math.min(...matching.map(id=>counts.get(id)??0));
      if(shift===0){
        const start=seedHash(seed)%matching.length;
        for(let i=0;i<matching.length;i++){const id=matching[(start+i)%matching.length];if((counts.get(id)??0)===minimum)return id;}
      }else{
        const eligible=matching.filter(id=>(counts.get(id)??0)===minimum);
        const start=seedHash(seed)%matching.length;
        let baseId=matching[0];
        for(let i=0;i<matching.length;i++){const id=matching[(start+i)%matching.length];if((counts.get(id)??0)===minimum){baseId=id;break;}}
        const baseIdx=Math.max(0,eligible.indexOf(baseId));
        return eligible[(baseIdx+shift)%eligible.length];
      }
    }
  }
  if(shift===0)return pick(race,counts,seed);
  const ids=portraitIds(race),minimum=Math.min(...ids.map(id=>counts.get(id)??0));
  const eligible=ids.filter(id=>(counts.get(id)??0)===minimum);
  const baseId=pick(race,counts,seed);
  const baseIdx=Math.max(0,eligible.indexOf(baseId));
  return eligible[(baseIdx+shift)%eligible.length];
}

/** Step through portraits from baseId on explicit Cycle Face clicks:
 * - When styleFilter is 'masculine' or 'feminine', restrict strictly to that gender's portraits (falling back to all if unclassified alien).
 * - Otherwise ('auto' or 'neutral'), step across ALL portraits of that species (including -00). */
export function cycleCrewPortrait(
  race:Species,
  roster:readonly PortraitMember[],
  baseId:string,
  steps:number,
  styleFilter?:'auto'|NamePresentation,
):string {
  const shift=Number.isSafeInteger(steps)&&steps>0?steps:0;
  if(shift===0)return baseId;
  const counts=new Map<string,number>();
  for(const member of normalizeCrewPortraits(roster))counts.set(member.portraitId!,(counts.get(member.portraitId!)??0)+1);
  const allIds=portraitIds(race);
  const genderLocked=styleFilter==='masculine'||styleFilter==='feminine';
  const filtered=genderLocked?allIds.filter(id=>crewPortraitPresentation(race,id)===styleFilter):allIds;
  const candidates=filtered.length>0?filtered:allIds;
  const minimum=Math.min(...candidates.map(id=>counts.get(id)??0));
  const pool=candidates.filter(id=>(counts.get(id)??0)===minimum);
  const startIdx=pool.indexOf(baseId);
  return startIdx>=0?pool[(startIdx+shift)%pool.length]:pool[(shift-1)%pool.length];
}
