import {normalizeConnections,CONNECTION_TYPES,MAX_CONNECTIONS} from './systemConnections.mjs';
import {topologyPositions} from './diagramTopology.mjs';
export const NODE_W=204,NODE_H=58,GRID=8,MAX_COORD=8000;
export function normalizeDiagramPositions(value,components){
 const out={};
 if(value&&typeof value==='object'&&!Array.isArray(value))for(const [id,p] of Object.entries(value)){
  if(Object.hasOwn(components,id)&&Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=MAX_COORD))out[id]=[p[0],p[1]];
 }
 return out;
}
export const snapCoordinate=n=>Math.max(0,Math.min(MAX_COORD,Math.round(n/GRID)*GRID));
export function makeSchematic(components,connections,positions={},editing=false){
 const automatic=topologyPositions(components,connections);
 const nodeHeight=NODE_H;
 const memberMap=Object.fromEntries(components.map(c=>[c.id,1]));
 const saved=normalizeDiagramPositions(positions,memberMap);
 const cols=Math.min(3,Math.max(1,components.length));
 const defaults=components.map(c=>({id:c.id,x:automatic[c.id][0],y:automatic[c.id][1]}));
 const nodes=[];const occupied=[];
 const gap=8;
 function overlaps(x,y){return occupied.some(n=>x<n.x+n.w+gap&&x+NODE_W+gap>n.x&&y<n.y+n.h+gap&&y+nodeHeight+gap>n.y);}
 function freePosition(x,y){
  if(!overlaps(x,y))return [x,y];
  // Preserve the original position if it fits. Otherwise try the closest
  // nearby clear location, without changing the stored coordinates.
  const candidates=[];
  for(const n of occupied){
   candidates.push([Math.ceil((n.x+n.w+gap)/GRID)*GRID,y],[Math.floor((n.x-NODE_W-gap)/GRID)*GRID,y],
    [x,Math.ceil((n.y+n.h+gap)/GRID)*GRID],[x,Math.floor((n.y-nodeHeight-gap)/GRID)*GRID]);
  }
  candidates.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));
  const nearby=candidates.find(([xx,yy])=>xx>=0&&yy>=0&&xx<=MAX_COORD&&yy<=MAX_COORD&&!overlaps(xx,yy));
  if(nearby)return nearby;
  for(let i=0;i<200;i++){
   const xx=24+(i%cols)*272,yy=24+Math.floor(i/cols)*156;
   if(!overlaps(xx,yy))return [xx,yy];
  }
  return [x,y];
 }
 for(const n of defaults.filter(n=>saved[n.id]).sort((a,b)=>saved[a.id][1]-saved[b.id][1]||saved[a.id][0]-saved[b.id][0])){
  const [x,y]=freePosition(...saved[n.id]);const item={id:n.id,x,y,w:NODE_W,h:nodeHeight};nodes.push(item);occupied.push(item);
 }
 for(const n of defaults.filter(n=>!saved[n.id])){
  let {x,y}=n;
  if(overlaps(x,y)){
   // Put newly added equipment in the first free grid slot.
   for(let i=0;i<200;i++){
    const xx=24+(i%cols)*272,yy=24+Math.floor(i/cols)*156;
    if(!overlaps(xx,yy)){x=xx;y=yy;break;}
   }
  }
  const item={id:n.id,x,y,w:NODE_W,h:nodeHeight};nodes.push(item);occupied.push(item);
 }
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const laneByPair=new Map(),portsUsed=new Map(),routed=[];
 // Center-first connector ports; neighboring ports occupy symmetric offsets.
 const sideSlots={left:[nodeHeight/2,nodeHeight/2-14,nodeHeight/2+14],
  right:[nodeHeight/2,nodeHeight/2-14,nodeHeight/2+14],
  top:[NODE_W/2,NODE_W/2-26,NODE_W/2+26,NODE_W/2-52,NODE_W/2+52,NODE_W/2-78,NODE_W/2+78],
  bottom:[NODE_W/2,NODE_W/2-26,NODE_W/2+26,NODE_W/2-52,NODE_W/2+52,NODE_W/2-78,NODE_W/2+78]};
 const portCount=(node,side)=>portsUsed.get(node.id+'|'+side)||0;
 function portPoint(node,side){
  const slots=sideSlots[side],offset=slots[portCount(node,side)%slots.length];
  return side==='left'?[node.x,node.y+offset]:side==='right'?[node.x+node.w,node.y+offset]:side==='top'?[node.x+offset,node.y]:[node.x+offset,node.y+node.h];
 }
 function claimPort(node,side){portsUsed.set(node.id+'|'+side,portCount(node,side)+1);}
 function hasRoom(node,side){return portCount(node,side)<sideSlots[side].length;}
 function intersects(points,a,b){
  return nodes.filter(n=>n.id!==a.id&&n.id!==b.id).some(n=>points.slice(1).some((p,i)=>{
   const q=points[i],left=n.x-4,right=n.x+n.w+4,top=n.y-4,bottom=n.y+n.h+4;
   return p[0]===q[0]?p[0]>left&&p[0]<right&&Math.max(p[1],q[1])>top&&Math.min(p[1],q[1])<bottom:p[1]>top&&p[1]<bottom&&Math.max(p[0],q[0])>left&&Math.min(p[0],q[0])<right;
  }));
 }
 const edges=normalizeConnections(connections).map((c,index)=>({...c,index})).filter(c=>byId.has(c.from)&&byId.has(c.to)&&c.from!==c.to&&CONNECTION_TYPES.includes(c.kind)).slice(0,MAX_CONNECTIONS).map(c=>{
  const a=byId.get(c.from),b=byId.get(c.to),dx=b.x-a.x,dy=b.y-a.y;
  const pair=[c.from,c.to].sort().join('|'),lane=laneByPair.get(pair)||0;laneByPair.set(pair,lane+1);
  const candidates=[];
  const bottom=Math.max(...nodes.map(n=>n.y+n.h))+24+lane*8;
  const right=Math.max(...nodes.map(n=>n.x+n.w))+24+lane*8;
  if(Math.abs(dx)>=Math.abs(dy)||Math.abs(dx)>=NODE_W+8){
   const aSide=dx>=0?'right':'left',bSide=dx>=0?'left':'right';
   const [x1,y1]=portPoint(a,aSide),[x2,y2]=portPoint(b,bSide);
   const mid=(x1+x2)/2+lane*3;
   candidates.push({aSide,bSide,points:[[x1,y1],[mid,y1],[mid,y2],[x2,y2]],lx:mid,ly:(y1+y2)/2-9});
  }
  if(Math.abs(dy)>Math.abs(dx)||Math.abs(dy)>=nodeHeight+8){
   const aSide=dy>=0?'bottom':'top',bSide=dy>=0?'top':'bottom';
   const [x1,y1]=portPoint(a,aSide),[x2,y2]=portPoint(b,bSide);
   const mid=(y1+y2)/2+lane*3;
   candidates.push({aSide,bSide,points:[[x1,y1],[x1,mid],[x2,mid],[x2,y2]],lx:(x1+x2)/2,ly:mid-9});
  }
  const [ax,ay]=portPoint(a,'bottom'),[bx,by]=portPoint(b,'bottom');
  candidates.push({aSide:'bottom',bSide:'bottom',points:[[ax,ay],[ax,bottom],[bx,bottom],[bx,by]],lx:(ax+bx)/2,ly:bottom-8});
  const [rx,ry]=portPoint(a,'right'),[sx,sy]=portPoint(b,'right');
  candidates.push({aSide:'right',bSide:'right',points:[[rx,ry],[right,ry],[right,sy],[sx,sy]],lx:right-10,ly:(ry+sy)/2-8});
  const clear=candidates.filter(r=>!intersects(r.points,a,b));
  const routeCost=r=>{
   let cost=0;
   for(let i=1;i<r.points.length;i++){
    const p=r.points[i-1],q=r.points[i];
    cost+=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(p[0]===q[0]&&p[1]===q[1])continue;
    for(const prior of routed)for(let j=1;j<prior.length;j++){
     const u=prior[j-1],v=prior[j];
     const horizontal=p[1]===q[1],otherHorizontal=u[1]===v[1];
     if(horizontal===otherHorizontal)continue;
     const h=horizontal?[p,q]:[u,v],w=horizontal?[u,v]:[p,q];
     if(w[0][0]>Math.min(h[0][0],h[1][0])&&w[0][0]<Math.max(h[0][0],h[1][0])&&h[0][1]>Math.min(w[0][1],w[1][1])&&h[0][1]<Math.max(w[0][1],w[1][1]))cost+=90;
    }
   }
   return cost+(hasRoom(a,r.aSide)&&hasRoom(b,r.bSide)?0:180);
  };
  const chosen=[...(clear.length?clear:candidates)].sort((u,v)=>routeCost(u)-routeCost(v))[0];
  claimPort(a,chosen.aSide);claimPort(b,chosen.bSide);routed.push(chosen.points);
  return {...c,path:chosen.points.map((p,i)=>(i?'L ':'M ')+p.join(' ')).join(' '),points:chosen.points,labelX:chosen.lx,labelY:chosen.ly};
 });
 const minX=editing?0:Math.max(0,(nodes.length?Math.min(...nodes.map(n=>n.x)):24)-16);
 const minY=editing?0:Math.max(0,(nodes.length?Math.min(...nodes.map(n=>n.y)):24)-20);
 const right=Math.max(editing?760:0,...nodes.map(n=>n.x+n.w+24),...edges.flatMap(e=>e.points.map(p=>p[0]+24)),minX+240);
 const bottom=Math.max(editing?420:0,...nodes.map(n=>n.y+n.h+24),...edges.flatMap(e=>e.points.map(p=>p[1]+24)),minY+115);
 return {nodes,edges,minX,minY,width:right-minX,height:bottom-minY};
}
export const positionsFromNodes=nodes=>Object.fromEntries(nodes.map(n=>[n.id,[Math.round(n.x),Math.round(n.y)]]));
export function compactEquipmentName(name,type){
 // A shorter visual name, while preserving the full name in accessible labels.
 const raw=String(name||'Equipment');
 const words=raw.replace(/\b(?:portable power box|mobile radio|handheld radio|base radio|HF transceiver|LiFePO4 battery)\b/gi,'').replace(/\s+/g,' ').trim()||raw;
 const parts=words.split(' ');const lines=[''];
 for(const word of parts){
  if((lines[lines.length-1]+' '+word).trim().length<=25){lines[lines.length-1]=(lines[lines.length-1]+' '+word).trim();}
  else if(lines.length<2){if(!lines[lines.length-1])lines[lines.length-1]=word.slice(0,24)+'…';else lines.push(word.length>25?word.slice(0,24)+'…':word);}
  else {lines[1]=lines[1].slice(0,24)+'…';break;}
 }
 return lines.filter(Boolean).slice(0,2);
}
