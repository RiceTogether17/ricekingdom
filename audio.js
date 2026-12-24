// Sound effects made from filtered noise and falling tones, so the game keeps
// working offline with no sound files. A sword swish is a sweep of filtered
// noise; a hit is a short falling thump with a crack on top; a stomp is a big
// drum. Every sound ends by itself within a few seconds.

// One second of white noise, shared by every effect.
export function noiseBuffer(ac, seconds = 1) {
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 1234567;
  for (let i = 0; i < length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buffer;
}

// Exponential ramps cannot reach zero, so every envelope ends at this level.
const QUIET = 0.0001;

export function effects(ac, out) {
  const noise = noiseBuffer(ac);
  function envelope(at, vol, attack, decay) {
    const g = ac.createGain();
    g.gain.setValueAtTime(QUIET, at);
    g.gain.exponentialRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(QUIET, at + attack + decay);
    g.connect(out);
    return g;
  }
  // Filtered noise whose centre slides from one pitch to another.
  function sweep(at, decay, from, to, vol, type = "bandpass", q = 1.2) {
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter();
    src.buffer = noise;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + decay);
    src.connect(filter).connect(envelope(at, vol, 0.008, decay));
    src.start(at, Math.random() * 0.5);
    src.stop(at + decay + 0.05);
  }
  // A tone that falls in pitch: the body of a drum or a hit.
  function thump(at, from, to, decay, vol, type = "sine") {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + decay);
    o.connect(envelope(at, vol, 0.005, decay));
    o.start(at);
    o.stop(at + decay + 0.05);
  }
  function ring(at, partials, decay, vol) {
    for (const [hz, share] of partials) {
      const o = ac.createOscillator();
      o.frequency.value = hz;
      o.connect(envelope(at, vol * share, 0.006, decay * (1.2 - share * 0.4)));
      o.start(at);
      o.stop(at + decay * 1.2 + 0.05);
    }
  }
  const now = () => ac.currentTime + 0.005;
  const play = {
    // A taiko-style drum: a deep falling tone and a soft slap of noise.
    drum(at = now(), vol = 0.5, size = 1) {
      thump(at, 120 / size, 46 / size, 0.42 * size, vol);
      sweep(at, 0.07, 420, 180, vol * 0.45, "lowpass", 0.7);
    },
    swing(kind = "light") {
      const at = now();
      if (kind === "heavy") {
        sweep(at, 0.34, 1300, 260, 0.26);
        thump(at + 0.04, 180, 70, 0.22, 0.12, "triangle");
      } else if (kind === "finish") sweep(at, 0.22, 2600, 700, 0.22);
      else if (kind === "sweep") sweep(at, 0.18, 1800, 3000, 0.18);
      else sweep(at, 0.13, 2900, 1100, 0.17);
    },
    hit() {
      const at = now();
      thump(at, 170, 52, 0.2, 0.38);
      sweep(at, 0.06, 4200, 2400, 0.2, "highpass", 0.6);
    },
    block() {
      const at = now();
      ring(at, [[910, 1], [1377, 0.6], [2240, 0.3]], 0.32, 0.09);
      sweep(at, 0.05, 3800, 2600, 0.14, "highpass", 0.7);
    },
    hurt() {
      const at = now();
      thump(at, 230, 95, 0.24, 0.3, "triangle");
      sweep(at, 0.12, 900, 300, 0.14, "lowpass", 0.8);
    },
    stomp() {
      const at = now();
      play.drum(at, 0.6, 1.4);
      sweep(at, 0.55, 260, 70, 0.3, "lowpass", 0.6);
    },
    dodge() {
      sweep(now(), 0.17, 700, 2600, 0.16);
    },
    jump() {
      sweep(now(), 0.12, 500, 1300, 0.1);
    },
    // A deep gong under a boss's name card.
    gong(at = now()) {
      play.drum(at, 0.55, 1.6);
      ring(at, [[98, 1], [196.7, 0.55], [262, 0.4], [349, 0.25], [523, 0.12]], 2.6, 0.08);
    },
  };
  return play;
}
