import {describe, expect, test} from "vitest";
import {CryptoIdGenerator} from "../../../../src/shared/infrastructure/services/crypto.id-generator.ts";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('CryptoIdGenerator', () => {
    test('generates a UUID v4', () => {
        expect(new CryptoIdGenerator().generate()).toMatch(UUID_V4);
    });

    test('generates a different id on each call', () => {
        const generator = new CryptoIdGenerator();

        expect(generator.generate()).not.toBe(generator.generate());
    });
});
