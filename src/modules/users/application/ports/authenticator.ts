export interface Credentials {
  email: string;
  password: string;
}

// What the use cases need from the service that checks passwords and remembers who is signed in.
export interface Authenticator {
  // Returns the user's id, or null if the email or password is wrong.
  signIn(credentials: Credentials): Promise<string | null>;
  signOut(): Promise<void>;
  // Returns null if nobody is signed in.
  getSignedInUserId(): Promise<string | null>;
}
