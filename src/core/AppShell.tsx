import { useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { MODULES } from "./modules";
import { useTranslation } from "react-i18next";
import { useAppStore } from "../store/app-store";

export function AppShell() {
  const { t } = useTranslation();
  const activeModelId = useAppStore((s) => s.activeModelId);
  const setActiveModel = useAppStore((s) => s.setActiveModel);

  useEffect(() => {
    invoke<string | null>("get_active_model").then((id) => {
      if (id) setActiveModel(id);
    });
  }, [setActiveModel]);

  return (
    <div className="flex flex-col h-screen">
      {/* Top Bar */}
      <header className="flex items-center justify-between h-12 px-4 bg-white border-b border-gray-200 shrink-0">
        <span className="font-semibold text-lg text-indigo-600">Athena</span>
        <div className="flex items-center gap-3 text-sm text-gray-500">
          {activeModelId ? (
            <span className="bg-gray-100 px-2 py-0.5 rounded">{activeModelId}</span>
          ) : (
            <span className="text-amber-500">Kein Modell aktiv</span>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav className="w-16 flex flex-col items-center py-4 gap-2 bg-white border-r border-gray-200 shrink-0">
          {MODULES.sort((a, b) => a.order - b.order).map((mod) => (
            <NavLink
              key={mod.id}
              to={mod.defaultPath}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 p-2 rounded-lg w-12 transition-colors text-xs ${
                  isActive
                    ? "bg-indigo-100 text-indigo-600"
                    : "text-gray-500 hover:bg-gray-100"
                }`
              }
            >
              <mod.icon size={20} />
              <span className="leading-tight text-center">{t(mod.labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
