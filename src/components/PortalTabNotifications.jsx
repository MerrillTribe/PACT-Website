import React, {useEffect, useState, useRef, useMemo} from 'react';
import {collection, doc, query, where, onSnapshot} from 'firebase/firestore';
import {reviewDate, readinessReviewStatus} from './ReadinessDisplay';
import {db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {earnedAchievements} from './MyAchievements';
import {useNetHistory} from '../lib/unrecordedNets';

// Acknowledgments are local to this browser and account. No Firestore writes.
// Initialize silently from the first server-confirmed snapshot, not old history.
function useUnreadItems(key, items, active) {
  const memory = useRef(null);
  const [unread, setUnread] = useState([]);
  useEffect(() => {
    if (items === null) {setUnread([]); return;}
    let seen = memory.current;
    if (seen === null) {
      try {
        const saved = JSON.parse(window.localStorage.getItem(key) || 'null');
        if (Array.isArray(saved)) seen = new Set(saved.filter(x => typeof x === 'string'));
      } catch (_) { /* storage may be unavailable */ }
    }
    if (seen === null) seen = new Set(items);
    if (active) items.forEach(item => seen.add(item));
    memory.current = seen;
    try {window.localStorage.setItem(key, JSON.stringify([...seen]));} catch (_) {}
    setUnread(active ? [] : items.filter(item => !seen.has(item)));
  }, [key, items, active]);
  return active ? [] : unread;
}
function useUnread(key, items, active) {
  return useUnreadItems(key, items, active).length > 0;
}

function useQueueCount(name) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    if (!db) return;
    return sharedSnapshot(query(collection(db, name), where('status', '==', 'pending')),
      snap => {if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) setCount(snap.size);},
      () => setCount('error'));
  }, [name]);
  return count;
}
export function LeadershipTabBadge() {
  const account = useQueueCount('accountClaims');
  const training = useQueueCount('trainingClaims');
  const attendance = useQueueCount('participationClaims');
  const profile = useQueueCount('profileUpdateRequests');
  const counts = [account, training, attendance, profile];
  const total = counts.reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0);
  const complete = counts.every(value => typeof value === 'number');
  if (!total && !counts.includes('error')) return null;
  return <span className="pact-tab-pending" aria-label={total ? `${total}${complete ? '' : ' or more'} pending requests` : 'Pending request count unavailable'} title={complete ? `${total} pending requests` : 'Some request counts are unavailable'}>{total ? `${total}${complete ? '' : '+'}` : '!'}</span>;
}
function useReviewItems(name, memberId) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    if (!db || !memberId) return;
    return sharedSnapshot(query(collection(db, name), where('memberId', '==', memberId)), snap => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      setItems(snap.docs.flatMap(record => {
        const data = record.data();
        if (!['verified', 'rejected'].includes(data.status)) return [];
        return [`${record.id}:${data.status}:${data.reviewedAt?.toMillis?.() || 0}`];
      }));
    }, () => setItems(null));
  }, [name, memberId]);
  return items;
}
function UpdateDot({label, severity='info'}) {
  return <span className={`pact-tab-update pact-tab-update--${severity}`} role="img" aria-label={label} title={label}>!</span>;
}
export function TrainingTabBadge({uid, memberId, active}) {
  const training = useReviewItems('trainingClaims', memberId);
  const attendance = useReviewItems('participationClaims', memberId);
  const prefix = `pact-notifications-v1:${uid}:${memberId}:`;
  const a = useUnreadItems(prefix + 'training', training, active);
  const b = useUnreadItems(prefix + 'attendance', attendance, active);
  const unread = [...a, ...b];
  if (unread.some(item => item.split(':').at(-2) === 'rejected')) {
    return <UpdateDot severity="warning" label="New rejected training or attendance request; review feedback"/>;
  }
  return unread.length ? <UpdateDot label="New approved training or attendance request"/> : null;
}
export function AchievementsTabBadge({uid, memberId, level, active}) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    if (!db || !memberId) return;
    return sharedSnapshot(doc(db, 'leaderboardPersonal', memberId), snap => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const data = snap.exists() ? snap.data() : null;
      setItems(data ? earnedAchievements(data.lifetime, data.earnedAchievements) : []);
    }, () => setItems(null));
  }, [memberId]);
  const prefix = `pact-notifications-v1:${uid}:${memberId}:`;
  const a = useUnread(prefix + 'achievements', items, active);
  // Treat lower levels as already seen when a member first reaches a higher level.
  const numeric = Number(level || 0);
  const levels = useMemo(() => Number.isInteger(numeric) && numeric >= 0 && numeric <= 4
    ? Array.from({length:numeric}, (_, i) => `level-${i+1}`) : null, [numeric]);
  const b = useUnread(prefix + 'certifications', levels, active);
  return a || b ? <UpdateDot label="New achievement or certification"/> : null;
}

export function AttendanceTabBadge() {
  const {ready, error, missing} = useNetHistory(true);
  if (error) return <span className="pact-tab-pending" title="Net attendance count unavailable" aria-label="Net attendance count unavailable">!</span>;
  if (!ready || !missing.length) return null;
  const label = `${missing.length} unrecorded training net${missing.length === 1 ? '' : 's'}`;
  return <span className="pact-tab-pending" title={label} aria-label={label}>{missing.length}</span>;
}

// Readiness is a persistent reminder, not a read acknowledgment.
// Use the same personal document and review thresholds as the checklist.
export function ReadinessTabBadge({memberId}) {
  const [review, setReview] = useState({loaded:false, date:null});
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!db || !memberId) return;
    setReview({loaded:false, date:null});
    return onSnapshot(doc(db, 'personalReadiness', memberId), {includeMetadataChanges:true}, snap => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      setReview({loaded:true, date:reviewDate(snap.data()?.reviewedAt)});
      setNow(Date.now());
    }, () => setReview({loaded:false, date:null}));
  }, [memberId]);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 60000);
    window.addEventListener('focus', tick);
    return () => {window.clearInterval(timer); window.removeEventListener('focus', tick);};
  }, []);
  if (!review.loaded) return null;
  const [kind] = readinessReviewStatus(review.date, now);
  if (kind === 'rejected') return <UpdateDot severity="critical" label="Deployment readiness review overdue"/>;
  if (kind === 'pending') return <UpdateDot severity="warning" label="Deployment readiness review due within 30 days"/>;
  if (kind === 'unverified') return <UpdateDot severity="warning" label="Complete your first deployment readiness review"/>;
  return null;
}
