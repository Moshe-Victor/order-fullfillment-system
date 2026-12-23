import "server-only";

type LogDetails = Record<string, unknown>;

// One place for server messages, so where they go can change later without touching other code.
// Never log passwords, keys or customers' personal details.
export const logger = {
  info: (message: string, details: LogDetails = {}) =>
    console.info(`[info] ${message}`, details),
  warn: (message: string, details: LogDetails = {}) =>
    console.warn(`[warn] ${message}`, details),
  error: (message: string, details: LogDetails = {}) =>
    console.error(`[error] ${message}`, details),
};
