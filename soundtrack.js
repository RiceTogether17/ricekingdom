// A miniature lantern-village score, voiced procedurally so offline play never
// downloads a track. Sparse notes leave combat warning sounds distinct.
export function soundtrack(ac){
  const bus=ac.createGain();bus.gain.value=.78;bus.connect(ac.destination);
  let next=0,index=0,scene="village",silent=null;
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
    if(scene!==active){scene=active;index=0;next=0;}
    const now=ac.currentTime;
    if(next<now)next=now+.045;
    if(next>now+.18)return;
    const interval=scene==="combat"?.53:.86, notes=scales[scene]||scales.village;
    note(notes[index%notes.length],next,.024,scene==="combat"?.28:.82);
    if(index%4===0)note(notes[0]/2,next,.019,1.35);
    index++;next+=interval;
  }
  return {bus,tick};
}
