import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "./App";

function fill(label: string | RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test("the app shows its name as the page's heading", () => {
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Ta-Da Task List" })).toBeDefined();
});

test("AC-1: a task with a title alone is added with the form's submit and listed", () => {
  render(<App />);

  fill(/^Title/, "Buy milk");
  fireEvent.submit(screen.getByRole("form", { name: "Add a task" }));

  const list = screen.getByRole("list", { name: "Tasks" });
  expect(within(list).getByText("Buy milk")).toBeDefined();
  expect((screen.getByLabelText(/^Title/) as HTMLInputElement).value).toBe("");
});

test("AC-1: a task with a due date and tags is listed with them", () => {
  render(<App />);

  fill(/^Title/, "Pay rent");
  fill(/^Due date/, "2026-12-31");
  fill(/Tags/, "home, money");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  const item = within(screen.getByRole("list", { name: "Tasks" })).getAllByRole("listitem")[0];
  expect(within(item).getByText("Pay rent")).toBeDefined();
  expect(within(item).getByText("2026-12-31")).toBeDefined();
  expect(within(item).getByText("home")).toBeDefined();
  expect(within(item).getByText("money")).toBeDefined();
});

test("AC-1: the form's controls are labelled and the add button is a submit button", () => {
  render(<App />);

  expect((screen.getByRole("button", { name: "Add task" }) as HTMLButtonElement).type).toBe("submit");
  expect((screen.getByLabelText(/^Due date/) as HTMLInputElement).type).toBe("text");
});

test("AC-2: a task with no title is not added", () => {
  render(<App />);

  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  fill(/^Title/, "   ");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getByRole("alert").textContent).toMatch(/title/i);
});

test("AC-3: adding and listing a task makes no network request", () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch");
  render(<App />);

  fill(/^Title/, "Offline");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(screen.getByText("Offline")).toBeDefined();
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("AC-2: the user is told why, in an alert tied to the title field, and focus returns to it", () => {
  render(<App />);
  const title = screen.getByLabelText(/^Title/) as HTMLInputElement;
  const add = screen.getByRole("button", { name: "Add task" });

  add.focus();
  fireEvent.click(add);

  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe("Enter a title for the task.");
  expect(title.getAttribute("aria-invalid")).toBe("true");
  expect(title.getAttribute("aria-describedby")).toBe(alert.id);
  expect(document.activeElement).toBe(title);
});
