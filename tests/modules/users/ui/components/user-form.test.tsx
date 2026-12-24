import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { UserForm } from "@/modules/users/ui/components/user-form";

import { danielsAccount } from "../../fakes";

const locations = [
  { id: "10000000-0000-4000-8000-000000000001", name: "Main Warehouse" },
  { id: "10000000-0000-4000-8000-000000000002", name: "High Street Shop" },
];

test("only asks where someone works if they're warehouse or shop staff", () => {
  render(<UserForm locations={locations} action={async () => ({})} />);
  expect(screen.queryByLabelText("Works at")).not.toBeInTheDocument();

  fireEvent.click(screen.getByLabelText("Warehouse and shop staff"));
  expect(screen.getByLabelText("Works at")).toBeRequired();

  fireEvent.click(screen.getByLabelText("Warehouse and shop staff"));
  expect(screen.queryByLabelText("Works at")).not.toBeInTheDocument();
});

test("your own admin role is locked, and is still sent", async () => {
  const action = vi.fn(async (_state: object, form: FormData) => ({
    error: form.getAll("roles").join(" and "),
  }));
  render(
    <UserForm
      user={danielsAccount}
      isYourself
      locations={locations}
      action={action}
    />,
  );

  expect(screen.getByLabelText("Admin")).toBeDisabled();
  expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  fireEvent.click(screen.getByLabelText("Sales staff"));
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("sales and admin"),
  );
});
