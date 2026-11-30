import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import ShipDiagnostics from './components/ShipDiagnostics';
import ScienceShipArt from './components/ScienceShipArt';
import ShipStatusPanel from './components/ShipStatusPanel';
import UpgradeComparison from './components/UpgradeComparison';
import {armorAppearance} from './utils/armor-style';
import {shieldAppearance} from './utils/shield-effects';
import type {DiagnosticKey} from './utils/ship-diagnostics';

const nominalHealth:Record<Exclude<DiagnosticKey,'Hull'>,number>={
 Engines:100,Sensors:100,Comms:100,Shields:100,Lasers:100,Missiles:100,
};

export function runPhaseBInstrumentsUiTests(){
 let passed=0;
 const results:string[]=[];
 const check=(condition:unknown,message:string)=>{
  assert(condition,message);
  passed++;
  results.push(`PASS ${message}`);
 };

 // 1. ShipDiagnostics across Classes 0-5 (Hull & Shields selection, conformal ellipse, unarmored SSR fallback)
 {
  const unshielded=render(
   <ShipDiagnostics
    config={{cargoPods:3,armorClass:0,laserClass:1,missileClass:0,engineClass:1,shieldClass:0}}
    hull={250}
    health={nominalHealth}
    inoperative={{}}
   />,
  );
  check(!unshielded.includes('<ellipse'),'Class 0 shield renders no conformal schematic ellipse');
  check(unshielded.includes('data-armor-class="0"')&&unshielded.includes('data-shield-class="0"'),'Class 0 diagnostics expose tier 0 attributes');
  check(unshielded.includes('No Armor')&&unshielded.includes('100% integrity'),'Class 0 Hull status line reports No Armor honestly');
  check(unshielded.includes('ship-c03-a0-l1-m0'),'Initial SSR fallback points to clean a0 hull sprite');

  const unshieldedTab=render(
   <ShipDiagnostics
    config={{cargoPods:0,armorClass:0,laserClass:0,missileClass:0,engineClass:1,shieldClass:0}}
    hull={250}
    health={nominalHealth}
    inoperative={{}}
    initialSelected="Shields"
   />,
  );
  check(
   unshieldedTab.includes('No Shielding')&&unshieldedTab.includes('no installed unit to damage or repair'),
   'Class 0 Shields selection reports No Shielding and uninstalled state',
  );

  for(let tier=1;tier<=5;tier++){
   const armor=armorAppearance(tier);
   const shield=shieldAppearance(tier);
   const hullSelected=render(
    <ShipDiagnostics
     config={{cargoPods:5,armorClass:tier,laserClass:2,missileClass:1,engineClass:tier,shieldClass:tier}}
     hull={200}
     health={nominalHealth}
     inoperative={{}}
     initialSelected="Hull"
    />,
   );
   check(
    hullSelected.includes(`data-armor-class="${tier}"`)&&hullSelected.includes(armor.materialName)&&hullSelected.includes(`${tier*20}% hull skin`),
    `Diagnostics Hull selection exposes Class ${tier} ${armor.materialName}`,
   );
   check(
    hullSelected.includes('<ellipse cx="536" cy="301" rx="718" ry="462"')&&
     hullSelected.includes(`stroke="${shield.primaryColor}"`)&&
     hullSelected.includes(`data-shield-class="${tier}"`)&&
     hullSelected.includes('stroke-dasharray="10 7"'),
    `Diagnostics standby conformal ellipse renders dashed Class ${tier} (${shield.primaryColor}) fully outside 1087x602 hull`,
   );
   check(
    hullSelected.includes('ship-c05-a0-l2-m1'),
    `Diagnostics Class ${tier} uses a0 SSR fallback before client RGBA armor & odd-pod composite`,
   );

   const shieldsSelected=render(
    <ShipDiagnostics
     config={{cargoPods:5,armorClass:tier,laserClass:2,missileClass:1,engineClass:tier,shieldClass:tier}}
     hull={200}
     health={nominalHealth}
     inoperative={{}}
     initialSelected="Shields"
    />,
   );
   check(
    shieldsSelected.includes(shield.name)&&
     shieldsSelected.includes(`fill="${shield.primaryColor}"`)&&
     !shieldsSelected.includes('stroke-dasharray='),
    `Diagnostics Shields selection renders solid Class ${tier} ${shield.name} contour and status`,
   );
  }
 }

 // 2. ScienceShipArt across Classes 0-5 and all 5 fields (strictly preserving <canvas> === (field === 'Hull'))
 for(let tier=0;tier<=5;tier++){
  const armor=armorAppearance(tier);
  const shield=shieldAppearance(tier);
  for(const raised of [false,true]){
   const outfitting={cargoPods:tier*2,armorClass:tier,laserClass:tier,missileClass:Math.min(5,tier),shieldClass:tier,shieldsRaised:raised};
   const shieldPts=tier*500;
   for(const field of ['Hull','Shields','Armor','Endurium fuel','Sensors'] as const){
    const html=render(
     <ScienceShipArt
      field={field}
      outfitting={outfitting}
      hull={250}
      armor={250*(tier+1)}
      shields={shieldPts}
      sensorHealth={100}
      fuel={15}
     />,
    );
    check(html.includes('<canvas')===(field==='Hull'),`Only Hull renders <canvas> at tier ${tier} (${field}, raised=${raised})`);
    check(
     html.includes(`--shield-primary:${shield.primaryColor}`)&&
      html.includes(`--shield-secondary:${shield.secondaryColor}`)&&
      html.includes(`--armor-accent:${armor.accent}`),
     `ScienceShipArt ${field} exposes Class ${tier} shield & armor CSS variables`,
    );
    if(field==='Hull'){
     const expectedHullShield=raised&&tier>0?String(tier):'0';
     check(
      html.includes(`data-hull-shield-class="${expectedHullShield}"`),
      `ConfiguredHull canvas marks data-hull-shield-class=${expectedHullShield} (tier=${tier}, raised=${raised})`,
     );
    }
    if(field==='Shields'){
     check(html.includes(`data-shield-class="${tier}"`),`Shields instrument exposes data-shield-class="${tier}"`);
     const expectedState=tier===0?'not-installed':raised?'raised':'standby';
     check(html.includes(`data-science-shield-state="${expectedState}"`),`Shields instrument state=${expectedState} at tier ${tier}`);
     check(html.includes('instrument-field-raised')===(tier>0&&raised),`Raised glow class matches active Class ${tier} state`);
    }
    if(field==='Armor'){
     check(html.includes(`data-armor-class="${tier}"`),`Armor instrument exposes data-armor-class="${tier}"`);
     const bandCount=(html.match(/<i><\/i>/g)??[]).length;
     check(bandCount===tier,`Armor instrument renders ${tier} armor band indicator(s)`);
    }
   }
  }
 }

 // 3. ShipStatusPanel across Classes 0-5 (preserving Class 0 invariants and surfacing Class 1-5 names/summaries)
 {
  const baseHtml=render(
   <ShipStatusPanel
    status={{hull:250,armor:250,shields:0,fuel:20}}
    outfitting={{cargoPods:0,armorClass:0,laserClass:0,missileClass:0,shieldClass:0,shieldsRaised:false}}
    sensorHealth={100}
   />,
  );
  check(
   baseHtml.includes('250 / 250')&&
    baseHtml.includes('No additional armor plating is installed.')&&
    baseHtml.includes('Base hull protection')&&
    baseHtml.includes('Deflector field generator')&&
    baseHtml.includes('Installed fittings · 0 cargo pods')&&
    !baseHtml.includes('No Armor')&&
    !baseHtml.includes('No Shielding')&&
    !baseHtml.includes('25 m³')&&
    !baseHtml.includes('Accuracy'),
   'ShipStatusPanel Class 0 preserves exact structural copy and onboarding invariants',
  );

  const escHtml=(v:string)=>v.replaceAll('&','&amp;');
  for(let tier=1;tier<=5;tier++){
   const armor=armorAppearance(tier);
   const shield=shieldAppearance(tier);
   const panelHtml=render(
    <ShipStatusPanel
     status={{hull:225,armor:250*(tier+1),shields:tier*500,fuel:18}}
     outfitting={{cargoPods:4,armorClass:tier,laserClass:tier,missileClass:1,shieldClass:tier,shieldsRaised:true}}
     sensorHealth={95}
    />,
   );
   check(
    panelHtml.includes(escHtml(armor.materialName))&&
     panelHtml.includes(escHtml(armor.summary))&&
     panelHtml.includes(escHtml(shield.name))&&
     panelHtml.includes(`${escHtml(shield.architecture)}. Stored charge and raised shields are separate.`)&&
     panelHtml.includes(`Installed fittings · 4 cargo pods · ${escHtml(armor.materialName)} · ${escHtml(shield.name)}`),
    `ShipStatusPanel Class ${tier} displays ${armor.materialName} and ${shield.name} in cards and hull caption`,
   );
  }
 }

 // 4. UpgradeComparison across Class 0->1 .. 4->5 transitions for armor & shielding
 for(let level=0;level<5;level++){
  const curArmor=armorAppearance(level);
  const nextArmor=armorAppearance(level+1);
  const armorUpgrade=render(
   <UpgradeComparison
    kind="armor"
    level={level}
    current={level>0?{name:curArmor.materialName,mass:level*4,buy:level*1500,armor:(level+1)*250}:undefined}
    next={{name:nextArmor.materialName,mass:(level+1)*4,buy:(level+1)*1500,armor:(level+2)*250}}
   />,
  );
  check(
   armorUpgrade.includes('<dt>Plating</dt>')&&
    armorUpgrade.includes(`${curArmor.materialName} → <strong>${nextArmor.materialName}</strong>`)&&
    armorUpgrade.includes('<dt>Hull coverage</dt>')&&
    armorUpgrade.includes(`${level*20}% → <strong>${(level+1)*20}%</strong>`),
   `UpgradeComparison armor ${level}->${level+1} shows ${curArmor.materialName} -> ${nextArmor.materialName} and coverage`,
  );

  const curShield=shieldAppearance(level);
  const nextShield=shieldAppearance(level+1);
  const shieldUpgrade=render(
   <UpgradeComparison
    kind="shielding"
    level={level}
    current={level>0?{name:curShield.name,mass:level*3,buy:level*2000,shield:level*500}:undefined}
    next={{name:nextShield.name,mass:(level+1)*3,buy:(level+1)*2000,shield:(level+1)*500}}
   />,
  );
  check(
   shieldUpgrade.includes('<dt>Field type</dt>')&&
    shieldUpgrade.includes(`${curShield.name} → <strong>${nextShield.name}</strong>`)&&
    !shieldUpgrade.includes('<dt>Plating</dt>'),
   `UpgradeComparison shielding ${level}->${level+1} shows ${curShield.name} -> ${nextShield.name}`,
  );
 }
 check(
  render(<UpgradeComparison kind="armor" level={5} next={undefined}/>)==='',
  'UpgradeComparison renders nothing at max Class 5',
 );

 // 5. CSS & Starport Ship Configuration copy checks
 const css=fs.readFileSync(new URL('./styles/onboard-guide.css',import.meta.url),'utf8');
 check(
  css.includes('var(--shield-primary')&&
   css.includes('var(--shield-secondary')&&
   css.includes('var(--armor-accent')&&
   css.includes('[data-shield-class="5"]')&&
   css.includes('@media(prefers-reduced-motion:reduce)'),
  'onboard-guide.css consumes Class 1-5 shield/armor CSS variables while preserving reduced-motion rules',
 );

 const gameUi=fs.readFileSync(new URL('./GameInterface.tsx',import.meta.url),'utf8');
 check(
  !gameUi.includes('Tactical ceramic')&&
   gameUi.includes('Base hull skin: 0% plated')&&
   gameUi.includes('Unshielded hull envelope')&&
   gameUi.includes('armorAppearance(mod.curLvl).materialName')&&
   gameUi.includes('shieldAppearance(mod.curLvl).architecture'),
  'GameInterface Buy/Sell outfitting cards replace legacy Tactical ceramic copy with Class 0-5 material & shield architecture',
 );

 return {passed,failed:0,results};
}
