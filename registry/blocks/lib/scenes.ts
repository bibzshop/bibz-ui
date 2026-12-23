/**
 * Scenes — six landscapes drawn in code, for the screens that need a picture before you have one:
 * a landing page, a sign-in, an error. Each is an image URL (an SVG) for `picture`, so a page in dots
 * shows it in dots and a glass card bends it. No file, no request.
 *
 *   <Picture src={SCENES.valley} alt="" ratio={16 / 9} />
 *
 * `valley` a river at first light, its sky pale enough to fade into a light page, and `dusk`, the same
 * after sunset, for a dark one · `cabin` a lit window at night
 * · `balloon` leaving at sunrise · `lighthouse` its beam over the sea · `trail` a path over snow, in the fog.
 * The subject stands near the middle: a wide crop and a tall one both keep it.
 */
const W = 1600;
const H = 1000;

type Stop = readonly [at: number, color: string, opacity?: number];

const gradient = (id: string, stops: readonly Stop[], across = false) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops
    .map(([at, color, opacity = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join("")}</linearGradient>`;
const glow = (id: string, color: string) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}"/><stop offset=".18" stop-color="${color}" stop-opacity=".62"/><stop offset=".5" stop-color="${color}" stop-opacity=".18"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

/** The height of a range at `x`: a few waves, and the broken edge of rock on top. */
const height = (seed: number, x: number, rough: number) => {
  const t = x / W;
  const wave =
    Math.sin(t * 5.1 + seed * 1.7) * 0.5 +
    Math.sin(t * 11.3 + seed * 3.1) * 0.27 +
    Math.sin(t * 23.7 + seed * 5.3) * 0.13;
  const saw = Math.abs(((t * (7 + (seed % 3)) + seed * 0.37) % 1) - 0.5) * 2;
  return wave + (saw - 0.5) * rough + Math.sin(t * 71 + seed * 9) * 0.05 * (1 + rough);
};
const ridge = (seed: number, base: number, rise: number, fill: string, rough = 0.4) => {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 16) d += `L${x} ${Math.round(base - height(seed, x, rough) * rise)}`;
  return `<path d="${d}L${W} ${H}z" fill="${fill}"/>`;
};

/** Firs along a slope. `at` gives the ground under each. */
const firs = (from: number, to: number, step: number, size: number, fill: string, at: (x: number) => number) => {
  let d = "";
  // The undergrowth: big trees standing close would let the light through at their feet.
  if (size > 200)
    d += `M${from} ${Math.round(at(from) + 8)}v${-size * 0.24}H${to - step * 0.8}V${Math.round(at(to) + 8)}z`;
  for (let x = from, i = 0; x < to; x += step * (0.7 + ((i * 7) % 5) / 8), i++) {
    const h = size * (0.65 + ((i * 11) % 7) / 10);
    const y = at(x) + 8;
    for (let k = 0; k < 4; k++) {
      const top = y - h + (h * k) / 4.6;
      const w = h * (0.07 + k * 0.055);
      d += `M${Math.round(x)} ${Math.round(top)}l${Math.round(w)} ${Math.round(h * 0.33)}h${Math.round(-w * 2)}z`;
    }
  }
  return `<path d="${d}" fill="${fill}"/>`;
};

const MIST =
  '<filter id="m" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="34 14"/></filter>';
const mist = (y: number, color: string, opacity: number) =>
  `<ellipse cx="800" cy="${y}" rx="1050" ry="34" fill="${color}" opacity="${opacity}" filter="url(#m)"/>`;
const WATER =
  '<filter id="r" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .05 0 0 0 0 .08 0 0 0 0 .16 0 2.6 0 0 -1.1"/></filter>';
/** Film grain, so that a flat sky has a surface. */
const GRAIN =
  '<filter id="n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 .5 0 0 -.17"/></filter>';

const scene = (defs: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${defs}${MIST}${GRAIN}</defs>${body}<rect width="${W}" height="${H}" filter="url(#n)" opacity=".35"/></svg>`,
  )}`;

/** One valley at two hours: `sky` (4), `water` (3), sun, haze, ridges from far to near (4), banks (2), firs (3). */
const DAWN =
  "#e9eef4 #cfd9e6 #f3c9a8 #ffdfb4 #ffe2b8 #8fa3b8 #22384d #fffdf3 #ffe9cd #b3bccd #8c9ab3 #657794 #435673 #1f3040 #182736 #14222f #0f1b27 #0a141e";
const DUSK =
  "#070a14 #141d35 #6b4a5c #d98a5f #d08a63 #33405c #080d18 #ffd9a0 #c98a74 #4a5274 #343d5e #232c4a #161d35 #0b111f #090e1a #080c17 #060a13 #04070d";
const valley = (hour: string) => {
  const c = hour.split(" ");
  return scene(
    gradient("s", [
      [0, c[0] ?? ""],
      [0.3, c[1] ?? ""],
      [0.52, c[2] ?? ""],
      [0.62, c[3] ?? ""],
    ]) +
      gradient("w", [
        [0, c[4] ?? ""],
        [0.4, c[5] ?? ""],
        [1, c[6] ?? ""],
      ]) +
      glow("g", c[7] ?? "") +
      WATER,
    `<rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="930" cy="520" r="420" fill="url(#g)"/><circle cx="930" cy="520" r="34" fill="${c[7]}"/>
    ${ridge(2, 500, 120, c[9] ?? "", 0.7)}${mist(560, c[8] ?? "", 0.7)}
    ${ridge(5, 570, 110, c[10] ?? "", 0.6)}${mist(626, c[8] ?? "", 0.55)}
    ${ridge(8, 640, 90, c[11] ?? "")}${mist(690, c[8] ?? "", 0.4)}
    ${ridge(11, 700, 70, c[12] ?? "", 0.3)}
    <rect y="736" width="${W}" height="264" fill="url(#w)"/><rect y="736" width="${W}" height="264" filter="url(#r)" opacity=".55"/>
    <path d="M880 738h100l70 262H800z" fill="${c[4]}" opacity=".55" filter="url(#m)"/>
    <path d="M0 720Q240 716 420 768 560 806 640 830 420 880 300 1000H0z" fill="${c[13]}"/><path d="M1600 700Q1400 716 1260 760 1130 800 1100 836 1290 880 1380 1000H1600z" fill="${c[14]}"/>
    ${firs(-10, 520, 34, 150, c[15] ?? "", (x) => 742 + x * 0.12)}${firs(1190, 1620, 32, 176, c[16] ?? "", (x) => 812 - (x - 1190) * 0.2)}
    ${firs(-20, 300, 46, 250, c[17] ?? "", () => 960)}${firs(1390, 1640, 50, 280, c[17] ?? "", () => 980)}`,
  );
};

const cabin = () => {
  let stars = "";
  for (let i = 0; i < 90; i++) {
    const x = (i * 397) % W;
    const y = (i * 211 + (i % 7) * 31) % 470;
    stars += `<circle cx="${x}" cy="${y}" r="${1 + ((i * 5) % 7) / 3}" opacity="${0.35 + ((i * 3) % 6) / 9}"/>`;
  }
  return scene(
    gradient("s", [
      [0, "#0c1730"],
      [0.45, "#223a63"],
      [0.7, "#6d86a8"],
    ]) +
      gradient("f", [
        [0, "#a9bbd2"],
        [1, "#3b4f70"],
      ]) +
      glow("g", "#dfeaff") +
      glow("l", "#ffcf7d"),
    `<rect width="${W}" height="${H}" fill="url(#s)"/><g fill="#fff">${stars}</g>
    <circle cx="1010" cy="210" r="260" fill="url(#g)" opacity=".7"/><circle cx="1010" cy="210" r="58" fill="#f7f9ff"/><circle cx="992" cy="198" r="10" fill="#d3dced"/><circle cx="1026" cy="228" r="14" fill="#d3dced"/>
    ${ridge(3, 520, 170, "#5a7196", 1.1)}${mist(640, "#c6d5e8", 0.55)}${ridge(7, 640, 90, "#34496d", 0.5)}${mist(716, "#b7c8df", 0.5)}
    ${firs(-20, 1620, 30, 170, "#16253f", (x) => 760 + Math.sin(x / 210) * 16)}
    <path d="M0 780Q380 730 800 772 1220 812 1600 760V${H}H0z" fill="url(#f)"/>
    <circle cx="800" cy="776" r="250" fill="url(#l)" opacity=".85"/>
    <path d="M672 700 800 606 928 700v118H672z" fill="#1b1a24"/><path d="M650 712 800 596 950 712 936 726 800 622 664 726z" fill="#e6eefb"/><path d="M866 610h28v52l-28-22z" fill="#1b1a24"/>
    <rect x="716" y="712" width="62" height="54" fill="#ffd98c"/><path d="M745 712h4v54h-4zM716 737h62v4h-62z" fill="#1b1a24"/><rect x="826" y="708" width="52" height="110" fill="#ffc264"/>
    <path d="M826 818h52l70 182H770z" fill="#ffdc9a" opacity=".42" filter="url(#m)"/><path d="M838 822q-30 60 4 100t-26 88" stroke="#eaf1fb" stroke-width="20" fill="none" opacity=".5"/>
    ${firs(120, 560, 74, 330, "#0a1426", (x) => 900 + (x % 60))}${firs(1090, 1560, 78, 360, "#0a1426", (x) => 900 + (x % 70))}`,
  );
};

const balloon = () => {
  let gores = "";
  for (const [i, r] of [150, 96, 34].entries())
    gores += `<ellipse cx="800" cy="330" rx="${r}" ry="170" fill="${["#c7452f", "#f6e7cf", "#c7452f"][i]}"/>`;
  return scene(
    gradient("s", [
      [0, "#5b86ad"],
      [0.4, "#b9cbd2"],
      [0.62, "#ffd8a6"],
      [0.75, "#ffb877"],
    ]) +
      gradient(
        "v",
        [
          [0, "#fff", 0.5],
          [0.45, "#fff", 0],
          [1, "#3a0f12", 0.55],
        ],
        true,
      ) +
      glow("g", "#fff0c9"),
    `<rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="520" cy="690" r="470" fill="url(#g)"/><circle cx="520" cy="690" r="40" fill="#fffdf2"/>
    ${mist(250, "#fff", 0.35)}${mist(470, "#fff3e2", 0.5)}
    ${ridge(4, 720, 80, "#c39a8c", 0.7)}${mist(772, "#ffe2bf", 0.7)}${ridge(9, 790, 70, "#8d6a6d", 0.5)}${mist(838, "#ffd6ad", 0.6)}${ridge(12, 860, 56, "#54424f", 0.4)}${mist(906, "#f3bd98", 0.4)}${ridge(6, 940, 40, "#2b2733", 0.3)}
    ${gores}<ellipse cx="800" cy="330" rx="150" ry="170" fill="url(#v)"/><path d="M692 448Q800 520 908 448L838 552H762z" fill="#8c2c22"/>
    <path d="M764 552 776 604M836 552 824 604" stroke="#2b1a18" stroke-width="4"/><rect x="768" y="604" width="64" height="44" rx="7" fill="#5a3420"/><path d="M768 612h64v8h-64z" fill="#c58d57"/>
    <g transform="translate(1100 470) scale(.3)"><ellipse rx="150" ry="170" fill="#33566f"/><ellipse rx="70" ry="170" fill="#e9e2d2"/><path d="M-108 118Q0 190 108 118L38 222H-38z" fill="#23404f"/><rect x="-32" y="274" width="64" height="44" fill="#3a2a20"/></g>
    <path d="M450 300q18-16 34 0 16-16 34 0M538 344q12-11 24 0 12-11 24 0" stroke="#23303b" stroke-width="5" fill="none"/>`,
  );
};

