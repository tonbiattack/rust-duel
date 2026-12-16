/**
 * コードの表示（行番号付き・ハイライト付き）。
 *
 * 所有権図解のステップで特定の行だけを強調できる。読み上げ用に
 * `aria-label` へラベルを持たせる。
 */
import { tokenize } from "../lib/highlight";

type CodeBlockProps = {
  code: string;
  /** スクリーンリーダー向けのラベル。 */
  label?: string;
  /** 強調する行番号（1 始まり）。 */
  activeLine?: number | null;
};

export function CodeBlock({
  code,
  label = "Rust コード",
  activeLine = null,
}: CodeBlockProps): React.JSX.Element {
  const lines = splitLines(code);

  return (
    <pre className="code-block" aria-label={label} tabIndex={0}>
      <code>
        {lines.map((line, index) => {
          const lineNumber = index + 1;
          const tokens = tokenize(line);
          return (
            <span
              key={lineNumber}
              className={`code-line${activeLine === lineNumber ? " is-active" : ""}`}
            >
              <span className="code-line-number" aria-hidden="true">
                {lineNumber}
              </span>
              <span className="code-line-content">
                {tokens.length === 0
                  ? "\u00a0"
                  : tokens.map((token, tokenIndex) => (
                      <span key={tokenIndex} className={`tok tok-${token.kind}`}>
                        {token.value}
                      </span>
                    ))}
              </span>
              {"\n"}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

function splitLines(code: string): string[] {
  return code.replace(/\r\n/g, "\n").split("\n");
}
