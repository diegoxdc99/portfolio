import { HEAD } from './common'

/**
 * Turns the picture of the scene into what each pin wants to be. A new picture spreads from one
 * point: the pins it has not reached yet keep the previous one.
 */
export const SETTLE = /* glsl */ `${HEAD}
uniform sampler2D uShape;   // red is height, green is amber light, blue is light of its own
uniform sampler2D uColor;
uniform sampler2D uMedia;   // frame of a video
uniform vec4 uFrame;        // cell where the video starts and its size, 0 without video
uniform vec2 uCrop;         // part of the video that is shown, from top to bottom
uniform sampler2D uContour; // distance to the outline of the portrait
uniform float uWave;        // distance between the waves that leave the outline, 0 for none
uniform sampler2D uInk;
uniform sampler2D uAim;
uniform vec2 uOrigin;
uniform vec2 uFront;        // how far the picture had spread, and how far it is now
uniform vec2 uEase;         // how fast color and light change
uniform float uDepth;       // height of a fully raised pin, in cells
uniform float uDensity;
uniform float uTime;

layout(location = 0) out vec4 ink; // color and light of its own
layout(location = 1) out vec4 aim; // height, amber light, and whether the picture just arrived

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec2 cell = vec2(at);
  ink = texelFetch(uInk, at, 0);
  aim = vec4(texelFetch(uAim, at, 0).rg, 0.0, 1.0);
  // Read before any condition: the GPU compares neighbours to choose the size of the frame.
  vec2 uv = (cell + 0.5 - uFrame.xy) / max(uFrame.zw, vec2(1.0));
  vec3 frame = texture(uMedia, vec2(uv.x, uCrop.x + uv.y * uCrop.y)).rgb;
  float order = distance(cell, uOrigin) + noise(cell) * 26.0 * uDensity;
  if (order > uFront.y) return;

  vec3 shape = texelFetch(uShape, at, 0).rgb;
  vec3 color = texelFetch(uColor, at, 0).rgb;
  float height = shape.r;

  // Brighter areas of a video stand out more.
  if (uFrame.z > 0.0 && all(greaterThanEqual(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
    color = frame;
    height = 0.12 + dot(color, vec3(0.35, 0.5, 0.15)) * 0.62;
    shape.b = 0.22;
  }

  // Rings leave the outline of the person and cross the whole wall.
  float away = uWave > 0.0 ? texelFetch(uContour, at, 0).r : 0.0;
  if (away > 0.0) {
    float crest = pow(0.5 + 0.5 * sin((away / uWave - uTime * 0.22) * 6.28318), 3.0);
    // Flat next to the person, so the outline stays clean.
    float strength = (1.0 - exp(-away / (uWave * 0.53))) / (1.0 + away * 0.3 / uWave);
    height = 0.024 + 0.2 * crest * strength;
  }

  // Slow swell of the whole wall.
  vec2 place = cell / uDensity;
  height *= uDepth;
  height += sin(place.x * 0.055 + uTime * 0.5) * sin(place.y * 0.07 - uTime * 0.37) * 0.55 * uDensity;

  ink = mix(ink, vec4(color, shape.b), uEase.x);
  aim = vec4(height, mix(aim.g, shape.g, uEase.y), step(uFront.x, order), 1.0);
}`
