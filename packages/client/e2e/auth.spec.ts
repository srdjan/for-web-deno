import { expect, test } from "@playwright/test";
import { EMAIL, PASSWORD } from "./helpers.ts";

test("unauthenticated root redirects to the login page", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.url()).toMatch(/\/login$/);
});

test("login authenticates and lands on the app shell", async ({ page }) => {
  await page.goto("/login/auth");
  await expect(page.getByText(/Sign into Stoat/)).toBeVisible();

  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();

  await page.waitForURL("**/app");
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
});

test("invalid credentials show an inline error", async ({ page }) => {
  await page.goto("/login/auth");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="password"]').fill("wrong-password");
  await page.getByRole("button", { name: "Login" }).click();

  await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/login\/auth$/);
});
