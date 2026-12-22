"""Original Rice Kingdom Riku sculpt. Bake procedural rice microgeometry and
charcoal fibre detail into a UV atlas; Blender packages the sculpt as glTF.

Run with Python (numpy, scipy, Pillow), then blender -b --python tools/export_riku.py.
No network requests or third-party art. The approved original sheet guides
the geometry and palette; only its paper and headband prints are sampled
onto the corresponding sculpted accessories, never the body or face.
"""
from pathlib import Path
import os, math
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageFilter
rng=np.random.default_rng(162812)
out=Path(os.environ.get('RIKU_BAKE_DIR','/tmp/riku-bake')); out.mkdir(parents=True,exist_ok=True)

# Cross-section proportions follow the approved short, pear-shaped rice ball.
sections=np.array([[.047,0,0],[.057,.42,.34],[.126,.67,.51],[.30,.79,.60],
 [.55,.80,.625],[.79,.73,.59],[1.05,.62,.537],[1.30,.545,.47],
 [1.47,.47,.394],[1.61,.349,.298],[1.68,.20,.16],[1.723,0,0]])
t=np.linspace(0,1,len(sections)); u0=np.linspace(0,1,3000)
samples=np.stack([PchipInterpolator(t,sections[:,i])(u0) for i in range(3)],axis=1)
merid=np.r_[0,np.cumsum(np.linalg.norm(np.diff(samples*np.array([1,.5,.5]),axis=0),axis=1))]
length=merid[-1]
def prof(v):
 return np.stack([np.interp(v*length,merid,samples[:,i]) for i in range(3)],axis=-1)
W,H=1536,1024
# v increases from bottom towards crown. Row order in the working arrays
# follows UV, not image rows; files are flipped once on export.
height=np.zeros((H,W),np.float32)
shade=np.full((H,W),.93,np.float32)
grainTint=np.ones((H,W),np.float32)
ds=length/H
grains=[]
# The physical dimensions of the rice grains and their orientation are
# varied independently. Soft packed grains overlap, leaving no tiled rows.
for mer in np.arange(.10,length-.02,.073):
 v0=mer/length;y,rx,rz=prof(v0)
 # Retain rice texture immediately below and above the cloth.
 perimeter=max(.19,math.pi*(rx+rz))
 count=max(3,round(perimeter/.087))
 phase=rng.random()
 for i in range(count):
  ucenter=((i+phase+rng.uniform(-.35,.35))/count)%1
  vcenter=np.clip(v0+rng.uniform(-.023,.023)/length,0.005,.995)
  angle=math.tau*(ucenter-.5)
  yy,rrx,rrz=prof(vcenter)
  speed=max(.12,math.tau*math.hypot(rrx*math.cos(angle),rrz*math.sin(angle)))
  a=rng.uniform(.054,.078);b=rng.uniform(.038,.052)
  theta=rng.uniform(-math.pi,math.pi)
  size=rng.uniform(.029,.047)
  # Smaller surface elevation at the eye/mouth sockets so they're inset,
  # not separate plastic decals.
  face=abs(math.sin(angle)*rrx)<.40 and math.cos(angle)>.77 and .79<yy<1.15
  if face:size*=.70
  bandBottom=1.176+.063*math.cos(angle)+.021*math.cos(2*angle)
  if bandBottom+.006<yy<bandBottom+.286:size*=.21 # compressed rice under the actual cloth ring
  grains.append((ucenter,vcenter,a,b,theta,size,speed))
  px=ucenter*W;py=vcenter*H
  reachx=math.ceil(max(a,b)/speed*W)+3; reachy=math.ceil(max(a,b)/length*H)+3
  xi=np.arange(math.floor(px)-reachx,math.floor(px)+reachx+1)
  yi=np.arange(max(0,math.floor(py)-reachy),min(H,math.floor(py)+reachy+1))
  if not len(yi):continue
  dx=(xi+.5-px)*speed/W; dy=(yi[:,None]+.5-py)*ds
  X=dx*math.cos(theta)+dy*math.sin(theta);Y=-dx*math.sin(theta)+dy*math.cos(theta)
  q=(X/a)**2+(Y/b)**2
  # Domed ends with slightly unequal shoulders, merging to a packed mass.
  h=size*np.maximum(0,1-q)**.60 * (1+.09*X/a)
  h[q>1]=0
  rows,cols=np.ix_(yi,xi%W)
  old=height[rows,cols]; better=h>old
  height[rows,cols]=np.maximum(old,h)
  grainTint[rows,cols]=np.where(better,rng.uniform(.94,1.05),grainTint[rows,cols])

