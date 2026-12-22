// The Heart of ROAR: every question lives here. Reword freely, but keep each id the same
// once people have started answering, because saved answers are matched by id.

export type Version = "leadership" | "team";
export const VERSION_LABEL: Record<Version, string> = { leadership: "Leadership", team: "Team" };

export type Answer = string | string[] | { start: string; stop: string; keep: string };
export type Entry = { a: Answer; unnamed?: boolean };
export type Answers = Record<string, Entry>;

type Kind =
  | { kind: "text"; lead?: string }
  | { kind: "pick"; max: number; options: string[]; own?: boolean }
  | { kind: "rank"; options: string[] }
  | { kind: "ssk" };
export type Question = { id: number; part: number; q: string; hint?: string; unnamed?: boolean } & Kind;

export const PARTS: { title: string; img: string; pos: string; size?: string }[] = [
  { title: "Your Story", img: "/img/ev-group.jpg", pos: "42% 40%" },
  { title: "Why We're Here", img: "/img/ev-stage.jpg", pos: "52% 50%" },
  { title: "Who We're For", img: "/img/room-crowd.jpg", pos: "50% 60%" },
  { title: "Who We Are", img: "/img/ev-poster.jpg", pos: "50% 60%" },
  { title: "How We Show Up", img: "/img/heart-leader.jpg", pos: "57% 40%" },
  { title: "What's Next", img: "/img/room-crowd.jpg", pos: "72% 0%", size: "210%" },
];

const WORDS = ["Bold", "Welcoming", "Reverent", "Joyful", "Raw", "Excellent", "Spirit-Led", "Young", "Intimate", "Powerful", "Creative", "Honest", "Polished", "Growing", "Unorganized", "Unknown"];
const FUTURE = ["Bold", "Welcoming", "Reverent", "Joyful", "Raw", "Excellent", "Spirit-Led", "Trusted", "Intimate", "Powerful", "Creative", "Honest", "Polished", "Global", "Life-Changing", "Rooted"];
const AGES = ["Gen Z (14 to 29)", "Millennials (30 to 45)", "Gen X (46 to 61)"];

export const QUESTIONS: Question[] = [
  { id: 1, part: 0, kind: "text", q: "What made you say yes to ROAR?" },
  { id: 2, part: 0, kind: "text", q: "Describe one ROAR moment you'll never forget.", hint: "What happened in the room?" },
  { id: 3, part: 0, kind: "text", q: "What has ROAR changed in you?" },
  { id: 4, part: 1, kind: "text", q: "Finish the sentence.", lead: "ROAR exists to…" },
  { id: 5, part: 1, kind: "text", q: "What problem or need does ROAR answer that nobody else is answering?" },
  { id: 6, part: 1, kind: "text", q: "If ROAR ended tomorrow, what would be missing, and who would miss it most?" },
  { id: 7, part: 1, kind: "text", q: "What do you want to be true of someone a month after a ROAR Night?" },
  { id: 8, part: 1, kind: "rank", q: "What matters most in what we do?", hint: "Tap them in order, most important first.", options: ["Worship", "Salvation and Baptism", "Developing Leaders", "Community", "Original Music"] },
  { id: 9, part: 2, kind: "text", q: "Picture one person ROAR is made for.", hint: "How old are they, what is their life like, and what are they carrying when they walk in?" },
  { id: 10, part: 2, kind: "pick", max: 2, q: "Where are they with God?", hint: "Pick up to two.", options: ["New", "Growing", "Burned Out", "Church-Hurt", "Leading Others", "Not Sure They Believe"] },
  { id: 11, part: 2, kind: "pick", max: 1, q: "Which age group do we reach best today?", options: AGES },
  { id: 12, part: 2, kind: "pick", max: 1, q: "Which age group should we be reaching?", options: AGES },
  { id: 13, part: 2, kind: "text", q: "What would make that person say yes to coming? What would keep them away?" },
  { id: 14, part: 2, kind: "text", q: "Who are we not reaching yet that we should be?" },
  { id: 15, part: 2, kind: "text", q: "Who should be inviting ROAR to their city, and why would they choose us?" },
  { id: 16, part: 3, kind: "pick", max: 3, own: true, q: "Pick three words that describe ROAR today.", options: WORDS },
  { id: 17, part: 3, kind: "pick", max: 3, own: true, q: "Pick three words you want people to use in five years.", options: FUTURE },
  { id: 18, part: 3, kind: "text", q: "If ROAR walked into a room as a person, how would they act, talk, and dress?" },
  { id: 19, part: 3, kind: "text", q: "What makes a ROAR Night different from any other worship night?" },
  { id: 20, part: 3, kind: "text", q: "What should ROAR never be, do, or sound like?" },
  { id: 21, part: 3, kind: "text", q: "Which values would we protect even if it cost us money or growth?" },
  { id: 22, part: 4, kind: "text", q: "How would you explain ROAR to a friend in one sentence?" },
  { id: 23, part: 4, kind: "text", unnamed: true, q: "What do people misunderstand about ROAR?" },
  { id: 24, part: 4, kind: "text", unnamed: true, q: "Where does what we say not match what people experience?" },
  { id: 25, part: 4, kind: "text", q: "Which brands, ministries, or artists make you feel what ROAR should feel like, and why?" },
  { id: 26, part: 5, kind: "text", q: "It's five years from now and ROAR did exactly what God called it to do. What do you see?" },
  { id: 27, part: 5, kind: "ssk", unnamed: true, q: "What is one thing we should start, stop, and keep doing?" },
];

const TEAM_IDS = [1, 2, 4, 9, 16, 19, 24, 27];
export const questionsFor = (v: Version) => (v === "team" ? QUESTIONS.filter((q) => TEAM_IDS.includes(q.id)) : QUESTIONS);

/** Unnamed answers stay hidden until this many people have finished. */
export const UNNAMED_MIN = 3;
export const MAX_TEXT = 6000;

export const isAnswered = (e?: Entry) => {
  if (!e) return false;
  if (typeof e.a === "string") return !!e.a.trim();
  if (Array.isArray(e.a)) return e.a.length > 0;
  return !!(e.a.start.trim() || e.a.stop.trim() || e.a.keep.trim());
};

/** Keep only real questions, in the shape each one expects. Never trust what the browser sends. */
export function cleanAnswers(v: Version, raw: unknown): Answers {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, { a?: unknown; unnamed?: unknown }>;
  const str = (x: unknown) => (typeof x === "string" ? x.slice(0, MAX_TEXT) : "");
  const out: Answers = {};
  for (const q of questionsFor(v)) {
    const e = src[q.id];
    if (!e || typeof e !== "object") continue;
    let a: Answer;
    if (q.kind === "text") a = str(e.a);
    else if (q.kind === "ssk") {
      const o = (e.a && typeof e.a === "object" ? e.a : {}) as Record<string, unknown>;
      a = { start: str(o.start), stop: str(o.stop), keep: str(o.keep) };
    } else {
      const own = q.kind === "pick" && q.own;
      const list = (Array.isArray(e.a) ? e.a : []).filter((x): x is string => typeof x === "string" && (own ? !!x.trim() && x.length <= 30 : q.options.includes(x)));
      a = [...new Set(list)].slice(0, q.kind === "pick" ? q.max : q.options.length);
    }
    const entry: Entry = { a };
    if (q.unnamed && e.unnamed === true) entry.unnamed = true;
    if (isAnswered(entry)) out[q.id] = entry;
  }
  return out;
}
