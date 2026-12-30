"""Prepare an original square stone-paving reference for the mobile GLB scene.
Usage: python tools/bake-lantern-paving.py source.png assets
"""
from pathlib import Path
import sys
from PIL import Image, ImageFilter
import numpy as np
source, target = sys.argv[1:]; target=Path(target); target.mkdir(parents=True,exist_ok=True)
im=Image.open(source).convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS)
a=np.array(im,dtype=float);n=32
for axis in [0,1]:
    if axis==1:a=a.transpose(1,0,2)
    for i in range(n):
        mean=(a[i]+a[-1-i])/2;w=(1-i/n)**2
        a[i]=a[i]*(1-w)+mean*w;a[-1-i]=a[-1-i]*(1-w)+mean*w
    if axis==1:a=a.transpose(1,0,2)
base=Image.fromarray(np.clip(a,0,255).astype('uint8'))
base.save(target/'lantern-paving.jpg',quality=89,subsampling=0,optimize=True)
gray=base.convert('L').resize((768,768),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.1))
h=np.array(gray,dtype=np.float32)/255.;dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*3.2;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*3.2
normal=np.stack([-dx,dy,np.ones_like(dx)],axis=2);normal/=np.linalg.norm(normal,axis=2,keepdims=True)
Image.fromarray(np.clip((normal*.5+.5)*255,0,255).astype('uint8')).save(target/'lantern-paving-normal.jpg',quality=88,subsampling=0,optimize=True)
