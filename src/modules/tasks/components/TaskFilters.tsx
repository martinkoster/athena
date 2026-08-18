import { useTranslation } from 'react-i18next';
import type { TaskFiltersState, TaskStatus, TaskPriority, FilterDue, SortBy } from '../types';

interface Props {
  filters: TaskFiltersState;
  onChange: (partial: Partial<TaskFiltersState>) => void;
}

export function TaskFilters({ filters, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={filters.status}
        onChange={(e) => onChange({ status: e.target.value as TaskStatus | 'all' })}
        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
      >
        <option value="all">{t('tasks.filter.all')}</option>
        {(['open', 'in_progress', 'done'] as TaskStatus[]).map((s) => (
          <option key={s} value={s}>{t(`tasks.status.${s}`)}</option>
        ))}
      </select>

      <select
        value={filters.priority}
        onChange={(e) => onChange({ priority: e.target.value as TaskPriority | 'all' })}
        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
      >
        <option value="all">{t('tasks.filter.all')}</option>
        {(['low', 'medium', 'high', 'critical'] as TaskPriority[]).map((p) => (
          <option key={p} value={p}>{t(`tasks.priority.${p}`)}</option>
        ))}
      </select>

      <select
        value={filters.due}
        onChange={(e) => onChange({ due: e.target.value as FilterDue })}
        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
      >
        {(['all', 'overdue', 'today', 'this_week'] as FilterDue[]).map((d) => (
          <option key={d} value={d}>{t(`tasks.filter.due_${d}`)}</option>
        ))}
      </select>

      <select
        value={filters.sortBy}
        onChange={(e) => onChange({ sortBy: e.target.value as SortBy })}
        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
      >
        {(['due_date', 'priority', 'created_at'] as SortBy[]).map((s) => (
          <option key={s} value={s}>{t(`tasks.sort.${s}`)}</option>
        ))}
      </select>

      <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none ml-1">
        <input
          type="checkbox"
          checked={filters.showDone}
          onChange={(e) => onChange({ showDone: e.target.checked })}
          className="rounded border-gray-300"
        />
        {t('tasks.show_done')}
      </label>
    </div>
  );
}
