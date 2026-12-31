import { createInk, rgb } from "./ink-gl";

/**
 * The homepage arcade: five arched walls standing in still water with a sun (or moon) at the far end.
 * Everything is traced in one fragment shader, so there are no models, no film and no library.
 */

const GAP = 7;
const BAYS = 5;

const ARCADE = `
precision highp float;
uniform vec2 uRes, uLook, uShift;
uniform float uTime, uZ, uSide, uWide, uNight, uOut, uReady;
uniform vec3 uWall[${BAYS}];
uniform vec3 uSky, uHigh, uDisc, uDeep, uShade, uPage;
uniform vec4 uBottle[4];   // z, height, part under water, width over height
uniform vec4 uCut[4];      // place in the atlas
uniform vec4 uStir;        // how hard each bottle is disturbing the water
uniform vec3 uFinger;      // x, z on the water and strength
uniform sampler2D uAtlas;
const float GAP = ${GAP.toFixed(1)}, THICK = 0.62;
const vec2 SUN = vec2(-0.27, 0.2);   // sideways and upward step towards the light, per unit of depth
float px;

float hash(vec2 p){ p = fract((p + 57.0) * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}

// Distance to the edge of the opening: negative inside it
float arch(vec2 p, float k){
  p.x = abs(p.x);
  float slot = max(p.x - 1.72, p.y - 2.9);
  vec2 q = p - vec2(0.0, 2.9);
  float d;
  if (k < 0.5) d = length(q) - 2.34;                                   // horseshoe
  else if (k < 1.5) {                                                  // scalloped
    float a = atan(q.x, q.y), w = 0.42, r = length(q);
    a = mod(a + 0.5 * w, w) - 0.5 * w;
    d = min(r - 1.98, length(vec2(r * sin(a), r * cos(a) - 1.96)) - 0.44);
  }
  else if (k < 2.5) d = length(vec2(q.x + 0.9, q.y)) - 3.1;            // pointed
  else if (k < 3.5) d = length(q) - 2.3;
  else d = length(vec2(q.x + 0.6, q.y)) - 2.8;
  return min(d, slot);
}

// Light that got through the wall in front falls here in the shape of its arch
float sunlight(vec2 p, float k, float back){
  vec2 near = p + SUN * (GAP - THICK - back), far = p + SUN * (GAP - back);
  float before = k < 0.5 ? 2.0 : k - 1.0;
  return smoothstep(0.17, -0.17, arch(near, before)) * smoothstep(0.2, -0.2, arch(far, before));
}

vec3 plaster(vec3 base, vec2 p, float k, float d, float sun){
  float wash = noise(p * 1.1 + k * 7.0) * 0.6 + noise(p * 5.0) * 0.28 + noise(p * 34.0) * 0.12;
  vec3 c = base * (0.9 + 0.2 * wash);
  c = mix(c * uShade, c * 1.2 + vec3(0.06, 0.03, 0.0), sun * (1.0 - 0.72 * uNight));
  c *= 1.0 - 0.3 * smoothstep(0.022, 0.0, abs(d - 0.27)) - 0.16 * smoothstep(0.016, 0.0, abs(d - 0.36));
  c += base * smoothstep(0.045, 0.0, d) * 0.3;
  // Light thrown up from the water
  float band = noise(vec2(p.x * 0.9 + uTime * 0.12, p.y * 7.0 - uTime * 0.35)) * noise(vec2(p.x * 2.1 - uTime * 0.1, p.y * 11.0 + uTime * 0.2));
  c += base * smoothstep(0.22, 0.75, band) * exp(-p.y * 1.0) * (0.3 + 0.45 * sun);
  c *= 0.72 + 0.28 * smoothstep(-0.1, 1.5, p.y);
  // Lamps hidden in the arch at night
  c += vec3(1.0, 0.56, 0.2) * uNight * (0.5 * exp(-d * 2.3) + 0.08);
  return c;
}

vec3 sky(vec3 ro, vec3 rd){
  vec3 c = mix(uSky, uHigh, smoothstep(0.0, 0.42, rd.y));
  float t = max(${(BAYS - 1) * GAP + 9}.0 - ro.z, 20.0) / rd.z;
  vec2 p = ro.xy + rd.xy * t - vec2(0.0, 2.7);
  float r = length(p);
  c = mix(c, uDisc, 0.62 * exp(-max(r - 2.1, 0.0) * 0.6));
  float crater = uNight * 0.12 * noise(p * 1.7 + 3.0);
  c = mix(c, uDisc * (1.0 - crater), smoothstep(px * t, -px * t, r - 2.1));
  vec2 s = rd.xy / rd.z * 60.0;
  c += uNight * step(0.985, hash(floor(s))) * smoothstep(0.35, 0.0, length(fract(s) - 0.5)) * 0.8 * step(2.15, r);
  return c;
}

// Walks the ray through the bays, nearest first; stops at tmax, where the water is
vec3 look(vec3 ro, vec3 rd, float tmax, out float left){
  vec3 col = vec3(0.0);
  left = 1.0;
  for (int i = 0; i < ${BAYS}; i++){
    float k = float(i);
    if (i < 4) {
      vec4 b = i == 0 ? uBottle[0] : i == 1 ? uBottle[1] : i == 2 ? uBottle[2] : uBottle[3];
      vec4 cut = i == 0 ? uCut[0] : i == 1 ? uCut[1] : i == 2 ? uCut[2] : uCut[3];
      float t = (b.x - ro.z) / rd.z;
      if (t > 0.1 && t < tmax && b.z < 0.99) {
        vec3 p = ro + rd * t;
        vec2 uv = vec2(p.x / (b.y * b.w) + 0.5, (p.y + b.z * b.y) / b.y);
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
          vec4 s = texture2D(uAtlas, cut.xy + vec2(uv.x, 1.0 - uv.y) * cut.zw) * uReady;
          vec3 lit = s.rgb * mix(vec3(1.05, 1.02, 0.98), vec3(0.78, 0.8, 0.9) + vec3(0.26, 0.13, 0.02) * smoothstep(1.0, 0.0, uv.x), uNight);
          lit *= 0.62 + 0.38 * smoothstep(0.0, 0.5, p.y);
          col += left * lit;
          left *= 1.0 - s.a;
        }
      }
    }
    float z = k * GAP, ta = (z - ro.z) / rd.z, tb = (z + THICK - ro.z) / rd.z;
    if (tb <= 0.0) continue;
    vec3 base = i == 0 ? uWall[0] : i == 1 ? uWall[1] : i == 2 ? uWall[2] : i == 3 ? uWall[3] : uWall[4];
    float t0 = max(ta, 0.0);
    if (ta > 0.0 && ta < tmax) {
      vec2 p = ro.xy + rd.xy * ta;
      float d = arch(p, k), cover = smoothstep(-px * ta, px * ta, d);
      if (cover > 0.0) {
        col += left * cover * plaster(base, p, k, max(d, 0.0), sunlight(p, k, 0.0));
        left *= 1.0 - cover;
      }
    }
    vec2 far = ro.xy + rd.xy * tb;
    float d = arch(far, k), cover = smoothstep(-px * tb, px * tb, d);
    if (cover > 0.0) {
      // Inside of the arch: find where the ray meets it
      float lo = t0, hi = tb;
      for (int j = 0; j < 6; j++) { float m = 0.5 * (lo + hi); if (arch(ro.xy + rd.xy * m, k) > 0.0) hi = m; else lo = m; }
      if (hi < tmax) {
        vec3 p = ro + rd * hi;
        vec2 e = vec2(0.02, 0.0);
        vec2 n = -normalize(vec2(arch(p.xy + e.xy, k) - arch(p.xy - e.xy, k), arch(p.xy + e.yx, k) - arch(p.xy - e.yx, k)) + 1e-4);
        float back = p.z - z;
        float face = clamp(dot(n, normalize(vec2(-0.8, 0.6))), 0.0, 1.0);
        vec3 c = base * mix(uShade * 0.92, vec3(1.2, 1.1, 1.0), face * (1.0 - 0.6 * uNight));
        c = mix(c, uDisc * base * 1.35, 0.3 * smoothstep(0.0, THICK, back));
        c += vec3(1.0, 0.58, 0.22) * uNight * 0.62 * exp(-pow((back - 0.3) * 4.5, 2.0));
        c *= 0.75 + 0.25 * smoothstep(0.0, 1.2, p.y);
        col += left * cover * c;
        left *= 1.0 - cover;
      }
    }
    if (left < 0.01) break;
  }
  return col;
}

vec2 ring(vec2 p, vec2 at, float amp){
  vec2 v = p - at; float r = length(v) + 1e-3;
  return v / r * cos(r * 8.0 - uTime * 5.0) * amp * exp(-r * 0.75);
}

void main(){
  px = 1.04 * uWide / uRes.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px;
  p -= uShift;
  vec3 ro = vec3(uSide + uLook.x * 0.5, 1.55 + uLook.y * 0.25, uZ);
  vec3 rd = normalize(vec3(p.x - uLook.x * 0.13, p.y - uLook.y * 0.05, 1.0));
  float tw = rd.y < -1e-4 ? -ro.y / rd.y : 1e4;
  float left;
  vec3 col = look(ro, rd, tw, left);
  if (left > 0.01) {
    if (tw > 9e3) col += left * sky(ro, rd);
    else {
      vec3 w = ro + rd * tw;
      float calm = 1.0 / (1.0 + tw * 0.09);
      vec2 g = 0.016 * vec2(cos(w.x * 3.1 + uTime * 0.8) + cos(w.x * 1.7 - w.z * 2.3 + uTime), cos(w.z * 3.7 - uTime * 0.9) + cos(w.x * 2.2 + w.z * 1.9 - uTime * 0.7));
      g += (vec2(noise(w.xz * 3.0 + uTime * 0.25), noise(w.xz * 3.0 + 9.0 - uTime * 0.25)) - 0.5) * 0.05;
      g += ring(w.xz, vec2(0.0, uBottle[0].x), uStir.x) + ring(w.xz, vec2(0.0, uBottle[1].x), uStir.y) + ring(w.xz, vec2(0.0, uBottle[2].x), uStir.z) + ring(w.xz, vec2(0.0, uBottle[3].x), uStir.w);
      g += ring(w.xz, uFinger.xy, uFinger.z);
      vec3 n = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));
      vec3 r = reflect(rd, n);
      r.y = abs(r.y) + 1e-3; r.z = max(r.z, 0.05);
      float rest;
      vec3 up = w + vec3(0.0, 0.002, 0.0);
      vec3 m = look(up, r, 1e4, rest);
      m += rest * sky(up, r);
      float f = 0.52 + 0.46 * pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 2.2);
      col += left * (m * f * mix(vec3(1.06, 0.98, 0.94), vec3(0.94, 1.0, 1.06), uNight) + uDeep * (1.0 - f) * 0.8);
    }
  }
  col = mix(col, uPage, uOut);
  gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

interface Mood {
  walls: string[];
  sky: string;
  high: string;
  disc: string;
  deep: string;
  shade: [number, number, number];
}

const DAY: Mood = { walls: ["#b3203a", "#d93b44", "#ee6d4c", "#f7a062", "#fccb8d"], sky: "#ffe3b8", high: "#ff9f86", disc: "#fffaea", deep: "#3d0b1f", shade: [0.8, 0.66, 0.74] };
const NIGHT: Mood = { walls: ["#10233f", "#123a5a", "#195670", "#2d7683", "#6ea3a0"], sky: "#3b6f86", high: "#0d2140", disc: "#fff1d2", deep: "#050d1c", shade: [0.6, 0.66, 0.8] };

/** Bottles stand just in front of each arch. Order matches the atlas. */
const SHAPES = [
  { height: 2.55, aspect: 0.467, cut: [0, 0, 467 / 2048, 1000 / 1024] },
  { height: 1.95, aspect: 0.742, cut: [512 / 2048, 0, 500 / 2048, 674 / 1024] },
  { height: 2.15, aspect: 0.6206, cut: [1024 / 2048, 0, 500 / 2048, 806 / 1024] },
  { height: 2.5, aspect: 0.465, cut: [1536 / 2048, 0, 465 / 2048, 1000 / 1024] },
];
const START = -6;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where the camera is after `walk` stops (0 = at the entrance, 4 = out through the last arch). */
const depthAt = (walk: number) => {
  const stop = Math.floor(walk);
  const t = walk - stop;
  // Slows at every bottle without ever standing still
  const eased = t + (t * t * (3 - 2 * t) - t) * 0.7;
  const z = START + (stop + eased) * GAP;
  return walk > 3 ? z + smooth(3, 4, walk) * 13 : z;
};

/** How far bottle i is under water: it comes up as you approach and sinks as you pass. */
const sunk = (i: number, z: number) => {
  const at = START + i * GAP;
  return 1 - 0.985 * (i === 0 ? 1 : smooth(at - 5, at - 1.6, z)) * (1 - smooth(at + 0.5, at + 3, z));
};

/** Framing for a stage of this size. The posters were taken with the same numbers. */
export const frame = (width: number): Pick<ArcadeView, "shift" | "side" | "wide"> =>
  width >= 1024 ? { shift: [0.05, 0.02], side: 0.95, wide: 1 } : { shift: [0, 0.25], side: 0.42, wide: 1.22 };

export interface ArcadeView {
  walk: number;
  night: number;
  time: number;
  look: [number, number];
  /** Moves the picture right and up to leave room for words */
  shift: [number, number];
  /** Above 1 is a wider lens, for tall screens */
  wide: number;
  /** How far left of the middle the camera walks */
  side: number;
  finger: [number, number, number];
  page: number[];
}

export function createArcade(canvas: HTMLCanvasElement, atlas: TexImageSource) {
  const ink = createInk(canvas, ARCADE);
  if (!ink) return null;
  const { gl } = ink;
  ink.texture(0, atlas, true);
  ink.sampler("uAtlas", 0);
  ink.set("uReady", 1);
  gl.uniform4fv(ink.at("uCut"), SHAPES.flatMap((s) => s.cut));
  const moods = [DAY, NIGHT].map((m) => ({ walls: m.walls.flatMap(rgb), sky: rgb(m.sky), high: rgb(m.high), disc: rgb(m.disc), deep: rgb(m.deep), shade: m.shade as number[] }));
  let before: number[] = [];

  return {
    depth: depthAt,
    size(width: number, height: number) {
      canvas.width = Math.round(width);
      canvas.height = Math.round(height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      ink.set("uRes", [canvas.width, canvas.height]);
    },
    draw(view: ArcadeView) {
      const mix = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * view.night);
      const [day, night] = moods;
      const z = depthAt(view.walk);
      const under = SHAPES.map((_, i) => sunk(i, z));
      ink.palette("uWall", mix(day.walls, night.walls));
      ink.set("uSky", mix(day.sky, night.sky));
      ink.set("uHigh", mix(day.high, night.high));
      ink.set("uDisc", mix(day.disc, night.disc));
      ink.set("uDeep", mix(day.deep, night.deep));
      ink.set("uShade", mix(day.shade, night.shade));
      ink.set("uPage", view.page);
      ink.set("uNight", view.night);
      ink.set("uTime", view.time);
      ink.set("uZ", z);
      ink.set("uShift", view.shift);
      ink.set("uWide", view.wide);
      ink.set("uSide", -view.side * (1 - smooth(3.1, 3.7, view.walk)));
      ink.set("uLook", view.look);
      ink.set("uFinger", view.finger);
      ink.set("uOut", smooth(3.55, 3.97, view.walk));
      ink.set("uStir", under.map((u, i) => 0.012 + Math.min(0.16, Math.abs(u - (before[i] ?? u)) * 5) + 0.06 * Math.sin(Math.PI * u)));
      before = under;
      gl.uniform4fv(ink.at("uBottle"), SHAPES.flatMap((s, i) => [i * GAP - 1.4, s.height, under[i], s.aspect]));
      ink.draw();
    },
  };
}
