import { expect, test } from "@playwright/test";

test("login page renders and links to the auth form", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle(/Stoat/);

  const login = page.getByRole("link", { name: "Log In" });
  await expect(login).toBeVisible();
  await login.click();

  await expect(page.getByText(/Sign into Stoat/)).toBeVisible();
});

test("root redirects to /login when unauthenticated", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.url()).toMatch(/\/login$/);
});
