export const DISTRICT_NAMES = ['North District','East District','West District','Northwest District','Central District'];
export const NEIGHBORHOODS = {
  'North District': ['North Timpview','Riverbottoms','Riverside','Edgemont','Little Rock Canyon','Sherwood Hills','Indian Hills','Rock Canyon','Pleasant View'],
  'East District': ['Oak Hills','Wasatch','Foothills','Provost','Provost South','Spring Creek'],
  'West District': ['Lakeview North','Lakeview South','Fort Utah','Provo Bay','Sunset','Lakewood'],
  'Northwest District': ['Carterville','Grandview North','Grandview South','Rivergrove','North Park'],
  'Central District': ['University','Joaquin','Maeser','Downtown','Timp','Dixon','Franklin','Franklin South','East Bay'],
};
export function districtNumber(value) {
  const v = String(value ?? '').trim().toLowerCase();
  const match = v.match(/^(?:district\s*|d\s*)?([1-5])$/);
  if (match) return Number(match[1]);
  return DISTRICT_NAMES.findIndex(n => n.toLowerCase() === v || n.toLowerCase().replace(' district','') === v) + 1;
}
export function districtName(value) {
  const n = districtNumber(value);
  return n ? DISTRICT_NAMES[n-1] : String(value ?? '').trim();
}
