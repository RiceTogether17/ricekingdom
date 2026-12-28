import * as T from "three";

// Keep decorative geometry out of the camera's actual shot rather than
// guessing from the player's lane. Static occluders have their own batches;
// bounds are computed once, with a small margin for camera shake and motion.
// A prop may disappear only when it obstructs a fighter or the near camera;
// it returns automatically after the camera moves away.
const ray = new T.Ray(), direction = new T.Vector3(), hit = new T.Vector3();
const point = new T.Vector3();

export function blocksSightline(bounds, camera, subject) {
  // The camera can enter the canopy before a centre ray crosses a leaf.
  if (bounds.distanceToPoint(camera) < 1.15) return true;
  const radius = subject.half ?? .86;
  const base = subject.y ?? 0;
  const top = subject.top ?? 1.8;
  // Sample the body and immediate attack floor, including either edge;
  // test finite segments, so scenery *behind* the subject stays visible.
  for (const [dx, dz] of [[0,0],[-radius,0],[radius,0],[0,-radius],[0,radius]]) {
    for (const height of [.08, top * .55, top]) {
      point.set(subject.x+dx,base+height,subject.z+dz);
      direction.subVectors(point,camera);
      const length = direction.length();
      if (length < .001) continue;
      ray.set(camera,direction.multiplyScalar(1/length));
      const intersection = ray.intersectBox(bounds, hit);
      if (intersection && intersection.distanceToSquared(camera) < length*length) return true;
    }
  }
  return false;
}

export function makeOccluder(root) {
  const bounds = new T.Box3().setFromObject(root).expandByScalar(.16);
  return { root, bounds, returnBounds: bounds.clone().expandByScalar(.30) };
}

export function clearSightlines(occluders, cam, subjects) {
  for (const { root, bounds, returnBounds } of occluders) {
    // Small hysteresis prevents flicker along the edge of the framing.
    const testBounds = root.visible ? bounds : returnBounds;
    root.visible = !subjects.some(subject => blocksSightline(testBounds, cam.position, subject));
  }
}
