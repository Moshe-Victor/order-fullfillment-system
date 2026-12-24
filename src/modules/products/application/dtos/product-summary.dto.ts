// One line of the products list. It's plain data, so a page can send it to the browser.
export interface ProductSummary {
  id: string;
  name: string;
  category: string;
  pricePence: number;
  colours: string[];
  sizes: string[];
  codes: string[];
}
