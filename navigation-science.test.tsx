import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import NavigationDestination from './components/NavigationDestination';
import {StablePlanetLabels} from './utils/stable-planet-labels';
import {cockpitBayPose} from './utils/cockpit-bay';
export function runNavigationScienceTests(){
 let passed=0;const check=(v:unknown,name:string)=>{assert(v,name);passed++;};
 const planets=[{name:'Arth',orderIndex:0,isHomeworld:true,currentX:0,currentY:0,renderSize:15},{name:'Planet 2',orderIndex:1,isHomeworld:false,currentX:180,currentY:0,renderSize:10}];
 const nav=(patch={})=>render(<NavigationDestination planets={planets} focus={0} onFocus={()=>{}} x={0} y={20} dockAvailable busy={false} onDock={()=>{}} onOrbit={()=>{}} onManeuver={()=>{}} canManeuver {...patch}/>);
 check(nav().includes('Dock at Starport Arth')&&nav().includes('Orbit Arth'),'Station and planet actions are separately named');
 check(!nav().includes('disabled=""'),'Nearby homeworld actions enabled');
 check((nav({x:100}).match(/disabled=""/g)??[]).length===2,'Out-of-range target disables both arrival actions');
 check((nav({busy:true}).match(/disabled=""/g)??[]).length===2,'Cinematic locks both arrival actions');
 check((nav({dockAvailable:false}).match(/disabled=""/g)??[]).length===1,'Destroyed station blocks docking while preserving orbit');
 check(!nav({focus:1}).includes('Dock at'),'Ordinary planets do not advertise a station');
 check(nav({focus:null,nearbyIndex:0}).includes('Dock at Starport Arth'),'No selected focus uses actual nearby destination');
 check(!nav({focus:null}).includes('Dock at'),'No destination creates no false action');
 const labels=new StablePlanetLabels(),view={width:800,height:400};
 let last=0;
 for(let i=0;i<120;i++){const anchor={x:300+i*.1,y:180+Math.sin(i*.1)*.3},box=labels.place('planet',anchor,100,view,[],i/60);check(!!box&&box.y===anchor.y,'Label stays attached to fixed anchor without offset hopping');if(i)check(Math.abs(box!.y-last)<1,'Subpixel world motion never causes a large label jump');last=box!.y;}
 check(labels.place('planet',{x:300,y:180},100,view,[{x:250,y:180,width:100,height:20}],3)===null,'A true collision hides a label rather than relocating it');
 check(labels.place('planet',{x:300,y:180},100,view,[],3.1)===null,'Reappearance hysteresis suppresses edge flicker');
 check(!!labels.place('planet',{x:300,y:180},100,view,[],3.3),'Label reappears after stable clearance');
 for(const arrival of [false,true])for(let i=0;i<=200;i++){
  const p=cockpitBayPose(i/200,arrival);check([...p.camera,...p.target,p.doorOpen,p.distance].every(Number.isFinite),'Cockpit path has finite transforms');
  if(p.distance>25&&p.distance<115)check(p.doorOpen===1,'Doors fully open while the complete hull crosses the threshold');
  check(p.worldAltitude===6,'Departure and arrival preserve supported berth altitude');
 }
 check(cockpitBayPose(1,true).doorOpen===0&&cockpitBayPose(1,true).distance===0,'Arrival ends inside the sealed hangar');
 check(cockpitBayPose(1,false).doorOpen===0&&cockpitBayPose(1,false).distance===130,'Departure reseals the hangar only after clearing the complete hull');
 check(cockpitBayPose(.72,true).distance===0&&cockpitBayPose(.90,true).heading===0,'Arrival aligns only after entering the berth');
 return {passed,failed:0,results:[]};
}
