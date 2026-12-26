import { HEAD } from './common'

/**
 * Three faces per pin, built from the number of the vertex: the top and the two sides that the
 * camera can see. A side only goes down to the next pin, so the wall has no gaps nor hidden faces.
 */
export const PINS_VERTEX = /* glsl */ `${HEAD}
uniform sampler2D uState;
uniform sampler2D uInk;
uniform sampler2D uLight;
uniform sampler2D uForm;
uniform mat4 uCamera;
uniform vec3 uEye;
uniform ivec2 uGrid;
uniform vec2 uCenter;
uniform ivec2 uFirst;     // first cell on screen
uniform int uAcross;      // cells on screen from left to right
uniform float uDepth;

out vec3 vPoint;
out vec2 vFace;           // place on the face, from -0.5 to 0.5
out vec4 vLight;
flat out vec3 vSide;      // where the face looks at
flat out vec4 vInk;
flat out vec2 vForm;
flat out float vSpill;    // amber light that comes from other pins
flat out float vFade;

float heightAt(ivec2 cell) {
  if (any(lessThan(cell, ivec2(0))) || any(greaterThanEqual(cell, uGrid))) return -uDepth;
  vec4 state = texelFetch(uState, cell, 0);
  return state.r + state.b;
}

void main() {
  ivec2 at = uFirst + ivec2(gl_InstanceID % uAcross, gl_InstanceID / uAcross);
  vec2 cell = vec2(at);
  vec2 corner = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) - 0.5;
  float height = heightAt(at);
  vec3 middle = vec3(cell.x - uCenter.x, uCenter.y - cell.y, height);
  vLight = texelFetch(uLight, at, 0);
  vFace = corner;

  if (gl_VertexID < 4) {
    vSide = vec3(0.0, 0.0, 1.0);
    vPoint = middle + vec3(corner, 0.0);
  } else {
    vec2 facing = step(middle.xy, uEye.xy) * 2.0 - 1.0;
    vec2 way = gl_VertexID < 8 ? vec2(facing.x, 0.0) : vec2(0.0, facing.y);
    ivec2 next = at + ivec2(way.x, -way.y);
    // Faces overlap a little, or the background would show between them.
    float low = min(height, heightAt(next) - 0.2);
    vSide = vec3(way, 0.0);
    vPoint = vec3(middle.xy + way * 0.5 + vec2(-way.y, way.x) * corner.x * 1.01, mix(low, height, corner.y + 0.5));
    // The foot of a side is as dark as the pin next to it.
    vec4 foot = texelFetch(uLight, clamp(next, ivec2(0), uGrid - 1), 0);
    if (corner.y < 0.0) vLight.gba = foot.gba * vec3(0.7, 1.0, 1.0);
    // The seam on the upper edge belongs to the top face.
    vFace.y = 0.0;
  }

  // Colors are painted for a screen, and light needs them linear.
  vInk = texelFetch(uInk, at, 0);
  vInk.rgb = pow(vInk.rgb, vec3(2.2)) * (0.92 + noise(cell) * 0.16);
  vec4 form = texelFetch(uForm, at, 0);
  vForm = form.rg * 2.0 - 1.0;
  vSpill = form.a * 1.6;
  // No pin sits perfectly straight, so they catch the light one by one.
  vForm += (vec2(noise(cell + 7.0), noise(cell + 19.0)) - 0.5) * 0.09;

  vec2 rim = min(cell, vec2(uGrid - 1) - cell) / (vec2(uGrid) * 0.16);
  vFade = 1.0 - smoothstep(0.0, 1.0, min(rim.x, rim.y));
  gl_Position = uCamera * vec4(vPoint, 1.0);
}`

export const PINS_FRAGMENT = /* glsl */ `${HEAD}
uniform vec3 uEye;
uniform vec3 uSun;        // direction
uniform vec3 uSunColor;
uniform vec3 uRim;        // direction
uniform vec3 uRimColor;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec3 uLamp;       // place
uniform vec3 uLampColor;
uniform float uLampReach;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform float uRelief;    // how much the light follows the shape of the relief

in vec3 vPoint;
in vec2 vFace;
in vec4 vLight;
flat in vec3 vSide;
flat in vec4 vInk;
flat in vec2 vForm;
flat in float vSpill;
flat in float vFade;
out vec4 color;

const float BEVEL = 0.2;
const float SEAM = 0.045;

float shineOf(vec3 normal, vec3 toLight, vec3 toEye) {
  return pow(max(dot(normal, normalize(toLight + toEye)), 0.0), 42.0);
}

void main() {
  // Edges get as wide as a pixel, so far pins melt together instead of flickering.
  vec2 pixel = fwidth(vFace) + 1e-4;
  vec2 edge = abs(vFace);
  vec2 seams = smoothstep(vec2(0.5 - SEAM) - pixel, vec2(0.5 - SEAM) + pixel, edge);
  float seam = max(seams.x, seams.y) * min(1.0, 0.36 / max(pixel.x, pixel.y));

  bool isTop = vSide.z > 0.5;
  vec3 normal = vSide;
  if (isTop) {
    vec2 bevel = smoothstep(vec2(0.5 - BEVEL) - pixel, vec2(0.5), edge) * sign(vFace) * min(1.0, 0.3 / max(pixel.x, pixel.y));
    normal = normalize(vec3(vForm * uRelief + bevel * 0.75, 1.0));
  } else {
    normal = normalize(vec3(vSide.xy + vForm * 0.3 * uRelief, 0.12));
  }

  // On faces thinner than a pixel the interpolation can go out of range.
  vec4 lit = clamp(vLight, 0.0, 1.0);
  float sky = lit.g * lit.g * (1.0 - seam * 0.6);
  float sun = lit.b * (1.0 - seam * 0.5);
  vec3 toEye = normalize(uEye - vPoint);
  vec3 toLamp = uLamp - vPoint;
  float near = dot(toLamp, toLamp) / (uLampReach * uLampReach);
  vec3 lamp = uLampColor * lit.a * (1.0 - seam * 0.5) / (1.0 + near * near * 4.0 + near * 6.0);
  toLamp = normalize(toLamp);

  vec3 light = mix(uGround, uSky, clamp(normal.y * 0.25 + normal.z * 0.4 + 0.4, 0.0, 1.0)) * sky;
  // Some light comes from behind the viewer, so the sides never go black.
  light += uSky * max(dot(normal, toEye), 0.0) * (isTop ? 0.25 : 0.75) * lit.g;
  light += uSunColor * max(dot(normal, uSun), 0.0) * sun;
  light += uRimColor * max(dot(normal, uRim), 0.0) * sky;
  light += lamp * max(dot(normal, toLamp), 0.0);
  light += uSignal * vSpill * sky;

  color = vec4(vInk.rgb * light, 1.0);
  vec3 polish = uSunColor * shineOf(normal, uSun, toEye) * sun + lamp * shineOf(normal, toLamp, toEye);
  polish += uRimColor * shineOf(normal, uRim, toEye) * sky;
  color.rgb += polish * (0.05 + vInk.rgb * 0.22);
  color.rgb += (uSignal * lit.r * 2.4 + vInk.rgb * vInk.a) * mix(1.0, lit.g, 0.5) * (1.0 - seam * 0.45);
  color.rgb = mix(color.rgb, uBackground, vFade);
}`
