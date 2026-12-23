// Infrastructure implementation of the `Clock` domain contract, backed by the runtime's system time.
// It is the only place that calls `new Date()` to obtain "now" for the use cases.
// Without it, the domain contract would have no concrete implementation to inject into the use cases.

import type {Clock} from "../../domain/services/clock.ts";

export class SystemClock implements Clock {
    now(): Date {
        return new Date();
    }
}
