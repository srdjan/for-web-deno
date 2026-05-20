import { expect, test } from "@playwright/test";
import { login } from "./helpers.ts";

test("channel renders seeded message history", async ({ page }) => {
  await login(page);
  await page.goto("/channel/chan-general");

  await expect(page.getByRole("heading", { name: /general/ })).toBeVisible();
  await expect(
    page.getByText("Pushed the SSR cutover branch last night."),
  ).toBeVisible();
});

test("composer posts a message and appends the returned fragment", async ({ page }) => {
  await login(page);
  await page.goto("/channel/chan-general");

  const text = `composer probe ${Date.now()}`;
  await page.getByPlaceholder(/^Message /).fill(text);
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.locator("#msg-list").getByText(text)).toBeVisible();
  await expect(page.getByPlaceholder(/^Message /)).toHaveValue("");
});

test("typing ping does not clear the composer draft", async ({ page }) => {
  await login(page);
  await page.goto("/channel/chan-general");

  const textarea = page.getByPlaceholder(/^Message /);
  const text = `typing draft ${Date.now()}`;
  const typingRequest = page.waitForResponse((response) =>
    response.url().endsWith("/channel/chan-general/typing") &&
    response.request().method() === "POST"
  );

  await textarea.pressSequentially(text);
  await typingRequest;

  await expect(textarea).toHaveValue(text);
});

// A message posted in one session must reach another session's open channel
// view over the /events SSE stream.
test("a message posted in one session streams to another over SSE", async ({ browser }) => {
  test.slow();
  const watcherContext = await browser.newContext();
  const senderContext = await browser.newContext();
  const watcher = await watcherContext.newPage();
  const sender = await senderContext.newPage();

  try {
    await login(watcher);
    await login(sender);
    await watcher.goto("/channel/chan-general");
    await sender.goto("/channel/chan-general");

    // Give the watcher's SSE stream a moment to connect before the broadcast.
    await watcher.waitForTimeout(1000);

    const text = `sse probe ${Date.now()}`;
    await sender.getByPlaceholder(/^Message /).fill(text);
    await sender.getByRole("button", { name: "Send" }).click();

    await expect(watcher.locator("#msg-list").getByText(text))
      .toBeVisible({ timeout: 15_000 });
  } finally {
    await watcherContext.close();
    await senderContext.close();
  }
});
