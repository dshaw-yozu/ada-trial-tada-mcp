import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectTask, inputs, taskList, taskRows, watch } from "../../test/coverage/browser/helpers";

const missingTitle = "Enter a title for the task.";

test("TC-14 A due date can be typed by keyboard in the Safari engine", {
  tag: ["@R-15", "@R-17", "@AC-1"],
  annotation: [{ type: "added", description: "implied requirement: Code review found the project's own keyboard test fills the date in WebKit instead of typing it, so keyboard date entry in Safari was unproved" }],
}, async ({ playwright, baseURL }) => {
  const browser = await playwright.webkit.launch();
  try {
    const page = await (await browser.newContext({ baseURL })).newPage();
    const log = watch(page);
    await page.goto("/");
    await expect(page.getByText("No tasks yet.")).toBeVisible();

    await page.getByLabel(/^Title/).focus();
    await page.keyboard.type(inputs.fullTask.title);
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Due date")).toBeFocused();
    // The due date is a text field labelled Due date (YYYY-MM-DD), so the date is typed in that form.
    await page.keyboard.type("2027-03-14");
    await test.info().attach("date field value", { body: JSON.stringify({ value: await page.getByLabel("Due date").inputValue() }), contentType: "application/json" });
    await expect(page.getByLabel("Due date")).toHaveValue("2027-03-14");
    await page.getByRole("textbox", { name: /^Tags/ }).focus();
    await page.keyboard.type(inputs.fullTask.tags);
    await page.keyboard.press("Enter");

    await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
    await attachEvidence(page, log);
    test.info().annotations.push({ type: "proof", description: "In WebKit, typing 2027-03-14 in the due date field lists the task Due: 2027-03-14" });
  } finally {
    await browser.close();
  }
});

test("TC-15 The empty list beside No tasks yet", {
  tag: ["@R-16", "@AC-1"],
  annotation: [{ type: "added", description: "exploratory: Code review found the empty state shows No tasks yet and also an empty list labelled Tasks; this records what the page exposes to assistive technology" }],
}, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();

  const snapshot = await page.getByRole("region", { name: "Your tasks" }).ariaSnapshot();
  await test.info().attach("accessibility tree", { body: snapshot, contentType: "text/plain" });
  await expect(taskList(page)).toHaveCount(1);
  await expect(taskRows(page)).toHaveCount(0);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "With no tasks, the Your tasks region holds both No tasks yet and an empty list named Tasks" });
});

test("TC-16 A second try with no title leaves the message unchanged", {
  tag: ["@R-1", "@AC-2"],
  annotation: [{ type: "added", description: "edge case: Code review found a second empty submit sets the same message, so a screen reader may not announce it again" }],
}, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("alert")).toHaveText(missingTitle);

  // Count every change to the alert's content on the second try.
  await page.getByRole("alert").evaluate((el) => {
    (window as unknown as { alertChanges: number }).alertChanges = 0;
    new MutationObserver((records) => ((window as unknown as { alertChanges: number }).alertChanges += records.length)).observe(el, { childList: true, characterData: true, subtree: true });
  });
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByLabel(/^Title/)).toBeFocused();
  await expect(page.getByRole("alert")).toHaveText(missingTitle);
  const changes = await page.evaluate(() => (window as unknown as { alertChanges: number }).alertChanges);
  await test.info().attach("alert changes on second try", { body: JSON.stringify({ changes }), contentType: "application/json" });
  expect(changes).toBe(0);
  await expect(taskRows(page)).toHaveCount(0);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "On a second try with no title, no task is added and the Enter a title for the task. message does not change, so it is not announced again; focus returns to the title" });
});

test("TC-17 Repeated tags, a trailing comma and spaces round a title", {
  tag: ["@R-1", "@AC-1"],
  annotation: [{ type: "added", description: "edge case: the change trims the title and splits, trims and de-duplicates tags; the expected result is the code's own behaviour in tasks.ts" }],
}, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");

  await addTask(page, { title: "   Water the plants   ", tags: "garden, garden, ,home," });

  await expectTask(page, "Water the plants", undefined, ["garden", "home"]);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "Water the plants is listed without its spaces, with the tags garden and home once each and no empty tag" });
});

test("TC-18 The form clears after each add and tasks stay in the order added", {
  tag: ["@R-1", "@AC-1"],
  annotation: [{ type: "added", description: "implied requirement: adding several tasks in a row relies on the form clearing and the list keeping its order" }],
}, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");

  await addTask(page, inputs.fullTask);
  await expect(page.getByLabel(/^Title/)).toHaveValue("");
  await expect(page.getByLabel("Due date")).toHaveValue("");
  await expect(page.getByRole("textbox", { name: /^Tags/ })).toHaveValue("");
  await addTask(page, inputs.titleOnly);
  await addTask(page, inputs.titleOnly);

  await expect(taskRows(page).locator(":scope > span:first-child")).toHaveText([
    "Send quarterly invoice to Harbour Cafe",
    "Book dentist appointment",
    "Book dentist appointment",
  ]);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "After each add the title, due date and tags are empty, and three tasks are listed in the order added, a repeated title included" });
});

test("TC-19 Tasks after the page is reloaded", {
  tag: ["@R-1", "@AC-1"],
  annotation: [{ type: "added", description: "exploratory: the change keeps tasks only in the page's memory; no criterion says whether they should survive a reload, so this records what the app does" }],
}, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await addTask(page, inputs.titleOnly);
  await expectTask(page, "Book dentist appointment", undefined, []);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeVisible();
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await expect(taskRows(page)).toHaveCount(0);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "After a reload, Book dentist appointment is gone and the list shows No tasks yet" });
});
