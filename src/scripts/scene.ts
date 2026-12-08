import type { Scene } from '../data/journey';

// Pixel-art roadside scenery, drawn on a low-resolution canvas behind the signs.
// Each stop names a reusable scene theme; nothing here knows about specific jobs.
// Geometry is in "design units" (a ~820px-tall viewport), multiplied by `s` at draw time.

type RGB = [number, number, number];

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const rgb = (c: RGB, a = 1) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${a})`;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

// Geometry, as fractions of the viewport height. The CSS in index.astro uses the same numbers.
export const HORIZON = 0.7;
export const ROAD_TOP = 0.76;

// Time of day across the whole career: dawn in León, golden hour at the next stop.
const SKY = [
  { top: '#2e3a6b', bottom: '#f2a88a', sun: '#ffd9a8' },
  { top: '#4f7fc6', bottom: '#f3d3b0', sun: '#ffe8c2' },
  { top: '#3f83d6', bottom: '#c4e1f4', sun: '#fff6dd' },
  { top: '#477cc2', bottom: '#e9ddb8', sun: '#ffe9b0' },
  { top: '#3b4c8c', bottom: '#f5b565', sun: '#ffd27a' },
].map((k) => ({ top: hex(k.top), bottom: hex(k.bottom), sun: hex(k.sun) }));

const FAR_BASE = hex('#56636e');
const MID_BASE = hex('#2c373d');
const WATER = hex('#2e6f8e');
const ASPHALT = hex('#3a3d40');

type Kind =
  | 'none' | 'block' | 'dome' | 'bell' | 'tree' | 'factory' | 'stack' | 'agave' | 'mesa'
  | 'yucca' | 'scrub' | 'tower' | 'brownstone' | 'crane' | 'container' | 'condo' | 'palm'
  | 'house' | 'pine' | 'shed' | 'post' | 'arcade' | 'newsstand';

interface Maker {
  k: Kind;
  w: [number, number];
  h: [number, number];
  gap: [number, number];
  weight?: number;
}
interface LayerSpec {
  period: number;
  ridge?: { base: number; amp: number };
  water?: number;
  makers?: Maker[];
  rail?: boolean;
}
interface ThemeSpec {
  far: LayerSpec;
  mid: LayerSpec;
  ground: string;
  vehicle: Vehicle;
  /** Animated weather: drive.ts keeps a frame loop running only while one of these is on screen. */
  weather?: Weather;
}

type Weather = 'snow' | 'rain' | 'haze';

const m = (k: Kind, w: [number, number], h: [number, number], gap: [number, number], weight = 1): Maker => ({
  k, w, h, gap, weight,
});

const THEMES: Record<Scene, ThemeSpec> = {
  colonial: {
    far: { period: 1800, ridge: { base: 30, amp: 70 } },
    mid: {
      period: 1300,
      makers: [
        m('block', [80, 150], [35, 60], [4, 20], 4),
        m('dome', [70, 90], [45, 60], [6, 30], 2),
        m('bell', [24, 30], [100, 130], [6, 20], 1.5),
        m('tree', [50, 70], [50, 70], [10, 40], 1),
      ],
    },
    ground: '#8a7e4e',
    vehicle: 'beetle',
  },
  bajio: {
    far: { period: 1700, ridge: { base: 18, amp: 46 } },
    mid: {
      period: 1500,
      makers: [
        m('factory', [220, 320], [50, 70], [30, 80], 2),
        m('stack', [14, 18], [120, 150], [10, 30], 1),
        m('agave', [44, 60], [28, 40], [8, 30], 3),
      ],
    },
    ground: '#857c47',
    vehicle: 'beetle',
  },
  desert: {
    far: { period: 2000, makers: [m('mesa', [220, 420], [60, 130], [60, 220])] },
    mid: {
      period: 1100,
      makers: [m('yucca', [26, 34], [60, 95], [60, 180], 2), m('scrub', [30, 50], [10, 16], [20, 80], 3)],
    },
    ground: '#b89b68',
    vehicle: 'plane',
    weather: 'haze',
  },
  skyline: {
    far: { period: 1600, makers: [m('tower', [40, 95], [130, 320], [0, 10])] },
    mid: { period: 1200, makers: [m('brownstone', [90, 140], [55, 95], [0, 6])] },
    ground: '#6e7370',
    vehicle: 'cab',
    weather: 'snow',
  },
  harbor: {
    far: { period: 1500, water: 34, makers: [m('tower', [36, 80], [90, 240], [0, 14])] },
    mid: {
      period: 1400,
      makers: [m('crane', [110, 150], [140, 180], [80, 200], 1), m('container', [50, 100], [18, 44], [4, 20], 3)],
    },
    ground: '#6e7370',
    vehicle: 'minivan',
  },
  coast: {
    far: {
      period: 1700,
      water: 44,
      makers: [m('none', [200, 500], [0, 0], [0, 0], 1), m('condo', [36, 60], [70, 160], [4, 30], 2)],
    },
    mid: { period: 900, makers: [m('palm', [60, 80], [120, 175], [90, 220])] },
    ground: '#cdb98b',
    vehicle: 'suv',
    weather: 'rain',
  },
  suburb: {
    far: { period: 1600, ridge: { base: 20, amp: 22 } },
    mid: {
      period: 1300,
      makers: [m('house', [110, 150], [40, 55], [20, 50], 3), m('palm', [60, 80], [110, 150], [10, 40], 1)],
    },
    ground: '#6e8c4d',
    vehicle: 'suv',
  },
  atlanta: {
    far: {
      period: 1700,
      makers: [m('none', [200, 500], [0, 0], [0, 0], 1), m('tower', [40, 85], [100, 250], [0, 10], 3)],
    },
    mid: { period: 1000, makers: [m('pine', [36, 56], [90, 150], [0, 18])] },
    ground: '#5f7b46',
    vehicle: 'tesla',
  },
  workshop: {
    far: { period: 1800, ridge: { base: 26, amp: 50 } },
    mid: {
      period: 1500,
      makers: [
        m('shed', [170, 210], [65, 80], [120, 300], 1),
        m('arcade', [50, 58], [88, 100], [24, 90], 1.5),
        m('newsstand', [64, 80], [46, 54], [40, 140], 1),
        m('tree', [60, 80], [80, 110], [30, 120], 1.5),
      ],
    },
    ground: '#6d7b4a',
    vehicle: 'tesla',
  },
  open: {
    far: { period: 2200, ridge: { base: 10, amp: 22 } },
    mid: {
      period: 600,
      rail: true,
      makers: [m('post', [4, 5], [26, 28], [46, 50], 6), m('tree', [60, 90], [80, 120], [120, 300], 1)],
    },
    ground: '#7f8b4c',
    vehicle: 'tesla',
  },
};

interface Item {
  x: number;
  k: Kind;
  w: number;
  h: number;
  v: number;
}
interface Layer {
  spec: LayerSpec;
  items: Item[];
  ph: [number, number, number];
  maxH: number;
}

function buildLayer(spec: LayerSpec, rand: () => number): Layer {
  const items: Item[] = [];
  const makers = spec.makers ?? [];
  const total = makers.reduce((t, mk) => t + (mk.weight ?? 1), 0);
  const between = (r: [number, number]) => r[0] + (r[1] - r[0]) * rand();
  let x = between([0, 40]);
  while (makers.length) {
    let pick = rand() * total;
    const mk = makers.find((c) => (pick -= c.weight ?? 1) < 0) ?? makers[0];
    const w = between(mk.w);
    if (x + w > spec.period) break;
    items.push({ x, k: mk.k, w, h: between(mk.h), v: rand() });
    x += w + between(mk.gap);
  }
  const ridgeTop = spec.ridge ? spec.ridge.base + spec.ridge.amp : 0;
  const maxH = Math.max(ridgeTop, ...items.map((i) => i.h * 1.6), 40) + (spec.water ?? 0);
  return { spec, items, ph: [rand() * 6, rand() * 6, rand() * 6], maxH };
}

const cache = new Map<Scene, { far: Layer; mid: Layer; ground: RGB }>();
function theme(scene: Scene) {
  let t = cache.get(scene);
  if (!t) {
    const rand = seeded(hash(scene));
    const spec = THEMES[scene];
    t = { far: buildLayer(spec.far, rand), mid: buildLayer(spec.mid, rand), ground: hex(spec.ground) };
    cache.set(scene, t);
  }
  return t;
}

// ---- Silhouette primitives -------------------------------------------------

type Ctx = CanvasRenderingContext2D;

function poly(ctx: Ctx, pts: number[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function spikes(ctx: Ctx, cx: number, y: number, w: number, h: number) {
  for (let j = -3; j <= 3; j++) {
    const tipX = cx + (j * w) / 7;
    const tipY = y - h * (1 - Math.abs(j) * 0.16);
    poly(ctx, [cx - 3, y, tipX, tipY, cx + 3, y]);
  }
}

function drawItem(ctx: Ctx, it: Item, x: number, y: number, s: number, color: string, light: string) {
  const w = it.w * s;
  const h = it.h * s;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  switch (it.k) {
    case 'block':
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x - 2 * s, y - h - 4 * s, w + 4 * s, 4 * s);
      break;
    case 'dome': {
      ctx.fillRect(x, y - h, w, h);
      const r = w * 0.32;
      ctx.fillRect(x + w / 2 - r, y - h - 8 * s, r * 2, 8 * s);
      ctx.beginPath();
      ctx.arc(x + w / 2, y - h - 8 * s, r, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x + w / 2 - 3 * s, y - h - 8 * s - r - 10 * s, 6 * s, 12 * s);
      break;
    }
    case 'bell':
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x - 3 * s, y - h * 0.72, w + 6 * s, 4 * s);
      ctx.beginPath();
      ctx.arc(x + w / 2, y - h, w / 2, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x + w / 2 - 1.5 * s, y - h - w / 2 - 12 * s, 3 * s, 14 * s);
      break;
    case 'tree':
      ctx.fillRect(x + w / 2 - 3 * s, y - h * 0.45, 6 * s, h * 0.45);
      for (const [cx, cy] of [[0.35, 0.6], [0.65, 0.62], [0.5, 0.8]]) {
        ctx.beginPath();
        ctx.arc(x + w * cx, y - h * cy, w * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'factory': {
      ctx.fillRect(x, y - h, w, h);
      const tooth = 30 * s;
      for (let tx = x; tx + tooth <= x + w; tx += tooth) poly(ctx, [tx, y - h, tx + tooth, y - h - 18 * s, tx + tooth, y - h]);
      break;
    }
    case 'stack':
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x - 2 * s, y - h, w + 4 * s, 5 * s);
      break;
    case 'agave':
      spikes(ctx, x + w / 2, y, w, h);
      break;
    case 'mesa':
      poly(ctx, [x, y, x + w * 0.14, y - h, x + w * 0.86, y - h, x + w, y]);
      break;
    case 'yucca':
      ctx.fillRect(x + w / 2 - 2.5 * s, y - h * 0.62, 5 * s, h * 0.62);
      spikes(ctx, x + w / 2, y - h * 0.6, w, h * 0.4);
      break;
    case 'scrub':
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y, w / 2, h, 0, Math.PI, 0);
      ctx.fill();
      break;
    case 'tower':
    case 'condo': {
      ctx.fillRect(x, y - h, w, h);
      if (it.k === 'condo') {
        ctx.fillRect(x - 2 * s, y - h - 3 * s, w + 4 * s, 3 * s);
        break;
      }
      if (it.v > 0.82) poly(ctx, [x, y - h, x + w / 2, y - h - w * 0.6, x + w, y - h]);
      else if (it.v > 0.6) ctx.fillRect(x + w / 2 - 1.5 * s, y - h - h * 0.22, 3 * s, h * 0.22);
      else if (it.v > 0.35) {
        ctx.fillRect(x + w * 0.15, y - h - 14 * s, w * 0.7, 14 * s);
        ctx.fillRect(x + w * 0.3, y - h - 26 * s, w * 0.4, 12 * s);
      }
      break;
    }
    case 'brownstone':
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x - 2 * s, y - h - 5 * s, w + 4 * s, 5 * s);
      if (it.v > 0.55) {
        const tx = x + w * 0.3;
        const top = y - h - 5 * s;
        ctx.fillRect(tx + 3 * s, top - 14 * s, 2.5 * s, 14 * s);
        ctx.fillRect(tx + 19 * s, top - 14 * s, 2.5 * s, 14 * s);
        ctx.fillRect(tx, top - 34 * s, 25 * s, 20 * s);
        poly(ctx, [tx - 2 * s, top - 34 * s, tx + 12.5 * s, top - 44 * s, tx + 27 * s, top - 34 * s]);
      }
      break;
    case 'crane': {
      const mast = x + w * 0.3;
      ctx.fillRect(mast, y - h, 8 * s, h);
      ctx.fillRect(mast - w * 0.25, y - h, w, 7 * s);
      ctx.fillRect(mast - w * 0.25, y - h + 7 * s, 14 * s, 12 * s);
      ctx.lineWidth = 4 * s; // at least a scene pixel wide, or it breaks up when pixelated
      ctx.beginPath();
      ctx.moveTo(mast + w * 0.62, y - h + 7 * s);
      ctx.lineTo(mast + w * 0.62, y - h * 0.45);
      ctx.stroke();
      ctx.fillRect(mast + w * 0.62 - 5 * s, y - h * 0.45, 10 * s, 6 * s);
      break;
    }
    case 'container':
      ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = light;
      ctx.fillRect(x, y - h / 2, w, 1.5 * s);
      break;
    case 'palm': {
      const topX = x + w * (0.35 + it.v * 0.3);
      const topY = y - h;
      // Thick enough to stay unbroken at pixel scale.
      ctx.lineWidth = 8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.quadraticCurveTo(x + w / 2, y - h * 0.5, topX, topY);
      ctx.stroke();
      ctx.lineWidth = 7 * s;
      for (let f = 0; f < 7; f++) {
        const a = -Math.PI + (f / 6) * Math.PI;
        const len = (30 + (f % 2) * 8) * s;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(
          topX + Math.cos(a) * len * 0.6,
          topY + Math.sin(a) * len * 0.6 - 10 * s,
          topX + Math.cos(a) * len,
          topY + Math.sin(a) * len * 0.3 + 14 * s,
        );
        ctx.stroke();
      }
      break;
    }
    case 'house': {
      ctx.fillRect(x, y - h, w, h);
      poly(ctx, [x - 6 * s, y - h, x + w / 2, y - h - 30 * s, x + w + 6 * s, y - h]);
      ctx.fillStyle = light;
      ctx.fillRect(x + w * 0.18, y - h * 0.62, 14 * s, 12 * s);
      ctx.fillRect(x + w * 0.62, y - h * 0.62, 14 * s, 12 * s);
      break;
    }
    case 'pine':
      ctx.fillRect(x + w / 2 - 3 * s, y - h * 0.25, 6 * s, h * 0.25);
      for (let t = 0; t < 3; t++) {
        const base = y - h * 0.2 - t * h * 0.24;
        const half = (w / 2) * (1 - t * 0.22);
        poly(ctx, [x + w / 2 - half, base, x + w / 2, base - h * 0.42, x + w / 2 + half, base]);
      }
      break;
    case 'shed': {
      ctx.fillRect(x, y - h, w, h);
      poly(ctx, [x - 8 * s, y - h, x + w / 2, y - h - 32 * s, x + w + 8 * s, y - h]);
      ctx.fillStyle = light;
      ctx.fillRect(x + w * 0.22, y - h * 0.72, w * 0.56, h * 0.72);
      ctx.fillStyle = color;
      for (let r = 1; r < 6; r++) ctx.fillRect(x + w * 0.22, y - h * 0.72 + (r * h * 0.72) / 6, w * 0.56, 1.5 * s);
      break;
    }
    case 'arcade': {
      // A cabinet from the front: lit marquee, a big lit screen, the control
      // panel shelf with two buttons, then the base.
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x - 3 * s, y - h - 6 * s, w + 6 * s, 16 * s);
      ctx.fillRect(x - 6 * s, y - h * 0.42, w + 12 * s, 9 * s);
      ctx.fillStyle = light;
      ctx.fillRect(x + 3 * s, y - h - 2 * s, w - 6 * s, 8 * s);
      ctx.fillRect(x + 7 * s, y - h + 18 * s, w - 14 * s, h * 0.3);
      ctx.fillRect(x + w * 0.3, y - h * 0.42 + 2 * s, 5 * s, 4 * s);
      ctx.fillRect(x + w * 0.6, y - h * 0.42 + 2 * s, 5 * s, 4 * s);
      break;
    }
    case 'newsstand': {
      // A kiosk with a striped awning and a lit rack of papers.
      ctx.fillRect(x, y - h, w, h);
      poly(ctx, [x - 8 * s, y - h, x + 6 * s, y - h - 14 * s, x + w - 6 * s, y - h - 14 * s, x + w + 8 * s, y - h]);
      ctx.fillStyle = light;
      for (let r = 0; r < 3; r++) ctx.fillRect(x + 8 * s, y - h + 10 * s + r * 11 * s, w - 16 * s, 5 * s);
      break;
    }
    case 'post':
      ctx.fillRect(x, y - h, w, h);
      break;
    case 'none':
      break;
  }
}

function drawLayer(
  ctx: Ctx,
  layer: Layer,
  W: number,
  baseY: number,
  s: number,
  offset: number,
  sink: number,
  color: string,
  light: string,
  px: number,
  under: Ctx,
  water: string,
) {
  const snap = (v: number) => Math.round(v / px) * px;
  const { spec, items, ph, maxH } = layer;
  const drop = snap(sink * maxH * s * 1.05);

  // Water fades as the theme sinks, so it goes straight onto the canvas underneath
  // (the silhouette buffer only keeps fully opaque or fully clear pixels).
  let y = baseY;
  if (spec.water) {
    const wh = snap(spec.water * s);
    under.globalAlpha = 1 - sink;
    under.fillStyle = water;
    under.fillRect(0, baseY - wh, W, wh);
    under.globalAlpha = 1;
    y = baseY - wh;
  }
  y += drop;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, baseY);
  ctx.clip();

  if (spec.ridge) {
    const { base, amp } = spec.ridge;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY + drop);
    // One sample per scene pixel: the camera moves in whole pixels, so the ridge never wobbles.
    for (let sx = 0; sx <= W + px; sx += px) {
      const wx = (sx + offset) / s;
      const n = 0.5 + 0.28 * Math.sin(wx * 0.004 + ph[0]) + 0.14 * Math.sin(wx * 0.011 + ph[1]) + 0.08 * Math.sin(wx * 0.027 + ph[2]);
      ctx.lineTo(sx, snap(y - (base + amp * n) * s));
    }
    ctx.lineTo(W, baseY + drop);
    ctx.closePath();
    ctx.fill();
  }

  if (spec.rail) {
    ctx.fillStyle = color;
    const bar = Math.max(px, snap(2.5 * s));
    ctx.fillRect(0, snap(y - 20 * s), W, bar);
    ctx.fillRect(0, snap(y - 11 * s), W, bar);
  }

  const P = spec.period * s;
  const first = Math.floor(offset / P) - 1;
  const last = Math.floor((offset + W) / P) + 1;
  for (let t = first; t <= last; t++) {
    for (const it of items) {
      const x = snap(it.x * s + t * P) - offset;
      if (x > W + 60 * s || x + it.w * s < -60 * s) continue;
      drawItem(ctx, it, x, y, s, color, light);
    }
  }
  ctx.restore();
}

// ---- Vehicles ----------------------------------------------------------------
// One per era, the cars Amado drove (shapes only, no badges). Each faces right and
// stands on `ground`. Road vehicles stay within 136 px long and 72 px tall (design
// units) so the HUD row above the road clears the roof; VEHICLE_LENGTH sizes the
// shadow under each one. The plane takes off and lands with the scenery (see draw()).

type Vehicle = 'beetle' | 'plane' | 'cab' | 'minivan' | 'suv' | 'tesla';
/** `alt` is 0 on the road and 1 at cruising height; only the plane uses it. */
type DrawVehicle = (ctx: Ctx, x: number, ground: number, s: number, frame: number, glass: string, alt?: number) => void;

const VEHICLE_LENGTH: Record<Vehicle, number> = { beetle: 112, plane: 160, cab: 132, minivan: 136, suv: 134, tesla: 134 };

const WHEEL_R = 13;
const BLACK = '#15171a';
// A lighter edge along the top of a black body, so it reads against the dark asphalt.
const RIM = '#6b737c';

/** `frame` (0 or 1) alternates the hubcap bar so the wheels read as turning at low resolution. */
function wheels(ctx: Ctx, xs: number[], ground: number, s: number, frame: number) {
  const r = WHEEL_R * s;
  for (const cx of xs) {
    const cy = ground - r;
    ctx.fillStyle = '#1f2225';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8afb3';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2225';
    const k = r * 0.55;
    const t = r * 0.32;
    if (frame) ctx.fillRect(cx - k, cy - t / 2, 2 * k, t);
    else ctx.fillRect(cx - t / 2, cy - k, t, 2 * k);
  }
}

/** A filled outline with rounded joins, so thin corners survive the pixel grid. */
function body(ctx: Ctx, color: string, s: number, pts: number[]) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

/** A black body over a copy of itself in RIM, nudged up: the copy shows as a lit edge along the top. */
function blackBody(ctx: Ctx, s: number, pts: number[]) {
  body(ctx, RIM, s, pts.map((v, i) => (i % 2 ? v - 3 * s : v)));
  body(ctx, BLACK, s, pts);
}

function lights(ctx: Ctx, x: number, L: number, y: number, s: number) {
  ctx.fillStyle = '#ffe3a1';
  ctx.fillRect(x + L - 7 * s, y, 5 * s, 5 * s);
  ctx.fillStyle = '#ff5a4f';
  ctx.fillRect(x + 2 * s, y - 2 * s, 4 * s, 6 * s);
}

const sill = (ground: number, s: number) => ground - WHEEL_R * s - 2 * s;

const VEHICLES: Record<Vehicle, DrawVehicle> = {
  // León and the Bajío: a red Beetle. Its shape is the domed roof, the hood and
  // engine lid sloping down to round fenders, and a running board between them.
  beetle(ctx, x, ground, s, frame, glass) {
    const L = VEHICLE_LENGTH.beetle * s;
    const y = sill(ground, s);
    const red = '#c0352b';
    const rear = x + 22 * s;
    const front = x + L - 22 * s;
    ctx.fillStyle = red;
    // Dome: roof, sloping hood and engine lid.
    ctx.beginPath();
    ctx.ellipse(x + 52 * s, y - 10 * s, 36 * s, 34 * s, 0, Math.PI, 0);
    ctx.fill();
    poly(ctx, [x + 70 * s, y - 38 * s, x + 88 * s, y - 24 * s, x + L - 8 * s, y - 14 * s, x + L - 6 * s, y - 8 * s, x + 70 * s, y - 8 * s]);
    poly(ctx, [x + 30 * s, y - 34 * s, x + 6 * s, y - 14 * s, x + 4 * s, y - 8 * s, x + 30 * s, y - 8 * s]);
    // The body pan sits high between the fenders.
    ctx.fillRect(x + 16 * s, y - 14 * s, L - 32 * s, 8 * s);
    // Round fenders over both wheels.
    for (const cx of [rear, front]) {
      ctx.beginPath();
      ctx.ellipse(cx, y + 2 * s, 20 * s, 20 * s, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#7a1f19';
    ctx.fillRect(rear + 18 * s, y - 6 * s, front - rear - 36 * s, 3 * s);
    ctx.fillStyle = '#c9cfd2';
    ctx.fillRect(x - 1 * s, y - 8 * s, 6 * s, 3 * s);
    ctx.fillRect(x + L - 5 * s, y - 8 * s, 6 * s, 3 * s);
    ctx.fillStyle = glass;
    poly(ctx, [x + 24 * s, y - 24 * s, x + 32 * s, y - 34 * s, x + 50 * s, y - 40 * s, x + 50 * s, y - 24 * s]);
    poly(ctx, [x + 54 * s, y - 24 * s, x + 54 * s, y - 40 * s, x + 66 * s, y - 37 * s, x + 76 * s, y - 24 * s]);
    // Round headlight up on the front fender.
    ctx.fillStyle = '#ffe3a1';
    ctx.fillRect(front + 6 * s, y - 20 * s, 6 * s, 6 * s);
    ctx.fillStyle = '#ff5a4f';
    ctx.fillRect(rear - 14 * s, y - 16 * s, 4 * s, 6 * s);
    wheels(ctx, [rear, front], ground, s, frame);
  },

  // The move north. Drawn on the ground here; draw() lifts it into the sky.
  plane(ctx, x, ground, s, _frame, glass, alt = 0) {
    const L = VEHICLE_LENGTH.plane * s;
    const yc = ground - 24 * s;
    const white = '#f5f7f2';
    const green = '#00673e';
    // Tail fin and the far stabilizer behind the fuselage.
    ctx.fillStyle = green;
    poly(ctx, [x + 4 * s, yc - 10 * s, x + 2 * s, yc - 40 * s, x + 14 * s, yc - 40 * s, x + 38 * s, yc - 10 * s]);
    ctx.fillStyle = '#9aa3a8';
    poly(ctx, [x + 6 * s, yc - 2 * s, x + 26 * s, yc - 2 * s, x + 18 * s, yc + 4 * s, x + 4 * s, yc + 4 * s]);
    // Fuselage: tapered tail, straight body, rounded nose.
    ctx.fillStyle = white;
    poly(ctx, [x + 24 * s, yc - 11 * s, x + 2 * s, yc - 13 * s, x + 8 * s, yc + 2 * s, x + 24 * s, yc + 11 * s]);
    ctx.fillRect(x + 22 * s, yc - 11 * s, L - 44 * s, 22 * s);
    ctx.beginPath();
    ctx.ellipse(x + L - 22 * s, yc, 22 * s, 11 * s, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    // Cheatline, windows, cockpit.
    ctx.fillStyle = green;
    ctx.fillRect(x + 22 * s, yc + 3 * s, L - 50 * s, 3 * s);
    ctx.fillStyle = glass;
    for (let wx = x + 36 * s; wx < x + L - 34 * s; wx += 8 * s) ctx.fillRect(wx, yc - 5 * s, 4 * s, 4 * s);
    ctx.fillStyle = '#2c3a4a';
    poly(ctx, [x + L - 22 * s, yc - 7 * s, x + L - 10 * s, yc - 7 * s, x + L - 6 * s, yc - 3 * s, x + L - 22 * s, yc - 3 * s]);
    // Wing and engine.
    ctx.fillStyle = '#7d868c';
    poly(ctx, [x + 66 * s, yc + 4 * s, x + 104 * s, yc + 4 * s, x + 82 * s, yc + 14 * s, x + 60 * s, yc + 14 * s]);
    ctx.fillStyle = '#5d666c';
    ctx.fillRect(x + 84 * s, yc + 9 * s, 20 * s, 8 * s);
    ctx.fillStyle = '#c9cfd2';
    ctx.fillRect(x + 102 * s, yc + 9 * s, 3 * s, 8 * s);
    // Landing gear, down only near the ground.
    if (alt > 0.35) return;
    ctx.fillStyle = '#3a3f44';
    for (const gx of [x + 56 * s, x + L - 30 * s]) {
      ctx.fillRect(gx - 1 * s, yc + 10 * s, 3 * s, 8 * s);
      ctx.fillRect(gx - 4 * s, ground - 7 * s, 9 * s, 7 * s);
    }
  },

  // New York: a yellow cab with a roof light and a checker band.
  cab(ctx, x, ground, s, frame, glass) {
    const L = VEHICLE_LENGTH.cab * s;
    const y = sill(ground, s);
    body(ctx, '#f2c12e', s, [
      x + 4 * s, y, x + 2 * s, y - 20 * s, x + 30 * s, y - 22 * s, x + 44 * s, y - 40 * s,
      x + 88 * s, y - 40 * s, x + 104 * s, y - 22 * s, x + L - 4 * s, y - 18 * s, x + L - 1 * s, y - 4 * s,
    ]);
    ctx.fillStyle = '#f5f7f2';
    ctx.fillRect(x + 56 * s, y - 50 * s, 22 * s, 8 * s);
    ctx.fillStyle = '#1f2225';
    for (let k = 0; k < 10; k++) ctx.fillRect(x + (14 + k * 10) * s, y - 12 * s + (k % 2) * 4 * s, 5 * s, 4 * s);
    ctx.fillStyle = glass;
    poly(ctx, [x + 35 * s, y - 22 * s, x + 47 * s, y - 36 * s, x + 64 * s, y - 36 * s, x + 64 * s, y - 22 * s]);
    poly(ctx, [x + 68 * s, y - 22 * s, x + 68 * s, y - 36 * s, x + 86 * s, y - 36 * s, x + 98 * s, y - 22 * s]);
    lights(ctx, x, L, y - 16 * s, s);
    wheels(ctx, [x + 28 * s, x + L - 30 * s], ground, s, frame);
  },

  // Jersey City: a red minivan, tall and boxy with a sliding door.
  minivan(ctx, x, ground, s, frame, glass) {
    const L = VEHICLE_LENGTH.minivan * s;
    const y = sill(ground, s);
    body(ctx, '#b5302a', s, [
      x + 3 * s, y, x + 2 * s, y - 42 * s, x + 8 * s, y - 48 * s, x + 90 * s, y - 48 * s,
      x + 110 * s, y - 28 * s, x + L - 3 * s, y - 21 * s, x + L - 1 * s, y - 4 * s,
    ]);
    ctx.fillStyle = glass;
    ctx.fillRect(x + 9 * s, y - 43 * s, 24 * s, 14 * s);
    ctx.fillRect(x + 37 * s, y - 43 * s, 28 * s, 14 * s);
    poly(ctx, [x + 69 * s, y - 29 * s, x + 69 * s, y - 43 * s, x + 89 * s, y - 43 * s, x + 103 * s, y - 29 * s]);
    ctx.fillStyle = '#7a1f19';
    ctx.fillRect(x + 66 * s, y - 27 * s, 2 * s, 24 * s);
    ctx.fillRect(x + 36 * s, y - 27 * s, 30 * s, 2 * s);
    lights(ctx, x, L, y - 17 * s, s);
    wheels(ctx, [x + 28 * s, x + L - 30 * s], ground, s, frame);
  },

  // Miami: a black SUV, upright tailgate, roof rails.
  suv(ctx, x, ground, s, frame, glass) {
    const L = VEHICLE_LENGTH.suv * s;
    const y = sill(ground, s);
    ctx.fillStyle = RIM;
    ctx.fillRect(x + 14 * s, y - 54 * s, 68 * s, 3 * s);
    ctx.fillRect(x + 18 * s, y - 52 * s, 3 * s, 4 * s);
    ctx.fillRect(x + 76 * s, y - 52 * s, 3 * s, 4 * s);
    blackBody(ctx, s, [
      x + 3 * s, y, x + 2 * s, y - 42 * s, x + 8 * s, y - 47 * s, x + 86 * s, y - 47 * s,
      x + 100 * s, y - 28 * s, x + L - 3 * s, y - 24 * s, x + L - 1 * s, y - 4 * s,
    ]);
    ctx.fillStyle = glass;
    ctx.fillRect(x + 9 * s, y - 42 * s, 20 * s, 13 * s);
    ctx.fillRect(x + 33 * s, y - 42 * s, 24 * s, 13 * s);
    poly(ctx, [x + 61 * s, y - 29 * s, x + 61 * s, y - 42 * s, x + 84 * s, y - 42 * s, x + 94 * s, y - 29 * s]);
    ctx.fillStyle = RIM;
    ctx.fillRect(x + 4 * s, y - 25 * s, L - 10 * s, 2 * s);
    lights(ctx, x, L, y - 18 * s, s);
    wheels(ctx, [x + 28 * s, x + L - 30 * s], ground, s, frame);
  },

  // Atlanta and on: a black Tesla Model 3. Cab forward: a short hood, then one long
  // glass roofline sweeping back to a short tail.
  tesla(ctx, x, ground, s, frame, glass) {
    const L = VEHICLE_LENGTH.tesla * s;
    const y = sill(ground, s);
    blackBody(ctx, s, [
      x + 3 * s, y, x + 2 * s, y - 20 * s, x + 12 * s, y - 24 * s, x + 20 * s, y - 26 * s,
      x + 46 * s, y - 41 * s, x + 74 * s, y - 41 * s, x + 102 * s, y - 24 * s, x + L - 5 * s, y - 17 * s,
      x + L - 1 * s, y - 9 * s, x + L - 1 * s, y - 3 * s,
    ]);
    ctx.fillStyle = glass;
    poly(ctx, [x + 24 * s, y - 26 * s, x + 46 * s, y - 38 * s, x + 73 * s, y - 38 * s, x + 97 * s, y - 25 * s]);
    ctx.fillStyle = BLACK;
    ctx.fillRect(x + 62 * s, y - 38 * s, 3 * s, 13 * s);
    ctx.fillStyle = RIM;
    ctx.fillRect(x + 6 * s, y - 16 * s, L - 14 * s, 2 * s);
    // Slim lamps.
    ctx.fillStyle = '#e8f1ff';
    ctx.fillRect(x + L - 12 * s, y - 15 * s, 9 * s, 3 * s);
    ctx.fillStyle = '#ff5a4f';
    ctx.fillRect(x + 3 * s, y - 19 * s, 7 * s, 3 * s);
    wheels(ctx, [x + 28 * s, x + L - 30 * s], ground, s, frame);
  },
};

/** Whether a scene animates on its own (falling snow or rain, shimmering heat). */
export const hasWeather = (scene: Scene) => Boolean(THEMES[scene]?.weather);

// Particles for snow and rain: fixed random starts, moved by time and the camera.
const PARTICLES = (() => {
  const rand = seeded(hash('weather'));
  return Array.from({ length: 140 }, () => ({ x: rand(), y: rand(), v: 0.6 + rand() * 0.8, w: rand() * 6 }));
})();

export function createScene(canvas: HTMLCanvasElement, scenes: Scene[]) {
  // The canvas holds one pixel per PX×PX block of the screen, and CSS scales it up
  // by exactly PX with `image-rendering: pixelated`. Drawing code works in CSS px.
  const ctx = canvas.getContext('2d')!;
  // Silhouettes are drawn here first, then every pixel is made fully opaque or fully
  // clear, so curves and diagonals come out as hard stair-steps instead of soft blocks.
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d', { willReadFrequently: true })!;
  let W = 0;
  let H = 0;
  let PX = 4;
  let cols = 0;
  let rows = 0;
  const last = scenes.length - 1;

  const snap = (v: number) => Math.round(v / PX) * PX;
  /** A rectangle on the pixel grid, never thinner than one pixel. */
  function block(c: Ctx, x: number, y: number, w: number, h: number) {
    const x0 = snap(x);
    const y0 = snap(y);
    c.fillRect(x0, y0, Math.max(PX, snap(x + w) - x0), Math.max(PX, snap(y + h) - y0));
  }

  function resize() {
    const stage = canvas.parentElement ?? canvas;
    W = stage.clientWidth;
    H = stage.clientHeight;
    PX = clamp(Math.round(H / 220), 3, 5);
    cols = Math.ceil(W / PX);
    rows = Math.ceil(H / PX);
    canvas.width = buf.width = cols;
    canvas.height = buf.height = rows;
    // A whole-number scale keeps every pixel the same size; the stage clips the overhang.
    canvas.style.width = `${cols * PX}px`;
    canvas.style.height = `${rows * PX}px`;
    ctx.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
  }

  /** Draw into the silhouette buffer between y0 and y1 (CSS px), harden the edges, copy it over. */
  function crisp(y0: number, y1: number, paint: (c: Ctx) => void) {
    const r0 = clamp(Math.floor(y0 / PX), 0, rows);
    const r1 = clamp(Math.ceil(y1 / PX), 0, rows);
    if (r1 <= r0) return;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, r0, cols, r1 - r0);
    bctx.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
    paint(bctx);
    const img = bctx.getImageData(0, r0, cols, r1 - r0);
    const d = img.data;
    for (let k = 3; k < d.length; k += 4) d[k] = d[k] < 128 ? 0 : 255;
    bctx.putImageData(img, 0, r0);
    ctx.drawImage(buf, 0, r0, cols, r1 - r0, 0, r0 * PX, cols * PX, (r1 - r0) * PX);
  }

  /** Snow, rain or heat shimmer at `amount` (0–1), straight onto the canvas so it can be translucent. */
  function weather(kind: Weather, amount: number, t: number, camX: number, horizon: number, s: number) {
    const CW = cols * PX;
    const CH = rows * PX;
    const wrap = (v: number, m: number) => ((v % m) + m) % m;
    if (kind === 'snow') {
      ctx.fillStyle = rgb([255, 255, 255], 0.85 * amount);
      for (const f of PARTICLES.slice(0, 90)) {
        const x = wrap(f.x * CW - camX * 0.3 + Math.sin(t * 0.0012 + f.w) * 12 * s, CW);
        const y = wrap(f.y * CH + t * 0.03 * f.v * s, CH);
        block(ctx, x, y, PX * (f.v > 1.1 ? 2 : 1), PX * (f.v > 1.1 ? 2 : 1));
      }
    } else if (kind === 'rain') {
      ctx.fillStyle = rgb([205, 225, 250], 0.6 * amount);
      for (const d of PARTICLES) {
        const x = wrap(d.x * CW - camX * 0.45 - t * 0.08 * s, CW);
        const y = wrap(d.y * CH + t * 0.5 * d.v * s, CH);
        block(ctx, x, y, PX, PX * 4);
        block(ctx, x - PX, y + PX * 4, PX, PX * 2);
      }
    } else {
      // Heat shimmer: broken rows of light pixels above the horizon, sliding back and forth.
      ctx.fillStyle = rgb([255, 244, 214], 0.22 * amount);
      const band = 36 * s;
      for (let y = horizon - band; y < horizon; y += PX * 2) {
        const shift = Math.sin(t * 0.004 + y * 0.09) * 3 * PX - wrap(camX * 0.12, PX * 12);
        for (let x = shift; x < CW; x += PX * 12) block(ctx, x, y, PX * 5, PX);
      }
    }
  }

  /** `p` is the eased route position (0 = first segment); `camX` is the camera in px;
   *  `now` is the time in ms, which only weather uses. */
  function draw(p: number, camX: number, now = 0) {
    const s = clamp(H / 820, 0.6, 1.25) * (W < 600 ? 0.85 : 1);
    const CW = cols * PX;
    const CH = rows * PX;
    const horizon = snap(H * HORIZON);
    const roadTop = snap(H * ROAD_TOP);

    // Sky and sun follow the time of day across the whole route.
    const t = clamp(p / Math.max(last, 1), 0, 1) * (SKY.length - 1);
    const k = Math.min(Math.floor(t), SKY.length - 2);
    const f = t - k;
    const top = mix(SKY[k].top, SKY[k + 1].top, f);
    const bottom = mix(SKY[k].bottom, SKY[k + 1].bottom, f);
    const sun = mix(SKY[k].sun, SKY[k + 1].sun, f);

    // The sky in flat bands, like a limited palette.
    const BANDS = 8;
    const band = (y: number) => mix(top, bottom, clamp(Math.floor((y / horizon) * BANDS), 0, BANDS - 1) / (BANDS - 1));
    for (let b = 0; b < BANDS; b++) {
      ctx.fillStyle = rgb(band((horizon * (b + 0.5)) / BANDS));
      block(ctx, 0, (horizon * b) / BANDS, CW, horizon / BANDS);
    }

    // Sun with a stepped glow: flat rings instead of a gradient.
    const day = t / (SKY.length - 1);
    const sunX = snap(W * 0.8);
    const sunY = snap(horizon - horizon * (0.12 + 0.5 * Math.sin(Math.PI * clamp(day * 0.9 + 0.05, 0, 1))));
    const behind = band(sunY);
    crisp(sunY - 80 * s, sunY + 80 * s, (c) => {
      for (const [rad, mixK] of [[66, 0.22], [48, 0.5], [30, 1]] as const) {
        c.fillStyle = rgb(mix(behind, sun, mixK));
        c.beginPath();
        c.arc(sunX, sunY, rad * s, 0, Math.PI * 2);
        c.fill();
      }
    });

    // A few slow clouds, as stacked blocks.
    ctx.fillStyle = rgb([255, 255, 255], 0.5);
    for (let c = 0; c < 4; c++) {
      const span = W + 400 * s;
      const cx = snap(((((c * 523 - camX * 0.05) % span) + span) % span) - 200 * s);
      const cy = snap(horizon * (0.18 + 0.12 * (c % 3)));
      block(ctx, cx - 16 * s, cy - 20 * s, 72 * s, 12 * s);
      block(ctx, cx - 70 * s, cy - 8 * s, 156 * s, 14 * s);
      block(ctx, cx - 44 * s, cy + 6 * s, 104 * s, 6 * s);
    }

    // Scenery: the current theme sinks below the horizon, then the next one rises.
    const a = clamp(Math.floor(p), 0, last);
    const b = Math.min(a + 1, last);
    const g = p - a;
    let current = scenes[a];
    let sink = 0;
    if (scenes[a] !== scenes[b]) {
      if (g < 0.5) sink = smooth(0.22, 0.5, g);
      else {
        current = scenes[b];
        sink = 1 - smooth(0.5, 0.78, g);
      }
    }
    const th = theme(current);
    const farColor = rgb(mix(bottom, FAR_BASE, 0.5));
    const midColor = rgb(mix(bottom, MID_BASE, 0.82));
    const light = rgb(mix(bottom, [255, 244, 214], 0.5));
    const water = rgb(mix(mix(top, bottom, 0.55), WATER, 0.35));
    crisp(0, horizon, (c) => drawLayer(c, th.far, CW, horizon, s, snap(camX * 0.12), sink, farColor, light, PX, ctx, water));
    crisp(0, horizon, (c) => drawLayer(c, th.mid, CW, horizon, s, snap(camX * 0.45), sink, midColor, light, PX, ctx, water));

    // Verge, guardrail, road.
    const groundColor = mix(theme(scenes[a]).ground, theme(scenes[b]).ground, smooth(0.3, 0.7, g));
    ctx.fillStyle = rgb(mix(groundColor, bottom, 0.12));
    block(ctx, 0, horizon, CW, roadTop - horizon);

    ctx.fillStyle = '#b9c0c4';
    block(ctx, 0, roadTop - 10 * s, CW, 4 * s);
    const postGap = 60 * s;
    const postPhase = snap(-(((camX % postGap) + postGap) % postGap));
    for (let x = postPhase; x < W; x += postGap) block(ctx, x, roadTop - 10 * s, 3 * s, 10 * s);

    ctx.fillStyle = rgb(ASPHALT);
    block(ctx, 0, roadTop, CW, CH - roadTop);
    const roadH = H - roadTop;
    ctx.fillStyle = '#e8e9e3';
    block(ctx, 0, roadTop + 5 * s, CW, 3 * s);
    const dash = 44 * s;
    const gap = 56 * s;
    const laneY = roadTop + roadH * 0.42;
    const dashPhase = snap(-(camX % (dash + gap)));
    for (let x = dashPhase; x < W; x += dash + gap) block(ctx, x, laneY, dash, 3 * s);

    const kind = THEMES[current].weather;
    if (kind && sink < 1) weather(kind, 1 - sink, now, camX, horizon, s);

    // The vehicle changes with the era, at the same moment the scenery swaps.
    const carX = snap(W * 0.2);
    const ground = snap(roadTop + roadH * 0.66);
    const glass = rgb(mix(bottom, [220, 235, 245], 0.6));
    const frame = Math.floor(camX / (WHEEL_R * s) / (Math.PI / 2)) & 1;
    const vehicle = THEMES[current].vehicle;
    // The plane climbs as its scenery rises and comes down as it sinks: on the road at
    // the swap, cruising above the mesas while its sign is on screen.
    // It rolls on the road for a moment before it lifts off, and after it touches down.
    const alt = vehicle === 'plane' ? smooth(0.15, 1, 1 - sink) : 0;
    const base = snap(ground + (horizon * 0.6 - ground) * alt);
    if (alt < 1) {
      ctx.fillStyle = `rgb(0 0 0 / ${0.25 * (1 - alt)})`;
      block(ctx, carX - 2 * s, ground - 2 * s, (VEHICLE_LENGTH[vehicle] + 4) * s * (1 - alt * 0.5), 5 * s);
    }
    crisp(base - 72 * s, base + 2 * s, (c) => VEHICLES[vehicle](c, carX, base, s, frame, glass, alt));
  }

  resize();
  return { resize, draw };
}
