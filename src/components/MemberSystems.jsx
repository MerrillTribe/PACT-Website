import React,{useEffect,useMemo,useRef,useState} from 'react';
import {collection,doc,query,where,runTransaction,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {districtName,DISTRICT_NAMES} from '../lib/pactDistricts';
import {EquipmentForm, EquipmentEditorDialog, planLinkedRadioUpdates, radioSyncNotice, useEquipment} from './MemberEquipment';
import {blankEquipment,speakerMicTarget,normalizeEquipment,equipmentError,equipmentName,mergeConfirmedCapabilities} from './equipmentModel.mjs';
import {blankSystem,systemTypes,portabilityOptions,MAX_COMPONENTS,normalizeSystem,systemError,evaluateSystems} from './systemsModel.mjs';
import './MemberSystems.css';
import {describeSystem} from './systemsPresentation.mjs';
import {SavedSchematic,SystemDiagramDesigner} from './SystemDiagramDesigner';
import {normalizeDiagramPositions} from './diagramLayout.mjs';
import {headId,speakerMicId,canUseRemoteHead,canUseSpeakerMic,normalizeRemoteHeads,graphComponents,graphCount,expandRemoteHeadNodes,radioPartsError,updateRadioParts,systemMicTarget,addWithRadioDefaults,unlinkRadioOrEquipment} from './systemRemoteHeads.mjs';
import {CONNECTION_BADGES} from './diagramBadges.mjs';
import {buildRelationshipForest,relationshipConnectorChain,relationshipRailStack,RELATION_COLORS,wirelessRelation} from './systemRelationshipTree.mjs';
import {normalizeConnections,connectionDescription,connectorLocationLabel,cableConfiguration,cableConfigurationLabel} from './systemConnections.mjs';

export function useSystems(memberId,team=false){
 const [state,setState]=useState({ready:false,error:'',rows:[]});
 useEffect(()=>{
  setState({ready:false,error:'',rows:[]});
  if(!db||(!memberId&&!team))return;
  const ref=collection(db,'memberSystems');
  return sharedSnapshot(team?ref:query(ref,where('memberId','==',memberId)),s=>{
   if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
   setState({ready:true,error:'',rows:s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>String(a.name).localeCompare(String(b.name)))});
  },e=>setState({ready:false,error:e.message,rows:[]}));
 },[memberId,team]);
 return state;
}
function Status({s,presentation}){
 const count=presentation?.components.filter(c=>c.tone==='available').length;
 const total=presentation?.components.length;
 const componentCount=presentation&&total>0?count+' of '+total+' '+(total===1?'component':'components')+' available':null;
 const label=!s.complete?'Incomplete':!s.componentAvailable?(componentCount||'Component unavailable'):!s.available?'Not available':s.conflicts.length?'Shared equipment conflict':(componentCount||'Reported available');
 return <span className={'pact-equipment-availability'+(s.individuallyAvailable&&!s.conflicts.length?' pact-equipment-available':s.conflicts.length||!s.complete?' pact-system-warning':'')}>{label}</span>;
}
// Display-only cleanup of redundant system information.
const systemHeaderCapabilities=ids=>ids.filter(id=>id!=='base');
const showComponentIssue=issue=>!!issue&&String(issue).trim().replace(/\.$/,'').toLowerCase()!=='equipment is not marked available for deployment';
function CapabilityTags({ids,options,selected}){
 const shown=options.filter(([id])=>ids.includes(id));
 return shown.length?<div className="pact-equipment-chips">{shown.map(([id,label])=><span key={id}>{label}{selected&&!selected.includes(id)&&<small> · not selected</small>}</span>)}</div>:<small>No associated capabilities</small>;
}
function ComponentList({s}){
 return <div className="pact-system-components">{s.componentsResolved.map(c=><div key={c.id} className="pact-system-component"><div><strong>{c.equipment?equipmentName(c.equipment):'Missing or removed equipment'}</strong><small>{c.equipment?.type||'Update system to replace this component'}</small></div>
  <div><span>Qty {Number.isInteger(c.quantity)?c.quantity:'—'}</span>{c.equipment&&c.equipment.quantity<c.quantity&&<small className="pact-system-alert">Only {c.equipment.quantity} owned</small>}{c.equipment&&!c.equipment.available&&<small className="pact-system-alert">Not available</small>}{s.shared.includes(c.id)&&<small className={s.conflicts.includes(c.id)?'pact-system-alert':''}>{s.conflicts.includes(c.id)?'Insufficient shared quantity':'Shared with another system'}</small>}</div>
 </div>)}</div>;
}
function ComponentAvailability({component}){
 const c=component;
 return <div className="pact-system-component-content">
  <div className="pact-system-component-top">
   <div className="pact-system-component-name"><strong>{c.name}</strong><small>{c.virtualPart?'Part of radio':c.type+' · Qty '+(c.quantity??'—')}</small></div>
   <span className={'pact-equipment-availability'+(c.tone==='available'?' pact-equipment-available':c.tone==='warning'?' pact-system-warning':'')}>{c.status}</span>
  </div>
  {showComponentIssue(c.issue)&&<small className="pact-system-component-issue">{c.issue}</small>}
  {c.shared&&<div className={'pact-system-shared'+(c.conflict?' pact-system-shared-conflict':'')}>
   <strong>{c.conflict?'Shared equipment conflict':'Shared equipment'}</strong>
   <small>Also linked to: {c.otherSystems.length?c.otherSystems.join(', '):'another system'}</small>
   {c.conflict&&<small>{c.required} required across individually available systems · {c.owned} owned</small>}
  </div>}
 </div>;
}
// Presentation only: the availability model and saved records are unchanged.
function supplementalReadinessReason(reason){
 const text=String(reason).trim();
 // Routine availability is already shown on the card, per component and checkbox.
 return !/(?:^|:\s*)equipment is not marked available for deployment\.?$/i.test(text)
  && !/^this system is not marked available for deployment\.?\s*(?:edit the system to change this setting\.?)?$/i.test(text);
}
function SystemReadinessExplanation({presentation,compact=false}){
 const reasons=compact?presentation.reasons.filter(supplementalReadinessReason):presentation.reasons;
 const {conflicts}=presentation;
 if(!reasons.length&&!conflicts.length)return null;
 if(reasons.length===1&&!conflicts.length&&reasons[0].startsWith('This system is not marked'))return <p className="pact-system-inline-status">System availability is turned off.</p>;
 return <div className="pact-system-readiness-note">
  {reasons.length>0&&<><strong>Why this system is unavailable</strong><ul>{reasons.map((reason,i)=><li key={i}>{reason}</li>)}</ul></>}
  {conflicts.length>0&&<><strong>Simultaneous deployment conflict</strong><ul>{conflicts.map((reason,i)=><li key={i}>{reason}</li>)}</ul><small>Each system may be usable on its own. Resolve shared equipment before deploying them together.</small></>}
 </div>;
}
function SystemDetails({system,presentation,mode,busy,onAvailability,actions,diagramControls}){
 const [open,setOpen]=useState(false);
 const panelId="pact-system-details-"+system.id;
 const components=expandRemoteHeadNodes(presentation.components,normalizeRemoteHeads(system.remoteHeads,system.components));
 const name=id=>components.find(c=>c.id===id)?.name||'Missing equipment';
 const connections=normalizeConnections(system.connections).filter(c=>
  c.label||c.notes||c.cableType||c.fromConnector||c.toConnector||
  c.fromCableConnector||c.toCableConnector||
  (c.kind!=='Bluetooth'&&c.kind!=='Wireless'&&cableConfiguration(c)!=='legacy'));
 const hasSetup=system.setupMinutes!=null&&String(system.setupMinutes).trim()!=='';
 const power=String(system.powerRequirements??'').trim(),notes=String(system.notes??'').trim();
 const hasInfo=hasSetup||!!power||!!notes;
 return <div className="pact-system-card-details pact-system-unified-footer">
  <div className="pact-system-footer-row">
   <button type="button" className="pact-system-details-toggle" aria-expanded={open} aria-controls={panelId} onClick={()=>setOpen(v=>!v)}><span aria-hidden="true">{open?'▾':'▸'}</span><strong>System Details</strong></button>
   {diagramControls}
   {actions}
  </div>
  <div id={panelId} hidden={!open} className="pact-system-details-content">
   <label className="pact-equipment-check pact-system-direct-availability"><input type="checkbox" checked={system.available===true} disabled={busy} onChange={e=>onAvailability(system,e.target.checked)}/>Mark system available for deployment</label>
   <SystemReadinessExplanation presentation={presentation} compact/>
   {hasInfo&&<dl className="pact-system-detail-meta pact-system-supplemental-info">
    {hasSetup&&<><dt>Setup time</dt><dd>{system.setupMinutes} {Number(system.setupMinutes)===1?'minute':'minutes'}</dd></>}
    {power&&<><dt>Power requirements</dt><dd>{power}</dd></>}
    {notes&&<><dt>Notes</dt><dd>{notes}</dd></>}
   </dl>}
   {connections.length>0&&<details className="pact-system-extra-connections">
    <summary>Connection Details ({connections.length})</summary>
    <ul className="pact-system-detail-connections">{connections.map((c,i)=><li key={i}>
     <strong>{name(c.from)} — {name(c.to)}</strong>
     <small>{connectionDescription(c)}</small>
     {c.notes&&<small>{c.notes}</small>}
    </li>)}</ul>
   </details>}
  </div>
 </div>;
}
function DiagramInspector({selection,system,components,options,selected,busy,onClose,onSelect,onGearEdit,onGearAvailability,onConnectionEdit,feedback}){
 if(!selection)return null;
 const connections=normalizeConnections(system.connections);
 const title=id=>components.find(c=>c.id===id)?.name||'Missing equipment';
 if(selection.kind==='connection'){
  const c=connections[selection.index];if(!c)return null;
  return <section className="pact-diagram-inspector" aria-label="Connection details">
   <div className="pact-inspector-header"><div><strong>{c.kind}</strong><small>{c.label||'Connection'}</small></div><button type="button" className="pact-inspector-close" aria-label="Close connection details" onClick={onClose}>×</button></div>
   <div className="pact-inspector-endpoints"><button type="button" onClick={()=>onSelect({kind:'equipment',id:c.from})}>{title(c.from)}</button><span aria-hidden="true">—</span><button type="button" onClick={()=>onSelect({kind:'equipment',id:c.to})}>{title(c.to)}</button></div>
   {(c.fromConnector||c.toConnector||c.fromCableConnector||c.toCableConnector||c.cableConfiguration||c.cableType||c.notes)&&<dl className="pact-system-detail-meta pact-connector-details">{cableConfiguration(c)!=='legacy'&&<><dt>Cable configuration</dt><dd>{cableConfigurationLabel(c)}</dd></>}{c.fromConnector&&<><dt>{title(c.from)} connector</dt><dd>{c.fromConnector} · {connectorLocationLabel(c,'from')}</dd></>}{c.fromCableConnector&&<><dt>{title(c.from)} cable end</dt><dd>{c.fromCableConnector}</dd></>}{c.toCableConnector&&<><dt>{title(c.to)} cable end</dt><dd>{c.toCableConnector}</dd></>}{c.toConnector&&<><dt>{title(c.to)} connector</dt><dd>{c.toConnector} · {connectorLocationLabel(c,'to')}</dd></>}{c.cableType&&<><dt>Cable</dt><dd>{c.cableType}</dd></>}{c.notes&&<><dt>Notes</dt><dd>{c.notes}</dd></>}</dl>}
   <div className="pact-inspector-actions"><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>onConnectionEdit(system,selection.index)}>Edit connection</button></div>
  </section>;
 }
 const c=components.find(x=>x.id===selection.id);if(!c)return null;
 const row=system.componentsResolved.find(x=>x.id===c.id)?.equipment;
 const links=connections.filter(x=>x.from===c.id||x.to===c.id);
 return <section className="pact-diagram-inspector" aria-label="Equipment details">
  <div className="pact-inspector-header"><div><strong>{c.name}</strong><small>{c.virtualPart?'Part of '+(title(c.parentId)):c.type+' · '+(c.quantity??'—')+' linked'+(row?' / '+row.quantity+' owned':'')}</small></div><span className={'pact-equipment-availability'+(c.tone==='available'?' pact-equipment-available':' pact-system-warning')}>{c.status}</span><button type="button" className="pact-inspector-close" aria-label="Close equipment details" onClick={onClose}>×</button></div>
  {showComponentIssue(c.issue)&&<p className="pact-inspector-issue">{c.issue}</p>}
  {row&&<><div className="pact-inspector-capabilities"><CapabilityTags ids={row.capabilities||[]} options={options} selected={selected}/></div>
   {(row.specifications||row.notes)&&<div className="pact-inspector-notes">{row.specifications&&<p><strong>Specifications: </strong>{row.specifications}</p>}{row.notes&&<p><strong>Notes: </strong>{row.notes}</p>}</div>}</>}
  {links.length>0&&<div className="pact-inspector-section"><strong>Connected equipment</strong>{links.map((link,i)=>{const id=link.from===c.id?link.to:link.from;return <div className="pact-inspector-link" key={i}><button type="button" onClick={()=>onSelect({kind:'equipment',id})}>{title(id)}</button><small>{connectionDescription(link)}</small></div>;})}</div>}
  {c.virtualPart&&<div className="pact-inspector-section"><button type="button" className="button button--secondary button--sm" onClick={()=>onSelect({kind:'equipment',id:c.parentId})}>View radio</button></div>}
  <div className="pact-inspector-section"><strong>Linked systems</strong><p>{[system.name,...c.otherSystems].join(' · ')}</p>{c.conflict&&<small>{c.required} required across individually available systems · {c.owned} owned</small>}</div>
  {row&&<div className="pact-inspector-actions"><label className="pact-equipment-check"><input type="checkbox" checked={row.available===true} disabled={busy} onChange={e=>onGearAvailability(row,e.target.checked)}/>Equipment available for deployment</label><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>onGearEdit(row)}>Edit equipment</button></div>}
  {feedback?.id===c.id&&<small role={feedback.error?'alert':'status'}>{feedback.text}</small>}
 </section>;
}
function RelationshipBadge({edge}){
 return <span className="pact-relationship-badge" style={{background:RELATION_COLORS[edge.kind]||RELATION_COLORS.Other}} aria-hidden="true">{CONNECTION_BADGES[edge.kind]||'?'}</span>;
}
function RelationshipLinkText({edge,startId}){
 const chain=relationshipConnectorChain(edge,startId);
 return <span className="pact-relationship-link-copy"><strong>{edge.kind}</strong>{chain.compact&&<span className="pact-relationship-connectors" title={chain.full} aria-label={chain.full}>{chain.compact}</span>}{edge.cableType&&<small>{edge.cableType}</small>}{edge.label&&<small>{edge.label}</small>}</span>;
}
function RelationshipRailPair({items}){
 if(!items.length)return null;
 return <div className="pact-relationship-rail-pair" aria-hidden="true">{items.map((connector,i)=><span className="pact-relationship-rail-connector" key={i} title={connector.full}>{connector.label}</span>)}</div>;
}
function RelationshipRailLink({edge,parent,component,startId,branch=false}){
 const chain=relationshipConnectorChain(edge,startId);
 const description=[(parent?.name||'Equipment')+' — '+component.name,edge.kind,chain.full,edge.cableType,edge.label,edge.notes].filter(Boolean).join(' · ');
 const stack=relationshipRailStack(edge,startId);
 return <div className="pact-relationship-link pact-relationship-rail-link" role="group" aria-label={description} title={description}>
  <div className="pact-relationship-rail-stack">
   {branch&&<RelationshipRailPair items={stack.before}/>}
   <RelationshipBadge edge={edge}/>
   {stack.after.length>0&&<div className="pact-relationship-rail-inbound"><RelationshipRailPair items={stack.after}/></div>}
  </div>
 </div>;
}
function RelationshipNode({node,lookup,branch=false}){
 const component=lookup.get(node.id);
 const incoming=node.edge,outgoing=node.children.length===1?node.children[0].edge:null;
 const outbound=outgoing?relationshipRailStack(outgoing,node.id).before:[];
 const cssVars={'--pact-rel-incoming':RELATION_COLORS[incoming?.kind]||'var(--ifm-color-emphasis-400)','--pact-rel-next':RELATION_COLORS[outgoing?.kind]||'var(--ifm-color-emphasis-400)','--pact-rel-in-style':wirelessRelation(incoming)?'dashed':'solid','--pact-rel-next-style':wirelessRelation(outgoing)?'dashed':'solid'};
 const parent=lookup.get(node.parent);
 return <li className={'pact-relationship-node'+(incoming?' pact-relationship-has-incoming':'')+(node.children.length?' pact-relationship-has-children':'')+(branch?' pact-relationship-branch-child':'')} style={cssVars}>
  {incoming&&<RelationshipRailLink edge={incoming} parent={parent} component={component} startId={node.parent} branch={branch}/>}
  <div className="pact-relationship-component">
   <span className="pact-relationship-node-marker" aria-hidden="true"/>
   {outbound.length>0&&<div className="pact-relationship-node-output"><RelationshipRailPair items={outbound}/></div>}
   <div className="pact-relationship-node-content">
    <ComponentAvailability component={component}/>
    {node.crossLinks.length>0&&<div className="pact-relationship-cross-links">{node.crossLinks.map(({edge,otherId})=><div className="pact-relationship-cross-link" key={edge.index}><RelationshipBadge edge={edge}/><div><small>Also connected to <strong>{lookup.get(otherId)?.name||'equipment'}</strong></small><RelationshipLinkText edge={edge} startId={node.id}/></div></div>)}</div>}
   </div>
  </div>
  {node.children.length>0&&<ul className={'pact-relationship-children'+(node.children.length>1?' pact-relationship-branches':' pact-relationship-chain')} aria-label={'Connections from '+component.name}>
   {node.children.map(child=><RelationshipNode key={child.id} node={child} lookup={lookup} branch={node.children.length>1}/>)}
  </ul>}
 </li>;
}
function SystemRelationshipList({components,connections}){
 const lookup=new Map(components.map(c=>[c.id,c]));
 const {groups,isolated}=buildRelationshipForest(components,connections);
 return <div className="pact-system-relationship-list" aria-label="Equipment relationships">
  {groups.length>0&&<ul className="pact-relationship-forest" aria-label="Connected equipment">{groups.map(node=><RelationshipNode key={node.id} node={node} lookup={lookup}/>)}</ul>}
  {isolated.length>0&&<div className={'pact-relationship-isolated'+(groups.length?' pact-relationship-separated':'')}>
   {groups.length>0&&<div className="pact-relationship-isolated-heading">Unconnected equipment</div>}
   <ul className="pact-relationship-forest" aria-label="Unconnected equipment">{isolated.map(node=><RelationshipNode key={node.id} node={node} lookup={lookup}/>)}</ul>
  </div>}
 </div>;
}
function MemberSystemComponents({system,presentation,mode,options,selected,busy,onGearEdit,onGearAvailability,onConnectionEdit,feedback,renderFooter}){
 const components=expandRemoteHeadNodes(presentation.components.map(c=>{const row=system.componentsResolved.find(x=>x.id===c.id)?.equipment;return {...c,category:row?.category,specifications:String(row?.specifications||'')};}),normalizeRemoteHeads(system.remoteHeads,system.components));
 if(!components.length)return <><p className="pact-kit-empty">No linked equipment.</p>{renderFooter?.(null)}</>;
 if(mode==='list')return <><SystemRelationshipList components={components} connections={system.connections}/>{renderFooter?.(null)}</>;
 return <SavedSchematic components={components} connections={system.connections} positions={system.diagramPositions} renderFooter={renderFooter} renderInspector={(selection,onSelect,onClose)=><DiagramInspector selection={selection} system={system} components={components} options={options} selected={selected} busy={busy} onClose={onClose} onSelect={onSelect} onGearEdit={onGearEdit} onGearAvailability={onGearAvailability} onConnectionEdit={onConnectionEdit} feedback={feedback}/>}/>;
}

