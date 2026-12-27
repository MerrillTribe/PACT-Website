// Diagram-only endpoints. The historically named remoteHeads map contains both
// kinds of radio parts; all quantities and availability belong to the radio.
import {normalizeConnections,MAX_CONNECTIONS} from './systemConnections.mjs';
import {normalizeDiagramPositions} from './diagramLayout.mjs';
import {speakerMicTarget} from './equipmentModel.mjs';
export const headId=parent=>'head_'+parent;
export const speakerMicId=parent=>'mic_'+parent;
export const MAX_GRAPH_NODES=30;
export const canUseRemoteHead=row=>row?.category==='radio'&&['Mobile radio','Base station','HF transceiver','Radio body'].includes(row.type);
export const canUseSpeakerMic=row=>row?.category==='radio';
const map=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function normalizeRemoteHeads(value,components={}){
 const out={};
 if(map(value))for(const [id,parent] of Object.entries(value)){
  if(typeof parent==='string'&&/^[A-Za-z0-9]{20}$/.test(parent)&&(id===headId(parent)||id===speakerMicId(parent))&&Object.hasOwn(components,parent)&&Number(components[parent])===1)out[id]=parent;
 }
 return out;
}
export function validRemoteHeads(value,components){
 if(!map(value))return false;
 const normalized=normalizeRemoteHeads(value,components);
 return Object.keys(normalized).length===Object.keys(value).length&&Object.keys(components).length+Object.keys(normalized).length<=MAX_GRAPH_NODES;
}
export const graphComponents=(components={},parts={})=>({...components,...Object.fromEntries(Object.keys(normalizeRemoteHeads(parts,components)).map(id=>[id,1]))});
export const graphCount=system=>Object.keys(graphComponents(system.components,system.remoteHeads)).length;
export function expandRemoteHeadNodes(nodes,parts){
 const real=nodes.map(c=>Object.hasOwn(parts||{},headId(c.id))?{...c,type:'Radio body'}:c);
 const byId=new Map(real.map(c=>[c.id,c]));
 const virtual=Object.entries(parts||{}).flatMap(([id,parent])=>{
  const c=byId.get(parent),head=id===headId(parent);
  return c?[{...c,id,parentId:parent,virtualPart:true,virtualHead:head,name:c.name+(head?' · Head':' · Speaker mic'),type:head?'Remote control head':'Speaker microphone',category:'accessories',specifications:'Part of the radio',quantity:1,shared:false,conflict:false,otherSystems:[],issue:''}]:[];
 });
 return [...real,...virtual];
}
const touches=(c,id)=>c.from===id||c.to===id;
const paired=(c,a,b)=>(c.from===a&&c.to===b)||(c.from===b&&c.to===a);
// Use the actual saved Audio connection to infer the system-specific setting.
export function systemMicTarget(system,parent,row){
 const h=headId(parent),m=speakerMicId(parent);
 const links=normalizeConnections(system.connections);
 if(links.some(c=>c.kind==='Audio'&&paired(c,parent,m)))return 'body';
 if(links.some(c=>c.kind==='Audio'&&paired(c,h,m)))return 'head';
 return speakerMicTarget(row);
}
export function updateRadioParts(system,parent,quantity,withHead,withMic,micTarget='head',rewireMic=false){
 const components={...system.components,[parent]:quantity},h=headId(parent),m=speakerMicId(parent);
 const remoteHeads={...normalizeRemoteHeads(system.remoteHeads,system.components)};
 const hadHead=Object.hasOwn(remoteHeads,h),hadMic=Object.hasOwn(remoteHeads,m);
 const target=withHead&&micTarget!=='body'?h:parent;
 let connections=normalizeConnections(system.connections);
 // Remember whether the mic was attached to the head before removal; if it
 // remains selected, relocate just that audio link to the body without
 // guessing that the physical connector types remain the same.
 const headMic=connections.some(c=>c.kind==='Audio'&&paired(c,h,m));
 if(!withHead){delete remoteHeads[h];connections=connections.filter(c=>!touches(c,h));}
 if(!withMic){delete remoteHeads[m];connections=connections.filter(c=>!touches(c,m));}
 // An automatically created link has only the universal four fields. Cable
 // and connector data can be entered using the existing connection editor.
 if(withHead&&!hadHead){remoteHeads[h]=parent;connections.push({from:parent,to:h,kind:'Control',label:''});}
 if(withMic&&!hadMic){remoteHeads[m]=parent;connections.push({from:target,to:m,kind:'Audio',label:''});}
 // A deliberate change replaces only the old direct Audio link(s) between
 // this radio/head and mic. Retain a matching target link and its details.
 // Do not copy connector details to a different physical socket.
 if(withMic&&hadMic&&rewireMic){
  connections=connections.filter(c=>c.kind!=='Audio'||(!paired(c,parent,m)&&!paired(c,h,m))||paired(c,target,m));
  if(!connections.some(c=>c.kind==='Audio'&&paired(c,target,m)))connections.push({from:target,to:m,kind:'Audio',label:''});
 }
 if(withMic&&hadMic&&hadHead&&!withHead&&headMic&&!connections.some(c=>c.kind==='Audio'&&paired(c,parent,m))){
  connections.push({from:parent,to:m,kind:'Audio',label:''});
 }
 return {...system,components,remoteHeads,connections,diagramPositions:normalizeDiagramPositions(system.diagramPositions,graphComponents(components,remoteHeads))};
}
export function radioPartsError(system,parent,quantity,withHead,withMic,row,micTarget='head',rewireMic=false){
 const parts=system.remoteHeads||{};
 if(withHead&&!canUseRemoteHead(row)&&!Object.hasOwn(parts,headId(parent)))return 'Choose a radio that supports a separate control head.';
 if(withMic&&!canUseSpeakerMic(row)&&!Object.hasOwn(parts,speakerMicId(parent)))return 'Choose a radio for an integrated speaker microphone.';
 if((withHead||withMic)&&quantity!==1)return 'Radio accessories require a quantity of one radio in this system.';
 const next=updateRadioParts(system,parent,quantity,withHead,withMic,micTarget,rewireMic);
 if(graphCount(next)>MAX_GRAPH_NODES)return 'The diagram is limited to 30 components, including radio accessories.';
 if(next.connections.length>MAX_CONNECTIONS)return 'Remove a connection before adding radio accessories.';
 return '';
}
export function addWithRadioDefaults(system,id,row){
 const withHead=canUseRemoteHead(row)&&row.hasRemoteHead===true;
 const withMic=canUseSpeakerMic(row)&&row.hasSpeakerMic===true;
 const target=speakerMicTarget(row);
 const issue=radioPartsError(system,id,1,withHead,withMic,row,target);
 return issue?{issue,system}:{issue:'',system:updateRadioParts(system,id,1,withHead,withMic,target)};
}
export function unlinkRadioOrEquipment(system,id){
 const components={...system.components};delete components[id];
 const remoteHeads=normalizeRemoteHeads(system.remoteHeads,components);
 const valid=graphComponents(components,remoteHeads);
 return {...system,components,remoteHeads,connections:normalizeConnections(system.connections).filter(c=>Object.hasOwn(valid,c.from)&&Object.hasOwn(valid,c.to)),diagramPositions:normalizeDiagramPositions(system.diagramPositions,valid)};
}

