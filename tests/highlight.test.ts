import { describe, expect, it } from "vitest";
import { parseRichText } from "../src/lib/richtext";
import { tokenize } from "../src/lib/highlight";

describe("parseRichText", () => {
  it("splits backtick code segments", () => {
    expect(parseRichText("use `let x` here")).toEqual([
      { kind: "text", value: "use " },
      { kind: "code", value: "let x" },
      { kind: "text", value: " here" },
    ]);
  });

  it("leaves text without backticks as a single segment", () => {
    expect(parseRichText("plain text")).toEqual([{ kind: "text", value: "plain text" }]);
  });

  it("keeps unmatched backticks as plain text", () => {
    expect(parseRichText("a ` b")).toEqual([{ kind: "text", value: "a ` b" }]);
  });

  it("handles empty input", () => {
    expect(parseRichText("")).toEqual([]);
  });

  it("produces consecutive code segments", () => {
    expect(parseRichText("`a``b`")).toEqual([
      { kind: "code", value: "a" },
      { kind: "code", value: "b" },
    ]);
  });
});

describe("tokenize", () => {
  it("tokenizes keywords, strings, numbers and comments", () => {
    const tokens = tokenize('let s: &str = "hi"; // hello');
    const kinds = tokens.map((token) => token.kind);
    expect(kinds).toContain("keyword");
    expect(kinds).toContain("string");
    expect(kinds).toContain("comment");
    expect(tokens.map((token) => token.value).join("")).toBe('let s: &str = "hi"; // hello');
  });

  it("recognizes lifetimes and raw strings without throwing", () => {
    expect(tokenize("fn f<'a>(x: &'a str) {}").some((token) => token.kind === "lifetime")).toBe(
      true,
    );
    expect(tokenize('let s = r#"raw"#;').some((token) => token.kind === "string")).toBe(true);
  });

  it("keeps every token kind covering the whole input", () => {
    const code = 'fn main() {\n    println!("{}", 1 + 2);\n}';
    const tokens = tokenize(code);
    expect(tokens.map((token) => token.value).join("")).toBe(code);
  });
});
