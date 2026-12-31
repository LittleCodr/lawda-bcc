import { createInk } from "./ink-gl";

/** Tiles along each side of a photo. The photo you are leaving is one of them. */
const GRID = 28;
/** First tile numbers inside /images/mosaic/tiles.webp: 28 large bottles, then the four photos, then 128 small bottles */
const LARGE = 28;

const MOSAIC = `
#extension GL_EXT_shader_texture_lod : enable
precision highp float;
uniform vec2 uRes, uAt, uCell; uniform float uSide, uFlip, uWall, uRush, uInner, uOuter, uSeed;
uniform sampler2D uTiles, uIn, uOut; uniform vec4 uCropIn, uCropOut; uniform vec3 uPage;
const float GRID = ${GRID}.0;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21) + uSeed); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 look(vec2 uv, float lod){
#ifdef GL_EXT_shader_texture_lod
  return texture2DLodEXT(uTiles, uv, lod).rgb;
#else
  return texture2D(uTiles, uv).rgb;
#endif
}
// One tile of the sheet; px is how large it is on screen
vec3 large(float id, vec2 f, float px){
  float lod = max(0.0, log2(256.0 / px)), rim = 0.5 * exp2(lod) / 256.0;
  return look((vec2(mod(id, 8.0), floor(id / 8.0)) + clamp(f, rim, 1.0 - rim)) / 8.0, lod);
}
vec3 small(float id, vec2 f, float px){
  float lod = max(0.0, log2(128.0 / px)), rim = 0.5 * exp2(lod) / 128.0;
  return look((vec2(mod(id, 16.0), 8.0 + floor(id / 16.0)) + clamp(f, rim, 1.0 - rim)) / 16.0, lod);
}
vec3 photo(sampler2D t, vec4 crop, vec2 f){ return texture2D(t, crop.xy + clamp(f, 0.001, 0.999) * crop.zw).rgb; }

void main(){
  float major = max(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / major * vec2(1.0, -1.0);
  p *= 1.0 + uRush * dot(p, p) * 4.0;                       // the lens bulges with speed
  vec2 at = uAt + p * uSide, grid = at * GRID, cell = floor(grid), f = grid - cell;
  float px = major / (uSide * GRID);
  bool ours = cell == uCell;
  float far = (1.0 - uWall) * smoothstep(0.05, 0.34, uSide);

  vec3 tone = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 q = (cell + vec2(i < 2 ? 0.25 : 0.75, i == 0 || i == 2 ? 0.25 : 0.75)) / GRID;
    tone += large(uOuter, q, 64.0) * 0.25;
  }

  // Each tile turns over like a card: a bottle on the front, its piece of the photo on the back
  float away = clamp(length(cell + 0.5 - uAt * GRID) / GRID * 2.0, 0.0, 1.0);
  float wait = ours ? 0.62 : 0.34 * hash(cell + 3.7) + 0.28 * (1.0 - away);
  float turn = clamp((uFlip - wait) / 0.38, 0.0, 1.0);
  turn = turn * turn * (3.0 - 2.0 * turn);
  float open = max(abs(cos(3.14159 * turn)), 0.001);
  bool back = turn > 0.5;
  vec2 face = vec2((f.x - 0.5) / open + 0.5, f.y);

  // No frame around our photo while it still fills the screen
  float framed = ours ? smoothstep(1.0, 1.5, uSide * GRID) : 1.0;
  float gap = 0.026 * framed * (1.0 - smoothstep(0.6, 1.0, turn));
  float corner = 0.05 * framed * (1.0 - smoothstep(0.7, 1.0, turn));
  vec2 edge = abs(vec2((f.x - 0.5) / open, f.y - 0.5)) - (0.5 - gap - corner);
  float inside = corner - length(max(edge, 0.0)) - min(max(edge.x, edge.y), 0.0);
  float cover = turn > 0.995 || framed == 0.0 ? 1.0 : smoothstep(-0.75 / px, 0.75 / px, inside);

  vec3 c;
  if (back) {
    c = photo(uOut, uCropOut, (cell + face) / GRID);
  } else if (ours) {
    c = mix(large(uInner, face, px), photo(uIn, uCropIn, face), smoothstep(150.0, 330.0, px));
  } else {
    vec2 step = cell - uCell; float ring = max(abs(step.x), abs(step.y));
    float around = (step.y + 1.0) * 3.0 + step.x + 1.0; if (around > 4.0) around -= 1.0;
    vec3 bottle = ring < 1.5 ? large(mod(around + uSeed * 8.0, ${LARGE}.0), face, px) : small(floor(hash(cell) * 127.99), face, px);
    float ink = 1.0 - min(bottle.r, min(bottle.g, bottle.b));
    vec3 tinted = mix(tone * mix(vec3(1.0), bottle, 0.55), bottle, ink * 0.42);
    c = mix(bottle, tinted, far);
  }
  c *= 0.55 + 0.45 * open;
  c += vec3(0.16) * smoothstep(0.35, 0.0, abs(turn - 0.36)) * (1.0 - open);
  vec3 behind = mix(uPage, tone * 0.28, far);
  gl_FragColor = vec4(mix(behind, c, cover), 1.0);
}`;

