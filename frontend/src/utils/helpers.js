export const str = (val) => (val !== null && val !== undefined ? String(val) : '');
export const int = (val) => Math.round(Number(val) || 0);
