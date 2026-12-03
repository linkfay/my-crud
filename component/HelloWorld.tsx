type Todo = {
  id: number;
  task: string;
  done: boolean;
};

function isTodo(value: unknown): value is Todo {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "task" in value &&
    typeof value.task === "string" &&
    "done" in value &&
    typeof value.done === "boolean"
  );
}

export default async function HelloWorld() {
  const response = await fetch("http://localhost:8000/api/todos", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch todos: HTTP ${response.status}`);
  }

  const todos: unknown = await response.json();

  if (!Array.isArray(todos) || !todos.every(isTodo)) {
    throw new Error("Invalid todos response: expected an array of todos");
  }

  return (
    <section className="w-full text-zinc-950 dark:text-zinc-50">
      <h2 className="mb-4 text-2xl font-semibold">HelloWorld</h2>
      {todos.length === 0 ? (
        <p>No todos yet.</p>
      ) : (
        <ul className="space-y-3">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <span>{todo.task}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {todo.done ? "Completed" : "Pending"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
