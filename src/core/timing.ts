/** Frame and time conversions. Frames are always whole numbers. */

export const secondsToFrames = (seconds: number, fps: number): number => Math.round(seconds * fps);

export const msToFrames = (ms: number, fps: number): number => Math.round((ms / 1000) * fps);

export const framesToMs = (frames: number, fps: number): number => (frames / fps) * 1000;

/** Clamp `value` into [min, max]. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Stagger offsets for `count` items, `step` frames apart, in reading order.
 * Returns the frame each item starts at, relative to `start`.
 */
export const staggerFrames = (count: number, step: number, start = 0): number[] =>
  Array.from({length: Math.max(0, count)}, (_, i) => start + i * step);
