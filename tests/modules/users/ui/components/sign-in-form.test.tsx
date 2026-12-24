import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { SignInForm } from "@/modules/users/ui/components/sign-in-form";

test("shows what went wrong and keeps the email", async () => {
  render(
    <SignInForm
      action={async (_state, form) => ({
        email: String(form.get("email")),
        error: "The email or password isn't right.",
      })}
    />,
  );

  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "priya@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "wrong" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "The email or password isn't right.",
  );
  expect(screen.getByLabelText("Email")).toHaveValue("priya@example.com");
  expect(screen.getByLabelText("Password")).toHaveValue("");
});
