import React,{useEffect,useId,useState} from 'react';
import {armorAppearance} from '../utils/armor-style';
import {shieldAppearance} from '../utils/shield-effects';
import {drawConfiguredShip,prepareConfiguredShip,shipConfiguration,shipConfigurationKey,shipConfigurationURL,type ShipVisualConfig} from '../utils/ship-art';
import {diagnosticStatus,type DiagnosticKey} from '../utils/ship-diagnostics';
type Props={config:ShipVisualConfig&{engineClass:number;shieldClass:number};hull:number;health:Record<Exclude<DiagnosticKey,'Hull'>,number>;inoperative:Partial<Record<DiagnosticKey,boolean>>;initialSelected?:DiagnosticKey};
const zones:Record<Exclude<DiagnosticKey,'Hull'>,number[][]>={Engines:[[40,230,95,145]],Sensors:[[995,265,85,95]],Comms:[[868,205,124,63]],Shields:[[145,240,190,120]],Lasers:[[150,0,300,65],[150,537,300,65]],Missiles:[[120,65,290,85],[120,452,290,85]]};
export default function ShipDiagnostics({config,hull,health,inoperative,initialSelected='Hull'}:Props){
 const id=useId().replaceAll(':',''),[selected,setSelected]=useState<DiagnosticKey>(initialSelected);
 const normalized=shipConfiguration(config),key=shipConfigurationKey(normalized);
 const armorStyle=armorAppearance(config.armorClass),shieldStyle=shieldAppearance(config.shieldClass);
 const fallbackHref=shipConfigurationURL({...normalized,armorClass:0});
 const [composited,setComposited]=useState<{key:string;href:string}|null>(null);
 useEffect(()=>{
  if(typeof document==='undefined')return;
  let active=true,timer:ReturnType<typeof setTimeout>|undefined;
  const started=performance.now(),c=document.createElement('canvas');c.width=1087;c.height=602;
  const ctx=c.getContext('2d');if(!ctx)return;
  const paint=()=>{
   if(!active)return;
   ctx.clearRect(0,0,1087,602);
   if(drawConfiguredShip(ctx,normalized,0,0,1087,602)){
    try{setComposited({key,href:c.toDataURL('image/png')});}catch{}
   }
   if(c.dataset.shipArmorTint==='loading'&&performance.now()-started<10000)timer=globalThis.setTimeout(paint,100);
  };
  prepareConfiguredShip(normalized).then(ok=>{if(ok)paint();});
  return ()=>{active=false;if(timer!==undefined)globalThis.clearTimeout(timer);};
 },[key]);
 const compositedHref=composited?.key===key?composited.href:fallbackHref;
 const installed=(k:DiagnosticKey)=>k==='Lasers'?config.laserClass>0:k==='Missiles'?config.missileClass>0:k==='Shields'?shieldStyle.tier>0:true;
 const status=(k:DiagnosticKey)=>diagnosticStatus(k==='Hull'?hull/250*100:health[k],!!inoperative[k],installed(k));
 const active=status(selected);
 const specDetail=selected==='Hull'?` · ${armorStyle.tier>0?`Class ${armorStyle.tier} ${armorStyle.materialName} (${armorStyle.coveragePercent}% hull skin)`:armorStyle.materialName}`:selected==='Shields'?` · ${shieldStyle.tier>0?`Class ${shieldStyle.tier} ${shieldStyle.name}`:shieldStyle.name}`:'';
 return <section className="ship-diagnostics" data-armor-class={armorStyle.tier} data-shield-class={shieldStyle.tier} aria-label="Ship subsystem schematic">
  <header><strong>SHIP SYSTEMS • LIVE DIAGNOSTICS</strong><span>Installed configuration · fore →</span></header>
  <svg viewBox="-205 -180 1497 962" role="img" aria-label="Original ship silhouette with subsystem health overlays">
   <defs><mask id={id+'-skin'}><image href={compositedHref} x="0" y="0" width="1087" height="602"/></mask>
    <filter id={id+'-edge'}><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="grow"/><feComposite in="grow" in2="SourceAlpha" operator="out" result="edge"/><feFlood floodColor={status('Hull').color}/><feComposite in2="edge" operator="in"/></filter></defs>
   <image href={compositedHref} width="1087" height="602" opacity=".38"/>
   <image href={compositedHref} width="1087" height="602" filter={`url(#${id}-edge)`}/>
   {shieldStyle.tier>0&&<ellipse cx="536" cy="301" rx="718" ry="462" fill={selected==='Shields'?shieldStyle.primaryColor:'none'} fillOpacity={selected==='Shields'?.08:undefined} stroke={shieldStyle.primaryColor} strokeWidth={selected==='Shields'?3.2:1.8} strokeDasharray={selected==='Shields'?undefined:'10 7'} opacity={selected==='Shields'?.92:.45} data-shield-class={shieldStyle.tier}/>}
   <g mask={`url(#${id}-skin)`}>{(Object.keys(zones) as Exclude<DiagnosticKey,'Hull'>[]).map(k=><g key={k} data-system={k} data-status={status(k).state} fill={status(k).color} opacity={selected===k ? .8 : .28}>{zones[k].map(([x,y,w,h],i)=><rect key={i} x={x} y={y} width={w} height={h}/>)}</g>)}</g>
   {(Object.keys(zones) as Exclude<DiagnosticKey,'Hull'>[]).map((k,i)=>{const [x,y,w,h]=zones[k][0];return <g key={k}><title>{`${k}: ${status(k).state}, ${status(k).health}%`}</title><circle cx={x+w/2} cy={y+h/2} r="14" fill="#061321" stroke={status(k).color} strokeWidth="3"/><text x={x+w/2} y={y+h/2+6} textAnchor="middle" fill={status(k).color} fontSize="18" fontWeight="bold">{i+1}</text></g>;})}
  </svg>
  <div className="diagnostic-key">{(['Hull',...Object.keys(zones)] as DiagnosticKey[]).map((k,i)=>{const s=status(k);return <button key={k} onClick={()=>setSelected(k)} aria-pressed={selected===k} data-system={k} data-status={s.state} style={{borderColor:s.color,color:s.color}}>{i>0?`${i}. `:''}{k}<small>{s.state==='Not fitted'?'Not fitted':`${Math.round(s.health)}% · ${s.state}`}</small></button>;})}</div>
  <p role="status" data-armor-class={armorStyle.tier}><strong style={{color:active.color}}>{selected}: {active.state}</strong>{specDetail}{installed(selected)?` · ${active.health.toFixed(0)}% integrity${inoperative[selected]?' · malfunction flag active':''}`:' · no installed unit to damage or repair'}</p>
  <p className="diagnostic-note">Green: nominal · Amber: damaged · Red: inoperative · Gray: not fitted. Locations are functional service zones, not individual impact coordinates.</p>
 </section>;
}
