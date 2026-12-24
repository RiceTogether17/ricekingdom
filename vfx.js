// Particle effects built with three.quarks: a sword trail that follows the
// tip of Riku's blade, braziers burning round the shrine court, a golden
// swirl for the Golden Rice Storm and green motes for Giri's ward and the
// Jade Seal. All systems share one batched renderer, so they cost a handful
// of draw calls. Counts drop on Low graphics and with reduced motion.
import * as T from "three";
import {
  BatchedRenderer,
  ParticleSystem,
  RenderMode,
  ConstantValue,
  IntervalValue,
  ConstantColor,
  ColorRange,
  ColorOverLife,
  SizeOverLife,
  WidthOverLength,
  ApplyForce,
  OrbitOverLife,
  Gradient,
  PiecewiseBezier,
  Bezier,
  ConeEmitter,
  PointEmitter,
  SphereEmitter,
  CircleEmitter,
  Vector3,
  Vector4,
} from "three.quarks";
import { glowMap } from "./atmosphere.js";
import { pick } from "./quality.js";
import { group, tube, box, batch } from "./models.js";
import { BRAZIERS } from "./layout.js";


const fade = (keys) => new Gradient(keys.map(([r, g, b, t]) => [new Vector3(r, g, b), t]), [[0, 0], [1, 0.12], [0.85, 0.6], [0, 1]]);
const shrink = (a = 1, b = 0.9, c = 0.5, d = 0) => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);

