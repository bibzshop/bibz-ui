/** Pictures for the demos: drawn, so that a demo never asks the network for one. Light, haze and grain make them behave like photos. */
const picture = (width: number, height: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice">${body}</svg>`,
  )}`;

const stops = (...list: [number, string, number?][]) =>
  list
    .map(([at, color, opacity = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join("");

/** A lake at first light: four ridges in the haze, the sun low, its road on the water. */
export const LAKE = picture(
  960,
  600,
  `<defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops([0, "#24406b"], [0.45, "#7f8fae"], [0.75, "#f0b995"], [1, "#ffe3bd"])}</linearGradient>
    <radialGradient id="g">${stops([0, "#fffbe8"], [0.12, "#fff2cf", 0.95], [0.45, "#ffd9a0", 0.4], [1, "#ffc583", 0])}</radialGradient>
    <linearGradient id="a" x1="0" y1="0" x2="0" y2="1">${stops([0, "#6d7596"], [1, "#d8b6a8"])}</linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1">${stops([0, "#414d72"], [1, "#a48e98"])}</linearGradient>
    <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${stops([0, "#1c2845"], [1, "#5b5a74"])}</linearGradient>
    <linearGradient id="w" x1="0" y1="0" x2="0" y2="1">${stops([0, "#f3c9a0"], [0.35, "#8a88a0"], [1, "#141d33"])}</linearGradient>
    <filter id="r" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.11" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.06  0 0 0 0 0.09  0 0 0 0 0.18  0 2.6 0 0 -1.05"/></filter>
    <filter id="k" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.014" numOctaves="4" seed="11"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.86  0 2.4 0 0 -1.05"/></filter>
    <filter id="f"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <rect width="960" height="380" fill="url(#s)"/>
  <rect width="960" height="260" filter="url(#k)" opacity=".55"/>
  <circle cx="640" cy="292" r="250" fill="url(#g)"/><circle cx="640" cy="292" r="26" fill="#fffdf2"/>
  <path d="M0 300 90 262 170 284 268 214 330 246 420 188 520 262 610 296 700 262 800 220 880 252 960 232V390H0z" fill="url(#a)"/>
  <path d="M0 330 70 306 160 250 250 300 330 330 430 342 540 352 660 340 740 306 830 268 900 300 960 286V396H0z" fill="url(#b)"/>
  <path d="M0 290 60 262 130 318 220 352 330 374 960 388V400H0z" fill="url(#c)"/>
  <rect y="352" width="960" height="40" fill="#ffe9cf" opacity=".4" filter="url(#f)"/>
  <rect y="384" width="960" height="216" fill="url(#w)"/>
  <path d="M600 386h80l54 214H520z" fill="#ffe7bd" opacity=".5" filter="url(#f)"/>
  <rect y="384" width="960" height="216" filter="url(#r)" opacity=".6"/>
  <path d="M0 384H330Q200 420 90 470 40 500 0 520z" fill="#121b30" opacity=".7"/>
  <path d="M96 470q60-16 150 0l-14 15q-60 9-120 0z" fill="#0c1220"/><path d="M168 470v-72l46 60z" fill="#e9dcc8" opacity=".9"/><path d="M168 402v70" stroke="#0c1220" stroke-width="3"/>`,
);

/** A stair in hard sun: planes, edges and one long shadow. */
export const STAIRS = picture(
  960,
  600,
  `<defs>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1">${stops([0, "#1c5fa8"], [1, "#8cc3e8"])}</linearGradient>
    <linearGradient id="l" x1="0" y1="0" x2="1" y2="0">${stops([0, "#fff4e2"], [1, "#f0c9a0"])}</linearGradient>
    <linearGradient id="d" x1="0" y1="0" x2="0" y2="1">${stops([0, "#b0623f"], [1, "#6b3224"])}</linearGradient>
    <linearGradient id="h" x1="0" y1="0" x2="1" y2="0">${stops([0, "#3a1b1d", 0.85], [1, "#3a1b1d", 0.25])}</linearGradient>
    <filter id="p" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2"/><feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0 0.08  0 0.9 0 0 -0.4"/></filter>
  </defs>
  <rect width="960" height="600" fill="url(#s)"/>
  <path d="M0 0H330V600H0z" fill="url(#d)"/><path d="M330 0 470 96V600H330z" fill="#e79a6d"/>
  ${Array.from({ length: 9 }, (_, i) => {
    const y = 560 - i * 52;
    const x = 380 + i * 58;
    return `<path d="M${x} ${y - 52}H960V${y - 12}H${x}z" fill="url(#l)"/><path d="M${x} ${y - 12}H960V${y}H${x}z" fill="#c07a52"/><path d="M${x} ${y - 52}l-40 34v40l40-34z" fill="#a4583a"/>`;
  }).join("")}
  <path d="M330 600V210L760 600z" fill="url(#h)"/>
  <rect x="96" y="150" width="120" height="210" rx="60" fill="#331a1d"/><rect x="110" y="166" width="92" height="194" rx="46" fill="#12101a"/>
  <rect width="960" height="600" filter="url(#p)" opacity=".5"/>`,
);

/** Dunes at the end of the day: one ridge lit, one side in shade, wind on the sand. */
export const DUNES = picture(
  960,
  600,
  `<defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops([0, "#28466e"], [0.6, "#e2a27a"], [1, "#ffdcae"])}</linearGradient>
    <linearGradient id="a" x1="0" y1="0" x2="0" y2="1">${stops([0, "#f4b67c"], [1, "#a8583a"])}</linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">${stops([0, "#5a2a2e"], [1, "#2a1420"])}</linearGradient>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="0">${stops([0, "#ffd29a"], [1, "#c06f43"])}</linearGradient>
    <filter id="w" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.16" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.09  0 0 0 0 0.08  0 1.9 0 0 -0.85"/></filter>
    <clipPath id="k"><path d="M0 330Q240 250 430 262 620 276 960 180V600H0z"/></clipPath>
  </defs>
  <rect width="960" height="600" fill="url(#s)"/><circle cx="196" cy="150" r="44" fill="#fff3d6"/>
  <path d="M0 290Q200 210 380 268 560 300 960 220V600H0z" fill="#c98663"/>
  <path d="M0 330Q240 250 430 262 620 276 960 180V600H0z" fill="url(#a)"/>
  <path d="M430 262Q620 276 960 180V600H700Q560 420 430 262z" fill="url(#b)"/>
  <path d="M0 470Q260 330 520 420 700 480 960 440V600H0z" fill="url(#c)"/>
  <path d="M520 420Q700 480 960 440V600H640Q600 500 520 420z" fill="#4a2228"/>
  <rect width="960" height="600" filter="url(#w)" clip-path="url(#k)" opacity=".7"/>`,
);

/** A person against a wall, lit from the left. `hair`, `skin`, `cloth`, `wall` make another one. */
const portrait = (
  id: string,
  hair: string,
  skin: string,
  cloth: string,
  wall: [string, string],
  style: "short" | "long" | "bun",
) =>
  picture(
    320,
    320,
    `<defs>
      <linearGradient id="w${id}" x1="0" y1="0" x2="1" y2="1">${stops([0, wall[0]], [1, wall[1]])}</linearGradient>
      <radialGradient id="l${id}" cx=".32" cy=".3" r=".85">${stops([0, "#fff", 0.55], [0.4, "#fff", 0.08], [0.62, "#200", 0.12], [1, "#100", 0.62])}</radialGradient>
      <filter id="b${id}"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <rect width="320" height="320" fill="url(#w${id})"/>
    ${style === "long" ? `<path d="M92 150Q84 60 160 54 238 58 232 152 236 236 250 262H72Q90 226 92 150z" fill="${hair}"/>` : ""}
    ${style === "bun" ? `<circle cx="160" cy="46" r="30" fill="${hair}"/>` : ""}
    <path d="M28 330Q34 252 122 236L160 262 200 236Q288 252 294 330z" fill="${cloth}"/>
    <path d="M28 330Q34 252 122 236L160 262 200 236Q288 252 294 330z" fill="url(#l${id})"/>
    <path d="M132 196H190V240Q160 272 132 240z" fill="${skin}"/><path d="M132 206Q160 236 190 206V228Q160 250 132 226z" fill="#200" opacity=".35" filter="url(#b${id})"/>
    <path d="M104 134Q104 78 161 76 218 78 218 136 216 196 184 216 161 230 138 216 106 196 104 134z" fill="${skin}"/>
    <path d="M104 134Q104 78 161 76 218 78 218 136 216 196 184 216 161 230 138 216 106 196 104 134z" fill="url(#l${id})"/>
    <path d="M122 134q13-8 26 0M174 134q13-8 26 0" stroke="#1a1012" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
    <ellipse cx="136" cy="147" rx="7" ry="4.5" fill="#140d10"/><ellipse cx="187" cy="147" rx="7" ry="4.5" fill="#140d10"/>
    <path d="M164 148q8 22 3 28-6 4-12 1" stroke="#200" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>
    <path d="M142 193q19 11 38 0" stroke="#5a1f22" stroke-width="5.5" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M100 142Q92 62 160 58 230 62 222 144 214 108 186 98 146 110 122 100 106 112 100 142z" fill="${hair}"/>
    <path d="M112 88Q134 66 166 68" stroke="#fff" stroke-width="7" fill="none" opacity=".22" filter="url(#b${id})" stroke-linecap="round"/>`,
  );

export const PEOPLE = {
  camille: portrait("a", "#2a1a18", "#e3b08d", "#2f5d62", ["#f1dfc8", "#b98f74"], "long"),
  idris: portrait("b", "#15100f", "#8a5a3e", "#e8dcc6", ["#9fb7c9", "#4d6579"], "short"),
  yuna: portrait("c", "#1c1718", "#f0c8a8", "#b5483a", ["#dfe5da", "#8fa08c"], "bun"),
  marcus: portrait("d", "#b9874f", "#edc3a4", "#23304a", ["#c9c4d6", "#7a7391"], "short"),
  ines: portrait("e", "#6b2f1c", "#d9a283", "#d9b13b", ["#e9c9bd", "#a35f55"], "long"),
} as const;
