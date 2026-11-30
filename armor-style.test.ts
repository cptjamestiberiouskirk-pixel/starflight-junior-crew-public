import {armorAppearance,armorCompositeLayer,tacticalArmorCanvas} from './utils/armor-style';
export function runArmorStyleTests(){
 let passed=0,failed=0;const results:string[]=[];
 const check=(ok:boolean,name:string)=>{ok?passed++:failed++;results.push(`${ok?'PASS':'FAIL'} ${name}`);};
 const styles=[0,1,2,3,4,5].map(armorAppearance);
 check(styles.map(s=>s.coveragePercent).join(',')==='0,20,40,60,80,100','Purchased tiers retain twenty-percent progression');
 check(new Set(styles.slice(1).map(s=>s.accent)).size===5,'All five tiers have distinct accents');
 check(new Set(styles.slice(1).map(s=>s.materialName)).size===5,'All five tiers expose canonical Starflight armor material names');
 for(let i=1;i<5;i++)check(styles[i+1].glow>styles[i].glow&&styles[i+1].tintOpacity>styles[i].tintOpacity,'Higher class has stronger restrained visual treatment');
 for(const input of [NaN,Infinity,-1])check(armorAppearance(input).tier===0,'Invalid class cannot request unpurchased visual armor');
 check(armorAppearance(99).tier===5&&armorAppearance(2.9).tier===2,'Out-of-range tiers bounded');
 check(tacticalArmorCanvas(null,5)===null,'Unavailable tactical art never falls back to fabricated coverage');
 // Verify zero-churn Tripo armor composite preserves fitted hardware/shadows and unmasked hull
 const bare=Uint8ClampedArray.from([230,235,240,255, 230,235,240,255, 230,235,240,255]);
 const fitted=Uint8ClampedArray.from([230,235,240,255, 45,55,70,255, 230,235,240,255]);
 const armor=Uint8ClampedArray.from([210,175,65,255, 210,175,65,255, 0,0,0,0]);
 const comp=armorCompositeLayer(fitted,bare,armor,5);
 check(comp[0]===210&&comp[1]===175&&comp[2]===65&&comp[3]===255,'Unoccluded hull skin receives Tripo-Blender RGBA armor pixels');
 check(comp[7]===0,'Pixels occluded by fitted cargo pods or weapons stay untouched');
 check(comp[11]===0,'Pixels outside the approved coverage mask stay transparent');
 check(armorCompositeLayer(fitted,bare,armor,0).every(v=>v===0),'Class 0 writes no composite armor layer');
 return {passed,failed,results};
}
