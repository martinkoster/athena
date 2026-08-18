import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Trash2, Sparkles, RefreshCw, CalendarDays } from 'lucide-react';
import { tasksApi } from '../api';
import type { Task, UpdateTaskInput, TaskStatus } from '../types';

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
};

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  done: 'bg-green-100 text-green-700',
};

const STATUS_CYCLE: Record<TaskStatus, TaskStatus> = {
  open: 'in_progress',
  in_progress: 'done',
  done: 'open',
};

function dueDateClass(due: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (due < today) return 'text-red-600 font-medium';
  if (due === today) return 'text-amber-600 font-medium';
  return 'text-gray-500';
}

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, input: UpdateTaskInput) => void;
  isUpdating: boolean;
}

export function TaskCard({ task, onEdit, onDelete, onUpdate, isUpdating }: Props) {
  const { t } = useTranslation();
  const [advice, setAdvice] = useState<string | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState(false);

  const handleAdvice = async () => {
    setAdviceLoading(true);
    setAdviceError(false);
    try {
      const result = await tasksApi.getAiAdvice(task.id);
      setAdvice(result);
    } catch {
      setAdvice(null);
      setAdviceError(true);
    } finally {
      setAdviceLoading(false);
    }
  };

  const handleStatusCycle = () => {
    onUpdate(task.id, { status: STATUS_CYCLE[task.status] });
  };

  const handleDelete = () => {
    if (window.confirm(t('tasks.delete_confirm'))) {
      onDelete(task.id);
    }
  };

  const showAdvicePanel = adviceLoading || advice !== null || adviceError;

  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col gap-3 ${task.status === 'done' ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-2">
        <button
          onClick={handleStatusCycle}
          disabled={isUpdating}
          title={t(`tasks.status.${STATUS_CYCLE[task.status]}`)}
          className={`text-xs font-medium px-2 py-0.5 rounded-full cursor-pointer hover:opacity-80 disabled:cursor-default transition-opacity ${STATUS_COLORS[task.status]}`}
        >
          {t(`tasks.status.${task.status}`)}
        </button>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${PRIORITY_COLORS[task.priority]}`}>
          {t(`tasks.priority.${task.priority}`)}
        </span>
        <div className="ml-auto flex items-center gap-0.5">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
            title={t('tasks.edit')}
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 text-gray-400 hover:text-red-500 rounded"
            title={t('common.delete')}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div>
        <p className={`text-sm font-medium text-gray-900 ${task.status === 'done' ? 'line-through' : ''}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>
        )}
      </div>

      <div className="flex items-center justify-between mt-auto">
        {task.due_date ? (
          <div className={`flex items-center gap-1 text-xs ${dueDateClass(task.due_date)}`}>
            <CalendarDays size={12} />
            {task.due_date}
          </div>
        ) : (
          <span />
        )}
        <button
          onClick={handleAdvice}
          disabled={adviceLoading}
          className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 disabled:opacity-50 transition-colors"
        >
          {advice ? <RefreshCw size={12} /> : <Sparkles size={12} />}
          {advice ? t('tasks.ai_regenerate') : t('tasks.ai_advice')}
        </button>
      </div>

      {showAdvicePanel && (
        <div className="border-t border-gray-100 pt-3">
          {adviceLoading ? (
            <p className="text-xs text-gray-400 italic">{t('tasks.ai_loading')}</p>
          ) : adviceError ? (
            <p className="text-xs text-red-500">{t('common.error')}</p>
          ) : (
            <p className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{advice}</p>
          )}
        </div>
      )}
    </div>
  );
}
