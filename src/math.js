export const tau = Math.PI * 2;
export const clamp = value => Math.max(0, Math.min(1, value));
export const ease = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
export const mix = (from, to, ratio) => from + (to - from) * ratio;
