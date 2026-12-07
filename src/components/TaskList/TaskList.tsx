import type { Task } from "../../tasks";

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <section aria-labelledby="tasks-heading">
      <h2 id="tasks-heading">Your tasks</h2>
      {tasks.length === 0 ? <p>No tasks yet.</p> : null}
      <ul aria-label="Tasks">
        {tasks.map((task) => (
          <li key={task.id}>
            <span>{task.title}</span>
            {task.dueDate ? (
              <>
                {" "}
                <span>Due: </span>
                <time dateTime={task.dueDate}>{task.dueDate}</time>
              </>
            ) : null}
            {task.tags.length > 0 ? (
              <ul aria-label={`Tags for ${task.title}`}>
                {task.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
