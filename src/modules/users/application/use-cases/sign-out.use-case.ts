import type { Authenticator } from "@/modules/users/application/ports/authenticator";

export interface SignOutDependencies {
  authenticator: Authenticator;
}

// Signs the current user out.
export class SignOutUseCase {
  private readonly authenticator: Authenticator;

  constructor({ authenticator }: SignOutDependencies) {
    this.authenticator = authenticator;
  }

  async execute(): Promise<void> {
    await this.authenticator.signOut();
  }
}
