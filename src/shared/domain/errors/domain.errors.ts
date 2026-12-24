// Business errors that every module shares, so callers can tell what went wrong from the error's type.

// The data breaks a business rule, such as a blank name.
export class ValidationError extends Error {}

// The app can't accept who someone says they are, such as when a password is wrong.
export class AuthenticationError extends Error {}

// The thing asked for doesn't exist, such as a product with an unknown id.
export class NotFoundError extends Error {}

// Something already saved gets in the way, such as another product with the same name.
export class ConflictError extends Error {}
