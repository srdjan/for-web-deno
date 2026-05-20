import type { Page } from "@playwright/test";

// Local-mode seed credentials (packages/client/server/infra/fixtures.ts).
export const EMAIL = "ada@stoat.test";
export const PASSWORD = "password123";

// Signs in through the real SSR auth form and lands on the app shell.
export async function login(page: Page): Promise<void> {
  await page.goto("/login/auth");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await page.waitForURL("**/app");
}
