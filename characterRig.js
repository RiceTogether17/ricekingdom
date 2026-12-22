const smooth=(x,lo,hi)=>{const v=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return v*v*(3-2*v)};
// Smooth body-to-limb deformation masks in original sculpt coordinates, kept
// consistent across LODs. Face and signature accessories remain in the torso.
export function limbWeights(x,y,z,giri){
 const s=x<0?0:1,a=Math.abs(x);
 const arm=smooth(a,giri ? .60 : .66,giri ? .77 : .86)*smooth(y,-.77,-.58)*(1-smooth(y,-.18,-.025));
 const foot=(1-smooth(y,-.91,-.82))*smooth(a,.22,.43)*smooth(z,.10,.34);
 const handle=giri?0:smooth(-x,.53,.71)*smooth(y,.39,.57)*(1-smooth(z,.0,.2));
 const weights=[{i:1+s,w:arm},{i:3+s,w:foot},{i:5,w:handle}].sort((a,b)=>b.w-a.w);
 const chosen=weights[0];
 return {joint:chosen.i,amount:Math.max(0,Math.min(1,chosen.w))};
}
