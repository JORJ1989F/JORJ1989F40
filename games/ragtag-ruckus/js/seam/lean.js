// Ragtag Ruckus lights its plush with the standard three.js light model, so the Seamrippers light hooks are left open here.
export const lean=()=>{}, leanKey=()=>'', slot=()=>0, unslot=()=>{};
export const letGo=(root,keep)=>{ const k=new Set(Object.values(keep||{})); root.traverse(o=>{ if(!o.isMesh||o.isSkinnedMesh)return; o.geometry?.dispose(); for(const m of [o.material].flat())if(m&&!k.has(m))m.dispose(); }); };
