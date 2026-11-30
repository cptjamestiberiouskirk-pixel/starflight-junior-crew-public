/** Read-only tutorial observations. Never grants equipment, money or mission progress. */
export interface TutorialContext {
  location:string; crewCount:number; staffedPosts:number; named:boolean;
  engines:number; fuel:number; hull:number; scanStage?:'scanning'|'ready'|'analyzed';
  roverCargo:number; roverMineralCargo?:number; shipFreeCargo?:number; shipCargo:number; credits:number;
}
export const TUTORIAL_LESSONS = [
  {id:'welcome',title:'Your first expedition',target:'START NEW MISSION',text:"Welcome aboard. I am Mira, your mission guide. We will prepare a crew, explore a nearby world, bring something home, and protect your progress. You remain in command. You can hide me or replay a lesson at any time."},
  {id:'recruit',title:'Build your crew',target:'2. PERSONNEL',text:"Open Personnel and choose Create to enlist an officer. Recruit six living officers. Different species have different strengths. Keep enough money for fuel and repairs; you do not need to spend the whole grant on training."},
  {id:'assign',title:'Give everyone a post',target:'3. CREW',text:"Open Crew Assignment. Give each of the six bridge posts a different living officer. Recruitment alone does not assign a duty. The skill values and recommended labels will help you choose."},
  {id:'name',title:'Make the ship yours',target:'5. SHIP',text:"Open Ship Configuration and choose Name. Give your ship a name, then save it. Inspect the fitted equipment. Your starter Class One engine is enough for the first departure; upgrades can wait."},
  {id:'launch',title:'Leave the berth',target:'7. DOCKING',text:"Read any pending Operations notice, check your fuel, then open Docking Bay. Choose Clear Gantry and Launch to Space. If clearance is blocked, read the explanation and correct the missing requirement."},
  {id:'approach',title:'Approach a nearby world',target:'Navigation',text:"Open Navigation, then Maneuver. Use the arrows or W A S D to approach a planet. Navigation focus marks your destination; it does not steer for you. Orbit planet becomes available when you are close enough. Stay in the home system for this first trip."},
  {id:'scan',title:'Read before you land',target:'Scan planet',text:"In orbit, open Science and choose Scan planet. Wait for the reading, then choose Analyze reading. Your science officer may leave some details uncertain. Read the conditions before deciding whether to land."},
  {id:'analyze',title:'Interpret the reading',target:'Analyze reading',text:"The reading is ready. Choose Analyze reading. Uncertain results are not confirmed facts. Look at gravity, temperature and weather, and choose a destination your crew can handle."},
  {id:'land',title:'Choose a landing site',target:'Landing map',text:"Open the Landing map, select a site, and confirm the descent burn. A surveyed mineral contact can provide a useful destination. Keep enough Endurium for ascent and the journey home."},
  {id:'rover',title:'Deploy the rover',target:'Disembark Rover',text:"Touchdown. Choose Disembark Rover. The ship remains your way home. Watch the rover fuel and distance to the ship while exploring."},
  {id:'mine',title:'Collect your first cargo',target:'Mine [G]',text:"Open Mine, select a deposit, and use Approach deposit if it is out of range. Start mining when the control is available. Watch your hold and fuel. A small load is enough for this first expedition."},
  {id:'return',title:'Bring the rover home',target:'Return to ship',text:"You have cargo aboard the rover. Close the mining console and choose Return to ship. Once within boarding range, choose Board Ship to transfer the cargo. Mined Endurium becomes ship fuel."},
  {id:'unload',title:'Make room for the rover cargo',target:'Cargo Hold',text:"Some cargo is still secured in the rover. While landed, open Cargo Hold and compare free space with the retained load. If necessary, jettison only ordinary minerals you can spare. Jettisoned cargo is lost. Keep your fuel reserve and the recovered object. Close Cargo Hold. When there is enough room, choose Transfer Rover Cargo. Check that the transfer completes before departure."},
  {id:'ascent',title:'Lift off',target:'Launch to Orbit',text:"Your rover is back aboard. Choose Launch to Orbit, then Leave Orbit. Navigate toward Arth. Dock becomes available when you approach the homeworld."},
  {id:'home',title:'Return to Arth',target:'Leave Orbit',text:"Head back to Arth with your cargo. Leave Orbit if necessary, then use Navigation and Maneuver. Watch your fuel. Dock when the homeworld is within range."},
  {id:'sell',title:'Turn cargo into funds',target:'6. TRADE',text:"Welcome home. Open the Trade Depot and sell the minerals you brought back. Keep your Endurium reserve. Your proceeds can fund refueling, repairs and crew training."},
  {id:'save',title:'Protect your expedition',target:'PAUSE',text:"Open Pause, then Mission, and save. In Save Slots, export a backup. After you close and reopen the tester, use the same browser profile and Continue Mission. Check your credits, crew and cargo. A session-only warning means you must export before closing."},
  {id:'complete',title:'Ready for your next expedition',target:"SHIP'S LOG",text:"Your first expedition is complete. Read Operations and the Ship's Log for your next lead. I can still explain controls and remind you of the next step. Save regularly, and keep an exported backup."},
] as const;
export type TutorialLessonId=typeof TUTORIAL_LESSONS[number]['id'];
export interface TutorialProgress {departed:boolean;landed:boolean;mined:boolean;returned:boolean;sold:boolean;lastCredits:number|null;lastCargo:number|null;reopenConfirmed:boolean;}
export const initialTutorialProgress=():TutorialProgress=>({departed:false,landed:false,mined:false,returned:false,sold:false,lastCredits:null,lastCargo:null,reopenConfirmed:false});
export function readTutorialProgress(raw:string|null):TutorialProgress {
  const p=initialTutorialProgress();
  try {const v=JSON.parse(raw??'null');if(!v||typeof v!=='object')return p;
    for(const k of ['departed','landed','mined','returned','sold','reopenConfirmed'] as const)p[k]=v[k]===true;
    // Previous-observation samples are intentionally reset across reopen/import.
  } catch { /* Optional guide data must never block loading a mission. */ }
  return p;
}
export function observeTutorial(p:TutorialProgress,c:TutorialContext):TutorialProgress {
  const departed=p.departed||['Star System','In Orbit','On Planet','Terrain Vehicle','Hyperspace'].includes(c.location);
  const landed=p.landed||c.location==='On Planet'||c.location==='Terrain Vehicle';
  const mined=p.mined||(c.location==='Terrain Vehicle'&&(c.roverMineralCargo??0)>0);
  const returned=p.returned||(mined&&c.location==='Starport');
  const sold=p.sold||(p.returned&&c.location==='Starport'&&p.lastCredits!==null&&p.lastCargo!==null&&c.credits>p.lastCredits&&c.shipCargo<p.lastCargo);
  return {...p,departed,landed,mined,returned,sold,lastCredits:Number.isFinite(c.credits)?c.credits:p.lastCredits,lastCargo:Number.isFinite(c.shipCargo)?c.shipCargo:p.lastCargo};
}
export function tutorialLesson(c:TutorialContext,p:TutorialProgress):TutorialLessonId {
  if(c.location==='On Planet'&&c.roverCargo>0)return 'unload';
  if(p.reopenConfirmed)return 'complete';
  if(c.location==='Terrain Vehicle')return c.roverCargo>0?'return':'mine';
  if(c.location==='On Planet')return p.mined?'ascent':'rover';
  if(c.location==='Landing')return 'land';
  if(c.location==='In Orbit')return p.mined?'home':c.scanStage==='analyzed'?'land':c.scanStage==='ready'?'analyze':'scan';
  if(c.location==='Star System'||c.location==='Hyperspace')return p.mined?'home':'approach';
  if(c.location==='Starport'||c.location==='Docking Bay'){
    if(p.sold)return 'save';
    if(p.returned&&c.shipCargo>0)return 'sell';
    if(p.returned)return 'save';
    if(c.crewCount<6)return 'recruit';
    if(c.staffedPosts<6)return 'assign';
    if(!c.named)return 'name';
    return 'launch';
  }
  return 'welcome';
}

