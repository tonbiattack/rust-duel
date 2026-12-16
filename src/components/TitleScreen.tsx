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
import type { ThemePreference } from "../lib/storage";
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
  /** 条件をすべて既定値（すべて）に戻す。 */
  onResetOptions: () => void;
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
  /** 表示と音の設定。 */
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  sound: boolean;
  onSoundToggle: () => void;
  /** 遊び方のヘルプを開く。 */
  onOpenHelp: () => void;
  /** 完了したラウンド数。 */
  roundsPlayed: number;
};

const THEMES: readonly ThemePreference[] = ["system", "dark", "light"];

const THEME_LABEL_KEYS = {
  system: "themeSystem",
  dark: "themeDark",
  light: "themeLight",
} as const;

/**
 * タイトル画面。
 *
 * 既定の条件のまま 1 クリックでラウンドを始められる。条件の変更は任意。
 * 画面の隅に「遊び方」と表示・音の設定を置き、説明を開いても開始の手数は増やさない。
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
  onResetOptions,
  availableCount,
  onStart,
  onOpenReview,
  reviewCount,
  overallAccuracy,
  overallTotal,
  overallCorrect,
  theme,
  onThemeChange,
  sound,
  onSoundToggle,
  onOpenHelp,
  roundsPlayed,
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
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={onOpenHelp}
            data-testid="open-help"
          >
            {t(lang, "openHelp")}
          </button>
        </div>
      </header>

      <main>
        <section className="setup-section" aria-labelledby="setup-heading">
          <h2 id="setup-heading" className="section-heading">
            {t(lang, "chooseMode")}
          </h2>
          <p className="setup-help">{t(lang, "chooseModeHelp")}</p>

          <div className="setup-actions">
            <button
              type="button"
              className="button button-primary button-large"
              onClick={onStart}
              disabled={!canStart}
              autoFocus
              data-testid="start-round"
            >
              {t(lang, "startRound")}
              <span className="button-sub">
                {canStart
                  ? t(lang, "questionCount", { count: availableCount })
                  : t(lang, "notEnoughQuestions")}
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

          <details className="setup-details">
            <summary className="setup-details-summary">{t(lang, "changeOptions")}</summary>
            <div className="setup-details-actions">
              <button
                type="button"
                className="button button-ghost button-small"
                onClick={onResetOptions}
                data-testid="reset-options"
              >
                {t(lang, "resetOptions")}
              </button>
            </div>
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
          </details>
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
          <p className="progress-note">
            {overallTotal > 0
              ? `${t(lang, "round")} ${roundsPlayed} · ${t(lang, "savedLocally")}`
              : t(lang, "savedLocally")}
          </p>
        </section>

        <section className="display-section" aria-labelledby="display-heading">
          <h2 id="display-heading" className="section-heading">
            {t(lang, "displayAndSound")}
          </h2>
          <div className="option-row">
            <span className="option-label">{t(lang, "toggleTheme")}</span>
            {THEMES.map((option) => (
              <button
                key={option}
                type="button"
                className={`option-button${theme === option ? " is-active" : ""}`}
                aria-pressed={theme === option}
                onClick={() => onThemeChange(option)}
              >
                {t(lang, THEME_LABEL_KEYS[option])}
              </button>
            ))}
            <button
              type="button"
              className="option-button"
              aria-pressed={sound}
              onClick={onSoundToggle}
              data-testid="toggle-sound"
            >
              {sound ? t(lang, "soundOn") : t(lang, "soundOff")}
            </button>
          </div>
        </section>

        <section className="how-to-play" aria-labelledby="howto-heading">
          <h2 id="howto-heading" className="section-heading">
            {t(lang, "howToPlay")}
          </h2>
          <ul className="howto-list">
            <li>
              <kbd>1</kbd>〜<kbd>9</kbd> {t(lang, "selectOne")}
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