export function vfx(scene, rikuRoot, reduced) {
  const particles = new BatchedRenderer();
  scene.add(particles);
  const glow = new T.MeshBasicMaterial({
    map: glowMap(),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const systems = [];
  function system(params, parent, behaviours = []) {
    const ps = new ParticleSystem({ worldSpace: true, material: glow, renderOrder: 3, ...params });
    behaviours.forEach((b) => ps.addBehavior(b));
    parent.add(ps.emitter);
    particles.addSystem(ps);
    systems.push(ps);
    return ps;
  }

  // Sword trail: one trail particle rides the blade tip for each cut.
  const tipFrame = new T.Group();
  rikuRoot.add(tipFrame);
  const tip = new T.Group();
  tip.position.set(0, 0, 1.96);
  tipFrame.add(tip);
  const trailMaterial = new T.MeshBasicMaterial({
    map: glowMap(),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
  const trail = system(
    {
      duration: 1,
      looping: false,
      startLife: new ConstantValue(0.32),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.95),
      startColor: new ConstantColor(new Vector4(1, 0.9, 0.55, 0.9)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      shape: new PointEmitter(),
      material: trailMaterial,
      renderMode: RenderMode.Trail,
      rendererEmitterSettings: { startLength: new ConstantValue(pick(10, 16, 22)), followLocalOrigin: true },
    },
    tip,
    [new WidthOverLength(shrink(1, 0.85, 0.35, 0)), new ColorOverLife(fade([[1, 0.95, 0.7, 0], [1, 0.7, 0.25, 1]]))],
  );
  trail.pause();

  // Braziers: a stone bowl on a short post with a flame and drifting embers.
  // All four stands are merged, so they cost one draw call per colour.
  const stands = group(scene);
  for (const [x, z] of BRAZIERS) {
    tube(stands, 0x5d5a55, x, 0.32, z, 0.12, 0.64, 0.17, 10);
    tube(stands, 0x6b675f, x, 0.72, z, 0.36, 0.18, 0.24, 14);
    tube(stands, 0x2a2523, x, 0.8, z, 0.3, 0.04, 0.3, 14);
    box(stands, 0x4a4743, x, 0.03, z, 0.5, 0.06, 0.5);
  }
  batch(stands);
  const flames = [stands];
  for (const [x, z] of BRAZIERS) {
    const stand = group(scene, x, 0, z);
    const flame = system(
      {
        duration: 1,
        looping: true,
        prewarm: true,
        startLife: new IntervalValue(0.35, 0.65),
        startSpeed: new IntervalValue(0.8, 1.3),
        startSize: new IntervalValue(0.38, 0.62),
        startColor: new ConstantColor(new Vector4(1, 0.66, 0.24, 1)),
        emissionOverTime: new ConstantValue(reduced ? 14 : pick(24, 36, 50)),
        shape: new ConeEmitter({ radius: 0.16, angle: 0.12 }),
        renderMode: RenderMode.BillBoard,
      },
      stand,
      [
        new ColorOverLife(fade([[1, 0.85, 0.4, 0], [1, 0.4, 0.08, 0.5], [0.55, 0.08, 0.02, 1]])),
        new SizeOverLife(shrink(1, 0.85, 0.45, 0)),
      ],
    );
    flame.emitter.position.y = 0.84;
    flame.emitter.rotation.x = -Math.PI / 2;
    const embers = system(
      {
        duration: 1,
        looping: true,
        prewarm: true,
        startLife: new IntervalValue(1.2, 2.2),
        startSpeed: new IntervalValue(0.35, 0.8),
        startSize: new IntervalValue(0.12, 0.2),
        startColor: new ConstantColor(new Vector4(1, 0.72, 0.3, 1)),
        emissionOverTime: new ConstantValue(reduced ? 0 : pick(2, 4, 6)),
        shape: new ConeEmitter({ radius: 0.15, angle: 0.5 }),
        renderMode: RenderMode.BillBoard,
      },
      stand,
      [new ColorOverLife(fade([[1, 0.8, 0.35, 0], [1, 0.35, 0.05, 1]])), new ApplyForce(new Vector3(0.25, 0, 0.1), new ConstantValue(0.2))],
    );
    embers.emitter.position.y = 0.95;
    embers.emitter.rotation.x = -Math.PI / 2;
  }

  // Golden Rice Storm: a ring of gold sparks that spirals out from Riku.
  const stormAnchor = group(scene);
  const storm = system(
    {
      duration: 1,
      looping: false,
      startLife: new IntervalValue(0.9, 1.4),
      startSpeed: new IntervalValue(2.4, 3.8),
      startSize: new IntervalValue(0.4, 0.75),
      startColor: new ColorRange(new Vector4(1, 0.85, 0.35, 1), new Vector4(1, 0.97, 0.7, 1)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(reduced ? 18 : pick(40, 70, 110)), cycle: 1, interval: 0.01, probability: 1 }],
      shape: new CircleEmitter({ radius: 0.9, thickness: 0.5 }),
      renderMode: RenderMode.BillBoard,
      // Local space, so the swirl turns round Riku rather than the world centre.
      worldSpace: false,
    },
    stormAnchor,
    [
      new OrbitOverLife(new ConstantValue(reduced ? 0 : 3.2), new Vector3(0, 0, 1)),
      // Local z points up here, so this lifts the swirl as it spreads.
      new ApplyForce(new Vector3(0, 0, 1), new ConstantValue(1.6)),
      new ColorOverLife(fade([[1, 0.95, 0.6, 0], [1, 0.7, 0.2, 1]])),
      new SizeOverLife(shrink(1, 0.9, 0.6, 0)),
    ],
  );
  storm.emitter.rotation.x = -Math.PI / 2;
  storm.pause();

  // Green motes: Giri's bamboo ward round Riku, and the Jade Seal.
  const motes = (count, radius) =>
    system(
      {
        duration: 1,
        looping: true,
        startLife: new IntervalValue(0.8, 1.4),
        startSpeed: new IntervalValue(0.25, 0.55),
        startSize: new IntervalValue(0.2, 0.36),
        startColor: new ColorRange(new Vector4(0.45, 1, 0.72, 1), new Vector4(0.75, 1, 0.85, 1)),
        emissionOverTime: new ConstantValue(reduced ? count / 3 : count),
        shape: new CircleEmitter({ radius, thickness: 0.2 }),
        renderMode: RenderMode.BillBoard,
      },
      group(scene),
      [new ColorOverLife(fade([[0.6, 1, 0.8, 0], [0.3, 0.9, 0.6, 1]])), new ApplyForce(new Vector3(0, 1, 0), new ConstantValue(0.35))],
    );
  const ward = motes(pick(10, 16, 24), 0.75);
  ward.emitter.rotation.x = -Math.PI / 2;
  const sealMotes = motes(pick(5, 8, 12), 0.5);
  sealMotes.emitter.rotation.x = -Math.PI / 2;

  let lastStrike = null;
  return {
    systems,
    update(dt, { blade, strike, title, arena, wardOn, wardAt, sealAt, stormAt }) {
      // The trail follows the blade's own swing.
      tipFrame.position.copy(blade.position);
      tipFrame.rotation.copy(blade.rotation);
      if (strike && strike !== lastStrike && strike.kind !== "storm") trail.restart();
      if (strike && strike !== lastStrike && strike.kind === "storm") {
        stormAnchor.position.set(stormAt.x, 0.5, stormAt.z);
        storm.restart();
      }
      lastStrike = strike;
      for (const s of flames) s.visible = !title;
      ward.emitter.parent.position.set(wardAt.x, 0.05, wardAt.z);
      ward.emitter.visible = wardOn;
      if (wardOn) ward.play(); else ward.pause();
      if (sealAt) {
        sealMotes.emitter.parent.position.set(sealAt.x, 0.55, sealAt.z);
        sealMotes.play();
      } else sealMotes.pause();
      particles.update(Math.min(dt, 1 / 20));
    },
  };
}
