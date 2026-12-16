/**
 * ゲーム進行の純粋ロジック。
 *
 * React に依存させず、状態遷移をすべて純粋関数として実装する。
 * これにより「二重回答」「最終問題」「挟まれた選択肢 ID」などの境界を
 * `tests/game.test.ts` で直接検証できる。
 *
 * 形式は 2 つ:
 * - `round`: 10 問。回答 → 即時解説 → 次へ
 * - `review`: 最大 10 問。間違えた問題の解き直し
 */
import type { Category, Difficulty, Question } from "../types/question";
import { QUESTIONS_PER_ROUND, REVIEW_MAX_QUESTIONS } from "./config";

/** 出題条件。 */
export type QuestionFilter = {
  category: Category | "all";
  difficulty: Difficulty | "all";
};

/** プレイ形式。 */
export type GameFormat = "round" | "review";

/** ゲームの進行フェーズ。 */
export type GamePhase = "answering" | "revealed" | "finished";

/** 1 問分の結果。 */
export type QuestionResult = {
  questionId: string;
  /** 選んだ選択肢 ID。 */
  selectedChoiceId: string | null;
  correct: boolean;
  /** 回答にかかった時間（ミリ秒）。 */
  durationMs: number;
};

/** ゲーム全体の状態。 */
export type GameState = {
  format: GameFormat;
  filter: QuestionFilter;
  /** 出題順に並んだ問題。 */
  questions: readonly Question[];
  /** 現在の問題インデックス。 */
  index: number;
  phase: GamePhase;
  results: readonly QuestionResult[];
  selectedChoiceId: string | null;
};

/** 開始に必要な入力。 */
export type StartGameInput = {
  format: GameFormat;
  filter: QuestionFilter;
  questions: readonly Question[];
  random?: () => number;
};

/** 問題の正解選択肢 ID。compile 形式は二択、その他は `answer` フィールド。 */
export function getCorrectChoiceId(question: Question): string {
  if (question.kind === "compile") {
    return question.compiles ? "compiles" : "does-not-compile";
  }
  return question.answer ?? "";
}

/** 二択の固定選択肢 ID。 */
export const COMPILE_CHOICE_IDS = {
  compiles: "compiles",
  no: "does-not-compile",
} as const;

/** 配列から重複なく `count` 件を抽選する（Fisher–Yates）。元配列は変更しない。 */
export function pickRandom<T>(
  items: readonly T[],
  count: number,
  random: () => number = Math.random,
): T[] {
  const pool = [...items];
  const take = Math.min(Math.max(count, 0), pool.length);

  for (let i = 0; i < take; i += 1) {
    const j = i + Math.floor(random() * (pool.length - i));
    const a = pool[i];
    const b = pool[j];
    if (a !== undefined && b !== undefined) {
      pool[i] = b;
      pool[j] = a;
    }
  }

  return pool.slice(0, take);
}

/**
 * 直近出題した問題を避けて抽選する。
 *
 * 未出題の問題を優先し、足りなければ出題済みから補充する。
 */
export function pickWithHistory<T extends { id: string }>(
  items: readonly T[],
  count: number,
  recentIds: readonly string[],
  random: () => number = Math.random,
): T[] {
  const recent = new Set(recentIds);
  const fresh = items.filter((item) => !recent.has(item.id));
  const used = items.filter((item) => recent.has(item.id));

  const pickedFresh = pickRandom(fresh, count, random);
  if (pickedFresh.length >= count) {
    return pickedFresh;
  }

  const remaining = count - pickedFresh.length;
  return [...pickedFresh, ...pickRandom(used, remaining, random)];
}

/** ラウンドを開始する。 */
export function startGame(input: StartGameInput): GameState {
  const random = input.random ?? Math.random;
  const count = input.format === "review" ? REVIEW_MAX_QUESTIONS : QUESTIONS_PER_ROUND;
  const questions = pickRandom(input.questions, count, random);

  if (questions.length === 0) {
    throw new Error("出題できる問題がありません。");
  }

  return {
    format: input.format,
    filter: input.filter,
    questions,
    index: 0,
    phase: "answering",
    results: [],
    selectedChoiceId: null,
  };
}

