export const CONNECTION_TYPES=['DC power','AC power','RF / coax','Audio','Data / USB','Ethernet','Wireless','Control','Ground','Other'];
export const MAX_CONNECTIONS=20;
export const connectionKey=c=>JSON.stringify([...[c.from,c.to].sort(),c.kind]);
export function normalizeConnections(value){
 return Array.isArray(value)?value.map(c=>({from:String(c?.from??''),to:String(c?.to??''),kind:String(c?.kind??''),label:String(c?.label??'').trim()})):[];
}
export function connectionError(connections,components){
 if(!Array.isArray(connections)||connections.length>MAX_CONNECTIONS)return 'Choose up to '+MAX_CONNECTIONS+' connections.';
 const seen=new Set();
 for(const c of connections){
  if(!c||typeof c.from!=='string'||typeof c.to!=='string'||c.from===c.to||!Object.hasOwn(components,c.from)||!Object.hasOwn(components,c.to))return 'Each connection must link two different equipment components in this system.';
  if(!CONNECTION_TYPES.includes(c.kind)||typeof c.label!=='string'||c.label.length>60)return 'Choose a valid connection type and a label of up to 60 characters.';
  const key=connectionKey(c);if(seen.has(key))return 'That connection type already links those components.';seen.add(key);
 }
 return '';
}
export function removeComponentConnections(connections,id){return normalizeConnections(connections).filter(c=>c.from!==id&&c.to!==id);}

// A deterministic left-to-right layout. Edges represent only member-entered connections.
// Non-adjacent/backward connections use a lower routing lane, avoiding equipment boxes.
export function buildLineDiagram(components,connections){
 const ids=components.map(c=>c.id),idSet=new Set(ids);
 const links=normalizeConnections(connections).filter(c=>idSet.has(c.from)&&idSet.has(c.to)&&c.from!==c.to&&CONNECTION_TYPES.includes(c.kind)).slice(0,MAX_CONNECTIONS);
 const level=new Map(), incoming=new Set(links.map(c=>c.to)), outgoing=new Map(ids.map(id=>[id,[]]));
 links.forEach(c=>outgoing.get(c.from).push(c.to));
 const walk=start=>{
  if(level.has(start))return;
  level.set(start,0);const queue=[start];
  while(queue.length){const id=queue.shift();for(const candidate of outgoing.get(id)){if(!level.has(candidate)){level.set(candidate,level.get(id)+1);queue.push(candidate);}}}
 };
 ids.filter(id=>!incoming.has(id)&&outgoing.get(id).length).forEach(walk);
 ids.filter(id=>outgoing.get(id).length||incoming.has(id)).forEach(walk);
 const maxConnected=Math.max(0,...level.values());
 const isolated=ids.filter(id=>!level.has(id));
 isolated.forEach((id,i)=>level.set(id,links.length?i%Math.min(3,maxConnected+1):i%Math.min(3,Math.max(1,ids.length))));
 const groups=new Map();ids.forEach(id=>{const l=level.get(id);if(!groups.has(l))groups.set(l,[]);groups.get(l).push(id);});
 const w=220,h=76,dx=315,dy=108,pad=24;
 const nodes=ids.map(id=>{const col=level.get(id),row=groups.get(col).indexOf(id);return {id,col,row,x:pad+col*dx,y:pad+row*dy,w,h};});
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const baseHeight=Math.max(h+2*pad,...nodes.map(n=>n.y+n.h+pad));
 let extra=0;const lanes=new Map();
 const edges=links.map((c,i)=>{
  const a=byId.get(c.from),b=byId.get(c.to);
  const pair=[c.from,c.to].sort().join('|'),index=lanes.get(pair)||0;lanes.set(pair,index+1);
  const ay=a.y+h/2+index*5-15,by=b.y+h/2+index*5-15;
  let path,labelX,labelY;
  if(b.col===a.col+1){
   const mid=(a.x+w+b.x)/2+index*5-15;
   path='M '+(a.x+w)+' '+ay+' H '+mid+' V '+by+' H '+b.x;labelX=mid;labelY=(ay+by)/2-8-index*12;
  }else if(a.col===b.col){
   const lane=a.x+w+18+index*9;
   path='M '+(a.x+w)+' '+ay+' H '+lane+' V '+by+' H '+(b.x+w);labelX=lane+4;labelY=(ay+by)/2-6;
  }else{
   const lane=baseHeight+18+extra++*28;
   const ax=a.x+w+17+index*6,bx=b.x-15-index*6;
   path='M '+(a.x+w)+' '+ay+' H '+ax+' V '+lane+' H '+bx+' V '+by+' H '+b.x;labelX=(ax+bx)/2;labelY=lane-7;
  }
  return {...c,path,labelX,labelY};
 });
 return {nodes,edges,width:Math.max(268,...nodes.map(n=>n.x+n.w+(links.some(c=>byId.get(c.from)?.col===byId.get(c.to)?.col)?110:24))),height:baseHeight+extra*28+12};
}
