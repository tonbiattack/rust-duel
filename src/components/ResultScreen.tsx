import { CATEGORY_LABELS, DIFFICULTY_LABELS, KIND_LABELS } from "../types/question";
import { formatAccuracy, summarize, type GameState } from "../lib/game";
import { nextRankGoal, rankForAccuracy, type Rank } from "../lib/rank";
import { t, type UiLang } from "../lib/i18n";

const RANK_PRAISE_KEYS = {
  S: "rankS",
  A: "rankA",
  B: "rankB",
  C: "rankC",
} as const satisfies Record<Rank, string>;

type ResultScreenProps = {
  state: GameState;
  lang: UiLang;
  onRetry: () => void;
  onBackToTitle: () => void;
  /** 間違えた問題を復習する。 */
  onReviewMissed?: () => void;
  /** 復習できる問題があるか。 */
  canReviewMissed?: boolean;
};

/**
 * 結果画面。
 *
 * 正答数・正答率・最大連続正解・平均回答時間を表示し、再挑戦できる。
 * 間違えた問題があれば、そのまま復習へ進める。
 */
export function ResultScreen({
  state,
  lang,
  onRetry,
  onBackToTitle,
  onReviewMissed,
  canReviewMissed = false,
}: ResultScreenProps): React.JSX.Element {
  const summary = summarize(state);
  const isReview = state.format === "review";
  const averageMs = averageAnswerMs(state);
  const rank = rankForAccuracy(summary.accuracy);
  const goal = nextRankGoal(summary.accuracy, summary.total, summary.correctCount);

  return (
    <div className="screen screen-result">
      <header className="result-head">
        <p className="result-difficulty">
          <span className={`result-mode result-mode-${isReview ? "review" : "round"}`}>
            {isReview ? t(lang, "reviewSession") : t(lang, "standardSession")}
          </span>
        </p>
        <h1 className="result-title">{t(lang, "resultTitle")}</h1>
        <p className="result-lead">
          {t(lang, "resultCorrectOf", {
            correct: summary.correctCount,
            total: summary.total,
          })}
        </p>
        <div className={`rank-badge rank-${rank}`} data-testid="rank-badge">
          <span className="rank-label">{t(lang, "rankLabel")}</span>
          <strong className="rank-letter">{rank}</strong>
          <span className="rank-praise">{t(lang, RANK_PRAISE_KEYS[rank])}</span>
        </div>
        <p className="rank-goal">
          {goal === null
            ? t(lang, "rankTop")
            : t(lang, "rankGoal", { rank: goal.next, needed: goal.needed })}
        </p>
      </header>

      <dl className="result-stats">
        <div className="stat stat-score">
          <dt>{t(lang, "progressCorrect")}</dt>
          <dd>
            {summary.correctCount}
            <span className="stat-unit"> / {summary.total}</span>
          </dd>
        </div>
        <div className="stat">
          <dt>{t(lang, "accuracy")}</dt>
          <dd>{formatAccuracy(summary.accuracy)}</dd>
        </div>
        <div className="stat">
          <dt>{t(lang, "maxStreakLabel")}</dt>
          <dd>
            {maxStreak(state)}
            <span className="stat-unit"> {t(lang, "consecutiveUnit")}</span>
          </dd>
        </div>
        <div className="stat">
          <dt>{t(lang, "averageAnswerTime")}</dt>
          <dd>
            {(averageMs / 1000).toFixed(1)}
            <span className="stat-unit"> {t(lang, "secondsUnit")}</span>
          </dd>
        </div>
      </dl>

      <section className="result-review" aria-labelledby="review-heading">
        <h2 id="review-heading" className="section-heading">
          {t(lang, "resultsByQuestion")}
        </h2>
        <ol className="review-list">
          {state.results.map((result, index) => {
            const question = state.questions[index];
            if (question === undefined) {
              return null;
            }
            const verdict = result.correct ? t(lang, "statusCorrect") : t(lang, "statusIncorrect");
            return (
              <li
                key={`${result.questionId}-${index}`}
                className={`review-item ${result.correct ? "is-correct" : "is-wrong"}`}
              >
                <span className="review-index">{index + 1}</span>
                <span className="review-verdict">{verdict}</span>
                <span className="review-topic">
                  {CATEGORY_LABELS[question.category][lang]} /{" "}
                  {DIFFICULTY_LABELS[question.difficulty][lang]} /{" "}
                  {KIND_LABELS[question.kind][lang]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="result-actions">
        <button
          type="button"
          className="button button-primary"
          onClick={onRetry}
          autoFocus
          data-testid="retry"
        >
          {t(lang, "retry")}
        </button>
        {canReviewMissed && onReviewMissed !== undefined ? (
          <button
            type="button"
            className="button button-secondary"
            onClick={onReviewMissed}
            data-testid="review-missed"
          >
            {t(lang, "reviewMissed")}
          </button>
        ) : null}
        <button type="button" className="button button-ghost" onClick={onBackToTitle}>
          {t(lang, "backToTitle")}
        </button>
      </div>
    </div>
  );
}

/** 最大連続正解数。 */
function maxStreak(state: GameState): number {
  let max = 0;
  let current = 0;
  for (const result of state.results) {
    if (result.correct) {
      current += 1;
      if (current > max) {
        max = current;
      }
    } else {
      current = 0;
    }
  }
  return max;
}

/** 1 問あたりの平均回答時間（ms）。未計測・0 問なら 0。 */
function averageAnswerMs(state: GameState): number {
  const measured = state.results.filter((result) => result.durationMs > 0);
  if (measured.length === 0) {
    return 0;
  }
  const total = measured.reduce((sum, result) => sum + result.durationMs, 0);
  return total / measured.length;
}
