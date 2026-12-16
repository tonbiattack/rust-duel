/**
 * 問題データの読み込みと索引。
 *
 * `src/data/questions/*.json` を静的に読み込み、ID 重複や必須項目の欠落を
 * 起動時に検出する。本番ビルドでは JSON がバンドルへ含まれるため、
 * GitHub Pages で外部 API や別ファイル取得は不要。
 */
import ownership from "../data/questions/ownership.json";
import borrow from "../data/questions/borrow.json";
import lifetime from "../data/questions/lifetime.json";
import types from "../data/questions/types.json";
import traits from "../data/questions/traits.json";
import patterns from "../data/questions/patterns.json";
import optionResult from "../data/questions/option-result.json";
import smartPointer from "../data/questions/smart-pointer.json";
import concurrency from "../data/questions/concurrency.json";
import asyncData from "../data/questions/async.json";
import type { Category, Difficulty, Question, QuestionKind } from "../types/question";

/** カテゴリファイル → 問題配列。 */
export const QUESTIONS_BY_FILE: Record<Category, readonly unknown[]> = {
  ownership,
  borrow,
  lifetime,
  types,
  traits,
  patterns,
  "option-result": optionResult,
  "smart-pointer": smartPointer,
  concurrency,
  async: asyncData,
};

/** 全問題（読み込み時に軽く検証する）。 */
export const allQuestions: readonly Question[] = Object.values(QUESTIONS_BY_FILE).flatMap((items) =>
  items.map((item) => parseQuestion(item)),
);

function parseQuestion(value: unknown): Question {
  if (typeof value !== "object" || value === null) {
    throw new Error("問題データがオブジェクトではない");
  }
  const question = value as Question;
  if (typeof question.id !== "string" || typeof question.code !== "string") {
    throw new Error("問題データに id / code がない");
  }
  return question;
}

const byId = new Map<string, Question>();
for (const question of allQuestions) {
  if (byId.has(question.id)) {
    throw new Error(`問題 ID が重複している: ${question.id}`);
  }
  byId.set(question.id, question);
}

/** ID で問題を取得する。 */
export function getQuestionById(id: string): Question | undefined {
  return byId.get(id);
}

/** ID 一覧から問題を取得する（存在しない ID は除外）。 */
export function getQuestionsByIds(ids: readonly string[]): Question[] {
  const result: Question[] = [];
  for (const id of ids) {
    const question = byId.get(id);
    if (question !== undefined) {
      result.push(question);
    }
  }
  return result;
}

/** 条件で絞り込む。 */
export function filterQuestions(filter: {
  category: Category | "all";
  difficulty: Difficulty | "all";
  kind?: QuestionKind | "all";
}): Question[] {
  return allQuestions.filter(
    (question) =>
      (filter.category === "all" || question.category === filter.category) &&
      (filter.difficulty === "all" || question.difficulty === filter.difficulty) &&
      (filter.kind === undefined || filter.kind === "all" || question.kind === filter.kind),
  );
}

/** 問題 ID → カテゴリ の索引。 */
export const categoryIndex: ReadonlyMap<string, Category> = new Map(
  allQuestions.map((question) => [question.id, question.category]),
);

/** カテゴリ別の問題数。 */
export function countByCategory(): Record<Category, number> {
  const counts = {} as Record<Category, number>;
  for (const question of allQuestions) {
    counts[question.category] = (counts[question.category] ?? 0) + 1;
  }
  return counts;
}

/** 難易度別の問題数。 */
export function countByDifficulty(): Record<Difficulty, number> {
  const counts = {} as Record<Difficulty, number>;
  for (const question of allQuestions) {
    counts[question.difficulty] = (counts[question.difficulty] ?? 0) + 1;
  }
  return counts;
}

/** 形式別の問題数。 */
export function countByKind(): Record<QuestionKind, number> {
  const counts = {} as Record<QuestionKind, number>;
  for (const question of allQuestions) {
    counts[question.kind] = (counts[question.kind] ?? 0) + 1;
  }
  return counts;
}
