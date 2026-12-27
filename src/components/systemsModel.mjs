import {normalizeConnections,connectionError} from './systemConnections.mjs';
import {normalizeDiagramPositions} from './diagramLayout.mjs';
import {normalizeRemoteHeads,validRemoteHeads,graphComponents} from './systemRemoteHeads.mjs';
export const systemTypes=['Handheld station','Mobile station','Home base station','Portable VHF/UHF station','Portable HF station','Winlink station','Portable repeater','Digital network node','Emergency power system','Other'];
export const portabilityOptions=['Hand-carried','Vehicle transport','Fixed installation','Other / not specified'];
export const MAX_COMPONENTS=30;
export const blankSystem=()=>({name:'',type:'Portable VHF/UHF station',portability:'Other / not specified',setupMinutes:'',powerRequirements:'',notes:'',available:false,components:{},remoteHeads:{},connections:[],diagramPositions:{}});
const plainMap=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function normalizeSystem(d){
 const components=Object.fromEntries(Object.entries(d.components||{}).map(([id,q])=>[id,Number(q)]));
 const remoteHeads=normalizeRemoteHeads(d.remoteHeads,components);
 return {name:String(d.name??'').trim(),type:String(d.type??''),portability:String(d.portability??''),setupMinutes:d.setupMinutes===''||d.setupMinutes==null?null:Number(d.setupMinutes),powerRequirements:String(d.powerRequirements??'').trim(),notes:String(d.notes??'').trim(),available:d.available===true,components,remoteHeads,connections:normalizeConnections(d.connections),diagramPositions:normalizeDiagramPositions(d.diagramPositions,graphComponents(components,remoteHeads))};
}
export function validComponents(c){
 return plainMap(c)&&Object.keys(c).length>0&&Object.keys(c).length<=MAX_COMPONENTS&&Object.entries(c).every(([id,q])=>/^[A-Za-z0-9]{20}$/.test(id)&&Number.isInteger(q)&&q>=1&&q<=99);
}
export function systemError(d){
 if(!d.name||d.name.length>120)return 'Enter a system name (up to 120 characters).';
 if(!systemTypes.includes(d.type)||!portabilityOptions.includes(d.portability))return 'Select a valid system type and portability.';
 if(d.setupMinutes!==null&&(!Number.isInteger(d.setupMinutes)||d.setupMinutes<0||d.setupMinutes>1440))return 'Enter setup time in whole minutes (0–1440), or leave blank.';
 if(d.powerRequirements.length>300||d.notes.length>300)return 'A system field is too long.';
 if(!validComponents(d.components))return 'Select 1–30 equipment records, with a valid quantity for each.';
 if(!validRemoteHeads(d.remoteHeads||{},d.components))return 'Check radio accessories and the 30-component diagram limit.';
 return connectionError(d.connections||[],graphComponents(d.components,d.remoteHeads));
}
// Resolve references by member AND document ID, never by ID alone. Missing,
// foreign, or malformed references are incomplete, never deployable.
export function evaluateSystems(systems,equipment){
 const byOwner=new Map();
 for(const r of equipment){if(!byOwner.has(r.memberId))byOwner.set(r.memberId,new Map());byOwner.get(r.memberId).set(r.id,r);}
 const results=systems.map(s=>{
  const entries=plainMap(s.components)?Object.entries(s.components):[];
  const owner=byOwner.get(s.memberId)||new Map();
  const components=entries.slice(0,MAX_COMPONENTS).map(([id,q])=>({id,quantity:q,equipment:typeof id==='string'?owner.get(id):undefined}));
  const complete=validComponents(s.components)&&components.every(c=>c.equipment&&Number.isInteger(c.equipment.quantity)&&c.equipment.quantity>=c.quantity);
  const componentAvailable=complete&&components.every(c=>c.equipment.available===true);
  const individuallyAvailable=s.available===true&&componentAvailable;
  const capabilities=[...new Set(components.flatMap(c=>Array.isArray(c.equipment?.capabilities)?c.equipment.capabilities:[]))];
  return {...s,componentsResolved:components,complete,componentAvailable,individuallyAvailable,capabilities,conflicts:[],shared:[]};
 });
 const uses=new Map();
 for(const s of results)for(const c of s.componentsResolved){
  if(!c.equipment||!Number.isInteger(c.quantity)||c.quantity<1)continue;
  const key=JSON.stringify([s.memberId,c.id]);
  if(!uses.has(key))uses.set(key,[]);
  uses.get(key).push({s,c});
 }
 for(const list of uses.values()){
  if(list.length>1){
   for(const {s,c} of list)s.shared.push(c.id);
   const available=list.filter(({s})=>s.individuallyAvailable);
   if(available.reduce((sum,{c})=>sum+c.quantity,0)>list[0].c.equipment.quantity)
    for(const {s,c} of available)s.conflicts.push(c.id);
  }
 }
 return results;
}
