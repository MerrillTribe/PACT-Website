import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {MapPin} from 'lucide-react';
import {resolveMapTarget} from '@site/src/data/repeaterMapSites';

export default function RepeaterMapLink(props) {
  const base = useBaseUrl('/repeater-map/');
  const target = resolveMapTarget(props);
  if (!target) return <span title="No unambiguous mapped site available" aria-label="Map location unavailable">—</span>;
  const query = new URLSearchParams({system:target.system, site:target.site.id});
  const label = `View ${target.site.name} on repeater map (opens in new tab)`;
  return <a href={`${base}?${query.toString()}`} target="_blank" rel="noopener noreferrer" title={label} aria-label={label} style={{display:'inline-flex',verticalAlign:'middle',alignItems:'center',justifyContent:'center',padding:'4px'}}><MapPin size={19} aria-hidden="true" /></a>;
}
