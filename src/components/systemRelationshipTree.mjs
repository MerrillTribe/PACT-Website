// Display-only, deterministic spanning forest of the saved undirected graph.
import {normalizeConnections,CONNECTION_TYPES,cableConfiguration} from './systemConnections.mjs';
import {compactConnectorName} from './diagramBadges.mjs';

export const RELATION_COLORS={'DC power':'#b45309','AC power':'#b45309','RF / coax':'#2563eb','Audio':'#7c3aed','Data / USB':'#0891b2','Ethernet':'#0891b2','Wireless':'#087f5b','Bluetooth':'#4f46e5','Control':'#7c3aed','Ground':'#64748b','Other':'#64748b'};
export const wirelessRelation=edge=>edge?.kind==='Wireless'||edge?.kind==='Bluetooth';
const otherEnd=(edge,id)=>edge.from===id?edge.to:edge.from;

export function buildRelationshipForest(components,rawConnections){
 const ids=components.map(c=>c.id),known=new Set(ids);
 const links=normalizeConnections(rawConnections).map((c,index)=>({...c,index})).filter(c=>known.has(c.from)&&known.has(c.to)&&c.from!==c.to&&CONNECTION_TYPES.includes(c.kind));
 const adjacency=new Map(ids.map(id=>[id,[]])),incoming=new Set();
 for(const edge of links){adjacency.get(edge.from).push(edge);adjacency.get(edge.to).push(edge);incoming.add(edge.to);}
 const visited=new Map(),order=new Map(),treeEdges=new Set(),groups=[],isolated=[];
 function walk(id,parent=null,edge=null){
  const node={id,parent,edge,children:[],crossLinks:[]};
  order.set(id,order.size);visited.set(id,node);
  // Prefer stored outgoing endpoints for a natural power/RF chain. These
  // are layout hints only: connections are undirected relationships.
  const adjacent=[...adjacency.get(id)].sort((a,b)=>Number(b.from===id)-Number(a.from===id)||a.index-b.index);
  for(const link of adjacent){
   const next=otherEnd(link,id);
   if(visited.has(next))continue;
   treeEdges.add(link.index);
   node.children.push(walk(next,id,link));
  }
  return node;
 }
 const connected=ids.filter(id=>adjacency.get(id).length>0);
 for(const id of connected){
  if(visited.has(id))continue;
  // Keep disconnected groups in the original inventory order, while picking
  // the best starting equipment independently within each group.
  const cluster=new Set([id]),queue=[id];
  while(queue.length){
   const current=queue.shift();
   for(const link of adjacency.get(current)){
    const next=otherEnd(link,current);
    if(!cluster.has(next)){cluster.add(next);queue.push(next);}
   }
  }
  const root=connected.find(candidate=>cluster.has(candidate)&&!incoming.has(candidate))||id;
  groups.push(walk(root));
 }
 for(const id of ids)if(!visited.has(id))isolated.push(walk(id));
 // Every non-tree edge appears exactly once, attached to the later endpoint.
 // Loops and parallel connection types therefore never duplicate equipment.
 for(const edge of links)if(!treeEdges.has(edge.index)){
  const id=order.get(edge.from)>order.get(edge.to)?edge.from:edge.to;
  visited.get(id).crossLinks.push({edge,otherId:otherEnd(edge,id)});
 }
 return {groups,isolated};
}

export function relationshipConnectorChain(edge,startId){
 const config=cableConfiguration(edge);
 let values=config==='removable'?[edge.fromConnector,edge.fromCableConnector,edge.toCableConnector,edge.toConnector]:[edge.fromConnector,edge.toConnector];
 if(!values.some(Boolean)||wirelessRelation(edge)||config==='hardwired')return {compact:'',full:'',endGroups:[]};
 if(startId===edge.to)values=values.reverse();
 const compact=values.map(v=>v?compactConnectorName(v):'?'),full=values.map(v=>v||'Unspecified');
 const items=compact.map((label,i)=>({label,full:full[i]})),mid=items.length/2;
 return {compact:compact.join(' — '),full:full.join(' — '),endGroups:[items.slice(0,mid),items.slice(mid)]};
}


export function relationshipRailStack(edge,startId){
 const chain=relationshipConnectorChain(edge,startId);
 if(!chain.endGroups.length)return {before:[],after:[]};
 const [first,second]=chain.endGroups;
 const config=cableConfiguration(edge),reversed=startId===edge.to;
 if(config==='removable'||config==='legacy')return {before:first,after:second};
 if(config==='direct'||config==='both-attached')return {before:[],after:[...first,...second]};
 if(config==='from-attached'||config==='to-attached'){
  const attachedToFirst=(config==='from-attached')!==reversed;
  const pair=[...first,...second];
  return attachedToFirst?{before:[],after:pair}:{before:pair,after:[]};
 }
 return {before:first,after:second};
}
