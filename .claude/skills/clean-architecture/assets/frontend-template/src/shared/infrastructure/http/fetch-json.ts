// Infrastructure helper shared by every HTTP repository. Sends a request, parses the JSON body and turns
// error responses into the shared domain errors (400 -> ValidationError, 404 -> NotFoundError, 409 -> ConflictError).
// Without it, each repository would repeat the same status handling and leak HTTP details into the use cases.

import {ConflictError, NotFoundError, ValidationError} from "../../domain/errors/domain.errors.ts";

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export async function fetchJson<T>(fetchFn: FetchFn, url: string, init?: RequestInit): Promise<T | undefined> {
    const response = await fetchFn(url, {
        ...init,
        headers: init?.body === undefined ? init?.headers : {'Content-Type': 'application/json', ...init?.headers},
    });

    if (response.status === 204) {
        return undefined;
    }

    const body: unknown = await response.json().catch(() => undefined);

    if (response.ok) {
        return body as T;
    }

    const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Request failed with status ${response.status}.`;

    if (response.status === 400) throw new ValidationError(message);
    if (response.status === 404) throw new NotFoundError(message);
    if (response.status === 409) throw new ConflictError(message);

    // Not a business failure (network, server error): let the presentation layer show a generic message.
    throw new Error(message);
}
