import { expect, test } from "@playwright/test";
import { attachEvidence, expectTask, inputs, taskRows, watch } from "./helpers";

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
  // The due date is a text field labelled Due date (YYYY-MM-DD), so the date is typed in that form.
  await page.keyboard.type("2027-04-30");
  await expect(page.getByLabel("Due date")).toHaveValue("2027-04-30");

  // The due date is one stop, so one Tab reaches the tags field.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: /^Tags/ })).toBeFocused();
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
