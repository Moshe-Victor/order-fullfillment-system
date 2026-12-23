// Business errors that every module shares, so callers can tell what went wrong from the error's type.

// The data breaks a business rule, such as a blank name.
export class ValidationError extends Error {}
