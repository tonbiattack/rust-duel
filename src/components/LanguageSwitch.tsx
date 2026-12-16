import type { Lang } from "../types/question";

type LanguageSwitchProps = {
  lang: Lang;
  onChange: (lang: Lang) => void;
  labels: { switchToEnglish: string; switchToJapanese: string; language: string };
};

/** 言語切替（日本語 / English）。 */
export function LanguageSwitch({ lang, onChange, labels }: LanguageSwitchProps): React.JSX.Element {
  return (
    <div className="lang-switch" role="group" aria-label={labels.language}>
      <button
        type="button"
        className={`lang-button${lang === "ja" ? " is-active" : ""}`}
        aria-pressed={lang === "ja"}
        onClick={() => onChange("ja")}
      >
        日本語
      </button>
      <button
        type="button"
        className={`lang-button${lang === "en" ? " is-active" : ""}`}
        aria-pressed={lang === "en"}
        onClick={() => onChange("en")}
      >
        English
      </button>
    </div>
  );
}
