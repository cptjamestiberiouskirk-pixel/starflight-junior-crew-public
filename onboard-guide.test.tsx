import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {initialTutorialProgress,observeTutorial,readTutorialProgress,tutorialLesson,tutorialWarning,TUTORIAL_LESSONS,TUTORIAL_TARGETS,type TutorialContext} from './utils/onboard-tutorial';
import {shipInstrumentState} from './utils/ship-instruments';
import ShipStatusPanel from './components/ShipStatusPanel';
import {tutorialSave,freshTutorialSave,validTutorialSave,recoverTutorialSave} from './utils/tutorial-save';
import {initialStoryGuide,observeStoryGuide,readStoryGuide,storyLesson,STORY_LESSONS,type StoryContext} from './utils/story-tutorial';
import {fitCargo} from './utils/gameplay-rules';
export function runOnboardGuideTests(){
 let passed=0;const check=(v:unknown,m:string)=>{assert(v,m);passed++;};
 const storyBase:StoryContext={atSignalSystem:false,atSignalPlanet:false,chartTargetVisible:false,eggOnRover:false,eggAboard:false,leadRecovered:false,nearCache:false,cacheLeftBehind:false,drone:false,droneDenied:false,droneBusy:false};
 const guide={active:true,briefed:true,charted:true};
 const lesson=(location:string,s:Partial<StoryContext>={},scanStage?:string)=>storyLesson({location,scanStage},{...storyBase,...s},guide);
 check(storyLesson({location:'Starport'},storyBase,initialStoryGuide())==='story-brief','Story begins with the existing case file');
 check(storyLesson({location:'Starport'},storyBase,{...guide,charted:false})==='story-chart','Chart comes after reading the case');
 check(lesson('Starport')==='story-prepare','Port preparation precedes travel');
 const setupGuideBefore=JSON.stringify(guide);
 for(const location of ['Starport','Docking Bay']){
  check(storyLesson({location,crewCount:0,staffedPosts:0,named:false},storyBase,guide)==='recruit','Story keeps recruitment visible before departure at '+location);
  check(storyLesson({location,crewCount:6,staffedPosts:0,named:false},storyBase,guide)==='assign','Story distinguishes recruitment from post assignment at '+location);
  check(storyLesson({location,crewCount:6,staffedPosts:6,named:false},storyBase,guide)==='name','Story names the commissioned ship before departure at '+location);
  check(storyLesson({location,crewCount:6,staffedPosts:6,named:true},storyBase,guide)==='story-prepare','Ready story crew returns to border preparation at '+location);
 }
 check(storyLesson({location:'Starport',crewCount:0,staffedPosts:0,named:false},storyBase,{...guide,briefed:false})==='story-brief','Missing crew does not skip the story briefing');
 check(storyLesson({location:'Starport',crewCount:0,staffedPosts:0,named:false},storyBase,{...guide,charted:false})==='story-chart','Missing crew does not skip the story chart acknowledgment');
 check(JSON.stringify(guide)===setupGuideBefore,'Setup lessons never change selected story or its acknowledgments');
 check(lesson('Hyperspace')==='story-travel','Transit directs toward the known signal');
 check(lesson('Star System',{atSignalSystem:true})==='story-approach','Correct system gives the Planet One approach');
 check(lesson('In Orbit',{atSignalSystem:true},'analyzed')==='story-travel','Wrong planet never receives cache landing advice');
 for(const [scanStage,id]of [[undefined,'story-scan'],['scanning','story-scan'],['ready','story-analyze'],['analyzed','story-land']])check(lesson('In Orbit',{atSignalPlanet:true},scanStage)===id,'Signal-world scan transition '+scanStage);
 check(lesson('On Planet',{atSignalPlanet:true})==='story-rover','Touchdown gives rover guidance');
 check(lesson('Terrain Vehicle',{atSignalPlanet:true})==='story-search','Search remains incomplete until nearby evidence');
 check(lesson('Terrain Vehicle',{atSignalPlanet:true,nearCache:true})==='story-pickup','Close cache gives pickup instructions');
 check(lesson('Terrain Vehicle',{atSignalPlanet:true,nearCache:true,cacheLeftBehind:true})==='story-pickup','A nearby cache can be retried after a full-hold visit');
 check(lesson('Terrain Vehicle',{atSignalPlanet:true,nearCache:false,cacheLeftBehind:true})==='story-search','A previous full-hold visit does not make the distant cache reachable');
 check(lesson('Terrain Vehicle',{eggOnRover:true,leadRecovered:true})==='story-return','Object still on rover must be brought aboard');
 check(storyLesson({location:'On Planet',roverCargo:5,shipFreeCargo:0},{...storyBase,atSignalPlanet:true,eggOnRover:true,leadRecovered:true},guide)==='unload','Retained Egg in a full ship receives unloading guidance after boarding');
 check(storyLesson({location:'On Planet',roverCargo:5,shipFreeCargo:5},{...storyBase,atSignalPlanet:true,eggOnRover:true,leadRecovered:true},guide)==='unload','Freeing room still requires an explicit rover transfer');
 check(lesson('In Orbit',{eggOnRover:true,leadRecovered:true})==='land','An Egg retained after ascent requires landing for the transfer control');
 for(const location of ['In Orbit','Landing']){
  check(storyLesson({location,roverCargo:10},{...storyBase,eggAboard:true,leadRecovered:true},guide)==='land','Retained ordinary cargo routes back to a landed transfer at '+location);
 }
 const partialStoryTransfer=fitCargo([{id:'black-egg',type:'artifact',volume:5},{id:'mined-copper',type:'mineral',volume:10}],5);
 check(partialStoryTransfer.accepted.some(item=>item.id==='black-egg')&&partialStoryTransfer.remaining.length===1&&partialStoryTransfer.remaining[0].volume===10,'Capacity-limited boarding transfers the Egg but retains the mineral lot');
 for(const shipFreeCargo of [0,5,10]){
  check(storyLesson({location:'On Planet',roverCargo:partialStoryTransfer.remaining.reduce((sum,item)=>sum+item.volume,0),shipFreeCargo},{...storyBase,eggAboard:true,leadRecovered:true},guide)==='unload','Minerals retained after the Egg transfer must be unloaded before ascent; free space '+shipFreeCargo);
 }
 check(storyLesson({location:'On Planet',roverCargo:5},{...storyBase,atSignalPlanet:true},guide)==='unload','Landed ordinary cargo recovery does not depend on finding the Egg');
 for(const eggOnRover of [false,true]){
  const retainedStory={...storyBase,eggOnRover,eggAboard:!eggOnRover,leadRecovered:true};
  for(const location of ['Star System','Hyperspace']){
   check(storyLesson({location,roverCargo:5},retainedStory,guide)==='story-travel','Airborne retained cargo follows the known signal-world route instead of unavailable rover controls at '+location+'; Egg on rover '+eggOnRover);
  }
  check(storyLesson({location:'Star System',roverCargo:5},{...retainedStory,atSignalSystem:true},guide)==='story-approach','Retained cargo approaches a real landing destination in the signal system; Egg on rover '+eggOnRover);
  for(const location of ['Starport','Docking Bay']){
   check(storyLesson({location,roverCargo:5,crewCount:0,staffedPosts:0,named:false},retainedStory,initialStoryGuide())==='recruit','Retained cargo return route still requires living crew at '+location);
   check(storyLesson({location,roverCargo:5,crewCount:6,staffedPosts:0,named:false},retainedStory,guide)==='assign','Retained cargo return route still requires assigned posts at '+location);
   check(storyLesson({location,roverCargo:5,crewCount:6,staffedPosts:6,named:false},retainedStory,guide)==='name','Retained cargo return route still requires naming at '+location);
   check(storyLesson({location,roverCargo:5,crewCount:6,staffedPosts:6,named:true},retainedStory,initialStoryGuide())==='story-prepare','Prepared retained-cargo crew receives departure controls at '+location+' instead of repeating the recovered case');
  }
 }
 check(storyLesson({location:'Terrain Vehicle',roverCargo:10},{...storyBase,atSignalPlanet:true,nearCache:false},guide)==='story-search','Ordinary cargo collected during the search does not prematurely end the rover search');
 check(lesson('On Planet',{eggAboard:true,leadRecovered:true})==='story-ascent','Boarded object advances to ascent');
 check(lesson('In Orbit',{eggAboard:true})==='story-handoff','Actual cargo unlocks the next case file');
 for(const location of ['Terrain Vehicle','On Planet','In Orbit','Star System','Hyperspace','Starport']){
  check(storyLesson({location,roverCargo:15},{...storyBase,eggOnRover:true,leadRecovered:true,investigationAdvanced:true},guide)==='story-handoff','Later investigation does not repeat initial Egg return or arming advice at '+location);
 }
 check(lesson('Terrain Vehicle',{atSignalPlanet:true,eggOnRover:true,leadRecovered:true,investigationAdvanced:false})==='story-return','Initial pickup evidence alone still requires bringing the Egg aboard');
 check(lesson('Terrain Vehicle',{atSignalPlanet:true,nearCache:true,investigationAdvanced:true})==='story-handoff','A completed later investigation does not restart the opening cache lesson');
 check(lesson('Encounter',{drone:true})==='story-drone','Drone gets the clearance explanation');
 check(lesson('Encounter',{drone:true,droneDenied:true})==='story-denied','Denied clearance is not counted as success');
 check(!observeStoryGuide(initialStoryGuide(),{...storyBase,chartTargetVisible:true}).charted,'Unselected track does not silently earn chart acknowledgment');
 check(observeStoryGuide({...guide,charted:false},{...storyBase,chartTargetVisible:true}).charted,'Actual selected chart target is observed');
 check(!readStoryGuide({active:true,briefed:'yes',charted:true}).active,'Malformed local story flags reset safely');
 const storySave=tutorialSave(initialTutorialProgress(),true,guide);
 check(validTutorialSave(storySave)&&JSON.stringify(recoverTutorialSave({location:'Starport',miraGuide:storySave}).story)===JSON.stringify(guide),'Story selection and acknowledgments survive backup recovery');
 check(!validTutorialSave({...storySave,story:{...guide,charted:1}}),'Imported story flags require booleans');
 check(validTutorialSave(tutorialSave(initialTutorialProgress(),true)),'Earlier MIRA saves need no story field');
 check(STORY_LESSONS.length===new Set(STORY_LESSONS.map(l=>l.id)).size,'Every recording has a unique story lesson id');
 let c:TutorialContext={location:'Starport',crewCount:0,staffedPosts:0,named:false,engines:1,fuel:20,hull:250,roverCargo:0,shipCargo:0,credits:12000};
 const artifactOnly=observeTutorial(initialTutorialProgress(),{...c,location:'Terrain Vehicle',roverCargo:5,roverMineralCargo:0});
 check(artifactOnly.landed&&artifactOnly.departed&&!artifactOnly.mined,'Artifact recovery observes travel without fabricating mineral collection');
 const unknownCargo=observeTutorial(initialTutorialProgress(),{...c,location:'Terrain Vehicle',roverCargo:5});
 check(!unknownCargo.mined,'Legacy context without mineral quantity cannot turn generic cargo into mining evidence');
 const mixedCargo=observeTutorial(initialTutorialProgress(),{...c,location:'Terrain Vehicle',roverCargo:7.1,roverMineralCargo:2.1});
 check(mixedCargo.mined,'Mixed artifact and mineral cargo records actual mineral collection');
 const mineralOnly=observeTutorial(initialTutorialProgress(),{...c,location:'Terrain Vehicle',roverCargo:2.1,roverMineralCargo:2.1});
 check(mineralOnly.mined,'Mineral-only rover cargo still records the mining milestone');
 check(!observeTutorial(initialTutorialProgress(),{...c,location:'On Planet',roverCargo:2.1,roverMineralCargo:2.1}).mined,'Mineral quantity outside an observed rover excursion does not invent a mining event');
 const artifactReturned=observeTutorial(artifactOnly,{...c,location:'Starport',roverCargo:0,roverMineralCargo:0});
 check(!artifactReturned.mined&&!artifactReturned.returned&&!artifactReturned.sold,'Returning a story object cannot complete the expedition mining and sale milestones');
 const artifactBackup=tutorialSave(artifactReturned,true,guide);
 const artifactRecoveredGuide=recoverTutorialSave({location:'Starport',miraGuide:JSON.parse(JSON.stringify(artifactBackup))});
 check(validTutorialSave(artifactRecoveredGuide)&&!artifactRecoveredGuide.progress.mined&&!artifactRecoveredGuide.progress.returned&&!artifactRecoveredGuide.progress.sold,'Artifact-only expedition milestones survive save and recovery without a false completion');
 check(JSON.stringify(artifactRecoveredGuide.story)===JSON.stringify(guide)&&artifactRecoveredGuide.started,'Save recovery preserves selected story and briefing/chart acknowledgments');
 const mixedBackup=tutorialSave(mixedCargo,true,guide);
 check(recoverTutorialSave({location:'On Planet',miraGuide:mixedBackup}).progress.mined,'Real mixed-cargo mining progress survives mission recovery');
 for(const shipFreeCargo of [0,5,50])check(tutorialLesson({...c,location:'On Planet',roverCargo:5,shipFreeCargo},{...initialTutorialProgress(),reopenConfirmed:true})==='unload','Retained landed rover cargo overrides completion until transferred; free space '+shipFreeCargo);
 check(tutorialLesson({...c,location:'On Planet',roverCargo:0,shipFreeCargo:50},{...initialTutorialProgress(),reopenConfirmed:true})==='complete','Empty rover preserves confirmed expedition completion');
 let p=initialTutorialProgress();const step=(patch:Partial<TutorialContext>)=>{c={...c,...patch};p=observeTutorial(p,c);return tutorialLesson(c,p);};
 check(step({})==='recruit','Empty crew starts with recruitment');check(step({crewCount:6})==='assign','Recruitment does not assign duties');
 check(step({staffedPosts:6})==='name','Naming follows staffed posts');check(step({named:true})==='launch','Starter engine is sufficient');
 check(step({location:'Star System'})==='approach','Departure updates from observed location');
 check(step({location:'In Orbit'})==='scan','Unscanned orbit cannot skip reading');check(step({scanStage:'ready'})==='analyze','Reading requires separate analysis');check(step({scanStage:'analyzed'})==='land','Analyzed reading permits landing guidance');
 check(step({location:'Landing'})==='land','Landing map remains the landing lesson');check(step({location:'On Planet'})==='rover','Touchdown deploys rover');check(step({location:'Terrain Vehicle'})==='mine','Empty rover receives mining lesson');
 check(step({roverCargo:5,roverMineralCargo:5})==='return','Mined cargo triggers return');check(step({location:'On Planet',roverCargo:0,roverMineralCargo:0,shipCargo:5})==='ascent','Unloaded rover triggers ascent');
 check(step({location:'In Orbit'})==='home','Cargo voyage returns to Arth');check(step({location:'Starport'})==='sell','Return with minerals triggers trade');
 step({credits:13000});check(!p.sold,'Bank credit alone is not a cargo sale');step({credits:13100,shipCargo:1.5});check(p.sold,'A partial mineral sale counts without discarding fractional cargo');check(tutorialLesson(c,p)==='save','Save remains explicit');
 const reopened=readTutorialProgress(JSON.stringify(p));check(reopened.sold&&!reopened.reopenConfirmed,'Reload restores guide milestones, never invents a verified reopen');check(reopened.lastCredits===null&&reopened.lastCargo===null,'Reload cannot infer a sale from stale sample values');
 check(tutorialLesson(c,{...reopened,reopenConfirmed:true})==='complete','User confirms cold reopen');check(!readTutorialProgress('{broken').sold,'Corrupt optional guide data cannot block mission');
 const portable=tutorialSave({...p,reopenConfirmed:true},true);
 for(const optedIn of [false,true]){
  const fresh=freshTutorialSave(optedIn);
  check(validTutorialSave(fresh)&&fresh.started===optedIn,'New mission preserves only the guide opt-in: '+optedIn);
  check(Object.values(fresh.progress).every(value=>value===false),'New mission clears every expedition milestone: '+optedIn);
  check(JSON.stringify(fresh.story)===JSON.stringify(initialStoryGuide()),'New mission has no previous story acknowledgments: '+optedIn);
 }
 check(validTutorialSave(portable),'Portable guide metadata validates');
 check(!('lastCredits' in portable.progress)&&!('lastCargo' in portable.progress),'Backup excludes transient sale samples');
 check(recoverTutorialSave({location:'Starport',miraGuide:portable}).progress.reopenConfirmed,'Portable guide preserves explicit completion');
 check(recoverTutorialSave({location:'Starport',miraGuide:tutorialSave(initialTutorialProgress(),false)}).progress.sold===false,'Earlier checkpoint metadata takes precedence over later local history');
 check(!validTutorialSave({...portable,version:2}),'Unsupported guide metadata is rejected');
 check(!validTutorialSave({...portable,progress:{...portable.progress,sold:'true'}}),'Nonboolean milestones are rejected');
 check(!validTutorialSave({...portable,progress:[]}), 'Array metadata is rejected');
 const minedLog={type:'info',text:'Deposit depleted. Extracted 2.1 m³.'};
 const legacy=recoverTutorialSave({location:'Star System',bridgeLog:[minedLog]});
 check(recoverTutorialSave({location:'Star System',systemMessages:[{type:'info',text:'Mining stopped. Extracted 1.2 m³.'}]}).progress.mined,'Legacy partial mining recovers progress from the actual stop message');
 for(const line of [{type:'info',text:'Mining stopped. Extracted 0 m³.'},{type:'banter',text:'Mining stopped. Extracted 1.2 m³.'},{type:'info',text:'Maybe Mining stopped. Extracted 1.2 m³.'}])check(!recoverTutorialSave({location:'Star System',bridgeLog:[line]}).progress.mined,'Unproven partial mining cannot complete a lesson: '+line.type+' '+line.text);
 check(legacy.progress.mined&&legacy.progress.landed&&legacy.progress.departed&&!legacy.progress.returned,'Legacy mining evidence recovers the return-home lesson');
 check(tutorialLesson({...c,location:'Star System'},readTutorialProgress(JSON.stringify(legacy.progress)))==='home','Legacy return checkpoint receives homeward guidance');
 const legacySold=recoverTutorialSave({location:'Starport',bridgeLog:[minedLog],bankLedger:[{desc:'Sold 2.1 m³ Zinc',amount:294}]});
 check(legacySold.progress.sold&&legacySold.progress.returned&&!legacySold.progress.reopenConfirmed,'Legacy ledger restores sale but never invents a verified reopen');
 check(tutorialLesson({...c,location:'Starport'},readTutorialProgress(JSON.stringify(legacySold.progress)))==='save','Legacy sold checkpoint receives save guidance');
 check(!recoverTutorialSave({location:'Starport',bankLedger:[{desc:'Sold 2.1 m³ Zinc',amount:294}]}).progress.mined,'A trade without mining evidence does not invent a mining voyage');
 check(!recoverTutorialSave({location:'Starport',bridgeLog:[{type:'banter',text:minedLog.text}]}).progress.mined,'Crew banter is not authoritative mining evidence');
 check(!recoverTutorialSave({location:'Starport',bridgeLog:[{type:'info',text:'Deposit depleted. Extracted 0 m³.'}]}).progress.mined,'Zero extraction does not complete mining');
 check(recoverTutorialSave({location:'Terrain Vehicle',vehicleHold:[{type:'mineral',volume:2.1}]}).progress.mined,'Loaded rover mineral cargo restores the return step');
 check(!recoverTutorialSave({location:'Terrain Vehicle',vehicleHold:[{type:'artifact',volume:5}]}).progress.mined,'Legacy artifact-only rover cargo does not become recovered mining evidence');
 check(tutorialWarning({...c,location:'Encounter'})?.includes('interrupted'),'Encounter suspends onboarding');check(tutorialWarning({...c,fuel:0})?.includes('depleted'),'Fuel depletion has explicit guidance');
 const tutorialIds=new Set<string>(TUTORIAL_LESSONS.map(l=>l.id));
 check(tutorialIds.size===TUTORIAL_LESSONS.length,'Expedition lesson identifiers remain unique');
 for(const id of ['welcome','recruit','assign','name','launch','approach','scan','analyze','land','rover','mine','return','ascent','home','sell','save','complete','unload'])check(tutorialIds.has(id),'Preserved or added expedition lesson '+id);
 check(TUTORIAL_TARGETS.unload.includes('Cargo Hold')&&TUTORIAL_TARGETS.unload.includes('Transfer Rover Cargo'),'Unloading guide addresses the actual cargo and transfer controls');
 const input={hull:250,armor:250,armorClass:0,shields:0,shieldClass:0,raised:false,sensors:100,fuel:20};
 let s=shipInstrumentState(input);check(s.armor===1&&s.shieldState==='not-installed','Base armor is full; absent shield never energized');
 s=shipInstrumentState({...input,armorClass:5,armor:750,shieldClass:2,shields:500,raised:true,sensors:37});check(s.armor===.5&&s.shieldCharge===.5&&s.sensors===.37,'Equipment capacities match real game rules');
 check(shipInstrumentState({...input,fuel:0,sensors:0}).fuelState==='empty','Empty fuel distinct from reserve');check(shipInstrumentState({...input,fuel:4}).fuelState==='low','Low fuel is qualitative, not an invented tank percentage');
 check(shipInstrumentState({...input,hull:NaN,armor:-1,sensors:Infinity}).hull===0,'Nonfinite values stay bounded');
 const html=renderToStaticMarkup(<ShipStatusPanel status={input} sensorHealth={100}/>);
 check(html.includes('250 / 250')&&html.includes('No additional armor plating'),'Class zero displays structural protection honestly');check(!html.includes('25 m³')&&!html.includes('Accuracy'),'No invented capacity or sensor accuracy');
 return {passed,failed:0,results:[]};
}
