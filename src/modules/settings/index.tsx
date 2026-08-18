import { Settings } from "lucide-react";
import type { ModuleDefinition } from "../../core/module-registry";
import { SettingsPage } from "./SettingsPage";

export const settingsModule: ModuleDefinition = {
  id: "settings",
  labelKey: "modules.settings.label",
  icon: Settings,
  defaultPath: "/settings",
  order: 4,
  routes: [{ path: "/settings", element: <SettingsPage /> }],
};
