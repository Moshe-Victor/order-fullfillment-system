// Tells the time. Tests use their own version, so they can choose what day it is.
export interface Clock {
  now(): Date;
}
