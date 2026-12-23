// HOW THE SURFACES LOOK. The light is already painted into the room's pictures. This adds what paint can't do:
// a floor that reflects like honed concrete, and fine grain in concrete, plaster and wood. Art is never touched.
import * as THREE from './vendor/three.module.min.js';

/* one small tile of soft noise that repeats without a seam. red: fine grain, green: soft clouds, blue: tiny pits */
function noiseTile(n = 256) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const layer = cells => {
    const g = Float32Array.from({ length: cells * cells }, rnd), out = new Float32Array(n * n), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x * cells / n, v = y * cells / n, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), i2 = (i + 1) % cells, j2 = (j + 1) % cells;
      out[y * n + x] = (g[j * cells + i] * (1 - a) + g[j * cells + i2] * a) * (1 - b) + (g[j2 * cells + i] * (1 - a) + g[j2 * cells + i2] * a) * b;
    }
    return out;
  };
  const mix = list => { const o = new Float32Array(n * n); let sum = 0; for (const [cells, k] of list) { const l = layer(cells); sum += k; for (let i = 0; i < o.length; i++) o[i] += l[i] * k; } return o.map(v => v / sum); };
  const fine = mix([[256, 1], [128, .8], [64, .4]]), soft = mix([[4, 1], [8, .6], [16, .4], [32, .25], [64, .15]]), pits = mix([[85, 1], [43, .7]]), data = new Uint8Array(n * n * 4), c = v => Math.max(0, Math.min(255, v * 255));
  for (let i = 0; i < n * n; i++) { data[i * 4] = c(fine[i]); data[i * 4 + 1] = c(.5 + (soft[i] - .5) * 1.8); data[i * 4 + 2] = c((pits[i] - .76) * 8); data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const grain = noiseTile(), mirror = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4) });
export const shared = { grain: { value: grain }, mirrored: { value: mirror.texture }, mirroredDepth: { value: mirror.depthTexture }, screen: { value: new THREE.Vector2(1, 1) }, small: { value: 1 }, strong: { value: .95 }, range: { value: new THREE.Vector2(.1, 40) } };

function add(material, head, body) {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform sampler2D grain;\n' + head).replace('#include <map_fragment>', '#include <map_fragment>\n' + body);
  };
  material.customProgramCacheKey = () => body; material.needsUpdate = true;
}

/** honed concrete: weak reflections looking down, stronger at a low angle, and blurrier the further a thing is from the floor */
export function concrete(material) {
  add(material, `
uniform sampler2D mirrored; uniform highp sampler2D mirroredDepth; uniform vec2 screen, range; uniform float small, strong;
float away(vec2 uv) { float d = texture2D(mirroredDepth, uv).r; return range.x * range.y / (range.y - d * (range.y - range.x)); }`, `
{
  vec2 p = vAt.xz; vec3 look = normalize(cameraPosition - vAt);
  float clouds = texture2D(grain, p * .19).g - .5, mid = texture2D(grain, p.yx * .71 + .3).g - .5, sand = texture2D(grain, p * 2.3).r - .5, pit = texture2D(grain, p * .9).b;
  float vein = abs(texture2D(grain, p * .11 + .02 * vec2(mid, clouds) + .6).g - .5), crack = (1. - smoothstep(.0, .006, vein)) * smoothstep(.05, .2, clouds);
  diffuseColor.rgb *= 1. + .20 * clouds + .13 * mid + .22 * sand - .16 * pit - .13 * crack;
  if (strong > 0.) {      // 0 on a phone that can't keep up
  // how much this spot reflects
  float low = 1. - max(look.y, 0.), shine = (.05 + strong * low * low * low * low * low) * (.8 + .7 * mid + .4 * clouds) * (1. - .6 * pit);
  // how far behind the floor the reflected thing is, which decides the blur
  vec2 uv = gl_FragCoord.xy / screen; float here = 1. / gl_FragCoord.w, flatten = screen.y / screen.x;
  float there = .25 * (away(uv + vec2(.006, .0)) + away(uv - vec2(.006, .0)) + away(uv + vec2(0., .012)) + away(uv - vec2(0., .012)));
  float blur = clamp(1. - here / max(there, here), 0., 1.) * .11 + .004, lod = max(0., log2(blur * small * .55));
  vec3 sum = vec3(0.); float turn = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + .5) / 10.), a = float(i) * 2.39996 + turn; sum += textureLod(mirrored, uv + blur * r * vec2(cos(a) * flatten * .8, sin(a) * 1.25), lod).rgb; }
  diffuseColor.rgb = mix(diffuseColor.rgb, sum * .1, clamp(shine, 0., .6)); }
}`);
}