// Apply explicit equipment-level settings to an existing single-radio link.
export function syncEquipmentRadioParts(system,id,row,previousRow={}){
 const q=Number(system.components?.[id]);
 if(!Object.hasOwn(system.components||{},id))return {system,changed:false};
 const selectedHead=canUseRemoteHead(row)&&row.hasRemoteHead===true;
 const selectedMic=canUseSpeakerMic(row)&&row.hasSpeakerMic===true;
 if(q!==1)return {system,changed:false,skipped:selectedHead||selectedMic};
 const existing=normalizeRemoteHeads(system.remoteHeads,system.components);
 // Backfill already-selected defaults on every save. Only remove an accessory
 // when its equipment default is explicitly changed from enabled to disabled.
 // Preserve manually configured system-only accessories otherwise.
 const head=selectedHead||(canUseRemoteHead(row)&&previousRow.hasRemoteHead!==true&&Object.hasOwn(existing,headId(id)));
 const mic=selectedMic||(canUseSpeakerMic(row)&&previousRow.hasSpeakerMic!==true&&Object.hasOwn(existing,speakerMicId(id)));
 const target=speakerMicTarget(row);
 // Backfill new accessories from the equipment default. A changed default
 // can move an existing mic; an unchanged default preserves overrides.
 const rewire=selectedHead&&selectedMic&&head&&mic&&(
  target!==speakerMicTarget(previousRow)||
  (previousRow.hasRemoteHead!==true&&!Object.hasOwn(existing,headId(id)))
 );
 const hadHead=Object.hasOwn(existing,headId(id)),hadMic=Object.hasOwn(existing,speakerMicId(id));
 if(!rewire&&head===hadHead&&mic===hadMic)return {system,changed:false};
 const issue=radioPartsError(system,id,q,head,mic,row,target,rewire);
 if(issue)return {system,changed:false,issue};
 const next=updateRadioParts(system,id,q,head,mic,target,rewire);
 const changed=head!==hadHead||mic!==hadMic||JSON.stringify(next.connections)!==JSON.stringify(normalizeConnections(system.connections));
 return {system:changed?next:system,changed};
}
