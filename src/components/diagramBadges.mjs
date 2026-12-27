// Display-only connection labels. Full connector values remain in stored records.
import {connectorLocation,cableConfiguration} from './systemConnections.mjs';
export const CONNECTION_BADGES={'DC power':'DC','AC power':'AC','RF / coax':'RF','Bluetooth':'BT','Wireless':'WL','Data / USB':'USB','Ethernet':'ETH','Audio':'AUD','Control':'CTL','Ground':'GND','Other':'?'};
export function compactConnectorName(value){
 const text=String(value||'').trim();
 if(!text)return '';
 const named={'anderson powerpole':'APP','modular microphone connector':'MIC','8-pin microphone connector':'8-pin MIC','screw terminal':'Screw','bare wire':'Wire','binding post':'Post','ground lug':'Lug','ring terminal':'Ring','spade terminal':'Spade','dc barrel plug':'Barrel P','dc barrel jack':'Barrel J','battery clip':'Clip'};
 const lower=text.toLowerCase();
 if(named[lower])return named[lower];
 const compact=text.replace(/\bn-type\b/gi,'N').replace(/\breceptacle\b/gi,'R').replace(/\bmale\b/gi,'M').replace(/\bfemale\b/gi,'F').replace(/\bplug\b/gi,'P').replace(/\bjack\b/gi,'J');
 return compact.length<=10?compact:compact.slice(0,9)+'…';
}
function onPath(points,fraction){
 const segments=[];let total=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(length>0){segments.push({a,b,length});total+=length;}
 }
 if(!segments.length)return points[0]||[0,0];
 let remaining=total*fraction;
 for(const {a,b,length} of segments){
  if(remaining<=length)return [a[0]+(b[0]-a[0])*remaining/length,a[1]+(b[1]-a[1])*remaining/length];
  remaining-=length;
 }
 return points[points.length-1];
}
// Prefer the actual line midpoint. Stagger crowded badges along their own
// paths before reducing their size; never move equipment or edit connections.
export function connectionBadgePositions(edges,nodes,ports=[]){
 const result=new Map(),placed=[];
 const fractions=[.5,.7,.3,.85,.15,.6,.4,.95,.05];
 for(const edge of edges){
  const points=edge.points||[];
  if(points.length<2)continue;
  let choice;
  for(const r of [13,10,8]){
   for(const f of fractions){
    const [x,y]=onPath(points,f);
    const hitsNode=nodes.some(n=>x+r+1>n.x&&x-r-1<n.x+n.w&&y+r+1>n.y&&y-r-1<n.y+n.h);
    const hitsBadge=placed.some(p=>Math.hypot(x-p.x,y-p.y)<r+p.r+3);
    const hitsPort=ports.some(({port})=>x+r+1>port.left&&x-r-1<port.left+port.w&&y+r+1>port.top&&y-r-1<port.top+port.h);
    if(!hitsNode&&!hitsBadge&&!hitsPort){choice={x,y,r};break;}
   }
   if(choice)break;
  }
  // A very short cable may not have room for a middle badge. Do not cover
  // its connector tags; the colored cable and connection details remain.
  if(!choice&&ports.some(p=>p.edge.index===edge.index))continue;
  if(!choice){const [x,y]=onPath(points,.5);choice={x,y,r:8};}
  placed.push(choice);result.set(edge.index,choice);
 }
 return result;
}

