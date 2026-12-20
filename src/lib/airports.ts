export const AP: Record<string, [number, number, string]> = {DCA:[38.85,-77.04,"Washington, DC"],IAD:[38.95,-77.45,"Washington Dulles"],BWI:[39.18,-76.67,"Baltimore"],CLE:[41.41,-81.85,"Cleveland"],CAK:[40.92,-81.44,"Akron-Canton"],ATL:[33.64,-84.43,"Atlanta"],DFW:[32.9,-97.04,"Dallas"],PHL:[39.87,-75.24,"Philadelphia"],OAK:[37.72,-122.22,"Oakland"],SFO:[37.62,-122.38,"San Francisco"],SMF:[38.7,-121.59,"Sacramento"],HSV:[34.64,-86.77,"Huntsville"],CVG:[39.05,-84.66,"Cincinnati"],EWR:[40.69,-74.17,"Newark"],JFK:[40.64,-73.78,"New York"],BNA:[36.12,-86.68,"Nashville"],ORD:[41.98,-87.9,"Chicago"],LAX:[33.94,-118.41,"Los Angeles"],MCO:[28.43,-81.31,"Orlando"],IAH:[29.99,-95.34,"Houston"],DTW:[42.21,-83.35,"Detroit"],CLT:[35.21,-80.94,"Charlotte"],RDU:[35.88,-78.79,"Raleigh"],BOS:[42.36,-71.01,"Boston"],DEN:[39.86,-104.67,"Denver"],STL:[38.75,-90.37,"St. Louis"],BHM:[33.56,-86.75,"Birmingham"],MIA:[25.8,-80.29,"Miami"],YYZ:[43.68,-79.63,"Toronto"]};

const rad = (d: number) => (d * Math.PI) / 180;
export function miles(a: string, b: string) {
  const A = AP[a], B = AP[b];
  if (!A || !B) return 0;
  const dl = rad(B[0] - A[0]), dg = rad(B[1] - A[1]);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(A[0])) * Math.cos(rad(B[0])) * Math.sin(dg / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(h));
}
