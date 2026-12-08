import { useState } from "react";
import { createTask } from "../server/tasks";

export function TaskForm() {
  const [title, setTitle] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        createTask(title);
      }}
    >
      <input value={title} onChange={(event) => setTitle(event.target.value)} />
      <button>Add task</button>
    </form>
  );
}
