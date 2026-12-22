export const levels=['Low','Medium','High']
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
const initial=coarse?1:2
export const quality={tier:initial,choice:'auto',scale:1}
export const pick=(low,mid,high)=>[low,mid,high][quality.tier]
export function detect(gl){
 const debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 quality.tier=software||navigator.hardwareConcurrency<=4||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192?0:initial
 quality.software=!!software
}
let slow=0,fast=0
export function adapt(ms){
 const old=quality.tier,scale=quality.scale
 slow=ms>(coarse?35:21)?slow+1:0
 fast=ms<(coarse?23:17.8)?fast+1:0
 if(slow>=16){
 if(quality.scale>.72)quality.scale=Math.max(.7,quality.scale-.15)
 else if(quality.choice==='auto'&&quality.tier>0){quality.tier--;quality.scale=.85}
 slow=0
 }else if(fast>=210){
 if(quality.scale<1)quality.scale=Math.min(1,quality.scale+.15)
 else if(quality.choice==='auto'&&quality.tier<2)quality.tier++
 fast=0
 }
 return old!==quality.tier||scale!==quality.scale
}
export function select(value,gl){
 slow=fast=0
 quality.choice=value;quality.scale=1
 if(value==='auto')detect(gl)
 else quality.tier=Number(value)
}
const sources=new WeakMap()
export function textures(scene){
 const seen=new Set()
 scene.traverse(o=>{
 const m=o.material
 if(!m)return
 for(const tex of [m.map,m.normalMap,m.bumpMap,m.roughnessMap]){
 if(!tex?.isCanvasTexture||seen.has(tex))continue
 seen.add(tex)
 if(!sources.has(tex))sources.set(tex,tex.image)
 const src=sources.get(tex),factor=Math.min(1,pick(384,768,1024)/Math.max(src.width,src.height))
 const width=Math.round(src.width*factor)
 if(width===tex.image.width)continue
 if(factor===1)tex.image=src
 else{
 const buf=document.createElement('canvas');buf.width=width;buf.height=Math.round(src.height*factor)
 buf.getContext('2d').drawImage(src,0,0,width,buf.height);tex.image=buf
 }
 tex.needsUpdate=true
 }
 })
}
