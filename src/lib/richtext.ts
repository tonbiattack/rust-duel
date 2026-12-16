/**
 * バッククォート区切りのインラインコードを <code> に変換する。
 *
 * Type Duel（MIT, Copyright (c) 2026 tonbiattack）の RichText の設計を
 * 参考に、区切り文字を含まないテキストもそのまま描画する。
 */

export type RichSegment = { kind: "text"; value: string } | { kind: "code"; value: string };

/** テキストをコード区切りで分割する。`...` が対応しない場合はそのまま残す。 */
export function parseRichText(text: string): RichSegment[] {
  const segments: RichSegment[] = [];
  const pattern = /`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: "text", value: text.slice(lastIndex, match.index) });
    }
    const code = match[1];
    if (code !== undefined) {
      segments.push({ kind: "code", value: code });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ kind: "text", value: text.slice(lastIndex) });
  }

  return segments;
}
