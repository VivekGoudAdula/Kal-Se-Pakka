import {moves,type Move} from "./moves";
export const descriptions:Record<Move,string>={
  Squats:"Squats. Stand and bend both knees, lower hips like sitting on a chair, stand back up. Legs and glutes.",
  "Push-ups":"Push-ups. Hands on the floor, body in plank, lower chest and push back up.",
  "Arm curls":"Biceps curls. Bend elbows, bring hands toward shoulders, straighten arms.",
  "Knee lifts":"Standing high knees. March in place, raise one knee at a time towards the hip.",
  "Lateral raises":"Side raises. Stand and lift both arms out sideways to shoulder height like wings.",
  "Overhead reaches":"Overhead reaches. Stretch both hands straight up above your head toward the ceiling."
};
export const labels=Object.keys(descriptions) as Move[];
export function closest(vectors:number[][]){
  if(vectors.length!==labels.length+1||!vectors.every(v=>Array.isArray(v)&&v.length===768&&v.every(Number.isFinite)))throw Error("Invalid vectors");
  const [query,...docs]=vectors;
  const ranked=docs.map((v,i)=>({move:labels[i],score:v.reduce((sum,x,j)=>sum+x*query[j],0)})).sort((a,b)=>b.score-a.score);
  return ranked.slice(0,2).map(r=>r.move);
}
