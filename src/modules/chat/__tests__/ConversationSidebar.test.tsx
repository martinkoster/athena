import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/renderWithProviders';
import { ConversationSidebar } from '../components/ConversationSidebar';
import type { Conversation } from '../types';

function makeConv(overrides: Partial<Conversation>): Conversation {
  return {
    id: 'conv-1',
    title: 'Test Conversation',
    model_id: 'mistral:7b',
    system_prompt: '',
    created_at: '2026-06-17T10:00:00Z',
    updated_at: '2026-06-17T14:30:00Z',
    ...overrides,
  };
}

describe('ConversationSidebar', () => {
  const onSelect = vi.fn();
  const onNew = vi.fn();
  const onDelete = vi.fn();
  const onRename = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('renders conversation titles', () => {
    const convs = [
      makeConv({ id: '1', title: 'First conversation' }),
      makeConv({ id: '2', title: 'Second conversation' }),
    ];
    renderWithProviders(
      <ConversationSidebar
        conversations={convs} activeId="1"
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    expect(screen.getByText('First conversation')).toBeInTheDocument();
    expect(screen.getByText('Second conversation')).toBeInTheDocument();
  });

  it('calls onSelect when a conversation is clicked', () => {
    const convs = [makeConv({ id: 'conv-a', title: 'Alpha' })];
    renderWithProviders(
      <ConversationSidebar
        conversations={convs} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    fireEvent.click(screen.getByText('Alpha'));
    expect(onSelect).toHaveBeenCalledWith('conv-a');
  });

  it('calls onDelete with confirm', () => {
    const convs = [makeConv({ id: 'conv-del', title: 'To Delete' })];
    renderWithProviders(
      <ConversationSidebar
        conversations={convs} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    // Hover to reveal delete button
    const item = screen.getByText('To Delete').closest('div')!;
    fireEvent.mouseEnter(item);
    fireEvent.click(screen.getByTitle('Delete'));
    expect(window.confirm).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalledWith('conv-del');
  });

  it('enters inline rename on double-click and commits on Enter', async () => {
    const user = userEvent.setup();
    const convs = [makeConv({ id: 'conv-r', title: 'Old Title' })];
    renderWithProviders(
      <ConversationSidebar
        conversations={convs} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    await user.dblClick(screen.getByText('Old Title'));
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, 'New Title');
    await user.keyboard('{Enter}');
    expect(onRename).toHaveBeenCalledWith('conv-r', 'New Title');
  });

  it('cancels rename on Escape and restores original title', async () => {
    const user = userEvent.setup();
    const convs = [makeConv({ id: 'conv-r', title: 'Keep This' })];
    renderWithProviders(
      <ConversationSidebar
        conversations={convs} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    await user.dblClick(screen.getByText('Keep This'));
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, 'Something else');
    await user.keyboard('{Escape}');
    expect(onRename).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText('Keep This')).toBeInTheDocument();
    });
  });

  it('shows loading state', () => {
    renderWithProviders(
      <ConversationSidebar
        conversations={[]} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={true}
      />,
    );
    expect(screen.getByText('Loading …')).toBeInTheDocument();
  });

  it('shows empty state when no conversations', () => {
    renderWithProviders(
      <ConversationSidebar
        conversations={[]} activeId={undefined}
        onSelect={onSelect} onNew={onNew} onDelete={onDelete} onRename={onRename}
        isLoading={false}
      />,
    );
    expect(screen.getByText('Start a new conversation.')).toBeInTheDocument();
  });
});
