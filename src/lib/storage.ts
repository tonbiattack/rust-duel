/**
 * localStorage の読み書き（保存形式のバージョン管理つき）。
 *
 * 保存するのは UI 設定と学習の進捗:
 * - 言語・テーマ等の設定（Settings）
 * - 問題ごとの正誤履歴（Review の出題に使う）
 * - 直近出題した問題 ID（未出題優先の抽選に使う）
 * - ラウンド履歴（結果画面・進捗表示用、上限あり）
 *
 * 壊れたデータ・容量超過・localStorage 無効のいずれでも
 * **通常プレイを止めない**ことを最優先。読み込みは常に既定値へフォールバックし、
 * 書き込み失敗は握りつぶす。スキーマ版が違うデータは安全側に倒して読み捨てる。
 */
import {
  RECENT_HISTORY_LIMIT,
  REVIEW_MASTERED_STREAK,
  STORAGE_KEY_PREFIX,
  STORAGE_SCHEMA_VERSION,
} from "./config";
import { normalizeUiLang, type UiLang } from "./i18n";
import { CATEGORIES, DIFFICULTIES, type Category, type Difficulty } from "../types/question";

export type ThemePreference = "system" | "light" | "dark";

/** UI 設定。 */
export type Settings = {
  language: UiLang;
  theme: ThemePreference;
  /** 回答時の効果音を鳴らすか。 */
  sound: boolean;
};

/** 1 問分の学習記録。 */
export type QuestionRecord = {
  /** 正解した回数。 */
  correct: number;
  /** 不正解だった回数。 */
  wrong: number;
  /** 直近の連続正解数（誤答でリセット）。 */
  streak: number;
  /** 最後に回答した時刻（epoch ms）。 */
  lastAnsweredAt: number;
};

/** ラウンド履歴 1 件分。 */
export type RoundRecord = {
  kind: "round" | "review";
  category: Category | "all";
  difficulty: Difficulty | "all";
  total: number;
  correct: number;
  finishedAt: number;
};

/** 保存データ全体。 */
export type Progress = {
  version: number;
  /** 問題 ID → 学習記録。 */
  questions: Record<string, QuestionRecord>;
  /** 直近出題した問題 ID（新しい順）。 */
  recentQuestionIds: string[];
  /** 直近のラウンド履歴（新しい順、上限あり）。 */
  rounds: RoundRecord[];
};

/** 設定キー。 */
export const STORAGE_KEYS = {
  progress: `${STORAGE_KEY_PREFIX}:progress`,
  settings: `${STORAGE_KEY_PREFIX}:settings`,
} as const;

/** 空の進捗データ。 */
export function createEmptyProgress(): Progress {
  return {
    version: STORAGE_SCHEMA_VERSION,
    questions: {},
    recentQuestionIds: [],
    rounds: [],
  };
}

/** 既定の設定。 */
export function createDefaultSettings(): Settings {
  return { language: normalizeUiLang(undefined), theme: "system", sound: true };
}

/** localStorage が使えるか（プライベートモード等で例外になる環境がある）。 */
export function isStorageAvailable(): boolean {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return false;
    }
    const probe = `${STORAGE_KEY_PREFIX}:probe`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** 値が有限の非負整数か。 */
function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** レコードの全フィールドが妥当か（書き込み側で使う）。 */
function isValidRecord(value: unknown): value is QuestionRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    isNonNegativeInt(record.correct) &&
    isNonNegativeInt(record.wrong) &&
    isNonNegativeInt(record.streak) &&
    isNonNegativeInt(record.lastAnsweredAt)
  );
}

/** 1 件分の学習記録として妥当なら返す。 */
function parseQuestionRecord(value: unknown): QuestionRecord | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    !isNonNegativeInt(record.correct) ||
    !isNonNegativeInt(record.wrong) ||
    !isNonNegativeInt(record.streak) ||
    !isNonNegativeInt(record.lastAnsweredAt)
  ) {
    return null;
  }
  return {
    correct: record.correct,
    wrong: record.wrong,
    streak: record.streak,
    lastAnsweredAt: record.lastAnsweredAt,
  };
}

