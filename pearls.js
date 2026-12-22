import * as T from "three";

// Walk the actual sculpt in arc length. Equal steps in UV space would
// stretch kernels through the waist and crowd them at the crown.
export function surfaceSamples(geo, sides, rows, giri) {
  const pos = geo.attributes.position,
    normals = geo.attributes.normal;
  const point = (row, column) => row * (sides + 1) + column;
  const read = (attribute, r, c) =>
    new T.Vector3().fromBufferAttribute(attribute, point(r, c));
  const arc = [0];
  for (let r = 1; r <= rows; r++) {
    const step =
      read(pos, r, 0).distanceTo(read(pos, r - 1, 0)) +
      read(pos, r, sides / 4).distanceTo(read(pos, r - 1, sides / 4));
    arc.push(arc[r - 1] + step * 0.5);
  }
  let seed = giri ? 5281 : 129;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const kernels = [],
    seeds = [];
  for (let h = 0.38; h < arc[rows]; h += 0.068) {
    const row = arc.findIndex((v) => v >= h);
    const x = Math.abs(read(pos, row, sides / 4).x),
      z = Math.abs(read(pos, row, 0).z);
    const count = Math.round((Math.PI * (x + z)) / 0.092);
    const offset = random();
    for (let i = 0; i < count; i++) {
      const a = (i + offset + 0.52 * (random() - 0.5)) / count;
      const col = ((a + 1) % 1) * sides;
      const c = Math.floor(col);
      const f = col - c;
      const height = Math.min(arc[rows], h + 0.036 * (random() - 0.5));
      const r = arc.findIndex((v) => v >= height);
      const t = (height - arc[r - 1]) / (arc[r] - arc[r - 1]);
      function sample(attr) {
        const at = (j) => read(attr, j, c).lerp(read(attr, j, c + 1), f);
        return at(r - 1).lerp(at(r), t);
      }
      const p = sample(pos),
        n = sample(normals).normalize();
      if (p.y < 0.085 || (giri ? p.y > 1.38 : p.y > 1.17 && p.y < 1.47))
        continue;
      if (p.z > 0 && Math.abs(p.x) < 0.3 && p.y < 0.72) continue;
      const nearFace =
        p.z > 0.39 && Math.abs(p.x) < 0.38 && p.y > 0.78 && p.y < 1.23;
      const colour = new T.Color(0xfff8ed);
      if (!giri) colour.lerp(new T.Color(0x884015), soy(p.x, p.y, p.z));
      const shade =
        p.y < 0.23 ? 0.73 : p.y > (giri ? 1.25 : 1.1) && p.y < 1.45 ? 0.81 : 1;
      colour.multiplyScalar(shade * (0.85 + random() * 0.13));
      const rot = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        n,
      );
      const spin = new T.Quaternion().setFromAxisAngle(n, random() * Math.PI);
      rot.premultiply(spin);
      const size = 0.86 + 0.27 * random();
      const scale = new T.Vector3(
        0.071 * size,
        0.044 * size,
        nearFace ? 0.028 : 0.049 * size,
      );
      const m = new T.Matrix4().compose(
        p.clone().addScaledVector(n, -0.004),
        rot,
        scale,
      );
      kernels.push({ m, colour });
      if (giri && !nearFace && random() < 0.105) {
        const m = new T.Matrix4().compose(
          p.clone().addScaledVector(n, 0.037),
          rot,
          new T.Vector3(0.043, 0.019, 0.016),
        );
        seeds.push({
          m,
          colour: new T.Color(random() < 0.6 ? 0x8c451d : 0xb56727),
        });
      }
    }
  }
  return { kernels, seeds };
}

// Same continuous stain across the rice core, raised grains and rear seam.
export function soy(x, y, z) {
  const ripple =
    0.042 * Math.sin(x * 24 + y * 19) + 0.026 * Math.sin(z * 26 - y * 29);
  const patch = (cx, cy, w, h) => 1 - Math.hypot((x - cx) / w, (y - cy) / h);
  const sides = Math.max(
    patch(0.78, 0.81, 0.21, 0.26),
    patch(-0.77, 0.76, 0.24, 0.25),
    patch(-0.5, 0.73, 0.1, 0.115),
    patch(0.67, 0.4, 0.1, 0.17),
  );
  const rear =
    z < 0
      ? Math.max(
          patch(-0.54, 0.74, 0.25, 0.22),
          patch(0.61, 0.79, 0.26, 0.19),
          patch(0.37, 0.58, 0.17, 0.13),
          patch(-0.15, 0.38, 0.36, 0.15),
        )
      : -1;
  const base = (0.33 + 0.084 * Math.sin(8 * x + z * 3) - y) / 0.24;
  const field = Math.max(sides, rear, Math.abs(x) > 0.36 || z < 0 ? base : -1);
  return T.MathUtils.smoothstep(field + ripple * 4, -0.18, 0.16);
}

const shells = new Map();
function shell(tier) {
  if (!shells.has(tier)) {
    // Only the outward hemisphere is visible. Round off the grain tips and
    // soften the normals so the rice reads as a packed, translucent mass.
    const g = new T.SphereGeometry(
      1,
      [8, 12, 16][tier],
      [3, 6, 8][tier],
      0,
      2 * Math.PI,
      0,
      Math.PI / 2,
    );
    g.rotateX(Math.PI / 2);
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      position.setX(i, x * (1 + 0.12 * (1 - x * x)));
      normal.setXYZ(
        i,
        normal.getX(i) * 0.99,
        normal.getY(i) * 0.99,
        normal.getZ(i) + 0.09,
      );
    }
    g.normalizeNormals();
    shells.set(tier, g);
  }
  return shells.get(tier);
}

export function coat(body, core, sides, rows, giri) {
  const { kernels, seeds } = surfaceSamples(core.geometry, sides, rows, giri);
  const layers = [];
  for (const grains of [kernels, seeds]) {
    if (!grains.length) continue;
    const rice = grains === kernels;
    const material = new T.MeshStandardMaterial({
      roughness: rice ? 0.26 : 0.4,
    });
    if (rice) {
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float edge=1.-facing;
          // A wide warm bounce, occluded in the crevices, and the soft
          // rectangular glint of a studio light on moist starch.
          float stain=1.-smoothstep(.24,.62,diffuseColor.g);
          float glint=pow(max(0.,dot(normal,normalize(vec3(-.32,.42,1.)))),72.);
          float kicker=pow(max(0.,dot(normal,normalize(vec3(.75,.33,.62)))),46.);
          vec3 bounce=diffuseColor.rgb*vec3(.26,.19,.15);
          outgoingLight=(outgoingLight*.76+bounce)*(.69+.31*facing);
          outgoingLight+=vec3(1.0,.87,.72)*glint*mix(.75,1.3,stain)+vec3(.25,.37,.55)*kicker;
          outgoingLight+=diffuseColor.rgb*.21*edge;
          #include <opaque_fragment>
        `,
        );
      };
    }
    const layer = new T.InstancedMesh(shell(0), material, grains.length);
    grains.forEach(({ m, colour }, i) => {
      layer.setMatrixAt(i, m);
      layer.setColorAt(i, colour);
    });
    body.add(layer);
    layers.push(layer);
  }
  return (tier, visible = true) => {
    for (const layer of layers) {
      layer.visible = visible;
      if (visible) layer.geometry = shell(tier);
    }
  };
}
