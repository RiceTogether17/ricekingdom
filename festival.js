import * as T from 'three'
import { group, mesh, tube, batch, pi, texture } from './models.js'
import { pick } from './quality.js'
import { glowMap } from './atmosphere.js'

// One ribbed silk skin is shared by all lights on the processional route.
function silk() {
  const cloth=texture(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    for(const [at,colour] of [[0,'#4a080e'],[.14,'#ee280c'],[.46,'#ff9931'],[.61,'#ff6a14'],[.88,'#dc1004'],[1,'#5f0308']])
      g.addColorStop(at,colour)
    c.fillStyle=g
    c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=12){
      c.fillStyle='#4c090352'
      c.fillRect(0,y,256,2)
      c.fillStyle='#ffe7a73d'
      c.fillRect(0,y+2,256,1)
    }
    for(let x=0;x<256;x+=32){
      c.fillStyle='#6405004d'
      c.fillRect(x,0,2,256)
    }
    c.fillStyle='#ffc355'
    for(const y of [31,37,219,225])c.fillRect(0,y,256,3)
  })
  return new T.MeshBasicMaterial({map:cloth.map,color:new T.Color(2.35,.58,.3)})
}

// Lantern ropes across the lane: [z, height at the ends, sag, half width, lights].
export const ropes=[[5.6,5.2,1.15,5.6,10],[-3,6.15,1.5,6,12],[-13.6,6.6,1.3,6,12],[-26,7.8,1.2,7,14]]
export const ropePoint=([z,h,sag,width],u)=>new T.Vector3(width*u,h-(1-u*u)*sag,z+.35*u)
// A rope and its shades are hidden once the camera is nearly under them, so a
// dark line never cuts across the screen. camera.test.js checks every rope.
export const ropeShown=(z,cam)=>{
  const d=cam.z-z
  return d>=4&&!(cam.y>5&&d<9)
}

export function festival(scene,artisan=false){
  const lantern=new T.Group()
  const skin=silk(),bronze=0xbc6a21,ink=0x28151b
  const profile=[[.12,-.36],[.23,-.305],[.29,-.18],[.31,0],[.29,.18],[.23,.305],[.12,.36]]
  mesh(lantern,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16),skin,0,0,0)
  for(const s of [-1,1]){
    tube(lantern,ink,0,s*.36,0,.17,.085,.17,12)
    tube(lantern,bronze,0,s*.327,0,.185,.025,.185,12)
  }
  tube(lantern,bronze,0,-.46,0,.025,.14)
  tube(lantern,0xaf1007,0,-.615,0,.038,.22,.063,7)
  batch(lantern)
  const lights=[],rope=group(scene),lines=[]
  for(const line of artisan?[[15.6,5.95,.92,5.6,7],...ropes]:ropes){
    const [z,h,sag,width,count]=line
    const point=u=>ropePoint(line,u)
    const curve=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>point(i/6-1)))
    lines.push({z,mesh:mesh(scene,new T.TubeGeometry(curve,28,.027,5,false),ink,0,0,0)})
    for(let j=0;j<count;j++){
      const u=(j+.5)*2/count-1
      // Keep the central arch and the moon clear of the hanging shades.
      if(Math.abs(u)<.16) continue
      const anchor=point(u)
      const size=.76+.13*Math.sin(j*4+z)
      anchor.y-=size*.4
      lights.push({anchor,size,z})
    }
  }
  // Pairs of larger votive lights flank the bridge and shrine.
  for(const z of [-4.8,-16.8,-28])for(const side of [-1,1]){
    const x=side*2.49
    tube(rope,ink,x,3.8,z,.025,.9)
    lights.push({anchor:new T.Vector3(x,3.06,z),size:1.15,z})
  }
  batch(rope)
  const parts=lantern.children.map(o=>new T.InstancedMesh(o.geometry,o.material,lights.length))
  const glow=new T.InstancedMesh(new T.PlaneGeometry(2.75,2.75),
    new T.MeshBasicMaterial({map:glowMap(),color:0xff4a09,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),lights.length)
  scene.add(...parts,glow)
  const pose=new T.Object3D()
  return (t,cam,arena=false)=>{
    for(const line of lines)line.mesh.visible=!arena&&ropeShown(line.z,cam.position)
    let n=0
    for(const {anchor,size,z} of lights){
      const d=cam.position.z-z
      if(arena||d>pick(26,36,54)||!ropeShown(z,cam.position)) continue
      pose.rotation.z=.085*Math.sin(t*1.6+anchor.x+z)
      pose.position.copy(anchor)
      pose.position.x+=.4*size*Math.sin(pose.rotation.z)
      pose.scale.setScalar(size)
      pose.updateMatrix()
      for(const m of parts)m.setMatrixAt(n,pose.matrix)
      pose.position.z+=.34*size
      pose.updateMatrix()
      glow.setMatrixAt(n++,pose.matrix)
    }
    for(const m of [...parts,glow]){
      m.count=n
      m.frustumCulled=false
      m.instanceMatrix.needsUpdate=true
    }
    glow.material.opacity=.78+.08*Math.sin(t*3)
  }
}

