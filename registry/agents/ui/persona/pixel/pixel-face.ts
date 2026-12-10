// Copied from Myne (packages/ui/src/lib/persona/face.ts), Leo's own code.
import type { PersonaPart as PersonaPartId } from "../types";

import { blinking, type Frame, type PixelMood, talk } from "./pixel-frame";
import { Role, type RoleMap, type Rows, WHITE } from "./pixel-raster";

/* ── face plate ───────────────────────────────────────────────────────── */

/** Where the eyes and mouth sit on each plate, and in which colour. */
export function faceLayout(face: PersonaPartId<"face">, fy: number) {
  const glowing = face === "visor" || face === "screen" || face === "band";
  return {
    ey: face === "band" ? fy : fy - 1,
    my: face === "visor" ? fy + 7 : face === "band" ? fy + 6 : face === "screen" ? fy + 4 : fy + 5,
    eyeRole: glowing ? Role.Eye : Role.Ink,
    mouthRole: face === "screen" ? Role.Eye : Role.Ink,
  } as const;
}

export const PLATES: Record<PersonaPartId<"face">, (f: Frame) => void> = {
  none: () => {},
  visor: ({ r, cx, fy, fw }) => {
    const hw = fw >> 1;
    for (let y = fy - 4; y <= fy + 3; y += 1) {
      for (let x = cx - hw; x <= cx + hw; x += 1) {
        const corner = (x === cx - hw || x === cx + hw) && (y === fy - 4 || y === fy + 3);
        if (!corner) r.put(x, y, Role.Ink);
      }
    }
    r.put(cx - hw + 2, fy - 3, Role.MetalLight);
    r.put(cx - hw + 3, fy - 3, Role.MetalLight);
  },
  screen: ({ r, cx, fy, fw }) => {
    const hw = fw >> 1;
    for (let y = fy - 5; y <= fy + 7; y += 1) {
      for (let x = cx - hw; x <= cx + hw; x += 1) {
        const ex = Math.min(x - (cx - hw), cx + hw - x);
        const ey = Math.min(y - (fy - 5), fy + 7 - y);
        if (ex + ey >= 2) r.put(x, y, Role.Ink);
      }
    }
    // Faint scanlines, sparse enough to stay behind the eyes.
    for (let y = fy - 4; y <= fy + 6; y += 2) {
      for (let x = cx - hw + 1; x < cx + hw; x += 1)
        if (r.get(x, y) === Role.Ink && r.th(x, y) < 0.12) r.put(x, y, Role.EyeDark);
    }
  },
  band: (f) => {
    const hw = f.fw >> 1;
    for (let y = f.fy - 2; y <= f.fy + 2; y += 1) {
      for (let x = f.cx - hw - 3; x <= f.cx + hw + 3; x += 1) if (f.inBody(x, y)) f.r.put(x, y, Role.Ink);
    }
  },
  mask: ({ r, cx, fy, fw }) => {
    const hw = fw >> 1;
    for (let y = fy - 7; y <= fy + 9; y += 1) {
      for (let x = cx - hw; x <= cx + hw; x += 1) {
        const dx = (x - cx) / hw;
        const dy = (y - (fy + 1)) / 8;
        const d = dx * dx + dy * dy;
        if (d <= 1) r.put(x, y, r.dith(x, y, 0.95 - dx * 0.3 - dy * 0.3 - (d > 0.75 ? 0.3 : 0), WHITE));
      }
    }
  },
};

/* ── eyes ─────────────────────────────────────────────────────────────── */

interface EyeDef {
  readonly rows: Rows;
  /** Gains a row while listening (wide-eyed). */
  readonly grow?: true;
  /** Already closed-looking: never blinks. */
  readonly noBlink?: true;
  /** Right eye is the left one mirrored (slanted shapes). */
  readonly mirror?: true;
  /** One centred eye instead of a pair. */
  readonly single?: true;
  /** Single eye that sweeps across the face. */
  readonly scan?: true;
}

export const EYES: Record<PersonaPartId<"eyes">, EyeDef> = {
  dots: { rows: ["##", "##"], grow: true },
  wide: { rows: [".####.", "#w####", "######", ".####."], grow: true },
  visor: { rows: ["w###", "####"] },
  tall: { rows: ["##", "##", "##", "##"] },
  round: { rows: [".##.", "#w##", "####", ".##."], grow: true },
  big: { rows: [".###.", "#w###", "##w##", "#####", ".###."] },
  line: { rows: ["####"], noBlink: true },
  sleepy: { rows: ["####", ".##."], noBlink: true },
  happy: { rows: [".##.", "#..#"], noBlink: true },
  x: { rows: ["#.#", ".#.", "#.#"], noBlink: true },
  heart: { rows: ["##.##", "#####", ".###.", "..#.."], noBlink: true },
  star: { rows: ["..#..", ".###.", "#####", ".#.#."] },
  angry: { rows: ["#...", "###.", "####"], mirror: true },
  sad: { rows: ["...#", ".###", "####"], mirror: true },
  spiral: {
    rows: ["####", "#..#", "#.##", "#..."],
    mirror: true,
    noBlink: true,
  },
  dollar: { rows: [".###", "##..", ".##.", "..##", "###."], noBlink: true },
  cyclops: {
    rows: [".####.", "######", "##ww##", "######", ".####."],
    single: true,
  },
  scan: { rows: ["####", "####"], single: true, scan: true },
};

