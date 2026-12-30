// Keep full art bounds outside the gameplay lane and the shrine court.
// Coordinates match quest.js (player north limit -27, east garden limit 12.2).
export function scenicOffset(bounds,kind,side,min=5.65){
 if(kind==='back')return{x:0,z:Math.min(0,-29.2-bounds.max.z)};
 return{x:side<0?Math.min(0,-min-bounds.max.x):Math.max(0,min-bounds.min.x),z:0};
}
