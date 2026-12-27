import { expect, it } from "vitest";
import { bestRun, currentRun } from "./score";

it("counts right answers in a row, now and at best", () => {
  expect([currentRun([]), bestRun([])]).toEqual([0, 0]);
  expect(currentRun([true, true])).toBe(2);
  expect(currentRun([true, true, false])).toBe(0);
  expect(currentRun([false, true])).toBe(1);
  expect(bestRun([true, true, true, false, true])).toBe(3);
});
