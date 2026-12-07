import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { TaskForm } from "./TaskForm";

test("AC-1: submitting passes the title, due date and parsed tags to onAdd and clears the form", () => {
  const onAdd = vi.fn(() => true);
  render(<TaskForm onAdd={onAdd} />);

  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Pay rent" } });
  fireEvent.change(screen.getByLabelText("Due date"), { target: { value: "2026-12-31" } });
  fireEvent.change(screen.getByLabelText(/Tags/), { target: { value: "home, money" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(onAdd).toHaveBeenCalledWith({ title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money"] });
  expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText("Due date") as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText(/Tags/) as HTMLInputElement).value).toBe("");
});

test("AC-2: when onAdd refuses the task, an alert tied to the title shows and focus returns to it", () => {
  render(<TaskForm onAdd={() => false} />);
  const title = screen.getByLabelText("Title") as HTMLInputElement;

  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe("Enter a title for the task.");
  expect(title.getAttribute("aria-invalid")).toBe("true");
  expect(title.getAttribute("aria-describedby")).toBe(alert.id);
  expect(document.activeElement).toBe(title);
});

test("AC-2: the alert clears once a task is added", () => {
  const onAdd = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(<TaskForm onAdd={onAdd} />);

  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Buy milk" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(screen.getByRole("alert").textContent).toBe("");
});
