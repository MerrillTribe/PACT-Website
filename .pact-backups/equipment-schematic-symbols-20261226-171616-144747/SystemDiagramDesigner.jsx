import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {equipmentName} from './equipmentModel.mjs';
import {CONNECTION_TYPES,MAX_CONNECTIONS,normalizeConnections,connectionError,isPhysicalConnection,connectorOptions,connectionDescription,cableConfiguration,suggestMatingConnector} from './systemConnections.mjs';
import {makeSchematic,positionsFromNodes,snapCoordinate,compactEquipmentName,NODE_W} from './diagramLayout.mjs';
import {CONNECTION_BADGES,connectionBadgePositions,inlinePortAnnotations,connectorCablePaths} from './diagramBadges.mjs';
import {topologyPositions} from './diagramTopology.mjs';

const colors={'DC power':'#b45309','AC power':'#b45309','RF / coax':'#2563eb','Audio':'#7c3aed','Data / USB':'#0891b2','Ethernet':'#0891b2','Wireless':'#087f5b','Bluetooth':'#4f46e5','Control':'#7c3aed','Ground':'#64748b','Other':'#64748b'};
const short=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':String(s);
function NodeIcon({type,category,x,y}){
 const key=String(type||'').toLowerCase();
 let path;
 if(key.includes('battery'))path='M3 6h14v10H3z M17 9h3v4h-3 M7 11h6 M10 8v6';
 else if(key.includes('solar'))path='M3 8h16l2 9H1z M2 12h18 M8 8l-1 9 M14 8l1 9 M11 1v3 M4 3l2 2 M18 3l-2 2';
 else if(key.includes('generator'))path='M3 6h18v13H3z M7 6V3h10v3 M7 11h5v4H7z M16 12h1v2h-1';
 else if(/power supply|charging/.test(key)||category==='power')path='M8 2v6 M14 2v6 M6 8h10v4a5 5 0 0 1-5 5v4 M9 17h4';
 else if(key.includes('tuner'))path='M2 7h19v12H2z M6 11h4v4H6z M15 11h2v4h-2 M11 2v5';
 else if(key.includes('antenna')||category==='antenna')path='M11 2v17 M5 5l6 6 6-6 M5 19h12';
 else if(/radio|transceiver|base station|repeater/.test(key)||category==='radio')path='M2 7h19v12H2z M6 7V2 M6 11h8 M6 15h6 M17 11h1v4h-1z';
 else if(/laptop|tablet|computer/.test(key)||category==='computing')path='M3 3h15v12H3z M1 19h19';
 else if(/network|mesh|router|aredn|manet|access point/.test(key)||category==='networking')path='M8 2h6v5H8z M2 15h6v5H2z M14 15h6v5h-6z M11 7v4 M5 15v-4h12v4';
 else if(/cable|adapter|interface|modem|tnc|sound card/.test(key)||category==='digital')path='M2 7h5v8H2z M15 7h5v8h-5z M7 11h8 M4 4v3 M18 4v3 M4 15v3 M18 15v3';
 else if(key.includes('amplifier')||key.includes('filter'))path='M3 5l14 6-14 6z M17 11h4 M0 11h3';
 else path='M3 3h15v15H3z M7 7h7v7H7z';
 return <g transform={'translate('+x+' '+y+')'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></g>;
}
function ConnectorInput({label,value,onChange,kind}){
 const listId=useId();
 return <label>{label}<input list={listId} value={value} maxLength={60} placeholder="Choose or type a connector" onChange={e=>onChange(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/><datalist id={listId}>{connectorOptions(kind).map(option=><option key={option} value={option}/>)}</datalist></label>;
}
function ConnectionBadge({edge,position}){
 if(!position)return null;
 const {x,y,r}=position,tag=CONNECTION_BADGES[edge.kind]||'?';
 return <g className="pact-connection-badge" aria-hidden="true">
  <circle cx={x} cy={y} r={r} fill={colors[edge.kind]||'#64748b'} stroke="var(--ifm-background-color)" strokeWidth="1.5"/>
  <text x={x} y={y} dy=".35em" textAnchor="middle" fontSize={Math.min(tag.length>2?9:10,r*.82)}>{tag}</text>
 </g>;
}
const hasConnectorLabels=connections=>normalizeConnections(connections).some(c=>c.fromConnector||c.toConnector||c.fromCableConnector||c.toCableConnector);
function ConnectorToggle({shown,onChange}){
 return <button type="button" className="button button--secondary button--sm pact-connector-toggle" aria-pressed={shown} onClick={()=>onChange(!shown)}>{shown?'Hide Connectors':'Show Connectors'}</button>;
}
function EquipmentPort({edge,port,showLabel,onSelect,onHoverStart,onHoverEnd,highlighted=false}){
 if(!port)return null;
 return <g className={"pact-equipment-port"+(onSelect?" pact-equipment-port-interactive":"")+(highlighted?" pact-equipment-port-highlighted":"")} aria-hidden="true" onClick={onSelect} onPointerEnter={onHoverStart} onPointerLeave={onHoverEnd}>
  <title>{port.value+' · '+edge.kind+' · '+(port.location==='cable'?'Removable cable end':port.location==='attached'?'Attached cable':'Equipment-mounted')}</title>
  <rect x={port.left} y={port.top} width={port.w} height={port.h} rx={showLabel?3:1.5} style={{fill:showLabel?'var(--pact-inline-connector-bg, #fff)':colors[edge.kind],fillOpacity:1,stroke:colors[edge.kind],strokeOpacity:1}} strokeWidth="1.2"/>
  {showLabel&&<text x={port.cx} y={port.cy} textAnchor="middle" dominantBaseline="central" fontSize={port.fontSize||8} fontWeight="700" style={{fill:colors[edge.kind],stroke:'none',fillOpacity:1}}>{port.label}</text>}
 </g>;
}
function SchematicCanvas({components,connections,positions,editing=false,disabled=false,onPositionsChange,tool='move',onNode,onEdge,selectedNodes=[],selectedEdge=null,zoom=1,scrollRef,showConnectors=true}){
 const svgRef=useRef(null),dragRef=useRef(null),panRef=useRef(null);
 const [live,setLive]=useState(null);
 const graph=useMemo(()=>makeSchematic(components,connections,live||positions,editing),[components,connections,positions,live,editing]);
 const visiblePorts=useMemo(()=>showConnectors?inlinePortAnnotations(graph.edges,graph.nodes,graph):[],[graph,showConnectors]);
 const cablePaths=useMemo(()=>connectorCablePaths(graph.edges,visiblePorts),[graph,visiblePorts]);
 const badgePositions=useMemo(()=>connectionBadgePositions(graph.edges,graph.nodes,visiblePorts),[graph,visiblePorts]);
 const lookup=new Map(components.map(c=>[c.id,c]));
 const inspect=!editing&&!!onNode&&!!onEdge;
 const canSelectEdge=(editing||inspect)&&!disabled&&tool!=='pan';
 const [hoveredEdge,setHoveredEdge]=useState(null),[focusedEdge,setFocusedEdge]=useState(null);
 const highlightedEdge=index=>canSelectEdge&&(selectedEdge===index||hoveredEdge===index||focusedEdge===index);
 const hoverEdge=index=>{if(canSelectEdge)setHoveredEdge(index);};
 const unhoverEdge=index=>setHoveredEdge(value=>value===index?null:value);
 const activateEdge=index=>{if(canSelectEdge)onEdge?.(index);};
 function point(e){const svg=svgRef.current,m=svg?.getScreenCTM();if(!m)return null;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse());}
 function begin(e,n){
  if(!editing||disabled||tool!=='move'||e.button!==0)return;
  const p=point(e);if(!p)return;e.preventDefault();e.stopPropagation();
  dragRef.current={id:n.id,px:p.x,py:p.y,x:n.x,y:n.y,base:positionsFromNodes(graph.nodes),moved:false,pointer:e.pointerId,w:graph.width,h:graph.height,nodeH:n.h};
  e.currentTarget.focus?.({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);
 }
 function update(e){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;
  const p=point(e);if(!p)return;
  const dx=p.x-d.px,dy=p.y-d.py;if(Math.abs(dx)+Math.abs(dy)>3)d.moved=true;
  if(!d.moved)return;
  d.next={...d.base,[d.id]:[snapCoordinate(Math.min(d.w-NODE_W-8,d.x+dx)),snapCoordinate(Math.min(d.h-d.nodeH-8,d.y+dy))]};
  setLive(d.next);
 }
 function finish(e,cancel=false){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;
  dragRef.current=null;setLive(null);
  if(!cancel&&d.moved&&d.next)onPositionsChange?.(d.next);
  else if(!cancel&&!d.moved&&tool==='move'&&!disabled)onNode?.(d.id);
 }
 function nodeKey(e,n){
  if((!editing&&!inspect)||disabled||(editing&&tool==='pan'))return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();onNode?.(n.id);return;}
  if(!editing)return;
  const shifts={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
  if(tool==='move'&&shifts[e.key]){e.preventDefault();const [dx,dy]=shifts[e.key];const all=positionsFromNodes(graph.nodes);all[n.id]=[snapCoordinate(n.x+dx),snapCoordinate(n.y+dy)];onPositionsChange?.(all);}
 }
 function startPan(e){
  if(!editing||disabled||tool!=='move'||e.button!==0||e.pointerType==='touch'||dragRef.current||e.target.closest?.('.pact-designer-node,.pact-designer-interactive-edge,.pact-equipment-port'))return;
  const el=e.currentTarget;
  if(el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight)return;
  if(!svgRef.current?.contains(e.target))return;
  e.preventDefault();el.focus({preventScroll:true});panRef.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop,pointer:e.pointerId};el.classList.add('pact-canvas-panning');el.setPointerCapture(e.pointerId);
 }
 function movePan(e){const p=panRef.current;if(!p||p.pointer!==e.pointerId)return;const el=e.currentTarget;el.scrollLeft=p.left+p.x-e.clientX;el.scrollTop=p.top+p.y-e.clientY;}
 function endPan(e){if(panRef.current?.pointer===e.pointerId){panRef.current=null;e.currentTarget.classList.remove('pact-canvas-panning');}}
 return <div className={'pact-designer-scroll'+(editing?' pact-designer-editing pact-designer-tool-'+tool:'')} ref={scrollRef} tabIndex={0} aria-label="Scrollable equipment diagram"
  onPointerDown={startPan} onPointerMove={movePan} onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={endPan}>
  <svg ref={svgRef} className="pact-designer-svg" role={editing||inspect?'group':'img'} aria-label="Equipment one-line diagram" viewBox={[graph.minX,graph.minY,dragRef.current?.w||graph.width,dragRef.current?.h||graph.height].join(' ')} style={{width:editing?zoom*100+'%':'max(min('+zoom*100+'%, '+Math.round(graph.width*zoom)+'px), '+Math.round(graph.width*.72*zoom)+'px)',height:'auto',aspectRatio:(dragRef.current?.w||graph.width)+'/'+(dragRef.current?.h||graph.height)}} onPointerMove={update} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>
   {graph.edges.map(c=><g key={c.index} className={(canSelectEdge?'pact-designer-interactive-edge':'')+(highlightedEdge(c.index)?' pact-designer-edge-highlighted':'')} role={editing||inspect?'button':undefined} tabIndex={canSelectEdge?0:undefined} aria-disabled={(editing||inspect)&&!canSelectEdge?true:undefined} aria-pressed={editing||inspect?selectedEdge===c.index:undefined} aria-label={lookup.get(c.from)?.name+' to '+lookup.get(c.to)?.name+', '+connectionDescription(c)} onClick={()=>activateEdge(c.index)} onPointerEnter={()=>hoverEdge(c.index)} onPointerLeave={()=>unhoverEdge(c.index)} onFocus={()=>{if(canSelectEdge)setFocusedEdge(c.index);}} onBlur={()=>setFocusedEdge(value=>value===c.index?null:value)} onKeyDown={e=>{if(canSelectEdge&&(e.key==='Enter'||e.key===' ')){e.preventDefault();activateEdge(c.index);}}}>
    <title>{lookup.get(c.from)?.name+' — '+connectionDescription(c)+' — '+lookup.get(c.to)?.name+(c.notes?' · '+c.notes:'')}</title>
    {canSelectEdge&&<path d={c.path} fill="none" stroke="transparent" strokeWidth="18" className="pact-designer-edge-hit"/>}
    <path d={cablePaths.get(c.index)} fill="none" stroke={colors[c.kind]} strokeWidth={highlightedEdge(c.index)?4.2:2.6} strokeDasharray={c.kind==='Bluetooth'?'3 4':c.kind==='Wireless'?'6 5':undefined} strokeLinejoin="round" className="pact-designer-edge"/>
    <ConnectionBadge edge={c} position={badgePositions.get(c.index)}/>
   </g>)}
   {graph.nodes.map(n=>{const c=lookup.get(n.id),lines=compactEquipmentName(c.name,c.type),on=selectedNodes.includes(n.id),unavailable=c.tone==='neutral'||c.tone==='warning';return <g key={n.id} role={editing||inspect?'button':undefined} tabIndex={(editing||inspect)&&!disabled?0:undefined} aria-pressed={inspect?on:undefined} aria-label={c.name+', '+c.status} className={'pact-designer-node pact-technical-node'+(unavailable?' pact-technical-unavailable':' pact-technical-available')+(c.shared?' pact-technical-shared':'')+(on?' pact-designer-node-selected':'')+(inspect?' pact-saved-node-interactive':'')+(!editing&&c.tone!=='available'?' pact-saved-node-unavailable':'')+(!editing&&c.shared?' pact-saved-node-shared':'')} onPointerDown={e=>begin(e,n)} onClick={()=>{if(!disabled&&(inspect||editing&&tool==='connect'))onNode?.(n.id);}} onKeyDown={e=>nodeKey(e,n)}>
    <title>{c.name+' — '+c.type+(c.specifications?' — '+c.specifications:'')+' — Qty '+(c.quantity??'—')+' — '+c.status+(c.shared?' — Shared equipment':'')}</title>
    <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="6" className="pact-one-line-node pact-designer-node-box"/>
    <g className="pact-designer-node-icon pact-instrument-icon"><NodeIcon type={c.type} category={c.category} x={n.x+9} y={n.y+9}/></g>
    <text x={n.x+37} y={n.y+16} className="pact-one-line-node-title pact-designer-node-title">{lines.map((line,i)=><tspan key={i} x={n.x+37} dy={i?12:0}>{short(line,c.shared?18:27)}</tspan>)}</text>
    {c.shared&&<g><rect x={n.x+n.w-49} y={n.y+7} width="40" height="13" rx="4" className="pact-equipment-shared-tile"/><text x={n.x+n.w-29} y={n.y+16.4} textAnchor="middle" className="pact-equipment-shared-text">Shared</text></g>}
    <text x={n.x+10} y={n.y+44} className="pact-one-line-node-subtitle pact-designer-node-subtitle">{short(c.type+(c.quantity>1?' · ×'+c.quantity:''),21)}</text>
    <circle cx={n.x+132} cy={n.y+40.5} r="3" className={'pact-designer-status-dot pact-one-line-'+c.tone}/>
    <text x={n.x+139} y={n.y+44} className={'pact-one-line-node-status pact-instrument-status pact-one-line-'+c.tone}>{short(c.status,14)}</text>
   </g>;})}
   {visiblePorts.map(({edge,port,end,showLabel})=><EquipmentPort key={edge.index+':'+end} edge={edge} port={port} showLabel={showLabel} highlighted={highlightedEdge(edge.index)} onHoverStart={canSelectEdge?()=>hoverEdge(edge.index):undefined} onHoverEnd={canSelectEdge?()=>unhoverEdge(edge.index):undefined} onSelect={canSelectEdge?e=>{e.stopPropagation();activateEdge(edge.index);}:undefined}/>)}

  </svg>
 </div>;
}
export function DiagramLegend({connections}){
 const kinds=[...new Set(normalizeConnections(connections).map(c=>c.kind).filter(k=>CONNECTION_TYPES.includes(k)))];
 return kinds.length?<div className="pact-one-line-legend">{kinds.map(k=><span key={k}><span aria-hidden="true" className="pact-connection-legend-badge" style={{background:colors[k]}}>{CONNECTION_BADGES[k]||'?'}</span>{k}</span>)}</div>:null;
}
function SavedDiagramView({components,connections,positions,onExpand,onClose,selection,onSelect,showConnectors,onShowConnectors,renderFooter,inspector}){
 const [zoom,setZoom]=useState(1),scroll=useRef(null);
 const available=components.filter(c=>c.tone==='available').length;
 const controls=components.length>1?<div className="pact-saved-diagram-controls">
   {onClose&&<small>{available} of {components.length} components available</small>}
   <div className="pact-designer-zoom" role="group" aria-label="Diagram controls">
    {hasConnectorLabels(connections)&&<ConnectorToggle shown={showConnectors} onChange={onShowConnectors}/>}
    <button type="button" disabled={zoom<=1} onClick={()=>setZoom(v=>Math.max(1,v-.25))} aria-label="Zoom out" title="Zoom out">−</button>
    <button type="button" onClick={()=>{setZoom(1);scroll.current?.scrollTo(0,0);}} title="Fit diagram">Fit</button>
    <button type="button" disabled={zoom>=3} onClick={()=>setZoom(v=>Math.min(3,v+.25))} aria-label="Zoom in" title="Zoom in">+</button>
    {onExpand&&<button type="button" onClick={onExpand} aria-label="Expand diagram" title="Expand diagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/></svg></button>}
    {onClose&&<button type="button" onClick={onClose}>Close</button>}
   </div>
  </div>:null;
 return <>
  <SchematicCanvas components={components} connections={connections} positions={positions} zoom={zoom} scrollRef={scroll} showConnectors={showConnectors} onNode={id=>onSelect({kind:'equipment',id})} onEdge={index=>onSelect({kind:'connection',index})} selectedNodes={selection?.kind==='equipment'?[selection.id]:[]} selectedEdge={selection?.kind==='connection'?selection.index:null}/>
  {renderFooter?<>{inspector}{renderFooter(controls)}</>:<>{controls}{inspector}</>}
 </>;
}
export function SavedSchematic({components,connections,positions,renderInspector,renderFooter}){
 const dialog=useRef(null),[expanded,setExpanded]=useState(false),[selection,setSelection]=useState(null),[showConnectors,setShowConnectors]=useState(true);
 if(!components.length)return null;
 const props={components,connections,positions,selection,onSelect:setSelection,showConnectors,onShowConnectors:setShowConnectors};
 const inspector=renderInspector?.(selection,setSelection,()=>setSelection(null));
 function open(){if(dialog.current?.showModal){dialog.current.showModal();setExpanded(true);}}
 function close(){dialog.current?.close();}
 return <div className={"pact-one-line pact-saved-schematic"+(components.length===1?" pact-saved-single":"")}>
  <SavedDiagramView {...props} onExpand={open} renderFooter={renderFooter} inspector={!expanded&&inspector}/>
  <dialog className="pact-saved-diagram-dialog" ref={dialog} onClose={()=>setExpanded(false)} aria-label="Expanded equipment diagram">
   {expanded&&<><div className="pact-saved-dialog-header"><strong>Equipment diagram</strong><button type="button" onClick={close} aria-label="Close expanded diagram" autoFocus>×</button></div><SavedDiagramView {...props} onClose={close} inspector={inspector}/></>}
  </dialog>
 </div>;
}
function ConnectionDialog({title,onClose,children}){
 const ref=useRef(null);
 useEffect(()=>{
  const dialog=ref.current,previous=document.activeElement;
  if(!dialog)return;
  if(!dialog.open)dialog.showModal();
  return ()=>{if(dialog.open)dialog.close();if(previous?.isConnected)previous.focus?.({preventScroll:true});};
 },[]);
 if(typeof document==='undefined')return null;
 return createPortal(<dialog ref={ref} className="pact-system-equipment-dialog pact-system-connection-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="pact-system-equipment-dialog-heading"><h3>{title}</h3><button type="button" className="pact-inspector-close" aria-label="Close connection window" onClick={onClose}>×</button></div>
  {children}
 </dialog>,document.body);
}
export function SystemDiagramDesigner({components,rows,connections:raw,positions,onConnectionsChange,onPositionsChange,disabled,onAddEquipment,onEditEquipment,initialConnection=null}){
 const connections=normalizeConnections(raw),ids=Object.keys(components);
 const initial=Number.isInteger(initialConnection)?connections[initialConnection]:null;
 const [connectionOpen,setConnectionOpen]=useState(!!initial),[zoom,setZoom]=useState(1),[from,setFrom]=useState(initial?.from||''),[to,setTo]=useState(initial?.to||''),[edit,setEdit]=useState(initial?initialConnection:null),[kind,setKind]=useState(initial?.kind||CONNECTION_TYPES[0]),[label,setLabel]=useState(initial?.label||''),[error,setError]=useState('');
 const [showConnectors,setShowConnectors]=useState(true);
 const [fromConnector,setFromConnector]=useState(initial?.fromConnector||''),[toConnector,setToConnector]=useState(initial?.toConnector||''),[cableType,setCableType]=useState(initial?.cableType||''),[notes,setNotes]=useState(initial?.notes||'');
 const [configuration,setConfiguration]=useState(initial?cableConfiguration(initial):'removable');
 const [fromCableConnector,setFromCableConnector]=useState(initial?.fromCableConnector||''),[toCableConnector,setToCableConnector]=useState(initial?.toCableConnector||'');
 function clearPhysical(){setFromConnector('');setToConnector('');setFromCableConnector('');setToCableConnector('');setConfiguration('removable');setCableType('');}
 function changeConfiguration(value){
  setConfiguration(value);
  if(value==='removable'){
   if(!fromCableConnector)setFromCableConnector(suggestMatingConnector(fromConnector));
   if(!toCableConnector)setToCableConnector(suggestMatingConnector(toConnector));
  }
 }
 function changeConnector(end,value){
  if(end==='from'){
   if(configuration==='removable'&&(!fromCableConnector||fromCableConnector===suggestMatingConnector(fromConnector)))setFromCableConnector(suggestMatingConnector(value));
   setFromConnector(value);
  }else{
   if(configuration==='removable'&&(!toCableConnector||toCableConnector===suggestMatingConnector(toConnector)))setToCableConnector(suggestMatingConnector(value));
   setToConnector(value);
  }
 }
 function candidateConnection(){return normalizeConnections([{from,to,kind,label,fromConnector,toConnector,fromCableConnector,toCableConnector,cableConfiguration:configuration,cableType,notes}])[0];}

 function changeKind(value){if(value!==kind)clearPhysical();setKind(value);}
 const scroll=useRef(null);
 const preview=ids.map(id=>{const r=rows.find(x=>x.id===id),available=r&&r.available===true&&r.quantity>=Number(components[id]);return {id,name:r?equipmentName(r):'Missing equipment',type:r?.type||'Equipment',category:r?.category,specifications:String(r?.specifications||''),quantity:Number(components[id]),status:!r?'Missing':available?'Available':'Not available',tone:available?'available':!r?'warning':'neutral',shared:false};});
 const name=id=>preview.find(c=>c.id===id)?.name||'Choose equipment';
 function clear(){setFrom('');setTo('');setEdit(null);setKind(CONNECTION_TYPES[0]);setLabel('');setNotes('');clearPhysical();setError('');}
 function closeConnection(){clear();setConnectionOpen(false);}
 function openConnection(){if(disabled||ids.length<2||connections.length>=MAX_CONNECTIONS)return;clear();setConnectionOpen(true);}
 function choose(id){if(!disabled)onEditEquipment?.(id);}
 function selectEdge(i){const c=connections[i];if(disabled||!c)return;setConnectionOpen(true);setFrom(c.from);setTo(c.to);setKind(c.kind);setLabel(c.label);setFromConnector(c.fromConnector||'');setToConnector(c.toConnector||'');setConfiguration(cableConfiguration(c));setFromCableConnector(c.fromCableConnector||'');setToCableConnector(c.toCableConnector||'');setCableType(c.cableType||'');setNotes(c.notes||'');setEdit(i);setError('');}
 function saveEdge(){const candidate=candidateConnection();const next=edit===null?[...connections,candidate]:connections.map((c,i)=>i===edit?candidate:c);const issue=connectionError(next,components);if(issue){setError(issue);return;}onConnectionsChange(next);closeConnection();}
 function deleteEdge(){if(edit===null)return;onConnectionsChange(connections.filter((_,i)=>i!==edit));closeConnection();}
 function fit(){setZoom(1);scroll.current?.scrollTo(0,0);}
 return <div className="pact-system-designer">
  <div className="pact-designer-toolbar"><div className="pact-designer-tools" role="group" aria-label="Diagram tools">
   <button type="button" className="button button--secondary button--sm" aria-pressed={!connectionOpen} disabled={disabled||!preview.length} title="Move equipment or drag empty space to navigate the diagram" onClick={()=>{closeConnection();scroll.current?.focus({preventScroll:true});}}>Move</button>
   <button type="button" className="button button--secondary button--sm" disabled={disabled} onClick={onAddEquipment}>+ Add Equipment</button>
   <button type="button" className="button button--secondary button--sm" disabled={disabled||ids.length<2||connections.length>=MAX_CONNECTIONS} title={ids.length<2?'Add at least two pieces of equipment first':connections.length>=MAX_CONNECTIONS?'Connection limit reached':'Add a connection between two components'} onClick={openConnection}>+ Add Connection</button></div>
   <div className="pact-designer-zoom">{hasConnectorLabels(connections)&&<ConnectorToggle shown={showConnectors} onChange={setShowConnectors}/>}<button type="button" className="button button--secondary button--sm" disabled={zoom<=1} onClick={()=>setZoom(v=>Math.max(1,v-.25))} aria-label="Zoom out">−</button><button type="button" className="button button--secondary button--sm" onClick={fit} title="Fit diagram">Fit</button><button type="button" className="button button--secondary button--sm" disabled={zoom>=3} onClick={()=>setZoom(v=>Math.min(3,v+.25))} aria-label="Zoom in">+</button><button type="button" className="button button--secondary button--sm" disabled={disabled} onClick={()=>{onPositionsChange(topologyPositions(preview,connections));fit();}}>Auto arrange</button></div>
  </div>
  {preview.length?<SchematicCanvas components={preview} connections={connections} positions={positions} editing disabled={disabled} onPositionsChange={onPositionsChange} tool="move" onNode={choose} onEdge={selectEdge} selectedNodes={[from,to]} selectedEdge={edit} zoom={zoom} scrollRef={scroll} showConnectors={showConnectors}/>:<p className="pact-kit-empty">Add equipment to start your diagram.</p>}
  <div className="pact-designer-caption"><DiagramLegend connections={connections}/><small>Click to edit. Drag equipment to arrange it, or drag empty space to pan.</small></div>
  {connectionOpen&&<ConnectionDialog title={edit===null?'Add Connection':'Edit Connection'} onClose={closeConnection}>
   <div className="pact-designer-connection-panel">
   <fieldset className="pact-connection-editor-fields" disabled={disabled}>
    <label className="pact-connection-kind">Connection type<select value={kind} onChange={e=>changeKind(e.target.value)}>{CONNECTION_TYPES.map(k=><option key={k}>{k}</option>)}</select></label>
    <div className="pact-connection-endpoints">
     <div className="pact-connection-endpoint">
      <label>Equipment A<select value={ids.includes(from)?from:''} onChange={e=>{setFrom(e.target.value);setFromConnector('');setFromCableConnector('');if(e.target.value===to){setTo('');setToConnector('');setToCableConnector('');}}}><option value="">Choose equipment</option>{ids.map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>

     </div>
     <div className="pact-connection-endpoint">
      <label>Equipment B<select value={ids.includes(to)?to:''} onChange={e=>{setTo(e.target.value);setToConnector('');setToCableConnector('');}}><option value="">Choose equipment</option>{ids.filter(id=>id!==from).map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>

     </div>
    </div>
    {isPhysicalConnection(kind)&&<>
     <label>Cable configuration<select value={configuration} onChange={e=>changeConfiguration(e.target.value)}>
      {[...(edit!==null&&cableConfiguration(connections[edit])==='legacy'?[['legacy','Existing connection — cable not specified']]:[]),
        ['removable','Separate / removable cable'],['from-attached','Cable permanently attached to '+(from?name(from):'equipment A')],
        ['to-attached','Cable permanently attached to '+(to?name(to):'equipment B')],['both-attached','Both pieces have attached cables'],
        ['direct','Direct plug-in (no cable)'],['hardwired','Hardwired (no connectors)']].map(([value,text])=><option key={value} value={value}>{text}</option>)}
     </select></label>
     {configuration!=='hardwired'&&<div className="pact-connection-endpoints">
     <div className="pact-connection-endpoint"><strong>{from?name(from):'Equipment A'}</strong>
      {isPhysicalConnection(kind)&&configuration!=='hardwired'&&<ConnectorInput label={['from-attached','both-attached'].includes(configuration)?'Attached cable connector':'Equipment connector'} value={fromConnector} onChange={value=>changeConnector('from',value)} kind={kind}/>}
      {isPhysicalConnection(kind)&&configuration==='removable'&&<ConnectorInput label="Cable end connector" value={fromCableConnector} onChange={setFromCableConnector} kind={kind}/>}
     </div>
     <div className="pact-connection-endpoint"><strong>{to?name(to):'Equipment B'}</strong>
      {isPhysicalConnection(kind)&&configuration!=='hardwired'&&<ConnectorInput label={['to-attached','both-attached'].includes(configuration)?'Attached cable connector':'Equipment connector'} value={toConnector} onChange={value=>changeConnector('to',value)} kind={kind}/>}
      {isPhysicalConnection(kind)&&configuration==='removable'&&<ConnectorInput label="Cable end connector" value={toCableConnector} onChange={setToCableConnector} kind={kind}/>}
     </div>
     </div>}
     {configuration==='removable'&&<small className="pact-cable-suggestion-note">Common mating connectors are suggested automatically. Verify the actual connectors; all fields can be edited or left blank.</small>}
    </>}
    {from&&to&&from!==to&&ids.includes(from)&&ids.includes(to)&&<div className="pact-connection-live-preview">
     <strong>Connection preview</strong>
     <SchematicCanvas components={preview.filter(c=>c.id===from||c.id===to)} connections={[candidateConnection()]} positions={{[from]:[24,24],[to]:[488,24]}} showConnectors/>
    </div>}
    {isPhysicalConnection(kind)&&configuration!=='direct'&&<label>Cable type (optional)<input value={cableType} maxLength={80} placeholder="e.g., RG-58" onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}} onChange={e=>setCableType(e.target.value)}/></label>}
    <details className="pact-connection-advanced"><summary>Additional details{(label||notes)?' · saved information':''}</summary>
     <div className="pact-connection-advanced-fields">
      <label>Label (optional)<input value={label} maxLength={60} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}} onChange={e=>setLabel(e.target.value)}/></label>
      <label>Connection notes (optional)<textarea value={notes} maxLength={200} rows={2} onChange={e=>setNotes(e.target.value)}/></label>
     </div>
    </details>
   </fieldset>
   {error&&<small role="alert">{error}</small>}
   <div className="pact-equipment-actions"><button type="button" className="button button--primary button--sm" disabled={disabled||!ids.includes(from)||!ids.includes(to)||from===to||edit===null&&connections.length>=MAX_CONNECTIONS} onClick={saveEdge}>{edit===null?'Add Connection':'Update Connection'}</button><button type="button" className="button button--secondary button--sm" disabled={disabled} onClick={closeConnection}>Cancel</button>{edit!==null&&<button type="button" className="button button--danger button--outline button--sm pact-connection-remove" disabled={disabled} onClick={deleteEdge}>Remove Connection</button>}</div>
   </div>
  </ConnectionDialog>}

 </div>;
}
