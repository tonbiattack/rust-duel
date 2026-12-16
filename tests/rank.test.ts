import { describe, expect, it } from "vitest";
import { nextRankGoal, rankForAccuracy } from "../src/lib/rank";

describe("rankForAccuracy", () => {
  it("maps accuracy to S/A/B/C ranks", () => {
    expect(rankForAccuracy(1)).toBe("S");
    expect(rankForAccuracy(0.9)).toBe("S");
    expect(rankForAccuracy(0.89)).toBe("A");
    expect(rankForAccuracy(0.75)).toBe("A");
    expect(rankForAccuracy(0.74)).toBe("B");
    expect(rankForAccuracy(0.5)).toBe("B");
    expect(rankForAccuracy(0.49)).toBe("C");
    expect(rankForAccuracy(0)).toBe("C");
  });
});

describe("nextRankGoal", () => {
  it("returns null for no answers and for the top rank", () => {
    expect(nextRankGoal(0, 0, 0)).toBeNull();
    expect(nextRankGoal(1, 10, 10)).toBeNull();
    expect(nextRankGoal(0.9, 10, 9)).toBeNull();
  });

  it("counts how many more correct answers reach the next rank", () => {
    expect(nextRankGoal(0.7, 10, 7)).toEqual({ next: "A", needed: 1 });
    expect(nextRankGoal(0.8, 10, 8)).toEqual({ next: "S", needed: 1 });
    expect(nextRankGoal(0.4, 10, 4)).toEqual({ next: "B", needed: 1 });
    expect(nextRankGoal(0.1, 10, 1)).toEqual({ next: "B", needed: 4 });
    expect(nextRankGoal(0.2, 10, 2)).toEqual({ next: "B", needed: 3 });
  });

  it("never asks for zero or negative questions", () => {
    const goal = nextRankGoal(0.75, 10, 7);
    expect(goal).toEqual({ next: "S", needed: 2 });
    expect(goal?.needed ?? 0).toBeGreaterThan(0);
  });
});
