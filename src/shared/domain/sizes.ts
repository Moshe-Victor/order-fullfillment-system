// Every size a product can come in, smallest first. The numbers are waist sizes in inches.
export const sizes = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "28",
  "30",
  "32",
  "34",
  "36",
  "38",
  "One size",
] as const;

export type Size = (typeof sizes)[number];

export function isSize(value: string): value is Size {
  return sizes.some((size) => size === value);
}

// For sorting: smaller sizes come first.
export function compareSizes(a: Size, b: Size): number {
  return sizes.indexOf(a) - sizes.indexOf(b);
}
