import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { useTasks } from './hooks/useTasks';
import { TaskCard } from './components/TaskCard';
import { TaskForm } from './components/TaskForm';
import { TaskFilters } from './components/TaskFilters';
import type { Task, TaskFiltersState, CreateTaskInput, UpdateTaskInput } from './types';

const PRIORITY_ORDER: Record<string, number> = {
  critical: 4, high: 3, medium: 2, low: 1,
};

const DEFAULT_FILTERS: TaskFiltersState = {
  status: 'all',
  priority: 'all',
  due: 'all',
  sortBy: 'due_date',
  showDone: false,
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function endOfWeekStr() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

export function TasksPage() {
  const { t } = useTranslation();
  const { data: tasks = [], isLoading, error, create, update, remove } = useTasks();
  const [filters, setFilters] = useState<TaskFiltersState>(DEFAULT_FILTERS);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const filteredTasks = useMemo(() => {
    const tod = todayStr();
    const eow = endOfWeekStr();

    const list = tasks.filter((task) => {
      if (!filters.showDone && task.status === 'done') return false;
      if (filters.status !== 'all' && task.status !== filters.status) return false;
      if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
      if (filters.due !== 'all') {
        if (!task.due_date) return false;
        if (filters.due === 'overdue' && task.due_date >= tod) return false;
        if (filters.due === 'today' && task.due_date !== tod) return false;
        if (filters.due === 'this_week' && (task.due_date < tod || task.due_date > eow)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'due_date') {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return a.due_date.localeCompare(b.due_date);
      }
      if (filters.sortBy === 'priority') {
        return (PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }, [tasks, filters]);

  const handleCreate = async (input: CreateTaskInput | UpdateTaskInput) => {
    await create.mutateAsync(input as CreateTaskInput);
    setShowCreate(false);
  };

  const handleEdit = async (input: CreateTaskInput | UpdateTaskInput) => {
    if (!editTask) return;
    await update.mutateAsync({ id: editTask.id, input: input as UpdateTaskInput });
    setEditTask(null);
  };

  const handleStatusUpdate = (id: string, input: UpdateTaskInput) => {
    update.mutate({ id, input });
  };

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">{t('tasks.title')}</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          {t('tasks.create')}
        </button>
      </div>

      <TaskFilters
        filters={filters}
        onChange={(partial) => setFilters((f) => ({ ...f, ...partial }))}
      />

      {isLoading ? (
        <p className="text-sm text-gray-400">{t('common.loading')}</p>
      ) : error ? (
        <p className="text-sm text-red-500">{t('common.error')}</p>
      ) : filteredTasks.length === 0 ? (
        <p className="text-sm text-gray-400 mt-4">{t('tasks.empty')}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto pb-2">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditTask}
              onDelete={(id) => remove.mutate(id)}
              onUpdate={handleStatusUpdate}
              isUpdating={update.isPending}
            />
          ))}
        </div>
      )}

      {showCreate && (
        <TaskForm
          onSubmit={handleCreate}
          onClose={() => setShowCreate(false)}
          isPending={create.isPending}
        />
      )}
      {editTask && (
        <TaskForm
          task={editTask}
          onSubmit={handleEdit}
          onClose={() => setEditTask(null)}
          isPending={update.isPending}
        />
      )}
    </div>
  );
}
