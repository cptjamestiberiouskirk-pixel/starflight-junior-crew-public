import React,{useEffect,useRef} from 'react';
import {armorAppearance} from '../utils/armor-style';
import {drawConformalShield,shieldAppearance} from '../utils/shield-effects';
import {shipInstrumentState} from '../utils/ship-instruments';
import {drawConfiguredShip,prepareConfiguredShip,shipConfiguration,shipConfigurationKey,type ShipVisualConfig} from '../utils/ship-art';
export type ScienceOutfitting=ShipVisualConfig&{shieldClass:number;shieldsRaised:boolean};
function ConfiguredHull({config,shieldClass,shieldsRaised,shieldRatio}:{config:ShipVisualConfig;shieldClass:number;shieldsRaised:boolean;shieldRatio:number}){
 const canvas=useRef<HTMLCanvasElement>(null),key=shipConfigurationKey(config);
 const shieldActive=shieldsRaised&&shieldClass>0&&shieldRatio>0;
 useEffect(()=>{
  let active=true,timer:ReturnType<typeof setTimeout>|undefined;const started=performance.now(),c=canvas.current;if(!c)return;
  const ctx=c.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,c.width,c.height);delete c.dataset.scienceConfiguration;
  const paint=()=>{if(!active)return;ctx.clearRect(0,0,c.width,c.height);
   if(drawConfiguredShip(ctx,config,136,98,368,204)){
    c.dataset.scienceConfiguration=key;
    if(shieldsRaised&&shieldClass>0&&shieldRatio>0){
     ctx.save();ctx.translate(320,200);
     drawConformalShield({ctx,shieldClass,shipWidth:368,shipHeight:204,chargeRatio:shieldRatio,irisProgress:1});
     ctx.restore();
     c.dataset.hullShieldClass=String(shieldClass);
    }else{
     c.dataset.hullShieldClass='0';
    }
   }
   if(c.dataset.shipArmorTint==='loading'&&performance.now()-started<10000)timer=globalThis.setTimeout(paint,100);
  };
  prepareConfiguredShip(config).then(ok=>{if(ok)paint();});
  return ()=>{active=false;if(timer!==undefined)globalThis.clearTimeout(timer);};
 },[key,shieldClass,shieldsRaised,shieldRatio]);
 return <canvas ref={canvas} width="640" height="400" className="science-configured-hull" data-hull-shield-class={shieldActive?shieldClass:0}/>;
}
const art={Shields:new URL('../assets/ui/science/instruments/shield-emitter.png',import.meta.url).href,Armor:new URL('../assets/ui/science/instruments/armor.png',import.meta.url).href,'Endurium fuel':new URL('../assets/ui/science/instruments/endurium.png',import.meta.url).href,Sensors:new URL('../assets/ui/science/instruments/sensors.png',import.meta.url).href};
export default function ScienceShipArt({field,outfitting,hull,armor=250,shields,sensorHealth,fuel=0}:{field:'Hull'|'Shields'|'Armor'|'Endurium fuel'|'Sensors';outfitting?:ScienceOutfitting;hull:number;armor?:number;shields:number;sensorHealth:number;fuel?:number}){
 const config=shipConfiguration(outfitting??{cargoPods:0,armorClass:0,laserClass:0,missileClass:0});
 const s=shipInstrumentState({hull,armor,armorClass:config.armorClass,shields,shieldClass:outfitting?.shieldClass??0,raised:!!outfitting?.shieldsRaised,sensors:sensorHealth,fuel});
 const armorStyle=armorAppearance(s.armorClass),shieldStyle=shieldAppearance(s.shieldClass);
 const integrity=field==='Hull'?s.hull:field==='Armor'?s.armor:field==='Sensors'?s.sensors:field==='Shields'?s.shieldCharge:1;
 const inactive=field==='Shields'&&s.shieldState!=='raised'||field==='Sensors'&&s.sensors<=0||field==='Endurium fuel'&&s.fuelState==='empty';
 return <span aria-hidden="true" className={'science-ship-art science-ship-art-'+field.replaceAll(' ','-').toLowerCase()+(inactive?' instrument-inactive':'')+(field==='Sensors'&&s.sensors<=0?' science-sensor-offline':'')} data-science-status-art={field} data-science-shield-state={field==='Shields'?s.shieldState:undefined} data-science-fuel-state={field==='Endurium fuel'?(fuel>0?'available':'empty'):undefined} data-instrument-health={Math.round(integrity*100)} data-armor-class={field==='Armor'?s.armorClass:undefined} data-shield-class={field==='Shields'?s.shieldClass:undefined} style={{'--instrument-health':integrity,'--instrument-damage':1-integrity,'--shield-primary':shieldStyle.primaryColor,'--shield-secondary':shieldStyle.secondaryColor,'--armor-accent':armorStyle.accent} as React.CSSProperties}>
  {field==='Hull'?<ConfiguredHull config={config} shieldClass={outfitting?.shieldClass??0} shieldsRaised={!!outfitting?.shieldsRaised} shieldRatio={s.shieldCharge}/>:<img className="science-machinery" src={art[field]} alt=""/>}
  {field==='Shields'&&<span className={'instrument-field '+(s.shieldState==='raised'?'instrument-field-raised':'')}/>}
  {field==='Armor'&&<><span className="instrument-fractures"/><span className="instrument-armor-bands">{Array.from({length:s.armorClass},(_,i)=><i key={i}/>)}</span></>}
  {field==='Hull'&&s.hull<1&&<span className="science-hull-alert" style={{opacity:1-s.hull}}/>}
  {field==='Sensors'&&s.sensors>0&&<span className="instrument-scan-sweep" style={{animationDuration:(8-5*s.sensors)+'s'}}/>}
  {field==='Endurium fuel'&&s.fuelState==='empty'&&<span className="instrument-empty-core"/>}
  {field==='Endurium fuel'&&s.fuelState==='low'&&<span className="instrument-low-fuel"/>}
  {field!=='Endurium fuel'&&<span className="instrument-segments">{Array.from({length:10},(_,i)=><i key={i} data-lit={integrity>(i/10)}/>)}</span>}
 </span>;
}
