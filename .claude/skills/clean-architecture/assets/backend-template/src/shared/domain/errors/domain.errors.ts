/*
* These are shared domain errors that represent validation failures and allow us to
* distinguish between errors based on their meaning.
* */
export class ValidationError extends Error {}
export class ConflictError extends Error {}
export class NotFoundError extends Error {}