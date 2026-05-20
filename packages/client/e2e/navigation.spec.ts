import { expect, test } from "@playwright/test";
import { login } from "./helpers.ts";

test("settings tab swaps only the pane without a full page load", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();

  // A marker on window survives an in-place HTMX swap; a full document
  // reload would clear it. This is what proves the swap stayed partial.
  await page.evaluate(() => {
    (window as unknown as { __nav?: string }).__nav = "preserved";
  });

  await page.getByRole("link", { name: "Profile" }).click();

  await expect(page).toHaveURL(/\/settings\/profile$/);
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();

  const marker = await page.evaluate(() =>
    (window as unknown as { __nav?: string }).__nav
  );
  expect(marker).toBe("preserved");
});
