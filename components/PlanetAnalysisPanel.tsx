import React from 'react';
import type {StarPlanet} from '../galaxy';
import {planetAnalysisFields,analysisReading,type PlanetaryScanState} from '../utils/planet-scans';
import ScienceFieldArt from './ScienceFieldArt';
const fields=['surface','gravity','density','temperature','weather'] as const;
const captions={gravity:'Gravimetric field',density:'Atmospheric envelope',temperature:'Thermal range',weather:'Atmospheric activity'};
export default function PlanetAnalysisPanel({planet,scan,analyzed,planetImage}:{planet:StarPlanet;scan:PlanetaryScanState|null;analyzed:boolean;planetImage?:string}){
 const readings=planetAnalysisFields(planet),known=(i:number)=>analyzed&&!!scan?.analysis?.known[i];
 return <section className="planet-analysis-instruments" aria-label="Science officer analysis">
  <div className="planet-analysis-overview">
   <figure className="planet-analysis-world"><ScienceFieldArt field="object" known={analyzed} value={analyzed?`Planet / ${planet.slot}`:''} planetImage={planetImage}/><figcaption><small>ORBITAL SURVEY</small><h4>{planet.name}</h4><p>{analyzed?`Planet · Orbital slot ${planet.slot}`:'Awaiting analysis'}</p></figcaption></figure>
   <article className="planet-analysis-surface" data-science-analysis-field="surface" data-science-confirmed={known(0)}><ScienceFieldArt field="surface" known={known(0)} value={known(0)?readings[0].value:''}/><div><small>PREDOMINANT SURFACE</small><h4>{analysisReading(readings[0].value,scan,0)}</h4><p>{known(0)&&readings[0].value!=='Unknown'?'Surface material illustration. Use the survey map for locations.':'Surface interpretation remains unconfirmed.'}</p></div></article>
  </div>
  <div className="planet-analysis-grid">{readings.slice(1).map((f,n)=>{const i=n+1,field=fields[i] as keyof typeof captions,confirmed=known(i);return <article key={field} className="planet-analysis-card" data-science-analysis-field={field} data-science-confirmed={confirmed}>
   <header><h4>{f.label}</h4><p>{captions[field]}</p></header>
   <div className="planet-analysis-body"><div className="planet-analysis-art"><ScienceFieldArt field={field} known={confirmed} value={confirmed?f.value:''}/></div><div className="planet-analysis-reading"><small>{confirmed?'CONFIRMED READING':'UNRESOLVED'}</small><strong>{analysisReading(f.value,scan,i)}</strong><span>{confirmed?'Recorded by your Science Officer':'No value inferred from appearance'}</span></div></div>
  </article>;})}</div>
  <p className="planet-analysis-note">Interpretation depends on Science skill. Uncertain fields remain unknown. Instrument graphics illustrate recorded conditions; they do not predict a safe landing.</p>
 </section>;
}