/** Ordered, real control names. Highlighting never activates a control. */
export const TUTORIAL_TARGETS:Record<TutorialLessonId,string[]>={
 welcome:['START NEW MISSION'],recruit:['Create','2. PERSONNEL','Concourse ↩'],assign:['3. CREW','Concourse ↩'],
 name:['Name','5. SHIP','Concourse ↩'],launch:['Launch to Space','Clear Gantry','7. DOCKING','ENTER'],
 approach:['Orbit planet','Maneuver','Navigation'],scan:['Scan planet','Rescan planet','Science'],analyze:['Analyze reading','Science'],
 land:['Landing map','LAND / DESCEND','Science'],rover:['Disembark Rover'],mine:['Start mining','Approach deposit','Mine [G]'],
 return:['Board Ship','Return to ship','Close'],unload:['Cargo Hold','Close Cargo Hold','Transfer Rover Cargo'],ascent:['Launch to Orbit'],home:['Dock','Leave Orbit','Maneuver','Navigation'],
 sell:['Sell','6. TRADE','ENTER'],save:['Save mission','Save Slots','Mission','PAUSE'],complete:["SHIP'S LOG"]
};
export function tutorialWarning(c:TutorialContext):string|null {
  if(c.hull<=0)return 'The ship is disabled. Use the displayed recovery options; the tutorial will wait.';
  if(c.location==='Encounter')return 'An encounter has interrupted the lesson. Pause and read the bridge controls. The tutorial will wait; it cannot guarantee a safe outcome.';
  if(c.fuel<=0)return 'Endurium is depleted. At Starport, visit the Trade Depot. Elsewhere, review the available recovery controls.';
  if(c.engines<1)return 'No engine is installed. At Starport, visit Ship Configuration before departure.';
  return null;
}
