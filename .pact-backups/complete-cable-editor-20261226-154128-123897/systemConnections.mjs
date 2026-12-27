export const CONNECTION_TYPES=['DC power','AC power','RF / coax','Audio','Data / USB','Ethernet','Wireless','Bluetooth','Control','Ground','Other'];
export const MAX_CONNECTIONS=20;
export const isPhysicalConnection=kind=>kind!=='Wireless'&&kind!=='Bluetooth';
export const CONNECTOR_LOCATIONS=['equipment','attached'];
export const connectorLocation=(connection,end)=>connection?.[end+'ConnectorLocation']==='attached'?'attached':'equipment';
export const connectorLocationLabel=(connection,end)=>connectorLocation(connection,end)==='attached'?'Attached cable':'Equipment-mounted';
export const CONNECTOR_LIMITS={fromConnector:60,toConnector:60,cableType:80,notes:200};
export const CONNECTOR_OPTIONS={
 'RF / coax':['SMA male','SMA female','RP-SMA male','RP-SMA female','BNC male','BNC female','N-type male','N-type female','PL-259','SO-239','TNC male','TNC female','MCX male','MCX female','U.FL'],
 'DC power':['Anderson Powerpole','XT60 male','XT60 female','XT90 male','XT90 female','SAE','DC barrel plug','DC barrel jack','Ring terminal','Spade terminal','Bare wire','Battery clip','USB-C'],
 'AC power':['NEMA 5-15P','NEMA 5-15R','IEC C13','IEC C14','IEC C7','IEC C8','Hardwired'],
 'Audio':['3.5 mm TRS plug','3.5 mm TRS jack','3.5 mm TRRS plug','3.5 mm TRRS jack','2.5 mm plug','2.5 mm jack','6.35 mm TRS','XLR male','XLR female','RCA','Modular microphone connector','8-pin microphone connector'],
 'Data / USB':['USB-A plug','USB-A receptacle','USB-B plug','USB-B receptacle','USB-C plug','USB-C receptacle','Micro-USB','Mini-USB','DB9 male','DB9 female','3.5 mm TRRS','DIN','Mini-DIN'],
 'Ethernet':['RJ45 plug','RJ45 jack','M12','SFP'],
 'Control':['DB9 male','DB9 female','DIN','Mini-DIN','RJ45','3.5 mm TRS','2.5 mm','Screw terminal','Bare wire'],
 'Ground':['Ring terminal','Spade terminal','Ground lug','Bare wire','Binding post'],
 'Other':[]
};
export function connectorOptions(kind){
 return kind==='Other'?[...new Set(Object.values(CONNECTOR_OPTIONS).flat())]:CONNECTOR_OPTIONS[kind]||[];
}
export function connectionDescription(c){
 const describe=end=>(c[end+'Connector']||'Unspecified')+(connectorLocation(c,end)==='attached'?' (attached cable)':'');
 return [c.kind,c.label,c.cableType,c.fromConnector||c.toConnector?describe('from')+' → '+describe('to'):''].filter(Boolean).join(' · ');
}
export const connectionKey=c=>JSON.stringify([...[c.from,c.to].sort(),c.kind]);
export function normalizeConnections(value){
 return Array.isArray(value)?value.map(c=>{
  const out={from:String(c?.from??''),to:String(c?.to??''),kind:String(c?.kind??''),label:String(c?.label??'').trim()};
  for(const field of Object.keys(CONNECTOR_LIMITS)){
   if(field!=='notes'&&!isPhysicalConnection(out.kind))continue;
   const text=typeof c?.[field]==='string'?c[field].trim():'';
   if(text)out[field]=text;
  }
  // Omit default locations to preserve the exact shape of legacy records.
  if(isPhysicalConnection(out.kind))for(const end of ['from','to']){
   if(out[end+'Connector']&&c?.[end+'ConnectorLocation']==='attached')out[end+'ConnectorLocation']='attached';
  }
  return out;
 }):[];
}
export function connectionError(connections,components){
 if(!Array.isArray(connections)||connections.length>MAX_CONNECTIONS)return 'Choose up to '+MAX_CONNECTIONS+' connections.';
 const seen=new Set();
 for(const c of connections){
  if(!c||typeof c.from!=='string'||typeof c.to!=='string'||c.from===c.to||!Object.hasOwn(components,c.from)||!Object.hasOwn(components,c.to))return 'Each connection must link two different equipment components in this system.';
  if(!CONNECTION_TYPES.includes(c.kind)||typeof c.label!=='string'||c.label.length>60)return 'Choose a valid connection type and a label of up to 60 characters.';
  for(const [field,max] of Object.entries(CONNECTOR_LIMITS)){
   if(Object.hasOwn(c,field)&&(typeof c[field]!=='string'||c[field].length>max))return 'A connector, cable type, or connection note is too long or invalid.';
   if(field!=='notes'&&!isPhysicalConnection(c.kind)&&c[field])return 'Wireless connections do not use physical connector or cable fields.';
  }
  for(const end of ['from','to']){
   const field=end+'ConnectorLocation';
   if(Object.hasOwn(c,field)&&(!isPhysicalConnection(c.kind)||!CONNECTOR_LOCATIONS.includes(c[field])||typeof c[end+'Connector']!=='string'||!c[end+'Connector'].trim()))return 'Choose a valid connector location for a physical connector.';
  }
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
