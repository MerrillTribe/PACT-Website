import React,{useState} from 'react';
import {equipmentName} from './equipmentModel.mjs';
import {buildLineDiagram,CONNECTION_TYPES,MAX_CONNECTIONS,connectionError,normalizeConnections} from './systemConnections.mjs';

const colors={'DC power':'#b45309','AC power':'#b45309','RF / coax':'#2563eb','Audio':'#7c3aed','Data / USB':'#0891b2','Ethernet':'#0891b2','Wireless':'#087f5b','Control':'#7c3aed','Ground':'#64748b','Other':'#64748b'};
const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
export function OneLineDiagram({components,connections}){
 const graph=buildLineDiagram(components,connections);
 const byId=new Map(components.map(c=>[c.id,c]));
 const kinds=[...new Set(graph.edges.map(c=>c.kind))];
 if(!components.length)return null;
 return <div className="pact-one-line">
  <div className="pact-one-line-scroll" tabIndex={0} aria-label="Scrollable one-line diagram">
   <svg className="pact-one-line-svg" role="img" aria-label="Equipment connection schematic" width={graph.width} height={graph.height} viewBox={'0 0 '+graph.width+' '+graph.height}>
    <title>Member-defined one-line diagram</title>
    {graph.edges.map((c,i)=><g key={i}><title>{byId.get(c.from)?.name+' — '+c.kind+' — '+byId.get(c.to)?.name+(c.label?' ('+c.label+')':'')}</title><path d={c.path} fill="none" stroke={colors[c.kind]} strokeWidth="2.5" strokeDasharray={c.kind==='Wireless'?'6 5':undefined} strokeLinejoin="round"/><text x={c.labelX} y={c.labelY} textAnchor="middle" className="pact-one-line-edge-label" fill={colors[c.kind]}>{short(c.label||c.kind,24)}</text></g>)}
    {graph.nodes.map(n=>{const c=byId.get(n.id);return <g key={n.id}><title>{c.name+' — '+c.status+(c.shared?' — shared equipment':'')}</title><rect x={n.x} y={n.y} width={n.w} height={n.h} rx="7" className="pact-one-line-node"/><text x={n.x+n.w/2} y={n.y+22} textAnchor="middle" className="pact-one-line-node-title">{short(c.name,30)}</text><text x={n.x+n.w/2} y={n.y+40} textAnchor="middle" className="pact-one-line-node-subtitle">{short(c.type+' · Qty '+(c.quantity??'—'),34)}</text><text x={n.x+n.w/2} y={n.y+60} textAnchor="middle" className={'pact-one-line-node-status pact-one-line-'+c.tone}>{short(c.status+(c.shared?' · Shared':''),30)}</text></g>})}
   </svg>
  </div>
  {kinds.length>0?<div className="pact-one-line-legend">{kinds.map(k=><span key={k}><span aria-hidden="true" style={{background:colors[k]}}/>{k}</span>)}</div>:<small className="pact-equipment-muted">No connections defined. Edit the system to link its equipment.</small>}
  {graph.edges.length>0&&<details className="pact-one-line-text"><summary>Connection details ({graph.edges.length})</summary><ul>{graph.edges.map((c,i)=><li key={i}>{byId.get(c.from)?.name} — {c.kind}{c.label?' ('+c.label+')':''} — {byId.get(c.to)?.name}</li>)}</ul></details>}
 </div>;
}
export function ConnectionEditor({components,rows,value,onChange,disabled}){
 const [from,setFrom]=useState(''),[to,setTo]=useState(''),[kind,setKind]=useState(CONNECTION_TYPES[0]),[label,setLabel]=useState(''),[problem,setProblem]=useState('');
 const ids=Object.keys(components),connections=normalizeConnections(value);
 const name=id=>{const r=rows.find(r=>r.id===id);return r?equipmentName(r):'Missing equipment';};
 const candidate={from,to,kind,label:label.trim()};
 function add(){const next=[...connections,candidate],issue=connectionError(next,components);if(issue){setProblem(issue);return;}onChange(next);setProblem('');setLabel('');}
 return <div className="pact-connection-editor">
  <div className="pact-equipment-header"><h4>Equipment connections</h4><small>{connections.length} / {MAX_CONNECTIONS}</small></div>
  <p><small>Choose which equipment is connected and identify the connection type. The diagram is a member-reported schematic, not a verified wiring plan.</small></p>
  {connections.map((c,i)=><div className="pact-connection-row" key={i}><div><strong>{name(c.from)} — {name(c.to)}</strong><small>{c.kind}{c.label?' · '+c.label:''}</small></div><button type="button" className="button button--secondary button--sm" disabled={disabled} onClick={()=>{onChange(connections.filter((_,j)=>i!==j));setProblem('');}}>Remove</button></div>)}
  {ids.length<2?<small>Add at least two components to define a connection.</small>:<fieldset className="pact-equipment-fields" disabled={disabled||connections.length>=MAX_CONNECTIONS}>
   <label>From<select value={ids.includes(from)?from:''} onChange={e=>{setFrom(e.target.value);if(e.target.value===to)setTo('');setProblem('');}}><option value="">Choose component</option>{ids.map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>
   <label>To<select value={ids.includes(to)?to:''} onChange={e=>{setTo(e.target.value);setProblem('');}}><option value="">Choose component</option>{ids.filter(id=>id!==from).map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>
   <label>Connection type<select value={kind} onChange={e=>setKind(e.target.value)}>{CONNECTION_TYPES.map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Label (optional)<input value={label} maxLength={60} placeholder="e.g., Anderson Powerpole" onChange={e=>setLabel(e.target.value)}/></label>
   <div className="pact-equipment-wide"><button type="button" className="button button--secondary button--sm" disabled={!ids.includes(from)||!ids.includes(to)||from===to||disabled} onClick={add}>+ Add Connection</button></div>
  </fieldset>}
  {problem&&<p role="alert">{problem}</p>}
  {connections.length>0&&<OneLineDiagram connections={connections} components={ids.map(id=>{const r=rows.find(x=>x.id===id);const available=r&&r.available===true&&r.quantity>=Number(components[id]);return {id,name:name(id),type:r?.type||'Equipment',quantity:Number(components[id]),status:!r?'Missing':available?'Available':'Not available',tone:available?'available':!r?'warning':'neutral',shared:false};})}/>}
 </div>;
}