function SystemEquipmentDialog({title,onClose,children}){
 const ref=useRef(null);
 useEffect(()=>{const dialog=ref.current,previous=document.activeElement;if(!dialog)return;if(!dialog.open)dialog.showModal();return ()=>{if(dialog.open)dialog.close();if(previous?.isConnected)previous.focus?.({preventScroll:true});};},[]);
 return <dialog ref={ref} className="pact-system-equipment-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="pact-system-equipment-dialog-heading"><h3>{title}</h3><button type="button" className="pact-inspector-close" aria-label="Close equipment window" onClick={onClose}>×</button></div>
  {children}
 </dialog>;
}

const sameTimestamp=(a,b)=>a?.isEqual?.(b)===true;
export default function MemberSystems({memberId,equipment,groups,options,selected,embedded=false,navigation,state,canConfirm=false,onCapabilityMutation}){
 const [draft,setDraft]=useState(null),[staged,setStaged]=useState({}),[newGear,setNewGear]=useState(null),[gearError,setGearError]=useState(''),[pick,setPick]=useState(''),[pickerOpen,setPickerOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[deleting,setDeleting]=useState(null);
 const [equipmentEdit,setEquipmentEdit]=useState(null),[equipmentEditError,setEquipmentEditError]=useState(''),[equipmentFeedback,setEquipmentFeedback]=useState(null),[initialConnection,setInitialConnection]=useState(null);
 const lock=useRef(false);
 const results=useMemo(()=>evaluateSystems(state.rows,equipment.rows),[state.rows,equipment.rows]);
 const [systemView,setSystemView]=useState('diagram');
 const [collapsed,setCollapsed]=useState({});
 const [detailsOpen,setDetailsOpen]=useState(false),[componentId,setComponentId]=useState(null),[componentQty,setComponentQty]=useState(''),[remoteHeadChecked,setRemoteHeadChecked]=useState(false),[speakerMicChecked,setSpeakerMicChecked]=useState(false),[micTarget,setMicTarget]=useState('head'),[micTargetEdited,setMicTargetEdited]=useState(false),[componentError,setComponentError]=useState(''),[confirmUnlink,setConfirmUnlink]=useState(false),[designerRevision,setDesignerRevision]=useState(0);

 const presentations=useMemo(()=>new Map(results.map(s=>[s.id,describeSystem(s,results)])),[results]);
 const editingRows=[...equipment.rows,...Object.entries(staged).map(([id,r])=>({...r,id,memberId}))];
 const componentRow=componentId?editingRows.find(r=>r.id===componentId):null;
 const hadHead=!!(componentId&&draft&&Object.hasOwn(draft.remoteHeads||{},headId(componentId)));
 const hadMic=!!(componentId&&draft&&Object.hasOwn(draft.remoteHeads||{},speakerMicId(componentId)));
 // Preview changes behind the modal; closing without Done leaves the draft untouched.
 const previewQty=Number(componentQty);
 const previewIssue=componentId&&draft&&Number.isInteger(previewQty)&&previewQty>=1&&previewQty<=Math.min(componentRow?.quantity||99,99)?radioPartsError(draft,componentId,previewQty,remoteHeadChecked,speakerMicChecked,componentRow,micTarget,micTargetEdited):'';
 const componentPreview=componentId&&draft&&Number.isInteger(previewQty)&&previewQty>=1&&previewQty<=Math.min(componentRow?.quantity||99,99)&&!previewIssue?updateRadioParts(draft,componentId,previewQty,remoteHeadChecked,speakerMicChecked,micTarget,micTargetEdited):draft;
 const canEdit=state.ready&&equipment.ready;
 function closeEquipmentWindow(){setPickerOpen(false);setComponentId(null);setConfirmUnlink(false);setNewGear(null);setGearError('');}
 function openEquipmentPicker(){if(busy||lock.current)return;setComponentId(null);setPick('');setPickerOpen(true);}
 function openComponent(id){if(busy||lock.current||!draft)return;id=normalizeRemoteHeads(draft.remoteHeads,draft.components)[id]||id;if(!Object.hasOwn(draft.components,id))return;setPickerOpen(false);setComponentQty(draft.components[id]);setRemoteHeadChecked(Object.hasOwn(draft.remoteHeads||{},headId(id)));setSpeakerMicChecked(Object.hasOwn(draft.remoteHeads||{},speakerMicId(id)));setMicTarget(systemMicTarget(draft,id,editingRows.find(r=>r.id===id)));setMicTargetEdited(false);setComponentError('');setConfirmUnlink(false);setComponentId(id);}
 function applyComponentQuantity(){const q=Number(componentQty);if(!componentId||!Number.isInteger(q)||q<1||q>Math.min(componentRow?.quantity||99,99))return;const issue=radioPartsError(draft,componentId,q,remoteHeadChecked,speakerMicChecked,componentRow,micTarget,micTargetEdited);if(issue){setComponentError(issue);return;}setDraft(d=>updateRadioParts(d,componentId,q,remoteHeadChecked,speakerMicChecked,micTarget,micTargetEdited));setInitialConnection(null);setDesignerRevision(v=>v+1);setError('');closeEquipmentWindow();}
 function removeSelectedComponent(){if(!componentId)return;unlink(componentId);setInitialConnection(null);setDesignerRevision(v=>v+1);setError('');closeEquipmentWindow();}
 function start(s,connectionIndex=null){if(lock.current||equipmentEdit)return;setInitialConnection(connectionIndex);setDraft(s?{...s,setupMinutes:s.setupMinutes??'',components:{...s.components},remoteHeads:normalizeRemoteHeads(s.remoteHeads,s.components),connections:normalizeConnections(s.connections),diagramPositions:normalizeDiagramPositions(s.diagramPositions,graphComponents(s.components,s.remoteHeads))}:blankSystem());setDetailsOpen(!s);setComponentId(null);setConfirmUnlink(false);setDesignerRevision(0);setStaged({});setNewGear(null);setGearError('');setPick('');setPickerOpen(false);setError('');setNotice('');setDeleting(null);}
 function editGear(row){
  if(!canEdit||lock.current||draft||deleting||row.memberId!==memberId)return;
  setEquipmentEdit({...blankEquipment(),...row,capabilities:[...(row.capabilities||[])],confirmLinked:false});setEquipmentEditError('');setNotice('');setEquipmentFeedback(null);setError('');
 }
 async function saveGear(e){
  e.preventDefault();if(!equipmentEdit||!canEdit||lock.current||draft||deleting)return;
  const data=normalizeEquipment(equipmentEdit,options),issue=equipmentError(data);
  if(issue){setEquipmentEditError(issue);return;}
  const confirm=equipmentEdit.confirmLinked===true&&data.capabilities.some(id=>!selected.includes(id));
  if(confirm&&!canConfirm){setEquipmentEditError('Save or finish capability edits before confirming linked capabilities.');return;}
  if(confirm)onCapabilityMutation?.(true);
  lock.current=true;setBusy(true);setEquipmentEditError('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'memberEquipment',equipmentEdit.id);
   const plan=await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(auth.currentUser?.uid!==uid||!snap.exists()||snap.data().memberId!==memberId||!sameTimestamp(snap.data().updatedAt,equipmentEdit.updatedAt))throw new Error('Equipment changed. Cancel and reopen the editor.');
    let capRef=null,confirmed=null;
    if(confirm){capRef=doc(db,'memberCapabilities',memberId);const cap=await tx.get(capRef);confirmed=mergeConfirmedCapabilities(cap.data()?.capabilities,selected,data.capabilities,options);}
    const plan=await planLinkedRadioUpdates(tx,state,memberId,equipmentEdit.id,data,equipmentEdit);
    tx.update(ref,{...data,updatedAt:serverTimestamp()});
    if(confirmed)tx.set(capRef,{capabilities:confirmed,reviewedAt:serverTimestamp()});
    for(const update of plan.updates)tx.update(update.ref,{...update.data,updatedAt:serverTimestamp()});
    return plan;
   });
   setEquipmentEdit(null);setNotice((confirm?'Equipment and confirmed capabilities saved.':'Equipment saved.')+radioSyncNotice(plan));
  }catch(e){setEquipmentEditError(e.code==='permission-denied'?'Firestore refused the equipment or linked-system update. Verify the integrated radio accessories rules are published in the correct Firebase project. No changes were saved.':e.message||'Unable to save equipment.');}finally{lock.current=false;setBusy(false);if(confirm)onCapabilityMutation?.(false);}
 }
 async function toggleGear(row,value){
  if(!canEdit||lock.current||draft||deleting||equipmentEdit||row.memberId!==memberId)return;
  lock.current=true;setBusy(true);setEquipmentFeedback(null);setError('');setNotice('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'memberEquipment',row.id);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(auth.currentUser?.uid!==uid||!snap.exists()||snap.data().memberId!==memberId||!sameTimestamp(snap.data().updatedAt,row.updatedAt))throw new Error('Equipment changed. Reselect the component and try again.');
    tx.update(ref,{available:value,updatedAt:serverTimestamp()});
   });
   setEquipmentFeedback({id:row.id,text:'Equipment availability updated.',error:false});
  }catch(e){const message=e.message||'Unable to update equipment availability.';setEquipmentFeedback({id:row.id,text:message,error:true});}finally{lock.current=false;setBusy(false);}
 }
 function change(k,v){setDraft(d=>({...d,[k]:v}));setError('');}
 function add(id,row){
  if(!id||Object.hasOwn(draft.components,id)||graphCount(draft)>=MAX_COMPONENTS)return false;
  const outcome=addWithRadioDefaults(draft,id,row||equipment.rows.find(r=>r.id===id));
  if(outcome.issue){setGearError(outcome.issue);return false;}
  setDraft(outcome.system);setGearError('');setError('');return true;
 }
 function unlink(id){setDraft(d=>unlinkRadioOrEquipment(d,id));setStaged(old=>{const next={...old};delete next[id];return next;});}
 function stage(e){
  e.preventDefault();
  if(!newGear||graphCount(draft)>=MAX_COMPONENTS)return;
  const data=normalizeEquipment(newGear,options),issue=equipmentError(data);
  if(issue){setGearError(issue);return;}
  if(newGear.confirmLinked===true&&!canConfirm&&data.capabilities.some(id=>!selected.includes(id))){setGearError('Finish capability edits or uncheck capability confirmation before adding this component.');return;}
  // Allocate a document ID locally. No database write until Save System.
  const id=doc(collection(db,'memberEquipment')).id;
  if(!add(id,data))return;setStaged(old=>({...old,[id]:{...data,confirmLinked:newGear.confirmLinked===true}}));setNewGear(null);setGearError('');
 }
 async function save(e){
  e.preventDefault();if(!canEdit||!draft||newGear||pickerOpen||componentId||lock.current)return;
  const data=normalizeSystem(draft),issue=systemError(data);
  if(issue){setError(issue);if(!data.name||data.name.length>120||!systemTypes.includes(data.type)||!portabilityOptions.includes(data.portability)||/setup time|field is too long/i.test(issue))setDetailsOpen(true);else if(!Object.keys(data.components).length)openEquipmentPicker();else if(issue.includes('equipment records')){const invalid=Object.entries(data.components).find(([id,q])=>!Number.isInteger(q)||q<1||q>99);if(invalid)openComponent(invalid[0]);}return;}
  const confirmIds=[...new Set(Object.entries(staged).filter(([id,g])=>Object.hasOwn(data.components,id)&&g.confirmLinked).flatMap(([,g])=>g.capabilities))];
  const confirm=confirmIds.some(id=>!selected.includes(id));
  if(confirm&&!canConfirm){setError('Save or finish capability edits before confirming newly linked capabilities.');return;}
  if(confirm)onCapabilityMutation?.(true);
  lock.current=true;setBusy(true);setError('');setNotice('');
  let phase='starting the transaction';
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=draft.id?doc(db,'memberSystems',draft.id):doc(collection(db,'memberSystems'));
   await runTransaction(db,async tx=>{
    if(auth.currentUser?.uid!==uid)throw new Error('Account changed.');
    if(draft.id){phase='reading the existing system';const s=await tx.get(ref);if(!s.exists()||s.data().memberId!==memberId||!sameTimestamp(s.data().updatedAt,draft.updatedAt))throw new Error('System changed. Cancel and reopen it.');}
    // Validate existing components against current inventory, including owner
    // and quantities, before performing any writes.
    for(const [id,q] of Object.entries(data.components)){
     if(staged[id]){if(staged[id].quantity<q)throw new Error('A new component has insufficient quantity.');continue;}
     phase='reading linked equipment';const s=await tx.get(doc(db,'memberEquipment',id));
     if(!s.exists()||s.data().memberId!==memberId||s.data().quantity<q)throw new Error('A linked component is missing or has insufficient quantity. Update the system.');
    }
    let capRef=null,confirmed=null;
    if(confirm){
     phase='reading member capabilities';capRef=doc(db,'memberCapabilities',memberId);
     const snap=await tx.get(capRef);
     confirmed=mergeConfirmedCapabilities(snap.data()?.capabilities,selected,confirmIds,options);
    }
    phase='committing the system'+(Object.keys(staged).length?' and new equipment':'')+(confirm?' and capabilities':'');
    for(const [id,g] of Object.entries(staged))if(Object.hasOwn(data.components,id)){
     const {confirmLinked,...record}=g;
     tx.set(doc(db,'memberEquipment',id),{...record,memberId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    }
    if(confirmed)tx.set(capRef,{capabilities:confirmed,reviewedAt:serverTimestamp()});
    if(draft.id)tx.update(ref,{...data,updatedAt:serverTimestamp()});
    else tx.set(ref,{...data,memberId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
   });
   setDraft(null);setStaged({});setNotice(confirm?'System, equipment and confirmed capabilities saved.':'Communications system saved.');
  }catch(e){setError(e.code==='permission-denied'?'Firestore denied access while '+phase+'. System: '+Object.keys(data.components).length+' equipment, '+Object.keys(data.remoteHeads).length+' accessories, '+data.connections.length+' connections, '+Object.keys(data.diagramPositions).length+' positions. No changes saved. If this persists with the updated rules, report these details.':e.message||'Unable to save system.');}finally{lock.current=false;setBusy(false);if(confirm)onCapabilityMutation?.(false);}
 }
 async function toggleAvailability(s,value){
  if(lock.current||!canEdit||draft||deleting)return;
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'memberSystems',s.id);
   await runTransaction(db,async tx=>{
    const record=await tx.get(ref);
    if(auth.currentUser?.uid!==uid||!record.exists()||record.data().memberId!==memberId||!sameTimestamp(record.data().updatedAt,s.updatedAt))throw new Error('System changed. Refresh the system and try again.');
    tx.update(ref,{available:value,updatedAt:serverTimestamp()});
   });
   setNotice('System availability updated.');
  }catch(e){setError(e.message||'Unable to update system availability.');}finally{lock.current=false;setBusy(false);}
 }
 async function remove(s){
  if(lock.current||!canEdit)return;lock.current=true;setBusy(true);setError('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'memberSystems',s.id);
   await runTransaction(db,async tx=>{const r=await tx.get(ref);if(auth.currentUser?.uid!==uid||!r.exists()||r.data().memberId!==memberId||!sameTimestamp(r.data().updatedAt,s.updatedAt))throw new Error('System changed. Reopen it.');tx.delete(ref);});
   setDeleting(null);setNotice('System removed. Your equipment is unchanged.');
  }catch(e){setError(e.message||'Unable to remove system.');}finally{lock.current=false;setBusy(false);}
 }
 return <section className={embedded?"pact-equipment-embedded":"pact-equipment-panel"} aria-label="Communications systems">
  {!embedded&&<h2>My Communications Systems</h2>}
  <div className="pact-workspace-viewbar pact-system-viewbar">
   {navigation}
   {canEdit&&!state.error&&!equipment.error&&!draft&&!equipmentEdit&&<>
    <div className="pact-workspace-context-actions" style={{marginLeft:0,justifyContent:'flex-start'}}>
     <button type="button" className="button button--primary button--sm" disabled={!!deleting||busy} onClick={()=>start()}>Add System</button>
     {results.some(s=>s.conflicts.length>0)&&<div className="pact-system-summary"><span className="pact-system-summary-conflict">{results.filter(s=>s.conflicts.length>0).length} with shared equipment conflicts</span></div>}
    </div>
    {results.length>0&&<div className="pact-workspace-context-actions">
     <div className="pact-equipment-view-toggle pact-workspace-display-toggle" role="group" aria-label="Systems display mode">{['list','diagram'].map(mode=><button key={mode} type="button" aria-pressed={systemView===mode} onClick={()=>setSystemView(mode)}>{mode==='list'?'List':'Diagram'}</button>)}</div>
    </div>}
   </>}
  </div>
  {state.error||equipment.error?<p role="alert">Unable to load systems or equipment: {state.error||equipment.error}</p>:!canEdit?<p>Loading systems…</p>:<>
   {equipmentEdit&&<EquipmentEditorDialog title="Edit Equipment" busy={busy} onClose={()=>{setEquipmentEdit(null);setEquipmentEditError('');}}><EquipmentForm draft={equipmentEdit} setDraft={setEquipmentEdit} groups={groups} selected={selected} canConfirm={canConfirm} busy={busy} error={equipmentEditError} onSave={saveGear} onCancel={()=>{setEquipmentEdit(null);setEquipmentEditError('');}}/></EquipmentEditorDialog>}
   {draft&&<div className="pact-system-workspace">
    <div className="pact-system-workspace-heading"><div><h3>{draft.id?draft.name||'Edit system':'New communications system'}</h3><small>{draft.id?'Editing system':'Build a communications system'}</small></div><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>{setDraft(null);setNewGear(null);setStaged({});setError('');}}>Cancel</button></div>
    <form onSubmit={save} noValidate>
     <SystemDiagramDesigner key={(draft.id||'new')+':'+designerRevision} initialConnection={initialConnection} components={componentPreview.components} remoteHeads={componentPreview.remoteHeads} rows={editingRows} connections={componentPreview.connections} positions={componentPreview.diagramPositions} onConnectionsChange={v=>change('connections',v)} onPositionsChange={v=>change('diagramPositions',v)} disabled={busy||!!newGear||!!componentId} onAddEquipment={openEquipmentPicker} onEditEquipment={openComponent}/>
     <details className="pact-system-editor-details" open={detailsOpen} onToggle={e=>setDetailsOpen(e.currentTarget.open)}>
      <summary>System Details</summary>
      <div className="pact-system-editor-panel">
      <fieldset className="pact-equipment-fields" disabled={busy||!!newGear}>
       <label>System name<input required maxLength={120} placeholder="e.g., Portable Winlink Station" value={draft.name} onChange={e=>change('name',e.target.value)}/></label>
       <label>System type<select value={draft.type} onChange={e=>change('type',e.target.value)}>{systemTypes.map(t=><option key={t}>{t}</option>)}</select></label>
      </fieldset>

      <fieldset className="pact-equipment-fields" disabled={busy||!!newGear}>
       <label>Portability<select value={draft.portability} onChange={e=>change('portability',e.target.value)}>{portabilityOptions.map(t=><option key={t}>{t}</option>)}</select></label>
       <label>Setup time (minutes)<input type="number" min="0" max="1440" value={draft.setupMinutes} onChange={e=>change('setupMinutes',e.target.value)}/></label>
       <label className="pact-equipment-wide">Power requirements<input maxLength={300} value={draft.powerRequirements} onChange={e=>change('powerRequirements',e.target.value)}/></label>
       <label className="pact-equipment-wide">Notes (optional)<textarea maxLength={300} rows={2} value={draft.notes} onChange={e=>change('notes',e.target.value)}/></label>
      </fieldset>
     <label className="pact-equipment-check pact-system-availability-check"><input type="checkbox" disabled={busy||!!newGear} checked={draft.available} onChange={e=>change('available',e.target.checked)}/>Available for deployment as a system</label>
      </div>
     </details>
     {error&&<p role="alert" className="pact-system-save-error">{error}</p>}
     <div className="pact-system-editor-footer"><small>Changes are saved together.</small><button type="submit" className="button button--primary" disabled={busy||!!newGear}>{busy?'Saving…':'Save System'}</button></div>
    </form>
    {pickerOpen&&<SystemEquipmentDialog title="Add Equipment" onClose={closeEquipmentWindow}>
     {newGear?<EquipmentForm draft={newGear} setDraft={setNewGear} groups={groups} selected={selected} canConfirm={canConfirm} busy={busy} error={gearError} onSave={stage} onCancel={()=>{setNewGear(null);setGearError('');}} saveLabel="Add Component"/>:<>
      <div className="pact-system-picker-toolbar"><label>Find equipment<input type="search" value={pick} placeholder="Search your equipment…" onChange={e=>setPick(e.target.value)}/></label><button type="button" className="button button--secondary button--sm" disabled={busy||graphCount(draft)>=MAX_COMPONENTS} onClick={()=>{setNewGear(blankEquipment());setGearError('');}}>+ New Equipment</button></div>
      <div className="pact-kit-picker-list">{equipment.rows.filter(r=>!Object.hasOwn(draft.components,r.id)&&[equipmentName(r),r.type,r.category].join(' ').toLowerCase().includes(pick.trim().toLowerCase())).map(r=><div className="pact-system-component" key={r.id}><div><strong>{equipmentName(r)}</strong><small>{r.type} · Qty {r.quantity}{r.available?'':' · Not available'}</small></div><button type="button" className="button button--secondary button--sm" disabled={busy||graphCount(draft)>=MAX_COMPONENTS} onClick={()=>add(r.id,r)}>Add</button></div>)}
      {!equipment.rows.some(r=>!Object.hasOwn(draft.components,r.id)&&[equipmentName(r),r.type,r.category].join(' ').toLowerCase().includes(pick.trim().toLowerCase()))&&<p>No matching unlinked equipment. Add new equipment if needed.</p>}</div>
      {gearError&&<small role="alert">{gearError}</small>}
      {Object.keys(staged).length>0&&<small>New equipment is added to your inventory when the system is saved.</small>}
      <div className="pact-system-modal-footer"><small>{graphCount(draft)} / {MAX_COMPONENTS} diagram components</small><button type="button" className="button button--primary button--sm" onClick={closeEquipmentWindow}>Done</button></div>
     </>}
    </SystemEquipmentDialog>}
    {componentId&&<SystemEquipmentDialog title="Edit Component" onClose={closeEquipmentWindow}>
     <div className="pact-system-component-editor"><strong>{componentRow?equipmentName(componentRow):'Missing or removed equipment'}</strong><small>{componentRow?.type||'Remove or replace this component'}{componentRow?' · '+componentRow.quantity+' owned':''}</small>
      <label>Quantity in this system<input type="number" min="1" max={Math.min(componentRow?.quantity||99,99)} step="1" value={componentQty} disabled={busy} onChange={e=>{setComponentQty(e.target.value);setComponentError('');}}/></label>
      {(canUseRemoteHead(componentRow)||hadHead)&&<label className="pact-equipment-check"><input type="checkbox" checked={remoteHeadChecked} disabled={busy} onChange={e=>{setRemoteHeadChecked(e.target.checked);setComponentError('');}}/>Use remote control head</label>}
      {(canUseSpeakerMic(componentRow)||hadMic)&&<label className="pact-equipment-check"><input type="checkbox" checked={speakerMicChecked} disabled={busy} onChange={e=>{setSpeakerMicChecked(e.target.checked);setComponentError('');}}/>Use speaker / microphone</label>}
      {remoteHeadChecked&&speakerMicChecked&&<label>Microphone connection<select value={micTarget} disabled={busy} onChange={e=>{setMicTarget(e.target.value);setMicTargetEdited(true);setComponentError('');}}><option value="head">Remote control head</option><option value="body">Radio body</option></select></label>}
      {remoteHeadChecked&&speakerMicChecked&&micTargetEdited&&hadMic&&<small>Changing the connection moves the audio link. Connector details must be set again for the new link.</small>}
      {canUseSpeakerMic(componentRow)&&(remoteHeadChecked!==(componentRow.hasRemoteHead===true&&canUseRemoteHead(componentRow))||speakerMicChecked!==(componentRow.hasSpeakerMic===true)||(remoteHeadChecked&&speakerMicChecked&&micTarget!==speakerMicTarget(componentRow)))&&<button type="button" disabled={busy} className="button button--secondary button--sm" onClick={()=>{setRemoteHeadChecked(componentRow.hasRemoteHead===true&&canUseRemoteHead(componentRow));setSpeakerMicChecked(componentRow.hasSpeakerMic===true);setMicTarget(speakerMicTarget(componentRow));setMicTargetEdited(true);setComponentError('');}}>Use equipment settings</button>}
      {(remoteHeadChecked||speakerMicChecked)&&Number(componentQty)!==1&&<small role="alert">Radio accessories require a quantity of one radio.</small>}
      {previewIssue&&Number(componentQty)===1&&<small role="alert">{previewIssue}</small>}
      {hadMic&&!speakerMicChecked&&<small role="status">Selecting Done removes the speaker microphone and its connections.</small>}
      {hadHead&&!remoteHeadChecked&&<small role="status">Selecting Done removes the head and its accessory connections. Other equipment stays in the system.</small>}
      {componentError&&<small role="alert">{componentError}</small>}
     </div>
     {confirmUnlink?<div className="pact-system-unlink-confirm"><p>{hadHead||hadMic?'Unlink this radio, its diagram-only accessories, and their connections from the system?':'Unlink this component and its connections from the system?'} Your existing inventory will not be deleted.</p><div className="pact-equipment-actions"><button type="button" className="button button--danger button--sm" disabled={busy} onClick={removeSelectedComponent}>Unlink Component</button><button type="button" className="button button--secondary button--sm" onClick={()=>setConfirmUnlink(false)}>Cancel</button></div></div>:
      <div className="pact-system-modal-footer"><button type="button" className="button button--danger button--outline button--sm" disabled={busy} onClick={()=>setConfirmUnlink(true)}>{hadHead||hadMic?'Unlink Radio':'Unlink'}</button><button type="button" className="button button--primary button--sm" disabled={busy||!Number.isInteger(Number(componentQty))||Number(componentQty)<1||Number(componentQty)>Math.min(componentRow?.quantity||99,99)||(remoteHeadChecked||speakerMicChecked)&&Number(componentQty)!==1} onClick={applyComponentQuantity}>Done</button></div>}
    </SystemEquipmentDialog>}

   </div>}
   {!results.length&&!draft&&<p>No communications systems reported.</p>}
   {!draft&&results.map(s=><article key={s.id} className="pact-equipment-row pact-system-compact-card">
    <div className="pact-system-card-header">
    <button type="button" className="pact-system-card-toggle" aria-expanded={!collapsed[s.id]||deleting?.id===s.id} onClick={()=>setCollapsed(old=>({...old,[s.id]:!old[s.id]}))}>
     <span className="pact-system-card-name"><strong>{s.name}</strong><small>{s.type}{s.portability==='Other / not specified'?'':' · '+s.portability} · {s.componentsResolved.length} {s.componentsResolved.length===1?'component':'components'}</small></span><Status s={s} presentation={presentations.get(s.id)}/><span className={'pact-member-chevron'+(!collapsed[s.id]?' pact-member-chevron-open':'')} aria-hidden="true"/>
    </button>
    {systemHeaderCapabilities(s.capabilities).length>0&&<div className="pact-system-header-capabilities" aria-label="Associated capabilities"><CapabilityTags ids={systemHeaderCapabilities(s.capabilities)} options={options} selected={selected}/></div>}
    </div>
    {(!collapsed[s.id]||deleting?.id===s.id)&&<div className="pact-system-card-body">
    <MemberSystemComponents system={s} presentation={presentations.get(s.id)} mode={systemView} options={options} selected={selected} busy={busy||!!draft||!!deleting||!!equipmentEdit} onGearEdit={editGear} onGearAvailability={toggleGear} onConnectionEdit={start} feedback={equipmentFeedback} renderFooter={diagramControls=><SystemDetails diagramControls={diagramControls} system={s} presentation={presentations.get(s.id)} mode={systemView} busy={busy||!!draft||!!deleting} onAvailability={toggleAvailability} actions={<div className="pact-system-card-actions">
     {deleting?.id===s.id?<><span>Remove system? Equipment will be kept.</span><button type="button" className="button button--danger button--sm" disabled={busy} onClick={()=>remove(deleting)}>Remove</button><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button></>:<>
      <button className="button button--secondary button--sm" type="button" disabled={busy||!!draft||!!deleting} onClick={()=>start(s)}>Edit</button>
      <details className="pact-system-more"><summary aria-label="More actions" title="More actions">⋯</summary><div><button type="button" className="button button--secondary button--sm" disabled={busy||!!draft||!!deleting} onClick={()=>{setDeleting(s);setError('');}}>Remove system</button></div></details>
     </>}
    </div>}/>}/>
   </div>}
   </article>)}
   {!draft&&error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </>}
 </section>;
}

