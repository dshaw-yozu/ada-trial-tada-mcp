import { expect, test } from "@playwright/test";

test("the app opens on its heading", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Ta-Da Task List");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeVisible();
});

test("AC-1: tasks are added by keyboard alone and listed", async ({ page, browserName }) => {
  await page.goto("/");
  const tasks = page.getByRole("list", { name: "Tasks" });

  await page.getByLabel("Title").focus();
  await page.keyboard.type("Buy milk");
  await page.keyboard.press("Enter");
  await expect(tasks.getByText("Buy milk")).toBeVisible();

  await page.getByLabel("Title").focus();
  await page.keyboard.type("Pay rent");
  await page.keyboard.press("Tab");
  if (browserName === "webkit") {
    // Playwright's WebKit build does not take typed digits in a date field's segments.
    await page.getByLabel("Due date").fill("2026-12-31");
  } else {
    await page.keyboard.type("12312026");
  }
  // A date input has several stops in each browser, so tab on until the tags field has focus.
  for (let i = 0; i < 6 && !(await page.getByLabel(/Tags/).evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.type("home, money");
  await page.keyboard.press("Enter");

  const item = tasks.getByRole("listitem").filter({ hasText: "Pay rent" });
  await expect(item).toBeVisible();
  await expect(item.getByText("home", { exact: true })).toBeVisible();
  await expect(item.getByText("money", { exact: true })).toBeVisible();
  await expect(item.locator("time")).toHaveAttribute("datetime", "2026-12-31");
});

test("AC-1: tasks can be added with the network off", async ({ page, context }) => {
  await page.goto("/");
  await context.setOffline(true);

  await page.getByLabel("Title").fill("Offline task");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("list", { name: "Tasks" }).getByText("Offline task")).toBeVisible();
});

test("AC-2: a task with no title is not added", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("alert")).toHaveText("Enter a title for the task.");
  await expect(page.getByLabel("Title")).toBeFocused();
  await expect(page.getByLabel("Title")).toHaveAccessibleDescription("Enter a title for the task.");
  await expect(page.getByRole("list", { name: "Tasks" }).getByRole("listitem")).toHaveCount(0);
});

test("AC-3: adding and listing a task makes no request to the internet", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      external.push(request.url());
    }
  });
  await page.goto("/");

  await page.getByLabel("Title").fill("Quiet task");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByText("Quiet task")).toBeVisible();
  expect(external).toEqual([]);
});