const lighthouse = () =>
  scene(
    gradient("s", [
      [0, "#101c33"],
      [0.5, "#31557a"],
      [0.66, "#a9b8b8"],
    ]) +
      gradient("w", [
        [0, "#6f8b9c"],
        [0.4, "#25455f"],
        [1, "#0b1a2a"],
      ]) +
      gradient(
        "b",
        [
          [0, "#fff3c9", 0],
          [1, "#fff3c9", 0.85],
        ],
        true,
      ) +
      gradient(
        "c",
        [
          [0, "#fff3c9", 0.85],
          [1, "#fff3c9", 0],
        ],
        true,
      ) +
      gradient(
        "t",
        [
          [0, "#fdf8ee"],
          [0.55, "#cfd2d3"],
          [1, "#5f6f7d"],
        ],
        true,
      ) +
      glow("g", "#fff2c4") +
      WATER,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>${mist(520, "#cfd8d6", 0.5)}
    <path d="M800 296 0 120V420z" fill="url(#b)"/><path d="M800 296 1600 90V330z" fill="url(#c)" opacity=".7"/>
    <rect y="640" width="${W}" height="360" fill="url(#w)"/><rect y="640" width="${W}" height="360" filter="url(#r)" opacity=".8"/>
    <path d="M740 640h120l110 360H640z" fill="#ffe9b0" opacity=".3" filter="url(#m)"/>
    <path d="M420 700Q520 640 640 650 700 596 800 600 900 596 960 640 1080 640 1180 706 1010 760 800 756 560 760 420 700z" fill="#131c28"/><path d="M470 700Q560 654 650 662 710 612 800 612 860 612 910 640 800 650 720 690 600 724 470 700z" fill="#36485a"/>
    <path d="M756 340h88l24 276H732z" fill="url(#t)"/><path d="M749 420h102l6 62H743zM737 552h126l5 64H732z" fill="#b13b2b"/><path d="M749 420h102l6 62H743zM737 552h126l5 64H732z" fill="url(#t)" opacity=".18"/>
    <rect x="740" y="326" width="120" height="16" rx="3" fill="#16202c"/><rect x="766" y="270" width="68" height="56" fill="#ffefb4"/><path d="M766 270h5v56h-5zM797 270h5v56h-5zM829 270h5v56h-5z" fill="#16202c"/><path d="M754 272 800 226 846 272z" fill="#b13b2b"/><rect x="797" y="204" width="6" height="26" fill="#16202c"/>
    <circle cx="800" cy="298" r="190" fill="url(#g)"/><rect x="788" y="500" width="24" height="34" rx="12" fill="#26323e"/>
    <g transform="translate(372 384) scale(.62)"><path d="M1160 742q70 22 150 0l-18 22h-112z" fill="#0b1420"/><path d="M1230 740v-96l62 84z" fill="#e6e3d8"/></g>
    <path d="M470 190q14-13 28 0 14-13 28 0M1090 150q12-11 24 0 12-11 24 0" stroke="#dfe6e8" stroke-width="4" fill="none" opacity=".8"/>`,
  );

const trail = () =>
  scene(
    gradient("s", [
      [0, "#aebccb"],
      [0.5, "#dfe4e6"],
      [0.7, "#f4ede2"],
    ]) +
      gradient("f", [
        [0, "#eef1f3"],
        [1, "#a9b8c6"],
      ]) +
      gradient("p", [
        [0, "#8b97a5"],
        [1, "#4b5a6b"],
      ]),
    `<rect width="${W}" height="${H}" fill="url(#s)"/>${ridge(6, 430, 130, "#c3ccd5", 1)}${mist(540, "#fff", 0.8)}${ridge(10, 560, 80, "#a3b0bd", 0.5)}${mist(630, "#fff", 0.75)}
    ${firs(40, 1600, 52, 120, "#7d8b99", (x) => 660 + Math.sin(x / 190) * 14)}${mist(676, "#fff", 0.7)}
    <path d="M0 700Q360 640 780 676 1240 712 1600 650V${H}H0z" fill="url(#f)"/>
    <path d="M826 680Q760 706 848 736 960 776 760 826 520 884 620 ${H}H900Q800 900 930 846 1080 780 926 730 846 704 852 680z" fill="url(#p)" opacity=".62"/>
    <path d="M1012 560h16v276h-16z" fill="#33291f"/><path d="M1012 590h150l34 30-34 30h-150z" fill="#5a4632"/><path d="M1028 672H890l-32 28 32 28h138z" fill="#46362a"/><path d="M1006 552h28v12h-28zM1012 586h150v8h-150zM890 668h138v8H890z" fill="#f7f9fa"/>
    ${firs(-20, 460, 96, 420, "#2c3946", (x) => 930 + (x % 50))}${firs(1290, 1640, 104, 470, "#25313d", (x) => 960 + (x % 40))}
    <path d="M610 520q14-13 28 0 14-13 28 0" stroke="#4b5866" stroke-width="4" fill="none"/>`,
  );

export type SceneId = "valley" | "dusk" | "cabin" | "balloon" | "lighthouse" | "trail";

export const SCENES: Readonly<Record<SceneId, string>> = {
  valley: /* @__PURE__ */ valley(DAWN),
  dusk: /* @__PURE__ */ valley(DUSK),
  cabin: /* @__PURE__ */ cabin(),
  balloon: /* @__PURE__ */ balloon(),
  lighthouse: /* @__PURE__ */ lighthouse(),
  trail: /* @__PURE__ */ trail(),
};
