import {useEffect, useState} from 'react';
import {collection, query, where} from 'firebase/firestore';
import {db} from './pactFirebase';
import {sharedSnapshot} from './pactSharedSnapshot';

// Use Provo's calendar regardless of the operator's device timezone.
export function netCalendar(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const part = type => parts.find(p=>p.type===type).value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  const base = new Date(today+'T12:00:00Z');
  const dates = [];
  for (let i=0;i<90;i++) {
    const d = new Date(base); d.setUTCDate(d.getUTCDate()-i);
    if (d.getUTCDay()===3) dates.push(d.toISOString().slice(0,10));
  }
  return {today, dates};
}
export function netRows(dates, history, statuses) {
  return dates.map(date=>{
    const records=history.filter(r=>r.date===date && r.verified===true);
    const guests=records.filter(r=>r.attendeeType==='guest').length;
    return {date,guests,members:records.length-guests,total:records.length,cancellation:statuses.find(r=>r.date===date && r.cancelled===true)};
  });
}
export function missingNets(rows,today) {
  return rows.filter(r=>r.date<today && !r.total && !r.cancellation);
}
export function useNetHistory(active=true) {
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    if (!active) return;
    setNow(new Date());
    const timer=setInterval(()=>setNow(new Date()),60000);
    return ()=>clearInterval(timer);
  },[active]);
  const {today,dates}=netCalendar(now);
  const first=dates[dates.length-1],last=dates[0],key=`${first}:${last}`;
  const [history,setHistory]=useState(null),[statuses,setStatuses]=useState(null);
  const [historyError,setHistoryError]=useState(''),[statusError,setStatusError]=useState('');
  useEffect(()=>{
    setHistory(null);setStatuses(null);setHistoryError('');setStatusError('');
    if (!active) return;
    if (!db) {setHistoryError('Firebase unavailable.');return;}
    const subscribe=(name,setData,setError)=>sharedSnapshot(query(collection(db,name),where('date','>=',first),where('date','<=',last)),snap=>{
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {setData(null);return;}
      setData({key,data:snap.docs.map(d=>d.data())});setError('');
    },e=>{setData(null);setError(e.message || 'Unable to load net records.');});
    const a=subscribe('netAttendance',setHistory,setHistoryError);
    const b=subscribe('netSessionStatus',setStatuses,setStatusError);
    return ()=>{a();b();};
  },[active,first,last,key]);
  const error=historyError || statusError;
  const ready=active && !error && history?.key===key && statuses?.key===key;
  const rows=ready ? netRows(dates,history.data,statuses.data) : [];
  return {today,dates,rows,ready,error,missing:missingNets(rows,today)};
}
