// Offline asset build only. Install the pinned optional toolchain in a
// separate directory, not the runtime package. NODE_PATH isn't needed;
// provide its node_modules path through RIKU_MESHOPT_MODULES.
import {pathToFileURL} from "node:url";
import path from "node:path";
const root=process.env.RIKU_MESHOPT_MODULES;
if(!root)throw Error("Set RIKU_MESHOPT_MODULES to the optional toolchain node_modules directory");
const from=(p)=>import(pathToFileURL(path.join(root,p)).href);
const {NodeIO}=await from("@gltf-transform/core/dist/index.js");
const {ALL_EXTENSIONS}=await from("@gltf-transform/extensions/dist/index.js");
const {meshopt,dedup}=await from("@gltf-transform/functions/dist/index.js");
const {MeshoptEncoder,MeshoptDecoder}=await from("meshoptimizer/index.js");
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.encoder":MeshoptEncoder,"meshopt.decoder":MeshoptDecoder});
const doc=await io.read(process.argv[2]);
await doc.transform(dedup(),meshopt({encoder:MeshoptEncoder,level:"medium",quantizePosition:14,quantizeNormal:12,quantizeTexcoord:14,quantizeColor:8}));
await io.write(process.argv[3],doc);
console.log("Compressed original asset:",process.argv[3]);
