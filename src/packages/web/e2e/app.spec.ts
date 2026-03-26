import { expect, test } from "@playwright/test";

test.describe("web shell (Phase 9 E2E)", () => {
  test("starts from menu, begins play, then pause and resume", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Space Fighter" })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();

    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByRole("dialog", { name: "Main menu" })).toBeHidden();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();

    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.getByRole("dialog", { name: "Paused" })).toBeHidden();
  });
});
