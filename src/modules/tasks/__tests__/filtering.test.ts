import { describe, it, expect } from 'vitest';
import type { Task, TaskFiltersState } from '../types';

// Extract the filtering + sorting logic from TasksPage so it can be tested independently.
// This mirrors the logic in TasksPage.tsx's useMemo block exactly.

const PRIORITY_ORDER: Record<string, number> = {
  critical: 4, high: 3, medium: 2, low: 1,
};

function applyFilters(tasks: Task[], filters: TaskFiltersState): Task[] {
  const tod = '2026-06-18'; // fixed date for deterministic tests
  const eow = '2026-06-25'; // tod + 7 days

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
}

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'test-id',
    title: 'Test Task',
    description: null,
    status: 'open',
    priority: 'medium',
    due_date: null,
    created_at: '2026-06-17T10:00:00Z',
    updated_at: '2026-06-17T10:00:00Z',
    ...overrides,
  };
}

const BASE_FILTERS: TaskFiltersState = {
  status: 'all',
  priority: 'all',
  due: 'all',
  sortBy: 'due_date',
  showDone: false,
};

describe('task filtering', () => {
  it('hides done tasks by default', () => {
    const tasks = [
      makeTask({ id: '1', status: 'open' }),
      makeTask({ id: '2', status: 'done' }),
    ];
    const result = applyFilters(tasks, BASE_FILTERS);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('shows done tasks when showDone is true', () => {
    const tasks = [
      makeTask({ id: '1', status: 'open' }),
      makeTask({ id: '2', status: 'done' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, showDone: true });
    expect(result).toHaveLength(2);
  });

  it('filters by status', () => {
    const tasks = [
      makeTask({ id: '1', status: 'open' }),
      makeTask({ id: '2', status: 'in_progress' }),
      makeTask({ id: '3', status: 'done' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, status: 'in_progress', showDone: true });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('2');
  });

  it('filters by priority', () => {
    const tasks = [
      makeTask({ id: '1', priority: 'low' }),
      makeTask({ id: '2', priority: 'critical' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, priority: 'critical' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('2');
  });

  it('filters overdue tasks (due_date < today)', () => {
    const tasks = [
      makeTask({ id: '1', due_date: '2026-06-17' }), // yesterday
      makeTask({ id: '2', due_date: '2026-06-18' }), // today
      makeTask({ id: '3', due_date: '2026-06-19' }), // future
      makeTask({ id: '4', due_date: null }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, due: 'overdue' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('filters today tasks', () => {
    const tasks = [
      makeTask({ id: '1', due_date: '2026-06-17' }),
      makeTask({ id: '2', due_date: '2026-06-18' }),
      makeTask({ id: '3', due_date: '2026-06-19' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, due: 'today' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('2');
  });

  it('filters this-week tasks (today through +7 days)', () => {
    const tasks = [
      makeTask({ id: '1', due_date: '2026-06-17' }), // yesterday — excluded
      makeTask({ id: '2', due_date: '2026-06-18' }), // today — included
      makeTask({ id: '3', due_date: '2026-06-22' }), // in 4 days — included
      makeTask({ id: '4', due_date: '2026-06-25' }), // eow — included
      makeTask({ id: '5', due_date: '2026-06-26' }), // after eow — excluded
      makeTask({ id: '6', due_date: null }),           // no date — excluded
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, due: 'this_week' });
    expect(result.map((t) => t.id)).toEqual(['2', '3', '4']);
  });

  it('excludes tasks with no due_date from any date filter', () => {
    const tasks = [makeTask({ id: '1', due_date: null })];
    expect(applyFilters(tasks, { ...BASE_FILTERS, due: 'overdue' })).toHaveLength(0);
    expect(applyFilters(tasks, { ...BASE_FILTERS, due: 'today' })).toHaveLength(0);
    expect(applyFilters(tasks, { ...BASE_FILTERS, due: 'this_week' })).toHaveLength(0);
  });
});

describe('task sorting', () => {
  it('sorts by due_date ascending, nulls last', () => {
    const tasks = [
      makeTask({ id: 'c', due_date: '2026-06-20' }),
      makeTask({ id: 'a', due_date: '2026-06-18' }),
      makeTask({ id: 'b', due_date: null }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, sortBy: 'due_date' });
    expect(result.map((t) => t.id)).toEqual(['a', 'c', 'b']);
  });

  it('sorts by priority descending (critical > high > medium > low)', () => {
    const tasks = [
      makeTask({ id: 'lo', priority: 'low' }),
      makeTask({ id: 'cr', priority: 'critical' }),
      makeTask({ id: 'me', priority: 'medium' }),
      makeTask({ id: 'hi', priority: 'high' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, sortBy: 'priority' });
    expect(result.map((t) => t.id)).toEqual(['cr', 'hi', 'me', 'lo']);
  });

  it('sorts by created_at descending', () => {
    const tasks = [
      makeTask({ id: 'old', created_at: '2026-06-15T10:00:00Z' }),
      makeTask({ id: 'new', created_at: '2026-06-17T10:00:00Z' }),
      makeTask({ id: 'mid', created_at: '2026-06-16T10:00:00Z' }),
    ];
    const result = applyFilters(tasks, { ...BASE_FILTERS, sortBy: 'created_at' });
    expect(result.map((t) => t.id)).toEqual(['new', 'mid', 'old']);
  });
});