# A soft merge rounds the overlap seams, while the deep crevices remain.
height=gaussian_filter(height,.75,mode=('nearest','wrap'))
v=(np.arange(H)+.5)/H;u=(np.arange(W)+.5)/W;Y,RX,RZ=prof(v).T
ang=(u-.5)*math.tau;x=RX[:,None]*np.sin(ang);z=RZ[:,None]*np.cos(ang)
y=Y[:,None]+np.zeros_like(x)
# Pattern traced to the character-sheet layout: dark caramel pooled across
# lower sides, a few larger irregular cheek drips and small satellite drops.
def ell(cx,cy,w,h):return 1-np.sqrt(((x-cx)/w)**2+((y-cy)/h)**2)
front=np.clip((z+.12)/.24,0,1);front=front*front*(3-2*front)
front_side=np.maximum.reduce([ell(-.65,.82,.095,.20),ell(.65,.84,.115,.20),
 ell(-.49,.78,.070,.085),ell(-.56,.54,.057,.085),ell(.48,.68,.063,.07),
 ell(.72,.48,.10,.13),ell(-.40,.67,.075,.065),ell(.37,.80,.07,.06)])
rear=np.maximum.reduce([ell(-.46,.58,.25,.27),ell(.46,.79,.175,.26),ell(.35,.47,.18,.18),ell(-.2,.39,.36,.21)])
base=(.298+.062*np.sin(9*x+z*4)+.031*np.sin(15*x-8*z)-y)/.21
# Sculpt the glaze as a continuous stain, leaving the central note/face white.
edge=np.clip((abs(x)-.20)/.20,0,1)
edge=np.maximum(edge,1-front);edge=edge*edge*(3-2*edge)
stain=np.maximum(front*front_side+(1-front)*rear,edge*base-(1-edge)*.48)
stain+=.15*np.sin(x*33+y*29)*np.cos(z*23-y*37)+.08*np.sin(51*x+64*y+z*29)
stain=np.clip((stain+.14)/.28,0,1);stain=stain*stain*(3-2*stain)
# Moist rice is ivory-white, with translucent edges and tiny warm colour variation.
occ=np.clip(height/.035,0,1)
white=np.zeros((H,W,3))+np.array([249,232,214])
white*= (.91+.09*occ)[...,None]*grainTint[...,None]
glaze=np.zeros((H,W,3))+np.array([165,82,24])
glaze*=(.84+.18*occ)[...,None]*grainTint[...,None]
colour=white*(1-stain[...,None])+glaze*stain[...,None]

# Thin green-powder speckles hug the upper eye line. The eye itself remains
# a moving black half-lidded mesh. No eyebrows or invented eye details.
green=np.zeros((H,W),np.float32)
for s in (-1,1):
 for i in range(160):
  xx=s*.230+rng.uniform(-.113,.113); yy=1.048+rng.uniform(0,.026)
  # constrain to the upper arc and the front hemisphere
  if yy<1.052+.010*max(0,1-abs(xx-s*.255)/.10) or rng.random()>.91:continue
  yi=int(np.argmin(abs(Y-yy)))
  xi=int(np.argmin(abs(x[yi]-xx)+np.where(z[yi]>0,0,5)))
  rad=rng.integers(1,3)
  for dy in range(-rad,rad+1):
   for dx in range(-rad,rad+1):
    if dx*dx+dy*dy<=rad*rad and 0<=yi+dy<H:green[yi+dy,(xi+dx)%W]=rng.uniform(.25,.72)
colour=colour*(1-green[...,None])+np.array([98,117,44])*green[...,None]

def save(arr,name,mode='RGB',quality=94):
 im=Image.fromarray(np.clip(arr[::-1],0,255).astype('uint8'),mode)
 if name.endswith('.jpg'):im.save(out/name,quality=quality,subsampling=0,optimize=True)
 else:im.save(out/name,optimize=True)
save(colour,'rice-colour.jpg',quality=91)
# True high-detail grain geometry below has its own flatter albedo with no
# duplicate painted crevice shadows; the 3D kernels provide curvature.
ivory=(np.zeros((H,W,3))+np.array([239,225,215]))*grainTint[...,None]
amber=(np.zeros((H,W,3))+np.array([153,75,18]))*grainTint[...,None]
high=ivory*(1-stain[...,None])+amber*stain[...,None]
high=high*(1-green[...,None])+np.array([70,95,36])*green[...,None]
save(high,'rice-high.jpg',quality=88)
# Tangent-space normal detail; longitude derivatives use the local physical
# circumference, rather than stretching the grain normals towards the crown.
du=math.tau*np.sqrt((RX[:,None]*np.cos(ang))**2+(RZ[:,None]*np.sin(ang))**2)/W
hx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))/(2*np.maximum(.0008,du))
hy=np.gradient(height,ds,axis=0)
normal=np.stack([-hx*.78,-hy*.78,np.ones_like(height)],axis=-1)
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
save((normal*.5+.5)*255,'rice-normal.jpg',quality=82)
# glTF roughness in G, metalness in B; colour warmth is already baked.
rough=(.205-.065*stain+.055*(1-occ))*255
save(np.stack([np.zeros_like(rough)+255,rough,np.zeros_like(rough)],axis=2),'rice-rough.jpg'); im=Image.open(out/'rice-rough.jpg'); im.resize((512,384),Image.Resampling.LANCZOS).save(out/'rice-rough.jpg',quality=93,subsampling=0,optimize=True)

