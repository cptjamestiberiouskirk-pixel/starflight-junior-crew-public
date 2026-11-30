import React from 'react';
import AnalysisInstrument from './AnalysisInstrument';
const textures={Rock:new URL('../assets/ui/terrain/rock.webp',import.meta.url).href,Ice:new URL('../assets/ui/terrain/ice.webp',import.meta.url).href,Liquid:new URL('../assets/ui/terrain/ocean.webp',import.meta.url).href,Molten:new URL('../assets/ui/terrain/lava.webp',import.meta.url).href,Gas:new URL('../assets/images/planet_map_gas_a.png',import.meta.url).href};
type Props={field:'object'|'surface'|'gravity'|'density'|'temperature'|'weather';known:boolean;value:string;planetImage?:string};
/** These cards only receive a value once that particular analysis field is
 * confirmed. A hidden field cannot select a revealing image or CSS class. */
export default function ScienceFieldArt({field,known,value,planetImage}:Props){
 if(!known||value==='Unknown')return <span className="science-field-art science-field-unresolved" data-science-field-art="unresolved" aria-hidden="true">?</span>;
 if(field!=='object'&&field!=='surface')return <span aria-hidden="true" className={'science-field-art science-field-'+field} data-science-field-art={field} data-science-field-value={value}><AnalysisInstrument field={field} value={value}/></span>;
 const image=field==='surface'?textures[value as keyof typeof textures]:undefined;
 return <span aria-hidden="true" className={'science-field-art science-field-'+field} data-science-field-art={field} data-science-field-value={value}>
  {image&&<img className="science-field-landscape" src={image} alt=""/>}
  {field==='object'&&planetImage&&<span className="science-instrument-planet"><img src={planetImage} alt=""/><i/></span>}
 </span>;
}