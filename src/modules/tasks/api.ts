import { invoke } from '@tauri-apps/api/core';
import type { Task, CreateTaskInput, UpdateTaskInput } from './types';

export const tasksApi = {
  list: () => invoke<Task[]>('list_tasks'),
  create: (input: CreateTaskInput) => invoke<Task>('create_task', { input }),
  update: (id: string, input: UpdateTaskInput) => invoke<Task>('update_task', { id, input }),
  remove: (id: string) => invoke<void>('delete_task', { id }),
  getAiAdvice: (taskId: string) => invoke<string>('get_ai_advice', { taskId }),
};
