import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, MessageSquare } from 'lucide-react';
import type { Conversation } from '../types';

function formatDate(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
}

interface ItemProps {
  conv: Conversation;
  isActive: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}

function ConversationItem({ conv, isActive, onSelect, onDelete, onRename }: ItemProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(conv.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commitRename = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== conv.title) {
      onRename(conv.id, trimmed);
    } else {
      setDraft(conv.title);
    }
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitRename();
    if (e.key === 'Escape') { setDraft(conv.title); setEditing(false); }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(t('chat.delete_confirm'))) {
      onDelete(conv.id);
    }
  };

  return (
    <div
      onClick={() => !editing && onSelect(conv.id)}
      className={`group flex items-start gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
        isActive ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-100 text-gray-700'
      }`}
    >
      <MessageSquare size={14} className="mt-0.5 shrink-0 opacity-60" />
      <div className="flex-1 min-w-0">
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="w-full text-xs font-medium bg-white border border-indigo-300 rounded px-1 outline-none"
          />
        ) : (
          <p
            className="text-xs font-medium truncate"
            onDoubleClick={(e) => { e.stopPropagation(); setEditing(true); }}
          >
            {conv.title}
          </p>
        )}
        <p className="text-xs text-gray-400 mt-0.5">{formatDate(conv.updated_at)}</p>
      </div>
      <button
        onClick={handleDelete}
        className="opacity-0 group-hover:opacity-100 p-0.5 text-gray-400 hover:text-red-500 transition-opacity shrink-0 mt-0.5"
        title={t('common.delete')}
      >
        <Trash2 size={12} />
      </button>
    </div>
  );
}

interface Props {
  conversations: Conversation[];
  activeId: string | undefined;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  isLoading: boolean;
}

export function ConversationSidebar({
  conversations, activeId, onSelect, onNew, onDelete, onRename, isLoading,
}: Props) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col w-56 shrink-0 border-r border-gray-200 bg-gray-50">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {t('chat.conversations')}
        </span>
        <button
          onClick={onNew}
          className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          title={t('chat.new_conversation')}
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-1 px-1">
        {isLoading ? (
          <p className="text-xs text-gray-400 px-3 py-2">{t('common.loading')}</p>
        ) : conversations.length === 0 ? (
          <p className="text-xs text-gray-400 px-3 py-2">{t('chat.empty_state')}</p>
        ) : (
          conversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conv={conv}
              isActive={conv.id === activeId}
              onSelect={onSelect}
              onDelete={onDelete}
              onRename={onRename}
            />
          ))
        )}
      </div>
    </div>
  );
}
