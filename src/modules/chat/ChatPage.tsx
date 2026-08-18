import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { listen } from '@tauri-apps/api/event';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, AlertCircle, RotateCcw } from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { useConversations } from './hooks/useConversations';
import { useMessages } from './hooks/useMessages';
import { ConversationSidebar } from './components/ConversationSidebar';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';
import { chatApi } from './api';

// ─── Conversation view ───────────────────────────────────────────────────────

function ConversationView({ conversationId }: { conversationId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: messages = [], isLoading } = useMessages(conversationId);

  const [streamContent, setStreamContent] = useState('');
  const [pendingUserMsg, setPendingUserMsg] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Set up streaming event listeners
  useEffect(() => {
    const unlisteners = [
      listen<{ token: string; conversation_id: string }>('chat:token', (e) => {
        if (e.payload.conversation_id === conversationId) {
          setStreamContent((prev) => prev + e.payload.token);
        }
      }),
      listen<string>('chat:done', (e) => {
        if (e.payload === conversationId) {
          setStreamContent('');
          setPendingUserMsg(null);
          qc.invalidateQueries({ queryKey: ['messages', conversationId] });
          qc.invalidateQueries({ queryKey: ['conversations'] });
        }
      }),
    ];
    return () => {
      unlisteners.forEach((p) => p.then((fn) => fn()));
    };
  }, [conversationId, qc]);

  const sendMutation = useMutation({
    mutationFn: (content: string) => chatApi.sendMessage(conversationId, content),
    onError: (err: Error) => {
      setStreamContent('');
      setPendingUserMsg(null);
      setSendError(err.message ?? t('common.error'));
    },
  });

  const handleSend = (content: string) => {
    setSendError(null);
    setPendingUserMsg(content);
    sendMutation.mutate(content);
  };

  const handleRetry = () => {
    setSendError(null);
  };

  const handleAbort = () => {
    chatApi.abortGeneration();
  };

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamContent, pendingUserMsg]);

  const isStreaming = sendMutation.isPending;

  const displayMessages = [
    ...messages,
    ...(pendingUserMsg
      ? [{ id: '__pending', conversation_id: conversationId, role: 'user' as const, content: pendingUserMsg, created_at: '' }]
      : []),
  ];

  return (
    <div className="flex flex-col flex-1 min-w-0 h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4">
        {isLoading ? (
          <p className="text-sm text-gray-400 text-center mt-8">{t('common.loading')}</p>
        ) : displayMessages.length === 0 && !isStreaming ? (
          <p className="text-sm text-gray-400 text-center mt-8">{t('chat.start_hint')}</p>
        ) : (
          <>
            {displayMessages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isStreaming && (
              <MessageBubble
                message={{ role: 'assistant', content: streamContent, streaming: true }}
              />
            )}
          </>
        )}

        {sendError && (
          <div className="flex items-center gap-2 mx-4 my-2 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle size={15} className="shrink-0" />
            <span className="flex-1">{sendError}</span>
            <button
              onClick={handleRetry}
              className="flex items-center gap-1 text-xs hover:underline shrink-0"
            >
              <RotateCcw size={12} />
              {t('chat.retry')}
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        onAbort={handleAbort}
        isStreaming={isStreaming}
      />
    </div>
  );
}

// ─── No-model empty state ────────────────────────────────────────────────────

function NoModelState() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-8">
      <AlertCircle size={40} className="text-amber-400" />
      <p className="text-sm text-gray-600 max-w-xs">{t('chat.no_model')}</p>
      <button
        onClick={() => navigate('/models')}
        className="flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
      >
        <ExternalLink size={14} />
        {t('chat.no_model_action')}
      </button>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const activeModelId = useAppStore((s) => s.activeModelId);

  const { data: conversations = [], isLoading, create, remove, rename } = useConversations();

  // Auto-navigate to most recent conversation
  useEffect(() => {
    if (!id && conversations.length > 0) {
      navigate(`/chat/${conversations[0].id}`, { replace: true });
    }
  }, [id, conversations, navigate]);

  const handleNew = async () => {
    if (!activeModelId) return;
    const conv = await create.mutateAsync({ model_id: activeModelId });
    navigate(`/chat/${conv.id}`);
  };

  const handleDelete = (convId: string) => {
    remove.mutate(convId);
    if (id === convId) {
      const next = conversations.find((c) => c.id !== convId);
      navigate(next ? `/chat/${next.id}` : '/chat', { replace: true });
    }
  };

  const handleRename = (convId: string, title: string) => {
    rename.mutate({ id: convId, title });
  };

  return (
    <div className="flex h-full">
      <ConversationSidebar
        conversations={conversations}
        activeId={id}
        onSelect={(convId) => navigate(`/chat/${convId}`)}
        onNew={handleNew}
        onDelete={handleDelete}
        onRename={handleRename}
        isLoading={isLoading}
      />

      {!activeModelId ? (
        <NoModelState />
      ) : id ? (
        <ConversationView key={id} conversationId={id} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
          <p className="text-sm text-gray-400">{t('chat.empty_state')}</p>
          <button
            onClick={handleNew}
            className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            {t('chat.new_conversation')}
          </button>
        </div>
      )}
    </div>
  );
}
