import { expect, test, type Locator, type Page } from "@playwright/test";
import { attachEvidence, expectTask, inputs, taskRows, watch } from "./helpers";

async function tabTo(page: Page, target: Locator, maxPresses: number) {
  for (let i = 0; i < maxPresses && !(await target.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

test("TC-3 Add a task with the keyboard alone", { tag: ["@R-15", "@AC-1"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeVisible();

  // From page load, with no pointer: the title field is the first stop.
  await page.keyboard.press("Tab");
  await expect(page.getByLabel(/^Title/)).toBeFocused();
  await page.keyboard.type(inputs.spacedTags.title);

  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Due date")).toBeFocused();
  // The browser's locale is en-US, so the date field takes month, day and year in that order.
  await page.keyboard.type("04302027");
  await expect(page.getByLabel("Due date")).toHaveValue("2027-04-30");

  // A date field has a stop for each part in some browsers, so tab on until the tags field has focus.
  await tabTo(page, page.getByRole("textbox", { name: /^Tags/ }), 6);
  await page.keyboard.type(inputs.spacedTags.tags);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Add task" })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(taskRows(page)).toHaveCount(1);
  await expectTask(page, "Renew home insurance", "2027-04-30", ["home", "admin", "urgent"]);
  await attachEvidence(page, log);
  expect(log.filter((line) => !line.startsWith("failed request"))).toEqual([]);
  test.info().annotations.push({ type: "proof", description: "Using only Tab, typing and Enter from page load, Renew home insurance is listed, due 2027-04-30, with the tags home, admin and urgent" });
});
