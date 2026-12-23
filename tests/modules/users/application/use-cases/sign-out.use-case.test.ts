import { expect, test } from "vitest";

import { SignOutUseCase } from "@/modules/users/application/use-cases/sign-out.use-case";

import { FakeAuthenticator, priya } from "../../fakes";

test("signs the current user out", async () => {
  const authenticator = new FakeAuthenticator();
  authenticator.signedInUserId = priya.id;

  await new SignOutUseCase({ authenticator }).execute();

  expect(authenticator.signedInUserId).toBeNull();
});
