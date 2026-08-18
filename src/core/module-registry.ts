import type { RouteObject } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

export interface ModuleDefinition {
  id: string;
  labelKey: string;
  icon: LucideIcon;
  defaultPath: string;
  routes: RouteObject[];
  order: number;
}
