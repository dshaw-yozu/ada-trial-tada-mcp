import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectTask, inputs, watch } from "./helpers";

test("TC-11 No request to the internet while adding and listing", { tag: ["@R-10", "@AC-3"] }, async ({ page, baseURL }) => {
  const log = watch(page);
  const origin = new URL(baseURL!).origin;
  const atLoad: string[] = [];
  const afterLoad: string[] = [];
  let loaded = false;
  page.on("request", (request) => (loaded ? afterLoad : atLoad).push(`${request.method()} ${request.url()}`));
  page.on("websocket", (socket) => (loaded ? afterLoad : atLoad).push(`WS ${socket.url()}`));

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeVisible();
  loaded = true;

  await addTask(page, inputs.fullTask);
  await addTask(page, inputs.titleOnly);
  await expectTask(page, "Send quarterly invoice to Harbour Cafe", "2027-03-14", ["finance", "clients"]);
  await expectTask(page, "Book dentist appointment", undefined, []);
  await page.waitForLoadState("networkidle");

  await test.info().attach("requests", {
    body: `App origin: ${origin}\n\nAt load:\n${atLoad.join("\n")}\n\nWhile adding and listing:\n${afterLoad.join("\n") || "(none)"}`,
    contentType: "text/plain",
  });
  await attachEvidence(page, log);

  // The app's own files come from its own host; anything else is a request to the internet.
  const offOrigin = atLoad.filter((line) => {
    const url = new URL(line.split(" ")[1]);
    return !["data:", "blob:"].includes(url.protocol) && url.origin !== origin;
  });
  expect(atLoad.length).toBeGreaterThan(0);
  expect(offOrigin).toEqual([]);
  expect(afterLoad).toEqual([]);
  test.info().annotations.push({ type: "proof", description: "At load every request goes to the app's own host, and adding and listing two tasks makes no request at all" });
});