// The connector tag replaces the square marker. It is attached to the
// equipment outline, centered on the lead, and masks the line beneath it.
function outwardLead(points,end,normal){
 const ordered=end==='from'?points:[...points].reverse();
 let distance=0;
 for(let i=1;i<ordered.length;i++){
  const dx=ordered[i][0]-ordered[i-1][0],dy=ordered[i][1]-ordered[i-1][1];
  if(!dx&&!dy)continue;
  const along=dx*normal[0]+dy*normal[1];
  if(along<=0||Math.abs(dx*normal[1]-dy*normal[0])>.01)break;
  distance+=along;
 }
 return distance;
}
function lengthOf(points){
 return points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
}
function endpoint(edge,end,node,allowEmpty=false){
 const value=end==='from'?edge.fromConnector:edge.toConnector;
 if((!value&&!allowEmpty)||!node||!edge.points?.length||['Wireless','Bluetooth'].includes(edge.kind))return null;
 const [x,y]=end==='from'?edge.points[0]:edge.points[edge.points.length-1];
 const side=Math.abs(x-node.x)<.01?'left':Math.abs(x-node.x-node.w)<.01?'right':Math.abs(y-node.y)<.01?'top':Math.abs(y-node.y-node.h)<.01?'bottom':null;
 if(!side)return null;
 const normal={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]}[side];
 const lead=outwardLead(edge.points,end,normal),total=lengthOf(edge.points);
 const horizontal=normal[0]!==0;
 const paired=!!(edge.fromConnector&&edge.toConnector);
 // Reserve space for the circle on straight cables with two connector tags.
 const available=lead>=total-.01&&paired?Math.min(lead,(total-20)/2):lead;
 return {x,y,normal,side,lead,available,horizontal,value,label:compactConnectorName(value),location:connectorLocation(edge,end)};
}
function portRect(p,label,scale=1){
 const w=(label?Math.max(15,Math.ceil(label.length*4.9+6)):7)*scale;
 const h=(label?13:7)*scale;
 const along=p.horizontal?w:h;
 const cx=p.x+p.normal[0]*along/2,cy=p.y+p.normal[1]*along/2;
 return {...p,label,cx,cy,w,h,fontSize:8*scale,left:cx-w/2,top:cy-h/2};
}
function attached(edge,end){return connectorLocation(edge,end)==='attached';}
function labelChoices(label){
 const choices=[label];
 for(let n=label.length-1;n>=2;n--)choices.push(label.slice(0,n-1)+'…');
 return [...new Set([...choices,''])];
}
function straightSegments(points){
 const segments=[];let distance=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  if(!length)continue;
  const normal=[dx/length,dy/length],previous=segments.at(-1);
  if(previous&&previous.normal[0]===normal[0]&&previous.normal[1]===normal[1]){
   previous.b=b;previous.length+=length;
  }else segments.push({a,b,normal,length,start:distance});
  distance+=length;
 }
 return {segments,total:distance};
}
const shift=(p,normal,d)=>[p[0]+normal[0]*d,p[1]+normal[1]*d];
function matingPortAnnotations(edge,byId,fits){
 const f=endpoint(edge,'from',byId.get(edge.from),true),t=endpoint(edge,'to',byId.get(edge.to),true);
 if(!f||!t)return [];
 const fa=attached(edge,'from'),ta=attached(edge,'to');
 const variants=p=>p.value?labelChoices(p.label):[null];
 const choices=[];
 for(const a of variants(f))for(const b of variants(t))choices.push([a,b]);
 // Prefer two readable labels; shorten only when the available lead is small.
 choices.sort((a,b)=>b.filter(Boolean).length-a.filter(Boolean).length||((b[0]?.length||0)+(b[1]?.length||0))-((a[0]?.length||0)+(a[1]?.length||0)));
 const make=(p,label,point,normal)=>{
  if(label===null)return null;
  return portRect({...p,x:point[0],y:point[1],normal,horizontal:normal[0]!==0},label);
 };
 const along=p=>p?p.horizontal?p.w:p.h:0;
 const show=(end,port)=>port?{edge,end,port,showLabel:!!port.label}:null;
 function tryPair(from,to){
  if([from,to].filter(Boolean).every(fits))return [show('from',from),show('to',to)].filter(Boolean);
  return null;
 }
 if(fa&&ta||cableConfiguration(edge)==='direct'){
  const {segments,total}=straightSegments(edge.points);
  segments.sort((a,b)=>Math.abs(a.start+a.length/2-total/2)-Math.abs(b.start+b.length/2-total/2));
  for(const [a,b] of choices)for(const seg of segments){
   const direction=seg.normal;
   const fp=make(f,a,seg.a,direction),tp=make(t,b,seg.a,direction);
   const fw=along(fp),tw=along(tp);
   if(fw+tw>seg.length)continue;
   let seam=Math.max(fw,Math.min(seg.length-tw,total/2-seg.start));
   // Preserve room for a small type badge on a short straight lead.
   const free=seg.length-fw-tw;
   if(free>=22&&Math.max(seam-fw,seg.length-seam-tw)<20){
    seam=fw+22;
   }
   const point=shift(seg.a,direction,seam);
   const pair=tryPair(make(f,a,shift(point,direction,-fw),direction),make(t,b,point,direction));
   if(pair)return pair;
  }
 }else{
  // A fixed lead plugs into the opposite equipment. The mounted socket
  // touches that equipment and the cable-end plug touches the socket.
  const anchor=fa?t:f,plug=fa?f:t,normal=anchor.normal,point=[anchor.x,anchor.y];
  for(const [a,b] of choices){
   const mountedLabel=fa?b:a,plugLabel=fa?a:b;
   const mounted=make(anchor,mountedLabel,point,normal);
   const plugPort=make(plug,plugLabel,shift(point,normal,along(mounted)),normal);
   if(along(mounted)+along(plugPort)>anchor.lead)continue;
   const pair=fa?tryPair(plugPort,mounted):tryPair(mounted,plugPort);
   if(pair)return pair;
  }
 }
 // Do not draw a misleading connector at the wrong end of a fixed lead
 // when a cramped manual arrangement has no room for a mating pair.
 return [];
}
// A removable cable has one pair at each equipment interface: equipment
// connector adjacent to cable connector. Unknown mates are labeled '?'.
function removablePortAnnotations(edge,byId,fits){
 const all=[];
 for(const end of ['from','to']){
  const base=endpoint(edge,end,byId.get(edge[end]),true);
  if(!base)continue;
  const cable=edge[end+'CableConnector'];
  if(!base.value&&!cable)continue;
  all.push({end,base,equipmentValue:base.value||'Unspecified equipment connector',cableValue:cable||'Unspecified cable connector',
   equipmentLabel:base.value?compactConnectorName(base.value):'?',cableLabel:cable?compactConnectorName(cable):'?'});
 }
 if(!all.length)return [];
 const overlap=(a,b)=>a.left<b.left+b.w-1e-7&&a.left+a.w>b.left+1e-7&&a.top<b.top+b.h-1e-7&&a.top+a.h>b.top+1e-7;
 const along=p=>p.horizontal?p.w:p.h;
 // Start with a readable full-size pair. On older, tightly spaced manual
 // diagrams reduce both pairs uniformly before falling back to small markers.
 // Auto Arrange allocates room for full-sized connector names and the badge.
 for(const scale of [1,.9,.8,.7,.6]){
  const result=[];
  let ok=true;
  for(const item of all){
   const {base,end}=item,normal=base.normal;
   const eq=portRect({...base,value:item.equipmentValue,location:'equipment'},item.equipmentLabel,scale);
   const point=shift([base.x,base.y],normal,along(eq));
   const cable=portRect({...base,x:point[0],y:point[1],value:item.cableValue,location:'cable'},item.cableLabel,scale);
   if(along(eq)+along(cable)>base.lead+1e-7||![eq,cable].every(fits)||result.some(r=>overlap(r.port,eq)||overlap(r.port,cable))){ok=false;break;}
   result.push({edge,end,port:eq,showLabel:true},{edge,end:end+'Cable',port:cable,showLabel:true});
  }
  if(ok)return result;
 }
 const markers=[];
 for(const item of all){
  const {base,end}=item;
  const eq=portRect({...base,value:item.equipmentValue,location:'equipment'},'');
  const point=shift([base.x,base.y],base.normal,along(eq));
  const cable=portRect({...base,x:point[0],y:point[1],value:item.cableValue,location:'cable'},'');
  if(along(eq)+along(cable)>base.lead||![eq,cable].every(fits)||markers.some(r=>overlap(r.port,eq)||overlap(r.port,cable)))return [];
  markers.push({edge,end,port:eq,showLabel:false},{edge,end:end+'Cable',port:cable,showLabel:false});
 }
 return markers;
}
export function inlinePortAnnotations(edges,nodes,bounds){
 const byId=new Map(nodes.map(n=>[n.id,n])),used=[],seen=new Set();
 const intersects=(a,b)=>a.left<b.left+b.w&&a.left+a.w>b.left&&a.top<b.top+b.h&&a.top+a.h>b.top;
 const obstacle=nodes.map(n=>({left:n.x,top:n.y,w:n.w,h:n.h}));
 function fits(p){
  if(bounds&&(p.left<bounds.minX||p.left+p.w>bounds.minX+bounds.width||p.top<bounds.minY||p.top+p.h>bounds.minY+bounds.height))return false;
  return ![...obstacle,...used].some(b=>intersects(p,b));
 }
 const result=[];
 for(const edge of edges){
  const config=cableConfiguration(edge);
  if(config!=='removable'&&config!=='direct'&&!attached(edge,'from')&&!attached(edge,'to'))continue;
  const pair=config==='removable'?removablePortAnnotations(edge,byId,fits):matingPortAnnotations(edge,byId,fits);
  for(const item of pair){used.push(item.port);result.push(item);}
 }
 for(const edge of edges)for(const end of ['from','to']){
  if(['removable','direct','hardwired'].includes(cableConfiguration(edge))||attached(edge,'from')||attached(edge,'to'))continue;
  const p=endpoint(edge,end,byId.get(edge[end]));
  if(!p)continue;
  const key=[edge[end],p.side,p.x,p.y].join(':');
  if(seen.has(key))continue;
  seen.add(key);
  const options=[p.label];
  // A compact ellipsis is preferable to letting a long custom name overlap
  // a neighboring tag. The complete connector value stays in the tooltip.
  for(let n=p.label.length-1;n>=2;n--)options.push(p.label.slice(0,n-1)+'…');
  options.push('');
  let chosen;
  for(const label of options){
   const port=portRect(p,label);
   if((p.horizontal?port.w:port.h)>Math.max(0,p.available))continue;
   if(fits(port)){chosen=port;break;}
  }
  if(!chosen){
   const marker=portRect(p,'');
   if((p.horizontal?marker.w:marker.h)<=p.lead&&fits(marker))chosen=marker;
  }
  // If there is not even room for a square, retain the line and its tooltip.
  if(chosen){used.push(chosen);result.push({edge,end,port:chosen,showLabel:!!chosen.label});}
 }
 return result;
}