/* ── moods ────────────────────────────────────────────────────────────── */

interface MoodDef {
  readonly eyes?: Rows;
  /** Right eye when it differs from the left (a raised brow, a wink…). */
  readonly eyesRight?: Rows;
  readonly mirror?: true;
  readonly eyeRole?: Role;
  readonly mouth?: Rows;
  /** Body motion: bounce height, a periodic jump, sinking, a tremble. */
  readonly hop?: number;
  readonly jump?: true;
  readonly sink?: number;
  readonly shake?: number;
  /** Plays everything at half speed. */
  readonly slow?: true;
}

export const MOODS: Record<PixelMood, MoodDef> = {
  neutral: {},
  happy: {
    eyes: [".##.", "#..#"],
    mouth: ["#.....#", ".#####.", "..###.."],
    hop: 2,
  },
  proud: { eyes: ["####", ".##."], mouth: ["#....#", ".####."] },
  love: {
    eyes: ["##.##", "#####", ".###.", "..#.."],
    eyeRole: Role.Pink,
    mouth: ["#....#", ".####."],
  },
  surprised: {
    eyes: [".##.", "####", "####", ".##."],
    mouth: [".##.", "#..#", "#..#", ".##."],
    jump: true,
  },
  sad: {
    eyes: ["...#", ".###", "####"],
    mirror: true,
    mouth: [".####.", "#....#"],
    sink: 1,
  },
  confused: {
    eyes: ["##", "##"],
    eyesRight: ["#.#", "###", "#.#"],
    mouth: ["#.#.#.#", ".#.#.#."],
  },
  error: { eyes: ["#.#", ".#.", "#.#"], mouth: ["######"], shake: 1 },
  angry: {
    eyes: ["#...", "###.", "####"],
    mirror: true,
    mouth: ["######", "#wwww#", "######"],
    shake: 0.5,
  },
  sleepy: {
    eyes: ["####"],
    mouth: [".##.", "#..#", ".##."],
    sink: 1,
    slow: true,
  },
  yum: { eyes: [".##.", "#..#"], hop: 1 },
};

const HAPPY_EYED: ReadonlySet<PixelMood> = new Set(["sleepy", "happy", "error", "yum"]);

export function drawEyes(f: Frame): void {
  const { r, cx, ey, sep, t, state, mood } = f;
  const m = MOODS[mood];
  if (m.eyes) {
    const role = m.eyeRole ?? f.eyeRole;
    const closed = blinking(t, 0.4) && !HAPPY_EYED.has(mood);
    const left = closed ? ["#".repeat(m.eyes[0]?.length ?? 2)] : m.eyes;
    const right = closed ? left : (m.eyesRight ?? m.eyes);
    const map: RoleMap = { "#": role, w: Role.White };
    r.sprite(cx - sep, ey, left, map);
    r.sprite(cx + sep, ey, right, map, m.mirror ? { flip: true } : {});
    return;
  }

  const def = EYES[f.look.eyes];
  const map: RoleMap = { "#": f.eyeRole, w: Role.White };
  const closed = blinking(t, 0.4) && state !== "speak";
  let lx = 0;
  let ly = 0;
  if (state === "think") {
    lx = 1;
    ly = -1;
  } else if (state === "type") {
    ly = 1;
  } else if (state === "idle") {
    const glance = Math.sin(t * 0.45);
    lx = glance > 0.8 ? 1 : glance < -0.8 ? -1 : 0;
  }

  if (def.single) {
    if (def.scan) {
      const x = cx + Math.round(Math.sin(t * (state === "think" ? 5 : 2)) * f.fw * 0.32);
      r.sprite(x, ey, def.rows, map);
      return;
    }
    r.sprite(cx + lx, ey + ly, closed ? ["######"] : def.rows, map);
    return;
  }

  let rows: Rows = def.rows;
  if (closed && !def.noBlink) rows = ["#".repeat(rows[0]?.length ?? 2)];
  else if (state === "listen" && def.grow) rows = [(rows[0] ?? "").replace(/w/g, "#"), ...rows];
  r.sprite(cx - sep + lx, ey + ly, rows, map);
  r.sprite(cx + sep + lx, ey + ly, rows, map, def.mirror ? { flip: true } : {});
}

