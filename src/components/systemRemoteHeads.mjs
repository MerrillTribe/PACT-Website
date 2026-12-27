// A head is a diagram-only endpoint. Only the parent is a real inventory record.
import {normalizeConnections,MAX_CONNECTIONS} from './systemConnections.mjs';
import {normalizeDiagramPositions} from './diagramLayout.mjs';
export const headId=parent=>'head_'+parent;
export const MAX_GRAPH_NODES=30;
export const canUseRemoteHead=row=>row?.category==='radio'&&['Mobile radio','Base station','HF transceiver','Radio body'].includes(row.type);
const map=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function normalizeRemoteHeads(value,components={}){
 const out={};
 if(map(value))for(const [id,parent] of Object.entries(value)){
  if(typeof parent==='string'&&/^[A-Za-z0-9]{20}$/.test(parent)&&id===headId(parent)&&Object.hasOwn(components,parent)&&Number(components[parent])===1)out[id]=parent;
 }
 return out;
}
export function validRemoteHeads(value,components){
 if(!map(value))return false;
 const normalized=normalizeRemoteHeads(value,components);
 return Object.keys(normalized).length===Object.keys(value).length&&Object.keys(components).length+Object.keys(normalized).length<=MAX_GRAPH_NODES;
}
export const graphComponents=(components={},heads={})=>({...components,...Object.fromEntries(Object.keys(normalizeRemoteHeads(heads,components)).map(id=>[id,1]))});
export const graphCount=system=>Object.keys(graphComponents(system.components,system.remoteHeads)).length;
export function expandRemoteHeadNodes(nodes,heads){
 const real=nodes.map(c=>Object.values(heads||{}).includes(c.id)?{...c,type:'Radio body'}:c);
 const byId=new Map(real.map(c=>[c.id,c]));
 const virtual=Object.entries(heads||{}).flatMap(([id,parent])=>{
  const c=byId.get(parent);
  return c?[{...c,id,parentId:parent,virtualHead:true,name:c.name+' · Head',type:'Remote control head',category:'accessories',specifications:'Part of the radio',quantity:1,shared:false,conflict:false,otherSystems:[],issue:''}]:[];
 });
 return [...real,...virtual];
}
export function headChangeError(system,parent,quantity,enabled,row){
 if(enabled&&!canUseRemoteHead(row)&&!Object.hasOwn(system.remoteHeads||{},headId(parent)))return 'Choose a radio that supports a separate control head.';
 if(enabled&&quantity!==1)return 'A detachable head requires a quantity of one radio in this system.';
 if(enabled&&!Object.hasOwn(system.remoteHeads||{},headId(parent))){
  if(graphCount(system)>=MAX_GRAPH_NODES)return 'The diagram is limited to 30 components, including control heads.';
  if(normalizeConnections(system.connections).length>=MAX_CONNECTIONS)return 'Remove a connection before adding the remote head.';
 }
 return '';
}
// Call only after validating modal input. A newly enabled head receives a
// Control link, with unknown connector details left blank for the member.
export function updateRemoteHead(system,parent,quantity,enabled){
 const components={...system.components,[parent]:quantity},id=headId(parent);
 const remoteHeads={...normalizeRemoteHeads(system.remoteHeads,system.components)};
 let connections=normalizeConnections(system.connections);
 if(enabled){
  if(!Object.hasOwn(remoteHeads,id)){
   remoteHeads[id]=parent;
   connections=[...connections,{from:parent,to:id,kind:'Control',label:'',cableConfiguration:'removable'}];
  }
 }else{
  delete remoteHeads[id];
  connections=connections.filter(c=>c.from!==id&&c.to!==id);
 }
 return {...system,components,remoteHeads,connections,diagramPositions:normalizeDiagramPositions(system.diagramPositions,graphComponents(components,remoteHeads))};
}
export function unlinkRadioOrEquipment(system,id){
 const components={...system.components};delete components[id];
 const remoteHeads=normalizeRemoteHeads(system.remoteHeads,components);
 const valid=graphComponents(components,remoteHeads);
 return {...system,components,remoteHeads,connections:normalizeConnections(system.connections).filter(c=>Object.hasOwn(valid,c.from)&&Object.hasOwn(valid,c.to)),diagramPositions:normalizeDiagramPositions(system.diagramPositions,valid)};
}
