import {describe, expect, test} from "vitest";
import {isUuid} from "../../../../src/shared/domain/validators/uuid.validator.ts";

describe('isUuid', () => {
    test.each([
        '11111111-1111-4111-8111-111111111111',
        'ABCDEF01-2345-6789-ABCD-EF0123456789',
    ])('accepts a valid UUID %j', (value) => {
        expect(isUuid(value)).toBe(true);
    });

    test.each([
        '',
        'abc',
        '11111111111141118111111111111111',
        '11111111-1111-4111-8111-11111111111g',
        ' 11111111-1111-4111-8111-111111111111',
    ])('rejects an invalid UUID %j', (value) => {
        expect(isUuid(value)).toBe(false);
    });
});
