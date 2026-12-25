// Runs on the audio thread, independent of synchronous camera inference.
// Only a short rolling onset buffer is retained between utterances.
class WorkoutMic extends AudioWorkletProcessor {
  constructor(){
    super();
    this.pre=[];
    this.turn=null;
    this.loud=0;
    this.quiet=0;
    this.floor=.002;
  }
  process(inputs){
    const samples=inputs[0]?.[0];
    if(!samples)return true;
    let sum=0;
    for(const v of samples)sum+=v*v;
    const level=Math.sqrt(sum/samples.length);
    const voiced=level>Math.max(.011,this.floor*3);
    const seconds=samples.length/sampleRate;
    if(!this.turn){
      if(!voiced)this.floor+=.01*(level-this.floor);
      this.pre.push(samples.slice());
      if(this.pre.length*seconds>.19)this.pre.shift();
      this.loud=voiced?this.loud+seconds:Math.max(0,this.loud-2*seconds);
      if(this.loud>=.04){
        this.port.postMessage("onset");
        this.turn=this.pre;
        this.pre=[];
        this.quiet=0;
        this.loud=0;
      }
    }else{
      this.turn.push(samples.slice());
      this.quiet=voiced?0:this.quiet+seconds;
      if(this.turn.length*seconds>10){
        this.port.postMessage("timeout");
        return false;
      }
      if(this.quiet>.55){
        const pcm=new Int16Array(this.turn.length*samples.length);
        let i=0;
        for(const block of this.turn)for(const v of block)pcm[i++]=Math.max(-1,Math.min(1,v))*32767;
        this.port.postMessage(pcm,[pcm.buffer]);
        this.turn=null;
      }
    }
    return true;
  }
}
registerProcessor("workout-mic",WorkoutMic);
