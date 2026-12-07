import { useRef, useState, type FormEvent } from "react";
import { parseTags, type NewTask } from "../../tasks";

function isValidDate(value: string) {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function TaskForm({ onAdd }: { onAdd: (task: NewTask) => boolean }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState("");
  const [dueError, setDueError] = useState("");
  const titleInput = useRef<HTMLInputElement>(null);
  const dueInput = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isValidDate(dueDate)) {
      setDueError("Enter the due date as YYYY-MM-DD, for example 2027-03-14.");
      dueInput.current?.focus();
      return;
    }
    setDueError("");
    const added = onAdd({ title, dueDate, tags: parseTags(tags) });
    if (!added) {
      setError("Enter a title for the task.");
      titleInput.current?.focus();
      return;
    }
    setError("");
    setTitle("");
    setDueDate("");
    setTags("");
  }

  return (
    <form aria-label="Add a task" onSubmit={submit} noValidate>
      <div>
        <label htmlFor="task-title">Title (required)</label>
        <input
          id="task-title"
          ref={titleInput}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (e.target.value.trim() !== "") setError("");
          }}
          required
          aria-required="true"
          aria-invalid={error !== ""}
          aria-describedby={error ? "task-title-error" : undefined}
        />
        <p id="task-title-error" role="alert">
          {error}
        </p>
      </div>
      <div>
        <label htmlFor="task-due">Due date (YYYY-MM-DD)</label>
        <input
          id="task-due"
          ref={dueInput}
          type="text"
          inputMode="numeric"
          placeholder="YYYY-MM-DD"
          autoComplete="off"
          value={dueDate}
          onChange={(e) => {
            setDueDate(e.target.value);
            if (isValidDate(e.target.value)) setDueError("");
          }}
          aria-invalid={dueError !== ""}
          aria-describedby={dueError ? "task-due-error" : undefined}
        />
        {dueError && (
          <p id="task-due-error" role="alert">
            {dueError}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="task-tags">Tags (separated by commas)</label>
        <input id="task-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
      </div>
      <button type="submit">Add task</button>
    </form>
  );
}
