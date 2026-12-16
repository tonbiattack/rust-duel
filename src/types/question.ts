/**
 * Rust Duel の問題データ型。
 *
 * 問題データは `src/data/questions/*.json` に置き、JSON Schema
 * (`schema/question.schema.json`) と rustc 検証スクリプト
 * (`scripts/verify-questions.mjs`) の両方で品質を担保する。
 */

/** UI と問題文の言語。 */
export type Lang = "ja" | "en";

/** 日英の対になったテキスト。 */
export type Localized = {
  ja: string;
  en: string;
};

/** 難易度。 */
export type Difficulty = "beginner" | "intermediate" | "advanced";

/** 問題カテゴリ（Issue #2 の配分単位）。 */
export const CATEGORIES = [
  "ownership",
  "borrow",
  "lifetime",
  "types",
  "traits",
  "patterns",
  "option-result",
  "smart-pointer",
  "concurrency",
  "async",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, Localized> = {
  ownership: { ja: "所有権・Move・Copy", en: "Ownership, Move & Copy" },
  borrow: { ja: "借用・NLL", en: "Borrowing & NLL" },
  lifetime: { ja: "ライフタイム", en: "Lifetimes" },
  types: { ja: "型推論・型変換", en: "Type Inference & Conversion" },
  traits: { ja: "Trait・Generics", en: "Traits & Generics" },
  patterns: { ja: "match・パターン", en: "match & Patterns" },
  "option-result": { ja: "Option・Result", en: "Option & Result" },
  "smart-pointer": { ja: "スマートポインタ", en: "Smart Pointers" },
  concurrency: { ja: "Send・Sync", en: "Send & Sync" },
  async: { ja: "async・await", en: "async & await" },
};

export const DIFFICULTIES: readonly Difficulty[] = ["beginner", "intermediate", "advanced"];

export const DIFFICULTY_LABELS: Record<Difficulty, Localized> = {
  beginner: { ja: "初級", en: "Beginner" },
  intermediate: { ja: "中級", en: "Intermediate" },
  advanced: { ja: "上級", en: "Advanced" },
};

/** 出題形式。compile が基本の二択、残りは Issue #4 の発展形式。 */
export type QuestionKind = "compile" | "error-cause" | "fix-choice" | "output";

export const QUESTION_KINDS: readonly QuestionKind[] = [
  "compile",
  "error-cause",
  "fix-choice",
  "output",
];

export const KIND_LABELS: Record<QuestionKind, Localized> = {
  compile: { ja: "コンパイル可否", en: "Will it compile?" },
  "error-cause": { ja: "エラー原因", en: "Error cause" },
  "fix-choice": { ja: "修正案", en: "Pick the fix" },
  output: { ja: "出力予測", en: "Predict the output" },
};

export const KIND_DESCRIPTIONS: Record<QuestionKind, Localized> = {
  compile: {
    ja: "コードがコンパイルを通るか、エラーになるかを二択で答える。",
    en: "Decide whether the code compiles or fails.",
  },
  "error-cause": {
    ja: "コンパイルエラーになる原因として正しいものを選ぶ。",
    en: "Pick the reason the compiler rejects this code.",
  },
  "fix-choice": {
    ja: "直すとコンパイルが通る修正案を選ぶ。",
    en: "Pick the change that makes the code compile.",
  },
  output: {
    ja: "実行したときに標準出力へ出る内容を選ぶ。",
    en: "Pick what the program prints to stdout.",
  },
};

/** 選択肢。fix-choice ではコード片を `code` に持つ。 */
export type Choice = {
  id: string;
  label: Localized;
  code?: string;
};

/** 公式資料への参照。 */
export type Reference = {
  label: string;
  url: string;
};

/** 所有権の状態（図解用）。 */
export type ValueState = "alive" | "moved" | "borrowed" | "borrowed_mut" | "dropped" | "uninit";

export const VALUE_STATE_LABELS: Record<ValueState, Localized> = {
  alive: { ja: "有効", en: "alive" },
  moved: { ja: "移動済み", en: "moved" },
  borrowed: { ja: "借用中", en: "borrowed" },
  borrowed_mut: { ja: "可変借用中", en: "mutably borrowed" },
  dropped: { ja: "破棄済み", en: "dropped" },
  uninit: { ja: "未初期化", en: "uninitialized" },
};

/** 図解の 1 ステップ。コードの行番号とその時点の変数状態を対応させる。 */
export type DiagramStep = {
  line: number;
  states: Record<string, ValueState>;
  note: Localized;
};

/** 所有権移動・借用範囲・drop・ライフタイムを図解するデータ。 */
export type OwnershipDiagram = {
  title: Localized;
  steps: DiagramStep[];
};

/** rustc が出力する主要診断の要旨（回答後に表示する）。 */
export type RustcDiagnostic = {
  code: string;
  message: string;
};

/** 1 問分の問題データ。 */
export type Question = {
  id: string;
  category: Category;
  difficulty: Difficulty;
  kind: QuestionKind;
  crateType?: "bin" | "lib";
  code: string;
  compiles: boolean;
  errorCode: string | null;
  /** rustc から実測した主要診断。verify-questions.mjs で生成・検証する。 */
  diagnostic?: RustcDiagnostic;
  expectedOutput?: string;
  prompt?: Localized;
  choices?: Choice[];
  answer?: string;
  explanation: Localized;
  why: Localized;
  fix?: string;
  pitfall: Localized;
  references: Reference[];
  diagram?: OwnershipDiagram;
};
