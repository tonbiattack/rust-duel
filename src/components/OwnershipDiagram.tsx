import type { Lang, OwnershipDiagram } from "../types/question";
import { VALUE_STATE_LABELS } from "../types/question";
import { STATE_CLASSES } from "../lib/diagram";
import { RichText } from "./RichText";

type OwnershipDiagramProps = {
  diagram: OwnershipDiagram;
  lang: Lang;
  /** 選択中のコード行（null なら未選択）。 */
  activeLine: number | null;
  onSelectLine: (line: number) => void;
};

/**
 * 所有権移動・借用範囲・drop・ライフタイムの図解。
 *
 * 各ステップはコードの行番号と対応し、押すとコード側のその行が強調される。
 * 状態は色だけでなくテキスト（有効 / 移動済み など）でも示す。
 */
export function OwnershipDiagram({
  diagram,
  lang,
  activeLine,
  onSelectLine,
}: OwnershipDiagramProps): React.JSX.Element {
  return (
    <section className="diagram" aria-label={diagram.title[lang]}>
      <h3 className="diagram-title">
        <RichText text={diagram.title[lang]} />
      </h3>
      <ol className="diagram-steps">
        {diagram.steps.map((step, index) => {
          const selected = activeLine === step.line;
          const entries = Object.entries(step.states);
          return (
            <li key={`${step.line}-${index}`} className="diagram-step-item">
              <button
                type="button"
                className={`diagram-step${selected ? " is-active" : ""}`}
                aria-pressed={selected}
                onClick={() => onSelectLine(step.line)}
              >
                <span className="diagram-line">L{step.line}</span>
                <span className="diagram-note">
                  <RichText text={step.note[lang]} />
                </span>
                <span className="diagram-states">
                  {entries.map(([name, state]) => (
                    <span key={name} className={`state-chip ${STATE_CLASSES[state]}`}>
                      <code className="state-var">{name}</code>
                      <span className="state-label">{VALUE_STATE_LABELS[state][lang]}</span>
                    </span>
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export { STATE_CLASSES };
