import type { Size } from "@/shared/domain/sizes";

// Every category, with the letters its codes start with and the sizes it can come in.
export const categories = {
  "T-shirts": { letters: "TSH", sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  Shirts: { letters: "SHI", sizes: ["S", "M", "L", "XL", "XXL"] },
  Knitwear: { letters: "KNI", sizes: ["S", "M", "L", "XL"] },
  Hoodies: { letters: "HOO", sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  Jackets: { letters: "JAC", sizes: ["S", "M", "L", "XL"] },
  Jeans: { letters: "JEA", sizes: ["28", "30", "32", "34", "36", "38"] },
  Trousers: { letters: "TRO", sizes: ["28", "30", "32", "34", "36", "38"] },
  Dresses: { letters: "DRE", sizes: ["XS", "S", "M", "L", "XL"] },
  Skirts: { letters: "SKI", sizes: ["XS", "S", "M", "L", "XL"] },
  Hats: { letters: "HAT", sizes: ["One size"] },
  "Scarves and gloves": { letters: "SCA", sizes: ["One size"] },
  Bags: { letters: "BAG", sizes: ["One size"] },
  Belts: { letters: "BEL", sizes: ["S", "M", "L"] },
  Socks: { letters: "SOC", sizes: ["One size"] },
  Accessories: { letters: "ACC", sizes: ["One size"] },
} satisfies Record<string, { letters: string; sizes: Size[] }>;

export type Category = keyof typeof categories;

// Every colour, with the letters that stand for it in a code.
export const colours = {
  Black: "BLK",
  White: "WHT",
  Navy: "NVY",
  Grey: "GRY",
  Blue: "BLU",
  Green: "GRN",
  Red: "RED",
  Pink: "PNK",
  Cream: "CRM",
  Brown: "BRN",
  Burgundy: "BUR",
  Khaki: "KHA",
};

export type Colour = keyof typeof colours;

export function isCategory(value: string): value is Category {
  return Object.hasOwn(categories, value);
}

export function isColour(value: string): value is Colour {
  return Object.hasOwn(colours, value);
}

// Makes a code such as TSH-001-BLU-M: category, product number, colour, size.
export function makeCode(input: {
  category: Category;
  productNumber: number;
  colour: Colour;
  size: Size;
}): string {
  return [
    categories[input.category].letters,
    String(input.productNumber).padStart(3, "0"),
    colours[input.colour],
    input.size === "One size" ? "ONE" : input.size,
  ].join("-");
}

// Reads the product number back out of a code. Gives 0 if the code doesn't have one.
export function productNumberIn(code: string): number {
  return Number(/^[A-Z]+-(\d+)-/.exec(code)?.[1] ?? 0);
}