// Clip the line under each tag, including mating pairs away from an endpoint.
export function connectorCablePaths(edges,ports){
 const byEdge=new Map();
 for(const {edge,port} of ports){
  if(!byEdge.has(edge.index))byEdge.set(edge.index,[]);
  byEdge.get(edge.index).push(port);
 }
 return new Map(edges.map(edge=>{
  const rects=byEdge.get(edge.index);
  if(!rects?.length)return [edge.index,edge.path];
  const commands=[];let last=null;
  const same=(a,b)=>a&&Math.abs(a[0]-b[0])<1e-7&&Math.abs(a[1]-b[1])<1e-7;
  const format=p=>p.map(n=>Math.round(n*1000)/1000).join(' ');
  for(let i=1;i<edge.points.length;i++){
   const a=edge.points[i-1],b=edge.points[i],dx=b[0]-a[0],dy=b[1]-a[1];
   if(!dx&&!dy)continue;
   const h=dy===0,delta=h?dx:dy,origin=h?a[0]:a[1],across=h?a[1]:a[0];
   if(!delta)continue;
   const intervals=[];
   for(const p of rects){
    const lo=h?p.top:p.left,hi=lo+(h?p.h:p.w);
    if(across<lo||across>hi)continue;
    const start=h?p.left:p.top,end=start+(h?p.w:p.h);
    const q=[(start-origin)/delta,(end-origin)/delta].sort((x,y)=>x-y);
    const l=Math.max(0,q[0]),r=Math.min(1,q[1]);
    if(r>l)intervals.push([l,r]);
   }
   intervals.sort((x,y)=>x[0]-y[0]);
   let cursor=0;
   const emit=(l,r)=>{
    if(r-l<1e-8)return;
    const p=[a[0]+l*dx,a[1]+l*dy],q=[a[0]+r*dx,a[1]+r*dy];
    if(!same(last,p))commands.push('M '+format(p));
    commands.push('L '+format(q));last=q;
   };
   for(const [l,r] of intervals){if(l>cursor)emit(cursor,l);cursor=Math.max(cursor,r);}
   emit(cursor,1);
  }
  return [edge.index,commands.join(' ')];
 }));
}
