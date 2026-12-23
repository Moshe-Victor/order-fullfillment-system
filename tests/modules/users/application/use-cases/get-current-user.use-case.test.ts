import { expect, test } from "vitest";

import { GetCurrentUserUseCase } from "@/modules/users/application/use-cases/get-current-user.use-case";

import { FakeAuthenticator, priya, repositoryWith } from "../../fakes";

test.each([
  ["the signed-in user", priya.id, [priya], priya],
  ["nobody when no one is signed in", null, [priya], null],
  ["nobody when the account has no role", priya.id, [], null],
])("finds %s", async (_case, signedInUserId, users, expected) => {
  const authenticator = new FakeAuthenticator();
  authenticator.signedInUserId = signedInUserId;
  const getCurrentUser = new GetCurrentUserUseCase({
    authenticator,
    userRepository: repositoryWith(...users),
  });

  expect(await getCurrentUser.execute()).toBe(expected);
});
