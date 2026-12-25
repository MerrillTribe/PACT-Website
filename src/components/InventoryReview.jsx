import React,{useEffect,useRef,useState} from 'react';
import {collection,doc,setDoc,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {ReviewStatus,reviewDate,formatReviewDate} from './ReadinessDisplay';

export const reviewLabel=t=>formatReviewDate(reviewDate(t));
export function useInventoryReviews(){
 const [state,setState]=useState({ready:false,error:'',byId:{}});
 useEffect(()=>{
  if(!db)return;
  return sharedSnapshot(collection(db,'memberEquipmentReviews'),s=>{
   if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
   setState({ready:true,error:'',byId:Object.fromEntries(s.docs.map(d=>[d.id,d.data()]))});
  },e=>setState({ready:false,error:e.message,byId:{}}));
 },[]);
 return state;
}
export default function InventoryReview({memberId,equipment,systems,compact=false,renderContent}){
 const [state,setState]=useState({ready:false,error:'',data:null}),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[failed,setFailed]=useState(false);
 const lock=useRef(false);
 useEffect(()=>{
  setState({ready:false,error:'',data:null});
  if(!db||!memberId)return;
  return sharedSnapshot(doc(db,'memberEquipmentReviews',memberId),s=>{
   if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
   setState({ready:true,error:'',data:s.exists()?s.data():null});
  },e=>setState({ready:false,error:e.message,data:null}));
 },[memberId]);
 const t=state.data?.reviewedAt,reviewMillis=t?.toMillis?.()||0;
 const changed=!!t&&(state.data.equipmentRecords!==equipment.rows.length||state.data.systemRecords!==systems.rows.length||[...equipment.rows,...systems.rows].some(r=>(r.updatedAt?.toMillis?.()||0)>reviewMillis));
 const ready=state.ready&&equipment.ready&&systems.ready;
 const hasRecords=equipment.rows.length+systems.rows.length>0;
 async function confirm(){
  if(lock.current||!ready||!hasRecords)return;
  lock.current=true;setBusy(true);setMessage('');setFailed(false);
  try{
   if(!auth.currentUser?.uid)throw new Error('Sign in again.');
   await setDoc(doc(db,'memberEquipmentReviews',memberId),{reviewedAt:serverTimestamp(),equipmentRecords:equipment.rows.length,systemRecords:systems.rows.length});
   setMessage('Inventory confirmation saved.');
  }catch(e){setFailed(true);setMessage(e.message||'Unable to confirm inventory.');}finally{lock.current=false;setBusy(false);}
 }
 const status=<div className={"pact-inventory-review"+(compact?" pact-inventory-review-compact":"")}>
  {state.error?<small role="alert">Inventory review unavailable: {state.error}</small>:!ready?<small>Loading inventory review…</small>:<>
   <div className="pact-inventory-review-info"><small>{compact?"Inventory confirmed":"Inventory last confirmed"}</small><strong>{reviewLabel(t)}</strong></div>
   {changed?<span className="pact-request-status pact-request-status--pending">Inventory changed</span>:<ReviewStatus date={reviewDate(t)}/>}
   {!renderContent&&<button type="button" className="button button--secondary button--sm" onClick={confirm} disabled={busy||!hasRecords}>{busy?'Confirming…':'Confirm Inventory'}</button>}
  </>}
  {!renderContent&&message&&<small role={failed?'alert':'status'} className="pact-inventory-review-message">{message}</small>}
 </div>;
 if(!renderContent)return status;
 const footer=<>
  {ready&&!state.error&&<div className="pact-capability-save">
   <small>Confirm your equipment inventory is current.</small>
   <div className="pact-member-toolbar-actions"><button type="button" className="button button--primary button--sm" onClick={confirm} disabled={busy||!hasRecords}>{busy?'Confirming…':'Confirm Inventory'}</button></div>
  </div>}
  {message&&<p role={failed?'alert':'status'}>{message}</p>}
 </>;
 return renderContent(status,footer);
}
