import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "./AppShell";
import { MODULES } from "./modules";
import { OnboardingPage } from "../pages/OnboardingPage";

const moduleRoutes = MODULES.flatMap((m) => m.routes);

export const router = createBrowserRouter([
  {
    path: "/onboarding",
    element: <OnboardingPage />,
  },
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/tasks" replace /> },
      ...moduleRoutes,
    ],
  },
]);
