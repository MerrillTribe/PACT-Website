import {repeaters} from './repeaters';
import repeaterSiteOverrides from './repeaterSiteOverrides';
import {linkedRepeaterSystems} from './linkedRepeaterSystems';

const getFrequencyNumber = (repeater) => {
  const value =
    repeater.frequency ??
    repeater.output ??
    '';
 
  const number =
    Number.parseFloat(value);
 
  return Number.isFinite(number)
    ? number
    : null;
};
 
const getRepeaterBand = (repeater) => {
  if (repeater.band) {
    return repeater.band;
  }
 
  const frequency =
    getFrequencyNumber(repeater);
 
  if (frequency === null) {
    return 'Other';
  }
 
  if (frequency >= 50 && frequency < 54) {
    return '6 m';
  }
 
  if (frequency >= 144 && frequency < 148) {
    return '2 m';
  }
 
  if (frequency >= 222 && frequency < 225) {
    return '1.25 m';
  }
 
  if (frequency >= 420 && frequency < 450) {
    return '70 cm';
  }
 
  if (frequency >= 902 && frequency < 928) {
    return '33 cm';
  }
 
  if (frequency >= 1240 && frequency < 1300) {
    return '23 cm';
  }
 
  return 'Other';
};
 
const getRepeaterMode = (repeater) => {
  if (repeater.digitalMode) {
    return repeater.digitalMode;
  }
 
  if (repeater.mode) {
    return repeater.mode;
  }
 
  const text = [
    repeater.name,
    repeater.location,
    repeater.sponsor,
    repeater.notes,
    repeater.internetLink,
    ...(repeater.features || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
 
  if (
    text.includes('d-star') ||
    text.includes('dstar')
  ) {
    return 'D-STAR';
  }
 
  if (text.includes('dmr')) {
    return 'DMR';
  }
 
  if (
    text.includes('fusion') ||
    text.includes('c4fm') ||
    text.includes('ysf')
  ) {
    return 'C4FM';
  }
 
  if (text.includes('p25')) {
    return 'P25';
  }
 
  if (text.includes('nxdn')) {
    return 'NXDN';
  }
 
  return 'FM';
};
 
const matchesSiteOverride = (
  repeater,
  override
) => {
  const frequency =
    getFrequencyNumber(repeater);
 
  const frequencyMatch =
    !override.frequencies?.length ||
    override.frequencies.some(
      (target) =>
        frequency !== null &&
        Math.abs(
          frequency - target
        ) < 0.0001
    );
 
  if (!frequencyMatch) {
    return false;
  }
 
  if (!override.matchText?.length) {
    return true;
  }
 
  const searchableText = [
    repeater.name,
    repeater.location,
    repeater.area,
    repeater.callsign,
    repeater.sponsor,
    repeater.notes,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
 
  return override.matchText.some(
    (term) =>
      searchableText.includes(
        term.toLowerCase()
      )
  );
};
 
const findSiteOverride = (repeater) =>
  repeaterSiteOverrides.find(
    (override) =>
      matchesSiteOverride(
        repeater,
        override
      )
  );
 
const buildRepeaterSites = (
  repeaterRecords
) => {
  const siteMap = new Map();

  repeaterRecords.forEach(
    (repeater, index) => {
      /*
       * Find the site override before checking position.
       * This allows a corrected override position to
       * replace a bad or missing source coordinate.
       */
      const override =
        findSiteOverride(repeater);

      /*
       * Known-bad or unresolved coordinates remain in
       * the source dataset but are not plotted.
       */
      if (override?.hideFromMap) {
        return;
      }

      const position =
        override?.position ||
        repeater.position;

      if (
        !Array.isArray(position) ||
        position.length < 2 ||
        !Number.isFinite(Number(position[0])) ||
        !Number.isFinite(Number(position[1]))
      ) {
        return;
      }

      /*
       * Audited sites use their explicit override ID.
       * Everything else is grouped when its coordinates
       * round to four decimal places.
       */
      const siteKey =
        override?.id ||
        `site-${Number(
          position[0]
        ).toFixed(4)}-${Number(
          position[1]
        ).toFixed(4)}`;

      if (!siteMap.has(siteKey)) {
        siteMap.set(siteKey, {
          id: siteKey,

          type: 'repeaters',

          name:
            override?.name ||
            repeater.name ||
            repeater.location ||
            'Repeater Site',

          location:
            override?.location ||
            repeater.location ||
            '',

          position,

          coordinateConfidence:
            override?.coordinateConfidence ||
            'source',

          lastVerified:
            override?.lastVerified ||
            null,

          verificationNote:
            override?.verificationNote ||
            null,

          repeaters: [],
        });
      }

      const frequency =
        getFrequencyNumber(repeater);

      const repeaterAudit =
        override?.repeaterMetadata?.find(
          (metadata) =>
            frequency !== null &&
            Math.abs(
              metadata.frequency -
              frequency
            ) < 0.0001
        ) || {};

      siteMap
        .get(siteKey)
        .repeaters
        .push({
          ...repeater,

          /*
           * Audit metadata comes after the source record
           * so reviewed values can correct stale values.
           */
          ...repeaterAudit,

          id:
            repeater.id ||
            `${siteKey}-${index}`,

          band:
            getRepeaterBand(
              repeater
            ),

          mode:
            repeaterAudit.mode ||
            getRepeaterMode(
              repeater
            ),

          operationalStatus:
            repeaterAudit.operationalStatus ||
            repeater.operationalStatus ||
            'unknown',

          statusNote:
            repeaterAudit.statusNote ||
            repeater.statusNote ||
            null,

          frequencyNumber:
            frequency,
        });
    }
  );

  siteMap.forEach((site) => {
    site.repeaters.sort(
      (a, b) =>
        (a.frequencyNumber || 0) -
        (b.frequencyNumber || 0)
    );
  });

  return Array.from(
    siteMap.values()
  );
};

const localRepeaterSites =
  buildRepeaterSites(repeaters);
 
export {localRepeaterSites};

const norm = value => String(value || '').toLowerCase()
  .replace(/[’']/g, '').replace(/\bmt\b|\bmtn\b/g, 'mountain')
  .replace(/[^a-z0-9]/g, '');
const sameFrequency = (a,b) => Math.abs(parseFloat(a)-parseFloat(b)) < 0.00001;
const validPosition = p => Array.isArray(p) && p.length >= 2 && p.every(v => v !== null && v !== '' && Number.isFinite(Number(v)));
const localTargets = localRepeaterSites.flatMap(site => site.repeaters.map(r => ({site,r})));
const aliases = {
  'scotthill':'scottshill', 'mountpisgah':'mountainpisgah',
  'sawtellpeak':'sawtellepeak',
  'snowbankmountain':'snowbank', 'blowhardmountain':'blowhardpeak',
  'bruinpeak':'bruinpoint', 'medicinebutte':'medicinebutte',
  'potosimountain':'mountainpotosi',
  'mounteldon':'mountainelden', 'towermountain':'towersmountain',
  'boardinghouseridge':'boardinghouseridge',
};
const siteName = v => {const n=norm(v); return aliases[n] || n;};
// Only exact frequency matches, with rounding permitted for three-decimal table entries.
const matchesFrequency = (display, actual) => {
  if (sameFrequency(display,actual)) return true;
  return /^\d+\.\d{3}$/.test(String(display)) &&
    Math.abs(Math.round(parseFloat(actual)*1000)/1000-parseFloat(display)) < 0.00001;
};
export function resolveMapTarget({frequency, input, name, location, callsign, system='local'}) {
  const n=siteName(name), loc=norm(location), call=norm(callsign);
  // PACT map audit round 6 exact site identities
  const reviewedRound6 = [
  {
    "frequency": "448.3250",
    "input": "443.3250",
    "system": "local",
    "name": "Mouth of Provo Canyon",
    "location": "Provo",
    "callsign": "K7UCS",
    "id": "mouth-of-provo-canyon"
  },
  {
    "frequency": "447.0000",
    "input": "442.0000",
    "system": "local",
    "name": "Mount Pisgah",
    "location": "Logan",
    "callsign": "NU7TS",
    "id": "cache-mount-pisgah"
  },
  {
    "frequency": "447.6500",
    "input": "442.6500",
    "system": "local",
    "name": "North Salt Lake Sewer Plant",
    "location": "Bountiful",
    "callsign": "K7DAV",
    "id": "davis-north-salt-lake-south-plant"
  }
];
  if (system === 'local') {
    const reviewed = reviewedRound6.find(x => sameFrequency(x.frequency,frequency) &&
      sameFrequency(x.input,input) && siteName(x.name) === n && norm(x.location) === loc && norm(x.callsign) === call);
    if (reviewed) {
      const target = getMapTarget('local',reviewed.id);
      return target && target.site.repeaters.some(r => sameFrequency(r.frequencyNumber,frequency) &&
        sameFrequency(r.inputFrequency,input) && norm(r.callsign) === call) ? target : null;
    }
  }

  // PACT map audit round 2 exact site identities
  const reviewedRound2 = [
  {
    "frequency": "147.3000",
    "input": "147.9000",
    "system": "local",
    "name": "North Salt Lake South Plant",
    "location": "North Salt Lake",
    "callsign": "K7DAV",
    "id": "davis-north-salt-lake-south-plant"
  },
  {
    "frequency": "433.6000",
    "input": "423.6000",
    "system": "local",
    "name": "Nelson Peak",
    "location": "Nelson Peak",
    "callsign": "WA7GIE",
    "id": "nelson-peak-main"
  },
  {
    "frequency": "224.9000",
    "input": "223.3000",
    "system": "local",
    "name": "Utah Hill",
    "location": "St. George",
    "callsign": "KF7KGN",
    "id": "washington-utah-hill-main"
  },
  {
    "frequency": "446.7500",
    "input": "441.7500",
    "system": "local",
    "name": "Eagle Mountain",
    "location": "Eagle Mountain",
    "callsign": "KG7QWU",
    "id": "redwood-road-eagle-mountain"
  }
];
  if (system === 'local') {
    const reviewed = reviewedRound2.find(x => sameFrequency(x.frequency,frequency) &&
      sameFrequency(x.input,input) && siteName(x.name) === n && norm(x.location) === loc && norm(x.callsign) === call);
    if (reviewed) {
      const target = getMapTarget('local',reviewed.id);
      return target && target.site.repeaters.some(r => sameFrequency(r.frequencyNumber,frequency) &&
        sameFrequency(r.inputFrequency,input) && norm(r.callsign) === call) ? target : null;
    }
  }

  // PACT reviewed Provo City exact identity
  if (system === 'local' && n === 'provocityhall' && loc === 'provo' && call === 'km7gcr' &&
      sameFrequency(frequency,448.575) && sameFrequency(input,443.575)) {
    const target = getMapTarget('local','provo-city-repeater-km7gcr');
    return target && target.site.repeaters.some(r => sameFrequency(r.frequencyNumber,frequency) &&
      sameFrequency(r.inputFrequency,input) && norm(r.callsign) === 'km7gcr') ? target : null;
  }

  if (system === 'local' && call === 'k7ucs') {
    const ucaresRules = [
      [145.23, 144.63, /lakemountain.*north|lakemountainnorth/, 'ucares-lake-north'],
      [147.34, 147.94, /westmountain/, 'ucares-west'],
      [447.4, 442.4, /teat/, 'ucares-teat'],
      [147.28, 147.88, /lakemountain.*south/, 'ucares-lake-south'],
      [449.975, 444.975, /lakemountain.*south/, 'ucares-lake-south'],
      [145.47, 144.87, /utahvalley|uvrmc/, 'ucares-hospital'],
      [449.325, 444.325, /utahvalley|uvrmc/, 'ucares-hospital'],
    ];
    const rule = ucaresRules.find(([out,tx,pattern]) => sameFrequency(frequency,out) && (!input || sameFrequency(input,tx)) && pattern.test(n));
    if (rule) return getMapTarget('ucares',rule[3]);
  }

  // PACT reviewed Intertie site aliases (2026-12-09)
  if (system === 'intertie') {
    const aliases = [
      ['promontory',145.490,144.890,'promontory'],
      ['mountharrison',145.270,144.670,'mt-harrison'],
      ['westmountainpeak',146.820,146.220,'utah-hill'],
      ['utahhill',146.820,146.220,'utah-hill'],
      ['cardwell',147.380,147.980,'three-forks'],
      ['cardwellthreeforks',147.380,147.980,'three-forks'],
    ];
    const match = aliases.find(([name,out,tx]) => n === name && sameFrequency(frequency,out) && (!input || sameFrequency(input,tx)));
    if (match) {
      const site = linkedRepeaterSystems.intertie.sites.find(s => s.id === match[3] && sameFrequency(s.frequency,match[1]));
      return site && validPosition(site.position) ? {system:'intertie',site} : null;
    }
  }

  // SDARC Horn Mountain standalone UHF: https://sdarc.us/?page_id=119
  if (system === 'sinbad' && n === 'hornmountain' &&
      sameFrequency(frequency,447.625) && sameFrequency(input,442.625) && call === 'wx7y') {
    const site = linkedRepeaterSystems.sinbad.sites.find(s => s.id === 'sinbad-horn-mountain');
    return site && validPosition(site.position) ? {system:'sinbad',site} : null;
  }

  // SDARC operator confirms 222.840/224.440 WX7Y at Boarding House Ridge.
  if (system === 'sinbad' && n === 'boardinghouseridge' &&
      sameFrequency(frequency, 222.840) && sameFrequency(input, 224.440) &&
      call === 'wx7y') {
    const site = linkedRepeaterSystems.sinbad.sites.find(s => s.id === 'sinbad-boarding-house');
    return site && validPosition(site.position) ? {system:'sinbad', site} : null;
  }

  if (['sinbad', 'intertie', 'skyline'].includes(system)) {
    const actualSystem = system === 'sinbad' && n === 'cedarmountainintertie' ? 'intertie' : system;
    const wanted = n === 'cedarmountainintertie' ? 'cedarmountain' : n;
    const matches = linkedRepeaterSystems[actualSystem].sites.filter(s =>
      validPosition(s.position) && matchesFrequency(frequency,s.frequency) && wanted === siteName(s.name));
    if(matches.length === 1) return {system:actualSystem, site:matches[0]};
    return null;
  }
  const candidates = localTargets.filter(({r}) => matchesFrequency(frequency,r.frequencyNumber) &&
    (!input || matchesFrequency(input,r.inputFrequency)));
  const exact = candidates.filter(({site,r}) => n && (n===siteName(r.name) || n===siteName(site.name)) &&
    (!call || call===norm(r.callsign) || (loc && loc===norm(r.location))));
  const byIdentity = candidates.filter(({r}) => call && loc && call===norm(r.callsign) && loc===norm(r.location));
  // If names explicitly contradict north/south site designations, do not link.
  const compatible = ({site,r}) => !((n.includes('south') && /north/i.test(site.name+' '+r.name)) || (n.includes('north') && /south/i.test(site.name+' '+r.name)));
  const unique = entries => [...new Map(entries.filter(compatible).map(x=>[x.site.id,x.site])).values()];
  const sites = unique(exact.length ? exact : byIdentity);
  if(sites.length===1) return {system:'local',site:sites[0]};
  // Out-of-state entries can appear in the general list. Use only an exact linked site match.
  if(system==='local' && /\b(ID|AZ|WY|MT|NV|OR)\b/i.test(location || '')) {
    const matches=linkedRepeaterSystems.intertie.sites.filter(s=>validPosition(s.position) && matchesFrequency(frequency,s.frequency) && n===siteName(s.name));
    if(matches.length===1) return {system:'intertie',site:matches[0]};
  }
  return null;
}
export function getMapTarget(system,id) {
  const site = system==='local' ? localRepeaterSites.find(s=>s.id===id) :
    ['intertie','sinbad','skyline','ucares'].includes(system) ? linkedRepeaterSystems[system].sites.find(s=>s.id===id) : null;
  return site && validPosition(site.position) ? {system,site} : null;
}
