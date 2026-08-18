import type { ModuleDefinition } from "./module-registry";
import { tasksModule } from "../modules/tasks";
import { chatModule } from "../modules/chat";
import { registryModule } from "../modules/registry";
import { settingsModule } from "../modules/settings";

// Einzige Stelle, die beim Hinzufügen eines neuen Moduls geändert wird.
export const MODULES: ModuleDefinition[] = [
  tasksModule,
  chatModule,
  registryModule,
  settingsModule,
];