export interface MosaicPhoto {
  /** The square of the photo that is used: x, y, side, in pixels */
  crop: [number, number, number];
  width: number;
  height: number;
  /** The part to keep in view when the screen is wider (y) or taller (x) than the square */
  focus: [number, number];
  /** Which tile of this photo is the previous photo */
  cell: [number, number];
}

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Draws the pull-back. `pos` runs from 0 (close on the first photo) to photos.length + 0.45 (the wall). */
export function createMosaic(canvas: HTMLCanvasElement, tiles: HTMLImageElement, images: HTMLImageElement[], photos: MosaicPhoto[]) {
  const ink = createInk(canvas, MOSAIC);
  if (!ink) return null;
  const { gl } = ink;
  gl.getExtension("EXT_shader_texture_lod");
  images.forEach((img, i) => ink.texture(i + 1, img));
  ink.texture(0, tiles);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  ink.sampler("uTiles", 0);

  const crop = ({ crop: [x, y, side], width, height }: MosaicPhoto) => [x / width, y / height, side / width, side / height];
  let wide = 1;
  let tall = 1;
  const focus = (i: number) => {
    const [x, y] = photos[i]?.focus ?? [0.5, 0.5];
    return [clamp(x, wide / 2, 1 - wide / 2), clamp(y, tall / 2, 1 - tall / 2)];
  };

  return {
    size(width: number, height: number) {
      canvas.width = Math.round(width);
      canvas.height = Math.round(height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      ink.set("uRes", [canvas.width, canvas.height]);
      wide = width / Math.max(width, height);
      tall = height / Math.max(width, height);
    },
    draw(pos: number, rush: number, page: number[]) {
      const intro = pos < INTRO;
      const i = intro ? 0 : Math.min(photos.length - 1, Math.floor(pos - INTRO));
      const t = intro ? pos / INTRO : clamp(pos - INTRO - i);
      const outer = intro ? 0 : i + 1;
      const wall = outer === photos.length;
      const start = intro ? 0.4 : 1 / GRID;
      const end = wall ? (wide < 1 ? 0.5 : 0.4) : 1;
      const go = t + (smooth(t) - t) * 0.85;
      const side = start * (end / start) ** go;
      const cell = wall ? [14, 14] : photos[outer].cell;
      const from = intro ? [0.5, 0.42] : focus(i).map((v, k) => (cell[k] + v) / GRID);
      const to = wall ? [0.5, 0.5] : focus(outer);
      const along = (side - start) / (end - start);
      ink.set("uAt", from.map((v, k) => v + (to[k] - v) * along));
      ink.set("uSide", side);
      ink.set("uCell", intro ? [-9, -9] : cell);
      ink.set("uFlip", wall ? 0 : intro ? 1 : clamp((side - 0.24) / 0.6));
      ink.set("uWall", wall ? 1 : 0);
      ink.set("uRush", rush);
      ink.set("uSeed", outer % 3);
      ink.set("uPage", page);
      ink.set("uInner", LARGE + i);
      ink.set("uOuter", LARGE + (wall ? i : outer));
      ink.sampler("uIn", i + 1);
      ink.sampler("uOut", (wall ? i : outer) + 1);
      ink.set("uCropIn", crop(photos[i]));
      ink.set("uCropOut", crop(photos[wall ? i : outer]));
      ink.draw();
    },
  };
}

/** How long the opening close-up lasts, in the same units as one pull-back */
export const INTRO = 0.45;