/** ラウンド履歴として妥当なら返す。 */
function parseRoundRecord(value: unknown): RoundRecord | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const kind = record.kind;
  if (kind !== "round" && kind !== "review") {
    return null;
  }
  const category = record.category;
  if (category !== "all" && !(CATEGORIES as readonly string[]).includes(String(category))) {
    return null;
  }
  const difficulty = record.difficulty;
  if (difficulty !== "all" && !(DIFFICULTIES as readonly string[]).includes(String(difficulty))) {
    return null;
  }
  if (
    !isNonNegativeInt(record.total) ||
    !isNonNegativeInt(record.correct) ||
    !isNonNegativeInt(record.finishedAt)
  ) {
    return null;
  }
  return {
    kind,
    category: category as Category | "all",
    difficulty: difficulty as Difficulty | "all",
    total: record.total,
    correct: Math.min(record.correct, record.total),
    finishedAt: record.finishedAt,
  };
}

/**
 * 保存データを検証して復元する。
 *
 * 壊れている項目は捨て、残った妥当な項目だけを使う。
 * 全体が壊れていれば空の進捗を返す。スキーマ版が違う場合も読み捨てる。
 */
export function parseProgress(raw: string | null): Progress {
  if (raw === null || raw.trim().length === 0) {
    return createEmptyProgress();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return createEmptyProgress();
  }

  if (typeof parsed !== "object" || parsed === null) {
    return createEmptyProgress();
  }

  const data = parsed as Record<string, unknown>;
  const progress = createEmptyProgress();

  // スキーマバージョンが違う場合は読み捨てる（互換性より安全側に倒す）
  if (data.version !== STORAGE_SCHEMA_VERSION) {
    return progress;
  }

  if (typeof data.questions === "object" && data.questions !== null) {
    for (const [id, value] of Object.entries(data.questions as Record<string, unknown>)) {
      const record = parseQuestionRecord(value);
      if (record !== null) {
        progress.questions[id] = record;
      }
    }
  }

  if (Array.isArray(data.recentQuestionIds)) {
    progress.recentQuestionIds = data.recentQuestionIds
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .slice(0, RECENT_HISTORY_LIMIT);
  }

  if (Array.isArray(data.rounds)) {
    progress.rounds = data.rounds
      .map(parseRoundRecord)
      .filter((round): round is RoundRecord => round !== null)
      .slice(0, 50);
  }

  return progress;
}

/** 設定の検証。壊れた値を既定値で埋める。 */
export function parseSettings(raw: string | null): Settings {
  const defaults = createDefaultSettings();
  if (raw === null || raw.trim().length === 0) {
    return defaults;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return defaults;
  }
  const data = parsed as Record<string, unknown>;
  if (data.version !== STORAGE_SCHEMA_VERSION) {
    return defaults;
  }
  const theme = data.theme;
  return {
    language: normalizeUiLang(data.language),
    theme: theme === "light" || theme === "dark" || theme === "system" ? theme : defaults.theme,
    sound: typeof data.sound === "boolean" ? data.sound : defaults.sound,
  };
}

/** 進捗を読み込む。失敗時は空の進捗を返す。 */
export function loadProgress(): Progress {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return createEmptyProgress();
    }
    return parseProgress(window.localStorage.getItem(STORAGE_KEYS.progress));
  } catch {
    return createEmptyProgress();
  }
}

/** 設定を読み込む。失敗時は既定値を返す。 */
export function loadSettings(): Settings {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return createDefaultSettings();
    }
    return parseSettings(window.localStorage.getItem(STORAGE_KEYS.settings));
  } catch {
    return createDefaultSettings();
  }
}

/** 進捗を保存する。失敗しても例外を投げない。 */
export function saveProgress(progress: Progress): boolean {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return false;
    }
    const data: Progress = { ...progress, version: STORAGE_SCHEMA_VERSION };
    window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(data));
    return true;
  } catch {
    // 容量超過・プライベートモードなど。プレイは続行させる。
    return false;
  }
}

