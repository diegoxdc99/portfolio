import { HEAD } from './common'

/**
 * Takes one or two textures of another size, texel by texel. Some drivers leave rows without
 * writing when they resize a texture on their own, so this does it by hand.
 */
export const COPY = /* glsl */ `${HEAD}
uniform sampler2D uFirst;
uniform sampler2D uSecond;
uniform vec2 uScale; // size of the source for each texel of the target
layout(location = 0) out vec4 first;
layout(location = 1) out vec4 second;

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy * uScale);
  first = texelFetch(uFirst, at, 0);
  second = texelFetch(uSecond, at, 0);
}`
