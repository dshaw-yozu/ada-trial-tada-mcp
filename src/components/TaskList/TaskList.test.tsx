import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Task } from "../../tasks";
import { TaskList } from "./TaskList";

test("AC-1: with no tasks it says so", () => {
  render(<TaskList tasks={[]} />);

  expect(screen.getByText("No tasks yet.")).toBeDefined();
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});

test("AC-1: a task with a title alone is listed without a due date or tags", () => {
  const tasks: Task[] = [{ id: 1, title: "Buy milk", tags: [] }];
  render(<TaskList tasks={tasks} />);

  const item = within(screen.getByRole("list", { name: "Tasks" })).getByRole("listitem");
  expect(within(item).getByText("Buy milk")).toBeDefined();
  expect(item.querySelector("time")).toBeNull();
  expect(within(item).queryByRole("list")).toBeNull();
});

test("AC-1: a task's due date and tags are listed with it", () => {
  const tasks: Task[] = [{ id: 1, title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money"] }];
  render(<TaskList tasks={tasks} />);

  const item = within(screen.getByRole("list", { name: "Tasks" })).getAllByRole("listitem")[0];
  expect(item.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-31");
  const tags = within(item).getByRole("list", { name: "Tags for Pay rent" });
  expect(within(tags).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["home", "money"]);
});
