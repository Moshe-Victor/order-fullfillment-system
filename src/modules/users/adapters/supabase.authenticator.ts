import {
  isAuthRetryableFetchError,
  type SupabaseClient,
} from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import type {
  Authenticator,
  Credentials,
} from "@/modules/users/application/ports/authenticator";

// Checks passwords with Supabase, which keeps the signed-in user in a cookie.
export class SupabaseAuthenticator implements Authenticator {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async signIn(credentials: Credentials): Promise<string | null> {
    const { data, error } =
      await this.supabase.auth.signInWithPassword(credentials);

    if (error?.code === "invalid_credentials") return null;
    if (error) {
      throw new Error(`Couldn't sign in: ${error.message}`, { cause: error });
    }

    return data.user.id;
  }

  async signOut(): Promise<void> {
    // "local" leaves the same person signed in on their other devices.
    const { error } = await this.supabase.auth.signOut({ scope: "local" });

    if (error) {
      throw new Error(`Couldn't sign out: ${error.message}`, { cause: error });
    }
  }

  async getSignedInUserId(): Promise<string | null> {
    // getClaims() checks that the cookie is genuine. getSession() doesn't, so never use it here.
    const { data, error } = await this.supabase.auth.getClaims();

    // Not being able to reach Supabase is different from being signed out.
    if (isAuthRetryableFetchError(error)) {
      throw new Error(`Couldn't check who is signed in: ${error.message}`, {
        cause: error,
      });
    }

    return data?.claims.sub ?? null;
  }
}
