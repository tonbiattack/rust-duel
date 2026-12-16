import { useState } from "react";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, KIND_LABELS } from "../types/question";
import type { Question } from "../types/question";
import {
  currentQuestion,
  getCorrectChoiceId,
  isAnswered,
  isLastQuestion,
  type GameFormat,
  type GameState,
} from "../lib/game";
import { t, type UiLang } from "../lib/i18n";
import { ChoiceButtons, type DisplayChoice } from "./ChoiceButtons";
import { CodeBlock } from "./CodeBlock";
import { Explanation } from "./Explanation";
import { OwnershipDiagram } from "./OwnershipDiagram";
import { RichText } from "./RichText";

type PlayScreenProps = {
  state: GameState;
  lang: UiLang;
  onAnswer: (choiceId: string) => void;
  onNext: () => void;
  onQuit: () => void;
  /** 遊び方のヘルプを開く。 */
  onOpenHelp: () => void;
};

/** 問題の選択肢を表示用に解決する。 */
function displayChoices(question: Question, lang: UiLang): DisplayChoice[] {
  if (question.kind === "compile") {
    return [
      { id: "compiles", label: t(lang, "choiceCompiles") },
      { id: "does-not-compile", label: t(lang, "choiceDoesNotCompile") },
    ];
  }
  return (question.choices ?? []).map((choice) => ({
    id: choice.id,
    label: choice.label[lang],
    ...(choice.code !== undefined ? { code: choice.code } : {}),
  }));
}

/** 問題のプロンプト（問題文）。prompt が無ければ形式から既定の文を使う。 */
function promptTextFor(question: Question, lang: UiLang): string {
  if (question.prompt !== undefined) {
    return question.prompt[lang];
  }
  switch (question.kind) {
    case "error-cause":
      return t(lang, "questionKindErrorCause");
    case "fix-choice":
      return t(lang, "questionKindFixChoice");
    case "output":
      return t(lang, "questionKindOutput");
    case "compile":
      return "";
  }
}

function formatLabel(format: GameFormat, lang: UiLang): string {
  return format === "review" ? t(lang, "reviewSession") : t(lang, "standardSession");
}

/**
 * プレイ画面。
 *
 * 問題文・コード・回答ボタンを 1 画面に収める。回答後は解説・rustc 診断・
 * 図解を差し込み、同じ問題への再回答を防ぐ。
 */
export function PlayScreen({
  state,
  lang,
  onAnswer,
  onNext,
  onQuit,
  onOpenHelp,
}: PlayScreenProps): React.JSX.Element {
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const question = currentQuestion(state);
  const answered = isAnswered(state);
  const result = state.results[state.results.length - 1];
  const showExplanation = state.phase === "revealed" && result !== undefined;
  const choices = displayChoices(question, lang);
  const answerId = showExplanation ? getCorrectChoiceId(question) : null;
  const correctLabel = choices.find((choice) => choice.id === answerId)?.label;
  const prompt = promptTextFor(question, lang);
  const feedbackClass =
    showExplanation && result !== undefined
      ? result.correct
        ? " is-answer-correct"
        : " is-answer-wrong"
      : "";

  return (
    <div className={`screen screen-play${feedbackClass}`}>
      <header className="play-head">
        <div className="play-meta">
          <span className="play-format">{formatLabel(state.format, lang)}</span>
          <span className="play-category">{CATEGORY_LABELS[question.category][lang]}</span>
          <span className="play-difficulty">{DIFFICULTY_LABELS[question.difficulty][lang]}</span>
          <span className="play-kind">{KIND_LABELS[question.kind][lang]}</span>
        </div>
        <div
          className="play-progress"
          aria-label={`${state.index + 1} / ${state.questions.length}`}
        >
          <strong>{state.index + 1}</strong>
          <span className="play-progress-sep">/</span>
          {state.questions.length}
        </div>
        <div className="play-controls">
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={onOpenHelp}
            data-testid="play-help"
          >
            {t(lang, "openHelp")}
          </button>
          <button type="button" className="button button-ghost button-small" onClick={onQuit}>
            {t(lang, "quit")}
          </button>
        </div>
      </header>

      <main className="play-main">
        {showExplanation && result !== undefined ? (
          <div
            key={`${result.questionId}-${state.results.length}`}
            className={`answer-burst ${result.correct ? "is-correct" : "is-wrong"}`}
            aria-hidden="true"
          />
        ) : null}
        {prompt.length > 0 ? (
          <p className="question-prompt">
            <RichText text={prompt} />
          </p>
        ) : null}
        <CodeBlock code={question.code} label={t(lang, "codeLabel")} activeLine={selectedLine} />

        <ChoiceButtons
          choices={choices}
          selectedChoiceId={state.selectedChoiceId}
          answerId={answerId}
          disabled={answered}
          onSelect={onAnswer}
          groupLabel={t(lang, "answer")}
          correctLabel={t(lang, "correct")}
          wrongLabel={t(lang, "incorrect")}
        />

        {showExplanation && result !== undefined ? (
          <Explanation
            question={question}
            result={result}
            lang={lang}
            isLast={isLastQuestion(state)}
            onNext={onNext}
            correctLabel={correctLabel}
          />
        ) : null}

        {showExplanation && result !== undefined && question.diagram !== undefined ? (
          <OwnershipDiagram
            diagram={question.diagram}
            lang={lang}
            activeLine={selectedLine}
            onSelectLine={setSelectedLine}
          />
        ) : null}

        {!answered ? (
          <p className="play-hint">
            {question.kind === "compile" && choices.length === 2 ? (
              <>
                <kbd>1</kbd> {t(lang, "choiceCompiles")} / <kbd>2</kbd>{" "}
                {t(lang, "choiceDoesNotCompile")}
              </>
            ) : (
              <>
                <kbd>1</kbd>〜<kbd>{choices.length}</kbd>{" "}
                {t(lang, "keyHint", { count: choices.length })}
              </>
            )}
          </p>
        ) : null}
      </main>
    </div>
  );
}
