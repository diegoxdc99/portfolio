import { HEAD } from './common'

/** Halves the picture. The first step also keeps only what is bright enough to bleed. */
export const SHRINK = /* glsl */ `${HEAD}
uniform sampler2D uImage;
uniform vec2 uTexel;
uniform float uFloor; // brightness that starts to bleed, 0 to keep everything
out vec4 color;

vec3 take(vec2 uv) {
  vec3 light = texture(uImage, uv).rgb;
  float peak = max(light.r, max(light.g, light.b));
  // Very bright pixels count less, so a single one does not blink.
  return uFloor > 0.0 ? light * smoothstep(uFloor, uFloor * 1.9, peak) / (1.0 + peak * 0.12) : light;
}

void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 2.0;
  vec3 near = take(uv + uTexel * vec2(-1, -1)) + take(uv + uTexel * vec2(1, -1)) + take(uv + uTexel * vec2(-1, 1)) + take(uv + uTexel * vec2(1, 1));
  vec3 cross_ = take(uv + uTexel * vec2(-2, 0)) + take(uv + uTexel * vec2(2, 0)) + take(uv + uTexel * vec2(0, 2)) + take(uv + uTexel * vec2(0, -2));
  vec3 far = take(uv + uTexel * vec2(-2, -2)) + take(uv + uTexel * vec2(2, -2)) + take(uv + uTexel * vec2(-2, 2)) + take(uv + uTexel * vec2(2, 2));
  color = vec4(near * 0.125 + (take(uv) * 4.0 + cross_ * 2.0 + far) * 0.03125, 1.0);
}`

/** Grows the blurred picture back and adds it to the sharper one. */
export const GROW = /* glsl */ `${HEAD}
uniform sampler2D uImage;
uniform sampler2D uBase;
uniform vec2 uSize;
uniform vec2 uTexel;
out vec4 color;

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 sum = texture(uImage, uv).rgb * 4.0;
  sum += (texture(uImage, uv + uTexel * vec2(1, 0)).rgb + texture(uImage, uv - uTexel * vec2(1, 0)).rgb) * 2.0;
  sum += (texture(uImage, uv + uTexel * vec2(0, 1)).rgb + texture(uImage, uv - uTexel * vec2(0, 1)).rgb) * 2.0;
  sum += texture(uImage, uv + uTexel).rgb + texture(uImage, uv - uTexel).rgb;
  sum += texture(uImage, uv + uTexel * vec2(1, -1)).rgb + texture(uImage, uv + uTexel * vec2(-1, 1)).rgb;
  color = vec4(texture(uBase, uv).rgb + sum / 16.0, 1.0);
}`

/** From light to screen: bleeding, tone, the shade behind the text and a little grain. */
export const TONE = /* glsl */ `${HEAD}
uniform sampler2D uImage;
uniform sampler2D uGlow;
uniform vec2 uSize;
uniform float uBloom;
uniform vec3 uShade;  // color behind the text, as seen on screen
uniform vec3 uText;   // where the text ends, from the left and from the bottom, and strength
uniform float uTime;
out vec4 color;

// ACES curve fitted by Stephen Hill, the one that films use.
vec3 film(vec3 light) {
  light = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * light;
  light = (light * (light + 0.0245786) - 0.000090537) / (light * (0.983729 * light + 0.432951) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * light, 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 light = texture(uImage, uv).rgb + texture(uGlow, uv).rgb * uBloom;
  vec3 seen = film(light * 1.75);
  seen = mix(seen * 12.92, 1.055 * pow(seen, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, seen));

  float left = 1.0 - smoothstep(uText.x * 0.3, uText.x, uv.x);
  float low = 1.0 - smoothstep(uText.y * 0.55, uText.y, uv.y);
  float top = smoothstep(0.86, 1.0, uv.y) * 0.75;
  seen = mix(seen, uShade, max(left * low * uText.z, top));
  float grain = noise(uv * 700.0 + fract(uTime) * 90.0);
  color = vec4(seen + (grain - 0.5) * 0.02, 1.0);
}`
