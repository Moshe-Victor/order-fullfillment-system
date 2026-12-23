import {describe, expect, test} from "vitest";
import {SystemClock} from "../../../../src/shared/infrastructure/services/system.clock.ts";

describe('SystemClock', () => {
    test('returns the current system time', () => {
        const before = Date.now();
        const now = new SystemClock().now();
        const after = Date.now();

        expect(now).toBeInstanceOf(Date);
        expect(now.getTime()).toBeGreaterThanOrEqual(before);
        expect(now.getTime()).toBeLessThanOrEqual(after);
    });
});
