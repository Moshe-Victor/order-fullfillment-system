// Made-up data for the sandbox page only.
export interface SampleProduct {
  name: string;
  colour: string;
  size: string;
  price: number;
  stock: number;
}

export const sampleProducts: SampleProduct[] = [
  { name: "Cotton T-shirt", colour: "White", size: "M", price: 14, stock: 86 },
  { name: "Denim jacket", colour: "Blue", size: "L", price: 65, stock: 12 },
  {
    name: "Wool scarf",
    colour: "Grey",
    size: "One size",
    price: 22.5,
    stock: 40,
  },
  {
    name: "Canvas tote bag",
    colour: "Natural",
    size: "One size",
    price: 9.99,
    stock: 0,
  },
  { name: "Linen shirt", colour: "Green", size: "S", price: 38, stock: 27 },
];

export const sampleSteps = [
  "Draft",
  "Confirmed",
  "Picking",
  "Packed",
  "Dispatched",
  "Delivered",
];
