import { expect, test } from "@playwright/test";
import { addTask, expectTask, inputs, taskList } from "./helpers";

test("TC-7 Add and list works the same in Chrome, Firefox and Safari engines", { tag: ["@R-17", "@AC-1"] }, async ({ playwright, baseURL }) => {
  const listed: Record<string, string> = {};
  for (const engine of [playwright.chromium, playwright.firefox, playwright.webkit]) {
    const browser = await engine.launch();
    try {
      // Firefox keeps its own certificate store, which does not hold the QA environment's issuer.
      const context = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto("/");
      await expect(page.getByText("No tasks yet.")).toBeVisible();

      await addTask(page, inputs.titleOnly);
      await addTask(page, inputs.fullTask);

      await expectTask(page, "Book dentist appointment", undefined, []);
      await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
      listed[engine.name()] = await taskList(page).innerText();
      await test.info().attach(`screenshot ${engine.name()} ${browser.version()}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
      expect(errors, `${engine.name()} page errors`).toEqual([]);
    } finally {
      await browser.close();
    }
  }
  await test.info().attach("listed", { body: JSON.stringify(listed, null, 2), contentType: "application/json" });
  expect(listed.firefox).toBe(listed.chromium);
  expect(listed.webkit).toBe(listed.chromium);
  test.info().annotations.push({ type: "proof", description: "Chromium, Firefox and WebKit each list Book dentist appointment and Send quarterly invoice to Harbour Cafe, due 2027-03-14, tagged finance and clients, with the same text" });
});