/** 設定を保存する。失敗しても例外を投げない。 */
export function saveSettings(settings: Settings): boolean {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return false;
    }
    const data = { version: STORAGE_SCHEMA_VERSION, ...settings };
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** 進捗と設定を消す。失敗しても例外を投げない。 */
export function clearProgress(): boolean {
  try {
    if (typeof window === "undefined" || window.localStorage === undefined) {
      return false;
    }
    window.localStorage.removeItem(STORAGE_KEYS.progress);
    return true;
  } catch {
    return false;
  }
}

/**
 * 1 問の回答を記録する（新しい進捗を返す。保存はしない）。
 */
export function recordAnswer(
  progress: Progress,
  questionId: string,
  correct: boolean,
  now: number = Date.now(),
): Progress {
  const previous = progress.questions[questionId];
  const record: QuestionRecord = {
    correct: (previous?.correct ?? 0) + (correct ? 1 : 0),
    wrong: (previous?.wrong ?? 0) + (correct ? 0 : 1),
    streak: correct ? (previous?.streak ?? 0) + 1 : 0,
    lastAnsweredAt: now,
  };

  return {
    ...progress,
    questions: { ...progress.questions, [questionId]: record },
  };
}

/** 直近出題した問題 ID を記録する（新しい順・上限あり）。 */
export function recordRecentQuestions(
  progress: Progress,
  questionIds: readonly string[],
): Progress {
  const merged = [...questionIds, ...progress.recentQuestionIds];
  const seen = new Set<string>();
  const deduped: string[] = [];

  for (const id of merged) {
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    deduped.push(id);
    if (deduped.length >= RECENT_HISTORY_LIMIT) {
      break;
    }
  }

  return { ...progress, recentQuestionIds: deduped };
}

/** ラウンド履歴を追加する（新しい順・上限 50）。 */
export function recordRound(progress: Progress, round: RoundRecord): Progress {
  return { ...progress, rounds: [round, ...progress.rounds].slice(0, 50) };
}

/** 問題の学習記録を取得する（なければ undefined）。 */
export function getQuestionRecord(
  progress: Progress,
  questionId: string,
): QuestionRecord | undefined {
  return progress.questions[questionId];
}

/** 誤答があり、まだ克服していない問題か。 */
export function isStruggling(progress: Progress, questionId: string): boolean {
  const record = progress.questions[questionId];
  if (record === undefined) {
    return false;
  }
  return record.wrong > 0 && record.streak < REVIEW_MASTERED_STREAK;
}

/** 復習対象の問題 ID を、誤答の多い順に返す。 */
export function getStrugglingQuestionIds(progress: Progress): string[] {
  return Object.entries(progress.questions)
    .filter(([, record]) => record.wrong > 0 && record.streak < REVIEW_MASTERED_STREAK)
    .sort((a, b) => {
      // 誤答が多い順 → 直近に間違えた順
      const wrongDiff = b[1].wrong - a[1].wrong;
      if (wrongDiff !== 0) {
        return wrongDiff;
      }
      return b[1].lastAnsweredAt - a[1].lastAnsweredAt;
    })
    .map(([id]) => id);
}

/** カテゴリ別の成績。 */
export type CategoryStats = {
  category: Category;
  correct: number;
  wrong: number;
  accuracy: number;
};

/** カテゴリ別の成績を集計する。 */
export function aggregateCategoryStats(
  progress: Progress,
  categoryByQuestionId: ReadonlyMap<string, Category>,
): CategoryStats[] {
  const totals = new Map<Category, { correct: number; wrong: number }>();

  for (const [questionId, record] of Object.entries(progress.questions)) {
    const category = categoryByQuestionId.get(questionId);
    if (category === undefined) {
      continue;
    }
    const current = totals.get(category) ?? { correct: 0, wrong: 0 };
    current.correct += record.correct;
    current.wrong += record.wrong;
    totals.set(category, current);
  }

  return [...totals.entries()]
    .map(([category, { correct, wrong }]) => {
      const total = correct + wrong;
      return {
        category,
        correct,
        wrong,
        accuracy: total === 0 ? 0 : correct / total,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy);
}

/** 集計補助: カテゴリ索引を問題一覧から作る。 */
export function buildCategoryIndex(
  questions: readonly { id: string; category: Category }[],
): Map<string, Category> {
  return new Map(questions.map((question) => [question.id, question.category]));
}

export { isValidRecord };
