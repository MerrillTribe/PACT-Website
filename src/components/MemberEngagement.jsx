import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React, {useEffect, useMemo, useState} from 'react';
import {collection, doc, query, where} from 'firebase/firestore';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {attendanceRecords, usableHistory, monthlyCounts} from './participationHistory.mjs';
import {db} from '../lib/pactFirebase';

const monthLabel = key => new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(key+'-01T12:00:00Z'));
const categories = {net:'Weekly nets', event:'Events', interface:'Meetings', exercise:'Exercises'};
const colors = ['#3478b8','#248557','#c48b30','#8755a5'];
export const statuses = ['Highly Active','Active','Low Engagement','No Recorded Participation'];
const statusColors = ['#22845a','#83bd8c','#d6a142','#9ca3af'];
export function EngagementTag({status}) {
  const index=statuses.indexOf(status);
  if(index<0)return <span>—</span>;
  return <span style={{display:'inline-block',padding:'0.22rem 0.55rem',borderRadius:6,fontSize:'0.78rem',fontWeight:700,background:statusColors[index],color:index===0?'#fff':'#17212b',lineHeight:1.4}}>{status}</span>;
}
const dateKey = d => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).filter(p=>p.type!=='literal').reduce((a,p)=>({...a,[p.type]:p.value}),{});
function todayKey(){ const p=dateKey(new Date()); return `${p.year}-${p.month}-${p.day}`; }
const shift = (key,days) => {const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
export function classify(n){return statuses[n>=10?0:n>=4?1:n>0?2:3];}
export function useMemberEngagement(members, role){
  const [historical,setHistorical]=useState({loaded:false,data:null});
  const [live,setLive]=useState({key:null,net:null,group:null,errors:{}});
  const today=todayKey(), allowed=['admin','leader'].includes(role);
  const [day,setDay]=useState(today);
  useEffect(()=>{const timer=setInterval(()=>setDay(todayKey()),60000);return ()=>clearInterval(timer);},[]);
  useEffect(()=>{
    setHistorical({loaded:false,data:null});
    if(!db||!allowed)return;
    return onSnapshot(doc(db,'participationHistory','current'),s=>setHistorical({loaded:true,data:s.exists()?s.data():null}),()=>setHistorical({loaded:true,data:null}));
  },[role,allowed]);
  // A roster member not covered by the snapshot needs full-history fallback.
  const history=usableHistory(historical.data,day)&&members.every(m=>Object.prototype.hasOwnProperty.call(historical.data.byId,m.id))?historical.data:null;
  const key=historical.loaded?(history?history.cutoff:'full'):null;
  useEffect(()=>{
    if(!db||!allowed||!key)return;
    setLive({key,net:null,group:null,errors:{}});
    let active=true;
    const listen=(name,field,dateField)=>{
      const ref=collection(db,name);
      const q=key==='full'?ref:query(ref,where(dateField,'>=',key));
      return onSnapshot(q,s=>{if(active)setLive(old=>old.key===key?{...old,[field]:s.docs.map(d=>d.data()),errors:{...old.errors,[field]:null}}:old);},err=>{if(active)setLive(old=>old.key===key?{...old,[field]:null,errors:{...old.errors,[field]:err.message}}:old);});
    };
    const a=listen('netAttendance','net','date'),b=listen('participationClaims','group','eventDate');
    return ()=>{active=false;a();b();};
  },[role,allowed,key]);
  return useMemo(()=>{
    const error=Object.values(live.errors).filter(Boolean).join('; ');
    const ready=allowed&&key!==null&&live.key===key&&live.net!==null&&live.group!==null&&!error;
    const byId=Object.fromEntries(members.map(m=>[m.id,{total:0,allTime:0,net:0,event:0,interface:0,exercise:0,last:null,history:[],status:statuses[3]}]));
    const cutoff=shift(day,-89), records=ready?attendanceRecords(members,live.net,live.group,day):[];
    if(ready){
      if(history)for(const m of members){const old=history.byId[m.id];byId[m.id].allTime=old.total;byId[m.id].last=old.last;}
      for(const r of records){const x=byId[r.id];x.allTime++;if(!x.last||r.date>x.last)x.last=r.date;if(r.date>=cutoff){x[r.kind]++;x.total++;x.history.push({kind:r.kind,date:r.date,name:r.name});}}
      Object.values(byId).forEach(x=>{x.status=classify(x.total);x.history.sort((a,b)=>b.date.localeCompare(a.date));});
    }
    return {ready,error,byId,records,today:day,history};
  },[members,live,key,day,allowed,history]);
}
export function EngagementDetails({data}){
  if(!data)return null;
  return <div style={{margin:'1rem 0'}}><strong>Participation — last 90 days</strong>
    <div style={{display:'flex',flexWrap:'wrap',gap:'1rem',margin:'0.5rem 0'}}>{Object.entries(categories).map(([k,v])=><span key={k}>{v}: <strong>{data[k]}</strong></span>)}</div>
    <div>Total (last 90 days): {data.total} · {data.status}</div><div>All time participation: {data.allTime}</div><div>Last recorded participation (all time): {data.last||'None recorded'}</div>
    {!!data.history.length&&<details><summary>Recent attendance history</summary><ul>{data.history.map((r,i)=><li key={i}>{r.date} — {r.name}</li>)}</ul></details>}
  </div>;
}
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
export default function MemberEngagement({members,engagement}){
  const [historyMonths,setHistoryMonths]=useState(6);
  const {ready,error,byId,records,today,history}=engagement;
  if(!ready)return <section style={panel}><h2>Member Engagement</h2><p role={error?'alert':'status'}>{error?'Attendance data unavailable: '+error:'Loading verified attendance…'}</p></section>;
  const total=members.length, active=members.filter(m=>byId[m.id].total>0).length;
  const counts=statuses.map(s=>members.filter(m=>byId[m.id].status===s).length);
  const percent=(n,d)=>d?Math.round(n/d*100):0;
  let offset=0; const stops=counts.map((n,i)=>{const start=offset;offset+=total?n/total*100:0;return `${statusColors[i]} ${start}% ${offset}%`;});
  const months=Array.from({length:historyMonths},(_,i)=>{const d=new Date(today.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+i-historyMonths+1);return d.toISOString().slice(0,7);});
  const series=months.map(month=>({month,counts:monthlyCounts(records,history,members,month)}));
  const max=Math.max(1,...series.flatMap(s=>s.counts));
  const districts=[1,2,3,4,5,'Unassigned'].map(d=>{const rows=members.filter(m=>{const v=districtNumber(m.district);return d==='Unassigned'?!v:v===d;});return {d,n:rows.length,a:rows.filter(m=>byId[m.id].total>0).length};});
  return <section style={panel} aria-label="Member engagement">
    <h2>Member Engagement</h2><p>Last 90 days · Verified attendance only</p><p><small>{history?`Recent attendance is live. Attendance before ${history.cutoff} uses historical statistics refreshed ${history.today}. Refresh all statistics after backdated changes or guest transfers.`:"Full live attendance history (no applicable published historical summary)."}</small></p>
    <div style={{display:'flex',flexWrap:'wrap',gap:'2rem',marginBottom:'1rem'}}>{[['Total members',total],['Participating members',active],['Participation rate',total?`${percent(active,total)}%`:'—']].map(([label,n])=><div key={label}><strong style={{fontSize:'1.5rem'}}>{n}</strong><div>{label}</div></div>)}</div>
    <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'1.5rem'}}>
      <div aria-hidden="true" style={{width:155,height:155,borderRadius:'50%',background:total?`conic-gradient(${stops.join(',')})`:'#9ca3af',display:'grid',placeItems:'center'}}><div style={{width:110,height:110,borderRadius:'50%',background:'var(--ifm-background-color)',display:'grid',placeItems:'center',fontSize:'1.5rem',fontWeight:700}}>{total?`${percent(active,total)}%`:'—'}</div></div>
      <div style={{flex:'1 1 240px'}}>{statuses.map((s,i)=><div key={s} style={{display:'flex',alignItems:'center',gap:10,margin:'0.5rem 0'}}><span style={{background:statusColors[i],width:12,height:12,borderRadius:3}}/><span style={{flex:1}}>{s} <small>({['10+','4–9','1–3','0'][i]} activities)</small></span><strong>{counts[i]}</strong></div>)}</div>
    </div>
    <hr/><h3>Monthly Participation</h3><label style={{display:"block",marginBottom:12}}>Historical period <select value={historyMonths} onChange={e=>setHistoryMonths(Number(e.target.value))}>{[6,12,24].map(n=><option key={n} value={n}>Last {n} months</option>)}</select></label><p><small>Unique members per activity category; current month is partial.</small></p>
    <div style={{display:'flex',flexWrap:'wrap',gap:'1rem'}}>{Object.values(categories).map((v,i)=><span key={v}><span style={{display:'inline-block',background:colors[i],width:10,height:10,marginRight:5}}/>{v}</span>)}</div>
    <div style={{overflowX:'auto'}}><div style={{display:'flex',gap:8,minWidth:Math.max(560,historyMonths*128),height:190,marginTop:12}}>{series.map(s=><div key={s.month} style={{flex:1,display:'flex',flexDirection:'column',minWidth:0}}><div style={{flex:1,display:'flex',alignItems:'end',justifyContent:'center',gap:3,paddingTop:22}}>{s.counts.map((n,i)=><div key={i} title={`${monthLabel(s.month)}: ${Object.values(categories)[i]} — ${n}`} style={{position:'relative',width:'22%',height:'100%',minWidth:20}}><div style={{position:'absolute',bottom:0,left:2,right:2,background:colors[i],height:`${n/max*100}%`,minHeight:n?3:0}}/><span data-monthly-value style={{position:'absolute',bottom:`calc(${n/max*100}% + 3px)`,left:0,right:0,textAlign:'center',fontSize:'0.72rem',fontWeight:600,lineHeight:'16px',fontVariantNumeric:'tabular-nums'}}>{n}</span></div>)}</div><small style={{textAlign:'center',whiteSpace:'nowrap',fontSize:'0.78rem'}}>{monthLabel(s.month)}</small></div>)}</div></div>
    <details><summary>Monthly participation values</summary><div style={{overflowX:'auto'}}><table><thead><tr><th>Month</th>{Object.values(categories).map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{series.map(s=><tr key={s.month}><td>{monthLabel(s.month)}</td>{s.counts.map((n,i)=><td key={i}>{n}</td>)}</tr>)}</tbody></table></div></details>
    <hr/><h3>Participation by District</h3><p><small>Members with at least one verified activity in the last 90 days.</small></p>
    {districts.filter(x=>x.d!=='Unassigned'||x.n).map(x=><div key={x.d} style={{marginBottom:10}}><div style={{display:'flex',justifyContent:'space-between'}}><span>{x.d==='Unassigned'?x.d:districtName(x.d)}</span><strong>{x.a}/{x.n} · {x.n?`${percent(x.a,x.n)}%`:'—'}</strong></div><div style={{height:9,background:'var(--ifm-color-emphasis-200)',borderRadius:6}}><div style={{height:9,width:`${percent(x.a,x.n)}%`,background:'#3478b8',borderRadius:6}}/></div></div>)}
    <small>Only attendance recorded in the portal is reflected. Zero records do not establish inactivity; historical records may be incomplete.</small>
  </section>;
}
