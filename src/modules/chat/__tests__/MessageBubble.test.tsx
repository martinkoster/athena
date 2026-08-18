import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test/renderWithProviders';
import { MessageBubble } from '../components/MessageBubble';
import type { Message } from '../types';

function makeMessage(overrides: Partial<Message>): Message {
  return {
    id: 'msg-1',
    conversation_id: 'conv-1',
    role: 'user',
    content: 'Hello world',
    created_at: '2026-06-17T10:00:00Z',
    ...overrides,
  };
}

describe('MessageBubble — user message', () => {
  it('renders content as plain text', () => {
    renderWithProviders(<MessageBubble message={makeMessage({ content: 'Is this working?' })} />);
    expect(screen.getByText('Is this working?')).toBeInTheDocument();
  });

  it('does not show a copy button for user messages', () => {
    renderWithProviders(<MessageBubble message={makeMessage({ role: 'user' })} />);
    expect(screen.queryByTitle('Copy')).not.toBeInTheDocument();
  });
});

describe('MessageBubble — assistant message', () => {
  it('renders markdown content', () => {
    renderWithProviders(
      <MessageBubble message={makeMessage({ role: 'assistant', content: '**Bold text**' })} />,
    );
    expect(screen.getByText('Bold text')).toBeInTheDocument();
  });

  it('shows a copy button for assistant messages', () => {
    renderWithProviders(
      <MessageBubble message={makeMessage({ role: 'assistant', content: 'Some response' })} />,
    );
    expect(screen.getByText('Copy')).toBeInTheDocument();
  });

  it('copies content to clipboard when copy button is clicked', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    renderWithProviders(
      <MessageBubble message={makeMessage({ role: 'assistant', content: 'Clipboard text' })} />,
    );
    fireEvent.click(screen.getByText('Copy'));
    expect(writeText).toHaveBeenCalledWith('Clipboard text');
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
  });
});

describe('MessageBubble — streaming', () => {
  it('shows loading dots when streaming with empty content', () => {
    renderWithProviders(
      <MessageBubble message={{ role: 'assistant', content: '', streaming: true }} />,
    );
    // Loading dots are rendered as ● characters with animate-pulse
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows partial content while streaming', () => {
    renderWithProviders(
      <MessageBubble message={{ role: 'assistant', content: 'Partial respo', streaming: true }} />,
    );
    expect(screen.getByText('Partial respo')).toBeInTheDocument();
  });

  it('does not show copy button while streaming', () => {
    renderWithProviders(
      <MessageBubble message={{ role: 'assistant', content: 'Some text', streaming: true }} />,
    );
    expect(screen.queryByText('Copy')).not.toBeInTheDocument();
  });
});
