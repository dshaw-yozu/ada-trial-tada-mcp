import { useState } from "react";
import { TaskForm } from "./TaskForm";
import { TaskList } from "./TaskList";
import { addTask, type NewTask, type Task } from "./tasks";

export function App() {
  const [tasks, setTasks] = useState<Task[]>([]);

  function add(input: NewTask): boolean {
    const next = addTask(tasks, input);
    if (next === tasks) return false;
    setTasks(next);
    return true;
  }

  return (
    <main>
      <h1>Starter app</h1>
      <TaskForm onAdd={add} />
      <TaskList tasks={tasks} />
    </main>
  );
}
