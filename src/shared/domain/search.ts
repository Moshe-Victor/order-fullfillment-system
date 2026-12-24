// "T-shirt" can be found as "tshirt", "t" or "shirt", so hyphens don't matter.
function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\s+/)
    .flatMap((word) => [word.replaceAll("-", ""), ...word.split("-")])
    .filter(Boolean);
}

// Finds the items that match every word typed, in any order. A word can be the start of any word in
// the item's text. A single letter must match in full, so "M" means the size.
export function searchByWords<Item>(
  items: Item[],
  search: string,
  getText: (item: Item) => string[],
): Item[] {
  const terms = search
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.replaceAll("-", ""))
    .filter(Boolean);
  if (terms.length === 0) return items;

  return items.filter((item) => {
    const words = getText(item).flatMap(toWords);

    return terms.every((term) =>
      words.some((word) =>
        term.length === 1 ? word === term : word.startsWith(term),
      ),
    );
  });
}
