// Share identical live Firestore queries only while they have subscribers.
// No persistent storage, no background listeners, and no cross-account replay.
import {onSnapshot, queryEqual} from 'firebase/firestore';
import {auth} from './pactFirebase';

const entries = new Set();
function deliver(callback, value) {
  try { callback?.(value); } catch (error) { console.error('PACT snapshot consumer:', error); }
}
function release(entry) {
  entries.delete(entry);
  entry.closed = true;
  entry.latest = undefined;
  entry.listeners.clear();
  entry.stop?.();
}

export function sharedSnapshot(queryRef, next, error) {
  const user = auth?.currentUser;
  if (!user) return onSnapshot(queryRef, next, error);
  // Never reuse an entry belonging to a previous authenticated user object.
  for (const old of [...entries]) if (old.user !== user) release(old);
  let entry = [...entries].find(item => !item.closed && item.user === user && queryEqual(item.queryRef, queryRef));
  const listener = {next, error};
  if (entry) {
    entry.listeners.add(listener);
    // Reuse a snapshot only after this active query has been confirmed by the server.
    if (entry.latest) deliver(next, entry.latest);
  } else {
    entry = {user, queryRef, listeners: new Set([listener]), latest: undefined, closed: false, stop: null};
    entries.add(entry);
    try {
      entry.stop = onSnapshot(queryRef, {includeMetadataChanges: true}, snapshot => {
        if (entry.closed) return;
        if (auth?.currentUser !== user) { release(entry); return; }
        // Do not fan out local cache from a preceding authenticated session.
        // Server-confirmed snapshots and pending local writes after confirmation
        // retain the normal live behavior for current subscribers.
        if (snapshot.metadata.fromCache && !entry.latest) return;
        entry.latest = snapshot;
        for (const consumer of [...entry.listeners]) deliver(consumer.next, snapshot);
      }, err => {
        if (entry.closed) return;
        const consumers = [...entry.listeners];
        release(entry);
        if (auth?.currentUser === user) for (const consumer of consumers) deliver(consumer.error, err);
      });
    } catch (err) {
      release(entry);
      deliver(error, err);
    }
  }
  return () => {
    if (entry.closed) return;
    entry.listeners.delete(listener);
    if (!entry.listeners.size) release(entry);
  };
}