export function TeamSystems({members,options,capabilityState,embedded=false}){
 const state=useSystems(null,true),equipment=useEquipment(null,true);
 const [search,setSearch]=useState(''),[type,setType]=useState('all'),[district,setDistrict]=useState('all'),[cap,setCap]=useState('all'),[availability,setAvailability]=useState('all');
 const rows=useMemo(()=>{
  const byId=new Map(members.map(m=>[m.id,m]));
  return evaluateSystems(state.rows.filter(s=>byId.has(s.memberId)),equipment.rows).map(s=>({...s,member:byId.get(s.memberId)}));
 },[members,state.rows,equipment.rows]);
 const visible=rows.filter(s=>{
  const d=districtName(s.member.district);
  const hay=[s.name,s.type,s.member.name,s.member.firstName,s.member.lastName,s.member.id,s.member.callSign,s.member.gmrsCallSign,...s.componentsResolved.map(c=>c.equipment?equipmentName(c.equipment):'')].join(' ').toLowerCase();
  return hay.includes(search.trim().toLowerCase())&&(type==='all'||type===s.type)&&(district==='all'||(district==='unassigned'?!DISTRICT_NAMES.includes(d):district===d))&&(cap==='all'||s.capabilities.includes(cap))&&(availability==='all'||availability==='available'&&s.individuallyAvailable||availability==='conflict'&&s.conflicts.length>0||availability==='unavailable'&&!s.individuallyAvailable);
 });
 return <section className={embedded?"pact-team-inventory-content":"pact-equipment-panel"} aria-label="Team communications systems">{!embedded&&<h2>Team Communications Systems</h2>}
 {state.error||equipment.error?<p role="alert">Unable to load systems or equipment: {state.error||equipment.error}</p>:!state.ready||!equipment.ready?<p>Loading systems…</p>:<>
  <div className="pact-equipment-totals"><div><strong>{rows.length}</strong><small>Reported systems</small></div><div><strong>{new Set(rows.map(s=>s.memberId)).size}</strong><small>Members reporting systems</small></div><div><strong>{rows.filter(s=>s.individuallyAvailable).length}</strong><small>Individually available</small></div><div><strong>{rows.filter(s=>s.conflicts.length).length}</strong><small>Shared equipment conflicts</small></div></div>
  <div className="pact-equipment-fields pact-equipment-filters"><label className="pact-equipment-wide">Search systems<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Member, call sign, system, component…"/></label>
   <label>System type<select value={type} onChange={e=>setType(e.target.value)}><option value="all">All types</option>{systemTypes.map(t=><option key={t}>{t}</option>)}</select></label>
   <label>District<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="all">All districts</option>{DISTRICT_NAMES.map(d=><option key={d}>{d}</option>)}<option value="unassigned">Unassigned</option></select></label>
   <label>Linked capability<select value={cap} onChange={e=>setCap(e.target.value)}><option value="all">All capabilities</option>{options.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
   <label>Availability<select value={availability} onChange={e=>setAvailability(e.target.value)}><option value="all">All systems</option><option value="available">Individually available</option><option value="conflict">Shared equipment conflicts</option><option value="unavailable">Unavailable / incomplete</option></select></label>
  </div>
  <p><small>{visible.length} matching systems</small></p>
  {!visible.length?<p>No matching communications systems.</p>:visible.map(s=><details className="pact-equipment-row pact-system-team-row" key={s.id}><summary><div><strong>{s.name}</strong><small>{s.member.name||[s.member.firstName,s.member.lastName].filter(Boolean).join(' ')||s.memberId} · {s.member.callSign||s.memberId} · {districtName(s.member.district)||'Unassigned'}</small><small>{s.type} · {s.componentsResolved.length} component records</small></div><Status s={s}/></summary>
    <p><small>{s.portability}{s.setupMinutes!=null?' · '+s.setupMinutes+' min setup':''}{s.powerRequirements?' · Power: '+s.powerRequirements:''}</small></p><ComponentList s={s}/><small>Associated capabilities</small><CapabilityTags ids={s.capabilities} options={options} selected={capabilityState.ready?(capabilityState.byId[s.memberId]?.capabilities||[]):undefined}/>{s.notes&&<p><small>{s.notes}</small></p>}
  </details>)}
 </>}
 <p className="pact-equipment-note"><small><em>Current members only. Individually available systems are not necessarily simultaneously deployable. Confirm capability, readiness and availability with each member.</em></small></p>
 </section>;
}
