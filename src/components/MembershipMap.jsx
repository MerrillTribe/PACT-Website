import {isCurrentMember} from '../lib/membershipStatus.mjs';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {collection, doc, serverTimestamp, setDoc} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';
import 'leaflet/dist/leaflet.css';
import {districts as districtBoundaries} from '../data/districts';

const PROVO = [40.2338, -111.6585];
const IDLE_COORDS = {lat: '', lng: ''};
const sortId = (a, b) => a.localeCompare(b, undefined, {numeric: true});

function popupContent(person, loc) {
  const root = document.createElement('div');
  const heading = document.createElement('strong');
  heading.textContent = person?.name || 'PACT member';
  root.appendChild(heading);
  [person?.callSign || 'No amateur call sign', [loc.address, loc.city].filter(Boolean).join(', '),
    person?.district ? districtName(person.district) : ''].filter(Boolean).forEach(s => {
    const line = document.createElement('div');
    line.textContent = s;
    root.appendChild(line);
  });
  return root;
}

export default function MembershipMap({role = 'leader', selectedMemberId = '', onSelectedChange = () => {}}) {
  const isAdmin = role === 'admin';
  const [people, setPeople] = useState({});
  const [locations, setLocations] = useState({});
  const [contacts, setContacts] = useState({});
  const [ready, setReady] = useState({people:false, locations:false, contacts:false});
  const [readErrors, setReadErrors] = useState({});
  const dataReady = ready.people && ready.locations && ready.contacts;
  const canView = role === 'admin' || role === 'leader';
  const [district, setDistrict] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Provo');
  const [locationType, setLocationType] = useState('home');
  const [picked, setPicked] = useState(IDLE_COORDS);
  const [saving, setSaving] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const layerRef = useRef(null);
  const pickMarkerRef = useRef(null);
  const pickCallbackRef = useRef(null);
  pickCallbackRef.current = (lat, lng) => setPicked({lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6))});

  // Selecting a roster member should open their editor automatically.
  useEffect(() => {
    if (isAdmin && selectedMemberId) setEditing(true);
  }, [selectedMemberId, isAdmin]);

  useEffect(() => {
    if (!db || !canView) return;
    setReady({people:false, locations:false, contacts:false});
    setReadErrors({});
    const watch = (name, key, setter) => onSnapshot(collection(db, name), snapshot => {
      setter(Object.fromEntries(snapshot.docs.map(d => [d.id, d.data()])));
      setReady(old => ({...old, [key]:true}));
      setReadErrors(old => ({...old, [key]:''}));
    }, e => {
      setReady(old => ({...old, [key]:false}));
      setReadErrors(old => ({...old, [key]:`${name}: ${e.message}`}));
    });
    const stops = [watch('members','people',setPeople), watch('memberLocations','locations',setLocations), watch('memberPrivate','contacts',setContacts)];
    return () => stops.forEach(stop => stop());
  }, [canView]);

  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    import('leaflet').then(module => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const L = module.default || module;
      leafletRef.current = L;
      const map = L.map(containerRef.current, {scrollWheelZoom: false}).setView(PROVO, 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      // PACT shared district boundary layer
      // Keep the polygons and labels below the interactive member/location pins.
      const districtPane = map.createPane('pactDistrictBoundaries');
      districtPane.style.zIndex = '350';
      districtPane.style.pointerEvents = 'none';
      const labelPane = map.createPane('pactDistrictLabels');
      labelPane.style.zIndex = '390';
      labelPane.style.pointerEvents = 'none';

      const districtLayer = L.layerGroup();
      districtBoundaries.forEach(boundary => {
        const polygon = L.polygon(boundary.positions, {
          pane: 'pactDistrictBoundaries',
          color: boundary.color,
          fillColor: boundary.color,
          fillOpacity: 0.12,
          weight: 1.5,
          opacity: 0.75,
          interactive: false,
        });
        const label = document.createElement('span');
        label.textContent = `D${boundary.id}`;
        label.title = boundary.name;
        label.style.fontWeight = '700';
        polygon.bindTooltip(label, {
          permanent: true,
          direction: 'center',
          pane: 'pactDistrictLabels',
          interactive: false,
          opacity: 0.9,
        });
        polygon.addTo(districtLayer);
      });
      // District boundaries are hidden until enabled in the layer control.
      L.control.layers({}, {'Show District Boundaries': districtLayer}, {
        position: 'topright',
        collapsed: false,
        autoZIndex: false,
      }).addTo(map);
      setMapReady(true);
      map.on('click', event => { if (pickCallbackRef.current) pickCallbackRef.current(event.latlng.lat, event.latlng.lng); });
      setTimeout(() => { if (!cancelled) map.invalidateSize(); }, 150);
    }).catch(e => { if (!cancelled) setError(`Map: ${e.message}`); });
    return () => {
      cancelled = true;
      if (mapRef.current) mapRef.current.remove();
      mapRef.current = null;
      leafletRef.current = null;
      layerRef.current = null;
      pickMarkerRef.current = null;
      setMapReady(false);
    };
  }, []);

  const sortedIds = useMemo(() => Object.keys(people).filter(id=>isCurrentMember(people[id])).sort(sortId), [people]);
  const selectedIsCurrent=!!selectedMemberId && isCurrentMember(people[selectedMemberId]);
  useEffect(()=>{if(dataReady && selectedMemberId && !selectedIsCurrent){onSelectedChange('');setEditing(false);setPicked(IDLE_COORDS);}},[dataReady,selectedMemberId,selectedIsCurrent,onSelectedChange]);
  const hasPin = id => Number.isFinite(locations[id]?.lat) && Number.isFinite(locations[id]?.lng);
  const savedAddress = id => locations[id]?.address?.trim() || contacts[id]?.address?.trim() || '';
  const savedCity = id => locations[id]?.city?.trim() || contacts[id]?.city?.trim() || '';
  const pendingIds = sortedIds.filter(id => !hasPin(id));
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return Object.entries(locations).filter(([id, loc]) => {
      const p = people[id];
      if (!p || !isCurrentMember(p) || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return false;
      if (district !== 'all' && String(districtNumber(p.district)) !== district) return false;
      return !needle || [id, p.name, p.callSign, loc.address, loc.city]
        .some(v => String(v || '').toLowerCase().includes(needle));
    });
  }, [locations, people, district, search]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || !layerRef.current) return;
    layerRef.current.clearLayers();
    const bounds = [];
    visible.forEach(([id, loc]) => {
      const coords = [loc.lat, loc.lng];
      const p = people[id];
      const marker = L.circleMarker(coords, {
        radius: 7, color: '#fff', weight: 2,
        fillColor: p?.callSign?.trim() ? '#2164a6' : '#777e89', fillOpacity: 0.95,
      }).bindPopup(popupContent(p, loc));
      marker.addTo(layerRef.current);
      bounds.push(coords);
    });
    if (!editing && bounds.length) map.fitBounds(bounds, {padding: [25, 25], maxZoom: 15});
  }, [visible, people, editing, mapReady]);

  useEffect(() => {
    if (!editing || !selectedMemberId || !dataReady) return;
    if (!people[selectedMemberId] || !isCurrentMember(people[selectedMemberId])) {onSelectedChange('');return;}
    const loc = locations[selectedMemberId];
    setAddress(savedAddress(selectedMemberId));
    setCity(savedCity(selectedMemberId) || 'Provo');
    setLocationType(loc?.locationType || 'home');
    setPicked(loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)
      ? {lat: loc.lat, lng: loc.lng} : IDLE_COORDS);
    setMessage('');
    setError('');
    if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
      mapRef.current?.setView([loc.lat, loc.lng], 17);
    }
  }, [selectedMemberId, editing, dataReady]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (pickMarkerRef.current) { map.removeLayer(pickMarkerRef.current); pickMarkerRef.current = null; }
    if (editing && Number.isFinite(picked.lat) && Number.isFinite(picked.lng)) {
      pickMarkerRef.current = L.circleMarker([picked.lat, picked.lng], {
        radius: 11, color: '#9d2539', fillColor: '#c6364a', weight: 3, fillOpacity: 0.9,
      }).addTo(map);
    }
  }, [picked, editing, mapReady]);

  const canSave = dataReady && isAdmin && editing && selectedMemberId && people[selectedMemberId] && isCurrentMember(people[selectedMemberId]) &&
    address.trim() && city.trim() && Number.isFinite(picked.lat) && Number.isFinite(picked.lng) &&
    picked.lat >= 36.9 && picked.lat <= 42.1 && picked.lng >= -114.1 && picked.lng <= -109.0;

  async function save(e) {
    e.preventDefault();
    if (!canSave || !auth?.currentUser) return;
    setSaving(true);
    setError('');
    try {
      await setDoc(doc(db, 'memberLocations', selectedMemberId), {
        address: address.trim(), city: city.trim(), locationType,
        lat: picked.lat, lng: picked.lng,
        updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid,
      });
      setMessage('Location saved. The membership map has been updated.');
      setEditing(false);
    } catch (e) { setError(e.message || 'Could not save location.'); }
    finally { setSaving(false); }
  }

  return (
    <section aria-label="Leadership-only membership location map" style={{marginBottom: '2rem'}}>
      <h2>Membership Map</h2>
      
      {!dataReady && !Object.values(readErrors).some(Boolean) && <p role="status">Loading membership locations…</p>}
      {Object.entries(readErrors).filter(([,value]) => value).map(([key,value]) => <p key={key} role="alert" style={{color:'var(--ifm-color-danger)'}}>{value}</p>)}
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>{error}</p>}
      {message && <p role="status">{message}</p>}
      <div style={{display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12}}>
        <label style={{flex: '1 1 160px'}}>District
          <select value={district} onChange={e => setDistrict(e.target.value)} style={{width: '100%'}}>
            <option value="all">All districts</option>
            {[1, 2, 3, 4, 5].map(n => <option value={String(n)} key={n}>{districtName(n)}</option>)}
          </select>
        </label>
        <label style={{flex: '2 1 240px'}}>Search map
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, call sign, or street" style={{width: '100%'}} />
        </label>
      </div>
      <div className={isAdmin ? "pact-location-layout" : "pact-location-layout pact-location-layout--view"}>
        <div className="pact-location-map-column">
      <div ref={containerRef} style={{height: 470, width: '100%', borderRadius: 12, border: '1px solid var(--ifm-color-emphasis-300)', zIndex: 0}} />
      <p className="pact-location-legend">Blue: call sign on file · Gray: no call sign.</p>
        </div>
      {isAdmin && (
        <div style={{border: '1px solid var(--ifm-color-emphasis-300)', borderRadius: 12, padding: '1rem', marginTop: 0}}>
          <h3>Edit Member Location</h3>
          <p style={{fontSize: '0.9rem'}}>Select a member and confirm their address, then click the correct property on the map to set the pin. No geocoding API is used.</p>
          <label>Member
            <select value={selectedMemberId} onChange={e => {onSelectedChange(e.target.value); setEditing(true);}} style={{width: '100%'}}>
              <option value="">Select member</option>
              {sortedIds.map(id => <option key={id} value={id}>{people[id]?.name || id} — {people[id]?.callSign || 'No call sign'} ({id}){dataReady && !hasPin(id) ? " — Unconfirmed" : ""}</option>)}
            </select>
          </label>
          {selectedMemberId && !editing && <button type="button" onClick={() => setEditing(true)} style={{marginTop: 10}}>Edit location</button>}
          {dataReady && editing && selectedMemberId && <form onSubmit={save} style={{display: 'grid', gap: 12, marginTop: 14}}>
            <label>Street address
              <input required maxLength={200} value={address} onChange={e => setAddress(e.target.value)} style={{width: '100%'}} />
            </label>
            <label>City
              <input required maxLength={100} value={city} onChange={e => setCity(e.target.value)} style={{width: '100%'}} />
            </label>
            <label>Address type
              <select value={locationType} onChange={e => setLocationType(e.target.value)} style={{width: '100%'}}>
                <option value="home">Home (confirmed)</option>
                <option value="other">Other / work address</option>
              </select>
            </label>
            <div style={{fontSize: '0.9rem'}}>Click the map to position the red pin. Zoom in first for accuracy. {Number.isFinite(picked.lat) ? `Pin: ${picked.lat.toFixed(6)}, ${picked.lng.toFixed(6)}` : 'No pin selected.'}</div>
            <div style={{display: 'flex', gap: 10}}>
              <button type="submit" className="button button--primary" disabled={!canSave || saving}>{saving ? 'Saving…' : 'Save location'}</button>
              <button type="button" className="button button--secondary" onClick={() => setEditing(false)} disabled={saving}>Cancel</button>
            </div>
          </form>}
        </div>
      )}
      </div>

      {/* PACT location confirmation below map */}
      <style>{`.pact-location-confirmation > summary::-webkit-details-marker { display: none; } .pact-location-confirmation[open] > summary .pact-location-confirmation-chevron { transform: rotate(90deg); }`}</style>
      {dataReady && pendingIds.length > 0 && <details className="pact-location-confirmation" style={{marginTop:12,marginBottom:12, border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:8,padding:'0.75rem'}}>
        <summary style={{cursor:'pointer',fontWeight:600,listStyle:'none',display:'flex',alignItems:'center',gap:10}}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pact-location-confirmation-chevron"><path d="m9 18 6-6-6-6" /></svg>
          Members needing location confirmation ({pendingIds.length})
        </summary>
        {pendingIds.map(id => <div key={id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'0.6rem 0',borderBottom:'1px solid var(--ifm-color-emphasis-200)'}}>
          <div><strong>{people[id]?.name || id}</strong> · {id}<div><small>{savedAddress(id) ? 'Address recorded — awaiting pin' : 'No address recorded'}</small></div></div>
          {isAdmin && <button type="button" disabled={saving} className="button button--secondary button--sm" onClick={() => {onSelectedChange(id);setEditing(true);}}>Set Location</button>}
        </div>)}
      </details>}

</section>
  );
}
