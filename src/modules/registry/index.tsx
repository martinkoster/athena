import { Cpu } from "lucide-react";
import type { ModuleDefinition } from "../../core/module-registry";
import { RegistryPage } from "./RegistryPage";

export const registryModule: ModuleDefinition = {
  id: "registry",
  labelKey: "modules.models.label",
  icon: Cpu,
  defaultPath: "/models",
  order: 3,
  routes: [{ path: "/models", element: <RegistryPage /> }],
};
