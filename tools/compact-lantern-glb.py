import sys,struct,json,io,os
from PIL import Image
src,dst=sys.argv[1:];b=open(src,'rb').read();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);start=20+n+8;old=b[start:];out=bytearray()
roles={}
for mat in j.get('materials',[]):
 p=mat.get('pbrMetallicRoughness',{});p['metallicFactor']=min(.18,p.get('metallicFactor',1.));p['roughnessFactor']=max(.85,p.get('roughnessFactor',1))
 for key,inf in [('base',p.get('baseColorTexture')),('metalrough',p.get('metallicRoughnessTexture')),('normal',mat.get('normalTexture'))]:
  if inf: roles[j['textures'][inf['index']]['source']]=key
 if mat.get('normalTexture'):mat['normalTexture']['scale']=.72
ims={im['bufferView']:(i,im) for i,im in enumerate(j.get('images',[])) if 'bufferView' in im}
for i,v in enumerate(j['bufferViews']):
 off=v.get('byteOffset',0);data=old[off:off+v['byteLength']]
 if i in ims:
  ix,im=ims[i];role=roles.get(ix,'base');pic=Image.open(io.BytesIO(data)).convert('RGB');size=int(os.environ.get('RK_BASE_TEX',1536)) if role=='base' else int(os.environ.get('RK_NORMAL_TEX',768)) if role=='normal' else 512;pic.thumbnail((size,size),Image.Resampling.LANCZOS);buf=io.BytesIO();pic.save(buf,format='JPEG',quality=91 if role=='base' else 86,subsampling=0,optimize=True);data=buf.getvalue();im['mimeType']='image/jpeg';print(role,pic.size,len(data))
 while len(out)%4:out.append(0)
 v['byteOffset']=len(out);v['byteLength']=len(data);out.extend(data)
while len(out)%4:out.append(0)
j['buffers'][0]['byteLength']=len(out);payload=json.dumps(j,separators=(',',':')).encode();payload+=b' '*((-len(payload))%4);final=struct.pack('<4sII',b'glTF',2,12+8+len(payload)+8+len(out))+struct.pack('<I4s',len(payload),b'JSON')+payload+struct.pack('<I4s',len(out),b'BIN\x00')+out;open(dst,'wb').write(final);print(dst,len(final))
