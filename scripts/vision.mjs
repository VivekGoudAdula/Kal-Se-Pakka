import {copyFile,mkdir,readdir} from "node:fs/promises";
const source="node_modules/@mediapipe/tasks-vision/wasm";
await mkdir("public/vision",{recursive:true});
for(const name of await readdir(source)){
  if(name.startsWith("vision_wasm_")) await copyFile(source+"/"+name,"public/vision/"+name);
}
