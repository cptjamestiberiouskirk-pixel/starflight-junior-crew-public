import React,{useId} from 'react';
type Props={field:'gravity'|'density'|'temperature'|'weather';value:string};
/** Original instrument illustrations driven only by a confirmed reading.
 * Qualitative artwork never fabricates pressure, degrees or wind speeds. */
export default function AnalysisInstrument({field,value}:Props){
 const id=useId().replaceAll(':',''),url=(name:string)=>`url(#${id}-${name})`;
 const gravity=Math.max(0,Math.min(5,parseFloat(value)||0));
 const density=Math.max(0,['None','Very Thin','Thin','Moderate','Thick','Very Thick'].indexOf(value));
 const thermal=['Sub-Arctic','Arctic','Temperate','Tropical','Searing','Inferno'];
 const ends=value.split(' to ').map(v=>thermal.indexOf(v));
 const temperature=Math.max(0,Math.min(5,Math.max(...ends)));
 const storm=/Violent/.test(value),weather=value==='None'?0:value==='Calm'?1:storm?5:3;
 return <svg viewBox="0 0 420 260" className={'analysis-instrument analysis-instrument-'+field} data-reading={value} aria-hidden="true">
  <defs>
   <radialGradient id={id+'-well'}><stop stopColor="#1c576d"/><stop offset="1" stopColor="#00101c"/></radialGradient>
   <linearGradient id={id+'-metal'} x2=".6" y2="1"><stop stopColor="#c6dee1"/><stop offset=".25" stopColor="#436c80"/><stop offset=".5" stopColor="#082c40"/><stop offset=".8" stopColor="#628b9b"/><stop offset="1" stopColor="#122e42"/></linearGradient>
   <radialGradient id={id+'-globe'} cx="35%" cy="28%"><stop stopColor={field==='temperature'?['#d7f2ff','#bce6ff','#d0efdb','#f9dbab','#ffc277','#ffb669'][temperature]:'#8da8b8'}/><stop offset=".55" stopColor={field==='temperature'?['#5489aa','#5b99b2','#4f8573','#9e6d45','#c45e27','#c33c1a'][temperature]:'#324c63'}/><stop offset="1" stopColor="#031020"/></radialGradient>
   <radialGradient id={id+'-air'}><stop offset=".65" stopColor="#32cff2" stopOpacity="0"/><stop offset=".82" stopColor="#71e7ff" stopOpacity=".7"/><stop offset="1" stopColor="#21a7e2" stopOpacity="0"/></radialGradient>
   <linearGradient id={id+'-heat'}><stop stopColor="#84c9f6"/><stop offset=".35" stopColor="#91d8c2"/><stop offset=".65" stopColor="#ffcc7c"/><stop offset="1" stopColor="#fa6236"/></linearGradient>
   <radialGradient id={id+'-cloud'} cx="35%" cy="20%"><stop stopColor="#d4e8ea"/><stop offset=".5" stopColor="#7b9cae"/><stop offset="1" stopColor="#223d55"/></radialGradient>
   <clipPath id={id+'-clip'}><circle cx="208" cy="123" r="65"/></clipPath>
  </defs>
  <ellipse cx="210" cy="210" rx="155" ry="27" fill="#00060d" opacity=".8"/>
  <ellipse cx="210" cy="199" rx="150" ry="30" fill={url('metal')} stroke="#507f94"/>
  <ellipse cx="210" cy="193" rx="143" ry="27" fill="#061a2a" stroke="#247d98"/>
  {Array.from({length:28},(_,i)=>{const a=i*Math.PI/14;return <path key={i} d={`M${210+132*Math.cos(a)} ${193+24*Math.sin(a)}l${4*Math.cos(a)} ${2*Math.sin(a)}`} stroke="#70c5df" opacity=".65"/>;})}
  {field==='gravity'?<>
   {[0,1,2].map(i=><ellipse key={i} cx="210" cy={145+i*12} rx={112-i*20} ry={20+i*2+gravity*2} fill="none" stroke={i===0?'#d8e8dd':'#43cce7'} strokeWidth={i===0?3:1.5} opacity={.4+i*.2}/>) }
   <path d="M200 198v-45h20v45" fill={url('metal')}/><circle cx="210" cy={96+gravity*7} r="29" fill={url('globe')} stroke="#8dbccc"/>
   <path d={`M210 39v${25+gravity*4}m-7-8 7 8 7-8`} fill="none" stroke="#ffcd79" strokeWidth="2"/>
   <path d="M88 186V55h25M332 186V55h-25" stroke={url('metal')} strokeWidth="9" fill="none"/>
   {[0,1,2,3,4,5].map(i=><path key={i} d={`M90 ${64+i*20}h${i%2?8:14}M330 ${64+i*20}h-${i%2?8:14}`} stroke="#6bbed6"/>) }
   <path d={`M310 ${64+gravity*20}h27`} stroke="#ffd493" strokeWidth="3"/>
  </>:<>
   {field==='density'&&density>0&&<circle cx="208" cy="123" r={68+density*4} fill={url('air')}/>}
   <circle cx="208" cy="123" r="65" fill={url('globe')} stroke="#91c6d2" strokeOpacity=".4"/>
   <g clipPath={url('clip')} opacity=".28" fill="none" stroke="#bddbe2">
    {Array.from({length:8},(_,i)=><path key={i} d={`M132 ${80+i*12}q45 ${-22+i*2} 75 ${i%2?12:-10}t78 5`}/>)}
   </g>
   {field==='density'&&<>
    {[1,2,3,4,5].map(i=><path key={i} d={`M${295+i*5} ${64-i*4}q${34+i*4} 62 0 ${120+i*7}`} fill="none" stroke={i<=density?'#7edfff':'#183a4b'} strokeWidth={i<=density?2:1}/>)}
    {Array.from({length:density*6},(_,i)=><circle key={i} cx={75+(i*47)%59} cy={55+(i*31)%116} r={1.3+(i%3)*.45} fill="#a6edff"/>)}
   </>}
   {field==='temperature'&&<>
    <rect x="76" y="47" width="17" height="130" rx="8" fill={url('metal')} stroke="#6ca6ba"/>
    <rect x="81" y={155-temperature*19} width="7" height={15+temperature*19} rx="3" fill={url('heat')}/>
    <circle cx="85" cy="180" r="14" fill={url('metal')}/><circle cx="85" cy="180" r="9" fill={['#84c9f6','#95d5e6','#91d8c2','#ffcc7c','#ff9451','#fa6236'][temperature]}/>
    <path d="M300 61v119" stroke={url('heat')} strokeWidth="7"/>
    {thermal.map((_,i)=><path key={i} d={`M312 ${180-i*24}h${ends.includes(i)?22:10}`} stroke={ends.includes(i)?'#fff0cc':'#719caa'} strokeWidth={ends.includes(i)?3:1}/>)}
   </>}
   {field==='weather'&&weather>0&&<g clipPath={url('clip')} opacity={weather===1?.35:.85}>
    {Array.from({length:weather===1?3:9},(_,i)=><ellipse key={i} cx={155+(i*29)%112} cy={93+(i*37)%82} rx={24+i%3*9} ry={7+i%4*3} fill={url('cloud')} transform={`rotate(-15 208 123)`}/>)}
    {storm&&<path d="m221 102-18 29 14-2-10 25 29-34-16 4 12-22" fill="#fff0ba"/>}
   </g>}
   {field==='weather'&&<g fill="none" stroke="#7bd2e3" opacity=".65">{Array.from({length:weather===0?0:weather===1?2:4},(_,i)=><path key={i} d={`M80 ${76+i*27}q60 -33 93 -9t156 2`} strokeWidth={1+weather*.12}/>)}</g>}
  </>}
  <path d="M104 225h212M100 230h220" stroke="#12506a"/>
 </svg>;
}
