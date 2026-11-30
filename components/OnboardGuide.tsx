import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ChevronDown,ChevronRight,X} from 'lucide-react';
import {TUTORIAL_LESSONS,TUTORIAL_TARGETS,observeTutorial,readTutorialProgress,tutorialLesson,tutorialWarning,type TutorialContext,type TutorialLessonId} from '../utils/onboard-tutorial';
import {nextActionHint,type HintContext} from '../utils/presentation-polish';
import {voiceEngine} from '../voice';
import {tutorialSave,type TutorialSave} from '../utils/tutorial-save';
import {STORY_LESSONS,STORY_TARGETS,readStoryGuide,observeStoryGuide,storyLesson,type StoryContext,type StoryLessonId} from '../utils/story-tutorial';

const recordings=import.meta.glob('../assets/audio/mira-designed/*.wav',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const storyRecordings=import.meta.glob('../assets/audio/mira-story/*.wav',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const lessons=[...TUTORIAL_LESSONS,...STORY_LESSONS];
type LessonId=TutorialLessonId|StoryLessonId;
// Original 12UI candidate B artwork; prior portrait remains preserved in assets.
const art={
 core:new URL('../assets/ui/mira/panel-12ui/cutout-4-20d610e68945.png',import.meta.url).href,
 launcher:new URL('../assets/ui/mira/panel-12ui/cutout-37-28586610ef3b.png',import.meta.url).href,
 expedition:new URL('../assets/ui/mira/panel-12ui/cutout-8-7fb4c77c9272.png',import.meta.url).href,
 lesson:new URL('../assets/ui/mira/panel-12ui/cutout-12-daef22bc876c.png',import.meta.url).href,
 objective:new URL('../assets/ui/mira/panel-12ui/cutout-15-df425ba60d18.png',import.meta.url).href,
 target:new URL('../assets/ui/mira/panel-12ui/cutout-20-be22914d61a7.png',import.meta.url).href,
 replay:new URL('../assets/ui/mira/panel-12ui/cutout-24-6920f7a24596.png',import.meta.url).href,
 voice:new URL('../assets/ui/mira/panel-12ui/cutout-25-29b0e8ed1f5e.png',import.meta.url).href,
 help:new URL('../assets/ui/mira/panel-12ui/cutout-27-e13bd35851f2.png',import.meta.url).href,
 story:new URL('../assets/ui/mira/panel-12ui/cutout-30-dc986c94d89a.png',import.meta.url).href,
};
const read=(key:string)=>{try{return localStorage.getItem(key);}catch{return null;}};
const write=(key:string,value:string)=>{try{localStorage.setItem(key,value);return localStorage.getItem(key)===value;}catch{return false;}};
type Props={context:TutorialContext;storyContext?:StoryContext;hint:HintContext;missionKey:string;volume:number;paused:boolean;initialGuide?:TutorialSave;onGuideChange?:(guide:TutorialSave)=>void};

/** Optional, local guidance. Reads game state; has no mutation callbacks. */
export default function OnboardGuide({context,storyContext,hint,missionKey,volume,paused,initialGuide,onGuideChange}:Props){
 const storageKey='junior-mira-v1:'+missionKey;
 const [progress,setProgress]=useState(()=>readTutorialProgress(initialGuide?JSON.stringify(initialGuide.progress):read(storageKey)));
 const [loadedKey,setLoadedKey]=useState(storageKey);
 const [story,setStory]=useState(()=>{if(initialGuide)return readStoryGuide(initialGuide.story);try{return readStoryGuide(JSON.parse(read(storageKey)??'{}').story);}catch{return readStoryGuide(null);}});
 const [open,setOpen]=useState(false),[started,setStarted]=useState(()=>initialGuide?.started===true||read('junior-mira-started')==='true');
 const [voice,setVoice]=useState(false),[notice,setNotice]=useState(''),[sessionOnly,setSessionOnly]=useState(false);
 const [preview,setPreview]=useState<LessonId|null>(null),[help,setHelp]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null),highlight=useRef<HTMLElement|null>(null),timer=useRef<number|undefined>(undefined);
 const narration=useRef<{lesson:LessonId;clip:string;waiting:boolean}|null>(null),playing=useRef(false),playbackEpoch=useRef(0);
 const focusSuspended=useRef(false),windowFocused=useRef(typeof document!=='undefined'&&document.hasFocus()),platformMuted=useRef(voiceEngine.getMuted());
 const next=observeTutorial(progress,context),nextStory=observeStoryGuide(story,storyContext);
 const cargoRecovery=story.active&&!storyContext?.investigationAdvanced&&context.roverCargo>0;
 const current=story.active&&storyContext?storyLesson(context,storyContext,nextStory):tutorialLesson(context,next);
 const lesson=lessons.find(l=>l.id===(preview??(started?current:'welcome')))!;
 const warning=tutorialWarning(story.active&&storyContext?.drone&&!storyContext.droneDenied?{...context,location:'Drone clearance'}:context);
 const speechPaused=paused||!!(story.active&&storyContext?.droneBusy);
 const clip=recordings[`../assets/audio/mira-designed/${lesson.id}.wav`]??storyRecordings[`../assets/audio/mira-story/${lesson.id}.wav`];
 const stop=()=>{
  narration.current=null;playing.current=false;playbackEpoch.current++;
  const a=audio.current;audio.current=null;
  if(a){a.onended=null;a.onerror=null;a.pause();}
 };
 const clearHighlight=()=>{highlight.current?.removeAttribute('data-mira-target');highlight.current=null;if(timer.current!==undefined)clearTimeout(timer.current);};
 const pageActive=()=>!document.hidden&&windowFocused.current&&document.hasFocus();
 const allowNarration=()=>{windowFocused.current=document.hasFocus();if(pageActive())focusSuspended.current=false;};
 const advanceNarration=()=>{
  const request=narration.current;if(!request)return;
  if(!open||!voice||request.lesson!==lesson.id||volume<=0||platformMuted.current||voiceEngine.getMuted()){stop();return;}
  if(!pageActive()||focusSuspended.current){focusSuspended.current=true;stop();return;}
  if(speechPaused||warning||voiceEngine.isPlaying()){
   if(playing.current){playing.current=false;playbackEpoch.current++;audio.current?.pause();}
   if(!request.waiting){request.waiting=true;setNotice('Narration is waiting while the game is paused, a timed response is due, or another voice is speaking.');}
   return;
  }
  if(playing.current)return;
  request.waiting=false;
  // Keep the same element/time through a temporary crew or pause interruption.
  const a=audio.current??new Audio(request.clip);audio.current=a;a.volume=Math.max(0,Math.min(1,volume));
  a.onended=()=>{if(audio.current===a&&narration.current===request)stop();};
  a.onerror=()=>{if(audio.current===a&&narration.current===request){stop();setNotice('Audio could not load. Follow the caption and replay when ready.');}};
  const epoch=++playbackEpoch.current;playing.current=true;
  void a.play().then(()=>{if(audio.current===a&&playbackEpoch.current===epoch)setNotice('');}).catch(()=>{
   if(audio.current===a&&playbackEpoch.current===epoch){stop();setNotice('Select Replay to hear the lesson. Captions are always available.');}
  });
 };
 const play=(explicit=false)=>{
  stop();
  if(explicit)allowNarration();
  if(volume<=0){setNotice('Voice volume is muted in Settings. Captions remain available.');return;}
  if(platformMuted.current||voiceEngine.getMuted()){setNotice('Audio is muted. Unmute, then select Replay to hear the lesson.');return;}
  if(!pageActive()||focusSuspended.current){focusSuspended.current=true;setNotice('Narration stopped while the page was inactive. Select Replay when ready.');return;}
  if(!clip){setNotice('This recording is unavailable. The full lesson is shown below.');return;}
  narration.current={lesson:lesson.id,clip,waiting:false};advanceNarration();
 };
 const sample=JSON.stringify(context);
 const guideSave=tutorialSave(next,started,nextStory),guideSample=JSON.stringify(guideSave);
 // Publish observed milestones before the parent's deferred checkpoint effect.
 // Samples used to detect a sale stay local and are never restored as evidence.
 useLayoutEffect(()=>{if(loadedKey===storageKey)onGuideChange?.(guideSave);},[guideSample,loadedKey,storageKey,onGuideChange]);
 // Save-as and crew changes rename the cache; they do not begin another mission.
 // Loads and resets remount this guide from the selected mission's initialGuide.
 useEffect(()=>{if(loadedKey!==storageKey){setLoadedKey(storageKey);setPreview(null);clearHighlight();}},[storageKey,loadedKey]);
 useEffect(()=>{setStory(p=>{const n=observeStoryGuide(p,storyContext);return JSON.stringify(p)===JSON.stringify(n)?p:n;});},[JSON.stringify(storyContext)]);
 useEffect(()=>{if(loadedKey===storageKey)setProgress(p=>{const updated=observeTutorial(p,context);return JSON.stringify(updated)===JSON.stringify(p)?p:updated;});},[sample,storageKey,loadedKey]);
 useEffect(()=>{if(loadedKey===storageKey)setSessionOnly(!write(storageKey,JSON.stringify({...progress,story})));},[storageKey,progress,story,loadedKey]);
 useEffect(()=>{setPreview(null);clearHighlight();},[current]);
 useEffect(()=>{if(open&&voice)play();else stop();return stop;},[lesson.id,open,voice]);
 useEffect(()=>{if(audio.current)audio.current.volume=Math.max(0,Math.min(1,volume));advanceNarration();},[volume,speechPaused,warning]);
 useEffect(()=>{
  const silence=()=>{focusSuspended.current=true;stop();if(open&&voice)setNotice('Narration stopped while the page was inactive. Select Replay when ready.');};
  const blur=()=>{windowFocused.current=false;silence();};
  const focus=()=>{windowFocused.current=document.hasFocus();};
  const visibility=()=>{if(document.hidden)silence();};
  const mute=(event:Event)=>{
   const value=(event as CustomEvent<{muted:boolean}>).detail?.muted;
   if(typeof value!=='boolean')return;
   platformMuted.current=value;
   if(value){stop();if(open&&voice)setNotice('Audio is muted. Unmute, then select Replay to hear the lesson.');}
  };
  window.addEventListener('blur',blur);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',visibility);window.addEventListener('playground-mute',mute);
  // Only an outstanding request may resume; completion, mute, hide and blur cancel it.
  const id=window.setInterval(advanceNarration,125);
  return()=>{window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('playground-mute',mute);clearInterval(id);};
 },[lesson.id,open,voice,volume,speechPaused,warning]);
 useEffect(()=>()=>{stop();clearHighlight();},[]);
 const showMe=()=>{
  clearHighlight();
  const normalize=(s:string)=>s.replace(/[●•\[\]]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  const buttons=Array.from(document.querySelectorAll<HTMLElement>('button,[role="button"],input,select,summary'));
  const assignment=lesson.id==='assign'?buttons.find(el=>el instanceof HTMLSelectElement&&el.getAttribute('aria-label')?.endsWith(' assignment')&&el.value==='')?.getAttribute('aria-label'):null;
  const targets=assignment?[assignment]:lesson.id==='unload'&&(context.shipFreeCargo??0)+1e-8>=context.roverCargo
   ?['Transfer Rover Cargo','Close Cargo Hold']
   :STORY_TARGETS[lesson.id as StoryLessonId]??TUTORIAL_TARGETS[lesson.id as TutorialLessonId];
  for(const name of targets){
   const target=buttons.find(el=>{
    if(el.closest('[data-mira-guide]')||el.matches(':disabled,[aria-disabled="true"]')||!el.getClientRects().length)return false;
    const text=normalize(el.getAttribute('data-mira-control')??el.getAttribute('aria-label')??el.textContent??'');
    if(text!==normalize(name))return false;
    const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return top===el||!!(top&&el.contains(top));
   });
   if(target){target.setAttribute('data-mira-target','true');highlight.current=target;target.focus({preventScroll:true});setNotice('Highlighted: '+name+'. You choose when to activate it.');timer.current=window.setTimeout(clearHighlight,8000);return;}
  }
  setNotice('That control is not available in this view yet. '+lesson.target+' is the next destination. Follow the lesson to reach it.');
 };
 const guideMode=story.active?'Opening story':'First expedition';
 const lessonPosition=!started?'Welcome':story.active?(current.startsWith('story-')?`${STORY_LESSONS.findIndex(l=>l.id===current)+1} / ${STORY_LESSONS.length}`:current==='unload'||(cargoRecovery&&current==='land')?'Cargo recovery':'Crew preparation'):`${TUTORIAL_LESSONS.findIndex(l=>l.id===current)+1} / ${TUTORIAL_LESSONS.length}`;
 return <aside data-mira-guide aria-label="MIRA onboard guide" className={'mira-guide '+(open?'mira-open':'')}>
  <button className="mira-launcher" aria-expanded={open} aria-controls="mira-panel" onClick={()=>{setOpen(!open);clearHighlight();}}><img src={art.launcher} alt=""/><span>MIRA <small>{open?'Hide guide':started?'Mission guide':'Start guided expedition'}</small></span><ChevronDown aria-hidden="true" className={open?'mira-chevron-open':''} size={18}/></button>
  {open&&<section id="mira-panel" className="mira-panel" aria-label="MIRA mission guidance">
   <header><img src={art.core} alt=""/><div><h2>MIRA</h2><span>Mission guide</span></div><button aria-label="Hide MIRA" onClick={()=>{setOpen(false);clearHighlight();}}><X aria-hidden="true" size={22}/></button></header>
   <div className="mira-body">
   <div className="mira-mode" aria-label="Current guide mode and lesson"><div><img src={art.expedition} alt=""/><span><small>Guide mode</small><strong>{started?guideMode:'Welcome aboard'}</strong></span></div><div><img src={art.lesson} alt=""/><span><small>Lesson</small><strong>{lessonPosition}</strong></span></div></div>
   {warning&&<p className="mira-warning" role="status">{warning}</p>}
   <div className="mira-objective">
   <div className="mira-lesson" aria-live="polite" aria-atomic="true"><small><img src={art.objective} alt=""/>{preview?'LESSON LIBRARY':'CURRENT OBJECTIVE'}</small><h3>{lesson.title}</h3><p>{lesson.text}</p></div>
   {!started&&<button className="mira-primary mira-begin" onClick={()=>{setStarted(true);write('junior-mira-started','true');setPreview(null);}}>Begin guided expedition<ChevronRight aria-hidden="true" size={20}/></button>}
   <button className="mira-primary mira-show" onClick={showMe} disabled={!!warning}><img src={art.target} alt=""/><span>Show me</span><ChevronRight aria-hidden="true" size={22}/></button>
   </div>
   {lesson.id==='unload'&&context.location==='On Planet'&&<p className="mira-notice">Rover cargo retained: {context.roverCargo.toFixed(2)} m³. Ship space available: {(context.shipFreeCargo??0).toFixed(2)} m³. {(context.shipFreeCargo??0)+1e-8>=context.roverCargo?'There is room for the load. Close Cargo Hold and choose Transfer Rover Cargo.':'Make room for the retained load, then transfer it. The cargo remains safe in the rover meanwhile.'}</p>}
   {cargoRecovery&&!preview&&!['On Planet','Terrain Vehicle'].includes(context.location)&&<p className="mira-notice">{context.roverCargo.toFixed(2)} m³ remains secured in the rover. {['In Orbit','Landing'].includes(context.location)?'Land to make room in the ship hold and transfer the retained load.':'Follow the route back to the signal world so you can land, make room in the ship hold and transfer the retained load.'}</p>}
   {started&&current==='story-brief'&&!preview&&<button onClick={()=>setStory(p=>({...p,briefed:true}))}>I've read the case file</button>}
   <div className="mira-actions"><button onClick={()=>{if(voice)play(true);else{allowNarration();setVoice(true);}}}><img src={art.replay} alt=""/><span>Replay</span></button><button aria-pressed={voice} onClick={()=>{if(!voice)allowNarration();setVoice(!voice);}}><img src={art.voice} alt=""/><span>{voice?'Mute MIRA':'Enable voice'}</span></button></div>
   <button className="mira-row" aria-expanded={help} aria-controls="mira-help" onClick={()=>{setHelp(!help);}}><img src={art.help} alt=""/><span>Lessons & help</span><ChevronDown aria-hidden="true" className={help?'mira-chevron-open':''} size={19}/></button>
   {started&&storyContext&&<button className="mira-row mira-story" onClick={()=>{setStory(p=>({...p,active:!p.active}));setPreview(null);clearHighlight();}}><img src={art.story} alt=""/><span>{story.active?'Return to expedition guide':'Follow opening story'}</span><ChevronRight aria-hidden="true" size={19}/></button>}
   {notice&&<p className="mira-notice" role="status">{notice}</p>}
   {sessionOnly&&<p className="mira-notice">Guide preferences are session-only. Save your mission and export a backup to keep its lesson milestones.</p>}
   {current==='save'&&!preview&&<button onClick={()=>setProgress(p=>({...p,reopenConfirmed:true}))}>I reopened and checked my mission</button>}
   {help&&<div id="mira-help" className="mira-help"><label>Replay a lesson<select aria-label="MIRA lesson library" value={preview??''} onChange={e=>setPreview(e.target.value as LessonId||null)}><option value="">Follow my current task</option>{lessons.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label><h4>What should I do here?</h4><p>{nextActionHint(hint)}</p><details><summary>How do I protect a save?</summary><p>Pause → Mission → Save. Use Save Slots to export a backup. Keep the same browser and profile when reopening. A session-only warning means you must export before closing.</p></details><details><summary>What do the instruments mean?</summary><p>Hull and armor show remaining protection. Shield class, charge and raised/standby state are separate. Fuel is the Endurium volume aboard. Sensor health determines whether scanning is available.</p></details><p>Still stuck? Pause, note the control and message, and include them in your beta feedback. MIRA cannot contact a live support channel.</p></div>}
   </div>
  </section>}
 </aside>;
}
