export type TaskStatus = 'open' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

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
  priority?: string;
  due_date?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  due_date?: string;
}

export type FilterDue = 'all' | 'overdue' | 'today' | 'this_week';
export type SortBy = 'due_date' | 'priority' | 'created_at';

export interface TaskFiltersState {
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  due: FilterDue;
  sortBy: SortBy;
  showDone: boolean;
}