# A continuous welded mesh profile with restrained real displacement to make
# the outer silhouette granular. High-frequency detail stays in the atlas.
def build_shell(S,R,name,strength):
 U,V=np.meshgrid(np.linspace(0,1,S+1),np.linspace(0,1,R+1))
 ys,rrx,rrz=np.moveaxis(prof(V),-1,0);A=(U-.5)*math.tau
 basePos=np.stack([rrx*np.sin(A),ys,rrz*np.cos(A)],axis=-1)
 dU=np.gradient(basePos,axis=1);dV=np.gradient(basePos,axis=0)
 N=np.cross(dU,dV);N/=np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
 sm=gaussian_filter(height,2.0,mode=('nearest','wrap'))
 h=map_coordinates(sm,[V*(H-1),U*(W-1)],order=1,mode='wrap')
 h[:,0]=h[:,-1]=(h[:,0]+h[:,-1])*.5
 fade=np.clip(np.minimum(V,1-V)*72,0,1)
 # The headband and note are tightly fitted, so compress the rice relief
 # beneath each accessory (not the visible grains around its edges).
 underNote=np.clip((.43-abs(basePos[...,0]))/.12,0,1)*np.clip((.79-ys)/.12,0,1)*(basePos[...,2]>0)
 pos=basePos+N*(h*strength*fade*(1-.72*underNote))[...,None]
 np.savez(out/name,pos=pos.astype('float32'),uv=np.stack([U,V],axis=-1).astype('float32'))
# Build closed overlapping rice kernels around a smooth anatomical core.
# Each grain has a rounded full cross-section in physical tangent space,
# not height-map ridges. Roots penetrate the continuous core, preventing
# gaps even at the crown. UVs sample the same glaze pattern as Low.
verts=[];uvs=[];faces=[];ambient=[]
def patch(u,v):
 y,rx,rz=prof(np.clip(v,0,1));a=(u-.5)*math.tau
 return np.array([rx*np.sin(a),y,rz*np.cos(a)])
S,R=96,64
for j in range(R+1):
 for i in range(S+1):
  u=i/S;v=j/R
  verts.append(patch(u,v));uvs.append((u,v));ambient.append(.68)
  if j<R and i<S:
   k=j*(S+1)+i;faces.extend([(k,k+1,k+S+2),(k,k+S+2,k+S+1)])
# Rotated kernels are explicitly tessellated as domed ellipsoids. At a
# given UV, the meridian and azimuth tangents are orthonormal.
K,L=12,6
for u,v,a,b,theta,d,speed in grains:
 p=patch(u,v);U=patch(u+.0001,v)-patch(u-.0001,v);V=patch(u,v+.0001)-patch(u,v-.0001)
 U/=np.linalg.norm(U);V/=np.linalg.norm(V);N=np.cross(U,V);N/=np.linalg.norm(N)
 # Under band, note and eyes compress only the covered grains.
 note=(p[2]>0 and abs(p[0])<.40 and p[1]<.72)
 eye=(p[2]>.43 and .94<p[1]<1.09 and abs(abs(p[0])-.230)<.13)
 if note:d*=.36
 if eye:d*=.44
 X=U*np.cos(theta)+V*np.sin(theta);Y=-U*np.sin(theta)+V*np.cos(theta)
 k=len(verts)
 # ellipsoid centres are partially recessed; the upper grain shoulders
 # remain round, rather than the previous jagged max-height ridge.
 for j in range(L+1):
  t=.001+(1.84-.001)*j/L
  for i in range(K):
   phi=i*math.tau/K
   dx=a*math.sin(t)*math.cos(phi);dy=b*math.sin(t)*math.sin(phi)
   off=X*dx+Y*dy
   verts.append(p+off+N*(d*(math.cos(t)-.12)))
   du=np.dot(off,U)/speed;dv=np.dot(off,V)/length
   uvs.append((np.clip(u+du,0,1),np.clip(v+dv,0,1)))
   ambient.append(.72+.28*max(0.,math.cos(t))**.6)
   if j<L:
    q=k+j*K+i;qn=k+j*K+(i+1)%K
    faces.extend([(q,q+K,qn),(qn,q+K,qn+K)])
