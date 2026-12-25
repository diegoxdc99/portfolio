/** Every line is a ribbon built from its index, so no geometry has to be sent. */
export const VERTEX = `#version 300 es
precision highp float;
uniform sampler2D uRelief;
uniform vec2 uSize;
uniform vec3 uPhoto;      // left, top and side of the photo, in pixels
uniform vec3 uPointer;    // position and strength
uniform vec2 uTilt;
uniform float uTime;
uniform float uRise;
uniform float uDepart;    // how far the first screen has scrolled away
uniform float uSpacing;
uniform float uPixel;     // size of a device pixel
uniform int uSegments;
uniform vec2 uClear;      // the text area, from x to x
uniform float uFloor;     // where the portrait fades out, only on narrow screens
out float vAcross;
out float vHalf;
out float vTone;
out float vAlpha;

vec4 reliefAt(vec2 point) {
  vec2 uv = (point - uPhoto.xy) / uPhoto.z;
  bool isPhoto = all(greaterThan(uv, vec2(0.004))) && all(lessThan(uv, vec2(0.996)));
  return isPhoto ? texture(uRelief, uv) : vec4(0.0);
}

void main() {
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float along = float(gl_VertexID / 2) / float(uSegments);
  vec2 at = vec2(along * uSize.x, (float(gl_InstanceID) - 6.0) * uSpacing);

  float height = reliefAt(at).g;

  // Each line rises a moment after the one below it.
  float order = clamp(at.y / uSize.y, 0.0, 1.0);
  float rise = smoothstep(0.0, 1.0, clamp(uRise * 1.9 - (1.0 - order) * 0.9, 0.0, 1.0));

  // Slow swell of the empty paper.
  float swell = sin(at.x * 0.0052 + uTime * 0.32 + at.y * 0.011)
              + sin(at.x * 0.0117 - uTime * 0.21 + at.y * 0.0043) * 0.6
              + sin(at.x * 0.0021 + at.y * 0.017 - uTime * 0.17) * 0.8;

  vec2 away = (at - uPointer.xy) / 150.0;
  float touch = exp(-dot(away, away)) * uPointer.z;

  // The line bends over the relief, and takes the light of the place where it ends
  // up. That keeps every feature exactly where the photo has it.
  height *= rise;
  vec2 place = at - vec2(0.0, height * uPhoto.z * 0.034);
  vec4 relief = reliefAt(place);
  place.y += swell * 3.2 * (1.0 - relief.b) * (1.0 - relief.a * 0.8) - touch * 13.0;

  // Turning the head and leaving the page do move the features, by their real depth.
  float depth = (height - 0.5) * relief.b;
  place += depth * uTilt * uPhoto.z * vec2(0.034, 0.02);
  place.y -= height * uPhoto.z * 0.15 * uDepart;

  float tone = pow(relief.r, 1.35) * rise;
  float halo = relief.a * rise;
  float person = relief.b * rise;
  float ink = mix(0.1 + halo * 0.36, 0.05 + tone * 0.86, person);
  vHalf = max(0.3, 0.5 * uSpacing * (ink + touch * 0.12));

  float quiet = mix(0.16, 0.5, smoothstep(uClear.x, uClear.y, at.x));
  vAlpha = mix(quiet + halo * 0.35 + touch * 0.3, 0.3 + tone * 0.7, person);
  vAlpha *= 1.0 - smoothstep(uFloor - uSize.y * 0.16, uFloor, at.y) * 0.9;
  vAlpha *= smoothstep(0.0, 0.25, uRise);
  vTone = max(tone, halo * 0.5);

  vAcross = side * (vHalf + uPixel);
  place.y += vAcross;
  gl_Position = vec4(place / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

export const FRAGMENT = `#version 300 es
precision highp float;
uniform float uPixel;
in float vAcross;
in float vHalf;
in float vTone;
in float vAlpha;
out vec4 color;

const vec3 STEEL = vec3(0.42, 0.46, 0.52);
const vec3 CERAMIC = vec3(0.95, 0.95, 0.93);

void main() {
  float edge = clamp((vHalf - abs(vAcross)) / uPixel + 0.5, 0.0, 1.0);
  float alpha = edge * vAlpha;
  color = vec4(mix(STEEL, CERAMIC, smoothstep(0.0, 0.75, vTone)) * alpha, alpha);
}`
