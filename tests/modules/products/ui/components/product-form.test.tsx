import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { ProductForm } from "@/modules/products/ui/components/product-form";

test("offers the sizes that go with the category, all chosen", () => {
  render(<ProductForm action={async () => ({})} />);

  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "Belts" },
  });

  const sizes = within(screen.getByRole("group", { name: "Sizes" }));
  expect(sizes.getAllByRole("checkbox")).toHaveLength(3);
  for (const size of ["S", "M", "L"]) {
    expect(sizes.getByLabelText(size)).toBeChecked();
  }
});
