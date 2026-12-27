// Store only local progress, never any personal data or network telemetry.
const KEY="rice-kingdom-lost-bell-v3";
export function readProgress(storage){
  try{
    const raw=JSON.parse(storage?.getItem(KEY)||"null");
    if(!raw||raw.v!==3)return {record:null,checkpoint:null};
    const record=raw.record&&Number.isFinite(raw.record.seconds)&&raw.record.seconds>=0?
      {seconds:raw.record.seconds,relic:raw.record.relic===true,grains:Math.max(0,Math.min(8,raw.record.grains|0))}:null;
    const c=raw.checkpoint;
    const checkpoint=c&&["lantern","bridge","shrine"].includes(c.stage)&&Array.isArray(c.grains)?
      {stage:c.stage,stars:(c.stars|0)&7,grains:[...new Set(c.grains.filter(n=>Number.isInteger(n)&&n>=0&&n<8))],relic:c.relic===true,support:Math.max(0,Math.min(2,c.support|0)),elapsed:Number.isFinite(c.elapsed)?Math.max(0,c.elapsed):0}:null;
    return {record,checkpoint};
  }catch{return {record:null,checkpoint:null};}
}
export function writeProgress(storage,state){try{storage?.setItem(KEY,JSON.stringify({v:3,...state}));return !!storage;}catch{return false;}}
export function capture(q){
  if(!q.chapter||!q.lanternCheckpoint)return null;
  return {stars:q.stars,stage:q.checkpoint?"shrine":q.bridgeCheckpoint?"bridge":"lantern",grains:[...q.collected],relic:q.relic,support:q.support,elapsed:q.elapsed};
}
export function restore(q,c){
  if(!c)return q;
  q.stars=(c.stars|0)&7;q.lanternCheckpoint=true;q.foes.slice(7,9).forEach(e=>e.hp=0);
  q.collected=new Set(c.grains);q.relic=c.relic;q.support=c.support;q.elapsed=c.elapsed;
  if(c.relic)q.foes.slice(9,11).forEach(e=>e.hp=0);
  q.z=10.8;
  if(c.stage!=="lantern"){q.bridgeCheckpoint=true;q.foes[0].hp=0;q.foes.slice(2,6).forEach(e=>e.hp=0);q.z=-4.13;}
  if(c.stage==="shrine"){q.checkpoint=true;q.foes[6].hp=0;q.z=-17.4;}
  q.giri.z=q.z+1.2;
  return q;
}
export function finish(q,state){
  const run={seconds:Math.round(q.elapsed),relic:q.relic,grains:q.collected.size};
  // Keep the best discovery; tie-break by collection and then completion time.
  const best=state.record;
  if(!best||Number(run.relic)>Number(best.relic)||run.relic===best.relic&&(run.grains>best.grains||run.grains===best.grains&&run.seconds<best.seconds))state.record=run;
  state.checkpoint=null;
  return run;
}
