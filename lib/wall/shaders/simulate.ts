import { HEAD, MAX_PUSHES } from './common'

/**
 * One step of physics. Each pin has a spring that takes it to the height it wants,
 * plus a ripple shared with its neighbours.
 */
export const SIMULATE = /* glsl */ `${HEAD}
uniform sampler2D uState; // height, its speed, ripple and its speed
uniform sampler2D uAim;
uniform ivec2 uGrid;
uniform float uStep;      // seconds, 0 jumps to the final place
uniform float uDensity;
uniform float uFirm;      // how fast pins follow a picture that moves, 1 is soft
uniform float uKick;      // speed that the edge of a new picture gives to the pins
uniform vec4 uPushes[${MAX_PUSHES}]; // cell, radius and force
uniform int uPushCount;
out vec4 state;

float rippleAt(ivec2 cell) { return texelFetch(uState, clamp(cell, ivec2(0), uGrid - 1), 0).b; }

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  state = texelFetch(uState, at, 0);
  vec4 aim = texelFetch(uAim, at, 0);
  if (uStep == 0.0) {
    state = vec4(aim.r, 0.0, 0.0, 0.0);
    return;
  }

  float stiffness = 95.0 * uFirm * (0.75 + noise(vec2(at)) * 0.5);
  state.g += ((aim.r - state.r) * stiffness - state.g * 12.0 * sqrt(uFirm)) * uStep + aim.b * uKick;
  state.r += state.g * uStep;

  float around = rippleAt(at + ivec2(1, 0)) + rippleAt(at - ivec2(1, 0)) + rippleAt(at + ivec2(0, 1)) + rippleAt(at - ivec2(0, 1));
  float pull = 3000.0 * uDensity * uDensity * (around - 4.0 * state.b);
  state.a += (pull - 16.0 * state.b - 2.1 * state.a) * uStep;
  for (int i = 0; i < uPushCount; i++) {
    vec2 away = (vec2(at) - uPushes[i].xy) / uPushes[i].z;
    state.a += uPushes[i].w * exp(-dot(away, away) * 1.6);
  }
  state.b += state.a * uStep;
}`
