import type { Person } from "@/lib/brand";

type P = Partial<Person>;

/** One backlit body. Dark on purpose: no face and no skin tone, so nobody reads a "right" look into it. */
function Body({ p, id }: { p: P; id: string }) {
  const w = p.who === "Woman", m = p.who === "Man";
  const life = p.life || [];
  const has = (x: string) => life.includes(x) || (x === "In College" && life.includes("In High School"));
  const young = p.age === "18 to 24" || p.age === "Under 18", mid = p.age === "35 to 44", older = p.age === "45 and Up";
  const cloth = `url(#${id}-c)`, skin = `url(#${id}-s)`, hair = "#140500", rim = `url(#${id}-rim)`;
  const limb = { fill: "none", stroke: cloth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const rh = w ? [252, 322] : [262, 327];
  return (
    <>
      {has("In College") && <path filter={rim} fill="#1c0a02" d="M148 204 C134 230 134 286 146 304 L256 304 C268 286 268 230 254 204Z" />}
      {has("Creative") && <path filter={rim} fill="#1c0a02" transform="rotate(26 200 250)" d="M191 66 h18 v104 c15 8 25 24 23 42 c-2 12 -8 18 -6 30 c14 12 19 30 15 48 c-6 27 -25 39 -41 39 s-35 -12 -41 -39 c-4 -18 1 -36 15 -48 c2 -12 -4 -18 -6 -30 c-2 -18 8 -34 23 -42Z" />}
      <g filter={rim}>
        <path fill={`url(#${id}-l)`} d={w ? "M169 312 C164 372 158 440 154 502 L190 502 C194 448 198 402 201 366 C204 402 208 448 212 502 L248 502 C244 440 238 372 232 312Z" : "M166 314 C166 380 166 442 167 502 L194 502 C196 448 199 404 201 372 C203 404 206 448 208 502 L235 502 C236 442 237 380 236 314Z"} />
        <path fill="#120400" d={w ? "M156 500 h34 v9 h-40 q0 -7 6 -9Z M212 500 h34 q6 2 6 9 h-40Z" : "M167 500 h27 v10 h-35 q0 -8 8 -10Z M208 500 h27 q8 2 8 10 h-35Z"} />
      </g>
      <g filter={rim}>
        <path fill={skin} d={w ? "M192 160 h18 v24 c0 12 -18 12 -18 0Z" : "M189 158 h23 v26 c0 13 -23 13 -23 0Z"} />
        <circle cx={w ? 149 : 140} cy={rh[1]} r={w ? 8 : 10} fill={skin} /><circle cx={rh[0]} cy={rh[1]} r={w ? 8 : 10} fill={skin} />
        <path {...limb} strokeWidth={w ? 20 : 25} d={w ? "M163 211 C152 246 147 278 149 310" : "M153 213 C142 248 137 280 140 313"} />
        <path {...limb} strokeWidth={w ? 20 : 25} d={w ? "M238 211 C249 246 254 278 252 310" : "M249 213 C260 248 265 280 262 313"} />
        <path fill={cloth} d={w ? "M185 187 C168 191 156 199 153 214 C155 240 165 262 168 284 C168 300 167 312 166 324 C186 331 215 331 235 324 C234 312 233 300 233 284 C236 262 246 240 248 214 C245 199 233 191 216 187 C209 196 192 196 185 187Z" : "M182 185 C160 190 144 198 141 216 C144 250 159 280 162 306 L161 326 C184 333 218 333 241 326 L240 306 C243 280 258 250 261 216 C258 198 242 190 220 185 C211 195 191 195 182 185Z"} />
      </g>
      {has("Working") && <path fill="none" stroke="#c9a98c" strokeOpacity=".75" strokeWidth="1.6" strokeLinejoin="round" d="M184 189 L176 218 L201 268 L226 218 L217 189 M201 268 V326" />}
      {has("In College") && <path fill="none" stroke="#140500" strokeWidth="8" strokeLinecap="round" d="M171 193 C167 224 166 254 168 288 M230 193 C234 224 235 254 233 288" />}
      {has("Creative") && <path fill="none" stroke="#140500" strokeWidth="6" strokeLinecap="round" d="M179 189 C200 226 224 262 236 300" />}
      <g filter={rim}>
        <ellipse cx="201" cy="139" rx={w ? 20.5 : 22} ry={w ? 26 : 27} fill={skin} />
        {w && young && <><circle cx="201" cy="95" r="18" fill={hair} /><path fill={hair} d="M179 140 C173 112 185 104 201 104 C217 104 229 112 223 140 C219 124 212 119 201 119 C190 119 183 124 179 140Z" /></>}
        {w && mid && <path fill={hair} d="M201 102 C174 102 167 127 169 152 C170 180 165 198 161 211 C174 216 184 210 186 198 L185 166 C178 152 178 135 186 126 C197 131 211 127 217 123 C224 134 224 152 217 166 L216 198 C218 210 228 216 241 211 C237 198 232 180 233 152 C235 127 228 102 201 102Z" />}
        {w && older && <path fill={hair} d="M178 148 C167 120 178 101 202 101 C226 101 236 120 224 148 C222 134 217 126 208 123 C197 126 182 130 178 148Z" />}
        {w && !young && !mid && !older && <path fill={hair} d="M201 93 C178 91 163 106 161 125 C151 136 155 155 165 165 C171 174 181 174 184 167 C177 154 178 137 186 126 C197 131 208 130 215 125 C225 137 225 154 218 167 C221 174 231 174 237 165 C247 155 251 136 241 125 C239 106 224 91 201 93Z" />}
        {m && <path fill={hair} d={young ? "M178 135 C168 105 183 92 201 92 C220 92 235 105 224 135 C221 121 214 116 201 116 C189 116 181 121 178 135Z" : "M178 136 C172 114 184 107 201 107 C218 107 230 114 224 136 C221 123 213 119 201 119 C189 119 181 123 178 136Z"} />}
        {m && !young && <path fill={hair} d="M179 143 C180 163 190 170 201 170 C212 170 222 163 223 143 C219 154 211 157 201 157 C191 157 183 154 179 143Z" />}
      </g>
      {has("Entrepreneur") && <g filter={rim}><g transform={`translate(${rh[0] - 34} ${rh[1] - 58}) rotate(-7)`}><rect width="60" height="41" rx="4" fill="#3a2114" /></g><path {...limb} strokeWidth={w ? 18 : 23} d={`M${rh[0]} 262 L${rh[0]} ${rh[1] - 20}`} /></g>}
      {has("In Ministry") && <g filter={rim} transform={has("Entrepreneur") ? `translate(${w ? 136 : 127} ${rh[1] - 22}) rotate(6)` : `translate(${rh[0] - 14} ${rh[1] - 22}) rotate(-6)`}><rect width="28" height="40" rx="3" fill="#3a2114" /><path d="M14 9 v17 M8.500 14.500 h11" stroke="#e8c49c" strokeWidth="1.8" /></g>}
    </>
  );
}

function Child({ x }: { x: number }) {
  return (
    <>
      <path fill="none" stroke="#24100a" strokeWidth="12" strokeLinecap="round" d={`M104 408 C116 390 128 366 ${x} 338`} />
      <path fill="#160600" d="M81 444 L80 505 L98 505 L100 460 L103 505 L121 505 L119 444Z" />
      <path fill="#2b140a" d="M100 390 C86 392 78 402 79 416 L79 456 C92 461 108 461 121 456 L121 416 C122 402 114 392 100 390Z" />
      <circle cx="100" cy="369" r="17" fill="#3a2114" /><path fill="#140500" d="M83 372 C76 346 89 341 100 341 C111 341 125 346 117 372 C114 360 108 357 100 357 C92 357 86 360 83 372Z" />
    </>
  );
}

/** The person ROAR is made for, walking into the light. Drawn from the choices so far. */
export function PersonFigure({ p, id = "pf" }: { p: P; id?: string }) {
  const life = p.life || [];
  const pair = !!p.home?.some((x) => x === "Married" || x === "Dating");
  const tint = life.includes("In College") || life.includes("In High School") || life.includes("Entrepreneur");
  return (
    <svg viewBox="0 0 400 540" className="pf" role="img" aria-label={[p.who, p.age, ...life, ...(p.home || [])].filter(Boolean).join(", ") || "Someone walking into the light"}>
      <defs>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor="#ffe9cf" stopOpacity=".9" /><stop offset=".3" stopColor="#e6b483" stopOpacity=".5" /><stop offset=".65" stopColor="#8a5530" stopOpacity=".18" /><stop offset="1" stopColor="#1f0800" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a3422" /><stop offset="1" stopColor="#2b140a" /></linearGradient>
        <linearGradient id={`${id}-c`} gradientUnits="userSpaceOnUse" x1="150" y1="180" x2="250" y2="340"><stop offset="0" stopColor={tint ? "#3d4a3c" : "#452616"} /><stop offset="1" stopColor={tint ? "#1c211a" : "#200c04"} /></linearGradient>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#241007" /><stop offset="1" stopColor="#0f0300" /></linearGradient>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f0300" stopOpacity=".7" /><stop offset="1" stopColor="#0f0300" stopOpacity="0" /></linearGradient>
        <filter id={`${id}-rim`} x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1" result="d" /><feGaussianBlur in="d" stdDeviation=".5" result="b" />
          <feFlood floodColor="#f3cfa4" floodOpacity=".7" /><feComposite in2="b" operator="in" result="r" /><feMerge><feMergeNode in="r" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <ellipse className="pf-g" cx="200" cy="225" rx="200" ry="225" fill={`url(#${id}-g)`} />
      <path d="M160 509 L242 509 L276 540 L126 540Z" fill={`url(#${id}-f)`} />
      {pair && <g key="pair" className="pf-i"><g opacity=".8" transform="translate(148 62) scale(.88)"><Body id={id} p={{ who: p.who === "Woman" ? "Man" : "Woman", age: p.age }} /></g></g>}
      <g key={p.who || "none"} className="pf-i"><Body id={id} p={p} /></g>
      {p.home?.includes("Raising Kids") && <g key="kid" className="pf-i" filter={`url(#${id}-rim)`}><Child x={p.who === "Woman" ? 146 : 138} /></g>}
    </svg>
  );
}
