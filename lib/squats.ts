export type Point={x:number;y:number;visibility?:number};
export type Sample={rest?:boolean;moving?:boolean;peak?:boolean;angle:number;height:number;depth:number;side:number};
export function measure(points:Point[],width:number,height:number,locked?:number):Sample|null{
  const visible=(p:Point)=>p && (p.visibility??0)>=.6 && p.x>.015 && p.x<.985 && p.y>.015 && p.y<.985;
  const sides=locked===undefined?[0,1]:[locked];
  let best:Sample|null=null, score=0;
  for(const side of sides){
    const joints=[11,23,25,27].map(i=>points[i+side]);
    if(!joints.every(visible))continue;
    const confidence=Math.min(...joints.map(p=>p.visibility!));
    if(confidence<=score) continue;
    const [shoulder,hip,knee,ankle]=joints.map(p=>({x:p.x*width,y:p.y*height}));
    const dx=hip.x-knee.x,dy=hip.y-knee.y;
    const ax=ankle.x-knee.x,ay=ankle.y-knee.y;
    const thigh=Math.hypot(dx,dy),shin=Math.hypot(ax,ay);
    if(Math.min(thigh,shin)<height*.075 || shoulder.y>=hip.y || ay<=0)continue;
    const angle=Math.acos(Math.max(-1,Math.min(1,(dx*ax+dy*ay)/(thigh*shin))))*180/Math.PI;
    best={angle,height:(ankle.y-hip.y)/(thigh+shin),depth:-dy/thigh,side};
    score=confidence;
  }
  return best;
}

export class Setup {
  progress=0;
  private anchor?:Point;
  private since=0;
  private last=0;
  ready(sample:Sample|null,points:Point[],now:number){
    this.progress=0;
    if(!sample || !(sample.rest??(sample.angle>=158 && sample.height>.86))){
      this.anchor=undefined;
      return false;
    }
    const hip=points[23+sample.side];
    if(!this.anchor || now-this.last>500 ||
      Math.hypot(hip.x-this.anchor.x,hip.y-this.anchor.y)>.045){
      this.anchor=hip;
      this.since=now;
    }
    this.last=now;
    this.progress=Math.min(1,(now-this.since)/1500);
    return this.progress===1;
  }
}

export class Counter{
  full=0;
  half=0;
  side?:number;
  private ready=false;
  private down=false;
  private deep=false;
  private last=-1;
  private since=-1;
  private bottom=-1;
  private start=-1;
  private standingHeight=1;
  private reset(){
    this.ready=this.down=this.deep=false;
    this.side=undefined;
    this.since=this.bottom=this.start=-1;
  }
  update(s:Sample|null,now:number){
    if(this.last>=0 && now-this.last>500)this.reset();
    this.last=now;
    if(!s || !Number.isFinite(s.angle) || (this.side!==undefined && this.side!==s.side)){
      this.reset();
      return "Show shoulder to ankle";
    }
    const standing=s.angle>=158 && s.height>.86;
    if(!this.ready){
      if(!standing){this.since=-1;return "Stand tall to begin"}
      if(this.since<0)this.since=now;
      if(now-this.since<350)return "Hold still";
      this.standingHeight=s.height;
      this.side=s.side;
      this.ready=true;
      this.since=-1;
    }
    if(!this.down){
      if(s.angle<145 && s.height<this.standingHeight-.055){
        if(this.start<0)this.start=now;
        if(now-this.start>=90)this.down=true;
      }else this.start=-1;
      if(!this.down)return "Ready";
    }
    // Near-horizontal thigh and flexed knee must coincide for multiple frames.
    if(s.angle<=110 && s.depth<=.18 && s.height<this.standingHeight-.23){
      if(this.bottom<0)this.bottom=now;
      if(now-this.bottom>=65)this.deep=true;
    }else this.bottom=-1;
    if(standing){
      if(this.since<0)this.since=now;
      if(now-this.since>=150){
        const valid=now-this.start>=450;
        const full=this.deep;
        this.down=this.deep=false;
        this.start=this.since=this.bottom=-1;
        if(!valid)return "Ready";
        if(full)this.full++;else this.half++;
        return full?"Full squat!":"Half squat · not counted";
      }
    }else this.since=-1;
    return this.deep?"Depth reached":"Tracking squat";
  }
}
