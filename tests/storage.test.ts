import { beforeEach, describe, expect, it } from "vitest";
import {
  aggregateCategoryStats,
  clearProgress,
  createEmptyProgress,
  getStrugglingQuestionIds,
  isStruggling,
  loadProgress,
  parseProgress,
  parseSettings,
  recordAnswer,
  recordRecentQuestions,
  recordRound,
  saveProgress,
  STORAGE_KEYS,
  type Progress,
} from "../src/lib/storage";
import { STORAGE_SCHEMA_VERSION } from "../src/lib/config";

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns empty progress on corrupted or foreign-schema data", () => {
    expect(parseProgress(null).questions).toEqual({});
    expect(parseProgress("not json").questions).toEqual({});
    expect(parseProgress(JSON.stringify({ version: 999, questions: {} })).questions).toEqual({});
  });

  it("drops broken records but keeps valid ones", () => {
    const raw = JSON.stringify({
      version: STORAGE_SCHEMA_VERSION,
      questions: {
        good: { correct: 2, wrong: 1, streak: 0, lastAnsweredAt: 10 },
        bad: { correct: "x" },
      },
      recentQuestionIds: ["a", "b", "a"],
      rounds: [
        {
          kind: "round",
          category: "ownership",
          difficulty: "beginner",
          total: 10,
          correct: 8,
          finishedAt: 1,
        },
        { kind: "nope" },
      ],
    });
    const progress = parseProgress(raw);
    expect(progress.questions).toEqual({
      good: { correct: 2, wrong: 1, streak: 0, lastAnsweredAt: 10 },
    });
    expect(progress.recentQuestionIds).toEqual(["a", "b", "a"]);
    expect(progress.rounds).toHaveLength(1);
  });

  it("records answers, streaks and review targets", () => {
    let progress: Progress = createEmptyProgress();
    progress = recordAnswer(progress, "q1", false, 100);
    progress = recordAnswer(progress, "q1", false, 200);
    expect(isStruggling(progress, "q1")).toBe(true);
    expect(getStrugglingQuestionIds(progress)).toEqual(["q1"]);

    progress = recordAnswer(progress, "q1", true, 300);
    expect(isStruggling(progress, "q1")).toBe(true);
    progress = recordAnswer(progress, "q1", true, 400);
    expect(isStruggling(progress, "q1")).toBe(false);
  });

  it("keeps recent ids deduped and capped", () => {
    let progress = createEmptyProgress();
    progress = recordRecentQuestions(progress, ["a", "b", "a"]);
    expect(progress.recentQuestionIds).toEqual(["a", "b"]);
    progress = recordRecentQuestions(progress, ["b", "c"]);
    expect(progress.recentQuestionIds.slice(0, 3)).toEqual(["b", "c", "a"]);
  });

  it("records rounds newest first with a cap", () => {
    let progress = createEmptyProgress();
    for (let i = 0; i < 60; i += 1) {
      progress = recordRound(progress, {
        kind: "round",
        category: "all",
        difficulty: "all",
        total: 10,
        correct: i % 10,
        finishedAt: i,
      });
    }
    expect(progress.rounds).toHaveLength(50);
    expect(progress.rounds[0]?.finishedAt).toBe(59);
  });

  it("aggregates category stats", () => {
    let progress = createEmptyProgress();
    progress = recordAnswer(progress, "q1", true);
    progress = recordAnswer(progress, "q2", false);
    const stats = aggregateCategoryStats(
      progress,
      new Map([
        ["q1", "ownership" as const],
        ["q2", "borrow" as const],
      ]),
    );
    expect(stats[0]?.category).toBe("borrow");
    expect(stats[0]?.accuracy).toBe(0);
  });

  it("round-trips through localStorage and tolerates failures", () => {
    const progress = recordAnswer(createEmptyProgress(), "q1", true);
    expect(saveProgress(progress)).toBe(true);
    expect(loadProgress().questions).toEqual(progress.questions);
    const stored = window.localStorage.getItem(STORAGE_KEYS.progress);
    expect(stored).toBe(JSON.stringify({ ...progress, version: STORAGE_SCHEMA_VERSION }));
    expect(clearProgress()).toBe(true);
    expect(loadProgress().questions).toEqual({});
  });
});

describe("parseSettings", () => {
  it("falls back to defaults for invalid values", () => {
    expect(parseSettings(null)).toEqual({ language: "ja", theme: "system", sound: true });
    expect(
      parseSettings(
        JSON.stringify({
          version: STORAGE_SCHEMA_VERSION,
          language: "fr",
          theme: "neon",
          sound: "yes",
        }),
      ),
    ).toEqual({ language: "ja", theme: "system", sound: true });
  });

  it("accepts valid values", () => {
    const parsed = parseSettings(
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION,
        language: "en",
        theme: "dark",
        sound: false,
      }),
    );
    expect(parsed).toEqual({ language: "en", theme: "dark", sound: false });
  });
});
