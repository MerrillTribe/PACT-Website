import React, {useEffect, useRef, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp} from 'firebase/firestore';
import {db} from '../lib/pactFirebase';
import './ResourcesDashboard.css';

const COLS = 'ABCDEFGHIJ'.split('');
const ROWS = Array.from({length: 10}, (_, index) => index + 1);
const cardRef = () => doc(db, 'memberResources', 'authenticationCard');
const versionLabel = version => 'Version ' + String(version).padStart(2, '0');

function validCard(data) {
  if (!data || !Number.isSafeInteger(data.version) || data.version < 1 ||
      typeof data.active !== 'boolean' || typeof data.grid !== 'string') return false;
  if (!data.active) return data.grid === '';
  return /^([1-9][0-9]{3}){100}$/.test(data.grid) &&
    new Set(data.grid.match(/.{4}/g)).size === 100;
}

// Generated only at issuance; no operational values are shipped in the site.
function generateGrid() {
  const values = new Set();
  const buffer = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / 9000) * 9000;
  while (values.size < 100) {
    window.crypto.getRandomValues(buffer);
    if (buffer[0] < limit) values.add(String(1000 + buffer[0] % 9000));
  }
  return [...values].join('');
}

function cardDate(card) {
  return card.updatedAt?.toDate?.().toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  }) || 'Date unavailable';
}

