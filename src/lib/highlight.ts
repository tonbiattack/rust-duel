/**
 * Rust コードの軽量シンタックスハイライト。
 *
 * Type Duel（MIT, Copyright (c) 2026 tonbiattack）の `src/lib/highlight.ts`
 * をベースに Rust 向けトークン定義・文字列処理（raw string / 文字リテラル /
 * ライフタイム / 属性）を追加した。外部ライブラリは使わない。
 * 失敗しても例外を投げずプレーンテキストとして表示できる。
 */

/** トークンの種類。CSS クラス名に対応する。 */
export type TokenKind =
  | "keyword"
  | "type"
  | "string"
  | "number"
  | "comment"
  | "lifetime"
  | "attribute"
  | "punctuation"
  | "identifier"
  | "plain";

/** ハイライト結果の 1 トークン。 */
export type Token = {
  kind: TokenKind;
  value: string;
};

/** Rust の予約語・制御構文・モディファイア。 */
const KEYWORDS = new Set([
  "as",
  "async",
  "await",
  "break",
  "const",
  "continue",
  "crate",
  "dyn",
  "else",
  "enum",
  "extern",
  "false",
  "fn",
  "for",
  "if",
  "impl",
  "in",
  "let",
  "loop",
  "match",
  "mod",
  "move",
  "mut",
  "pub",
  "ref",
  "return",
  "self",
  "Self",
  "static",
  "struct",
  "super",
  "trait",
  "true",
  "type",
  "unsafe",
  "use",
  "where",
  "while",
  "yield",
]);

/** 組み込みの型名。 */
const BUILTIN_TYPES = new Set([
  "bool",
  "char",
  "str",
  "i8",
  "i16",
  "i32",
  "i64",
  "i128",
  "isize",
  "u8",
  "u16",
  "u32",
  "u64",
  "u128",
  "usize",
  "f32",
  "f64",
  "String",
  "Vec",
  "Box",
  "Rc",
  "Arc",
  "Option",
  "Some",
  "None",
  "Result",
  "Ok",
  "Err",
  "Cell",
  "RefCell",
  "Mutex",
  "RwLock",
  "Ref",
  "RefMut",
  "Deref",
  "Drop",
  "Clone",
  "Copy",
  "Send",
  "Sync",
  "Sized",
  "Iterator",
  "IntoIterator",
  "Default",
  "From",
  "Into",
  "Display",
  "Debug",
  "Format",
  "Pin",
  "Future",
  "PhantomData",
]);

/** 識別子として扱う文字か。 */
function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_]/.test(char);
}

/** 識別子の継続文字か。 */
function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_]/.test(char);
}

/**
 * コードをトークン列へ分割する。
 *
 * - 文字列リテラル（`"..."`）、文字リテラル（`'a'`）、raw string（`r"..."` / `r#"..."#`）
 * - ライフタイム（`'a`）は文字リテラルと区別する
 * - コメント（`//` 行、`/* ... *\/` ブロック）は 1 トークン
 * - 属性（`#[derive(Debug)]`）は 1 トークン
 */
