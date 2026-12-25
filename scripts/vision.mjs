import {copyFile,mkdir,readdir} from "node:fs/promises";
const source="node_modules/@mediapipe/tasks-vision/wasm";
await mkdir("public/vision",{recursive:true});
for(const name of await readdir(source)){
  if(name.startsWith("vision_wasm_")) await copyFile(source+"/"+name,"public/vision/"+name);
}
for(const name of ["silero_vad_v5.onnx","vad.worklet.bundle.min.js"]){
  await copyFile("node_modules/@ricky0123/vad-web/dist/"+name,"public/vision/"+name);
}
for(const name of ["ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"]){
  await copyFile("node_modules/onnxruntime-web/dist/"+name,"public/vision/"+name);
}
