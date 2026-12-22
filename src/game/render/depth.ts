// Draw order. The world sorts by the ground line (y in px, 0..~800); everything else sits above.
export const DEPTH = {
  ground: -10,
  roof: 5000,
  tint: 6000,
  lights: 6100,
  rain: 6200,
  bubble: 7000,
} as const;
