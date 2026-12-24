import type { Clock } from "@/shared/domain/services/clock";

// Uses the time on the computer that runs the app.
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
