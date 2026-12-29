const SHADER = `
precision highp float;
uniform vec2 size, center, look;
uniform float time, mass, roll, tilt, pulse, nova, halfway;
uniform vec4 fade;

float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float grain(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float soft(float v) { v = clamp(v, 0.0, 1.0); return v * v * (3.0 - 2.0 * v); }

float keep(vec2 q) {
  float value = 1.0;
  bool tall = size.y > size.x;
  if (halfway > 1.5 && tall) value *= soft((q.y - 0.2) * 7.0) * soft((0.6 - q.y) * 7.0);
  else if (halfway > 0.5) value *= tall ? soft((0.46 - q.y) * 4.0) * soft((q.x + q.y - 0.1) * 2.4) : soft((q.x - 0.3) * 2.8);
  if (fade.x > 0.5) value *= soft(q.y * 6.0 + 0.2);
  if (fade.y > 0.5) value *= soft((0.96 - q.x) * 2.4);
  if (fade.z > 0.5) value *= soft((0.92 - q.y) * 2.2);
  if (fade.w > 0.5) value *= soft((q.x - 0.04) * 2.4);
  return value;
}

void main() {
  vec2 cell = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 uv = (cell - center * size) / min(size.x, size.y);
  uv.y = -uv.y;
  float far = length(uv);
  float wave = 0.0;
  if (pulse >= 0.0) {
    float front = (far - pulse * 0.85) * 12.0;
    wave = exp(-front * front) * exp(-pulse * 1.2);
  }
  uv *= 1.0 - wave * 0.25;
  uv = turn(roll) * uv;

  float radius = 0.07 + 0.13 * mass;
  float away = 13.0;
  float zoom = 2.6 / (away * radius);
  vec3 pos = vec3(0.0, 0.0, -away);
  vec3 vel = normalize(vec3(uv * zoom, 1.0));
  float pitch = tilt + look.y;
  pos.yz = turn(pitch) * pos.yz;
  vel.yz = turn(pitch) * vel.yz;
  pos.xz = turn(look.x) * pos.xz;
  vel.xz = turn(look.x) * vel.xz;
  pos += vel * (away - 10.0);

  vec3 momentum = cross(pos, vel);
  float h2 = dot(momentum, momentum);
  float light = 0.0;
  float cover = 0.0;
  float nearest = 100.0;
  bool lost = false;

  for (int i = 0; i < 72; i++) {
    float r = length(pos);
    nearest = min(nearest, r);
    if (r < 1.0) { lost = true; break; }
    if (r > 12.0 && dot(pos, vel) > 0.0) break;
    float span = clamp(r * 0.15, 0.06, 1.1);
    vec3 before = pos;
    vel += -1.5 * h2 * pos / pow(r, 5.0) * span;
    pos += vel * span;
    if (before.y * pos.y < 0.0) {
      vec3 hit = mix(before, pos, before.y / (before.y - pos.y));
      float q = length(hit.xz);
      if (q > 2.0 && q < 9.0) {
        float angle = atan(hit.z, hit.x);
        float arms = sin(2.0 * angle + 5.0 * log(q) - time * 1.3);
        float rings = sin(q * 8.0 + sin(angle * 3.0 - time) * 0.8);
        float glow = 1.9 * exp(-(q - 2.0) * 0.4) * smoothstep(9.0, 4.5, q) * smoothstep(1.9, 2.5, q);
        glow *= 0.66 + 0.3 * arms + 0.16 * rings;
        vec3 flow = vec3(-hit.z, 0.0, hit.x) / q;
        float shift = 1.0 + 0.5 * dot(flow, -normalize(vel));
        glow *= shift * shift;
        light += (1.0 - cover) * glow;
        cover += (1.0 - cover) * clamp(glow, 0.0, 0.8);
      }
    }
  }
  if (!lost) {
    light += (1.0 - cover) * 1.1 * exp(-7.0 * abs(nearest - 1.58));
    vec3 sky = floor(normalize(vel) * 120.0);
    float star = grain(sky);
    if (star > 0.9965) light += (1.0 - cover) * (0.2 + 0.25 * sin(time * 1.5 + star * 900.0));
    light += (1.0 - cover) * 0.2 * exp(-far / (radius * 2.6));
  }
  float value = light * keep(cell / size) + wave * mix(0.3, 0.8, keep(cell / size));
  float tone = clamp(floor(value * 3.0 + bayer8(cell) + 0.004), 0.0, 3.0);
  vec3 color = vec3(6.0, 10.0, 28.0);
  if (tone > 2.5) color = vec3(240.0, 250.0, 255.0);
  else if (tone > 1.5) color = mix(vec3(60.0, 195.0, 255.0), vec3(176.0, 148.0, 255.0), nova);
  else if (tone > 0.5) color = mix(vec3(32.0, 72.0, 232.0), vec3(98.0, 52.0, 232.0), nova);
  gl_FragColor = vec4(color / 255.0, 1.0);
}`

const NAMES = ['size', 'center', 'look', 'time', 'mass', 'roll', 'tilt', 'pulse', 'nova', 'halfway', 'fade'] as const

export type Scene = {
  center: readonly [number, number]
  look: readonly [number, number]
  time: number
  mass: number
  roll: number
  tilt: number
  pulse: number
  nova: number
  clear: string
}

type Engine = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; at: Record<(typeof NAMES)[number], WebGLUniformLocation | null> }

let engine: Engine | null | undefined

function build(): Engine | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()!
  const parts = [
    [gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'],
    [gl.FRAGMENT_SHADER, SHADER],
  ] as const
  for (const [type, source] of parts) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const place = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0)
  canvas.addEventListener('webglcontextlost', () => {
    engine = undefined
  })
  const at = Object.fromEntries(NAMES.map((name) => [name, gl.getUniformLocation(program, name)])) as Engine['at']
  return { canvas, gl, at }
}

export function drawGravity(target: CanvasRenderingContext2D, scene: Scene): boolean {
  engine ??= engine === null ? null : build()
  if (!engine) return false
  const { canvas, gl, at } = engine
  const { width, height } = target.canvas
  if (canvas.width < width) canvas.width = width
  if (canvas.height < height) canvas.height = height
  gl.viewport(0, 0, width, height)
  gl.uniform2f(at.size, width, height)
  gl.uniform2f(at.center, ...scene.center)
  gl.uniform2f(at.look, ...scene.look)
  for (const name of ['time', 'mass', 'roll', 'tilt', 'pulse', 'nova'] as const) gl.uniform1f(at[name], scene[name])
  const has = (side: string) => (scene.clear.includes(side) ? 1 : 0)
  gl.uniform1f(at.halfway, has('half') + has('low'))
  gl.uniform4f(at.fade, has('top'), has('right'), has('bottom'), has('left'))
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height)
  return true
}
