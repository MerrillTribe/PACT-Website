import React from 'react';
export const reviewDate = value => value?.toDate?.() || null;
export const formatReviewDate = date => date ? date.toLocaleDateString('en-US',{dateStyle:'long',timeZone:'America/Denver'}) : 'Not yet reviewed';
export function readinessReviewStatus(date, now=Date.now()) {
 const age=date && Number.isFinite(date.getTime()) ? Math.max(0,Math.floor((now-date.getTime())/86400000)) : null;
 return age===null?['unverified','Not reviewed']:age>=90?['rejected','Review overdue']:age>=60?['pending','Review due soon']:['verified','Review current'];
}
export function ReviewStatus({date}) {
 const [kind,label]=readinessReviewStatus(date);
 return <span className={'pact-request-status pact-request-status--'+kind}>{label}</span>;
}
export function ReadinessBar({label,done,total}) {
 return <div className="pact-ready-bar"><div className="pact-ready-line"><span>{label}</span><strong>{done}/{total}</strong></div><div className="pact-ready-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><div style={{width:100*done/total+'%'}}/></div></div>;
}
