import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {LUTPass} from 'three/addons/postprocessing/LUTPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js'
import {pick,quality} from './quality.js'

// The LUT operates on display colours after ACES. Keep neutral rice whites.
function moonlight(n){
 const data=new Uint8Array(4*n**3)
 let i=0
 const channel=x=>Math.round(255*T.MathUtils.clamp(x,0,1))
 for(let z=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++){
   const r=x/(n-1),g=y/(n-1),b=z/(n-1)
   const l=.21*r+.72*g+.07*b, shadows=(1-l)**3, warm=Math.max(0,r-b)
   data[i++]=channel(r*(1-.05*shadows)+warm*.05)
   data[i++]=channel(g+.016*shadows+warm*.022)
   data[i++]=channel(b+.022*shadows-warm*.035)
   data[i++]=255
 }
 const lut=new T.Data3DTexture(data,n,n,n)
 lut.minFilter=lut.magFilter=T.LinearFilter
 lut.needsUpdate=true
 return lut
}
export function cinema(renderer){
 let pipe,base,blur,bloom,grade,finish,width,height
 const hdr=renderer.extensions.has("EXT_color_buffer_float")
 const size=new T.Vector2()
 return (scene,camera,t,focus=0)=>{
   if(!quality.tier||!hdr||scene.userData.studio){
     if(pipe){
       grade.lut.dispose()
       for(const pass of pipe.passes)pass.dispose?.()
       pipe.dispose()
       pipe=null
     }
     renderer.render(scene,camera)
     return
   }
   renderer.getDrawingBufferSize(size)
   if(!pipe){
     pipe=new EffectComposer(renderer)
     pipe.setPixelRatio(1)
     width=height=0
     base=new RenderPass(scene,camera)
     bloom=new UnrealBloomPass(size,.34,.56,.97)
     blur=new BokehPass(scene,camera,{focus:6,aperture:.00048,maxblur:.006})
     grade=new LUTPass({lut:moonlight(24)})
     finish=new ShaderPass({
       uniforms:{tDiffuse:{value:null},clock:{value:0},amount:{value:0}},
       vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`varying vec2 vUv;
       uniform sampler2D tDiffuse;
       uniform float clock,amount;
       void main(){
         vec3 col=texture2D(tDiffuse,vUv).rgb;
         float noise=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*24.),vec2(.06711,.00584))))-.5;
         vec2 p=vUv-.5;
         gl_FragColor=vec4(col*(1.-.075*smoothstep(.09,.52,dot(p,p)))+noise*amount,1.);
       }`
     })
     for(const pass of [base,bloom,blur,new OutputPass(),grade,finish])pipe.addPass(pass)
   }
   if(width!==size.x||height!==size.y)pipe.setSize(width=size.x,height=size.y)
   base.scene=blur.scene=scene
   base.camera=blur.camera=camera
   blur.enabled=focus>0&&quality.tier===2
   blur.uniforms.focus.value=focus
   bloom.threshold=scene.userData.artisanDepth?1.25:.97
   bloom.strength=scene.userData.artisanDepth?pick(0,.12,.22):pick(0,.16,.28)
   bloom.radius=scene.userData.artisanDepth?.43:.56
   grade.intensity=pick(0,.52,.78)
   finish.uniforms.clock.value=t
   finish.uniforms.amount.value=0
   pipe.render()
 }
}
