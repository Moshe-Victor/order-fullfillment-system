import { expect, test } from "vitest";

import { SignInUseCase } from "@/modules/users/application/use-cases/sign-in.use-case";
import { AuthenticationError } from "@/shared/domain/errors/domain.errors";

import {
  FakeAuthenticator,
  priya,
  priyasCredentials,
  repositoryWith,
} from "../../fakes";

test("signs in someone with the right password and a role", async () => {
  const authenticator = new FakeAuthenticator();
  const signIn = new SignInUseCase({
    authenticator,
    userRepository: repositoryWith(priya),
  });

  await signIn.execute(priyasCredentials);

  expect(authenticator.signedInUserId).toBe(priya.id);
});

test("rejects a wrong password", async () => {
  const authenticator = new FakeAuthenticator();
  const signIn = new SignInUseCase({
    authenticator,
    userRepository: repositoryWith(priya),
  });

  await expect(
    signIn.execute({ ...priyasCredentials, password: "wrong" }),
  ).rejects.toThrow(AuthenticationError);
  expect(authenticator.signedInUserId).toBeNull();
});

test("signs an account without a role straight back out", async () => {
  const authenticator = new FakeAuthenticator();
  const signIn = new SignInUseCase({
    authenticator,
    userRepository: repositoryWith(),
  });

  await expect(signIn.execute(priyasCredentials)).rejects.toThrow(
    "doesn't have a role yet",
  );
  expect(authenticator.signedInUserId).toBeNull();
});
