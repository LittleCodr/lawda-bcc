/** Bare WebGL: one full-screen triangle and one fragment shader. No library. */

/** Compiles and links; null when the device cannot run it. */
function buildProgram(gl: WebGLRenderingContext, vertex: string, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex.includes("precision") ? vertex : `precision highp float;${vertex}`],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  const logs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
  console.warn("Ink shader unavailable:", gl.getProgramInfoLog(program), logs);
  return null;
}

function uploadTexture(gl: WebGLRenderingContext, unit: number, image: TexImageSource, alpha = false) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha);
  const format = alpha ? gl.RGBA : gl.RGB;
  gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);
}

export interface InkCanvas {
  gl: WebGLRenderingContext;
  set(name: string, value: number | number[]): void;
  sampler(name: string, unit: number): void;
  palette(name: string, colours: number[]): void;
  texture(unit: number, image: TexImageSource, alpha?: boolean): void;
  at(name: string): WebGLUniformLocation | null;
  draw(): void;
}

export function createInk(canvas: HTMLCanvasElement, fragment: string): InkCanvas | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = buildProgram(gl, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }", fragment);
  if (!program) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const where = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!where.has(name)) where.set(name, gl.getUniformLocation(program, name));
    return where.get(name) ?? null;
  };
  return {
    gl,
    set(name, value) {
      if (typeof value === "number") gl.uniform1f(at(name), value);
      else if (value.length === 2) gl.uniform2fv(at(name), value);
      else if (value.length === 4) gl.uniform4fv(at(name), value);
      else gl.uniform3fv(at(name), value);
    },
    sampler(name, unit) {
      gl.uniform1i(at(name), unit);
    },
    palette(name, colours) {
      gl.uniform3fv(at(name), colours);
    },
    at,
    texture(unit, image, alpha) {
      uploadTexture(gl, unit, image, alpha);
    },
    draw() {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** "#7c0f14" as 0..1 channels */
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
