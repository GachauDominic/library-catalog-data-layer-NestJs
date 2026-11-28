declare const describe: (name: string, fn: () => void) => void;
declare const it: (name: string, fn: () => void) => void;
declare const expect: (value: number) => { toBe(expected: number): void };

import { calculateFine } from "./fine-calculator.js";

describe("calculateFine", () => {
  it("returns zero on time and charges for each late day", () => {
    const due = new Date("2026-01-10T12:00:00.000Z");
    expect(calculateFine(due, new Date("2026-01-10T12:00:00.000Z"), 2)).toBe(0);
    expect(calculateFine(due, new Date("2026-01-12T12:00:00.000Z"), 2)).toBe(4);
  });
});
