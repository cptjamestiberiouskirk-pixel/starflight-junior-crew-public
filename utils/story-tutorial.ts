import type {TutorialContext,TutorialLessonId} from './onboard-tutorial';
/** Guidance only. Campaign progress comes from the loaded mission, never the guide. */
export interface StoryGuide {active:boolean;briefed:boolean;charted:boolean;}
export const initialStoryGuide=():StoryGuide=>({active:false,briefed:false,charted:false});
export function validStoryGuide(value:unknown):value is StoryGuide {
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&['active','briefed','charted'].every(k=>typeof (value as Record<string,unknown>)[k]==='boolean');
}
export function readStoryGuide(raw:unknown):StoryGuide {return validStoryGuide(raw)?{active:raw.active,briefed:raw.briefed,charted:raw.charted}:initialStoryGuide();}
export interface StoryContext {
 atSignalSystem:boolean;atSignalPlanet:boolean;chartTargetVisible:boolean;
 eggOnRover:boolean;eggAboard:boolean;leadRecovered:boolean;nearCache:boolean;cacheLeftBehind:boolean;
 drone:boolean;droneDenied:boolean;droneBusy:boolean;investigationAdvanced?:boolean;
}
export function observeStoryGuide(p:StoryGuide,c?:StoryContext):StoryGuide {
 return c&&p.active?{...p,charted:p.charted||c.chartTargetVisible}:p;
}
export const STORY_LESSONS=[
 {id:'story-brief',title:'The unidentified border signal',target:"SHIP'S LOG",text:"Your first story lead is an unidentified border signal. At Arth, open Operations. Away from port, open the Ship's Log. Expand the Operations case file and read the observatory report. Then tell me you have read it. Your expedition training remains available."},
 {id:'story-chart',title:'Mark the signal on your chart',target:'Show on starmap',text:"In the Operations case file, choose Show on starmap. The signal leads to Planet One at coordinates one forty-three, one fifteen. The marker helps you navigate. It does not steer the ship. Close the chart when you have checked the route."},
 {id:'story-prepare',title:'Prepare for the border journey',target:'7. DOCKING',text:"Before departure, check your six crew assignments, engine, hull and Endurium reserve. Refuel or repair at Arth if needed. Export a backup. Then use Docking Bay to launch. This journey leaves the home system. Keep fuel for the return."},
 {id:'story-travel',title:'Travel toward the signal',target:'Navigation',text:"The destination is the system at one forty-three, one fifteen. Leave your current orbit or surface safely. In Navigation, choose Maneuver and fly beyond the system boundary into hyperspace. Follow your chart toward the marked star, then enter its system. Watch your fuel."},
 {id:'story-approach',title:'Approach Planet One',target:'Navigation focus',text:"You have reached the signal's system. Select Planet One in Navigation focus. Maneuver toward its bearing until Orbit planet names that world. A Veloxi drone guards the approach. Use communications for clearance. Firing on it prevents a peaceful clearance."},
 {id:'story-drone',title:'Request Veloxi orbit clearance',target:'Comms',text:"Open Comms and Hail the drone, or Respond to its transmission. Read the calibration examples before choosing Begin test. Classify six numbers with Yes or No. Each number has fifteen seconds. Keep the link open. The test decides whether orbit is granted."},
 {id:'story-denied',title:'Clearance was denied',target:"SHIP'S LOG",text:"The drone denied orbit clearance. Read its debrief. The guide cannot grant access or undo the encounter. Preserve your current mission before choosing recovery. An earlier exported backup can restore your previous state. Do not fire merely to retry the test."},
 {id:'story-scan',title:'Scan the signal world',target:'Scan planet',text:"You are in orbit around the correct planet. Open Science and scan it. Wait for the reading before analyzing. The case file describes an installation signal. A mineral contact is a mining site, not the transmitter."},
 {id:'story-analyze',title:'Interpret the installation signal',target:'Analyze reading',text:"The scan is ready. Choose Analyze reading. Review the conditions and the survey contacts. Look for a ruin or installation. Uncertain readings are not proof that a site is absent. The case file also gives a search area."},
 {id:'story-land',title:'Choose the transmitter search site',target:'Landing map',text:"Select a surveyed ruin and Set landing site if one is recorded. Otherwise, use the Landing map near twenty-seven degrees north, five degrees east, as the case file suggests. Confirm a safe descent. This is a search area. Use the rover to locate the transmitter precisely."},
 {id:'story-rover',title:'Search from the rover',target:'Disembark Rover',text:"Touchdown on the signal world. Disembark the rover. Keep space in its hold for a recovered object and watch the return distance. Choose Look to obtain a bearing and range to nearby structures. Follow that evidence, rather than mining a nearby ore signal."},
 {id:'story-search',title:'Follow the structure bearing',target:'Rover Look',text:"Choose Look and read the structure's bearing and distance in the Look readout. Drive toward it with the movement controls. Repeat Look as you approach. At close range, open Cargo and choose Pick up to examine the site. Keep enough rover fuel to return."},
 {id:'story-pickup',title:'Examine the cache',target:'Rover Cargo',text:"The cache is within reach. Open the rover's Cargo menu and choose Pick up. Read the recovered message. If the hold is full, the relic remains at the site. Free space safely and examine the cache again. A survey alone does not put the object aboard."},
 {id:'story-return',title:'Bring the recovered object aboard',target:'Board Ship',text:"The recovered object is in the rover hold. Close the survey window and choose Return to ship. At boarding range, Board Ship transfers it aboard. Keep the object. Do not drop or arm it here. Its purpose belongs to the investigation that follows."},
 {id:'story-ascent',title:'Leave the signal world',target:'Launch to Orbit',text:"The recovered object is aboard the starship. Launch to Orbit when ready. Open the Ship's Log to review the updated Operations case file. Save and export a backup before following the new lead."},
 {id:'story-handoff',title:'Your first story lead is secured',target:"SHIP'S LOG",text:"The opening lead is secured. Open the Ship's Log and expand the Black Egg case file for the next investigation. Your mission records the discovery. Save and export a backup, then check it when you reopen. These guided steps end here. The case file will continue to update as you investigate."},
] as const;
export type StoryLessonId=typeof STORY_LESSONS[number]['id'];
export function storyLesson(c:{location:string;scanStage?:string}&Partial<Pick<TutorialContext,'crewCount'|'staffedPosts'|'named'|'roverCargo'|'shipFreeCargo'>>,s:StoryContext,p:StoryGuide):StoryLessonId|TutorialLessonId {
 // Later case-file milestones end the opening instructions, even when another
 // rover excursion automatically loads the Egg for the next investigation.
 if(s.investigationAdvanced)return 'story-handoff';
 const portLesson=():StoryLessonId|TutorialLessonId=>{
  if(c.crewCount!==undefined&&c.crewCount<6)return 'recruit';
  if(c.staffedPosts!==undefined&&c.staffedPosts<6)return 'assign';
  if(c.named===false)return 'name';
  return 'story-prepare';
 };
 const roverHasCargo=s.eggOnRover||(c.roverCargo??0)>0;
 if(roverHasCargo){
  if(c.location==='On Planet')return 'unload';
  if(c.location==='In Orbit'||c.location==='Landing')return 'land';
  if(c.location==='Starport'||c.location==='Docking Bay')return portLesson();
  if(c.location==='Star System')return s.atSignalSystem?'story-approach':'story-travel';
  if(c.location==='Hyperspace')return 'story-travel';
  if(s.eggOnRover&&c.location==='Terrain Vehicle')return 'story-return';
 }
 if(s.eggAboard&&c.location==='On Planet')return 'story-ascent';
 if(s.leadRecovered||s.eggAboard)return 'story-handoff';
 if(s.drone)return s.droneDenied?'story-denied':'story-drone';
 if(s.atSignalPlanet){
  if(c.location==='Terrain Vehicle')return s.nearCache?'story-pickup':'story-search';
  if(c.location==='On Planet')return 'story-rover';
  if(c.location==='Landing')return 'story-land';
  if(c.location==='In Orbit')return c.scanStage==='analyzed'?'story-land':c.scanStage==='ready'?'story-analyze':'story-scan';
 }
 if(s.atSignalSystem&&c.location==='Star System')return 'story-approach';
 if(!p.briefed)return 'story-brief';
 if(!p.charted)return 'story-chart';
 if(c.location==='Starport'||c.location==='Docking Bay')return portLesson();
 return 'story-travel';
}
export const STORY_TARGETS:Record<StoryLessonId,string[]>={
 'story-brief':['1. OPERATIONS',"SHIP'S LOG",'Opening story case'],
 'story-chart':['Show on starmap','Opening story case',"SHIP'S LOG"],
 'story-prepare':['7. DOCKING','Launch to Space','Clear Gantry','Concourse ↩'],
 'story-travel':['Leave Orbit','Launch to Orbit','Board Ship','Return to ship','Maneuver','Navigation'],
 'story-approach':['Navigation focus','Orbit planet','Maneuver','Navigation'],
 'story-drone':['Begin test','Hail','Respond','Comms'],
 'story-denied':["SHIP'S LOG"],
 'story-scan':['Scan planet','Rescan planet','Science'],
 'story-analyze':['Analyze reading','Science'],
 'story-land':['Set landing site','Landing map','LAND / DESCEND'],
 'story-rover':['Disembark Rover'],
 'story-search':['Rover Look'],
 'story-pickup':['Pick up','Rover Cargo'],
 'story-return':['Board Ship','Return to ship','CONTINUE SURVEY'],
 'story-ascent':['Launch to Orbit'],
 'story-handoff':["SHIP'S LOG",'Opening story case'],
};
