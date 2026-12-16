import type { QuestionResult } from "../lib/game";
import type { Lang, Question } from "../types/question";
import { CATEGORY_LABELS, KIND_LABELS } from "../types/question";
import { t } from "../lib/i18n";
import { CodeBlock } from "./CodeBlock";
import { RichText } from "./RichText";

type ExplanationProps = {
  question: Question;
  result: QuestionResult;
  lang: Lang;
  isLast: boolean;
  onNext: () => void;
  /** 修正例のコードを表示する（fix がある場合だけ）。 */
  compact?: boolean;
  /** 正解の選択肢ラベル（表示用）。 */
  correctLabel?: string | undefined;
};

/**
 * 正誤と解説の表示。
 *
 * 色に頼らず「正解」「不正解」を明示する。
 * 回答後に rustc の主要診断・なぜそうなるか・修正例・誤解しやすい点を併せて示す。
 */
export function Explanation({
  question,
  result,
  lang,
  isLast,
  onNext,
  compact = false,
  correctLabel,
}: ExplanationProps): React.JSX.Element {
  const verdict = result.correct ? t(lang, "correct") : t(lang, "incorrect");
  const verdictClass = result.correct ? "is-correct" : "is-wrong";

  return (
    <section
      className={`explanation ${verdictClass}`}
      aria-live="polite"
      aria-label={t(lang, "explanation")}
    >
      <div className="explanation-head">
        <strong className={`verdict ${verdictClass}`}>{verdict}</strong>
        <span className="explanation-kind">
          {KIND_LABELS[question.kind][lang]} · {CATEGORY_LABELS[question.category][lang]}
        </span>
      </div>

      {!result.correct && correctLabel !== undefined ? (
        <p className="explanation-answer">
          {t(lang, "correctAnswer")}: {correctLabel}
        </p>
      ) : null}

      <p className="explanation-text">
        <RichText text={question.explanation[lang]} />
      </p>

      <section className="explanation-block">
        <h3 className="explanation-block-title">{t(lang, "why")}</h3>
        <p className="explanation-text">
          <RichText text={question.why[lang]} />
        </p>
      </section>

      <section className="explanation-block">
        <h3 className="explanation-block-title">{t(lang, "pitfall")}</h3>
        <p className="explanation-text">
          <RichText text={question.pitfall[lang]} />
        </p>
      </section>

      {question.diagnostic !== undefined ? (
        <section className="explanation-block explanation-diagnostic">
          <h3 className="explanation-block-title">{t(lang, "rustcDiagnostic")}</h3>
          <p className="diagnostic-line">
            <code className="diagnostic-code">error[{question.diagnostic.code}]</code>{" "}
            <span className="diagnostic-message">{question.diagnostic.message}</span>
          </p>
        </section>
      ) : question.errorCode !== null ? (
        <section className="explanation-block explanation-diagnostic">
          <h3 className="explanation-block-title">{t(lang, "rustcDiagnostic")}</h3>
          <p className="diagnostic-line">
            <code className="diagnostic-code">error[{question.errorCode}]</code>
          </p>
        </section>
      ) : null}

      {question.fix !== undefined && !compact ? (
        <div className="explanation-fix">
          <p className="explanation-fix-label">{t(lang, "fix")}</p>
          <CodeBlock code={question.fix} label={t(lang, "fix")} />
        </div>
      ) : null}

      {question.references.length > 0 ? (
        <section className="explanation-block explanation-references">
          <h3 className="explanation-block-title">{t(lang, "references")}</h3>
          <ul className="reference-list">
            {question.references.map((reference) => (
              <li key={reference.url}>
                <a href={reference.url} target="_blank" rel="noopener noreferrer">
                  {reference.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="explanation-actions">
        <button type="button" className="button button-primary" onClick={onNext} autoFocus>
          {isLast ? t(lang, "lastQuestion") : t(lang, "next")}
          <span className="button-hint" aria-hidden="true">
            Enter
          </span>
        </button>
      </div>
    </section>
  );
}
