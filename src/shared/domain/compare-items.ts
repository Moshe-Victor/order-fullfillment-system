import { compareSizes, type Size } from "@/shared/domain/sizes";

interface Item {
  productName: string;
  colour: string;
  size: Size;
}

// For sorting: by product name, then colour, then smallest size first.
export function compareItems(a: Item, b: Item): number {
  return (
    a.productName.localeCompare(b.productName, "en-GB") ||
    a.colour.localeCompare(b.colour, "en-GB") ||
    compareSizes(a.size, b.size)
  );
}
