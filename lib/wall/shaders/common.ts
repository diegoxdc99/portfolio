/** Start of every shader. */
export const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

// A fixed random number for each pin.
float noise(vec2 cell) { return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); }
`

/** Clicks whose ring of light is still on the wall. */
export const MAX_RINGS = 6
/** Pushes that fit in one frame. */
export const MAX_PUSHES = 8