export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  const push = (kind: TokenKind, value: string): void => {
    if (value.length === 0) {
      return;
    }
    const last = tokens[tokens.length - 1];
    if (last !== undefined && last.kind === kind) {
      tokens[tokens.length - 1] = { kind, value: last.value + value };
      return;
    }
    tokens.push({ kind, value });
  };

  while (index < code.length) {
    const char = code[index];
    if (char === undefined) {
      break;
    }

    // 空白・改行はそのまま保持する
    if (/\s/.test(char)) {
      let end = index;
      while (end < code.length && /\s/.test(code[end] ?? "")) {
        end += 1;
      }
      push("plain", code.slice(index, end));
      index = end;
      continue;
    }

    // 行コメント
    if (char === "/" && code[index + 1] === "/") {
      let end = index + 2;
      while (end < code.length && code[end] !== "\n") {
        end += 1;
      }
      push("comment", code.slice(index, end));
      index = end;
      continue;
    }

    // ブロックコメント（ネストに対応）
    if (char === "/" && code[index + 1] === "*") {
      let end = index + 2;
      let depth = 1;
      while (end < code.length && depth > 0) {
        if (code[end] === "/" && code[end + 1] === "*") {
          depth += 1;
          end += 2;
          continue;
        }
        if (code[end] === "*" && code[end + 1] === "/") {
          depth -= 1;
          end += 2;
          continue;
        }
        end += 1;
      }
      push("comment", code.slice(index, end));
      index = end;
      continue;
    }

    // 属性 #[...] は全体を 1 トークンにする（内部の文字列等は色を付ける対象外）
    if (char === "#" && code[index + 1] === "[") {
      let end = index + 2;
      let depth = 0;
      let inString = false;
      while (end < code.length) {
        const current = code[end];
        if (inString) {
          if (current === "\\") {
            end += 2;
            continue;
          }
          if (current === '"') {
            inString = false;
          }
          end += 1;
          continue;
        }
        if (current === '"') {
          inString = true;
          end += 1;
          continue;
        }
        if (current === "[") {
          depth += 1;
          end += 1;
          continue;
        }
        if (current === "]") {
          if (depth === 0) {
            end += 1;
            break;
          }
          depth -= 1;
          end += 1;
          continue;
        }
        end += 1;
      }
      push("attribute", code.slice(index, end));
      index = end;
      continue;
    }

    // raw string: r"...", r#"..."#, br#"..."#
    if (
      (char === "r" || (char === "b" && code[index + 1] === "r")) &&
      (code[index + 2] === '"' || code[index + 1] === '"')
    ) {
      const quoteStart = code[index] === "r" ? index + 1 : index + 2;
      if (code[quoteStart] === '"' || code[quoteStart] === "#") {
        let hashes = 0;
        let end = quoteStart;
        while (code[end] === "#") {
          hashes += 1;
          end += 1;
        }
        if (code[end] === '"') {
          end += 1;
          const terminator = `"${"#".repeat(hashes)}`;
          const closing = code.indexOf(terminator, end);
          end = closing === -1 ? code.length : closing + terminator.length;
          push("string", code.slice(index, end));
          index = end;
          continue;
        }
      }
    }

    // 文字リテラル（'a' / '\n'）とライフタイム（'a）を区別する
    if (char === "'") {
      // 文字リテラル: 'a' または '\x' または '\u{...}'
      let end = index + 1;
      let closed = false;
      if (code[end] === "\\") {
        end += 2;
        while (end < code.length && code[end] !== "'") {
          end += 1;
        }
        if (code[end] === "'") {
          end += 1;
          closed = true;
        }
      } else if (end + 1 < code.length && code[end + 1] === "'") {
        end += 2;
        closed = true;
      }
      if (closed) {
        push("string", code.slice(index, end));
        index = end;
        continue;
      }
      // ライフタイム
      if (isIdentifierStart(code[index + 1] ?? "")) {
        let end = index + 1;
        while (end < code.length && isIdentifierPart(code[end] ?? "")) {
          end += 1;
        }
        push("lifetime", code.slice(index, end));
        index = end;
        continue;
      }
    }

    // 文字列リテラル
    if (char === '"') {
      let end = index + 1;
      let closed = false;
      while (end < code.length) {
        const current = code[end];
        if (current === "\\") {
          end += 2;
          continue;
        }
        if (current === '"') {
          end += 1;
          closed = true;
          break;
        }
        end += 1;
      }
      push("string", code.slice(index, closed ? end : code.length));
      index = closed ? end : code.length;
      continue;
    }

    // 数値リテラル（1_000 / 0xff / 1.5f64）
    if (/[0-9]/.test(char)) {
      let end = index;
      while (end < code.length && /[0-9A-Za-z_.]/.test(code[end] ?? "")) {
        end += 1;
      }
      push("number", code.slice(index, end));
      index = end;
      continue;
    }

    // 識別子・キーワード
    if (isIdentifierStart(char)) {
      let end = index;
      while (end < code.length && isIdentifierPart(code[end] ?? "")) {
        end += 1;
      }
      const word = code.slice(index, end);
      if (KEYWORDS.has(word)) {
        push("keyword", word);
      } else if (BUILTIN_TYPES.has(word)) {
        push("type", word);
      } else {
        push("identifier", word);
      }
      index = end;
      continue;
    }

    // 記号
    push("punctuation", char);
    index += 1;
  }

  return tokens;
}
