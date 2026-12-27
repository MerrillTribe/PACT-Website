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
export function connectionBadgePositions(edges,nodes){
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
    if(!hitsNode&&!hitsBadge){choice={x,y,r};break;}
   }
   if(choice)break;
  }
  if(!choice){const [x,y]=onPath(points,.5);choice={x,y,r:8};}
  placed.push(choice);result.set(edge.index,choice);
 }
 return result;
}

// A visible connector is fully outside the equipment outline, just touching
// the border. The cable still terminates at the actual equipment edge.
export function equipmentPortAnnotation(edge,end,node){
 const value=end==='from'?edge.fromConnector:edge.toConnector;
 if(!value||!node||!edge.points?.length||['Wireless','Bluetooth'].includes(edge.kind))return null;
 const [x,y]=end==='from'?edge.points[0]:edge.points[edge.points.length-1];
 let side;
 if(Math.abs(x-node.x)<.01)side='left';
 else if(Math.abs(x-node.x-node.w)<.01)side='right';
 else if(Math.abs(y-node.y)<.01)side='top';
 else if(Math.abs(y-node.y-node.h)<.01)side='bottom';
 else return null;
 const normal={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]}[side];
 const horizontal=normal[0]!==0,anchor=normal[0]<0?'end':'start';
 const markerX=x+normal[0]*4.5,markerY=y+normal[1]*4.5;
 const options=horizontal?
  [{tx:markerX,ty:y-17,anchor},{tx:markerX,ty:y+23,anchor},{tx:markerX,ty:y-9,anchor},{tx:markerX,ty:y+15,anchor}]:
  [{tx:x+16,ty:y+(side==='top'?-8:14),anchor:'start'},{tx:x-16,ty:y+(side==='top'?-8:14),anchor:'end'}];
 return {x,y,markerX,markerY,...options[0],options,label:compactConnectorName(value),value,side};
}
// Prefer labels outside the box and clear of badges, neighboring equipment,
// other labels, and the visible canvas boundary. In a very crowded layout
// keep the connector marker and its full tooltip even if a label cannot fit.
export function externalPortAnnotations(edges,nodes,badges,bounds){
 const byId=new Map(nodes.map(n=>[n.id,n])),placed=[],seen=new Set();
 const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 const obstacle=nodes.map(n=>({left:n.x-1,right:n.x+n.w+1,top:n.y-1,bottom:n.y+n.h+1}));
 for(const b of badges.values())obstacle.push({left:b.x-b.r-1,right:b.x+b.r+1,top:b.y-b.r-1,bottom:b.y+b.r+1});
 const candidates=edges.flatMap(edge=>['from','to'].map(end=>{
  const port=equipmentPortAnnotation(edge,end,byId.get(edge[end]));
  return port?{edge,end,port}:null;
 }).filter(Boolean));
 for(const {port} of candidates)obstacle.push({left:port.markerX-4.5,right:port.markerX+4.5,top:port.markerY-4.5,bottom:port.markerY+4.5});
 return candidates.map(({edge,end,port})=>{
  const key=[edge[end],port.side,port.x,port.y].join(':');
  let showLabel=false;
  if(!seen.has(key)){
   const width=port.label.length*5.8+4;
   for(const option of port.options){
    const left=option.anchor==='end'?option.tx-width:option.tx-2;
    const rect={left,right:left+width+2,top:option.ty-10,bottom:option.ty+3};
    if(bounds&&(rect.left<bounds.minX||rect.right>bounds.minX+bounds.width||rect.top<bounds.minY||rect.bottom>bounds.minY+bounds.height))continue;
    if([...obstacle,...placed].some(b=>intersects(rect,b)))continue;
    Object.assign(port,option);placed.push(rect);showLabel=true;break;
   }
  }
  seen.add(key);
  return {edge,end,port,showLabel};
 });
}
