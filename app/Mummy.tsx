import { useEffect, useRef } from "react";

export type Speech = {buffer:AudioBuffer; clock:AudioContext; start:number};

type Pose="idle"|"greet"|"listen"|"tease"|"care";
export default function Mummy({pose,speech}:{pose:Pose; speech:Speech|null}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const care=pose==="care";
  useEffect(()=>{
    const face=canvas.current!.getContext("2d");
    if (!face) return;
    const image=new Image();
    const gestures=new Image();
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const listen=pose==="listen", tease=pose==="tease";
    const offset=tease?6:0;
    const startTime=performance.now();
    let frame=0, jaw=0, last=0, cancelled=false;
    let blinkAt=1.2+Math.random()*1.7;
    const layer=document.createElement("canvas");
    layer.width=layer.height=627;
    const portrait=layer.getContext("2d")!;
    const head=document.createElement("canvas");
    head.width=head.height=627;
    const moving=head.getContext("2d")!;
    const mask=moving.createRadialGradient(323,234,150,323,234,227);
    mask.addColorStop(0,"black");
    mask.addColorStop(.65,"black");
    mask.addColorStop(1,"transparent");
    // The atlas pairs each resting portrait with its own speaking pose.
    const row=care?627:0;
    const lip=care?361:346;
    const patch=document.createElement("canvas");
    patch.width=200;patch.height=154;
    const mouth=patch.getContext("2d")!;
    // Paint the coach independently of the optional blink and gesture sprites.
    let gesturesReady=false;
    gestures.onload=()=>{gesturesReady=true};
    image.onload=()=>{
      if(cancelled)return;
      face.drawImage(image,0,row,627,627,0,0,627,627);
      mouth.drawImage(image,627+240,row+lip-48,200,154,0,0,200,154);
      mouth.globalCompositeOperation="destination-in";
      const feather=mouth.createRadialGradient(100,74,65,100,74,94);
      feather.addColorStop(0,"black");
      feather.addColorStop(1,"transparent");
      mouth.fillStyle=feather;
      mouth.fillRect(0,0,200,154);
      draw(performance.now());
    };
    image.onerror=()=>{image.onerror=null;if(!cancelled)image.src="/mummy-atlas.png"};
    image.src="/mummy-atlas.webp";
    gestures.src="/mummy-gestures.webp";
    function draw(now:number){
      if(cancelled)return;
      if(!reduced || speech) frame=requestAnimationFrame(draw);
      if(now-last<30 && last)return;
      last=now;
      const t=reduced?0:(now-startTime)/1000;
      const beat=(at:number,width:number)=>Math.exp(-(((t-at)/width)**2));
      const breath=Math.sin(t*1.67);
      const nod=pose==="greet"?beat(.45,.17)+beat(2.15,.19):
        listen?beat(1.05,.22)+.55*beat(1.48,.2)+beat(5,.28):
        care?beat(.72,.35):tease?beat(.8,.18):0;
      const tilt=listen?-.045*beat(1.8,1.6):tease?.05*Math.sin(t*5.4)*beat(1.05,.9):
        care?.028*beat(1.4,1.1):.022*Math.sin(t*2);
      const gesture=gesturesReady&&(listen||tease);
      portrait.drawImage(gesture?gestures:image,gesture?627:0,gesture&&listen?627:row,627,627,0,0,627,627);
      // Cross-fade only the eyelids; leave the gesture and brows intact.
      if(t>blinkAt+.22)blinkAt=t+2.2+Math.random()*3;
      const blink=beat(blinkAt,.075);
      if(gesturesReady&&blink>.01){
        portrait.globalAlpha=Math.min(1,blink*1.5);
        for(const x of [219,341]){
          const y=care?220:218;
          portrait.drawImage(gestures,x,row+y,94,56,x+(listen?6:0),y+(listen?4:0),94,56);
        }
        portrait.globalAlpha=1;
      }
      portrait.save();
      portrait.translate(offset,tease?5:0);
      speak(portrait);
      portrait.restore();
      // Keep the room still. Move the shoulders independently of the head.
      const rise=breath*4;
      face!.drawImage(layer,0,0);
      face!.drawImage(layer,0,405,627,222,0,405,627,227+rise);
      moving.globalCompositeOperation="copy";
      moving.drawImage(layer,0,0);
      moving.globalCompositeOperation="destination-in";
      moving.setTransform(1,0,0,1.28,0,-65);
      moving.fillStyle=mask;
      moving.fillRect(0,0,627,627);
      moving.resetTransform();
      face!.save();
      face!.translate(321+Math.sin(t*1.4)*2,399+rise*.55+nod*10+jaw*3);
      face!.rotate(tilt);
      const lean=1+(listen?.035*beat(1.6,1.4):care?.02*beat(1,.9):0);
      face!.scale(lean,lean);
      face!.drawImage(head,-321,-399);
      face!.restore();
    }
    function speak(face:CanvasRenderingContext2D){
      if (!speech) return;
      const {buffer,clock,start}=speech;
      const samples=buffer.getChannelData(0);
      const from=Math.max(0,Math.floor((clock.currentTime-start)*buffer.sampleRate));
      const to=Math.min(samples.length,from+Math.floor(.035*buffer.sampleRate));
      let power=0;
      for(let i=from;i<to;i++) power+=samples[i]**2;
      const rms=Math.sqrt(power/Math.max(1,to-from));
      const target=Math.min(1,Math.max(0,Math.sqrt(rms*5)-.12));
      jaw+=(target-jaw)*(target>jaw?.55:.32);
      if(jaw>.055){
        // Keep the upper lip fixed while moving the lower lip and chin.
        const scale=.38+.62*jaw;
        face!.globalAlpha=Math.min(1,(jaw-.055)*9);
        face!.drawImage(patch,0,0,200,48,240,lip-48,200,48);
        face!.drawImage(patch,0,48,200,65,240,lip,200,65*scale);
        face!.drawImage(patch,0,113,200,41,240,lip+65*scale,200,41);
        face!.globalAlpha=1;
      }
    }
    return ()=>{cancelled=true;cancelAnimationFrame(frame)};
  },[care,pose,speech]);
  return <canvas ref={canvas} width="627" height="627" role="img"
    data-pose={pose} aria-label={care?"Mummy looking concerned":pose==="listen"?"Mummy cupping her ear":pose==="tease"?"Mummy raising a finger":"Mummy in a teal sari with a knowing smile"}/>;
}
