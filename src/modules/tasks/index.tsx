import { CheckSquare } from "lucide-react";
import type { ModuleDefinition } from "../../core/module-registry";
import { TasksPage } from "./TasksPage";

export const tasksModule: ModuleDefinition = {
  id: "tasks",
  labelKey: "modules.tasks.label",
  icon: CheckSquare,
  defaultPath: "/tasks",
  order: 1,
  routes: [
    { path: "/tasks", element: <TasksPage /> },
  ],
};
