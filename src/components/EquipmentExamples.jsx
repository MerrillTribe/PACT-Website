import React from 'react';

// Display-only illustrations. They are never supplied to Firestore, equipment
// counts, capability associations, or the leadership inventory.
const sample=[
 ['Radio','Yaesu FT-891','HF transceiver'],
 ['Antenna','Portable HF dipole','Portable antenna'],
 ['Digital interface','Digirig Mobile','Sound card interface'],
 ['Power','12 V / 20 Ah LiFePO4 battery','Battery'],
 ['Computer','Laptop with Winlink','Laptop'],
];
export function EquipmentExample(){return <div className="pact-equipment-sample">
 <div className="pact-equipment-sample-heading"><strong>Example inventory</strong><span>Sample only</span></div>
 <div className="pact-equipment-sample-list">{sample.map(([category,name,type])=><div key={name} className="pact-system-component"><div><strong>{name}</strong><small>{category} · {type}</small></div><span>Qty 1</span></div>)}</div>
 <small>These are example items, not your equipment. Select Add Equipment to enter your own.</small>
 </div>;}
export function SystemExample(){return <div className="pact-equipment-sample">
 <div className="pact-equipment-sample-heading"><strong>Example system</strong><span>Sample only</span></div>
 <article className="pact-equipment-row"><div className="pact-equipment-header"><div><strong>Portable Winlink Station</strong><small className="pact-equipment-muted">Winlink station · Vehicle transport · 10 min setup</small></div></div>
 <div className="pact-system-components">{sample.map(([category,name])=><div key={name} className="pact-system-component"><div><strong>{name}</strong><small>{category}</small></div><span>Qty 1</span></div>)}</div>
 <small>Associated capabilities</small><div className="pact-equipment-chips">{['HF amateur radio','Winlink','Portable field station','Portable battery power'].map(c=><span key={c}>{c}</span>)}</div>
 </article>
 <small>This is an example configuration, not a reported system. Select Add System to assemble your own.</small>
 </div>;}
