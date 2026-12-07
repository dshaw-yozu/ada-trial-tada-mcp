import { expect, test } from "@playwright/test";
import { addTask, expectTask, inputs, taskRows } from "../../../test/coverage/browser/helpers";

test.use({ video: "on" });

test("walkthrough D-1", async ({ page, baseURL }) => {
  const t0 = Date.now();
  const since = () => Date.now() - t0;
  const mark = async (criterion: string, tc: string, start: number) => {
    test.info().annotations.push({ type: "mark", description: `${criterion} ${tc} ${start}-${since()}` });
    await test.info().attach(criterion, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  };

  await page.goto("/");
  await expect(page.getByText("No tasks yet.")).toBeVisible();

  // R-1, AC-2: no title, no task.
  let start = since();
  await page.getByRole("textbox", { name: /^Tags/ }).fill("errands");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter a title for the task.");
  await expect(taskRows(page)).toHaveCount(0);
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await mark("AC-2", "TC-9", start);
  await page.getByRole("textbox", { name: /^Tags/ }).fill("");

  // R-1, AC-1: a title alone, then a title, due date and tags.
  start = since();
  await addTask(page, inputs.titleOnly);
  await expectTask(page, "Book dentist appointment", undefined, []);
  await addTask(page, inputs.fullTask);
  await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
  await expect(page.getByRole("alert")).toHaveText("");
  await mark("AC-1", "TC-1", start);

  // R-10, AC-3: a network monitor records nothing while a task is added and listed.
  start = since();
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await addTask(page, inputs.spacedTags);
  await expectTask(page, "Renew home insurance", "2027-04-30", ["home", "admin", "urgent"]);
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);
  expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  await mark("AC-3", "TC-11", start);
});