np.savez(out/'rice-high.npz',pos=np.array(verts,dtype=np.float32),uv=np.array(uvs,dtype=np.float32),faces=np.array(faces,dtype=np.int32),ambient=np.array(ambient,dtype=np.float32))
print('Three-dimensional grain count:',len(grains),'triangles:',len(faces))
build_shell(104,76,'rice-mobile.npz',.40)

# Cloth: two nested folds, naturally gathering towards the tied back.
BW,BH=1536,384
bv,bu=np.meshgrid((np.arange(BH)+.5)/BH,(np.arange(BW)+.5)/BW,indexing='ij')
warp=np.sin(bu*math.tau*170);weft=np.sin(bv*math.tau*71)
micro=.041*warp*weft+.021*weft+.018*np.cos(bu*math.tau*340+bv*math.tau*71)
cloth=np.array([45.,33.,26.])[None,None,:]+np.zeros((BH,BW,3))
cloth*= (1+micro*7+0.12*np.sin(bv*math.tau*2+np.cos(bu*math.tau)*.75))[...,None]
cloth+=rng.normal(0,6.5,(BH,BW,1))
# Original calligraphic-style Japanese characters rendered with local Noto
# Serif glyphs, compressed in UV so they look proportionate on the head.
img=Image.fromarray(np.uint8(np.clip(cloth[::-1],0,255)),'RGB')
plain=img.copy();plain.save(out/'cloth-plain.jpg',quality=86,subsampling=0,optimize=True)
# The reference's original calligraphy and sun disc, kept rather than
# substitute typography. Feather the actual cloth-print patch into the
# independently authored weave. No character/body image is used.
source=Image.open(Path(__file__).resolve().parent.parent/'assets/riku-band-reference.jpg').convert('RGB')
stamp=source.resize((279,285),Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.0,percent=120,threshold=3))
sv,su=np.meshgrid(np.arange(stamp.height),np.arange(stamp.width),indexing='ij')
f=np.minimum.reduce([sv/(.095*stamp.height),(stamp.height-1-sv)/(.095*stamp.height),su/(.045*stamp.width),(stamp.width-1-su)/(.045*stamp.width)])
mask=Image.fromarray(np.uint8(np.clip(f,0,1)*255),'L')
img.paste(stamp,(BW//2-stamp.width//2,(BH-stamp.height)//2),mask)
img.save(out/'cloth-colour.jpg',quality=91,subsampling=0,optimize=True)
n=np.stack([np.sin(bu*math.tau*132)*.21,np.cos(bv*math.tau*58)*.23,np.ones_like(bu)],axis=-1);n/=np.linalg.norm(n,axis=2,keepdims=True)
save((n*.5+.5)*255,'cloth-normal.jpg',quality=82)
BS,BR=128,40
U,V=np.meshgrid(np.linspace(0,1,BS+1),np.linspace(0,1,BR+1))
A=(U-.5)*math.tau; y=1.176+V*.287
radii=np.array([[1.176,.653,.533],[1.195,.674,.55],[1.27,.656,.536],[1.37,.619,.50],[1.441,.583,.465],[1.463,.555,.447]])
wx=.87*PchipInterpolator(radii[:,0],radii[:,1])(y); wz=.94*PchipInterpolator(radii[:,0],radii[:,2])(y)
# Pleating is gathered at the back; a broad front remains readable.
back=(1-np.cos(A))/2
fold=.010*np.sin(V*math.tau*2.4+.8*np.sin(A)+.26*np.cos(A*2))+.021*back*np.sin(V*math.tau*3+.9*np.sin(A*2))
Yband=y+.063*np.cos(A)+.021*np.cos(A*2)+.017*back*np.sin(A*2+V*4)
# The gathered cloth follows the actual sculpt, including the compressed
# kernels. Expand only where necessary, so no rice pierces the rear folds.
coreX=np.interp(Yband,samples[:,0],samples[:,1]);coreZ=np.interp(Yband,samples[:,0],samples[:,2])
# Fitted cloth base followed by *positive* ridges: clamping the
# already-folded profile would erase the actual fabric folds.
clearance=.042+.004*(1-V)**2
crease=.006*(1+np.sin(V*math.tau*2.4+.8*np.sin(A)+.26*np.cos(A*2)))+.009*back*(1+np.sin(V*math.tau*3+.9*np.sin(A*2)))
hem=.006*np.exp(-((V-.065)/.06)**2)+.006*np.exp(-((V-.93)/.06)**2)
wx=np.maximum(wx,coreX+clearance)+crease+hem
wz=np.maximum(wz,coreZ+clearance)+crease+hem
pos=np.stack([wx*np.sin(A),Yband,wz*np.cos(A)],axis=-1)
np.savez(out/'cloth-mesh.npz',pos=pos.astype('float32'),uv=np.stack([U,V],axis=-1).astype('float32'))
print(f"Original desktop and mobile UV rice sculpts; original cloth {BS}x{BR}; maps in {out}")
