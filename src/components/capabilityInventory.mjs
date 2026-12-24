// Equipment associations and member confirmation are deliberately independent.
export function capabilityInventory(equipmentRows,systemRows,memberId,options){
 const allowed=new Set(options.map(([id])=>id)), byId=new Map(options.map(([id])=>[id,{equipment:[],systems:[]}]));
 const equipment=equipmentRows.filter(r=>r.memberId===memberId);
 for(const r of equipment){
  for(const cap of new Set(Array.isArray(r.capabilities)?r.capabilities:[])){
   if(allowed.has(cap))byId.get(cap).equipment.push(r);
  }
 }
 for(const system of systemRows.filter(s=>s.memberId===memberId)){
  const components=system.components&&typeof system.components==='object'&&!Array.isArray(system.components)?system.components:{};
  for(const value of byId.values())if(value.equipment.some(r=>Object.hasOwn(components,r.id)))value.systems.push(system);
 }
 return byId;
}
export function missingNewLinks(selected,confirmed,inventory){
 return selected.filter(id=>!confirmed.includes(id)&&!inventory.get(id)?.equipment.length);
}
export function updateCapabilityAssociation(existing,id,linked,options){
 const allowed=new Set(options.map(([key])=>key));
 if(!allowed.has(id))throw Error('Unknown communications capability.');
 if(!Array.isArray(existing)||existing.some(key=>!allowed.has(key))||new Set(existing).size!==existing.length)throw Error('Equipment capabilities are invalid. Open the equipment editor to review them first.');
 return linked?[...new Set([...existing,id])]:existing.filter(key=>key!==id);
}
