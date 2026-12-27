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

// Side ports use the clear band inside the card. Top/bottom labels sit just
// outside the border to avoid covering the heading and availability footer.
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
 if(side==='left')return {x,y,tx:x+8,ty:y+3,anchor:'start',label:compactConnectorName(value),value,side};
 if(side==='right')return {x,y,tx:x-8,ty:y+3,anchor:'end',label:compactConnectorName(value),value,side};
 const direction=x>node.x+node.w*.65?-1:1;
 return {x,y,tx:x+direction*7,ty:y+(side==='top'?-5:11),anchor:direction===1?'start':'end',label:compactConnectorName(value),value,side};
}
