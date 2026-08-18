// Task Management
export type TaskStatus = "open" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  due_date?: string;
}

// Chat
export type MessageRole = "user" | "assistant";

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  model_id: string;
  system_prompt: string;
  created_at: string;
  updated_at: string;
}

// Model Registry
export type DownloadState =
  | "not_installed"
  | "downloading"
  | "paused"
  | "installed"
  | "update_available";

export interface ModelState {
  modelId: string;
  installedVersion: string | null;
  filePath: string | null;
  fileSizeBytes: number | null;
  sha256: string | null;
  downloadedAt: string | null;
  isActive: boolean;
  downloadState: DownloadState;
}

export interface ManifestModel {
  id: string;
  family: string;
  displayName: string;
  description: string;
  modelVersion: string;
  format: string;
  quantization: string;
  sizeBytes: number;
  source: {
    type: string;
    repo: string;
    filename: string;
    requiresAuth: boolean;
    authHint?: string;
  };
  sha256: string;
  minRamBytes: number;
  recommendedForCpuOnly: boolean;
  languages: string[];
  tags: string[];
  ollamaTag: string;
  deprecated: boolean;
}
