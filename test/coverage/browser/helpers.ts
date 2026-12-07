import { expect, test, type Page } from "@playwright/test";

export type TaskInput = { title: string; due?: string; tags?: string };

// The repo holds no copy of the seed's task_inputs, so these are example values that do what each input must.
export const inputs = {
  titleOnly: { title: "Book dentist appointment" },
  fullTask: { title: "Send quarterly invoice to Harbour Cafe", due: "2027-03-14", tags: "finance, clients" },
  spacedTags: { title: "Renew home insurance", due: "2027-04-30", tags: "home , admin , urgent" },
  markupTitle: { title: 'Fix <b>header</b> & footer "spacing"' },
} satisfies Record<string, TaskInput>;

// Records console errors and failed requests, so each test can attach them and fail on a fatal one.
export function watch(page: Page) {
  const log: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") log.push(`console error: ${msg.text()}`);
  });
  page.on("pageerror", (err) => log.push(`page error: ${err.message}`));
  page.on("requestfailed", (req) => log.push(`failed request: ${req.method()} ${req.url()} ${req.failure()?.errorText ?? ""}`));
  return log;
}

export async function attachEvidence(page: Page, log: string[]) {
  await test.info().attach("screenshot", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  if (log.length > 0) await test.info().attach("console", { body: log.join("\n"), contentType: "text/plain" });
}

export function taskList(page: Page) {
  return page.getByRole("list", { name: "Tasks" });
}

// The task rows only, not the tags nested inside each one.
export function taskRows(page: Page) {
  return taskList(page).locator(":scope > li");
}

export async function addTask(page: Page, input: TaskInput) {
  await page.getByLabel(/^Title/).fill(input.title);
  if (input.due) await page.getByLabel("Due date").fill(input.due);
  if (input.tags) await page.getByRole("textbox", { name: /^Tags/ }).fill(input.tags);
  await page.getByRole("button", { name: "Add task" }).click();
}

export async function expectTask(page: Page, title: string, due: string | undefined, tags: string[]) {
  const row = taskRows(page).filter({ has: page.getByText(title, { exact: true }) });
  await expect(row).toHaveCount(1);
  if (due) {
    await expect(row.locator("time")).toHaveAttribute("datetime", due);
    await expect(row.locator("time")).toHaveText(due);
  } else {
    await expect(row.locator("time")).toHaveCount(0);
  }
  const tagItems = row.getByRole("list", { name: `Tags for ${title}` }).getByRole("listitem");
  if (tags.length > 0) await expect(tagItems).toHaveText(tags);
  else await expect(row.getByRole("list")).toHaveCount(0);
  return row;
}
