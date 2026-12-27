import type {Point,Sample} from "./squats";

export const moves={
  Squats:"Stand sideways. Keep shoulder to ankle visible. Bend your knees and return to standing.",
  "Push-ups":"Side view, camera near the floor. Fit hands to feet. Start in a straight-arm plank, lower and press back up.",
  "Arm curls":"Stand sideways with arms down. Keep elbows near your sides. Curl toward your shoulders and lower.",
  "Knee lifts":"Face forward. Lift one knee toward hip height and lower. Each side counts as one rep.",
  "Lateral raises":"Face forward, arms down. Raise both arms out to shoulder height and lower. Keep hands in frame.",
  "Overhead reaches":"Face forward, arms down. Reach both hands overhead and lower. Leave room above your head."
};
export type Move=keyof typeof moves;
type P={x:number;y:number};
function angle(a:P,b:P,c:P){
  const x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,v=c.y-b.y;
  return Math.atan2(Math.abs(x*v-y*u),x*u+y*v)*180/Math.PI;
}
export function motion(move:Move,points:Point[],w:number,h:number,locked?:number):Sample|null{
  const seen=(i:number)=>{
    const p=points[i];
    return p && (p.visibility??0)>=.6 && p.x>.01 && p.x<.99 && p.y>.01 && p.y<.99;
  };
  const at=(i:number)=>({x:points[i].x*w,y:points[i].y*h});
  const push=move==="Push-ups",curl=move==="Arm curls",knees=move==="Knee lifts";
  const ids=push?[11,13,15,23,25,27]:knees?[11,23,25,27]:[11,13,15,23];
  const sides=[0,1].filter(s=>ids.every(i=>seen(i+s)));
  if(push||curl){
    sides.sort((a,b)=>Math.min(...ids.map(i=>points[i+b].visibility!))-Math.min(...ids.map(i=>points[i+a].visibility!)));
    for(const side of sides){
      if(locked!==undefined && side!==locked)continue;
      const [s,e,r,p,k,f]=ids.map(i=>at(i+side));
      const size=Math.hypot(s.x-p.x,s.y-p.y);
      if(size<.07*h || Math.min(Math.hypot(s.x-e.x,s.y-e.y),Math.hypot(e.x-r.x,e.y-r.y))<size*.22)continue;
      if(push){
        if(Math.abs(s.x-f.x)<size*1.5 || Math.abs(s.y-f.y)>.65*Math.abs(s.x-f.x) ||
          angle(s,p,f)<150 || angle(p,k,f)<150 || r.y<s.y+size*.22)continue;
      }else if(p.y-s.y<size*.8 || angle(e,s,p)>40)continue;
      const a=angle(s,e,r);
      return {side,angle:a,height:1,depth:0,rest:a>=153,moving:a<135,peak:a<=(push?105:65)};
    }
    return null;
  }
  if(sides.length!==2)return null;
  const values=sides.map(side=>{
    const [s,b,c,d]=ids.map(i=>at(i+side));
    if(knees){
      if(b.y<=s.y || d.y<=c.y)return null;
      return 180-angle(s,b,c);
    }
    if(d.y<=s.y || angle(s,b,c)<135 || Math.hypot(c.x-s.x,c.y-s.y)<(d.y-s.y)*.55)return null;
    return angle(d,s,c);
  });
  if(values.some(a=>a===null))return null;
  const [a,b]=values as number[];
  const low=Math.min(a,b),high=Math.max(a,b);
  const target=knees?70:move==="Lateral raises"?78:150;
  return {side:knees&&b>a?1:0,angle:knees?high:low,height:1,depth:0,
    rest:high<25,moving:(knees?high:low)>40,peak:knees?high>=target&&low<30:low>=target};
}

export class MotionCounter{
  full=0; half=0; side?:number;
  private phase:"setup"|"ready"|"moving"="setup";
  private last=-1;
  private start=0;
  private top=-1;
  private rest=-1;
  private reached=false;
  readonly move:Move;
  constructor(move:Move){this.move=move}
  update(s:Sample|null,now:number){
    if(!s||now-this.last>500){
      this.phase="setup";this.side=undefined;this.rest=-1;
    }
    this.last=now;
    if(!s)return "Check position · "+this.move;
    if(!s.rest)this.rest=-1;
    else if(this.rest<0)this.rest=now;
    if(this.phase==="setup"){
      if(!s.rest || now-this.rest<250)return "Hold starting position";
      this.phase="ready";
      if(this.move==="Push-ups"||this.move==="Arm curls")this.side=s.side;
    }
    if(this.phase==="ready"){
      if(!s.moving)return this.move+" · Ready";
      this.phase="moving";this.start=now;this.top=-1;this.reached=false;
    }
    if(!s.peak)this.top=-1;
    else if(this.top<0)this.top=now;
    else if(now-this.top>=55)this.reached=true;
    if(s.rest && now-this.rest>=110){
      this.phase="ready";
      if(now-this.start<340)return "Ready";
      if(this.reached){this.full++;return "Full rep!"}
      this.half++;return "Partial · not counted";
    }
    return this.reached?"Return to start":this.move+" · Tracking";
  }
}

