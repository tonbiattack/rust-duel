import { expect, test, type Page } from "playwright/test";

const BASE = "/rust-duel/";

/** タイトル画面の言語切替ボタン。 */
async function switchLanguage(page: Page, lang: "ja" | "en") {
  if (lang === "en") {
    await page.getByRole("button", { name: "English" }).click();
  } else {
    await page.getByRole("button", { name: "日本語" }).click();
  }
}

test.describe("Rust Duel", () => {
  test("starts from the title, answers a full round, sees results and review", async ({ page }) => {
    await page.goto(BASE);

    await expect(page.getByRole("heading", { name: /Rust Duel/ })).toBeVisible();
    await expect(page.getByTestId("start-round")).toBeEnabled();

    // Language switch persists in the UI.
    await switchLanguage(page, "en");
    await expect(page.getByRole("button", { name: /Start round/ })).toBeVisible();
    await switchLanguage(page, "ja");
    await expect(page.getByRole("button", { name: /ラウンドを始める/ })).toBeVisible();

    await page.getByTestId("start-round").click();

    // Play through the entire round.
    for (let i = 0; i < 10; i += 1) {
      await expect(page.locator(".play-progress")).toContainText(`${i + 1}`);
      const choices = page.locator(".choice");
      await expect(choices.first()).toBeVisible();
      await choices.first().click();

      // After answering, the explanation and the next button appear.
      await expect(page.locator(".explanation")).toBeVisible();
      await page.locator(".explanation-actions button").click();
    }

    await expect(page.locator(".screen-result")).toBeVisible();
    await expect(page.locator(".result-title")).toBeVisible();
    await expect(page.getByTestId("retry")).toBeVisible();

    // Back to title, then open the review screen.
    await page.getByRole("button", { name: /条件を選び直す/ }).click();
    await page.getByTestId("open-review").click();
    await expect(page.locator(".review-title")).toBeVisible();
    await expect(page.getByRole("heading", { name: /集計/ })).toBeVisible();
  });

  test("reload keeps saved progress", async ({ page }) => {
    await page.goto(BASE);
    await page.getByTestId("start-round").click();
    await page.locator(".choice").first().click();
    await page.locator(".explanation-actions button").click();
    await page.reload();

    await expect(page.getByRole("heading", { name: /Rust Duel/ })).toBeVisible();
    // Saved progress is reflected on the title screen.
    await expect(page.locator(".progress-line")).toContainText("回答済み");
  });

  test("mobile viewport can answer a question", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE);
    await page.getByTestId("start-round").click();
    await page.locator(".choice").first().click();
    await expect(page.locator(".explanation")).toBeVisible();
  });
});
