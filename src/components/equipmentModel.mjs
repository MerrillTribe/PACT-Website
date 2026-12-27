// Equipment categories and field validation; capability IDs are supplied by the existing capability list.
export const categories={
  radio:{label:'Radio equipment',types:['Handheld radio','Mobile radio','Base station','HF transceiver','Repeater','Radio body','Other'],spec:'Bands, modes, output power'},
  antenna:{label:'Antenna systems',types:['Portable antenna','Base antenna','Directional antenna','Mast / support','Antenna tuner','Whip antenna','Vertical antenna','Yagi antenna','Wire antenna','Other'],spec:'Bands, height, connector'},
  power:{label:'Power systems',types:['Battery','Solar panel','Generator','Power supply','Charging system','Power distribution','Other'],spec:'Voltage, Ah / Wh, wattage'},
  digital:{label:'Digital systems',types:['TNC / modem','Mesh node','Network node','Digital interface','Sound card interface','Other'],spec:'Protocol, bands, interfaces'},
  computing:{label:'Computing equipment',types:['Laptop','Tablet','Single-board computer','Other'],spec:'Operating system, interfaces'},
  networking:{label:'Networking equipment',types:['AREDN node','MANET node','Mesh node','Router / access point','Network interface','Other'],spec:'Network protocol, interface, bands'},
  accessories:{label:'Accessories',types:['Antenna tuner','Duplexer / diplexer','Coaxial cable','Filter','Amplifier','Audio interface','Adapter','Remote control head','Speaker microphone','Other'],spec:'Function, frequency range, connectors'},
  other:{label:'Other equipment',types:['Other'],spec:'Relevant specifications'},
  support:{label:'Supporting equipment',types:['Communications kit','Portable shelter','Cable / accessory kit','Other'],spec:'Contents or relevant specifications'},
};
export const supportsRemoteHead=(category,type)=>category==='radio'&&['Mobile radio','Base station','HF transceiver','Radio body'].includes(type);
// Old radio records did not have an attachment preference. Preserve the
// original head-first behavior for radios that support a separate head.
export const speakerMicTarget=row=>supportsRemoteHead(row?.category,row?.type)&&row?.speakerMicTarget!=='body'?'head':'body';
export const blankEquipment=()=>({category:'radio',type:'Handheld radio',manufacturer:'',model:'',quantity:1,specifications:'',available:false,hasRemoteHead:false,hasSpeakerMic:false,capabilities:[],notes:''});
export function normalizeEquipment(d,options){
 const allowed=new Set(options.map(([id])=>id));
 const str=k=>String(d[k]??'').trim();
 return {category:str('category'),type:str('type'),manufacturer:str('manufacturer'),model:str('model'),quantity:Number(d.quantity),specifications:str('specifications'),available:d.available===true,hasRemoteHead:supportsRemoteHead(str('category'),str('type'))&&d.hasRemoteHead===true,hasSpeakerMic:str('category')==='radio'&&d.hasSpeakerMic===true,speakerMicTarget:speakerMicTarget({category:str('category'),type:str('type'),speakerMicTarget:d.speakerMicTarget}),capabilities:[...new Set((d.capabilities||[]).filter(id=>allowed.has(id)))],notes:str('notes')};
}
export function equipmentError(d){
 if(!Object.hasOwn(categories,d.category)||!categories[d.category].types.includes(d.type))return 'Select a valid equipment category and type.';
 if(!d.manufacturer&&!d.model)return 'Enter a manufacturer or equipment model/name.';
 if(d.manufacturer.length>100||d.model.length>120||d.specifications.length>300||d.notes.length>300)return 'An equipment field is too long.';
 if(!Number.isInteger(d.quantity)||d.quantity<1||d.quantity>99)return 'Quantity must be a whole number from 1 to 99.';
 return '';
}
export const equipmentName=r=>[r.manufacturer,r.model].filter(Boolean).join(' ')||r.type||'Equipment';
export const linkedEquipment=(rows,id)=>rows.filter(r=>r.capabilities?.includes(id));

// Suggestions are possibilities, not assertions about a make/model.
const suggestionsByType={
 'Handheld radio':['handheld','vhf','uhf','gmrs','murs','frs'],
 'Mobile radio':['mobile','vhf','uhf','gmrs','hf'],
 'Base station':['base','vhf','uhf','hf','gmrs'],
 'HF transceiver':['hf','portable','base','mobile'],
 'Portable antenna':['antenna','portable'],
 'Directional antenna':['antenna'],
 'Whip antenna':['antenna'],'Vertical antenna':['antenna'],'Yagi antenna':['antenna'],'Wire antenna':['antenna'],
 'Battery':['battery'],'Solar panel':['solar'],'Generator':['generator'],
 'TNC / modem':['packet','winlink','aprs'],
 'Sound card interface':['winlink','packet','ft8js8','sstv'],
 'Audio interface':['winlink','packet','ft8js8','sstv'],
 'Digital interface':['winlink','packet','ft8js8','aprs'],
 'Mesh node':['meshtastic','meshcore'],
 'AREDN node':['aredn'],'MANET node':['atak'],
 'Communications kit':['portable'],
};
export function suggestedCapabilities(d,options){
 const suggested=suggestionsByType[d.type]||[];
 return options.filter(([id])=>suggested.includes(id));
}
// A member explicitly confirms the existing list and newly linked capabilities.
// Reject changes if the persisted list changed since the displayed list loaded.
export function mergeConfirmedCapabilities(current,displayed,add,options){
 const allowed=new Set(options.map(([id])=>id));
 const clean=v=>[...new Set((Array.isArray(v)?v:[]).filter(id=>allowed.has(id)))].sort();
 const before=clean(current),shown=clean(displayed);
 if(JSON.stringify(before)!==JSON.stringify(shown))throw new Error('Your communications capabilities changed. Review them and try again.');
 return clean([...before,...add]);
}