const SIDE = `vec3 face = abs(normalize(cross(dFdx(vAt), dFdy(vAt)))); vec2 p = face.y > .6 ? vAt.xz : face.x > .6 ? vAt.zy : vAt.xy;`;
/** limewashed plaster: brushed clouds, and a slight relief that catches light from above */
export function plaster(material) {
  add(material, '', `
{ ${SIDE}
  float clouds = texture2D(grain, p * vec2(.23, .31)).g - .5, brush = texture2D(grain, p * vec2(.8, 1.9) + .4).g - .5, sand = texture2D(grain, p * 1.7).r - .5;
  float relief = texture2D(grain, p * 1.1).g - texture2D(grain, p * 1.1 + vec2(.004, .012)).g;
  diffuseColor.rgb *= 1. + .07 * clouds + .06 * brush + .07 * sand + .30 * relief; }`);
}

/** furniture is one picture, so wood is recognised by its colour. Everything else only gets a trace of grain */
export function wood(material) {
  add(material, '', `
{ ${SIDE}
  vec3 c = sqrt(max(diffuseColor.rgb, 0.)); float is = smoothstep(.2, .36, (c.r - c.b) / max(c.r, .02)) * smoothstep(.55, .64, c.g / max(c.r, .02)) * step(c.g, c.r);
  bool flat_ = face.y > .6 || (c.r > .42 && vAt.y > .62 && vAt.y < .76 && vAt.x > 1. && vAt.x < 7.) || (c.r > .42 && vAt.y < .5 && vAt.z > 2.6);
  vec2 q = flat_ ? p : p.yx;       // tops, the table's edge and the low plinth: lines run along. legs: up and down
  float wave = texture2D(grain, q * vec2(.35, 1.3)).g - .5, line = texture2D(grain, q * vec2(.5, 9.) + vec2(0., wave * .25)).g - .5, pore = texture2D(grain, q * vec2(.55, 7.)).r - .5, sand = texture2D(grain, p * 3.1).r - .5;
  diffuseColor.rgb *= 1. + is * (.38 * line + .22 * wave + .30 * pore) + (1. - is) * .06 * sand;
  float low = 1. - max(normalize(cameraPosition - vAt).y, 0.); diffuseColor.rgb += is * step(.6, face.y) * .16 * low * low * low * low * (1. + line) * vec3(1., .98, .94); }`);
}

/** things that show up in the floor */
export const reflects = o => { o.traverse(m => m.layers.enable(1)); return o; };

/** draws the room upside down into a small picture, which the floor then blurs. Call before drawing the room */
export function drawMirror(renderer, scene, camera) {
  if (!shared.strong.value) return;
  renderer.getDrawingBufferSize(shared.screen.value); const { x, y } = shared.screen.value, h = Math.min(360, Math.round(y / 2)), w = Math.round(h * x / y);
  if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
  shared.small.value = h; shared.range.value.set(camera.near, camera.far);
  const seen = camera.layers.mask; camera.layers.set(1); scene.scale.y = -1;
  renderer.setRenderTarget(mirror); renderer.render(scene, camera); renderer.setRenderTarget(null);
  scene.scale.y = 1; camera.layers.mask = seen;
}
