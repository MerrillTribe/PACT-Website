import {buildLineDiagram,normalizeConnections,CONNECTION_TYPES,MAX_CONNECTIONS} from './systemConnections.mjs';
export const NODE_W=204,NODE_H=82,GRID=8,MAX_COORD=8000;
export function normalizeDiagramPositions(value,components){
 const out={};
 if(value&&typeof value==='object'&&!Array.isArray(value))for(const [id,p] of Object.entries(value)){
  if(Object.hasOwn(components,id)&&Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=MAX_COORD))out[id]=[p[0],p[1]];
 }
 return out;
}
export const snapCoordinate=n=>Math.max(0,Math.min(MAX_COORD,Math.round(n/GRID)*GRID));
export function makeSchematic(components,connections,positions={},editing=false){
 const base=buildLineDiagram(components,connections);
 const order=[...base.nodes].sort((a,b)=>a.col-b.col||a.row-b.row);
 const memberMap=Object.fromEntries(components.map(c=>[c.id,1]));
 const saved=normalizeDiagramPositions(positions,memberMap);
 const cols=Math.min(3,Math.max(1,order.length));
 const defaults=order.map((n,i)=>({id:n.id,x:24+(i%cols)*272,y:24+Math.floor(i/cols)*156}));
 const nodes=[];const occupied=[];
 function overlaps(x,y){return occupied.some(n=>x<n.x+NODE_W+12&&x+NODE_W+12>n.x&&y<n.y+NODE_H+12&&y+NODE_H+12>n.y);}
 for(const n of defaults.filter(n=>saved[n.id])){
  const [x,y]=saved[n.id];const item={id:n.id,x,y,w:NODE_W,h:NODE_H};nodes.push(item);occupied.push(item);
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
  const item={id:n.id,x,y,w:NODE_W,h:NODE_H};nodes.push(item);occupied.push(item);
 }
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const laneByPair=new Map();
 function intersects(points,a,b){
  return nodes.filter(n=>n.id!==a.id&&n.id!==b.id).some(n=>points.slice(1).some((p,i)=>{
   const q=points[i],left=n.x-4,right=n.x+n.w+4,top=n.y-4,bottom=n.y+n.h+4;
   return p[0]===q[0]?p[0]>left&&p[0]<right&&Math.max(p[1],q[1])>top&&Math.min(p[1],q[1])<bottom:p[1]>top&&p[1]<bottom&&Math.max(p[0],q[0])>left&&Math.min(p[0],q[0])<right;
  }));
 }
 const edges=normalizeConnections(connections).map((c,index)=>({...c,index})).filter(c=>byId.has(c.from)&&byId.has(c.to)&&c.from!==c.to&&CONNECTION_TYPES.includes(c.kind)).slice(0,MAX_CONNECTIONS).map(c=>{
  const a=byId.get(c.from),b=byId.get(c.to),dx=b.x-a.x,dy=b.y-a.y;
  const pair=[c.from,c.to].sort().join('|'),lane=laneByPair.get(pair)||0;laneByPair.set(pair,lane+1);
  const offset=Math.min(30,lane*7);
  let points,lx,ly;
  const candidates=[];
  const bottom=Math.max(...nodes.map(n=>n.y+n.h))+24+lane*8;
  const right=Math.max(...nodes.map(n=>n.x+n.w))+24+lane*8;
  if(Math.abs(dx)>=Math.abs(dy)){
   const dir=dx>=0?1:-1;
   const x1=a.x+(dir===1?NODE_W:0),x2=b.x+(dir===1?0:NODE_W),y1=a.y+NODE_H/2+offset,y2=b.y+NODE_H/2+offset;
   const mid=(x1+x2)/2+lane*3;
   candidates.push({points:[[x1,y1],[mid,y1],[mid,y2],[x2,y2]],lx:mid,ly:(y1+y2)/2-9});
  }else{
   const dir=dy>=0?1:-1;
   const y1=a.y+(dir===1?NODE_H:0),y2=b.y+(dir===1?0:NODE_H),x1=a.x+NODE_W/2+offset,x2=b.x+NODE_W/2+offset;
   const mid=(y1+y2)/2+lane*3;
   candidates.push({points:[[x1,y1],[x1,mid],[x2,mid],[x2,y2]],lx:(x1+x2)/2,ly:mid-9});
  }
  const ax=a.x+NODE_W/2+offset,bx=b.x+NODE_W/2+offset,ay=a.y+NODE_H/2+offset,by=b.y+NODE_H/2+offset;
  candidates.push({points:[[ax,a.y+NODE_H],[ax,bottom],[bx,bottom],[bx,b.y+NODE_H]],lx:(ax+bx)/2,ly:bottom-8});
  candidates.push({points:[[a.x+NODE_W,ay],[right,ay],[right,by],[b.x+NODE_W,by]],lx:right-10,ly:(ay+by)/2-8});
  const chosen=candidates.find(r=>!intersects(r.points,a,b))||candidates[0];
  return {...c,path:chosen.points.map((p,i)=>(i?'L ':'M ')+p.join(' ')).join(' '),points:chosen.points,labelX:chosen.lx,labelY:chosen.ly};
 });
 const minX=editing?0:Math.max(0,(nodes.length?Math.min(...nodes.map(n=>n.x)):24)-16);
 const minY=editing?0:Math.max(0,(nodes.length?Math.min(...nodes.map(n=>n.y)):24)-16);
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
