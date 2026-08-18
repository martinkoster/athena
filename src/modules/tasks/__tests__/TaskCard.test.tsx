import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test/renderWithProviders';
import { TaskCard } from '../components/TaskCard';
import type { Task } from '../types';
import { invoke } from '@tauri-apps/api/core';

const mockInvoke = vi.mocked(invoke);

const baseTask: Task = {
  id: 'task-1',
  title: 'Write unit tests',
  description: 'Cover filtering and components',
  status: 'open',
  priority: 'high',
  due_date: '2026-06-25',
  created_at: '2026-06-17T10:00:00Z',
  updated_at: '2026-06-17T10:00:00Z',
};

describe('TaskCard', () => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const onUpdate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('renders title, description, and priority badge', () => {
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    expect(screen.getByText('Write unit tests')).toBeInTheDocument();
    expect(screen.getByText('Cover filtering and components')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('calls onUpdate with next status when status badge is clicked', () => {
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByText('Open'));
    expect(onUpdate).toHaveBeenCalledWith('task-1', { status: 'in_progress' });
  });

  it('cycles status: in_progress → done', () => {
    renderWithProviders(
      <TaskCard
        task={{ ...baseTask, status: 'in_progress' }}
        onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false}
      />,
    );
    fireEvent.click(screen.getByText('In Progress'));
    expect(onUpdate).toHaveBeenCalledWith('task-1', { status: 'done' });
  });

  it('cycles status: done → open', () => {
    renderWithProviders(
      <TaskCard
        task={{ ...baseTask, status: 'done' }}
        onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false}
      />,
    );
    fireEvent.click(screen.getByText('Done'));
    expect(onUpdate).toHaveBeenCalledWith('task-1', { status: 'open' });
  });

  it('calls onDelete after confirm dialog', () => {
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByTitle('Delete'));
    expect(window.confirm).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalledWith('task-1');
  });

  it('does not call onDelete when confirm is cancelled', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByTitle('Delete'));
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('calls onEdit when edit button is clicked', () => {
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByTitle('Edit'));
    expect(onEdit).toHaveBeenCalledWith(baseTask);
  });

  it('shows AI advice after clicking the advice button', async () => {
    mockInvoke.mockResolvedValue('1. Start small. 2. Focus. 3. Ship it.');
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByText('Ask AI for Advice'));
    await waitFor(() => {
      expect(screen.getByText('1. Start small. 2. Focus. 3. Ship it.')).toBeInTheDocument();
    });
    expect(mockInvoke).toHaveBeenCalledWith('get_ai_advice', { taskId: 'task-1' });
  });

  it('shows error state when AI advice fails', async () => {
    mockInvoke.mockRejectedValue(new Error('Ollama not running'));
    renderWithProviders(
      <TaskCard task={baseTask} onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false} />,
    );
    fireEvent.click(screen.getByText('Ask AI for Advice'));
    await waitFor(() => {
      expect(screen.getByText('Error')).toBeInTheDocument();
    });
  });

  it('applies overdue styling when due_date is in the past', () => {
    renderWithProviders(
      <TaskCard
        task={{ ...baseTask, due_date: '2026-06-01' }}
        onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false}
      />,
    );
    const dateEl = screen.getByText('2026-06-01');
    expect(dateEl.closest('div')).toHaveClass('text-red-600');
  });

  it('applies done styling (line-through + opacity) when status is done', () => {
    renderWithProviders(
      <TaskCard
        task={{ ...baseTask, status: 'done' }}
        onEdit={onEdit} onDelete={onDelete} onUpdate={onUpdate} isUpdating={false}
      />,
    );
    expect(screen.getByText('Write unit tests')).toHaveClass('line-through');
  });
});
