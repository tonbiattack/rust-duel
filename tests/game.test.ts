import { describe, expect, it } from "vitest";
import {
  answer,
  currentQuestion,
  formatAccuracy,
  getCorrectChoiceId,
  isLastQuestion,
  missedQuestionIds,
  next,
  pickRandom,
  pickWithHistory,
  startGame,
  summarize,
  withDuration,
  type GameState,
} from "../src/lib/game";
import type { Question } from "../src/types/question";

function makeQuestion(id: string, overrides: Partial<Question> = {}): Question {
  return {
    id,
    category: "ownership",
    difficulty: "beginner",
    kind: "compile",
    code: "fn main() {}",
    compiles: true,
    errorCode: null,
    explanation: { ja: "説明", en: "Expl" },
    why: { ja: "理由", en: "Why" },
    pitfall: { ja: "罠", en: "Pitfall" },
    references: [{ label: "Book", url: "https://doc.rust-lang.org/book/" }],
    ...overrides,
  };
}

const sampleQuestions: Question[] = Array.from({ length: 15 }, (_, index) =>
  makeQuestion(`q-${index}`),
);

function startSample(questionCount = 10): GameState {
  return startGame({
    format: "round",
    filter: { category: "all", difficulty: "all" },
    questions: sampleQuestions.slice(0, questionCount),
    random: () => 0,
  });
}

describe("game logic", () => {
  it("startGame picks at most the round size and starts answering", () => {
    const state = startSample();
    expect(state.questions).toHaveLength(10);
    expect(state.phase).toBe("answering");
    expect(state.index).toBe(0);
    expect(currentQuestion(state).id).toBe("q-0");
  });

  it("throws when there is nothing to ask", () => {
    expect(() =>
      startGame({
        format: "round",
        filter: { category: "all", difficulty: "all" },
        questions: [],
      }),
    ).toThrow();
  });

  it("rejects invalid choice ids and double answers", () => {
    const state = startSample();
    expect(answer(state, "nope")).toBe(state);

    const wrong = answer(state, "does-not-compile");
    expect(wrong.phase).toBe("revealed");
    expect(wrong.results[0]?.correct).toBe(false);

    // Second answer on an already revealed question changes nothing.
    expect(answer(wrong, "compiles")).toBe(wrong);
  });

  it("computes the correct choice for compile and non-compile kinds", () => {
    expect(getCorrectChoiceId(makeQuestion("a"))).toBe("compiles");
    expect(getCorrectChoiceId(makeQuestion("b", { compiles: false }))).toBe("does-not-compile");
    expect(
      getCorrectChoiceId(
        makeQuestion("c", {
          kind: "output",
          compiles: true,
          answer: "out-b",
          choices: [
            { id: "out-a", label: { ja: "a", en: "a" } },
            { id: "out-b", label: { ja: "b", en: "b" } },
          ],
        }),
      ),
    ).toBe("out-b");
  });

  it("moves to the next question and finishes after the last one", () => {
    let state = startSample(2);
    state = answer(state, "does-not-compile");
    expect(isLastQuestion(state)).toBe(false);
    state = next(state);
    expect(state.index).toBe(1);
    expect(state.phase).toBe("answering");

    state = answer(state, "compiles");
    expect(isLastQuestion(state)).toBe(true);
    state = next(state);
    expect(state.phase).toBe("finished");
    // next() after finishing stays finished
    expect(next(state)).toBe(state);
  });

  it("records duration only when a result exists", () => {
    const fresh = startSample();
    expect(withDuration(fresh, 100)).toBe(fresh);
    const answered = withDuration(answer(fresh, "compiles"), 42.4);
    expect(answered.results[0]?.durationMs).toBe(42);
  });

  it("summarizes and formats accuracy", () => {
    let state = startSample(3);
    state = answer(state, "compiles");
    state = next(state);
    state = answer(state, "does-not-compile");
    state = next(state);
    state = answer(state, "compiles");
    expect(summarize(state)).toEqual({ total: 3, correctCount: 2, accuracy: 2 / 3 });
    expect(formatAccuracy(2 / 3)).toBe("66%");
    expect(missedQuestionIds(state)).toEqual([state.questions[1]?.id]);
  });

  it("pickRandom and pickWithHistory respect counts and history", () => {
    const picked = pickRandom(sampleQuestions, 5, () => 0);
    expect(picked).toHaveLength(5);
    expect(new Set(picked.map((q) => q.id)).size).toBe(5);

    const fresh = pickWithHistory(sampleQuestions.slice(0, 4), 2, ["q-0", "q-1"], () => 0);
    expect(fresh.every((q) => q.id === "q-2" || q.id === "q-3")).toBe(true);

    const toppedUp = pickWithHistory(sampleQuestions.slice(0, 2), 2, ["q-0", "q-1"], () => 0);
    expect(toppedUp).toHaveLength(2);
  });
});
