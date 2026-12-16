/**
 * アプリ全体の定数と保存キー。
 */
export const QUESTIONS_PER_ROUND = 10;
export const REVIEW_MAX_QUESTIONS = 10;
export const REVIEW_MASTERED_STREAK = 2;
export const RECENT_HISTORY_LIMIT = 80;

/** 保存キーの接頭辞。スキーマを壊す変更のときは版を上げる。 */
export const STORAGE_KEY_PREFIX = "rust-duel:v1";
export const STORAGE_SCHEMA_VERSION = 1;

/** 図解のコード表示と図解ステップを対応させるときの基準。 */
export const DEFAULT_LANG = "ja" as const;

/** rustc 検証の基準情報。scripts/rust-toolchain.json と一致させる。 */
export const RUST_EDITION = "2024";
