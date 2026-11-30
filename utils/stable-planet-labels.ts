import type {LabelBox} from './presentation-polish';
type State={visible:boolean;clearSince:number};
/** Keep each label at its own lower anchor. Crowding suppresses secondary
 * labels instead of teleporting them between alternating offsets each frame. */
export class StablePlanetLabels {
 private states=new Map<string,State>();
 reset(){this.states.clear();}
 place(key:string,anchor:{x:number;y:number},width:number,viewport:{width:number;height:number},occupied:LabelBox[],now:number):LabelBox|null{
  const w=Math.min(width,viewport.width-16),height=20;if(w<=0||viewport.height<36)return null;
  const box={x:Math.max(8,Math.min(viewport.width-w-8,anchor.x-w/2)),y:anchor.y,width:w,height};
  const state=this.states.get(key)??{visible:false,clearSince:now};
  const pad=state.visible?3:9;
  const blocked=box.y<8||box.y+height>viewport.height-8||occupied.some(b=>box.x<b.x+b.width+pad&&box.x+box.width+pad>b.x&&box.y<b.y+b.height+pad&&box.y+box.height+pad>b.y);
  if(blocked){state.visible=false;state.clearSince=now;this.states.set(key,state);return null;}
  if(!state.visible&&this.states.has(key)&&now-state.clearSince<.18)return null;
  state.visible=true;this.states.set(key,state);occupied.push(box);return box;
 }
}
