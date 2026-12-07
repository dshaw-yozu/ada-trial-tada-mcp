import { useRef, useState, type FormEvent } from "react";
import { parseTags, type NewTask } from "../../tasks";

export function TaskForm({ onAdd }: { onAdd: (task: NewTask) => boolean }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState("");
  const titleInput = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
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
        <label htmlFor="task-due">Due date</label>
        <input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <div>
        <label htmlFor="task-tags">Tags (separated by commas)</label>
        <input id="task-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
      </div>
      <button type="submit">Add task</button>
    </form>
  );
}
