// Read-only display helpers. Existing inventory and system documents are unchanged.
import {equipmentName} from './equipmentModel.mjs';

export function describeComponent(system, component, systems) {
 const {id, quantity, equipment}=component;
 const name=equipment?equipmentName(equipment):'Missing or removed equipment';
 const validQuantity=Number.isInteger(quantity)&&quantity>=1&&quantity<=99;
 let status='Available', tone='available', issue='';
 if(!equipment){status='Missing';tone='warning';issue='Equipment record is missing or removed.';}
 else if(!validQuantity){status='Invalid quantity';tone='warning';issue='The linked quantity is invalid.';}
 else if(!Number.isInteger(equipment.quantity)||equipment.quantity<quantity){
  status='Insufficient quantity';tone='warning';issue='Requires '+quantity+'; '+(Number.isInteger(equipment.quantity)?equipment.quantity+' owned.':'owned quantity is unknown.');
 }else if(equipment.available!==true){status='Not available';tone='neutral';issue='Equipment is not marked available for deployment.';}
 const shared=system.shared.includes(id);
 const conflict=system.conflicts.includes(id);
 const otherSystems=shared?systems.filter(other=>other.id!==system.id&&other.memberId===system.memberId&&other.componentsResolved.some(c=>c.id===id&&c.equipment&&Number.isInteger(c.quantity)&&c.quantity>=1)): [];
 const required=conflict?systems.filter(other=>other.memberId===system.memberId&&other.individuallyAvailable).reduce((sum,other)=>sum+other.componentsResolved.filter(c=>c.id===id&&c.equipment).reduce((n,c)=>n+c.quantity,0),0):null;
 return {name,status,tone,issue,quantity:validQuantity?quantity:null,otherSystems:otherSystems.map(other=>other.name||'Unnamed system'),shared,conflict,required,owned:equipment?.quantity,type:equipment?.type||'Equipment record'};
}

export function describeSystem(system,systems){
 const components=system.componentsResolved.map(c=>({id:c.id,...describeComponent(system,c,systems)}));
 const reasons=components.filter(c=>c.issue).map(c=>c.name+': '+c.issue);
 if(!system.complete&&!reasons.length)reasons.push('The component list is empty or contains invalid links.');
 if(system.available!==true)reasons.push('This system is not marked available for deployment. Edit the system to change this setting.');
 const conflicts=components.filter(c=>c.conflict).map(c=>c.name+': '+c.required+' required across individually available systems; '+c.owned+' owned.');
 return {components,reasons,conflicts};
}
