import React from 'react';
import {Anchor,Globe,Crosshair,Navigation} from 'lucide-react';
import {compassBearing} from '../utils/presentation-polish';
const station=new URL('../assets/ui/navigation/starport.png',import.meta.url).href;
type Planet={name:string;orderIndex:number;isHomeworld?:boolean;currentX:number;currentY:number;renderSize:number};
export default function NavigationDestination({planets,focus,onFocus,nearbyIndex,x,y,dockAvailable,busy,onDock,onOrbit,onManeuver,canManeuver,planetImage}:{planets:Planet[];focus:number|null;onFocus:(n:number|null)=>void;nearbyIndex?:number;x:number;y:number;dockAvailable:boolean;busy:boolean;onDock:()=>void;onOrbit:(n:number)=>void;onManeuver:()=>void;canManeuver:boolean;planetImage?:(index:number)=>string|undefined}){
 const index=focus??nearbyIndex??null,p=index===null?null:planets[index];
 const range=p?Math.hypot(p.currentX-x,p.currentY-y):0,inRange=!!p&&range<=p.renderSize+16;
 const available=inRange&&!busy;
 return <aside className="navigation-destination" aria-label="Navigation destination">
  <header><Crosshair size={19}/><h3>Navigation</h3></header>
  <label htmlFor="system-focus">Navigation focus</label>
  <select id="system-focus" data-mira-control="Navigation focus" value={focus??''} onChange={e=>onFocus(e.target.value===''?null:Number(e.target.value))}><option value="">Nearby destination</option>{planets.map((p,i)=><option key={p.orderIndex} value={i}>{p.name}</option>)}</select>
  {p?<>
   <div className="destination-reading"><span>Bearing <strong>{compassBearing(p.currentX-x,p.currentY-y)}</strong></span><span>Range <strong>{range.toFixed(1)} system units</strong></span></div>
   <div className="destination-actions">
    {p.isHomeworld&&<article className="destination-card destination-station"><div className="destination-heading"><img src={station} alt=""/><div><h4>Starport Arth</h4><small>Station · Services</small></div></div>
     <button className="destination-primary" data-mira-control="Dock" disabled={!available||!dockAvailable} onClick={onDock}><Anchor size={16}/>Dock at Starport Arth{available&&dockAvailable?' (Space)':''}</button><p>Trade, refuel, repair and visit Operations.</p>
     {!dockAvailable&&!busy&&<p className="destination-warning">Starport Arth is unavailable.</p>}
    </article>}
    <article className="destination-card"><div className="destination-heading">{planetImage?.(index!)&&<img src={planetImage(index!)} alt=""/>}<div><h4>{p.name}</h4><small>Planet · Orbit</small></div></div>
     <button data-testid="bridge-orbit" data-mira-control="Orbit planet" disabled={!available} onClick={()=>{if(index!==null)onOrbit(index);}}><Globe size={16}/>Orbit {p.name}{available&&(!p.isHomeworld||!dockAvailable)?' (Space)':''}</button><p>Scan the planet and review landing conditions.</p>
    </article>
   </div>
   <div className={'destination-availability '+(available?'destination-ready':'')} role="status">{busy?'Maneuver sequence in progress.':inRange?`Within approach range — press Space to ${p.isHomeworld&&dockAvailable?'dock':'orbit'}, or choose an action above.`:`Approach ${p.name} to unlock ${p.isHomeworld?'docking or orbit':'orbit'}.`}</div>
   {!inRange&&<button className="destination-maneuver" disabled={!canManeuver||busy} onClick={onManeuver}><Navigation size={15}/>Maneuver toward {p.name}</button>}
  </>:<p className="destination-empty">Select a planet to see its bearing, range and available actions.</p>}
  <p className="destination-manual">Use arrows or WASD while Maneuver is active. Selecting a destination does not steer the ship.</p>
 </aside>;
}
