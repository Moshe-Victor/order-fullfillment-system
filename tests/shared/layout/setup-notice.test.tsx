import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { SetupNotice } from "@/shared/layout/setup-notice";

test("lists the settings that still need fixing", () => {
  render(<SetupNotice problems={["NEXT_PUBLIC_SUPABASE_URL is missing"]} />);

  expect(
    screen.getByText("The database isn't connected yet"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("NEXT_PUBLIC_SUPABASE_URL is missing"),
  ).toBeInTheDocument();
});

test("shows nothing once everything is set up", () => {
  const { container } = render(<SetupNotice problems={[]} />);

  expect(container).toBeEmptyDOMElement();
});
