// The Heart of ROAR: every question lives here. Reword freely, but keep each id the same
// once people have started answering, because saved answers are matched by id. Questions are asked
// in the order they sit here. To stop asking one, mark it retired: anything already said stays readable.

export type Version = "leadership" | "team";
export const VERSION_LABEL: Record<Version, string> = { leadership: "Leadership", team: "Team" };

/** `name` and `need` are no longer asked; older answers may still hold them. */
export type Person = { who: string; age: string; life: string[]; home: string[]; carry: string[]; name: string; need: string };
type Ssk = { start: string; stop: string; keep: string };
export type Answer = string | string[] | Ssk | Person;
export type Entry = { a: Answer; unnamed?: boolean };
export type Answers = Record<string, Entry>;

type Kind =
  | { kind: "text"; lead?: string }
  | { kind: "pick"; max: number; options: string[]; own?: boolean }
  | { kind: "rank"; options: string[] }
  | { kind: "ssk" }
  | { kind: "person" };
export type Question = { id: number; part: number; q: string; hint?: string; retired?: boolean } & Kind;

export const PARTS = ["Your Story", "Why We're Here", "Who We're For", "Who We Are", "How We Show Up", "One Last Thing"];

const WORDS = ["Bold", "Welcoming", "Reverent", "Joyful", "Raw", "Excellent", "Spirit-Led", "Young", "Intimate", "Powerful", "Creative", "Honest", "Polished", "Growing", "Unorganized", "Unknown"];
const FUTURE = ["Bold", "Welcoming", "Reverent", "Joyful", "Raw", "Excellent", "Spirit-Led", "Trusted", "Intimate", "Powerful", "Creative", "Honest", "Polished", "Global", "Life-Changing", "Rooted"];
const AGES = ["Gen Z (14 to 29)", "Millennials (30 to 45)", "Gen X (46 to 61)"];

export const QUESTIONS: Question[] = [
  { id: 1, part: 0, kind: "text", q: "What Made You Say Yes to ROAR?" },
  { id: 2, part: 0, kind: "text", q: "Describe One ROAR Moment You'll Never Forget", hint: "What happened in the room?" },
  { id: 3, part: 0, kind: "text", q: "What Has ROAR Changed in You?" },
  { id: 4, part: 1, kind: "text", q: "Finish the Sentence", lead: "ROAR Exists To…" },
  { id: 5, part: 1, kind: "text", q: "What Problem or Need Does ROAR Answer That Nobody Else Is Answering?" },
  { id: 6, part: 1, kind: "text", q: "If ROAR Ended Tomorrow, What Would Be Missing, and Who Would Miss It Most?" },
  { id: 7, part: 1, kind: "text", q: "What Do You Want to Be True of Someone a Month After a ROAR Night?" },
  { id: 8, part: 1, kind: "rank", q: "What Matters Most in What We Do?", hint: "Tap them in order, most important first.", options: ["Worship", "Salvation and Baptism", "Developing Leaders", "Community", "Original Music"] },
  { id: 9, part: 2, kind: "person", q: "Picture One Person ROAR Is Made For" },
  { id: 10, part: 2, kind: "pick", max: 2, q: "Where Are They With God?", hint: "Pick up to two.", options: ["New", "Growing", "Burned Out", "Church-Hurt", "Leading Others", "Not Sure They Believe"] },
  { id: 11, retired: true, part: 2, kind: "pick", max: 1, q: "Which Age Group Do We Reach Best Today?", options: AGES },
  { id: 12, retired: true, part: 2, kind: "pick", max: 1, q: "Which Age Group Should We Be Reaching?", options: AGES },
  { id: 13, retired: true, part: 2, kind: "text", q: "What Would Make That Person Say Yes to Coming? What Would Keep Them Away?" },
  { id: 29, part: 2, kind: "text", q: "What Would Make That Person Say Yes to Coming?" },
  { id: 30, part: 2, kind: "text", q: "What Would Keep Them Away?" },
  { id: 14, part: 2, kind: "text", q: "Who Are We Not Reaching Yet That We Should Be?" },
  { id: 15, retired: true, part: 2, kind: "text", q: "Who Should Be Inviting ROAR to Their City, and Why Would They Choose Us?" },
  { id: 16, part: 3, kind: "pick", max: 3, own: true, q: "Pick Three Words That Describe ROAR Today", options: WORDS },
  { id: 17, retired: true, part: 3, kind: "pick", max: 3, own: true, q: "Pick Three Words You Want People to Use in Five Years", options: FUTURE },
  { id: 18, retired: true, part: 3, kind: "text", q: "If ROAR Walked Into a Room as a Person, How Would They Act, Talk, and Dress?" },
  { id: 19, part: 3, kind: "text", q: "What Makes a ROAR Night Different From Any Other Worship Night?" },
  { id: 20, part: 3, kind: "text", q: "What Should ROAR Never Be, Do, or Sound Like?" },
  { id: 21, retired: true, part: 3, kind: "text", q: "Which Values Would We Protect Even if It Cost Us Money or Growth?" },
  { id: 22, retired: true, part: 4, kind: "text", q: "How Would You Explain ROAR to a Friend in One Sentence?" },
  { id: 23, part: 4, kind: "text", q: "What Do People Misunderstand About ROAR?" },
  { id: 24, part: 4, kind: "text", q: "Where Does What We Say Not Match What People Experience?" },
  { id: 25, part: 4, kind: "text", q: "Which Brands, Ministries, or Artists Make You Feel What ROAR Should Feel Like, and Why?" },
  { id: 26, retired: true, part: 5, kind: "text", q: "It's Five Years From Now and ROAR Did Exactly What God Called It to Do. What Do You See?" },
  { id: 27, retired: true, part: 5, kind: "ssk", q: "What Is One Thing We Should Start, Stop, and Keep Doing?" },
  { id: 28, part: 5, kind: "text", q: "Any Additional Thoughts?", hint: "Anything we didn't ask that we should know." },
];

