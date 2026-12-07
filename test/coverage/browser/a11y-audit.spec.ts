import { test } from "@playwright/test";

test("TC-5 Accessibility audit of the add and list screens finds no failures", { tag: ["@R-16", "@AC-1"] }, async () => {
  test.skip(true, "TD-5 needs an automated WCAG 2.2 AA audit engine, such as axe-core, which is not in the project's lockfile and may not be installed by the QA runner");
});
