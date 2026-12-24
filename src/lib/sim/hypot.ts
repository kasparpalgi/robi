/**
 * The length of a vector. `Math.hypot` may differ in the last digit from one browser to another, and then two computers with
 * the same island would drift apart (lib/shared-island.ts). A square root may not.
 */
export const hypot = (...v: number[]) => Math.sqrt(v.reduce((sum, d) => sum + d * d, 0));
