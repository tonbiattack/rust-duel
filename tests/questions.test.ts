import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import schema from "../schema/question.schema.json";
import { allQuestions, countByCategory, filterQuestions } from "../src/lib/questions";
import { CATEGORIES, QUESTION_KINDS } from "../src/types/question";
import type { Category, Question } from "../src/types/question";

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

describe("question data", () => {
  it("has 100 questions with the expected per-category counts", () => {
    const counts = countByCategory();
    expect(allQuestions).toHaveLength(100);
    expect(counts).toEqual({
      ownership: 15,
      borrow: 15,
      lifetime: 15,
      types: 10,
      traits: 10,
      patterns: 10,
      "option-result": 10,
      "smart-pointer": 5,
      concurrency: 5,
      async: 5,
    });
    for (const category of CATEGORIES) {
      expect(counts[category]).toBeGreaterThan(0);
    }
  });

  it("validates every question against the JSON schema", () => {
    const failures: string[] = [];
    for (const question of allQuestions as unknown[]) {
      if (!validate(question)) {
        const text = JSON.stringify(validate.errors, null, 2);
        failures.push(`${JSON.stringify(question)}\n${text}`);
      }
    }
    expect(failures).toHaveLength(0);
  });

  it("has unique ids, both languages, and one valid reference per question", () => {
    const ids = new Set<string>();
    for (const question of allQuestions) {
      expect(ids.has(question.id)).toBe(false);
      ids.add(question.id);
      expect(question.explanation.ja.length).toBeGreaterThan(0);
      expect(question.explanation.en.length).toBeGreaterThan(0);
      expect(question.why.ja.length).toBeGreaterThan(0);
      expect(question.why.en.length).toBeGreaterThan(0);
      expect(question.pitfall.ja.length).toBeGreaterThan(0);
      expect(question.pitfall.en.length).toBeGreaterThan(0);
      expect(question.references.length).toBeGreaterThan(0);
      for (const reference of question.references) {
        expect(reference.url.startsWith("https://doc.rust-lang.org/")).toBe(true);
      }
    }
  });

  it("has valid choices and answers for non-compile kinds", () => {
    for (const question of allQuestions) {
      if (question.kind === "compile") {
        expect(question.choices).toBeUndefined();
        expect(question.answer).toBeUndefined();
        continue;
      }
      const choices = question.choices ?? [];
      expect(choices.length).toBeGreaterThanOrEqual(2);
      const choiceIds = new Set(choices.map((choice) => choice.id));
      expect(question.answer).toBeDefined();
      expect(choiceIds.has(question.answer ?? "")).toBe(true);
    }
  });

  it("has at least 10 questions with an ownership diagram", () => {
    const withDiagram = allQuestions.filter((question) => question.diagram !== undefined);
    expect(withDiagram.length).toBeGreaterThanOrEqual(10);
    for (const question of withDiagram) {
      const diagram = question.diagram;
      if (diagram === undefined) {
        continue;
      }
      const lineCount = question.code.split("\n").length;
      expect(diagram.steps.length).toBeGreaterThan(0);
      for (const step of diagram.steps) {
        expect(step.line).toBeGreaterThanOrEqual(1);
        expect(step.line).toBeLessThanOrEqual(lineCount);
      }
    }
  });

  it("keeps the success/failure mix balanced (neither side dominates)", () => {
    const compiles = allQuestions.filter((question) => question.compiles).length;
    expect(compiles).toBeGreaterThanOrEqual(30);
    expect(compiles).toBeLessThanOrEqual(70);
  });

  it("covers every question kind", () => {
    for (const kind of QUESTION_KINDS) {
      expect(filterQuestions({ category: "all", difficulty: "all", kind }).length).toBeGreaterThan(
        0,
      );
    }
  });

  it("supports filtering by category and difficulty", () => {
    const ownership = filterQuestions({ category: "ownership", difficulty: "all" });
    expect(ownership.every((question) => question.category === "ownership")).toBe(true);
    const beginners = filterQuestions({ category: "all", difficulty: "beginner" });
    expect(beginners.every((question) => question.difficulty === "beginner")).toBe(true);
  });
});

// Keep a couple of type-level helpers exercised for the linter.
function categoryOf(question: Question): Category {
  return question.category;
}

describe("data helper", () => {
  it("maps questions to real categories", () => {
    expect(typeof categoryOf(allQuestions[0] as Question)).toBe("string");
  });
});
