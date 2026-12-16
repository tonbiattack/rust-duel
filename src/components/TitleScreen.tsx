import {
  CATEGORIES,
  CATEGORY_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  KIND_DESCRIPTIONS,
  KIND_LABELS,
  QUESTION_KINDS,
} from "../types/question";
import type { Category, Difficulty, QuestionKind } from "../types/question";
import { t, type UiLang } from "../lib/i18n";
import { LanguageSwitch } from "./LanguageSwitch";
import { RichText } from "./RichText";

type TitleScreenProps = {
  lang: UiLang;
  onLangChange: (lang: UiLang) => void;
  selectedCategory: Category | "all";
  selectedDifficulty: Difficulty | "all";
  selectedKind: QuestionKind | "all";
  onCategoryChange: (category: Category | "all") => void;
  onDifficultyChange: (difficulty: Difficulty | "all") => void;
  onKindChange: (kind: QuestionKind | "all") => void;
  /** 条件に合う問題数（0 なら開始できない）。 */
  availableCount: number;
  onStart: () => void;
  onOpenReview: () => void;
  /** 復習待ちの問題数。 */
  reviewCount: number;
  /** 正答率（全体の解答数が 0 なら null）。 */
  overallAccuracy: number | null;
  overallTotal: number;
  overallCorrect: number;
};

/**
 * タイトル画面。
 *
 * カテゴリ・難易度・形式を選び、ラウンドまたは復習を始める。
 * 説明は操作の補助に留め、選んだ条件で何問出題できるかを常に表示する。
 */
export function TitleScreen({
  lang,
  onLangChange,
  selectedCategory,
  selectedDifficulty,
  selectedKind,
  onCategoryChange,
  onDifficultyChange,
  onKindChange,
  availableCount,
  onStart,
  onOpenReview,
  reviewCount,
  overallAccuracy,
  overallTotal,
  overallCorrect,
}: TitleScreenProps): React.JSX.Element {
  const canStart = availableCount > 0;

  return (
    <div className="screen screen-title">
      <header className="title-head">
        <h1 className="title-logo">
          Rust <span className="title-logo-accent">Duel</span>
        </h1>
        <p className="title-tagline">
          <RichText text={t(lang, "appTagline")} />
          <br />
          <RichText text={t(lang, "appTagline2")} />
        </p>
        <div className="title-controls">
          <LanguageSwitch
            lang={lang}
            onChange={(next) => onLangChange(next)}
            labels={{
              language: t(lang, "language"),
              switchToEnglish: t(lang, "switchToEnglish"),
              switchToJapanese: t(lang, "switchToJapanese"),
            }}
          />
        </div>
      </header>

      <main>
        <section className="setup-section" aria-labelledby="setup-heading">
          <h2 id="setup-heading" className="section-heading">
            {t(lang, "chooseMode")}
          </h2>
          <p className="setup-help">{t(lang, "chooseModeHelp")}</p>

          <fieldset className="option-group">
            <legend>{t(lang, "category")}</legend>
            <div className="option-row">
              <button
                type="button"
                className={`option-button${selectedCategory === "all" ? " is-active" : ""}`}
                aria-pressed={selectedCategory === "all"}
                onClick={() => onCategoryChange("all")}
              >
                {t(lang, "allCategories")}
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`option-button${selectedCategory === category ? " is-active" : ""}`}
                  aria-pressed={selectedCategory === category}
                  onClick={() => onCategoryChange(category)}
                >
                  {CATEGORY_LABELS[category][lang]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="option-group">
            <legend>{t(lang, "difficulty")}</legend>
            <div className="option-row">
              <button
                type="button"
                className={`option-button${selectedDifficulty === "all" ? " is-active" : ""}`}
                aria-pressed={selectedDifficulty === "all"}
                onClick={() => onDifficultyChange("all")}
              >
                {t(lang, "allDifficulties")}
              </button>
              {DIFFICULTIES.map((difficulty) => (
                <button
                  key={difficulty}
                  type="button"
                  className={`option-button${selectedDifficulty === difficulty ? " is-active" : ""}`}
                  aria-pressed={selectedDifficulty === difficulty}
                  onClick={() => onDifficultyChange(difficulty)}
                >
                  {DIFFICULTY_LABELS[difficulty][lang]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="option-group">
            <legend>{t(lang, "kind")}</legend>
            <div className="option-row">
              <button
                type="button"
                className={`option-button${selectedKind === "all" ? " is-active" : ""}`}
                aria-pressed={selectedKind === "all"}
                onClick={() => onKindChange("all")}
              >
                {t(lang, "allKinds")}
              </button>
              {QUESTION_KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`option-button${selectedKind === kind ? " is-active" : ""}`}
                  aria-pressed={selectedKind === kind}
                  onClick={() => onKindChange(kind)}
                >
                  {KIND_LABELS[kind][lang]}
                </button>
              ))}
            </div>
            {selectedKind !== "all" ? (
              <p className="option-description">
                <RichText text={KIND_DESCRIPTIONS[selectedKind][lang]} />
              </p>
            ) : null}
          </fieldset>

          <div className="setup-actions">
            <button
              type="button"
              className="button button-primary button-large"
              onClick={onStart}
              disabled={!canStart}
              data-testid="start-round"
            >
              {t(lang, "startRound")}
              <span className="button-sub">
                {canStart ? `${availableCount} 問` : t(lang, "notEnoughQuestions")}
              </span>
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={onOpenReview}
              disabled={reviewCount === 0}
              data-testid="open-review"
            >
              {t(lang, "review")}
              <span className="button-sub">
                {reviewCount > 0
                  ? `${reviewCount} ${t(lang, "reviewQueue")}`
                  : t(lang, "reviewEmpty")}
              </span>
            </button>
          </div>
        </section>

        <section className="progress-section" aria-labelledby="progress-heading">
          <h2 id="progress-heading" className="section-heading">
            {t(lang, "progress")}
          </h2>
          {overallAccuracy !== null ? (
            <p className="progress-line">
              {t(lang, "progressSolved")} {overallTotal} · {t(lang, "progressCorrect")}{" "}
              {overallCorrect} · {t(lang, "accuracy")} {Math.floor(overallAccuracy * 100)}%
            </p>
          ) : (
            <p className="progress-line is-empty">{t(lang, "notStarted")}</p>
          )}
          <p className="progress-note">{t(lang, "savedLocally")}</p>
        </section>

        <section className="how-to-play" aria-labelledby="howto-heading">
          <h2 id="howto-heading" className="section-heading">
            {t(lang, "howToPlay")}
          </h2>
          <ul className="howto-list">
            <li>
              <kbd>1</kbd>〜<kbd>4</kbd> {t(lang, "selectOne")}
            </li>
            <li>
              <kbd>Enter</kbd> {t(lang, "next")}
            </li>
            <li>
              <kbd>Esc</kbd> {t(lang, "quit")}
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
