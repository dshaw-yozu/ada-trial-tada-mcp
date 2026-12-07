import { expect, test } from "vitest";
import { addTask, parseTags } from "../../src/tasks";

test("parseTags splits on commas, trims and drops empties and duplicates", () => {
  expect(parseTags(" home, work ,,home")).toEqual(["home", "work"]);
});

test("addTask appends a task with a title alone", () => {
  const tasks = addTask([], { title: "Buy milk" });

  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({ title: "Buy milk", dueDate: undefined, tags: [] });
});

test("addTask keeps the due date and tags", () => {
  const tasks = addTask([], { title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money"] });

  expect(tasks[0]).toMatchObject({ title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money"] });
});

test("addTask adds nothing when the title is empty or blank", () => {
  const existing = addTask([], { title: "One" });

  expect(addTask(existing, { title: "" })).toBe(existing);
  expect(addTask(existing, { title: "   " })).toBe(existing);
});

test("addTask gives each task its own id", () => {
  const tasks = addTask(addTask([], { title: "A" }), { title: "B" });

  expect(tasks[0].id).not.toBe(tasks[1].id);
});
