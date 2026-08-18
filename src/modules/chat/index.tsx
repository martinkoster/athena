import { MessageSquare } from "lucide-react";
import type { ModuleDefinition } from "../../core/module-registry";
import { ChatPage } from "./ChatPage";

export const chatModule: ModuleDefinition = {
  id: "chat",
  labelKey: "modules.chat.label",
  icon: MessageSquare,
  defaultPath: "/chat",
  order: 2,
  routes: [
    { path: "/chat", element: <ChatPage /> },
    { path: "/chat/:id", element: <ChatPage /> },
  ],
};