/** 現在の問題を返す（終了後は最後の問題）。 */
export function currentQuestion(state: GameState): Question {
  const question = state.questions[state.index] ?? state.questions[state.questions.length - 1];
  if (question === undefined) {
    throw new Error("問題が存在しません。");
  }
  return question;
}

/** 現在の問題が最後かどうか。 */
export function isLastQuestion(state: GameState): boolean {
  return state.index >= state.questions.length - 1;
}

/** 回答済み（採点済み）かどうか。 */
export function isAnswered(state: GameState): boolean {
  return state.phase !== "answering";
}

/**
 * 回答を確定する。
 *
 * すでに採点済み、または終了済みなら状態を変えずに返す（二重回答防止）。
 * 選択肢の不正な ID も無視する。
 */
export function answer(state: GameState, choiceId: string): GameState {
  if (state.phase !== "answering") {
    return state;
  }

  const question = currentQuestion(state);
  if (!isValidChoice(question, choiceId)) {
    return state;
  }

  const correct = choiceId === getCorrectChoiceId(question);
  const result: QuestionResult = {
    questionId: question.id,
    selectedChoiceId: choiceId,
    correct,
    durationMs: 0,
  };

  return {
    ...state,
    phase: "revealed",
    selectedChoiceId: choiceId,
    results: [...state.results, result],
  };
}

/** 選択肢 ID がその問題の有効な選択肢か。 */
export function isValidChoice(question: Question, choiceId: string): boolean {
  return getChoices(question).some((choice) => choice.id === choiceId);
}

/** 選択肢を返す（compile 形式は固定の二択）。 */
export function getChoices(question: Question): readonly { id: string; key: string }[] {
  if (question.kind === "compile") {
    return [
      { id: COMPILE_CHOICE_IDS.compiles, key: "choiceCompiles" },
      { id: COMPILE_CHOICE_IDS.no, key: "cannotCompile" },
    ];
  }
  return (question.choices ?? []).map((choice) => ({ id: choice.id, key: choice.id }));
}

/** 回答時間を記録する（テスト・計測用）。 */
export function withDuration(state: GameState, durationMs: number): GameState {
  if (state.results.length === 0) {
    return state;
  }
  const results = [...state.results];
  const last = results[results.length - 1];
  if (last !== undefined) {
    results[results.length - 1] = { ...last, durationMs: Math.max(0, Math.round(durationMs)) };
  }
  return { ...state, results };
}

/** 次の問題へ進む。最後の問題なら結果画面へ移る。未回答のまま呼ばれた場合は何もしない。 */
export function next(state: GameState): GameState {
  if (state.phase !== "revealed") {
    return state;
  }

  if (isLastQuestion(state)) {
    return { ...state, phase: "finished" };
  }

  const nextIndex = state.index + 1;
  const question = state.questions[nextIndex];
  if (question === undefined) {
    return { ...state, phase: "finished" };
  }

  return {
    ...state,
    index: nextIndex,
    phase: "answering",
    selectedChoiceId: null,
  };
}

/** 集計結果。 */
export type GameSummary = {
  total: number;
  correctCount: number;
  /** 正答率（0〜1）。問題数 0 のときは 0。 */
  accuracy: number;
};

/** 結果画面用の集計を返す。未回答分は total に含めない。 */
export function summarize(state: GameState): GameSummary {
  const total = state.results.length;
  const correctCount = state.results.filter((result) => result.correct).length;

  return {
    total,
    correctCount,
    accuracy: total === 0 ? 0 : correctCount / total,
  };
}

/** 正答率をパーセント表記にする（小数切り捨て）。 */
export function formatAccuracy(accuracy: number): string {
  return `${Math.floor(accuracy * 100)}%`;
}

/** 間違えた問題の ID を返す（復習の導線に使う）。 */
export function missedQuestionIds(state: GameState): string[] {
  return state.results.filter((result) => !result.correct).map((result) => result.questionId);
}
