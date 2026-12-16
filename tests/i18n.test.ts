import { describe, expect, it } from "vitest";
import { allKeys, hasKey, t } from "../src/lib/i18n";

describe("i18n", () => {
  it("has both languages for every key", () => {
    for (const key of allKeys()) {
      expect(hasKey(key)).toBe(true);
      expect(t("ja", key).length, `${key} ja`).toBeGreaterThan(0);
      expect(t("en", key).length, `${key} en`).toBeGreaterThan(0);
    }
  });

  it("expands placeholders", () => {
    expect(t("ja", "keyHint", { count: 4 })).toContain("4");
    expect(t("en", "resultCorrectOf", { correct: 3, total: 10 })).toContain("3");
    expect(t("en", "resultCorrectOf", { correct: 3, total: 10 })).toContain("10");
  });

  it("reports unknown keys", () => {
    expect(hasKey("nope")).toBe(false);
    expect(t("ja", "nope")).toBe("nope");
  });
});
