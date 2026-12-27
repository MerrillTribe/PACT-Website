// Display-only connection labels. Full connector values remain in stored records.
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
function endpoint(edge,end,node){
 const value=end==='from'?edge.fromConnector:edge.toConnector;
 if(!value||!node||!edge.points?.length||['Wireless','Bluetooth'].includes(edge.kind))return null;
 const [x,y]=end==='from'?edge.points[0]:edge.points[edge.points.length-1];
 const side=Math.abs(x-node.x)<.01?'left':Math.abs(x-node.x-node.w)<.01?'right':Math.abs(y-node.y)<.01?'top':Math.abs(y-node.y-node.h)<.01?'bottom':null;
 if(!side)return null;
 const normal={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]}[side];
 const lead=outwardLead(edge.points,end,normal),total=lengthOf(edge.points);
 const horizontal=normal[0]!==0;
 const paired=!!(edge.fromConnector&&edge.toConnector);
 // Reserve space for the circle on straight cables with two connector tags.
 const available=lead>=total-.01&&paired?Math.min(lead,(total-20)/2):lead;
 return {x,y,normal,side,lead,available,horizontal,value,label:compactConnectorName(value)};
}
function portRect(p,label){
 const w=label?Math.max(15,Math.ceil(label.length*4.9+6)):7;
 const h=label?13:7;
 const along=p.horizontal?w:h;
 const cx=p.x+p.normal[0]*along/2,cy=p.y+p.normal[1]*along/2;
 return {...p,label,cx,cy,w,h,left:cx-w/2,top:cy-h/2};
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
 for(const edge of edges)for(const end of ['from','to']){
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

// The visible cable begins/ends at the OUTER face of each inline connector.
// Trim the actual path geometry, not just its paint, so even a transparent
// SVG background or theme override cannot put the cable through its text.
function trimConnectorLead(points,distance){
 if(distance<=0)return points;
 let remaining=distance;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(!length)continue;
  if(remaining<length){
   const t=remaining/length;
   return [[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],...points.slice(i)];
  }
  remaining-=length;
 }
 return points.length?[points[points.length-1]]:[];
}
export function connectorCablePaths(edges,ports){
 const offsets=new Map();
 for(const {edge,end,port} of ports){
  const record=offsets.get(edge.index)||{from:0,to:0};
  record[end]=port.horizontal?port.w:port.h;
  offsets.set(edge.index,record);
 }
 return new Map(edges.map(edge=>{
  const offset=offsets.get(edge.index);
  if(!offset)return [edge.index,edge.path];
  let points=trimConnectorLead(edge.points,offset.from);
  if(offset.to)points=trimConnectorLead([...points].reverse(),offset.to).reverse();
  return [edge.index,points.length>1?points.map((p,i)=>(i?'L ':'M ')+p.join(' ')).join(' '):''];
 }));
}
