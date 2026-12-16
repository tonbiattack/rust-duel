import { useEffect, useId, useState } from "react";
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from "../types/question";
import { t, type UiLang } from "../lib/i18n";
import type { CategoryStats, Progress, RoundRecord } from "../lib/storage";

type ReviewScreenProps = {
  lang: UiLang;
  progress: Progress;
  categoryStats: readonly CategoryStats[];
  rounds: readonly RoundRecord[];
  /** 復習待ちの問題数。0 なら復習を開始できない。 */
  reviewCount: number;
  onStartReview: () => void;
  onClearProgress: () => void;
  onBack: () => void;
};

/**
 * 復習と進捗の画面。
 *
 * カテゴリ別の成績と直前のラウンド、復習待ちの問題数を表示する。
 * 学習記録の削除は確認してから行う。
 */
export function ReviewScreen({
  lang,
  progress,
  categoryStats,
  rounds,
  reviewCount,
  onStartReview,
  onClearProgress,
  onBack,
}: ReviewScreenProps): React.JSX.Element {
  const [confirming, setConfirming] = useState(false);
  const confirmTitleId = useId();

  useEffect(() => {
    if (!confirming) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setConfirming(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [confirming]);

  return (
    <div className="screen screen-review">
      <header className="review-head">
        <h1 className="review-title">{t(lang, "reviewTitle")}</h1>
        <button type="button" className="button button-ghost" onClick={onBack}>
          {t(lang, "backToTitle")}
        </button>
      </header>

      <section className="review-summary" aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="section-heading">
          {t(lang, "summary")}
        </h2>
        <dl className="summary-grid">
          <div>
            <dt>{t(lang, "progressSolved")}</dt>
            <dd>{solvedCount(progress)}</dd>
          </div>
          <div>
            <dt>{t(lang, "accuracyOverall")}</dt>
            <dd>
              {accuracyOf(progress) === null
                ? "—"
                : `${Math.floor((accuracyOf(progress) ?? 0) * 100)}%`}
            </dd>
          </div>
          <div>
            <dt>{t(lang, "reviewQueue")}</dt>
            <dd>{reviewCount}</dd>
          </div>
        </dl>
      </section>

      <section className="review-categories" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="section-heading">
          {t(lang, "categoryBreakdown")}
        </h2>
        {categoryStats.length === 0 ? (
          <p className="is-empty">{t(lang, "notStarted")}</p>
        ) : (
          <ul className="category-stats">
            {categoryStats.map((stat) => (
              <li key={stat.category} className="category-stat">
                <span className="category-name">{CATEGORY_LABELS[stat.category][lang]}</span>
                <span className="category-accuracy">{Math.floor(stat.accuracy * 100)}%</span>
                <span className="category-counts">
                  {stat.correct} / {stat.correct + stat.wrong}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="review-rounds" aria-labelledby="rounds-heading">
        <h2 id="rounds-heading" className="section-heading">
          {t(lang, "lastRound")}
        </h2>
        {rounds.length === 0 ? (
          <p className="is-empty">{t(lang, "notStarted")}</p>
        ) : (
          <ol className="round-list">
            {rounds.map((round, index) => (
              <li key={`${round.finishedAt}-${index}`} className="round-item">
                <span className={`round-kind round-kind-${round.kind}`}>
                  {round.kind === "review" ? t(lang, "review") : t(lang, "round")}
                </span>
                <span className="round-score">
                  {round.correct} / {round.total}
                </span>
                <span className="round-meta">
                  {round.category === "all"
                    ? t(lang, "allCategories")
                    : CATEGORY_LABELS[round.category][lang]}
                  {round.difficulty !== "all"
                    ? ` · ${DIFFICULTY_LABELS[round.difficulty][lang]}`
                    : ""}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="review-actions">
        {reviewCount > 0 ? (
          <button
            type="button"
            className="button button-primary"
            onClick={onStartReview}
            data-testid="start-review"
          >
            {t(lang, "startReview")}
          </button>
        ) : (
          <p className="is-empty">{t(lang, "reviewEmpty")}</p>
        )}
        <button
          type="button"
          className="button button-ghost button-small"
          onClick={() => setConfirming(true)}
          data-testid="clear-progress"
        >
          {t(lang, "clearProgress")}
        </button>
      </div>

      {confirming ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setConfirming(false);
            }
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby={confirmTitleId}>
            <p id={confirmTitleId}>{t(lang, "clearProgressConfirm")}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="button button-danger"
                onClick={() => {
                  setConfirming(false);
                  onClearProgress();
                }}
                data-testid="confirm-clear"
              >
                {t(lang, "yes")}
              </button>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setConfirming(false)}
                autoFocus
              >
                {t(lang, "cancel")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function solvedCount(progress: Progress): number {
  let total = 0;
  for (const record of Object.values(progress.questions)) {
    total += record.correct + record.wrong;
  }
  return total;
}

function accuracyOf(progress: Progress): number | null {
  let total = 0;
  let correct = 0;
  for (const record of Object.values(progress.questions)) {
    total += record.correct + record.wrong;
    correct += record.correct;
  }
  return total === 0 ? null : correct / total;
}
