import { expect, test } from "@playwright/test";

// The page's own origin counts as local, so the check still means something when BASE_URL names the QA environment.
function isLocal(url: URL, origin: string) {
  return url.origin === origin || url.hostname === "localhost" || url.hostname === "127.0.0.1";
}


test("the app opens on its heading", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Ta-Da Task List");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeVisible();
});

test("AC-1: tasks are added by keyboard alone and listed", { tag: "@D-1" }, async ({ page, browserName }) => {
  await page.goto("/");
  const tasks = page.getByRole("list", { name: "Tasks" });

  await page.getByLabel(/^Title/).focus();
  await page.keyboard.type("Buy milk");
  await page.keyboard.press("Enter");
  await expect(tasks.getByText("Buy milk")).toBeVisible();

  await page.getByLabel(/^Title/).focus();
  await page.keyboard.type("Pay rent");
  await page.keyboard.press("Tab");
  if (browserName === "webkit") {
    // Playwright's WebKit build does not take typed digits in a date field's segments.
    await page.getByLabel("Due date").fill("2026-12-31");
  } else {
    await page.keyboard.type("12312026");
  }
  // A date input has several stops in each browser, so tab on until the tags field has focus.
  const tagsField = page.getByLabel(/Tags/);
  for (let i = 0; i < 6 && !(await tagsField.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(tagsField).toBeFocused();
  await page.keyboard.type("home, money");
  await page.keyboard.press("Enter");

  const item = tasks.getByRole("listitem").filter({ hasText: "Pay rent" });
  await expect(item).toBeVisible();
  await expect(item.getByText("home", { exact: true })).toBeVisible();
  await expect(item.getByText("money", { exact: true })).toBeVisible();
  await expect(item.locator("time")).toHaveAttribute("datetime", "2026-12-31");
});

test("AC-1: tasks can be added with the network off", { tag: "@D-1" }, async ({ page, context }) => {
  await page.goto("/");
  await context.setOffline(true);

  await page.getByLabel(/^Title/).fill("Offline task");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("list", { name: "Tasks" }).getByText("Offline task")).toBeVisible();
});

test("AC-1: the app opens and adds a task with the network already off", { tag: "@D-1" }, async ({ page, browser, baseURL, browserName }) => {
  // Record what the app loads, then open it in a context that is offline and serves only those files.
  const files = new Map<string, { body: Buffer; contentType: string }>();
  page.on("response", async (response) => {
    const body = await response.body().catch(() => null);
    if (body && response.status() === 200) {
      files.set(response.url(), { body, contentType: response.headers()["content-type"] ?? "" });
    }
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const context = await browser.newContext({
    baseURL,
    // Firefox refuses a navigation in an offline context even when a route would answer it, so there the
    // context stays online but still serves only the recorded files and fails on any other request.
    offline: browserName !== "firefox",
  });
  const offlinePage = await context.newPage();
  const missed: string[] = [];
  await context.route("**/*", (route) => {
    const file = files.get(route.request().url());
    if (file) return route.fulfill({ body: file.body, contentType: file.contentType });
    missed.push(route.request().url());
    return route.abort();
  });
  await offlinePage.goto("/");

  await offlinePage.getByLabel(/^Title/).fill("Opened offline");
  await offlinePage.getByRole("button", { name: "Add task" }).click();

  await expect(offlinePage.getByRole("list", { name: "Tasks" }).getByText("Opened offline")).toBeVisible();
  expect(missed).toEqual([]);
  await context.close();
});

test("AC-2: the title is marked required before submit", { tag: "@D-1" }, async ({ page }) => {
  await page.goto("/");

  const title = page.getByLabel(/^Title/);
  await expect(title).toHaveAttribute("required", "");
  await expect(title).toHaveAttribute("aria-required", "true");
  await expect(page.getByText("Title (required)")).toBeVisible();
});

test("AC-2: a task with no title is not added", { tag: "@D-1" }, async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("alert")).toHaveText("Enter a title for the task.");
  await expect(page.getByLabel(/^Title/)).toBeFocused();
  await expect(page.getByLabel(/^Title/)).toHaveAccessibleDescription("Enter a title for the task.");
  await expect(page.getByRole("list", { name: "Tasks" }).getByRole("listitem")).toHaveCount(0);

  await page.keyboard.type("B");
  await expect(page.getByLabel(/^Title/)).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert")).toHaveText("");
});

test("AC-3: adding and listing a task makes no request to the internet", { tag: "@D-1" }, async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? page.url()).origin;
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!["data:", "blob:", "about:"].includes(url.protocol) && !isLocal(url, origin)) {
      external.push(request.url());
    }
  });
  page.on("websocket", (socket) => {
    // The dev server's hot-reload socket is the page's own origin; any other host is a failure.
    if (!isLocal(new URL(socket.url()), origin)) external.push(socket.url());
  });
  await page.goto("/");

  await page.getByLabel(/^Title/).fill("Quiet task");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByText("Quiet task")).toBeVisible();
  expect(external).toEqual([]);
});