/* ── mouths ───────────────────────────────────────────────────────────── */

interface MouthDef {
  readonly rows: Rows | null;
  /** Talks as an equaliser instead of opening. */
  readonly grill?: true;
  readonly mustache?: true;
}

export const MOUTHS: Record<PersonaPartId<"mouth">, MouthDef> = {
  none: { rows: null },
  smile: { rows: ["#....#", ".####."] },
  small: { rows: ["#..#", ".##."] },
  flat: { rows: ["####"] },
  o: { rows: [".##.", "#..#", ".##."] },
  grin: { rows: ["######", ".####."] },
  teeth: { rows: ["######", "#wwww#", "######"] },
  cat: { rows: ["#..#..#", ".##.##."] },
  fang: { rows: ["#.....#", ".#####.", ".w...w."] },
  grill: { rows: ["#.#.#.#", "#.#.#.#"], grill: true },
  zigzag: { rows: ["#.#.#.#", ".#.#.#."] },
  tongue: { rows: ["#....#", ".####.", "..pp.."] },
  mustache: { rows: [".##..##.", "########", "#......#"], mustache: true },
  pout: { rows: [".##.", "####"] },
};

export function drawMouth(f: Frame): void {
  const { r, cx, my, t, state, mood } = f;
  const role = f.mouthRole;
  const map: RoleMap = { "#": role, w: Role.White, p: Role.Pink };
  const def = MOUTHS[f.look.mouth];
  const moodMouth = MOODS[mood].mouth;

  if (state === "eat") {
    r.sprite(cx, my, Math.floor(t * 7) % 2 ? [".##.", "#pp#", ".##."] : ["#..#", ".##."], map);
    return;
  }

  if (state === "speak" && def.rows) {
    const open = talk(t);
    if (def.grill) {
      for (let i = 0; i < 4; i += 1) {
        const h = 1 + Math.round(Math.abs(Math.sin(t * 12 + i * 1.7)) * 3);
        for (let j = 0; j < h; j += 1) r.put(cx - 3 + i * 2, my + 1 - j, role);
      }
      return;
    }
    if (def.mustache) {
      r.sprite(cx, my - 1 + (open > 0.5 ? -1 : 0), def.rows.slice(0, 2), map);
      if (open > 0.35) r.rect(cx - 1, my + 1, 3, 1 + Math.round(open), role);
      return;
    }
    if (open > 0.4) {
      const w = Math.max(3, (def.rows[0]?.length ?? 4) - 2);
      const h = 1 + Math.round(open * 2.2);
      for (let j = 0; j <= h; j += 1) {
        for (let i = 0; i < w; i += 1) {
          if (j === h && (i === 0 || i === w - 1)) continue;
          const inner = j > 0 && j < h && i > 0 && i < w - 1 && role === Role.Ink;
          r.put(cx - Math.floor(w / 2) + i, my - 1 + j, inner ? Role.Pink : role);
        }
      }
      return;
    }
  }
  if (moodMouth && state !== "speak") {
    r.sprite(cx, my, moodMouth, map);
    return;
  }
  if (!def.rows) return;
  if (state === "listen" && mood === "neutral" && !def.mustache && !def.grill) {
    r.sprite(cx, my, [".##.", "#..#", ".##."], map);
    return;
  }
  r.sprite(cx, my, def.rows, map);
}

/* ── face accessories ─────────────────────────────────────────────────── */

