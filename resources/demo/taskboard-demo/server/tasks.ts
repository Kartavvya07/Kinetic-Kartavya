export async function createTask(title: string) {
  if (!title.trim()) throw new Error("Task title is required");
  return fetch("/api/tasks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });
}
