import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectTask, inputs, taskRows, watch } from "./helpers";

test("TC-1 Add a task with a title alone and see it listed", { tag: ["@R-1", "@AC-1"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await expect(taskRows(page)).toHaveCount(0);

  await addTask(page, inputs.titleOnly);

  await expect(taskRows(page)).toHaveCount(1);
  await expectTask(page, "Book dentist appointment", undefined, []);
  await expect(page.getByText("No tasks yet.")).toHaveCount(0);
  await attachEvidence(page, log);
  expect(log.filter((line) => !line.startsWith("failed request"))).toEqual([]);
  test.info().annotations.push({ type: "proof", description: "The list shows one task, Book dentist appointment, with no due date and no tags, and No tasks yet is gone" });
});
