import {normalizeConnections,CONNECTION_TYPES,cableConfiguration} from './systemConnections.mjs';
import {compactConnectorName} from './diagramBadges.mjs';
const power=k=>k==='DC power'||k==='AC power';
const radio=c=>c.category==='radio'||/transceiver|mobile radio|handheld radio|base station|repeater/i.test(c.type||'');
const antenna=c=>c.category==='antenna'||/antenna/i.test(c.type||'');
const computer=c=>['computing','digital','networking'].includes(c.category)||/computer|laptop|tablet|interface|modem|router/i.test(c.type||'');
function powerRank(c){
 const type=c.type||'';
 if(/battery|solar|generator/i.test(type))return 0;
 if(c.category==='power'||/power supply|charger|distribution|power box/i.test(type))return 1;
 return 2;
}
function preferred(parent,child,edge){
 const k=edge.kind;
 if(power(k)){
  const a=powerRank(parent),b=powerRank(child);
  return a!==b?[b>a?1:-1,0]:[edge.from===parent.id?1:-1,0];
 }
 if(k==='RF / coax'){
  if(antenna(child)||radio(parent)&&!radio(child))return [0,-1];
  if(antenna(parent)||radio(child)&&!radio(parent))return [0,1];
  return [0,edge.from===parent.id?-1:1];
 }
 if(k==='Data / USB'||k==='Ethernet'){
  if(computer(parent)&&radio(child))return [0,-1];
  return [0,1];
 }
 if(k==='Ground')return [0,1];
 if(k==='Audio'||k==='Bluetooth'||k==='Wireless'||k==='Control'){
  return !radio(parent)&&radio(child)?[-1,0]:[1,0];
 }
 return [edge.from===parent.id?1:-1,0];
}
const key=p=>p.join(':');
const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
function crosses(a,b,c,d){
 const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0;
}
function onSegment(a,b,p){
 return (b[0]-a[0])*(p[1]-a[1])===(b[1]-a[1])*(p[0]-a[0])&&
  p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&
  p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]);
}
// Deterministic graph heuristic: anchor a radio, prioritize physically meaningful
// directions, then choose available cells by distance, intervening nodes and crossings.
export function topologyPositions(components,raw){
 const byId=new Map(components.map(c=>[c.id,c]));
 const ids=[...byId.keys()];
 const links=normalizeConnections(raw).filter(e=>byId.has(e.from)&&byId.has(e.to)&&e.from!==e.to&&CONNECTION_TYPES.includes(e.kind));
 const removable=links.filter(e=>cableConfiguration(e)==='removable'&&(e.fromConnector||e.toConnector||e.fromCableConnector||e.toCableConnector));
 const completeWidth=e=>['fromConnector','fromCableConnector','toCableConnector','toConnector'].reduce((sum,k)=>sum+Math.max(15,Math.ceil((compactConnectorName(e[k])||'?').length*4.9+6)),0);
 const xStep=removable.length?Math.max(272,Math.ceil((204+Math.max(...removable.map(completeWidth))+36)/8)*8):272;
 const yStep=removable.length?152:136;
 const neighbors=new Map(ids.map(id=>[id,[]]));
 for(const e of links){neighbors.get(e.from).push({id:e.to,e});neighbors.get(e.to).push({id:e.from,e});}
 const seen=new Set(),groups=[];
 for(const id of ids){
  if(seen.has(id))continue;
  const queue=[id],group=[];seen.add(id);
  while(queue.length){const n=queue.shift();group.push(n);for(const link of neighbors.get(n)){if(!seen.has(link.id)){seen.add(link.id);queue.push(link.id);}}}
  groups.push(group);
 }
 groups.sort((a,b)=>b.length-a.length||ids.indexOf(a[0])-ids.indexOf(b[0]));
 const result={};let rowOffset=0;const isolated=[];
 for(const group of groups){
  if(group.length===1){isolated.push(group[0]);continue;}
  const rank=id=>(radio(byId.get(id))?100:0)+neighbors.get(id).length*4+(powerRank(byId.get(id))===0?1:0);
  const anchor=[...group].sort((a,b)=>rank(b)-rank(a)||ids.indexOf(a)-ids.indexOf(b))[0];
  const placed=new Map([[anchor,[0,0]]]),used=new Set(['0:0']);
  while(placed.size<group.length){
   const remaining=group.filter(id=>!placed.has(id));
   const linkedCount=id=>neighbors.get(id).filter(n=>placed.has(n.id)).length;
   remaining.sort((a,b)=>linkedCount(b)-linkedCount(a)||rank(b)-rank(a)||ids.indexOf(a)-ids.indexOf(b));
   const id=remaining[0],near=neighbors.get(id).filter(n=>placed.has(n.id));
   const candidates=new Map();
   for(const n of near){
    const p=placed.get(n.id);
    for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
     if(!dx&&!dy||Math.abs(dx)+Math.abs(dy)>4)continue;
     const next=[p[0]+dx,p[1]+dy];if(!used.has(key(next)))candidates.set(key(next),next);
    }
   }
   if(!candidates.size){for(let i=1;i<=group.length*2;i++){const p=[i,0];if(!used.has(key(p))){candidates.set(key(p),p);break;}}}
   const oldEdges=links.filter(e=>placed.has(e.from)&&placed.has(e.to));
   const score=p=>{
    let value=.04*(Math.abs(p[0])+Math.abs(p[1]));
    for(const n of near){
     const q=placed.get(n.id),[dx,dy]=preferred(byId.get(n.id),byId.get(id),n.e),vx=p[0]-q[0],vy=p[1]-q[1];
     // Strong preference for the desired axis and direction, but a short clear
     // alternate route wins over a long or intersecting preferred route.
     value+=dist(p,q)*7;
     if(dx){value+=Math.abs(vy)*5;if(vx*dx<=0)value+=14;}
     if(dy){value+=Math.abs(vx)*5;if(vy*dy<=0)value+=14;}
     for(const [other,r] of placed)if(other!==n.id&&onSegment(p,q,r))value+=28;
     for(const e of oldEdges)if(e.from!==n.id&&e.to!==n.id&&crosses(p,q,placed.get(e.from),placed.get(e.to)))value+=18;
    }
    return value;
   };
   const next=[...candidates.values()].sort((a,b)=>score(a)-score(b)||a[1]-b[1]||a[0]-b[0])[0];
   placed.set(id,next);used.add(key(next));
  }
  const minX=Math.min(...[...placed.values()].map(p=>p[0])),minY=Math.min(...[...placed.values()].map(p=>p[1]));
  const maxX=Math.max(...[...placed.values()].map(p=>p[0])),maxY=Math.max(...[...placed.values()].map(p=>p[1]));
  if(maxX-minX>29||rowOffset+maxY-minY>55){
   // Extreme graphs stay within the existing Firestore coordinate bounds.
   return Object.fromEntries(ids.map((id,i)=>[id,[24+(i%3)*xStep,24+Math.floor(i/3)*yStep]]));
  }
  for(const [id,p] of placed)result[id]=[24+(p[0]-minX)*xStep,24+(p[1]-minY+rowOffset)*yStep];
  rowOffset+=maxY-minY+2;
 }
 isolated.forEach((id,i)=>{result[id]=[24+(i%3)*xStep,24+(rowOffset+Math.floor(i/3))*yStep];});
 if(Object.values(result).some(p=>p.some(n=>n>8000)))return Object.fromEntries(ids.map((id,i)=>[id,[24+(i%3)*xStep,24+Math.floor(i/3)*yStep]]));
 return result;
}
