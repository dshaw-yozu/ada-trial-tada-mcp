import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectTask, inputs, taskList, taskRows, watch } from "../../test/coverage/browser/helpers";

const missingTitle = "Enter a title for the task.";

test("TC-2 Add a task with a title, a due date and several tags", { tag: ["@R-1", "@AC-1"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();

  await addTask(page, inputs.fullTask);

  await expect(taskRows(page)).toHaveCount(1);
  await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "The list shows Send quarterly invoice to Harbour Cafe, Due: 2027-03-14, with the tags finance and clients" });
});

test("TC-4 Add and list a task with the network off", { tag: ["@R-10", "@AC-1"] }, async ({ page, context, browser, baseURL }) => {
  // First the same two tasks with the network on, to compare against.
  const online = await browser.newContext({ baseURL });
  const onlinePage = await online.newPage();
  await onlinePage.goto("/");
  await addTask(onlinePage, inputs.titleOnly);
  await addTask(onlinePage, inputs.fullTask);
  await expectTask(onlinePage, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
  const listedOnline = await taskList(onlinePage).innerText();
  await online.close();

  const log = watch(page);
  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await context.setOffline(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);

  await addTask(page, inputs.titleOnly);
  await addTask(page, inputs.fullTask);

  await expectTask(page, "Book dentist appointment", undefined, []);
  await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
  const listedOffline = await taskList(page).innerText();
  await test.info().attach("listed", { body: JSON.stringify({ online: listedOnline, offline: listedOffline }, null, 2), contentType: "application/json" });
  expect(listedOffline).toBe(listedOnline);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "With the browser offline, Book dentist appointment and Send quarterly invoice to Harbour Cafe are listed with the same text as online" });
});

test("TC-6 Manual WCAG 2.2 AA checks that an automated audit cannot make", { tag: ["@R-16", "@AC-1"], annotation: [{ type: "manual", description: "A person checks focus visibility, reading order, the missing-title message being announced by a screen reader, reflow at 200% zoom and target size, on the empty, filled and missing-title states" }] }, async () => {
  test.skip(true, "TD-6 needs a person with a screen reader and human judgement of focus, zoom reflow and target size");
});

test("TC-8 Add a task in real Safari on the macOS laptop", { tag: ["@R-17", "@R-15", "@AC-1"], annotation: [{ type: "manual", description: "A person turns on keyboard navigation in Safari on the macOS laptop, then adds Book dentist appointment, and Send quarterly invoice to Harbour Cafe due 14 March 2027 tagged finance, clients, by keyboard, and checks both are listed" }] }, async () => {
  test.skip(true, "TD-8 needs a person on real Safari on the macOS laptop, with Safari's keyboard navigation setting turned on");
});

test("TC-9 Adding with no title adds no task", { tag: ["@R-1", "@AC-2"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();

  await page.getByRole("textbox", { name: /^Tags/ }).fill("errands");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("alert")).toHaveText(missingTitle);
  await expect(taskRows(page)).toHaveCount(0);
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await expect(page.getByLabel(/^Title/)).toBeFocused();
  await expect(page.getByRole("textbox", { name: /^Tags/ })).toHaveValue("errands");
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "With a tag but no title, the list still shows No tasks yet and the page says Enter a title for the task." });
});

test("TC-10 A title of only spaces adds no task", { tag: ["@R-1", "@AC-2"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await addTask(page, inputs.titleOnly);
  await expect(taskRows(page)).toHaveCount(1);

  await page.getByLabel(/^Title/).fill("     ");
  await page.getByLabel("Due date").fill("2027-05-01");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("alert")).toHaveText(missingTitle);
  await expect(taskRows(page)).toHaveCount(1);
  await expectTask(page, "Book dentist appointment", undefined, []);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "A title of five spaces with a due date is refused with Enter a title for the task., and the list still has only Book dentist appointment" });
});

test("TC-12 Tags separated by spaces and markup in a title are shown as typed", { tag: ["@R-1", "@AC-1"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");

  await addTask(page, inputs.spacedTags);
  await addTask(page, inputs.markupTitle);

  await expectTask(page, "Renew home insurance", "2027-04-30", ["home", "admin", "urgent"]);
  const markupRow = await expectTask(page, 'Fix <b>header</b> & footer "spacing"', undefined, []);
  await expect(markupRow.locator("span").first()).toHaveText('Fix <b>header</b> & footer "spacing"');
  await expect(taskList(page).locator("b")).toHaveCount(0);
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "Tags typed as home , admin , urgent are listed as home, admin and urgent, and the title reads Fix <b>header</b> & footer \"spacing\" as plain text with no bold element" });
});

test("TC-13 A title added after the missing-title message succeeds", { tag: ["@R-1", "@AC-2"] }, async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("alert")).toHaveText(missingTitle);

  await page.getByLabel(/^Title/).fill(inputs.titleOnly.title);
  await page.getByRole("button", { name: "Add task" }).click();

  await expectTask(page, "Book dentist appointment", undefined, []);
  await expect(page.getByRole("alert")).toHaveText("");
  await expect(page.getByText(missingTitle)).toHaveCount(0);
  await expect(page.getByLabel(/^Title/)).not.toHaveAttribute("aria-invalid", "true");
  await attachEvidence(page, log);
  test.info().annotations.push({ type: "proof", description: "After Enter a title for the task., typing Book dentist appointment adds it to the list and the message is gone" });
});
