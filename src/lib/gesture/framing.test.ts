import { expect, it } from "vitest";
import { framing } from "./recording";

const hand = (top: number, bottom: number) => [{ x: 0.5, y: top }, { x: 0.5, y: bottom }];

it("tells where a hand is in the picture", () => {
  expect(framing([])).toBe("none");
  expect(framing([hand(0.3, 0.7)])).toBe("good");
  expect(framing([hand(0.5, 0.6)])).toBe("far");
  expect(framing([hand(0.6, 1.1)])).toBe("cut");
  expect(framing([hand(0.3, 0.7), hand(0.5, 0.55)])).toBe("good");
});
