// One line of the customer list. It's plain data, so a page can send it to the browser.
export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  // Both are empty when the customer has no address.
  town: string;
  postcode: string;
}
