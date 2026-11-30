import {initialTutorialProgress,readTutorialProgress,type TutorialProgress} from './onboard-tutorial';
import {readStoryGuide,validStoryGuide,type StoryGuide} from './story-tutorial';

const milestones=['departed','landed','mined','returned','sold','reopenConfirmed'] as const;
type Milestone=typeof milestones[number];
export interface TutorialSave {version:1;started:boolean;progress:Pick<TutorialProgress,Milestone>;story?:StoryGuide;}
export function tutorialSave(progress:TutorialProgress,started:boolean,story?:StoryGuide):TutorialSave {
 return {version:1,started,progress:Object.fromEntries(milestones.map(key=>[key,progress[key]===true])) as TutorialSave['progress'],...(story?{story:readStoryGuide(story)}:{})};
}
/** A new mission may keep voice-guide opt-in, but never previous mission progress. */
export function freshTutorialSave(started=false):TutorialSave {
 return tutorialSave(initialTutorialProgress(),started,readStoryGuide(null));
}
export function validTutorialSave(value:unknown):value is TutorialSave {
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>,p=v.progress;
 return v.version===1&&typeof v.started==='boolean'&&!!p&&typeof p==='object'&&!Array.isArray(p)
  &&milestones.every(key=>typeof (p as Record<string,unknown>)[key]==='boolean')&&(v.story===undefined||validStoryGuide(v.story));
}
type SavedEvidence={miraGuide?:TutorialSave;location:string;vehicleHold?:{type:string;volume:number}[];
 bridgeLog?:{type?:string;text:string}[];systemMessages?:{type?:string;text:string}[];bankLedger?:{desc:string;amount:number}[];};
/** Legacy backups have no guide metadata. Recover only milestones supported by
 * their recorded events; never alter a mission or invent a confirmed reopen. */
export function recoverTutorialSave(snapshot:SavedEvidence):TutorialSave {
 if(validTutorialSave(snapshot.miraGuide))return tutorialSave(readTutorialProgress(JSON.stringify(snapshot.miraGuide.progress)),snapshot.miraGuide.started,snapshot.miraGuide.story);
 const p=initialTutorialProgress();
 p.mined=!!snapshot.vehicleHold?.some(item=>item.type==='mineral'&&item.volume>0)
  ||[...(snapshot.bridgeLog??[]),...(snapshot.systemMessages??[])].some(line=>line.type==='info'&&Number(line.text.match(/^(?:Deposit depleted|Mining stopped)\. Extracted (\d+(?:\.\d+)?) m³\.$/)?.[1])>0);
 p.sold=p.mined&&!!snapshot.bankLedger?.some(entry=>entry.amount>0&&/^Sold [\d.]+ m³ .+/.test(entry.desc));
 p.landed=p.mined||['On Planet','Terrain Vehicle'].includes(snapshot.location);
 p.departed=p.landed||['Star System','Hyperspace','In Orbit','Landing','Encounter'].includes(snapshot.location);
 p.returned=p.mined&&(['Starport','Docking Bay'].includes(snapshot.location)||p.sold);
 return tutorialSave(p,false);
}
