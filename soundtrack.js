import { effects, noiseBuffer } from "./audio.js";

// Drum beats in each bar of eight notes: 2 is a big drum, 1 a small one.
// Fights get a driving taiko rhythm, the shrine a slow heavy one, the village none.
export const drums = {
  village: [0, 0, 0, 0, 0, 0, 0, 0],
  combat: [2, 0, 1, 0, 2, 1, 0, 1],
  shrine: [2, 0, 0, 0, 1, 0, 0, 0],
};

// A miniature lantern-village score, voiced procedurally so offline play never
// downloads a track. Sparse notes leave combat warning sounds distinct.
export function soundtrack(ac){
  const bus=ac.createGain();bus.gain.value=.78;bus.connect(ac.destination);
  const sfx=effects(ac,bus);
  let next=0,index=0,scene="village",silent=null,night=null;
  // A quiet night bed: crickets high up and a soft wind low down, from one
  // looping noise buffer. Built once, on the first moment of play.
  function ambience(){
    const src=ac.createBufferSource();src.buffer=noiseBuffer(ac,2);src.loop=true;
    const crickets=ac.createBiquadFilter();crickets.type="bandpass";crickets.frequency.value=5200;crickets.Q.value=9;
    const chirp=ac.createGain();chirp.gain.value=.0;
    const lfo=ac.createOscillator();lfo.frequency.value=13;const depth=ac.createGain();depth.gain.value=.014;
    lfo.connect(depth).connect(chirp.gain);
    const wind=ac.createBiquadFilter();wind.type="lowpass";wind.frequency.value=320;
    const breeze=ac.createGain();breeze.gain.value=.03;
    src.connect(crickets).connect(chirp).connect(bus);
    src.connect(wind).connect(breeze).connect(bus);
    src.start();lfo.start();
    return {src,lfo};
  }
  const scales={village:[293.66,440,493.88,587.33,440,329.63,0,392],combat:[146.83,220,293.66,0,196,220,0,293.66],shrine:[196,293.66,392,440,0,293.66,261.63,0]};
  function note(hz,at,vol,decay,type="sine"){
    if(!hz)return;
    const o=ac.createOscillator(),v=ac.createGain();
    o.type=type;o.frequency.value=hz;v.gain.setValueAtTime(.0001,at);
    v.gain.exponentialRampToValueAtTime(vol,at+.017);
    v.gain.exponentialRampToValueAtTime(.0001,at+decay);
    o.connect(v).connect(bus);o.start(at);o.stop(at+decay+.01);
  }
  function tick(mode,active,muted){
    const quiet=muted||mode==="pause"||mode==="lost";
    if(quiet!==silent){silent=quiet;bus.gain.setTargetAtTime(quiet?0:.78,ac.currentTime,.03);}
    if(muted||mode!=="play"){next=0;return;}
    if(!night)night=ambience();
    if(scene!==active){scene=active;index=0;next=0;}
    const now=ac.currentTime;
    if(next<now)next=now+.045;
    if(next>now+.18)return;
    const interval=scene==="combat"?.53:.86, notes=scales[scene]||scales.village;
    note(notes[index%notes.length],next,.024,scene==="combat"?.28:.82);
    if(index%4===0)note(notes[0]/2,next,.019,1.35);
    const beat=(drums[scene]||drums.village)[index%8];
    if(beat)sfx.drum(next,beat===2?.2:.11,beat===2?1.15:.8);
    index++;next+=interval;
  }
  return {bus,tick,sfx};
}
