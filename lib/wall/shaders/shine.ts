import { HEAD, MAX_RINGS } from './common'

/**
 * How much light reaches each pin. A pin is the pixel of this wall, so its shadows are
 * worked out once per pin: that is cheap, and they never flicker.
 */
export const SHINE = /* glsl */ `${HEAD}
uniform sampler2D uState;
uniform sampler2D uAim;
uniform sampler2D uPast;  // the last result: its blue is the height, and it has smaller blurred copies
uniform sampler2D uAmber; // the last light, also with blurred copies
uniform ivec2 uGrid;
uniform vec3 uSun;     // direction towards the light: right, down and out of the wall
uniform vec4 uLamp;    // cell and height of the pointer lamp, and whether it is on
uniform vec4 uRings[${MAX_RINGS}]; // cell, radius and strength
uniform int uRingCount;
uniform float uDepth;
uniform float uDensity;

layout(location = 0) out vec4 light; // amber, sky, sun and lamp
layout(location = 1) out vec4 form;  // direction of the relief, its height, and amber light that comes from other pins

const float TURN = 6.28318;
// Closer pins are skipped, or the small steps of a smooth relief would shade each other.
const float NEAR = 2.2;
const float TALL = 1.6; // heights go from below the wall to this many times a raised pin

float heightAt(vec2 cell) {
  vec4 state = texelFetch(uState, clamp(ivec2(cell), ivec2(0), uGrid - 1), 0);
  return state.r + state.b;
}

/** Height around a far point. Blurred, or the shape of the obstacles would show up several times. */
float softHeightAt(vec2 cell, float size) {
  return (textureLod(uPast, (cell + 0.5) / vec2(uGrid), log2(size)).b * TALL - 0.3) * uDepth;
}

/** Free space between the relief and a ray of light. Far obstacles leave softer shadows. */
float gapAt(vec2 cell, float height, vec2 way, float slope, float t) {
  return 0.5 + (height + slope * t - heightAt(cell + way * t + 0.5)) * 2.4 / (t * 0.3 + 1.0);
}

/** Walks towards a light and keeps the narrowest gap. */
float reach(vec2 cell, float height, vec2 way, float slope, float far, float most) {
  int steps = int(clamp(far / 1.4, 6.0, most));
  float gap = 1.0;
  float before = NEAR;
  vec2 around = vec2(NEAR); // last free step, and the one with the narrowest gap
  for (int i = 1; i <= steps; i++) {
    float t = NEAR + (far - NEAR) * float(i - 1) / float(steps - 1);
    float next = gapAt(cell, height, way, slope, t);
    if (next < gap) {
      gap = next;
      around = vec2(before, t);
    }
    if (gap <= 0.0) return 0.0;
    before = t;
  }
  // The edge of the obstacle is somewhere between two steps. Without this, shadows have bands.
  for (int i = 0; i < 4 && gap < 1.0; i++) {
    float middle = (around.x + around.y) * 0.5;
    float next = gapAt(cell, height, way, slope, middle);
    if (next < gap) {
      gap = next;
      around.y = middle;
    } else {
      around.x = middle;
    }
  }
  return smoothstep(0.0, 1.0, gap);
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float height = heightAt(cell);

  // Sky: in every direction, the tallest neighbour hides a part of it.
  float hidden = 0.0;
  for (int i = 0; i < 8; i++) {
    vec2 way = vec2(cos(float(i) * TURN / 8.0), sin(float(i) * TURN / 8.0));
    float close = 1.2 * uDensity;
    float horizon = max(0.0, (heightAt(cell + way * close + 0.5) - height) / close);
    for (float far = 3.0 * uDensity; far < 16.0 * uDensity; far *= 1.9) {
      horizon = max(horizon, (softHeightAt(cell + way * far, far * 0.7) - height) / far);
    }
    hidden += horizon / sqrt(1.0 + horizon * horizon);
  }

  float across = length(uSun.xy);
  float sun = reach(cell, height, uSun.xy / across, uSun.z / across, max(4.0, (uDepth * 1.25 - height) * across / uSun.z), 36.0);

  float lamp = 0.0;
  if (uLamp.w > 0.0) {
    vec2 to = uLamp.xy - cell;
    float far = max(4.0, length(to));
    lamp = reach(cell, height, to / far, (uLamp.z - height) / far, far, 18.0);
  }

  // Slope of the relief over a few pins, so the light follows the shape and not the steps.
  vec2 slope = vec2(0.0);
  for (int i = 1; i <= 2; i++) {
    float far = float(i);
    slope.x += (heightAt(cell - vec2(far, 0.0)) - heightAt(cell + vec2(far, 0.0))) / (4.0 * far);
    slope.y += (heightAt(cell + vec2(0.0, far)) - heightAt(cell - vec2(0.0, far))) / (4.0 * far);
  }
  slope /= 1.0 + length(slope);

  float amber = texelFetch(uAim, ivec2(cell), 0).g;
  for (int i = 0; i < uRingCount; i++) {
    float off = (distance(cell, uRings[i].xy) - uRings[i].z) / (1.6 * uDensity);
    amber += uRings[i].w * exp(-off * off);
  }

  light = vec4(min(1.0, amber), 1.0 - hidden / 8.0, sun, lamp);
  // Pins that glow light up the ones around them, less and less with the distance.
  vec2 uv = (cell + 0.5) / vec2(uGrid);
  float level = log2(uDensity);
  float spill = textureLod(uAmber, uv, 2.4 + level).r * 0.3
              + textureLod(uAmber, uv, 3.6 + level).r * 0.5
              + textureLod(uAmber, uv, 5.0 + level).r * 0.8;
  form = vec4(slope * 0.5 + 0.5, (height / uDepth + 0.3) / TALL, spill / 1.6);
}`
