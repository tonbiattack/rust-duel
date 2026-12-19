import { expect, test } from "playwright/test";

test("footer links to the portfolio site", async ({ page }) => {
  await page.goto("/rust-duel/");

  const link = page.locator(".app-footer a");
  await expect(link).toHaveAttribute("href", "https://tonbiattack.github.io/");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(link).toHaveAccessibleName("他のアプリを見る（新しいタブで開きます）");
  await expect(link).toBeVisible();

  await page.getByRole("button", { name: "English" }).click();
  await expect(link).toHaveAccessibleName("See other apps (opens in a new tab)");
});

test("footer does not cause horizontal scroll on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/rust-duel/");

  const link = page.locator(".app-footer a");
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();
  expect(
    await page.evaluate(
      "document.documentElement.scrollWidth <= document.documentElement.clientWidth",
    ),
  ).toBe(true);
});