/** Question 9: the person takes shape one choice at a time. `max` is how many can be picked. */
export type Trait = "who" | "age" | "life" | "home" | "carry";
export const PERSON_STEPS: { tab: string; q: string; hint?: string; trait: Trait; max: number; own?: boolean; options: string[] }[] = [
  { tab: "Who", q: "Picture One Person ROAR Is Made For", hint: "Build them one choice at a time.", trait: "who", max: 1, options: ["Woman", "Man"] },
  { tab: "Age", q: "How Old Are They?", trait: "age", max: 1, options: ["Under 18", "18 to 24", "25 to 34", "35 to 44", "45 and Up"] },
  { tab: "Life", q: "What Does Their Life Look Like?", hint: "Pick up to two.", trait: "life", max: 2, options: ["In High School", "In College", "Working", "Entrepreneur", "Creative", "In Ministry", "Between Jobs"] },
  { tab: "Home", q: "What Is Their Relationship/Family Status?", hint: "Pick what fits.", trait: "home", max: 2, options: ["Single", "Dating", "Married", "Raising Kids"] },
  { tab: "Heart", q: "What Are They Carrying When They Walk In?", hint: "Pick up to three.", trait: "carry", max: 3, own: true, options: ["Burnout", "Grief", "Church Hurt", "Loneliness", "Doubt", "Anxiety", "Money Stress", "A Big Calling", "Hope"] },
];
export const NOBODY: Person = { who: "", age: "", life: [], home: [], carry: [], name: "", need: "" };
export const asPerson = (a?: Answer): Person => (a && typeof a === "object" && "carry" in a ? a : NOBODY);
/** Single, Dating and Married replace each other; Raising Kids can sit beside any of them. */
export const togglePerson = (p: Person, t: Trait, o: string, max: number): Person => {
  if (t === "who" || t === "age") return { ...p, [t]: o };
  const on = p[t];
  if (on.includes(o)) return { ...p, [t]: on.filter((x) => x !== o) };
  const keep = t === "home" && o !== "Raising Kids" ? on.filter((x) => x === "Raising Kids") : on;
  return keep.length >= max ? p : { ...p, [t]: [...keep, o] };
};
export const personStepDone = (p: Person, i: number) => {
  return p[PERSON_STEPS[i].trait].length > 0;
};

const TEAM_IDS = [1, 2, 4, 9, 16, 19, 24, 28];
export const questionsFor = (v: Version) => QUESTIONS.filter((q) => !q.retired && (v !== "team" || TEAM_IDS.includes(q.id)));

/** Every answer carries a name now. A few questions used to offer leaving it off, so drafts from then keep that promise. */
const ONCE_UNNAMED = [23, 24, 27];
/** Those unnamed answers stay hidden until this many people have finished. */
export const UNNAMED_MIN = 3;
export const MAX_TEXT = 6000;

export const isAnswered = (e?: Entry) => {
  if (!e) return false;
  if (typeof e.a === "string") return !!e.a.trim();
  if (Array.isArray(e.a)) return e.a.length > 0;
  if ("carry" in e.a) { const p = e.a; return !!(p.name.trim() || p.need.trim()) || PERSON_STEPS.some((_, i) => personStepDone(p, i)); }
  return !!(e.a.start.trim() || e.a.stop.trim() || e.a.keep.trim());
};

/** Keep only real questions, in the shape each one expects. Never trust what the browser sends. */
export function cleanAnswers(v: Version, raw: unknown): Answers {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, { a?: unknown; unnamed?: unknown }>;
  const str = (x: unknown) => (typeof x === "string" ? x.slice(0, MAX_TEXT) : "");
  const out: Answers = {};
  // Retired questions stay in: someone may have answered one before it was dropped.
  const asked = questionsFor(v);
  for (const q of QUESTIONS.filter((x) => x.retired || asked.includes(x))) {
    const e = src[q.id];
    if (!e || typeof e !== "object") continue;
    let a: Answer;
    if (q.kind === "text") a = str(e.a);
    else if (q.kind === "ssk") {
      const o = (e.a && typeof e.a === "object" ? e.a : {}) as Record<string, unknown>;
      a = { start: str(o.start), stop: str(o.stop), keep: str(o.keep) };
    } else if (q.kind === "person") {
      const o = (e.a && typeof e.a === "object" ? e.a : {}) as Record<string, unknown>;
      const p: Person = { ...NOBODY, name: str(o.name).slice(0, 40), need: str(o.need) };
      for (const { trait, max, own, options } of PERSON_STEPS) {
        const list = [...new Set((Array.isArray(o[trait]) ? o[trait] : [o[trait]]).filter((x): x is string => typeof x === "string" && (own ? !!x.trim() && x.length <= 30 : options.includes(x))))].slice(0, max);
        if (trait === "who" || trait === "age") p[trait] = list[0] || ""; else p[trait] = list;
      }
      a = p;
    } else {
      const own = q.kind === "pick" && q.own;
      const list = (Array.isArray(e.a) ? e.a : []).filter((x): x is string => typeof x === "string" && (own ? !!x.trim() && x.length <= 30 : q.options.includes(x)));
      a = [...new Set(list)].slice(0, q.kind === "pick" ? q.max : q.options.length);
    }
    const entry: Entry = { a };
    if (ONCE_UNNAMED.includes(q.id) && e.unnamed === true) entry.unnamed = true;
    if (isAnswered(entry)) out[q.id] = entry;
  }
  return out;
}
