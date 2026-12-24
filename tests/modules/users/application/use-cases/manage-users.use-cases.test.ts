import { expect, test } from "vitest";

import { AddUserUseCase } from "@/modules/users/application/use-cases/add-user.use-case";
import { ChangeUserUseCase } from "@/modules/users/application/use-cases/change-user.use-case";
import { GetUserUseCase } from "@/modules/users/application/use-cases/get-user.use-case";
import { ListUsersUseCase } from "@/modules/users/application/use-cases/list-users.use-case";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import {
  danielsAccount,
  FakeUserAccountRepository,
  priyasAccount,
} from "../../fakes";

const newId = "20000000-0000-4000-8000-000000000009";
const shopId = "10000000-0000-4000-8000-000000000002";
const zoe = {
  name: "Zoe Marsh",
  email: "Zoe@example.com",
  password: "a made-up password",
  roles: ["fulfilment"],
  locationId: shopId,
};

function setUp() {
  const userAccountRepository = new FakeUserAccountRepository(
    priyasAccount,
    danielsAccount,
  );

  return {
    userAccountRepository,
    addUser: new AddUserUseCase({
      userAccountRepository,
      idGenerator: { generate: () => newId },
    }),
    changeUser: new ChangeUserUseCase({ userAccountRepository }),
  };
}

test("lists users in name order", async () => {
  const { userAccountRepository } = setUp();
  const users = await new ListUsersUseCase({ userAccountRepository }).execute();

  expect(users.map(({ name }) => name)).toEqual(["Daniel Reed", "Priya Shah"]);
});

test("finds a user, and says so when there isn't one", async () => {
  const { userAccountRepository } = setUp();
  const getUser = new GetUserUseCase({ userAccountRepository });

  await expect(getUser.execute(priyasAccount.id)).resolves.toEqual(
    priyasAccount,
  );
  await expect(getUser.execute("not-a-user")).rejects.toThrow(NotFoundError);
});

test("adds shop staff with where they work", async () => {
  const { addUser, userAccountRepository } = setUp();
  await addUser.execute(zoe);

  expect(userAccountRepository.accounts.at(-1)).toEqual({
    id: newId,
    name: "Zoe Marsh",
    email: "zoe@example.com",
    roles: ["fulfilment"],
    locationId: shopId,
  });
  expect(userAccountRepository.passwords["zoe@example.com"]).toBe(zoe.password);
});

test("a location is only kept for warehouse and shop staff", async () => {
  const { addUser } = setUp();

  await expect(
    addUser.execute({ ...zoe, roles: ["sales"] }),
  ).resolves.toMatchObject({ locationId: null });
});

test.each([
  ["no role", { roles: [] }, ValidationError],
  ["shop staff with no location", { locationId: null }, ValidationError],
  ["a short password", { password: "short" }, ValidationError],
  ["an email that's taken", { email: "PRIYA@example.com" }, ConflictError],
])("doesn't add a user with %s", async (_reason, change, error) => {
  const { addUser, userAccountRepository } = setUp();

  await expect(addUser.execute({ ...zoe, ...change })).rejects.toThrow(error);
  expect(userAccountRepository.accounts).toHaveLength(2);
});

test("changes someone's name and roles", async () => {
  const { changeUser, userAccountRepository } = setUp();
  await changeUser.execute(
    priyasAccount.id,
    { name: "Priya Patel", roles: ["sales", "manager"], locationId: null },
    danielsAccount.id,
  );

  expect(userAccountRepository.accounts[0]).toEqual({
    ...priyasAccount,
    name: "Priya Patel",
    roles: ["sales", "manager"],
  });
});

test("admins can give themselves another role, but can't stop being an admin", async () => {
  const { changeUser, userAccountRepository } = setUp();
  const change = (...roles: string[]) =>
    changeUser.execute(
      danielsAccount.id,
      { name: "Daniel Reed", roles, locationId: null },
      danielsAccount.id,
    );

  await change("admin", "sales");
  await expect(change("sales")).rejects.toThrow(
    "You can't remove your own admin role",
  );
  expect(userAccountRepository.accounts[1].roles).toEqual(["admin", "sales"]);
});

test("another admin's role can be removed", async () => {
  const { changeUser } = setUp();

  await expect(
    changeUser.execute(
      danielsAccount.id,
      { name: "Daniel Reed", roles: ["sales"], locationId: null },
      priyasAccount.id,
    ),
  ).resolves.toMatchObject({ roles: ["sales"] });
});

test("changing a user who doesn't exist says so", async () => {
  const { changeUser } = setUp();

  await expect(
    changeUser.execute(
      newId,
      { name: "Zoe Marsh", roles: ["sales"], locationId: null },
      danielsAccount.id,
    ),
  ).rejects.toThrow(NotFoundError);
});
