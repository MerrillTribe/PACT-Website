// Original technical pictograms on a 32-unit grid, rendered with currentColor.
export const EQUIPMENT_SYMBOLS=Object.freeze({
 handheld:'M10 8V2 M18 8V5h4v3 M9 8h15v22H9z M12 12h9v6h-9z M12 22h9 M12 26h9',
 mobile:'M2 10h28v14H2z M5 13h14v7H5z M23 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M6 27h20',
 base:'M2 6h28v22H2z M5 10h13v10H5z M5 24h13 M23 9h4 M24 15a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
 body:'M3 10l5-5h19l3 5v15H3z M3 10h27 M7 14v7 M11 14v7 M15 14v7 M21 15h5v5h-5z',
 head:'M2 8h28v16H2z M5 11h13v10H5z M23 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M9 24v4h14v-4',
 repeater:'M6 4h20v24H6z M9 9h14 M9 15h14 M9 21h14 M10 12h1 M10 18h1 M10 24h1',
 antenna:'M16 3v26 M5 6l11 12L27 6 M9 29h14',
 whip:'M16 3v21 M12 24h8v4h-8z M16 28v2',
 vertical:'M16 2v28 M8 29h16 M16 19l-9 7 M16 19l9 7',
 directional:'M7 29h18 M16 29V16 M6 5l10 11L26 5 M16 16l12-12 M23 4h5v5',
 yagi:'M3 16h27 M8 5v22 M15 8v16 M22 10v12 M29 12v8',
 wire:'M2 9l14 9 14-9 M16 18v11 M14 29h4',
 mast:'M16 2v28 M8 30h16 M16 8L4 30 M16 8l12 22',
 tuner:'M2 6h28v20H2z M5 10h11v9H5z M7 17l7-5 M23 10a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M7 23h18',
 battery:'M2 9h25v15H2z M27 13h3v7h-3 M7 16h8 M11 12v8 M18 16h6',
 supply:'M2 7h28v20H2z M5 11h12v7H5z M8 14h6 M23 11a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M7 23h4 M21 23h4',
 distribution:'M5 5h22v22H5z M1 16h9 M10 16h7 M17 10v12 M17 10h14 M17 16h14 M17 22h14',
 solar:'M7 7h18l5 19H2z M5 13h22 M4 20h24 M13 7l-2 19 M19 7l2 19 M16 26v4',
 generator:'M3 9h26v17H3z M10 9V5h12v4 M8 14h9v7H8z M22 14l-3 4h5l-3 4 M7 26v3 M25 26v3',
 charging:'M4 6h24v20H4z M13 10l-4 7h7l-3 7 10-11h-7l3-3z',
 mic:'M9 3h14v19H9z M12 7h8 M12 11h8 M12 15h8 M9 9H6v7h3 M16 22v3q-9 0-9 3t9 2h6',
 laptop:'M6 5h20v17H6z M6 22L2 28h28l-4-6 M13 25h6',
 tablet:'M8 3h16v26H8z M11 7h10v16H11z M15 26h2',
 computer:'M4 5h24v22H4z M8 9h16v11H8z M12 24h8',
 mesh:'M6 20h20v9H6z M10 20V9 M22 20V9 M11 5q5-5 10 0 M14 9q2-2 4 0 M10 25h2 M16 25h2 M22 25h1',
 network:'M5 9h22v14H5z M9 13h4v5H9z M16 13h4v5h-4z M23 13h2 M10 23v5 M21 23v5',
 interface:'M7 7h18v18H7z M1 12h6 M1 20h6 M25 12h6 M25 20h6 M11 12h10 M11 20h7',
 coax:'M2 12h7v8H2z M23 12h7v8h-7z M9 16h14 M5 9v3 M27 20v3',
 splitter:'M3 16h8 M11 7h12v18H11z M23 11h7 M23 21h7 M15 16h4',
 filter:'M2 16h4 M6 6h20v20H6z M10 21l4-10 4 10 4-10 M26 16h4',
 amplifier:'M2 16h5 M7 6l20 10L7 26z M27 16h3',
 adapter:'M3 10h7v12H3z M22 12h7v8h-7z M10 16h12 M6 7v3 M6 22v3',
 kit:'M3 11h26v17H3z M10 11V6h12v5 M3 18h26 M13 16h6v5h-6z',
 shelter:'M2 27L16 4l14 23z M16 4v23 M10 27h12',
 generic:'M5 5h22v22H5z M10 10h12v12H10z'
});
const byType=Object.freeze({
 'handheld radio':'handheld','mobile radio':'mobile','base station':'base','hf transceiver':'base','radio body':'body','remote control head':'head','repeater':'repeater',
 'portable antenna':'antenna','base antenna':'antenna','directional antenna':'directional','whip antenna':'whip','vertical antenna':'vertical','yagi antenna':'yagi','wire antenna':'wire','mast / support':'mast','antenna tuner':'tuner',
 'battery':'battery','solar panel':'solar','generator':'generator','power supply':'supply','charging system':'charging','power distribution':'distribution',
 'speaker microphone':'mic','laptop':'laptop','tablet':'tablet','single-board computer':'computer',
 'mesh node':'mesh','network node':'network','aredn node':'mesh','manet node':'mesh','router / access point':'mesh','network interface':'network',
 'tnc / modem':'interface','digital interface':'interface','sound card interface':'interface','audio interface':'interface',
 'duplexer / diplexer':'splitter','coaxial cable':'coax','filter':'filter','amplifier':'amplifier','adapter':'adapter',
 'communications kit':'kit','cable / accessory kit':'kit','portable shelter':'shelter'
});
export function equipmentSymbolKey({type,category,name}={}){
 const key=String(type||'').trim().toLowerCase();
 const title=String(name||'').toLowerCase();
 // Existing generic records can receive an appropriate icon without altering their records.
 if (key==='other'||!key||key==='equipment'){
  if(/\b(?:remote|removable|detachable|separation) (?:control )?(?:head|panel|faceplate)\b|\bcontrol head\b/.test(title))return 'head';
  if(/\b(?:speaker|hand|handheld) mic(?:rophone)?\b/.test(title))return 'mic';
 }
 // Generic antenna types do not assert a particular construction unless the name does.
 if(key==='portable antenna'||key==='base antenna'||key==='directional antenna'){
  if(/\byagi\b/.test(title))return 'yagi';
  if(/\b(?:dipole|end.fed|wire antenna)\b/.test(title))return 'wire';
  if(/\bwhip\b/.test(title))return 'whip';
  if(/\bvertical\b/.test(title))return 'vertical';
 }
 if(Object.hasOwn(byType,key))return byType[key];
 const byCategory={radio:'mobile',antenna:'antenna',power:'supply',digital:'interface',computing:'computer',networking:'network',support:'kit'};
 return Object.hasOwn(byCategory,category)?byCategory[category]:'generic';
}
export const equipmentSymbolPath=equipment=>EQUIPMENT_SYMBOLS[equipmentSymbolKey(equipment)];
