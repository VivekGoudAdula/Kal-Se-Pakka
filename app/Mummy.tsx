import { useEffect, useRef } from "react";

export type Speech = {buffer:AudioBuffer; clock:AudioContext; start:number};

export default function Mummy({care,speech}:{care:boolean; speech:Speech|null}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const face=canvas.current!.getContext("2d");
    if (!face) return;
    const image=new Image();
    let frame=0, jaw=0;
    // The atlas pairs each resting portrait with its own speaking pose.
    const row=care?627:0;
    const lip=care?361:346;
    const patch=document.createElement("canvas");
    patch.width=200;patch.height=154;
    const mouth=patch.getContext("2d")!;
    image.onload=()=>{
      mouth.drawImage(image,627+240,row+lip-48,200,154,0,0,200,154);
      mouth.globalCompositeOperation="destination-in";
      const feather=mouth.createRadialGradient(100,74,65,100,74,94);
      feather.addColorStop(0,"black");
      feather.addColorStop(1,"transparent");
      mouth.fillStyle=feather;
      mouth.fillRect(0,0,200,154);
      draw();
    };
    function draw(){
      face!.drawImage(image,0,row,627,627,0,0,627,627);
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
      if(from<samples.length) frame=requestAnimationFrame(draw);
    }
    image.src="/mummy-atlas.png";
    return ()=>{image.onload=null;cancelAnimationFrame(frame)};
  },[care,speech]);
  return <canvas ref={canvas} width="627" height="627" role="img"
    aria-label={care?"Mummy looking concerned":"Mummy in a teal sari with a knowing smile"}/>;
}
