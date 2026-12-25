// Capture a single turn. Never send a silent timeout or a truncated sentence.
export function listen(ctx: AudioContext, stream: MediaStream, signal: AbortSignal,
  meter: (value:number)=>void, finish: (fn:()=>void)=>void) {
  return new Promise<{audio:Blob;end:number}>((resolve,reject)=>{
    const input = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    input.connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    let end = 0, voiced = 0, stopped = false;
    const start = performance.now();
    let failure = "";
    function stop(reason = "") {
      if (stopped) return;
      stopped = true;
      failure = reason;
      clearInterval(timer);
      input.disconnect();
      if (recorder.state !== "inactive") recorder.stop();
      stream.getTracks().forEach(t=>t.enabled=false);
    }
    const abort = ()=>stop("Stopped");
    recorder.ondataavailable = e=>chunks.push(e.data);
    recorder.onerror = ()=>stop("Microphone interrupted.");
    recorder.onstop = ()=>{
      signal.removeEventListener("abort",abort);
      if (!stopped) stop("Microphone disconnected.");
      const audio = new Blob(chunks,{type:recorder.mimeType});
      if (failure || !audio.size) reject(Error(failure || "Empty recording."));
      else resolve({audio,end:end || performance.now()});
    };
    stream.getAudioTracks().forEach(t=>t.enabled=true);
    recorder.start();
    const timer = window.setInterval(()=>{
      analyser.getFloatTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum+=v*v;
      const level = Math.sqrt(sum/data.length);
      meter(Math.min(1,level*14));
      const now = performance.now();
      if (level>0.014) { end=now; voiced++; }
      if (voiced>=4 && now-end>620) stop();
      else if (now-start>12000) stop(voiced<4?"No speech detected. Try closer to the mic.":"Try a shorter phrase in a quiet room.");
    },40);
    finish(()=>{end=performance.now();stop()});
    signal.addEventListener("abort",abort,{once:true});
  });
}
