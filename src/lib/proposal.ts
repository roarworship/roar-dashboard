import { AP, miles } from "./airports";

export type Tier = "full" | "pop" | "art";
export type Line = { t: string; d: string; a: string };
export type Group = { name: string; items: Line[] };
export type Proposal = {
  who: string; org: string; short: string; dates: string; loc: string; dest: string; days: number;
  tier: Tier; pace: boolean; paceFee: string; intro: boolean; teamPg: boolean;
  travelers: string[]; apOverride: Record<string, string>; mode: Record<string, "Fly" | "Drive" | "Local">;
  hold: number; honor: number; md: number; coord: number; diem: number; rate: number; cont: number;
  accom: string; groups: Group[];
};
export type Person = { id: string; full_name: string; home_airport: string | null; headshot: string | null };

export const TIERS: Record<Tier, { n: string; d: string }> = {
  full: { n: "Full ROAR Experience", d: "The host brings ROAR in for its own night." },
  pop: { n: "ROAR Pop-up", d: "The full ROAR experience inside their event or conference." },
  art: { n: "ROAR Artists", d: "A ROAR worship leader and MD with the local band. Not branded a ROAR experience." },
};
export const INCL: Record<Tier, string[]> = {
  full: ["The full ROAR collective", "Creative direction: theme, scripture, set list and order of service", "Production and coordination: planning calls, run of show and day-of direction", "Music direction and rehearsal", "Team travel and logistics", "Marketing campaign and ticketing, run by ROAR", "Impact summary after the event", "Next steps for your people through ROAR devotionals and gatherings"],
  pop: ["The full ROAR collective and set", "Music direction and rehearsal", "Team travel and logistics", "Coordination for ROAR's portion of your event", "ROAR Promo Support: a promo kit, posts from ROAR, a listing on our site and a mention in ROAR's weekly devotional"],
  art: ["A ROAR worship leader and music director", "Rehearsal with your band and praise team", "Travel and logistics for ROAR's team", "ROAR Promo Support: a promo kit, posts from ROAR, a listing on our site and a mention in ROAR's weekly devotional"],
};
export const ASK: Record<Tier, string[]> = {
  full: ["Pulpit announcements for 3 to 4 weeks before the event", "An email and social posts to your congregation", "One local point person"],
  pop: ["Marketing and registration for your event", "Sharing the ROAR promo kit with your people", "One point person"],
  art: ["Marketing and registration for your event", "Sharing the ROAR promo kit with your people", "One point person"],
};
export const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
export const abbr = (s: string) => {
  const w = s.split(/\s+/).filter((x) => x && !/^(of|the|and|for)$/i.test(x));
  return w.length > 2 ? w.map((x) => x[0]).join("").toUpperCase() : s.toUpperCase();
};

export function calc(p: Proposal, team: Person[]) {
  const tv = team.filter((t) => p.travelers.includes(t.id));
  const groups: Record<string, number> = {};
  const unknown: Person[] = [];
  for (const t of tv) {
    const ap = p.apOverride[t.id] || t.home_airport || "";
    if (!AP[ap]) { unknown.push(t); continue; }
    groups[ap] = (groups[ap] || 0) + 1;
  }
  const legs = Object.entries(groups).map(([ap, n]) => {
    const m = miles(ap, p.dest);
    const mode = p.mode[ap] || (ap === p.dest || m < 60 ? "Local" : m < 300 ? "Drive" : "Fly");
    if (mode === "Local" || !AP[p.dest]) return { ap, n, m, mode: "Local" as const, cost: 0 };
    if (mode === "Drive" && n <= 3) return { ap, n, m, mode, car: true, cost: Math.round(m * 2 * 0.7) };
    if (mode === "Drive") { const cars = Math.ceil(n / 6), rent = cars * 105 * p.days, fuel = Math.round(cars * m * 2 * 0.17); return { ap, n, m, mode, cars, rent, fuel, cost: rent + fuel }; }
    const per = Math.min(780, Math.max(220, 140 + m * 0.13));
    return { ap, n, m, mode, per, cost: n * per };
  });
  const N = tv.length, rooms = Math.ceil(N / 2.3), nights = Math.max(0, p.days - 1);
  const trans: { t: string; d: string; a: number }[] = legs.filter((l) => l.mode !== "Local").flatMap((l) =>
    l.mode === "Fly" ? [{ t: "Flights from " + AP[l.ap][2], d: `${l.n} ${l.n > 1 ? "people" : "person"}, estimated ${money(l.per!)} round trip each`, a: l.cost }]
    : "car" in l && l.car ? [{ t: "Mileage from " + AP[l.ap][2], d: `${Math.round(l.m * 2).toLocaleString()} miles round trip at $0.70/mile`, a: l.cost }]
    : [{ t: "Full-size SUV rental", d: `${"cars" in l ? l.cars : 1} from ${AP[l.ap][2]}, ${p.days} days at approx. $105/day`, a: "rent" in l ? l.rent! : 0 }, { t: "Fuel", d: `approx. ${Math.round(l.m * 2).toLocaleString()} miles round trip`, a: "fuel" in l ? l.fuel! : 0 }]);
  const air = trans.reduce((s, i) => s + i.a, 0), lodging = rooms * nights * p.rate, meals = N * p.diem * p.days;
  const honor = N * p.honor, md = +p.md || 0, coord = p.tier === "full" ? Math.round(((honor + md) * p.coord) / 100) : 0, pace = p.pace ? +p.paceFee || 0 : 0;
  const cont = Math.round(((air + lodging + meals) * p.cont) / 100);
  const other = p.groups.reduce((s, g) => s + g.items.reduce((a, i) => a + (+i.a || 0), 0), 0);
  const ministry = honor + md + coord + pace, travel = air + lodging + meals + cont;
  return { tv, unknown, legs, N, rooms, nights, trans, air, lodging, meals, honor, md, coord, pace, cont, other, ministry, travel, total: ministry + travel + other };
}
