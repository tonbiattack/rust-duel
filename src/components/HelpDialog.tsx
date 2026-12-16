import { useEffect, useId, useRef } from "react";
import { t, type UiLang } from "../lib/i18n";
import { RichText } from "./RichText";

type HelpDialogProps = {
  lang: UiLang;
  onClose: () => void;
};

/**
 * 遊び方の説明ダイアログ。
 *
 * 基本ルール → 操作 → 例 → コツの順に並べる（読む量は読む側が選べる）。
 * 開いた画面の上に重ね、閉じると元の画面・プレイ状態に戻る。
 * Esc・閉じるボタン・背景クリックのどれでも閉じられる。
 */
export function HelpDialog({ lang, onClose }: HelpDialogProps): React.JSX.Element {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal modal-help" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-head">
          <h2 id={titleId} className="modal-title">
            {t(lang, "helpTitle")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="button button-ghost button-small"
            onClick={onClose}
            data-testid="close-help"
          >
            {t(lang, "close")}
          </button>
        </div>
        <ol className="help-steps">
          <li className="help-step">
            <h3 className="explanation-block-title">{t(lang, "helpRuleTitle")}</h3>
            <p className="explanation-text">
              <RichText text={t(lang, "helpRuleText")} />
            </p>
          </li>
          <li className="help-step">
            <h3 className="explanation-block-title">{t(lang, "helpControlsTitle")}</h3>
            <p className="explanation-text">
              <RichText text={t(lang, "helpControlsText")} />
            </p>
          </li>
          <li className="help-step">
            <h3 className="explanation-block-title">{t(lang, "helpExampleTitle")}</h3>
            <p className="explanation-text">
              <RichText text={t(lang, "helpExampleText")} />
            </p>
          </li>
          <li className="help-step">
            <h3 className="explanation-block-title">{t(lang, "helpTipsTitle")}</h3>
            <p className="explanation-text">
              <RichText text={t(lang, "helpTipsText")} />
            </p>
          </li>
        </ol>
      </div>
    </div>
  );
}
