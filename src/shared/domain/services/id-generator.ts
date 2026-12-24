// Makes the id for something new. Tests use their own version, so they know which ids to expect.
export interface IdGenerator {
  generate(): string;
}
