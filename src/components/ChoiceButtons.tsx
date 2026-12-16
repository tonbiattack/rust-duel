/** 表示用に解決済みの選択肢（ラベルは現在の言語）。 */
export type DisplayChoice = {
  id: string;
  label: string;
  code?: string;
};

type ChoiceButtonsProps = {
  choices: readonly DisplayChoice[];
  /** 選択済みの選択肢 ID。 */
  selectedChoiceId: string | null;
  /** 正解の選択肢 ID（回答後だけ渡す）。 */
  answerId: string | null;
  /** 回答受付中か。 */
  disabled: boolean;
  onSelect: (choiceId: string) => void;
  /** グループの読み上げラベル。 */
  groupLabel?: string;
  /** 正解・不正解バッジの文言。 */
  correctLabel?: string;
  wrongLabel?: string;
};

/**
 * 回答ボタン。
 *
 * 2 択（compile）と複数選択肢（error-cause / fix-choice / output）の両方を扱う。
 * 回答後は全ボタンを無効化して二重回答を防ぐ。
 * 正誤は色だけでなく「正解」「不正解」のテキストでも示す。
 */
export function ChoiceButtons({
  choices,
  selectedChoiceId,
  answerId,
  disabled,
  onSelect,
  groupLabel = "回答を選ぶ",
  correctLabel = "正解",
  wrongLabel = "不正解",
}: ChoiceButtonsProps): React.JSX.Element {
  const revealed = answerId !== null;
  const isCompact = choices.length > 2;

  return (
    <div
      className={`choices${isCompact ? " choices-compact" : ""}`}
      role="group"
      aria-label={groupLabel}
    >
      {choices.map((choice, index) => {
        const isSelected = selectedChoiceId === choice.id;
        const isAnswer = answerId === choice.id;
        const isWrongPick = revealed && isSelected && !isAnswer;

        const classes = ["choice"];
        if (isAnswer) {
          classes.push("is-correct");
        }
        if (isWrongPick) {
          classes.push("is-wrong");
        }
        if (isSelected) {
          classes.push("is-selected");
        }

        return (
          <button
            key={choice.id}
            type="button"
            className={classes.join(" ")}
            onClick={() => onSelect(choice.id)}
            disabled={disabled}
            aria-pressed={isSelected}
            data-choice-id={choice.id}
          >
            <span className="choice-key" aria-hidden="true">
              {index + 1}
            </span>
            <span className="choice-body">
              <span className="choice-label">{choice.label}</span>
              {choice.code !== undefined ? (
                <code className="choice-code">{choice.code}</code>
              ) : null}
            </span>
            {isAnswer ? <span className="choice-badge">{correctLabel}</span> : null}
            {isWrongPick ? <span className="choice-badge">{wrongLabel}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
