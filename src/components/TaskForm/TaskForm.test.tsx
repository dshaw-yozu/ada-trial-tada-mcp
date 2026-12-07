import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { TaskForm } from "./TaskForm";

test("AC-1: submitting passes the title, due date and parsed tags to onAdd and clears the form", () => {
  const onAdd = vi.fn(() => true);
  render(<TaskForm onAdd={onAdd} />);

  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: "Pay rent" } });
  fireEvent.change(screen.getByLabelText(/^Due date/), { target: { value: "2026-12-31" } });
  fireEvent.change(screen.getByLabelText(/Tags/), { target: { value: "home, money" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(onAdd).toHaveBeenCalledWith({ title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money"] });
  expect((screen.getByLabelText(/^Title/) as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText(/^Due date/) as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText(/Tags/) as HTMLInputElement).value).toBe("");
});

test("AC-2: when onAdd refuses the task, an alert tied to the title shows and focus returns to it", () => {
  render(<TaskForm onAdd={() => false} />);
  const title = screen.getByLabelText(/^Title/) as HTMLInputElement;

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
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: "Buy milk" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(screen.getByRole("alert").textContent).toBe("");
});

test("AC-2: the title is marked required before submit, and the label says so", () => {
  render(<TaskForm onAdd={() => true} />);
  const title = screen.getByLabelText(/^Title/) as HTMLInputElement;

  expect(title.required).toBe(true);
  expect(title.getAttribute("aria-required")).toBe("true");
  expect(screen.getByText(/required/i).closest("label")).toBe(title.labels?.[0]);
});

test("AC-2: the title's invalid state and alert clear as soon as a non-blank title is typed", () => {
  render(<TaskForm onAdd={() => false} />);
  const title = screen.getByLabelText(/^Title/) as HTMLInputElement;

  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  expect(title.getAttribute("aria-invalid")).toBe("true");

  fireEvent.change(title, { target: { value: "   " } });
  expect(title.getAttribute("aria-invalid")).toBe("true");

  fireEvent.change(title, { target: { value: "B" } });
  expect(title.getAttribute("aria-invalid")).toBe("false");
  expect(title.getAttribute("aria-describedby")).toBeNull();
  expect(screen.getByRole("alert").textContent).toBe("");
});

test("AC-1: the due date is a text field that takes a date typed as YYYY-MM-DD", () => {
  render(<TaskForm onAdd={() => true} />);
  const due = screen.getByLabelText(/^Due date/) as HTMLInputElement;

  expect(due.type).toBe("text");
  expect(due.getAttribute("placeholder")).toBe("YYYY-MM-DD");
});

test("AC-1: a due date that is not a real date is refused with an alert tied to the field", () => {
  const onAdd = vi.fn(() => true);
  render(<TaskForm onAdd={onAdd} />);
  const due = screen.getByLabelText(/^Due date/) as HTMLInputElement;

  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: "Pay rent" } });
  fireEvent.change(due, { target: { value: "2027-02-30" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  expect(onAdd).not.toHaveBeenCalled();
  expect(due.getAttribute("aria-invalid")).toBe("true");
  expect(due.getAttribute("aria-describedby")).toBe("task-due-error");
  expect(document.activeElement).toBe(due);

  fireEvent.change(due, { target: { value: "2027-03-14" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  expect(onAdd).toHaveBeenCalledWith({ title: "Pay rent", dueDate: "2027-03-14", tags: [] });
});