export const FACE_ACCESSORIES: Record<PersonaPartId<"faceAcc">, (f: Frame) => void> = {
  none: () => {},
  glasses: ({ r, cx, ey, sep, eyeRole }) => {
    const frame = eyeRole === Role.Eye ? Role.MetalLight : Role.Ink;
    for (const s of [-1, 1]) r.ring(cx + s * sep, ey, 3.2, 3.2, frame);
    r.line(cx - sep + 3, ey - 1, cx + sep - 3, ey - 1, frame);
  },
  sunglasses: ({ r, cx, ey, sep }) => {
    for (const s of [-1, 1]) {
      r.rect(cx + s * sep - 3, ey - 2, 7, 4, Role.Ink);
      r.put(cx + s * sep - 2, ey - 1, Role.White);
    }
    r.line(cx - sep + 3, ey - 2, cx + sep - 3, ey - 2, Role.Ink);
  },
  goggles: ({ r, cx, ey, sep, side }) => {
    for (const s of [-1, 1]) r.ring(cx + s * sep, ey, 3.6, 3.2, Role.SecDark);
    r.line(cx - side, ey, cx - sep - 4, ey, Role.SecDark);
    r.line(cx + sep + 4, ey, cx + side, ey, Role.SecDark);
  },
  monocle: ({ r, cx, ey, sep }) => {
    r.ring(cx + sep, ey, 3.4, 3.4, Role.Gold);
    for (let k = 0; k < 6; k += 1) r.put(cx + sep + 3 + (k >> 1), ey + 3 + k, k % 2 ? Role.GoldDark : Role.Gold);
  },
  eyepatch: ({ r, cx, ey, sep, side }) => {
    r.rect(cx - sep - 3, ey - 2, 6, 5, Role.Ink);
    r.line(cx - sep + 2, ey - 2, cx + side - 2, ey - 8, Role.Ink);
    r.line(cx - sep - 3, ey - 1, cx - side + 1, ey - 3, Role.Ink);
  },
  blush: ({ r, cx, ey, sep }) => {
    for (const s of [-1, 1]) {
      const x = cx + s * (sep + 3) - (s < 0 ? 1 : 0);
      if (r.get(x, ey + 3) === Role.Ink) continue;
      r.put(x, ey + 3, Role.Pink);
      r.put(x + 1, ey + 3, Role.Pink);
    }
  },
  freckles: ({ r, cx, ey, sep }) => {
    for (const s of [-1, 1])
      for (const [ox, oy] of [
        [2, 3],
        [4, 4],
        [3, 5],
      ] as const)
        r.put(cx + s * (sep + ox - 1), ey + oy, Role.BodyDark);
  },
  bandaid: ({ r, cx, ey, sep }) => {
    const x = cx + sep + 3;
    const y = ey + 4;
    r.sprite(x, y, ["#.##", "####", "##.#"], { "#": Role.White });
    r.put(x, y, Role.Pink);
  },
};

/* ── mood effects ─────────────────────────────────────────────────────── */

const GLYPH = {
  bang: ["#", "#", "#", ".", "#"],
  question: ["###", "..#", ".##", "...", ".#."],
  zed: ["####", "..#.", ".#..", "####"],
  heart: ["#.#", "###", ".#."],
  plus: [".#.", "###", ".#."],
} as const satisfies Record<string, Rows>;

export function drawMoodFx(f: Frame): void {
  const { r, cx, t, side, top, mood } = f;
  const hx = cx + side + 3;
  switch (mood) {
    case "happy":
    case "proud": {
      const off = Math.floor(t * 3) % 3;
      const spots = [
        [-side - 3, -2],
        [side + 3, -6],
        [side + 6, 4],
      ] as const;
      spots.forEach(([ox, oy], i) => {
        if (i !== off) r.sprite(cx + ox, f.fy + oy, GLYPH.plus, { "#": Role.Gold });
      });
      return;
    }
    case "love":
      for (let i = 0; i < 3; i += 1) {
        const phase = (t * 0.8 + i / 3) % 1;
        r.sprite(
          cx + (i - 1) * 9 + Math.round(Math.sin(t * 3 + i) * 1.5),
          top - 2 - Math.round(phase * 12),
          GLYPH.heart,
          { "#": Role.Pink },
        );
      }
      return;
    case "surprised":
      r.sprite(hx, top + 1, GLYPH.bang, { "#": Role.Gold });
      return;
    case "confused":
      r.sprite(hx, top + 1, GLYPH.question, { "#": Role.Body });
      r.sprite(cx - side + 1, f.fy - 3 + (Math.floor(t * 4) % 6), [".#", "##", "##"], { "#": Role.Blue });
      return;
    case "sad": {
      const drop = Math.floor(t * 8) % 7;
      r.put(cx - f.sep, f.ey + 2 + drop, Role.Blue);
      r.put(cx - f.sep, f.ey + 3 + drop, Role.Blue);
      return;
    }
    case "error":
      for (let i = 0; i < 4; i += 1) {
        const a = t * 7 + i * 1.9;
        r.put(
          cx + Math.round(Math.cos(a) * (side + 3)),
          top + 3 + Math.round(Math.sin(a * 1.3) * 3),
          i % 2 ? Role.Flame : Role.FlameLight,
        );
      }
      r.sprite(hx, top + 1, GLYPH.bang, { "#": Role.Red });
      return;
    case "angry": {
      r.sprite(cx + side - 3, top + 3, ["#.#", "...", "#.#"], {
        "#": Role.Red,
      });
      const rise = Math.floor(t * 5) % 4;
      for (const s of [-1, 1]) {
        r.put(cx + s * (side + 2), top + 2 - rise, Role.MetalLight);
        r.put(cx + s * (side + 3), top + 1 - rise, Role.MetalLight);
      }
      return;
    }
    case "sleepy":
      for (let i = 0; i < 3; i += 1) {
        const phase = (t * 0.35 + i / 3) % 1;
        if (phase < 0.9)
          r.sprite(hx + Math.round(phase * 6), top + 2 - Math.round(phase * 14), GLYPH.zed, { "#": Role.Body });
      }
      return;
    case "neutral":
    case "yum":
      return;
  }
}
