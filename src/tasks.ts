export type Task = {
  id: number;
  title: string;
  dueDate?: string;
  tags: string[];
};

export type NewTask = {
  title: string;
  dueDate?: string;
  tags?: string[];
};

export function parseTags(input: string): string[] {
  const tags = input
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
  return [...new Set(tags)];
}

export function addTask(tasks: Task[], input: NewTask): Task[] {
  const title = input.title.trim();
  if (title === "") return tasks;

  const id = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;
  return [...tasks, { id, title, dueDate: input.dueDate || undefined, tags: input.tags ?? [] }];
}
