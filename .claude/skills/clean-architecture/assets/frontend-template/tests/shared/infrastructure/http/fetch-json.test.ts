import {describe, expect, test} from "vitest";
import {fetchJson, type FetchFn} from "../../../../src/shared/infrastructure/http/fetch-json.ts";
import {ConflictError, NotFoundError, ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";

const respondWith = (status: number, body?: unknown): FetchFn =>
    async () => new Response(body === undefined ? null : JSON.stringify(body), {status});

describe('fetchJson', () => {
    test('returns the parsed body of a successful response', async () => {
        await expect(fetchJson(respondWith(200, {id: '1'}), '/x')).resolves.toEqual({id: '1'});
    });

    test('returns undefined for 204 No Content', async () => {
        await expect(fetchJson(respondWith(204), '/x')).resolves.toBeUndefined();
    });

    test('sends JSON bodies with a JSON content type', async () => {
        let sent: RequestInit | undefined;
        const fetchFn: FetchFn = async (_url, init) => {
            sent = init;
            return new Response('{}', {status: 201});
        };

        await fetchJson(fetchFn, '/x', {method: 'POST', body: JSON.stringify({a: 1})});

        expect(sent?.headers).toEqual({'Content-Type': 'application/json'});
    });

    test.each([
        [400, new ValidationError('The name is required.')],
        [404, new NotFoundError('The name is required.')],
        [409, new ConflictError('The name is required.')],
    ])('maps status %i to the matching domain error', async (status, error) => {
        await expect(fetchJson(respondWith(status, {error: 'The name is required.'}), '/x')).rejects.toThrow(error);
    });

    test('throws a generic error with a fallback message for other failures', async () => {
        await expect(fetchJson(respondWith(500), '/x')).rejects.toThrow(new Error('Request failed with status 500.'));
    });
});
