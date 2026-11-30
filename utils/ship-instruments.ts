const ratio=(n:number,max:number)=>Math.max(0,Math.min(1,Number.isFinite(n)&&max>0?n/max:0));
export function shipInstrumentState(input:{hull:number;armor:number;armorClass:number;shields:number;shieldClass:number;raised:boolean;sensors:number;fuel:number}){
 const armorClass=Math.max(0,Math.min(5,Math.trunc(input.armorClass)||0));
 const shieldClass=Math.max(0,Math.min(5,Math.trunc(input.shieldClass)||0));
 return {hull:ratio(input.hull,250),armor:ratio(input.armor,250*(armorClass+1)),sensors:ratio(input.sensors,100),
  shieldCharge:ratio(input.shields,shieldClass*500),shieldState:shieldClass===0?'not-installed':input.shields<=0?'depleted':input.raised?'raised':'standby',
  fuelState:input.fuel<=0?'empty':input.fuel<5?'low':'available',armorClass,shieldClass};
}