function AuthenticationCard({card, logoUrl}) {
  const values = card.grid.match(/.{4}/g);
  return <div className="pact-auth-card-scroll">
    <div className="pact-auth-card">
      <header className="pact-auth-card-head">
        <img className="pact-auth-card-logo" src={logoUrl} alt="PACT logo" />
        <div className="pact-auth-card-title">
          <small>PROVO AUXILIARY COMMUNICATIONS TEAM</small>
          <strong>Authentication Card</strong>
          <span>{versionLabel(card.version)} · Issued {cardDate(card)}</span>
        </div>
      </header>
      <div className="pact-auth-classification">RESTRICTED — DO NOT DISTRIBUTE</div>
      <table aria-label="Authentication matrix">
        <thead><tr><th aria-label="Row"></th>{COLS.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead>
        <tbody>{ROWS.map((r, i) => <tr key={r}><th scope="row">{r}</th>{COLS.map((c, j) =>
          <td key={c}>{values[i * 10 + j]}</td>)}</tr>)}</tbody>
      </table>
      <footer>Report lost or compromised cards to PACT Leadership.</footer>
    </div>
  </div>;
}

// A separate print window prevents accidentally printing the rest of the portal.
// The latest authorized server read is required just before populating this window.
function populatePrintWindow(win, card, logoUrl) {
  const values = card.grid.match(/.{4}/g);
  const date = cardDate(card);
  const safe = s => String(s).replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const table = '<thead><tr><th></th>' + COLS.map(c => '<th scope="col">' + c + '</th>').join('') +
    '</tr></thead><tbody>' + ROWS.map((r,i) => '<tr><th scope="row">' + r + '</th>' +
    COLS.map((c,j) => '<td>' + values[i*10+j] + '</td>').join('') + '</tr>').join('') + '</tbody>';
  win.document.open();
  win.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>PACT Authentication Card</title>
<style>
*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:16px;color:#172b43;background:white}
.toolbar{margin-bottom:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:14px}
button{padding:8px 16px;cursor:pointer}.card{width:5in;height:3in;border:1px solid #172b43;padding:.12in;overflow:hidden;break-inside:avoid}
header{display:grid;grid-template-columns:.43in minmax(0,1fr) .43in;align-items:center;gap:.05in;text-align:center;border-bottom:1px solid #172b43;padding-bottom:.03in}header img{width:.43in;height:.43in;object-fit:contain;background:#172b43;border-radius:3px;padding:2px;print-color-adjust:exact;-webkit-print-color-adjust:exact}header small{display:block;font-size:7pt;letter-spacing:.03em}
header strong{display:block;font-size:13pt;line-height:1.12;margin:2px 0}header span{font-size:8pt}
.restricted{font-size:8pt;font-weight:bold;text-align:center;border-bottom:1px solid #172b43;color:#9b2028;padding:3px 0}
table{border-collapse:collapse;width:100%;table-layout:fixed;margin-top:3px;font-variant-numeric:tabular-nums;font-size:9pt}
th,td{border:1px solid #a4acb4;text-align:center;padding:1px 0;height:.161in;line-height:1.05}th{font-weight:bold;background:#e5ebf0}
th:first-child{width:.28in}footer{font-size:7pt;margin-top:4px;text-align:center}
@page{margin:.35in} @media print{body{margin:0}.toolbar{display:none}.card{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body><div class="toolbar"><button id="print" type="button" disabled>Print card</button><button id="close" type="button">Close</button><span id="print-status">Loading PACT logo…</span></div>
<div class="card"><header><img id="pact-print-logo" src="${safe(logoUrl)}" alt="PACT logo"><div><small>PROVO AUXILIARY COMMUNICATIONS TEAM</small><strong>Authentication Card</strong><span>${safe(versionLabel(card.version))} · Issued ${safe(date)}</span></div></header>
<div class="restricted">RESTRICTED — DO NOT DISTRIBUTE</div><table aria-label="Authentication matrix">${table}</table><footer>Report lost or compromised cards to PACT Leadership.</footer></div></body></html>`);
  win.document.close();
  const printButton = win.document.getElementById('print');
  const printLogo = win.document.getElementById('pact-print-logo');
  const printStatus = win.document.getElementById('print-status');
  function logoReady() {
    if (printLogo.naturalWidth > 0) {
      printButton.disabled = false;
      printStatus.textContent = 'Print at 100% / actual size; disable browser headers and footers. Cut along the card border.';
    } else {
      printLogo.style.visibility = 'hidden';
      printButton.disabled = false;
      printStatus.textContent = 'PACT logo could not load. Close and retry to include the logo, or print without it.';
    }
  }
  printLogo.addEventListener('load', logoReady, {once:true});
  printLogo.addEventListener('error', logoReady, {once:true});
  if (printLogo.complete) logoReady();
  printButton.addEventListener('click', () => win.print());
  win.document.getElementById('close').addEventListener('click', () => win.close());
  win.focus();
}

// The confirmation is per member profile and issued card version, not per device.
const printReceiptRef = memberId => doc(db, 'authenticationCardPrintReceipts', memberId);

export function useResourcePrintConfirmation(uid, memberId, enabled) {
  const scope = enabled && uid && memberId ? uid + ':' + memberId : null;
  const [cardState, setCardState] = useState({scope:null, status:'loading', version:0});
  const [receiptState, setReceiptState] = useState({scope:null, status:'loading', version:0, printed:false});
  const [saveState, setSaveState] = useState({scope:null, busy:false, error:''});
  const savingRef = useRef(null);

  useEffect(() => {
    setCardState({scope, status:'loading', version:0});
    setReceiptState({scope, status:'loading', version:0, printed:false});
    setSaveState({scope, busy:false, error:''});
    if (!scope || !db) return;
    let subscribed = true;
    const stopCard = onSnapshot(cardRef(), {includeMetadataChanges:true}, snapshot => {
      if (!subscribed) return;
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setCardState({scope, status:'checking', version:0});
        return;
      }
      const data = snapshot.exists() ? snapshot.data() : null;
      if (data && !validCard(data)) {
        setCardState({scope, status:'error', version:0});
      } else {
        setCardState({scope, status:'ready', version:data?.active ? data.version : 0});
      }
    }, () => {
      if (subscribed) setCardState({scope, status:'error', version:0});
    });
    const stopReceipt = onSnapshot(printReceiptRef(memberId), {includeMetadataChanges:true}, snapshot => {
      if (!subscribed) return;
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setReceiptState({scope, status:'checking', version:0, printed:false});
        return;
      }
      const data = snapshot.exists() ? snapshot.data() : null;
      if (data && (!Number.isSafeInteger(data.version) || data.version < 1 || typeof data.printed !== 'boolean')) {
        setReceiptState({scope, status:'error', version:0, printed:false});
      } else {
        setReceiptState({scope, status:'ready', version:data?.version || 0, printed:data?.printed === true});
      }
    }, () => {
      if (subscribed) setReceiptState({scope, status:'error', version:0, printed:false});
    });
    return () => {subscribed = false; stopCard(); stopReceipt();};
  }, [scope, memberId]);

  const ready = Boolean(scope && cardState.scope === scope && receiptState.scope === scope &&
    cardState.status === 'ready' && receiptState.status === 'ready');
  const version = ready ? cardState.version : 0;
  const checked = version > 0 && receiptState.version === version && receiptState.printed;
  const pending = ready && version > 0 && !checked;
  const saving = saveState.scope === scope && saveState.busy;
  const unavailable = Boolean(scope && ((cardState.scope === scope && cardState.status === 'error') ||
    (receiptState.scope === scope && receiptState.status === 'error')));

  async function confirmPrinted(printed, expectedVersion) {
    if (!ready || !version || version !== expectedVersion || savingRef.current === scope) return;
    savingRef.current = scope;
    setSaveState({scope, busy:true, error:''});
    try {
      await runTransaction(db, async tx => {
        const snapshot = await tx.get(cardRef());
        const current = snapshot.exists() ? snapshot.data() : null;
        if (!validCard(current) || !current.active || current.version !== expectedVersion)
          throw new Error('Card changed');
        tx.set(printReceiptRef(memberId), {
          version:expectedVersion, printed:printed === true, updatedAt:serverTimestamp(), updatedBy:uid,
        });
      });
      setSaveState(previous => previous.scope === scope ? {scope, busy:false, error:''} : previous);
    } catch {
      setSaveState(previous => previous.scope === scope ? {scope, busy:false, error:'Unable to save your print confirmation. Check your connection and the current card version, then try again.'} : previous);
    } finally {
      if (savingRef.current === scope) savingRef.current = null;
    }
  }
  return {ready, version, checked, pending, saving, unavailable,
    error:saveState.scope === scope ? saveState.error : '', confirmPrinted};
}

// Field Manual metadata is managed by leadership in the Firebase console.
const fieldManualRef = () => doc(db, 'memberResources', 'fieldManual');
const fieldManualReceiptRef = memberId => doc(db, 'fieldManualPrintReceipts', memberId);
function validFieldManual(data) {
  return Boolean(data && typeof data.published === 'boolean' &&
    Number.isSafeInteger(data.version) && data.version >= 1 && data.version <= 2147483647 &&
    (!data.published || (typeof data.downloadUrl === 'string' &&
      (/^https:\/\/[^\s]+$/i.test(data.downloadUrl) || /^\/(?!\/)[^\s\\]+$/.test(data.downloadUrl)))));
}

export function useFieldManualPrintConfirmation(uid, memberId, enabled) {
  const scope = enabled && uid && memberId ? uid + ':' + memberId : null;
  const [manualState, setManualState] = useState({scope:null, status:'loading', version:0});
  const [receiptState, setReceiptState] = useState({scope:null, status:'loading', version:0, printed:false});
  const [saveState, setSaveState] = useState({scope:null, busy:false, error:''});
  const savingRef = useRef(null);

  useEffect(() => {
    setManualState({scope, status:'loading', version:0});
    setReceiptState({scope, status:'loading', version:0, printed:false});
    setSaveState({scope, busy:false, error:''});
    if (!scope || !db) return;
    let subscribed = true;
    const stopManual = onSnapshot(fieldManualRef(), {includeMetadataChanges:true}, snapshot => {
      if (!subscribed) return;
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setManualState({scope, status:'checking', version:0});
        return;
      }
      const data = snapshot.exists() ? snapshot.data() : null;
      if (data && !validFieldManual(data)) {
        setManualState({scope, status:'error', version:0});
      } else {
        setManualState({scope, status:'ready', version:data?.published ? data.version : 0, downloadUrl:data?.published ? data.downloadUrl : ''});
      }
    }, () => {
      if (subscribed) setManualState({scope, status:'error', version:0});
    });
    const stopReceipt = onSnapshot(fieldManualReceiptRef(memberId), {includeMetadataChanges:true}, snapshot => {
      if (!subscribed) return;
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        setReceiptState({scope, status:'checking', version:0, printed:false});
        return;
      }
      const data = snapshot.exists() ? snapshot.data() : null;
      if (data && (!Number.isSafeInteger(data.version) || data.version < 0 || typeof data.printed !== 'boolean')) {
        setReceiptState({scope, status:'error', version:0, printed:false});
      } else {
        setReceiptState({scope, status:'ready', version:data?.version || 0, printed:data?.printed === true});
      }
    }, () => {
      if (subscribed) setReceiptState({scope, status:'error', version:0, printed:false});
    });
    return () => {subscribed = false; stopManual(); stopReceipt();};
  }, [scope, memberId]);

  const ready = Boolean(scope && manualState.scope === scope && receiptState.scope === scope &&
    manualState.status === 'ready' && receiptState.status === 'ready');
  const version = ready ? manualState.version : 0;
  const checked = ready && receiptState.version === version && receiptState.printed;
  const pending = ready && version > 0 && !checked;
  const saving = saveState.scope === scope && saveState.busy;
  const unavailable = Boolean(scope && ((manualState.scope === scope && manualState.status === 'error') ||
    (receiptState.scope === scope && receiptState.status === 'error')));

  async function confirmPrinted(printed, expectedVersion) {
    if (!ready || version !== expectedVersion || savingRef.current === scope) return;
    savingRef.current = scope;
    setSaveState({scope, busy:true, error:''});
    try {
      await runTransaction(db, async tx => {
        const snapshot = await tx.get(fieldManualRef());
        const current = snapshot.exists() ? snapshot.data() : null;
        if (current && !validFieldManual(current)) throw new Error('Manual metadata invalid');
        const currentVersion = current?.published ? current.version : 0;
        if (currentVersion !== expectedVersion) throw new Error('Manual changed');
        tx.set(fieldManualReceiptRef(memberId), {
          version:expectedVersion, printed:printed === true, updatedAt:serverTimestamp(), updatedBy:uid,
        });
      });
      setSaveState(previous => previous.scope === scope ? {scope, busy:false, error:''} : previous);
    } catch {
      setSaveState(previous => previous.scope === scope ? {scope, busy:false, error:'Unable to save your print confirmation. Check your connection and the current manual edition, then try again.'} : previous);
    } finally {
      if (savingRef.current === scope) savingRef.current = null;
    }
  }
  return {ready, version, checked, pending, saving, unavailable, downloadUrl:ready ? manualState.downloadUrl || '' : '',
    error:saveState.scope === scope ? saveState.error : '', confirmPrinted};
}

export function ResourcesPrintBadge({confirmation, manualConfirmation}) {
  const count = Number(Boolean(confirmation.pending)) + Number(Boolean(manualConfirmation?.pending));
  if (!count) return null;
  const label = `${count} pending resource print confirmation${count === 1 ? '' : 's'}`;
  return <span className="pact-tab-pending pact-resource-print-badge" title={label} aria-label={label}>{count}</span>;
}

export default function ResourcesDashboard({uid, printConfirmation, manualConfirmation}) {
  const logoUrl = useBaseUrl('/img/pact_logo_transparent.png');
  const [state, setState] = useState({status:'loading', card:null});
  const [shown, setShown] = useState(false);
  const [feedback, setFeedback] = useState('');
  const printWindow = useRef(null);
  const live = useRef(false);
  const card = state.card;
  const ready = state.status === 'ready';
  const active = ready && card?.active === true;
  const version = card?.version || 0;

  useEffect(() => {
    live.current = true;
    setState({status:'loading', card:null});
    setShown(false);
    setFeedback('');
    const stop = onSnapshot(cardRef(), {includeMetadataChanges:true}, snap => {
      if (!live.current) return;
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
        setState({status:'unconfirmed', card:null});
        setShown(false);
        return;
      }
      if (!snap.exists()) {
        setState({status:'ready', card:null});
        setShown(false);
        return;
      }
      const data = snap.data();
      if (!validCard(data)) {
        setState({status:'invalid', card:null});
        setShown(false);
        return;
      }
      setState({status:'ready', card:data});
    }, () => {
      if (!live.current) return;
      setState({status:'unavailable', card:null});
      setShown(false);
    });
    return () => {
      live.current = false;
      stop();
      if (printWindow.current && !printWindow.current.closed) printWindow.current.close();
    };
  }, [uid]);

  // The preview is closed when the card changes or access can no longer be confirmed.
  useEffect(() => {
    setShown(false);
    if (printWindow.current && !printWindow.current.closed) printWindow.current.close();
    printWindow.current = null;
  }, [version, active, ready]);

  async function printCard() {
    if (!active) return;
    const win = window.open('', '_blank', 'width=850,height=650');
    if (!win) {setFeedback('Allow pop-ups to open the printable card.'); return;}
    win.opener = null;
    if (printWindow.current && !printWindow.current.closed) printWindow.current.close();
    printWindow.current = win;
    win.document.body.textContent = 'Checking the current card with Firebase…';
    setFeedback('');
    try {
      const snap = await getDocFromServer(cardRef());
      const current = snap.exists() ? snap.data() : null;
      if (!live.current || win.closed || !validCard(current) || !current.active ||
          current.version !== card.version || current.grid !== card.grid) throw new Error('Changed');
      populatePrintWindow(win, current, new URL(logoUrl, window.location.href).href);
    } catch {
      if (!win.closed) win.close();
      if (live.current) setFeedback('Unable to verify the current card. Reconnect or check the latest version before printing.');
    }
  }

  return <div className="pact-resources-list">
  <section className="pact-resources-panel">
    <div className="pact-resources-heading">
      <div><h2>Authentication Card</h2><p>Restricted to authorized PACT members.</p></div>
    </div>
    <aside className="pact-auth-info" aria-label="About authentication">
      <p>During a deployment, there may be circumstances in which Net Control needs to assess the authenticity of reports or other information received over the radio. Authentication cards provide an additional means of verifying that a reporting station is a current PACT member.</p>
      <p><strong>Authentication is not encryption.</strong> Encryption conceals the contents of a message, whereas authentication checks possession of a credential.</p>
    </aside>
    <p>Carry the current card during deployments and exercises. Net Control should track used values and never reuse a challenge.</p>
    <div className="pact-resources-status" aria-live="polite">
      {active ? <><span className="pact-resource-status-tag current">Current version</span><strong>{versionLabel(version)}</strong><span>Issued {cardDate(card)}</span></> :
        ready ? <><span className="pact-resource-status-tag">{card ? 'Revoked' : 'Not issued'}</span><span>{card ? versionLabel(version) + ' — discard printed copies.' : 'No shared card has been issued yet.'}</span></> :
        <span>{state.status === 'loading' ? 'Checking card status…' :
          state.status === 'unconfirmed' ? 'Waiting for live server confirmation. Card hidden.' :
          state.status === 'invalid' ? 'Card data is invalid. Contact PACT Leadership.' :
          'Card unavailable. Check your membership access and connection.'}</span>}
    </div>
    {active && <div className="pact-resources-actions">
      <button type="button" className="button button--primary" aria-expanded={shown} onClick={() => setShown(v => !v)}>{shown ? 'Hide Card' : 'View Card'}</button>
      <button type="button" className="button button--secondary" onClick={printCard}>Print Card</button>
    </div>}
    {shown && active && <AuthenticationCard card={card} logoUrl={logoUrl}/>}
    {active && <div className="pact-auth-print-confirmation">
      <label>
        <input type="checkbox"
          checked={printConfirmation.ready && printConfirmation.version === version && printConfirmation.checked}
          disabled={!printConfirmation.ready || printConfirmation.version !== version || printConfirmation.saving}
          onChange={event => printConfirmation.confirmPrinted(event.target.checked, version)} />
        <span>I have printed the current authentication card ({versionLabel(version)}).</span>
      </label>
      <small role="status">{printConfirmation.unavailable
        ? 'Print confirmation unavailable. Check your connection or contact PACT Leadership.'
        : printConfirmation.error || (printConfirmation.saving ? 'Saving confirmation…' :
          printConfirmation.ready && printConfirmation.version === version && printConfirmation.checked ? 'Print confirmation saved.' :
          'This confirmation resets when a replacement card is issued.')}</small>
    </div>}
    {feedback && <p className="pact-resources-note" role="status">{feedback}</p>}
  </section>
  <FieldManualResource confirmation={manualConfirmation}/>
  </div>;
}

// Administration is mounted only under the administrator-only Leadership section.
export function AuthenticationCardAdministration({uid, role}) {
  if (role !== 'admin' || !uid) return null;
  return <AuthenticationCardAdminControls key={uid} uid={uid}/>;
}

function AuthenticationCardAdminControls({uid}) {
  const [state, setState] = useState({status:'loading', card:null});
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const lock = useRef(false);
  const live = useRef(false);
  const card = state.card;
  const ready = state.status === 'ready';
  const active = ready && card?.active === true;
  const version = card?.version || 0;

  useEffect(() => {
    live.current = true;
    setState({status:'loading', card:null});
    setFeedback('');
    const stop = onSnapshot(cardRef(), {includeMetadataChanges:true}, snap => {
      if (!live.current) return;
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
        setState({status:'unconfirmed', card:null});
      } else if (!snap.exists()) {
        setState({status:'ready', card:null});
      } else if (!validCard(snap.data())) {
        setState({status:'invalid', card:null});
      } else {
        setState({status:'ready', card:snap.data()});
      }
    }, () => {
      if (live.current) setState({status:'unavailable', card:null});
    });
    return () => {live.current = false; stop();};
  }, [uid]);

  async function manage(action) {
    if (!ready || lock.current) return;
    const revoke = action === 'revoke';
    if (revoke && !active) return;
    const text = revoke
      ? 'Revoke this card for every member? Printed copies will no longer be current.'
      : active
        ? 'Issue a replacement card for every member? All previous copies will become obsolete.'
        : 'Issue a new shared card for all authorized PACT members?';
    if (!window.confirm(text)) return;
    lock.current = true;
    setBusy(true);
    setFeedback('');
    try {
      const nextGrid = revoke ? '' : generateGrid();
      await runTransaction(db, async tx => {
        const ref = cardRef();
        const snap = await tx.get(ref);
        const current = snap.exists() ? snap.data() : null;
        if (current && !validCard(current)) throw new Error('Invalid card');
        if ((current?.version || 0) !== version ||
            (current?.active === true) !== active) throw new Error('Card changed');
        tx.set(ref, {
          version: revoke ? version : version + 1, active:!revoke,
          grid:nextGrid, updatedAt:serverTimestamp(), updatedBy:uid,
        });
      });
      if (live.current) setFeedback(revoke ? 'Card revoked. Notify members to discard old copies.' :
        'Card issued. Notify members to print the new version.');
    } catch {
      if (live.current) setFeedback('Unable to complete the change. Check your admin access and connection, then refresh the current card status.');
    } finally {
      lock.current = false;
      if (live.current) setBusy(false);
    }
  }

  return <section className="pact-resources-panel pact-auth-admin-panel" aria-labelledby="pact-auth-admin-title">
    <h2 id="pact-auth-admin-title">Authentication Card Administration</h2>
    <p>Issuing a replacement changes the card for every member and resets print confirmations. Revoking a card clears its online values; printed copies must be discarded separately.</p>
    <div className="pact-resources-status" aria-live="polite">
      {active ? <><span className="pact-resource-status-tag current">Current version</span><strong>{versionLabel(version)}</strong><span>Issued {cardDate(card)}</span></> :
        ready ? <><span className="pact-resource-status-tag">{card ? 'Revoked' : 'Not issued'}</span>{card && <span>{versionLabel(version)}</span>}</> :
        <span>{state.status === 'loading' ? 'Checking card status…' :
          state.status === 'unconfirmed' ? 'Waiting for live server confirmation…' :
          state.status === 'invalid' ? 'Card data is invalid.' :
          'Card unavailable. Check your access and connection.'}</span>}
    </div>
    <div className="pact-resources-actions">
      <button type="button" className="button button--primary" disabled={!ready || busy} onClick={() => manage('issue')}>{busy ? 'Working…' : active ? 'Issue Replacement Card' : 'Issue New Card'}</button>
      {active && <button type="button" className="button button--danger button--outline" disabled={busy} onClick={() => manage('revoke')}>Revoke Current Card</button>}
    </div>
    {feedback && <p className="pact-resources-note" role="status">{feedback}</p>}
  </section>;
}

// The manual does not become a certification requirement until published.
function FieldManualResource({confirmation}) {
  const placeholderUrl = useBaseUrl("/files/pact-field-manual.pdf");
  const {ready, version, checked, saving, unavailable, error, downloadUrl, confirmPrinted} = confirmation;
  const [printFeedback, setPrintFeedback] = useState('');
  const manualUrl = version > 0 ? downloadUrl : placeholderUrl;

  function printManual() {
    if (!ready || version < 1 || !downloadUrl) return;
    const url = new URL(downloadUrl, window.location.href);
    setPrintFeedback('');
    // Cross-origin PDFs cannot be printed by this portal; open the PDF viewer instead.
    if (url.origin !== window.location.origin) {
      window.open(url.href, '_blank', 'noopener,noreferrer');
      setPrintFeedback('Use the Print command in the opened PDF viewer.');
      return;
    }
    // Printable PDF preview. The embedded viewer also provides its own print control.
    const win = window.open('', '_blank', 'width=1000,height=780');
    if (!win) {
      setPrintFeedback('Allow pop-ups to print the manual, or use View Manual and print from the PDF viewer.');
      return;
    }
    win.opener = null;
    const document = win.document;
    document.title = 'Print PACT Field Manual';
    document.body.style.cssText = 'margin:0;font:15px system-ui,sans-serif;display:flex;flex-direction:column;height:100vh;';
    const toolbar = document.createElement('div');
    toolbar.style.cssText = 'padding:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#f0f2f4;color:#172b43';
    const print = document.createElement('button');
    print.textContent = 'Print Manual';
    print.type = 'button';
    print.disabled = true;
    print.style.cssText = 'padding:9px 16px;cursor:pointer;font:inherit;font-weight:600;';
    const open = document.createElement('a');
    open.href = url.href;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    open.textContent = 'Open PDF directly';
    const status = document.createElement('span');
    status.textContent = 'Loading PDF preview...';
    const frame = document.createElement('iframe');
    frame.title = 'PACT Field Manual PDF';
    frame.style.cssText = 'border:0;width:100%;flex:1;min-height:0';
    function requestPrint() {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        status.textContent = 'If no print dialog appeared, use the PDF viewer print icon or Open PDF directly.';
      } catch {
        status.textContent = 'Use the PDF viewer print icon, or Open PDF directly and print there.';
      }
    }
    print.addEventListener('click', requestPrint);
    frame.addEventListener('load', () => {
      print.disabled = false;
      status.textContent = 'Use Print Manual or the print icon in the PDF viewer.';
    }, {once:true});
    toolbar.append(print, open, status);
    frame.src = url.href;
    document.body.append(toolbar, frame);
    win.focus();
  }

  return <section className="pact-resources-panel" aria-labelledby="pact-field-manual-title">
    <div className="pact-resources-heading">
      <div>
        <h2 id="pact-field-manual-title">PACT Field Manual</h2>
        <p>Operational reference for PACT members.</p>
      </div>
    </div>
    <aside className="pact-auth-info" aria-label="About the PACT Field Manual">
      <p>The PACT Field Manual is intended as a consolidated reference for communications procedures, training, exercises, and emergency deployments.</p>
    </aside>
    {ready && version > 0 && <p>Keep a printed copy of the current manual in your documentation binder for deployments and exercises.</p>}
    <div className="pact-resources-status" aria-live="polite">
      {ready && version > 0 ? <>
        <span className="pact-resource-status-tag current">Current version</span><strong>{versionLabel(version)}</strong>
      </> : ready ? <>
        <span className="pact-resource-status-tag">Coming Soon</span><span>The manual is not yet published.</span>
      </> : <span>{unavailable ? 'Unable to check the current manual. Check your connection or contact PACT Leadership.' : 'Checking the current manual…'}</span>}
    </div>
    {ready && <div className="pact-resources-actions">
      <a className="button button--primary" href={manualUrl} target="_blank" rel="noopener noreferrer">View Manual</a>
      {version > 0 && <button className="button button--secondary" type="button" onClick={printManual}>Print Manual</button>}
    </div>}
    {ready && printFeedback && <p className="pact-resources-note" role="status">{printFeedback}</p>}
    {ready && version > 0 && <div className="pact-auth-print-confirmation">
      <label>
        <input type="checkbox" checked={checked} disabled={saving} onChange={e => confirmPrinted(e.target.checked, version)}/>
        <span>I have printed the current PACT Field Manual ({versionLabel(version)}).</span>
      </label>
      <small role="status">{error || (saving ? 'Saving confirmation…' : checked ? 'Print confirmation saved. This confirmation resets when a new edition is published.' : 'This confirmation resets when a new edition is published.')}</small>
    </div>}
  </section>;
}