// Analytic reflections on wet paving. Perturb the reflection by the actual
// stone normal and use the roughness mask to break up each streak.
export function wetLane(material) {
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lane=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;
      float sideDist=abs(lane.x);
      float row=abs(mod(lane.z-(lane.z<-8.?-31.:-3.)+2.25,4.5)-2.25);
      float pool=exp(-1.05*row*row-1.6*abs(sideDist-2.82));
      float wetness=clamp(1.1-roughnessFactor,0.,1.);
      float streak=exp(-3.8*abs(sideDist-1.84+.68*wn.x));
      float broken=pow(max(.0,1.-abs(wn.z)*3.),4.)*wetness;
      vec3 goldLight=vec3(1.,.235,.035);
      outgoingLight*=vec3(.58,.63,.68);
      outgoingLight+=goldLight*(pool*.54+streak*broken*(.22+pool*1.45));
      outgoingLight+=vec3(.043,.21,.32)*broken*exp(-1.4*sideDist);
      #include <opaque_fragment>
    `)
  }
}

// Paint a clump of spider lilies once. Crossed cut-outs hold the silhouette
// from either side of the path without a mesh for every curled filament.
export function lilies(scene){
  const bloom=texture(256,256,c=>{
    const stroke=(colour,width,x,y,...curve)=>{
      c.strokeStyle=colour
      c.lineWidth=width
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(...curve)
      c.stroke()
    }
    for(const [x,y] of [[60,135],[196,112],[116,68]]){
      stroke('#587138',4,126,256,120,202,x,y+55,x,y)
      for(let i=0;i<12;i++){
        const d=i%2?1:-1,r=17+3*i
        stroke(i%3?'#cb2416':'#ff7418',7,x,y,x+d*r,y-48,x+d*r*1.7,y+24,x+d*r*.66,y+10)
        const end=x+d*(55-i*2),top=y-18-i*3
        stroke('#ff631c',2,x,y,x+d*r,y,x+d*39,top+6,end,top)
        c.fillStyle='#ffcf65'
        c.fillRect(end,top,5,4)
        stroke('#385637',4,128,256,135,237,133+d*r,232,128+d*r*2,190-i*3)
      }
    }
  })
  bloom.side=T.DoubleSide
  bloom.emissiveMap=bloom.map
  bloom.emissive.setRGB(.56,.23,.07)
  const stems=new T.InstancedMesh(new T.PlaneGeometry(),bloom,320)
  const pose=new T.Object3D()
  for(let i=0;i<320;i++){
    const j=Math.floor(i/2),s=j%2?1:-1
    const h=.33+.36*Math.pow(Math.sin(j*27),2)
    const z=(j%4<2?-4:-32)+((j*7.314)%20)
    pose.position.set(s*(z<-16.1?6.9+.32*Math.sin(j*11)**2:2.96+.76*Math.sin(j*11)**2),h*.48,z)
    pose.scale.set(h,h,1)
    pose.rotation.y=j*6.14+(i%2)*pi/2
    pose.updateMatrix()
    stems.setMatrixAt(i,pose.matrix)
  }
  scene.add(stems)
  return ()=>{stems.count=pick(168,248,320)}
}
