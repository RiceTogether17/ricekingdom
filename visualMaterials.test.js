import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {pearlEnvironment,pearlFinish,setPearlEnvironmentEnabled} from "./visualMaterials.js";

test("character reflections are shared, compact and gracefully optional",()=>{
  setPearlEnvironmentEnabled(true);
  const map=pearlEnvironment();
  assert.equal(map,pearlEnvironment());
  assert.equal(map.image.width,128);
  assert.equal(map.image.height,64);
  assert.equal(map.mapping,T.EquirectangularReflectionMapping);
  assert.ok(map.image.data.every(Number.isFinite));
  assert.ok(map.image.data.some(value=>value>1));
  setPearlEnvironmentEnabled(false);
  assert.equal(pearlEnvironment(),null);
  assert.equal(pearlFinish(new T.MeshStandardMaterial()).envMap,null);
  setPearlEnvironmentEnabled(true);
  assert.equal(pearlEnvironment(),map);
});
test("Riku and Giri have distinct calibrated warm-material programs on both tiers",()=>{
  const high=pearlFinish(new T.MeshPhysicalMaterial(),false);
  const low=pearlFinish(new T.MeshStandardMaterial(),false);
  const giri=pearlFinish(new T.MeshStandardMaterial(),true);
  assert.equal(high.envMap,low.envMap);
  assert.equal(high.customProgramCacheKey(),low.customProgramCacheKey());
  assert.notEqual(giri.customProgramCacheKey(),low.customProgramCacheKey());
  assert.equal(high.specularIntensity,.93);
  for(const mat of [high,low,giri]){
    const shader={fragmentShader:["roughnessmap_fragment","metalnessmap_fragment","normal_fragment_maps","opaque_fragment"].map(x=>"#include <"+x+">").join("\n")};
    mat.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/float pearl=/);
    assert.match(shader.fragmentShader,/float glaze=/);
    assert.match(shader.fragmentShader,/glaze\*\.55/);
    assert.match(shader.fragmentShader,/nonPerturbedNormal/);
    assert.equal((shader.fragmentShader.match(/#include <opaque_fragment>/g)||[]).length,1);
  }
});
